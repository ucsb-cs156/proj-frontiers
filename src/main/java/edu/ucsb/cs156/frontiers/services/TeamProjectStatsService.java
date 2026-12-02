package edu.ucsb.cs156.frontiers.services;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.errors.NoLinkedOrganizationException;
import java.security.NoSuchAlgorithmException;
import java.security.spec.InvalidKeySpecException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import lombok.extern.slf4j.Slf4j;
import org.springframework.graphql.client.ClientGraphQlResponse;
import org.springframework.graphql.client.GraphQlClient;
import org.springframework.graphql.client.HttpSyncGraphQlClient;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

/**
 * Statistics about the repositories of team projects, from the GitHub GraphQL API: the CI status of
 * the default branch, the numbers of open and merged pull requests, the number of code reviews by
 * members of the team, and the points of the merged pull requests; and the same numbers for each
 * member of the team, for the pull requests they opened and the reviews they wrote.
 *
 * <p>To make as few calls as practical, one query asks about up to {@link #REPOS_PER_QUERY}
 * repositories at once, with their first 100 pull requests each. Only a repository with more pull
 * requests than that is asked about again, for the rest of them.
 */
@Service
@Slf4j
public class TeamProjectStatsService {

  /** How many repositories one query asks about. */
  public static final int REPOS_PER_QUERY = 25;

  /**
   * The color of the labels that give points, as GitHub gives it: six hex digits, without {@code
   * #}.
   */
  public static final String POINTS_LABEL_COLOR = "fbca04";

  /** The CI status of the latest commit on a repository's default branch. */
  public enum CiStatus {
    /** Every check passed. */
    SUCCESS,
    /** A check failed, or had an error. */
    FAILURE,
    /** A check has not finished yet, or is expected but has not started. */
    PENDING,
    /** There are no checks, or there is no default branch yet. */
    NONE
  }

  /**
   * A repository to get statistics for.
   *
   * @param repoName the name of the repository, in the course's organization
   * @param teamLogins the GitHub logins of the members of the team, whose code reviews are counted
   */
  public record RepoRequest(String repoName, Set<String> teamLogins) {}

  /**
   * The statistics of one member of a team in one repository.
   *
   * @param openPullRequests the number of open pull requests that they opened
   * @param mergedPullRequests the number of merged pull requests that they opened
   * @param codeReviews the number of code reviews, on any pull request, that they wrote
   * @param points the sum of the points labels on the merged pull requests that they opened
   */
  public record MemberStats(
      int openPullRequests, int mergedPullRequests, int codeReviews, int points) {}

  /**
   * The statistics of one repository.
   *
   * @param ciStatus the CI status of the default branch; null if there was an error
   * @param openPullRequests the number of open pull requests
   * @param mergedPullRequests the number of merged pull requests
   * @param teamCodeReviews the number of code reviews, on any pull request, by members of the team
   * @param points the sum of the points labels on the merged pull requests
   * @param memberStats the statistics of each member of the team, keyed by their GitHub login as
   *     given in the request; empty if there was an error
   * @param error why there are no statistics, or null if there are
   */
  public record RepoStats(
      CiStatus ciStatus,
      int openPullRequests,
      int mergedPullRequests,
      int teamCodeReviews,
      int points,
      Map<String, MemberStats> memberStats,
      String error) {
    static RepoStats error(String message) {
      return new RepoStats(null, 0, 0, 0, 0, Map.of(), message);
    }
  }

  // language=GraphQL
  private static final String FRAGMENTS =
      """
      fragment RepoStats on Repository {
        defaultBranchRef { target { ... on Commit { statusCheckRollup { state } } } }
        openPullRequests: pullRequests(states: OPEN) { totalCount }
        mergedPullRequests: pullRequests(states: MERGED) { totalCount }
        pullRequests(first: 100) { ...PullRequestPage }
      }
      fragment PullRequestPage on PullRequestConnection {
        pageInfo { hasNextPage endCursor }
        nodes {
          state
          author { login }
          labels(first: 20) { nodes { name color } }
          reviews(first: 50, states: [APPROVED, CHANGES_REQUESTED, COMMENTED, DISMISSED]) {
            nodes { author { login } }
          }
        }
      }
      """;

  // language=GraphQL
  private static final String NEXT_PAGE_QUERY =
      """
      query TeamProjectPullRequests($org: String!, $name: String!, $after: String!) {
        repository(owner: $org, name: $name) {
          pullRequests(first: 100, after: $after) { ...PullRequestPage }
        }
      }
      fragment PullRequestPage on PullRequestConnection {
        pageInfo { hasNextPage endCursor }
        nodes {
          state
          author { login }
          labels(first: 20) { nodes { name color } }
          reviews(first: 50, states: [APPROVED, CHANGES_REQUESTED, COMMENTED, DISMISSED]) {
            nodes { author { login } }
          }
        }
      }
      """;

  private final HttpSyncGraphQlClient graphQlClient;
  private final JwtService jwtService;
  private final ObjectMapper objectMapper;

  public TeamProjectStatsService(
      RestClient.Builder builder, JwtService jwtService, ObjectMapper objectMapper) {
    this.graphQlClient =
        HttpSyncGraphQlClient.builder(builder.baseUrl("https://api.github.com/graphql").build())
            .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
            .build();
    this.jwtService = jwtService;
    this.objectMapper = objectMapper;
  }

  /**
   * Gets the statistics of some repositories of a course's organization.
   *
   * @param course the course, whose GitHub app installation is used
   * @param repos the repositories
   * @return the statistics of each repository, in the same order; a repository that GitHub does not
   *     give is reported with an error rather than failing the rest
   * @throws JsonProcessingException if the GitHub app's token cannot be made
   * @throws NoSuchAlgorithmException if the GitHub app's key cannot be used
   * @throws InvalidKeySpecException if the GitHub app's key cannot be used
   * @throws NoLinkedOrganizationException if the course has no GitHub organization
   */
  public List<RepoStats> statsFor(Course course, List<RepoRequest> repos)
      throws JsonProcessingException,
          NoSuchAlgorithmException,
          InvalidKeySpecException,
          NoLinkedOrganizationException {
    List<RepoStats> stats = new ArrayList<>();
    // with no repositories, GitHub is not asked, not even for a token
    if (!repos.isEmpty()) {
      GraphQlClient client =
          graphQlClient
              .mutate()
              .header("Authorization", "Bearer " + jwtService.getInstallationToken(course))
              .build();
      for (int start = 0; start < repos.size(); start += REPOS_PER_QUERY) {
        int end = Math.min(start + REPOS_PER_QUERY, repos.size());
        stats.addAll(batchStats(client, course.getOrgName(), repos.subList(start, end)));
      }
    }
    return stats;
  }

  private List<RepoStats> batchStats(GraphQlClient client, String org, List<RepoRequest> batch) {
    StringBuilder variables = new StringBuilder("$org: String!");
    StringBuilder fields = new StringBuilder();
    for (int i = 0; i < batch.size(); i++) {
      variables.append(", $n").append(i).append(": String!");
      fields
          .append("  r")
          .append(i)
          .append(": repository(owner: $org, name: $n")
          .append(i)
          .append(") { ...RepoStats }\n");
    }
    String document = "query TeamProjectStats(" + variables + ") {\n" + fields + "}\n" + FRAGMENTS;
    GraphQlClient.RequestSpec request = client.document(document).variable("org", org);
    for (int i = 0; i < batch.size(); i++) {
      request = request.variable("n" + i, batch.get(i).repoName());
    }
    ClientGraphQlResponse response = request.executeSync();

    List<RepoStats> stats = new ArrayList<>();
    for (int i = 0; i < batch.size(); i++) {
      RepoRequest repo = batch.get(i);
      Object value = response.field("r" + i).getValue();
      if (value == null) {
        stats.add(
            RepoStats.error(
                "Repository %s/%s was not found on GitHub, or the GitHub app cannot read it."
                    .formatted(org, repo.repoName())));
      } else {
        stats.add(repoStats(client, org, repo, objectMapper.valueToTree(value)));
      }
    }
    return stats;
  }

  private RepoStats repoStats(GraphQlClient client, String org, RepoRequest repo, JsonNode node) {
    Tally tally = new Tally(repo.teamLogins());
    JsonNode page = node.path("pullRequests");
    tally.add(page.path("nodes"));
    while (page.path("pageInfo").path("hasNextPage").asBoolean()) {
      page =
          nextPage(client, org, repo.repoName(), page.path("pageInfo").path("endCursor").asText());
      tally.add(page.path("nodes"));
    }
    return new RepoStats(
        ciStatus(
            node.path("defaultBranchRef")
                .path("target")
                .path("statusCheckRollup")
                .path("state")
                .asText()),
        node.path("openPullRequests").path("totalCount").asInt(),
        node.path("mergedPullRequests").path("totalCount").asInt(),
        tally.teamCodeReviews(),
        tally.points,
        tally.memberStats(),
        null);
  }

  private JsonNode nextPage(GraphQlClient client, String org, String name, String after) {
    Object value =
        client
            .document(NEXT_PAGE_QUERY)
            .variable("org", org)
            .variable("name", name)
            .variable("after", after)
            .executeSync()
            .field("repository.pullRequests")
            .getValue();
    // a repository that went away between two pages has no more pull requests
    return value == null ? objectMapper.missingNode() : objectMapper.valueToTree(value);
  }

  /**
   * The CI status for GitHub's {@code StatusState} of a commit's checks.
   *
   * @param state SUCCESS, FAILURE, ERROR, PENDING or EXPECTED; empty if the commit has no checks
   * @return the CI status
   */
  static CiStatus ciStatus(String state) {
    return switch (state) {
      case "SUCCESS" -> CiStatus.SUCCESS;
      case "FAILURE", "ERROR" -> CiStatus.FAILURE;
      case "PENDING", "EXPECTED" -> CiStatus.PENDING;
      default -> CiStatus.NONE;
    };
  }

  /**
   * The points of a label: its name as a whole number, or 0 if it is not one.
   *
   * @param labelName the name of the label
   * @return its points
   */
  static int points(String labelName) {
    try {
      return Integer.parseInt(labelName.trim());
    } catch (NumberFormatException e) {
      return 0;
    }
  }

  /** The counts of one member of the team, as the pull requests are read. */
  private static class MemberTally {
    private int openPullRequests = 0;
    private int mergedPullRequests = 0;
    private int codeReviews = 0;
    private int points = 0;

    MemberStats stats() {
      return new MemberStats(openPullRequests, mergedPullRequests, codeReviews, points);
    }
  }

  /**
   * Counts the points of the merged pull requests, and each member's pull requests, code reviews
   * and points. GitHub logins are matched whatever their case.
   */
  private static class Tally {
    private final Set<String> teamLogins;
    // by lower-case login
    private final Map<String, MemberTally> members = new HashMap<>();
    private int points = 0;

    Tally(Set<String> teamLogins) {
      this.teamLogins = teamLogins;
      for (String login : teamLogins) {
        members.put(key(login), new MemberTally());
      }
    }

    private static String key(String login) {
      return login.toLowerCase(Locale.ROOT);
    }

    void add(JsonNode pullRequests) {
      for (JsonNode pullRequest : pullRequests) {
        String state = pullRequest.path("state").asText();
        // null for a pull request by someone who is not on the team, or by a deleted user
        MemberTally author = members.get(key(pullRequest.path("author").path("login").asText()));
        if ("MERGED".equals(state)) {
          int pullRequestPoints = 0;
          for (JsonNode label : pullRequest.path("labels").path("nodes")) {
            if (POINTS_LABEL_COLOR.equalsIgnoreCase(label.path("color").asText())) {
              pullRequestPoints += points(label.path("name").asText());
            }
          }
          points += pullRequestPoints;
          if (author != null) {
            author.mergedPullRequests++;
            author.points += pullRequestPoints;
          }
        } else if ("OPEN".equals(state) && author != null) {
          author.openPullRequests++;
        }
        for (JsonNode review : pullRequest.path("reviews").path("nodes")) {
          MemberTally reviewer = members.get(key(review.path("author").path("login").asText()));
          if (reviewer != null) {
            reviewer.codeReviews++;
          }
        }
      }
    }

    int teamCodeReviews() {
      return members.values().stream().mapToInt(member -> member.codeReviews).sum();
    }

    Map<String, MemberStats> memberStats() {
      Map<String, MemberStats> stats = new TreeMap<>();
      for (String login : teamLogins) {
        stats.put(login, members.get(key(login)).stats());
      }
      return stats;
    }
  }
}

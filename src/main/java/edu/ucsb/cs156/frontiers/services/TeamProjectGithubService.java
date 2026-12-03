package edu.ucsb.cs156.frontiers.services;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.errors.NoLinkedOrganizationException;
import java.security.NoSuchAlgorithmException;
import java.security.spec.InvalidKeySpecException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

/**
 * Asks GitHub whether a repository of a course's organization can be a team project of a team: the
 * repository must exist, and the team must have write permission, or higher, on it. Also lists the
 * organization's repositories, for the repo cache.
 */
@Service
public class TeamProjectGithubService {

  /** How a team stands with respect to a repository of the organization. */
  public enum TeamRepoAccess {
    /** There is no repository with that name in the organization. */
    REPO_NOT_FOUND,
    /** The repository exists, but there is no team with that slug in the organization. */
    TEAM_NOT_FOUND,
    /** The team has no access to the repository. */
    NO_ACCESS,
    /** The team can read the repository (read or triage), but not write to it. */
    READ_ONLY,
    /** The team has write, maintain or admin permission on the repository. */
    WRITE
  }

  /**
   * What GitHub said about a team and a repository.
   *
   * @param access how the team stands with respect to the repository
   * @param repoName the name of the repository as spelled on GitHub; when the repository was not
   *     found, the name that was asked about
   */
  public record TeamRepoCheck(TeamRepoAccess access, String repoName) {}

  /**
   * A repository of an organization.
   *
   * @param id the repository's id on GitHub, which stays the same when it is renamed
   * @param name the repository's name, without the organization
   */
  public record OrgRepo(long id, String name) {}

  /** The address of the next page in GitHub's Link header. */
  private static final Pattern NEXT_PAGE = Pattern.compile("<([^>]*)>;\\s*rel=\"next\"");

  // See GithubTeamService: a RestTemplate with no timeout can hang its thread forever.
  private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(10);
  private static final Duration READ_TIMEOUT = Duration.ofSeconds(60);

  private static final String GITHUB_API = "https://api.github.com";

  /** Makes GitHub answer a team's repository request with the repository and its permissions. */
  static final String REPOSITORY_MEDIA_TYPE = "application/vnd.github.v3.repository+json";

  private final JwtService jwtService;
  private final ObjectMapper objectMapper;
  private final RestTemplate restTemplate;

  public TeamProjectGithubService(
      JwtService jwtService, ObjectMapper objectMapper, RestTemplateBuilder builder) {
    this.jwtService = jwtService;
    this.objectMapper = objectMapper;
    this.restTemplate = builder.connectTimeout(CONNECT_TIMEOUT).readTimeout(READ_TIMEOUT).build();
  }

  /**
   * Checks a team's access to a repository of the course's organization.
   *
   * @param course the course, whose organization the team and the repository are in
   * @param teamSlug the slug of the team on GitHub
   * @param repoName the name of the repository, without the organization
   * @return how the team stands with respect to the repository, and the repository's name
   * @throws JsonProcessingException if GitHub's answer cannot be read
   * @throws NoSuchAlgorithmException if the GitHub app's key cannot be used
   * @throws InvalidKeySpecException if the GitHub app's key cannot be used
   * @throws NoLinkedOrganizationException if the course has no GitHub organization
   */
  public TeamRepoCheck checkTeamRepoAccess(Course course, String teamSlug, String repoName)
      throws JsonProcessingException,
          NoSuchAlgorithmException,
          InvalidKeySpecException,
          NoLinkedOrganizationException {
    String org = course.getOrgName();
    String token = jwtService.getInstallationToken(course);

    Optional<JsonNode> repo =
        get(
            "%s/repos/%s/%s".formatted(GITHUB_API, org, repoName),
            token,
            "application/vnd.github+json");
    if (repo.isEmpty()) {
      return new TeamRepoCheck(TeamRepoAccess.REPO_NOT_FOUND, repoName);
    }
    String actualRepoName = repo.get().get("name").asText();

    Optional<JsonNode> team =
        get(
            "%s/orgs/%s/teams/%s".formatted(GITHUB_API, org, teamSlug),
            token,
            "application/vnd.github+json");
    if (team.isEmpty()) {
      return new TeamRepoCheck(TeamRepoAccess.TEAM_NOT_FOUND, actualRepoName);
    }

    Optional<JsonNode> teamRepo =
        get(
            "%s/orgs/%s/teams/%s/repos/%s/%s"
                .formatted(GITHUB_API, org, teamSlug, org, actualRepoName),
            token,
            REPOSITORY_MEDIA_TYPE);
    if (teamRepo.isEmpty()) {
      return new TeamRepoCheck(TeamRepoAccess.NO_ACCESS, actualRepoName);
    }
    JsonNode permissions = teamRepo.get().path("permissions");
    boolean canWrite =
        permissions.path("push").asBoolean()
            || permissions.path("maintain").asBoolean()
            || permissions.path("admin").asBoolean();
    return new TeamRepoCheck(
        canWrite ? TeamRepoAccess.WRITE : TeamRepoAccess.READ_ONLY, actualRepoName);
  }

  /**
   * Lists every repository of the course's organization that the GitHub app can see, asking for
   * GitHub's pages of 100 until there are no more.
   *
   * @param course the course, whose organization's repositories are listed
   * @return the repositories, in GitHub's order
   * @throws JsonProcessingException if GitHub's answer cannot be read
   * @throws NoSuchAlgorithmException if the GitHub app's key cannot be used
   * @throws InvalidKeySpecException if the GitHub app's key cannot be used
   * @throws NoLinkedOrganizationException if the course has no GitHub organization
   */
  public List<OrgRepo> listOrgRepos(Course course)
      throws JsonProcessingException,
          NoSuchAlgorithmException,
          InvalidKeySpecException,
          NoLinkedOrganizationException {
    String token = jwtService.getInstallationToken(course);
    List<OrgRepo> repos = new ArrayList<>();
    String endpoint =
        "%s/orgs/%s/repos?type=all&per_page=100".formatted(GITHUB_API, course.getOrgName());
    while (endpoint != null) {
      ResponseEntity<String> response = exchange(endpoint, token, "application/vnd.github+json");
      for (JsonNode repo : objectMapper.readTree(response.getBody())) {
        repos.add(new OrgRepo(repo.get("id").asLong(), repo.get("name").asText()));
      }
      endpoint = nextPage(response.getHeaders().getFirst(HttpHeaders.LINK));
    }
    return repos;
  }

  /**
   * The address of the next page of a list, from GitHub's Link header.
   *
   * @param link the Link header, e.g. {@code <https://...&page=2>; rel="next", <...>; rel="last"}
   * @return the address with {@code rel="next"}, or null if there is none or no header
   */
  static String nextPage(String link) {
    if (link == null) {
      return null;
    }
    Matcher matcher = NEXT_PAGE.matcher(link);
    return matcher.find() ? matcher.group(1) : null;
  }

  /** A GET request to GitHub. */
  private ResponseEntity<String> exchange(String endpoint, String token, String accept) {
    HttpHeaders headers = new HttpHeaders();
    headers.add("Authorization", "Bearer " + token);
    headers.add("Accept", accept);
    headers.add("X-GitHub-Api-Version", "2022-11-28");
    HttpEntity<String> entity = new HttpEntity<>(headers);
    return restTemplate.exchange(endpoint, HttpMethod.GET, entity, String.class);
  }

  /** A GET request to GitHub: the JSON of the answer, or empty for a 404. */
  private Optional<JsonNode> get(String endpoint, String token, String accept)
      throws JsonProcessingException {
    try {
      ResponseEntity<String> response = exchange(endpoint, token, accept);
      return Optional.of(objectMapper.readTree(response.getBody()));
    } catch (HttpClientErrorException e) {
      if (e.getStatusCode().value() == 404) {
        return Optional.empty();
      }
      throw e;
    }
  }
}

package edu.ucsb.cs156.frontiers.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService.CiStatus;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService.MemberStats;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService.RepoRequest;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService.RepoStats;
import edu.ucsb.cs156.frontiers.testconfig.TestConfig;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.IntStream;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.client.RestClientTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.client.MockRestServiceServer;

@RestClientTest(TeamProjectStatsService.class)
@Import({TestConfig.class})
public class TeamProjectStatsServiceTests {

  private static final String GRAPHQL_URL = "https://api.github.com/graphql";
  private static final String ORG = "ucsb-cs156-s26";

  @Autowired private MockRestServiceServer mockServer;

  @Autowired private TeamProjectStatsService service;

  @MockitoBean private JwtService jwtService;

  private final Course course = Course.builder().id(1L).orgName(ORG).build();

  @BeforeEach
  public void setUp() throws Exception {
    when(jwtService.getInstallationToken(eq(course))).thenReturn("the-token");
  }

  /**
   * A pull request, as GitHub gives it in the query.
   *
   * @param state OPEN, CLOSED or MERGED
   * @param author the login of the user who opened it, or null for a deleted user
   */
  private static String pullRequest(String state, String author, String labels, String reviewers) {
    String authorJson = author == null ? "null" : "{\"login\": \"%s\"}".formatted(author);
    return """
        {"state": "%s", "author": %s, "labels": {"nodes": [%s]}, "reviews": {"nodes": [%s]}}"""
        .formatted(state, authorJson, labels, reviewers);
  }

  private static String label(String name, String color) {
    return """
        {"name": "%s", "color": "%s"}"""
        .formatted(name, color);
  }

  private static String reviewBy(String login) {
    return """
        {"author": {"login": "%s"}}"""
        .formatted(login);
  }

  private static String page(boolean hasNextPage, String endCursor, String... pullRequests) {
    return """
        {"pageInfo": {"hasNextPage": %s, "endCursor": "%s"}, "nodes": [%s]}"""
        .formatted(hasNextPage, endCursor, String.join(",", pullRequests));
  }

  private static String repo(String ciState, int open, int merged, String pullRequests) {
    String defaultBranchRef =
        ciState == null
            ? "{\"target\": {\"statusCheckRollup\": null}}"
            : "{\"target\": {\"statusCheckRollup\": {\"state\": \"%s\"}}}".formatted(ciState);
    return """
        {"defaultBranchRef": %s,
         "openPullRequests": {"totalCount": %d},
         "mergedPullRequests": {"totalCount": %d},
         "pullRequests": %s}"""
        .formatted(defaultBranchRef, open, merged, pullRequests);
  }

  @Test
  public void no_repositories_asks_github_nothing() throws Exception {
    assertEquals(List.of(), service.statsFor(course, List.of()));
    verify(jwtService, never()).getInstallationToken(any());
    mockServer.verify();
  }

  @Test
  public void one_query_gives_the_statistics_of_several_repositories() throws Exception {
    String projA =
        repo(
            "SUCCESS",
            2,
            3,
            page(
                false,
                "c1",
                // merged, by a member whose login is in another case: its points labels count,
                // whatever the case of the color, and its label that is not a number, and its
                // label of another color, do not
                pullRequest(
                    "MERGED",
                    "Alice-GH",
                    String.join(
                        ",",
                        label("3", "fbca04"),
                        label(" 2 ", "FBCA04"),
                        label("big", "fbca04"),
                        label("5", "d73a4a")),
                    String.join(",", reviewBy("bob-gh"), reviewBy("outsider"))),
                // open: its points label does not count, but its reviews do
                pullRequest("OPEN", "bob-gh", label("8", "fbca04"), reviewBy("ALICE-GH")),
                // merged, by a deleted user: its points count for the team only; a review by a
                // deleted user has no author
                pullRequest("MERGED", null, label("1", "fbca04"), "{\"author\": null}"),
                // closed without being merged: counts for no one
                pullRequest("CLOSED", "alice-gh", label("4", "fbca04"), ""),
                // by someone who is not on the team: only the merged one's points count, for the
                // team
                pullRequest("OPEN", "outsider", "", reviewBy("alice-gh")),
                pullRequest("MERGED", "outsider", label("2", "fbca04"), "")));
    String response =
        """
        {"data": {"r0": %s, "r1": null},
         "errors": [{"type": "NOT_FOUND", "path": ["r1"],
                     "message": "Could not resolve to a Repository with the name 'ucsb-cs156-s26/proj-gone'."}]}
        """
            .formatted(projA);
    mockServer
        .expect(requestTo(GRAPHQL_URL))
        .andExpect(method(HttpMethod.POST))
        .andExpect(header("Authorization", "Bearer the-token"))
        .andExpect(jsonPath("$.variables.org").value(ORG))
        .andExpect(jsonPath("$.variables.n0").value("proj-a"))
        .andExpect(jsonPath("$.variables.n1").value("proj-gone"))
        .andExpect(
            jsonPath("$.query")
                .value(
                    Matchers.allOf(
                        Matchers.containsString(
                            "query TeamProjectStats($org: String!, $n0: String!, $n1: String!)"),
                        Matchers.containsString(
                            "r0: repository(owner: $org, name: $n0) { ...RepoStats }"),
                        Matchers.containsString(
                            "r1: repository(owner: $org, name: $n1) { ...RepoStats }"))))
        .andRespond(withSuccess(response, MediaType.APPLICATION_JSON));

    List<RepoStats> stats =
        service.statsFor(
            course,
            List.of(
                new RepoRequest("proj-a", Set.of("alice-gh", "BOB-GH", "carol-gh")),
                new RepoRequest("proj-gone", Set.of("alice-gh"))));

    mockServer.verify();
    assertEquals(
        List.of(
            new RepoStats(
                CiStatus.SUCCESS,
                2,
                3,
                3,
                8,
                // keyed by the logins as they were asked for
                Map.of(
                    "alice-gh",
                    new MemberStats(0, 1, 2, 5),
                    "BOB-GH",
                    new MemberStats(1, 0, 1, 0),
                    // a member who did nothing is still there
                    "carol-gh",
                    new MemberStats(0, 0, 0, 0)),
                null),
            new RepoStats(
                null,
                0,
                0,
                0,
                0,
                Map.of(),
                "Repository ucsb-cs156-s26/proj-gone was not found on GitHub, or the GitHub app"
                    + " cannot read it.")),
        stats);
  }

  @Test
  public void a_repository_with_more_than_one_page_of_pull_requests_is_asked_for_the_rest()
      throws Exception {
    String firstPage =
        page(
            true,
            "cursor-1",
            pullRequest("MERGED", "alice-gh", label("1", "fbca04"), reviewBy("alice-gh")));
    String secondPage =
        page(
            true,
            "cursor-2",
            pullRequest("MERGED", "alice-gh", label("10", "fbca04"), reviewBy("alice-gh")));
    String thirdPage =
        page(
            false,
            "cursor-3",
            pullRequest("MERGED", "alice-gh", label("100", "fbca04"), reviewBy("alice-gh")));
    mockServer
        .expect(requestTo(GRAPHQL_URL))
        .andRespond(
            withSuccess(
                "{\"data\": {\"r0\": %s}}".formatted(repo("FAILURE", 0, 3, firstPage)),
                MediaType.APPLICATION_JSON));
    mockServer
        .expect(requestTo(GRAPHQL_URL))
        .andExpect(header("Authorization", "Bearer the-token"))
        .andExpect(jsonPath("$.variables.org").value(ORG))
        .andExpect(jsonPath("$.variables.name").value("proj-a"))
        .andExpect(jsonPath("$.variables.after").value("cursor-1"))
        .andExpect(
            content()
                .string(
                    Matchers.containsString(
                        "pullRequests(first: 100, after: $after) { ...PullRequestPage }")))
        .andRespond(
            withSuccess(
                "{\"data\": {\"repository\": {\"pullRequests\": %s}}}".formatted(secondPage),
                MediaType.APPLICATION_JSON));
    mockServer
        .expect(requestTo(GRAPHQL_URL))
        .andExpect(jsonPath("$.variables.after").value("cursor-2"))
        .andRespond(
            withSuccess(
                "{\"data\": {\"repository\": {\"pullRequests\": %s}}}".formatted(thirdPage),
                MediaType.APPLICATION_JSON));

    List<RepoStats> stats =
        service.statsFor(course, List.of(new RepoRequest("proj-a", Set.of("alice-gh"))));

    mockServer.verify();
    assertEquals(
        List.of(
            new RepoStats(
                CiStatus.FAILURE,
                0,
                3,
                3,
                111,
                Map.of("alice-gh", new MemberStats(0, 3, 3, 111)),
                null)),
        stats);
  }

  @Test
  public void a_repository_that_goes_away_between_pages_has_no_more_pull_requests()
      throws Exception {
    String firstPage =
        page(
            true,
            "cursor-1",
            pullRequest("MERGED", "alice-gh", label("1", "fbca04"), reviewBy("alice-gh")));
    mockServer
        .expect(requestTo(GRAPHQL_URL))
        .andRespond(
            withSuccess(
                "{\"data\": {\"r0\": %s}}".formatted(repo("PENDING", 1, 1, firstPage)),
                MediaType.APPLICATION_JSON));
    mockServer
        .expect(requestTo(GRAPHQL_URL))
        .andRespond(withSuccess("{\"data\": {\"repository\": null}}", MediaType.APPLICATION_JSON));

    List<RepoStats> stats =
        service.statsFor(course, List.of(new RepoRequest("proj-a", Set.of("alice-gh"))));

    mockServer.verify();
    assertEquals(
        List.of(
            new RepoStats(
                CiStatus.PENDING,
                1,
                1,
                1,
                1,
                Map.of("alice-gh", new MemberStats(0, 1, 1, 1)),
                null)),
        stats);
  }

  @Test
  public void a_repository_without_checks_or_a_default_branch_has_no_ci_status() throws Exception {
    String emptyPage = page(false, "", "");
    String noBranch =
        """
        {"defaultBranchRef": null,
         "openPullRequests": {"totalCount": 0},
         "mergedPullRequests": {"totalCount": 0},
         "pullRequests": %s}"""
            .formatted(emptyPage);
    mockServer
        .expect(requestTo(GRAPHQL_URL))
        .andRespond(
            withSuccess(
                "{\"data\": {\"r0\": %s, \"r1\": %s}}"
                    .formatted(repo(null, 0, 0, emptyPage), noBranch),
                MediaType.APPLICATION_JSON));

    List<RepoStats> stats =
        service.statsFor(
            course,
            List.of(new RepoRequest("proj-a", Set.of()), new RepoRequest("proj-b", Set.of())));

    mockServer.verify();
    assertEquals(
        List.of(
            new RepoStats(CiStatus.NONE, 0, 0, 0, 0, Map.of(), null),
            new RepoStats(CiStatus.NONE, 0, 0, 0, 0, Map.of(), null)),
        stats);
  }

  @Test
  public void as_many_repositories_as_one_query_takes_are_asked_about_in_one_query()
      throws Exception {
    int count = TeamProjectStatsService.REPOS_PER_QUERY;
    List<RepoRequest> repos =
        IntStream.range(0, count).mapToObj(i -> new RepoRequest("repo-" + i, Set.of())).toList();
    String allMissing =
        IntStream.range(0, count)
            .mapToObj(i -> "\"r" + i + "\": null")
            .reduce((a, b) -> a + ", " + b)
            .orElseThrow();
    // only one request is expected; a second one would fail the test
    mockServer
        .expect(requestTo(GRAPHQL_URL))
        .andExpect(jsonPath("$.variables.n24").value("repo-24"))
        .andRespond(
            withSuccess("{\"data\": {%s}}".formatted(allMissing), MediaType.APPLICATION_JSON));

    List<RepoStats> stats = service.statsFor(course, repos);

    mockServer.verify();
    assertEquals(count, stats.size());
  }

  @Test
  public void more_repositories_than_one_query_takes_are_asked_about_in_several_queries()
      throws Exception {
    int count = TeamProjectStatsService.REPOS_PER_QUERY + 1;
    List<RepoRequest> repos =
        IntStream.range(0, count).mapToObj(i -> new RepoRequest("repo-" + i, Set.of())).toList();
    String allMissing =
        IntStream.range(0, TeamProjectStatsService.REPOS_PER_QUERY)
            .mapToObj(i -> "\"r" + i + "\": null")
            .reduce((a, b) -> a + ", " + b)
            .orElseThrow();
    mockServer
        .expect(requestTo(GRAPHQL_URL))
        .andExpect(jsonPath("$.variables.n0").value("repo-0"))
        .andExpect(jsonPath("$.variables.n24").value("repo-24"))
        .andExpect(jsonPath("$.variables.n25").doesNotExist())
        .andRespond(
            withSuccess("{\"data\": {%s}}".formatted(allMissing), MediaType.APPLICATION_JSON));
    mockServer
        .expect(requestTo(GRAPHQL_URL))
        .andExpect(jsonPath("$.variables.n0").value("repo-25"))
        .andExpect(jsonPath("$.variables.n1").doesNotExist())
        .andRespond(withSuccess("{\"data\": {\"r0\": null}}", MediaType.APPLICATION_JSON));

    List<RepoStats> stats = service.statsFor(course, repos);

    mockServer.verify();
    assertEquals(count, stats.size());
    assertEquals(
        "Repository ucsb-cs156-s26/repo-0 was not found on GitHub, or the GitHub app cannot read"
            + " it.",
        stats.get(0).error());
    assertEquals(
        "Repository ucsb-cs156-s26/repo-25 was not found on GitHub, or the GitHub app cannot read"
            + " it.",
        stats.get(25).error());
  }

  @Test
  public void ci_status_follows_githubs_status_state() {
    assertEquals(CiStatus.SUCCESS, TeamProjectStatsService.ciStatus("SUCCESS"));
    assertEquals(CiStatus.FAILURE, TeamProjectStatsService.ciStatus("FAILURE"));
    assertEquals(CiStatus.FAILURE, TeamProjectStatsService.ciStatus("ERROR"));
    assertEquals(CiStatus.PENDING, TeamProjectStatsService.ciStatus("PENDING"));
    assertEquals(CiStatus.PENDING, TeamProjectStatsService.ciStatus("EXPECTED"));
    assertEquals(CiStatus.NONE, TeamProjectStatsService.ciStatus(""));
  }

  @Test
  public void points_are_the_whole_number_a_label_is_named() {
    assertEquals(3, TeamProjectStatsService.points("3"));
    assertEquals(13, TeamProjectStatsService.points(" 13 "));
    assertEquals(-1, TeamProjectStatsService.points("-1"));
    assertEquals(0, TeamProjectStatsService.points("3 points"));
    assertEquals(0, TeamProjectStatsService.points("1.5"));
    assertEquals(0, TeamProjectStatsService.points(""));
  }
}

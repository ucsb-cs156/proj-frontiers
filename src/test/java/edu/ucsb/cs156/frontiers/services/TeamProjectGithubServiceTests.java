package edu.ucsb.cs156.frontiers.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService.TeamRepoAccess;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService.TeamRepoCheck;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

@ExtendWith(MockitoExtension.class)
public class TeamProjectGithubServiceTests {

  @Mock private JwtService jwtService;
  @Mock private RestTemplate restTemplate;
  @Mock private RestTemplateBuilder restTemplateBuilder;

  private TeamProjectGithubService service;

  private final Course course =
      Course.builder().id(1L).orgName("ucsb-cs156-s26").installationId("123").build();

  private static final String REPO_URL =
      "https://api.github.com/repos/ucsb-cs156-s26/proj-courses-s26-01";
  private static final String TEAM_URL = "https://api.github.com/orgs/ucsb-cs156-s26/teams/s26-01";
  private static final String TEAM_REPO_URL =
      "https://api.github.com/orgs/ucsb-cs156-s26/teams/s26-01/repos/ucsb-cs156-s26/Proj-Courses-S26-01";

  @BeforeEach
  public void setup() throws Exception {
    when(restTemplateBuilder.connectTimeout(any())).thenReturn(restTemplateBuilder);
    when(restTemplateBuilder.readTimeout(any())).thenReturn(restTemplateBuilder);
    when(restTemplateBuilder.build()).thenReturn(restTemplate);
    service = new TeamProjectGithubService(jwtService, new ObjectMapper(), restTemplateBuilder);
    when(jwtService.getInstallationToken(course)).thenReturn("the-token");
  }

  private void reply(String url, String body) {
    when(restTemplate.exchange(
            eq(url), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)))
        .thenReturn(ResponseEntity.ok(body));
  }

  private void replyNotFound(String url) {
    when(restTemplate.exchange(
            eq(url), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)))
        .thenThrow(new HttpClientErrorException(HttpStatus.NOT_FOUND));
  }

  /** GitHub spells the repository with capitals, to show that its spelling is used after step 1. */
  private void repoAndTeamExist() {
    reply(REPO_URL, "{\"name\": \"Proj-Courses-S26-01\", \"full_name\": \"x\"}");
    reply(TEAM_URL, "{\"id\": 5, \"name\": \"s26-01\", \"slug\": \"s26-01\"}");
  }

  private TeamRepoCheck check() throws Exception {
    return service.checkTeamRepoAccess(course, "s26-01", "proj-courses-s26-01");
  }

  private void teamRepoPermissions(String permissions) {
    reply(
        TEAM_REPO_URL,
        "{\"name\": \"Proj-Courses-S26-01\", \"permissions\": %s}".formatted(permissions));
  }

  @Test
  public void a_repo_that_does_not_exist_is_reported_and_nothing_else_is_asked() throws Exception {
    replyNotFound(REPO_URL);

    assertEquals(new TeamRepoCheck(TeamRepoAccess.REPO_NOT_FOUND, "proj-courses-s26-01"), check());
    verify(restTemplate, never())
        .exchange(eq(TEAM_URL), any(HttpMethod.class), any(HttpEntity.class), eq(String.class));
  }

  @Test
  public void a_team_that_does_not_exist_is_reported_with_githubs_spelling_of_the_repo()
      throws Exception {
    reply(REPO_URL, "{\"name\": \"Proj-Courses-S26-01\"}");
    replyNotFound(TEAM_URL);

    assertEquals(new TeamRepoCheck(TeamRepoAccess.TEAM_NOT_FOUND, "Proj-Courses-S26-01"), check());
    verify(restTemplate, never())
        .exchange(
            eq(TEAM_REPO_URL), any(HttpMethod.class), any(HttpEntity.class), eq(String.class));
  }

  @Test
  public void a_team_with_no_access_to_the_repo() throws Exception {
    repoAndTeamExist();
    replyNotFound(TEAM_REPO_URL);

    assertEquals(new TeamRepoCheck(TeamRepoAccess.NO_ACCESS, "Proj-Courses-S26-01"), check());
  }

  @Test
  public void a_team_that_can_only_read_or_triage() throws Exception {
    repoAndTeamExist();
    teamRepoPermissions(
        "{\"admin\": false, \"maintain\": false, \"push\": false, \"triage\": true, \"pull\": true}");

    assertEquals(new TeamRepoCheck(TeamRepoAccess.READ_ONLY, "Proj-Courses-S26-01"), check());
  }

  @Test
  public void an_answer_with_no_permissions_is_read_only() throws Exception {
    repoAndTeamExist();
    reply(TEAM_REPO_URL, "{\"name\": \"Proj-Courses-S26-01\"}");

    assertEquals(new TeamRepoCheck(TeamRepoAccess.READ_ONLY, "Proj-Courses-S26-01"), check());
  }

  @Test
  public void write_permission_is_enough() throws Exception {
    repoAndTeamExist();
    teamRepoPermissions("{\"admin\": false, \"maintain\": false, \"push\": true, \"pull\": true}");

    assertEquals(new TeamRepoCheck(TeamRepoAccess.WRITE, "Proj-Courses-S26-01"), check());
  }

  @Test
  public void maintain_permission_is_enough() throws Exception {
    repoAndTeamExist();
    teamRepoPermissions("{\"admin\": false, \"maintain\": true, \"push\": false, \"pull\": true}");

    assertEquals(new TeamRepoCheck(TeamRepoAccess.WRITE, "Proj-Courses-S26-01"), check());
  }

  @Test
  public void admin_permission_is_enough() throws Exception {
    repoAndTeamExist();
    teamRepoPermissions("{\"admin\": true, \"maintain\": false, \"push\": false, \"pull\": true}");

    assertEquals(new TeamRepoCheck(TeamRepoAccess.WRITE, "Proj-Courses-S26-01"), check());
  }

  @Test
  public void every_request_is_authorized_and_the_last_asks_for_the_repository_and_permissions()
      throws Exception {
    repoAndTeamExist();
    teamRepoPermissions("{\"push\": true}");

    check();

    @SuppressWarnings("unchecked")
    ArgumentCaptor<HttpEntity<String>> entities = ArgumentCaptor.forClass(HttpEntity.class);
    ArgumentCaptor<String> urls = ArgumentCaptor.forClass(String.class);
    verify(restTemplate, org.mockito.Mockito.times(3))
        .exchange(urls.capture(), eq(HttpMethod.GET), entities.capture(), eq(String.class));
    assertEquals(List.of(REPO_URL, TEAM_URL, TEAM_REPO_URL), urls.getAllValues());
    List<String> accepts =
        entities.getAllValues().stream()
            .map(entity -> entity.getHeaders().getFirst("Accept"))
            .toList();
    assertEquals(
        List.of(
            "application/vnd.github+json",
            "application/vnd.github+json",
            "application/vnd.github.v3.repository+json"),
        accepts);
    for (HttpEntity<String> entity : entities.getAllValues()) {
      assertEquals("Bearer the-token", entity.getHeaders().getFirst("Authorization"));
      assertEquals("2022-11-28", entity.getHeaders().getFirst("X-GitHub-Api-Version"));
    }
  }

  @Test
  public void an_error_other_than_not_found_is_passed_on() throws Exception {
    when(restTemplate.exchange(
            eq(REPO_URL), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)))
        .thenThrow(new HttpClientErrorException(HttpStatus.FORBIDDEN));

    HttpClientErrorException e = assertThrows(HttpClientErrorException.class, this::check);
    assertEquals(403, e.getStatusCode().value());
  }
}

package edu.ucsb.cs156.frontiers.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.CourseStaff;
import edu.ucsb.cs156.frontiers.entities.RosterStudent;
import edu.ucsb.cs156.frontiers.entities.Team;
import edu.ucsb.cs156.frontiers.entities.TeamMember;
import edu.ucsb.cs156.frontiers.enums.OrgStatus;
import edu.ucsb.cs156.frontiers.enums.PullRequestCreationPolicy;
import edu.ucsb.cs156.frontiers.enums.RepositoryPermissions;
import edu.ucsb.cs156.frontiers.repositories.TeamRepository;
import edu.ucsb.cs156.frontiers.services.wiremock.WiremockService;
import edu.ucsb.cs156.frontiers.testconfig.TestConfig;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.client.RestClientTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.HttpClientErrorException;

@RestClientTest(RepositoryService.class)
@Import(TestConfig.class)
public class RepositoryServiceTests {
  @MockitoBean private JwtService jwtService;
  @MockitoBean private GithubTeamService githubTeamService;
  @MockitoBean private TeamRepository teamRepository;

  @Autowired private MockRestServiceServer mockRestServiceServer;

  @MockitoBean private WiremockService wiremockService;

  @Autowired RepositoryService repositoryService;

  @Autowired private ObjectMapper objectMapper;

  Course course = Course.builder().orgName("ucsb-cs156").installationId("1234").build();

  @BeforeEach
  public void setup() throws Exception {
    doReturn("real.installation.token").when(jwtService).getInstallationToken(eq(course));
  }

  @Test
  public void repo_already_exists_test() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(content().json("{\"private\": false}"))
        .andRespond(withSuccess());

    Map<String, Object> provisionBody = new HashMap<>();
    provisionBody.put("permission", "push");
    String provisionBodyJson = objectMapper.writeValueAsString(provisionBody);
    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/repos/ucsb-cs156/repo1-student1/collaborators/student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(provisionBodyJson))
        .andRespond(withNoContent());

    RosterStudent student = RosterStudent.builder().githubLogin("student1").build();

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createStudentRepository(
            course, student, "repo1", false, RepositoryPermissions.WRITE);
    assertEquals(
        Optional.of(new RepositoryService.RepositoryCreationResult("repo1-student1", false)),
        result);
    mockRestServiceServer.verify();
  }

  @Test
  public void existing_repo_is_made_private_when_assignment_is_private() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-student1"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(content().json("{\"private\": true}"))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/repos/ucsb-cs156/repo1-student1/collaborators/student1"))
        .andExpect(method(HttpMethod.PUT))
        .andRespond(withNoContent());

    RosterStudent student = RosterStudent.builder().githubLogin("student1").build();

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createStudentRepository(
            course, student, "repo1", true, RepositoryPermissions.WRITE);
    assertEquals(
        Optional.of(new RepositoryService.RepositoryCreationResult("repo1-student1", false)),
        result);
    mockRestServiceServer.verify();
  }

  @Test
  public void existing_staff_repo_is_made_private_when_assignment_is_private() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-staff1"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-staff1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(content().json("{\"private\": true}"))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(
            requestTo("https://api.github.com/repos/ucsb-cs156/repo1-staff1/collaborators/staff1"))
        .andExpect(method(HttpMethod.PUT))
        .andRespond(withNoContent());

    CourseStaff staff = CourseStaff.builder().githubLogin("staff1").build();

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createStaffRepository(
            course, staff, "repo1", true, RepositoryPermissions.WRITE);
    assertEquals(
        Optional.of(new RepositoryService.RepositoryCreationResult("repo1-staff1", false)), result);
    mockRestServiceServer.verify();
  }

  @Test
  public void refused_visibility_change_of_existing_repo_propagates() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-student1"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-student1"))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(content().json("{\"private\": false}"))
        .andRespond(withForbiddenRequest());

    RosterStudent student = RosterStudent.builder().githubLogin("student1").build();

    HttpClientErrorException thrown =
        assertThrows(
            HttpClientErrorException.class,
            () ->
                repositoryService.createStudentRepository(
                    course, student, "repo1", false, RepositoryPermissions.WRITE));
    assertEquals(HttpStatus.FORBIDDEN, thrown.getStatusCode());
    // No collaborator request was sent: the failure is reported, not hidden
    mockRestServiceServer.verify();
  }

  @Test
  public void successfully_creates_repo_public() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withResourceNotFound());

    Map<String, Object> createBody = new HashMap<>();
    createBody.put("name", "repo1-student1");
    createBody.put("private", false);
    String createBodyJson = objectMapper.writeValueAsString(createBody);

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/orgs/ucsb-cs156/repos"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.POST))
        .andExpect(content().json(createBodyJson))
        .andRespond(withSuccess());

    Map<String, Object> provisionBody = new HashMap<>();
    provisionBody.put("permission", "admin");
    String provisionBodyJson = objectMapper.writeValueAsString(provisionBody);
    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/repos/ucsb-cs156/repo1-student1/collaborators/student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(provisionBodyJson))
        .andRespond(withSuccess());

    RosterStudent student = RosterStudent.builder().githubLogin("student1").build();

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createStudentRepository(
            course, student, "repo1", false, RepositoryPermissions.ADMIN);
    assertEquals(
        Optional.of(new RepositoryService.RepositoryCreationResult("repo1-student1", true)),
        result);

    mockRestServiceServer.verify();
  }

  @Test
  public void successfully_creates_repo_private() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withResourceNotFound());

    Map<String, Object> createBody = new HashMap<>();
    createBody.put("name", "repo1-student1");
    createBody.put("private", true);
    String createBodyJson = objectMapper.writeValueAsString(createBody);

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/orgs/ucsb-cs156/repos"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.POST))
        .andExpect(content().json(createBodyJson))
        .andRespond(withSuccess());

    Map<String, Object> provisionBody = new HashMap<>();
    provisionBody.put("permission", "push");
    String provisionBodyJson = objectMapper.writeValueAsString(provisionBody);
    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/repos/ucsb-cs156/repo1-student1/collaborators/student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(provisionBodyJson))
        .andRespond(withSuccess());

    RosterStudent student = RosterStudent.builder().githubLogin("student1").build();

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createStudentRepository(
            course, student, "repo1", true, RepositoryPermissions.WRITE);
    assertEquals(
        Optional.of(new RepositoryService.RepositoryCreationResult("repo1-student1", true)),
        result);

    mockRestServiceServer.verify();
  }

  @Test
  public void exits_if_not_not_found() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withForbiddenRequest());

    RosterStudent student = RosterStudent.builder().githubLogin("student1").build();

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createStudentRepository(
            course, student, "repo1", false, RepositoryPermissions.WRITE);
    assertEquals(Optional.empty(), result);
    mockRestServiceServer.verify();
  }

  @Test
  public void warn_on_not_no_content() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(content().json("{\"private\": false}"))
        .andRespond(withSuccess());

    Map<String, Object> provisionBody = new HashMap<>();
    provisionBody.put("permission", "push");
    String provisionBodyJson = objectMapper.writeValueAsString(provisionBody);
    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/repos/ucsb-cs156/repo1-student1/collaborators/student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(provisionBodyJson))
        .andRespond(withForbiddenRequest());

    RosterStudent student = RosterStudent.builder().githubLogin("student1").build();

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createStudentRepository(
            course, student, "repo1", false, RepositoryPermissions.WRITE);
    assertEquals(
        Optional.of(new RepositoryService.RepositoryCreationResult("repo1-student1", false)),
        result);
    mockRestServiceServer.verify();
  }

  @Test
  public void successfully_creates_staff_repo_public() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-staff1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withResourceNotFound());

    Map<String, Object> createBody = new HashMap<>();
    createBody.put("name", "repo1-staff1");
    createBody.put("private", false);
    String createBodyJson = objectMapper.writeValueAsString(createBody);

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/orgs/ucsb-cs156/repos"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.POST))
        .andExpect(content().json(createBodyJson))
        .andRespond(withSuccess());

    Map<String, Object> provisionBody = new HashMap<>();
    provisionBody.put("permission", "admin");
    String provisionBodyJson = objectMapper.writeValueAsString(provisionBody);

    mockRestServiceServer
        .expect(
            requestTo("https://api.github.com/repos/ucsb-cs156/repo1-staff1/collaborators/staff1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(provisionBodyJson))
        .andRespond(withSuccess());

    CourseStaff staff = CourseStaff.builder().githubLogin("staff1").build();

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createStaffRepository(
            course, staff, "repo1", false, RepositoryPermissions.ADMIN);
    assertEquals(
        Optional.of(new RepositoryService.RepositoryCreationResult("repo1-staff1", true)), result);

    mockRestServiceServer.verify();
  }

  @Test
  public void team_repo_already_exists_test() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(content().json("{\"private\": false}"))
        .andRespond(withSuccess());

    Map<String, Object> provisionBody = new HashMap<>();
    provisionBody.put("permission", "push");
    String provisionBodyJson = objectMapper.writeValueAsString(provisionBody);
    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/organizations/1/team/12345/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(provisionBodyJson))
        .andRespond(withNoContent());

    RosterStudent student = RosterStudent.builder().githubLogin("student1").build();
    Team team = Team.builder().name("test-team").githubTeamSlug("test-team").build();
    TeamMember member = TeamMember.builder().rosterStudent(student).build();
    team.setTeamMembers(List.of(member));
    team.setGithubTeamId(12345);

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createTeamRepository(
            course, team, "repo1", false, RepositoryPermissions.WRITE, 1);
    assertEquals(
        Optional.of(new RepositoryService.RepositoryCreationResult("repo1-test-team", false)),
        result);
    mockRestServiceServer.verify();
  }

  @Test
  public void existing_team_repo_is_made_private_when_assignment_is_private() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(content().json("{\"private\": true}"))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/organizations/1/team/12345/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(method(HttpMethod.PUT))
        .andRespond(withNoContent());

    Team team =
        Team.builder().name("test-team").githubTeamSlug("test-team").githubTeamId(12345).build();

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createTeamRepository(
            course, team, "repo1", true, RepositoryPermissions.WRITE, 1);
    assertEquals(
        Optional.of(new RepositoryService.RepositoryCreationResult("repo1-test-team", false)),
        result);
    mockRestServiceServer.verify();
  }

  @Test
  public void refused_visibility_change_of_existing_team_repo_propagates() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(method(HttpMethod.PATCH))
        .andRespond(withForbiddenRequest());

    Team team =
        Team.builder().name("test-team").githubTeamSlug("test-team").githubTeamId(12345).build();

    HttpClientErrorException thrown =
        assertThrows(
            HttpClientErrorException.class,
            () ->
                repositoryService.createTeamRepository(
                    course, team, "repo1", false, RepositoryPermissions.WRITE, 1));
    assertEquals(HttpStatus.FORBIDDEN, thrown.getStatusCode());
    mockRestServiceServer.verify();
  }

  @Test
  public void successfully_creates_team_repo_public() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-test-team1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withResourceNotFound());

    Map<String, Object> createBody = new HashMap<>();
    createBody.put("name", "repo1-test-team1");
    createBody.put("private", false);
    String createBodyJson = objectMapper.writeValueAsString(createBody);

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/orgs/ucsb-cs156/repos"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.POST))
        .andExpect(content().json(createBodyJson))
        .andRespond(withSuccess());

    Map<String, Object> provisionBody = new HashMap<>();
    provisionBody.put("permission", "admin");
    String provisionBodyJson = objectMapper.writeValueAsString(provisionBody);
    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/organizations/1/team/123456/repos/ucsb-cs156/repo1-test-team1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(provisionBodyJson))
        .andRespond(withSuccess());

    RosterStudent student1 =
        RosterStudent.builder().githubLogin("student1").orgStatus(OrgStatus.MEMBER).build();
    TeamMember member1 = TeamMember.builder().rosterStudent(student1).build();
    RosterStudent student2 =
        RosterStudent.builder().githubLogin("student2").orgStatus(OrgStatus.MEMBER).build();
    TeamMember member2 = TeamMember.builder().rosterStudent(student2).build();
    RosterStudent student3 =
        RosterStudent.builder().githubLogin("student3").orgStatus(OrgStatus.MEMBER).build();
    TeamMember member3 = TeamMember.builder().rosterStudent(student3).build();
    Team team1 = Team.builder().name("test-team1").githubTeamSlug("test-team1").build();
    team1.setTeamMembers(List.of(member1, member2, member3));
    team1.setGithubTeamId(123456);

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createTeamRepository(
            course, team1, "repo1", false, RepositoryPermissions.ADMIN, 1);
    assertEquals(
        Optional.of(new RepositoryService.RepositoryCreationResult("repo1-test-team1", true)),
        result);
    mockRestServiceServer.verify();
  }

  @Test
  public void successfully_creates_team_repo_private() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withResourceNotFound());

    Map<String, Object> createBody = new HashMap<>();
    createBody.put("name", "repo1-test-team");
    createBody.put("private", true);
    String createBodyJson = objectMapper.writeValueAsString(createBody);

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/orgs/ucsb-cs156/repos"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.POST))
        .andExpect(content().json(createBodyJson))
        .andRespond(withSuccess());

    Map<String, Object> provisionBody = new HashMap<>();
    provisionBody.put("permission", "push");
    String provisionBodyJson = objectMapper.writeValueAsString(provisionBody);
    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/organizations/1/team/1234567/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(provisionBodyJson))
        .andRespond(withSuccess());

    RosterStudent student = RosterStudent.builder().githubLogin("student1").build();
    Team team = Team.builder().name("test-team").githubTeamSlug("test-team").build();
    TeamMember member = TeamMember.builder().rosterStudent(student).build();
    team.setTeamMembers(List.of(member));
    team.setGithubTeamId(1234567);

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createTeamRepository(
            course, team, "repo1", true, RepositoryPermissions.WRITE, 1);
    assertEquals(
        Optional.of(new RepositoryService.RepositoryCreationResult("repo1-test-team", true)),
        result);
    mockRestServiceServer.verify();
  }

  @Test
  public void exits_if_team_repo_not_not_found() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withForbiddenRequest());

    RosterStudent student = RosterStudent.builder().githubLogin("student1").build();
    Team team = Team.builder().name("test-team").githubTeamSlug("test-team").build();
    TeamMember member = TeamMember.builder().rosterStudent(student).build();
    team.setTeamMembers(List.of(member));

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createTeamRepository(
            course, team, "repo1", false, RepositoryPermissions.WRITE, 1);
    assertEquals(Optional.empty(), result);
    mockRestServiceServer.verify();
  }

  @Test
  public void warn_on_team_repo_not_no_content() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(content().json("{\"private\": false}"))
        .andRespond(withSuccess());

    Map<String, Object> provisionBody = new HashMap<>();
    provisionBody.put("permission", "push");
    String provisionBodyJson = objectMapper.writeValueAsString(provisionBody);
    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/organizations/1/team/12345/repos/ucsb-cs156/repo1-test-team"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(provisionBodyJson))
        .andRespond(withForbiddenRequest());

    RosterStudent student = RosterStudent.builder().githubLogin("student1").build();
    Team team = Team.builder().name("test-team").githubTeamSlug("test-team").build();
    TeamMember member = TeamMember.builder().rosterStudent(student).build();
    team.setTeamMembers(List.of(member));
    team.setGithubTeamId(12345);

    Optional<RepositoryService.RepositoryCreationResult> result =
        repositoryService.createTeamRepository(
            course, team, "repo1", false, RepositoryPermissions.WRITE, 1);
    assertEquals(
        Optional.of(new RepositoryService.RepositoryCreationResult("repo1-test-team", false)),
        result);
    mockRestServiceServer.verify();
  }

  @Test
  public void team_repo_fetches_and_persists_slug_when_missing() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-actual-team-slug"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-actual-team-slug"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(content().json("{\"private\": false}"))
        .andRespond(withSuccess());

    Map<String, Object> provisionBody = new HashMap<>();
    provisionBody.put("permission", "push");
    String provisionBodyJson = objectMapper.writeValueAsString(provisionBody);
    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/organizations/1/team/12345/repos/ucsb-cs156/repo1-actual-team-slug"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(provisionBodyJson))
        .andRespond(withNoContent());

    Team team = Team.builder().name("Display Name").githubTeamId(12345).build();

    doReturn(new GithubTeamService.GithubTeamInfo(12345, "Display Name", "actual-team-slug"))
        .when(githubTeamService)
        .getTeamInfoById(1, 12345, course);
    doReturn(team).when(teamRepository).save(team);

    repositoryService.createTeamRepository(
        course, team, "repo1", false, RepositoryPermissions.WRITE, 1);

    mockRestServiceServer.verify();
    verify(teamRepository).save(team);
    assertEquals("actual-team-slug", team.getGithubTeamSlug());
  }

  @Test
  public void team_repo_uses_existing_slug_without_lookup_or_save() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-existing-slug"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-existing-slug"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(content().json("{\"private\": false}"))
        .andRespond(withSuccess());

    Map<String, Object> provisionBody = new HashMap<>();
    provisionBody.put("permission", "push");
    String provisionBodyJson = objectMapper.writeValueAsString(provisionBody);
    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/organizations/1/team/12345/repos/ucsb-cs156/repo1-existing-slug"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(provisionBodyJson))
        .andRespond(withNoContent());

    Team team =
        Team.builder()
            .name("Display Name")
            .githubTeamId(12345)
            .githubTeamSlug("existing-slug")
            .build();

    repositoryService.createTeamRepository(
        course, team, "repo1", false, RepositoryPermissions.WRITE, 1);

    mockRestServiceServer.verify();
    verify(githubTeamService, never()).getTeamInfoById(any(), any(), any());
    verify(teamRepository, never()).save(any());
  }

  @Test
  public void team_repo_falls_back_when_existing_slug_is_blank() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-actual-team-slug"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess());

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/repo1-actual-team-slug"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(content().json("{\"private\": false}"))
        .andRespond(withSuccess());

    Map<String, Object> provisionBody = new HashMap<>();
    provisionBody.put("permission", "push");
    String provisionBodyJson = objectMapper.writeValueAsString(provisionBody);
    mockRestServiceServer
        .expect(
            requestTo(
                "https://api.github.com/organizations/1/team/12345/repos/ucsb-cs156/repo1-actual-team-slug"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(provisionBodyJson))
        .andRespond(withNoContent());

    Team team =
        Team.builder().name("Display Name").githubTeamId(12345).githubTeamSlug("   ").build();

    doReturn(new GithubTeamService.GithubTeamInfo(12345, "Display Name", "actual-team-slug"))
        .when(githubTeamService)
        .getTeamInfoById(1, 12345, course);
    doReturn(team).when(teamRepository).save(team);

    repositoryService.createTeamRepository(
        course, team, "repo1", false, RepositoryPermissions.WRITE, 1);

    mockRestServiceServer.verify();
    verify(githubTeamService).getTeamInfoById(1, 12345, course);
    verify(teamRepository).save(team);
    assertEquals("actual-team-slug", team.getGithubTeamSlug());
  }

  @Test
  public void team_repo_throws_when_slug_missing_and_team_id_missing() {
    Team team = Team.builder().name("Display Name").build();

    IllegalStateException e =
        assertThrows(
            IllegalStateException.class,
            () ->
                repositoryService.createTeamRepository(
                    course, team, "repo1", false, RepositoryPermissions.WRITE, 1));

    assertEquals(
        "Cannot create team repository without a GitHub team ID for team 'Display Name'",
        e.getMessage());
    verifyNoInteractions(githubTeamService, teamRepository);
  }

  @Test
  public void team_repo_throws_when_fetched_team_info_is_null() throws Exception {
    Team team = Team.builder().name("Display Name").githubTeamId(12345).build();

    doReturn(null).when(githubTeamService).getTeamInfoById(1, 12345, course);

    IllegalStateException e =
        assertThrows(
            IllegalStateException.class,
            () ->
                repositoryService.createTeamRepository(
                    course, team, "repo1", false, RepositoryPermissions.WRITE, 1));

    assertEquals("Cannot determine GitHub team slug for team 'Display Name'", e.getMessage());
    verify(teamRepository, never()).save(any());
  }

  @Test
  public void team_repo_throws_when_fetched_team_slug_is_blank() throws Exception {
    Team team = Team.builder().name("Display Name").githubTeamId(12345).build();

    doReturn(new GithubTeamService.GithubTeamInfo(12345, "Display Name", "   "))
        .when(githubTeamService)
        .getTeamInfoById(1, 12345, course);

    IllegalStateException e =
        assertThrows(
            IllegalStateException.class,
            () ->
                repositoryService.createTeamRepository(
                    course, team, "repo1", false, RepositoryPermissions.WRITE, 1));

    assertEquals("Cannot determine GitHub team slug for team 'Display Name'", e.getMessage());
    verify(teamRepository, never()).save(any());
  }

  @Test
  public void team_repo_throws_when_fetched_team_slug_is_null() throws Exception {
    Team team = Team.builder().name("Display Name").githubTeamId(12345).build();

    doReturn(new GithubTeamService.GithubTeamInfo(12345, "Display Name", null))
        .when(githubTeamService)
        .getTeamInfoById(1, 12345, course);

    IllegalStateException e =
        assertThrows(
            IllegalStateException.class,
            () ->
                repositoryService.createTeamRepository(
                    course, team, "repo1", false, RepositoryPermissions.WRITE, 1));

    assertEquals("Cannot determine GitHub team slug for team 'Display Name'", e.getMessage());
    verify(teamRepository, never()).save(any());
  }

  @Test
  public void getRepositoriesMatchingPrefix_filters_matching_repositories() throws Exception {
    String response =
        """
        [
          {"name": "lab01-student1", "full_name": "ucsb-cs156/lab01-student1"},
          {"name": "lab01-student2", "full_name": "ucsb-cs156/lab01-student2"},
          {"name": "other-student3", "full_name": "ucsb-cs156/other-student3"}
        ]
        """;

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/orgs/ucsb-cs156/repos?per_page=100&page=1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess(response, MediaType.APPLICATION_JSON));

    List<RepositoryService.GithubRepository> repos =
        repositoryService.getRepositoriesMatchingPrefix(course, "lab01");

    assertEquals(2, repos.size());
    assertEquals("lab01-student1", repos.get(0).name());
    assertEquals("ucsb-cs156/lab01-student1", repos.get(0).fullName());
    assertEquals("lab01-student2", repos.get(1).name());
    mockRestServiceServer.verify();
  }

  @Test
  public void getRepositoriesMatchingPrefix_returns_empty_list_when_no_repositories_match()
      throws Exception {
    String response =
        """
        [
          {"name": "other-student1", "full_name": "ucsb-cs156/other-student1"}
        ]
        """;

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/orgs/ucsb-cs156/repos?per_page=100&page=1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess(response, MediaType.APPLICATION_JSON));

    List<RepositoryService.GithubRepository> repos =
        repositoryService.getRepositoriesMatchingPrefix(course, "lab01");

    assertTrue(repos.isEmpty());
    mockRestServiceServer.verify();
  }

  @Test
  public void getRepositoriesMatchingPrefix_propagates_github_api_errors() {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/orgs/ucsb-cs156/repos?per_page=100&page=1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withForbiddenRequest());

    assertThrows(
        HttpClientErrorException.class,
        () -> repositoryService.getRepositoriesMatchingPrefix(course, "lab01"));
    mockRestServiceServer.verify();
  }

  @Test
  public void getRepositoriesMatchingPrefix_follows_pagination_across_pages() throws Exception {
    mockRestServiceServer
        .expect(requestTo("https://api.github.com/orgs/ucsb-cs156/repos?per_page=100&page=1"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess(repoPageJson("lab01", 100), MediaType.APPLICATION_JSON));

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/orgs/ucsb-cs156/repos?per_page=100&page=2"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess(repoPageJson("lab01", 37), MediaType.APPLICATION_JSON));

    List<RepositoryService.GithubRepository> repos =
        repositoryService.getRepositoriesMatchingPrefix(course, "lab01");

    assertEquals(137, repos.size());
    mockRestServiceServer.verify(); // fails if page 2 was never requested
  }

  /** Builds one page of GitHub's "list org repos" response with {@code count} repos. */
  private String repoPageJson(String prefix, int count) {
    var page = objectMapper.createArrayNode();
    for (int i = 0; i < count; i++) {
      String name = prefix + "-student" + i;
      page.addObject().put("name", name).put("full_name", "ucsb-cs156/" + name);
    }
    return page.toString();
  }

  @Test
  public void isRepositoryEmpty_returns_true_when_commits_response_is_empty_array()
      throws Exception {
    mockRestServiceServer
        .expect(
            requestTo("https://api.github.com/repos/ucsb-cs156/lab01-student1/commits?per_page=1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));

    assertTrue(repositoryService.isRepositoryEmpty(course, "lab01-student1"));
    mockRestServiceServer.verify();
  }

  @Test
  public void isRepositoryEmpty_returns_true_when_github_reports_empty_repository()
      throws Exception {
    mockRestServiceServer
        .expect(
            requestTo("https://api.github.com/repos/ucsb-cs156/lab01-student1/commits?per_page=1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withStatus(HttpStatus.CONFLICT));

    assertTrue(repositoryService.isRepositoryEmpty(course, "lab01-student1"));
    mockRestServiceServer.verify();
  }

  @Test
  public void isRepositoryEmpty_returns_false_when_commits_exist() throws Exception {
    String response =
        """
        [
          {"sha": "abc123"}
        ]
        """;

    mockRestServiceServer
        .expect(
            requestTo("https://api.github.com/repos/ucsb-cs156/lab01-student1/commits?per_page=1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess(response, MediaType.APPLICATION_JSON));

    assertFalse(repositoryService.isRepositoryEmpty(course, "lab01-student1"));
    mockRestServiceServer.verify();
  }

  @Test
  public void isRepositoryEmpty_returns_false_when_commits_response_is_not_an_array()
      throws Exception {
    mockRestServiceServer
        .expect(
            requestTo("https://api.github.com/repos/ucsb-cs156/lab01-student1/commits?per_page=1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

    assertFalse(repositoryService.isRepositoryEmpty(course, "lab01-student1"));
    mockRestServiceServer.verify();
  }

  @Test
  public void isRepositoryEmpty_propagates_unexpected_github_api_errors() {
    mockRestServiceServer
        .expect(
            requestTo("https://api.github.com/repos/ucsb-cs156/lab01-student1/commits?per_page=1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withForbiddenRequest());

    assertThrows(
        HttpClientErrorException.class,
        () -> repositoryService.isRepositoryEmpty(course, "lab01-student1"));
    mockRestServiceServer.verify();
  }

  @Test
  public void deleteRepositoryIfEmpty_deletes_empty_repository() throws Exception {
    mockRestServiceServer
        .expect(
            requestTo("https://api.github.com/repos/ucsb-cs156/lab01-student1/commits?per_page=1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/lab01-student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.DELETE))
        .andRespond(withNoContent());

    assertTrue(repositoryService.deleteRepositoryIfEmpty(course, "lab01-student1"));
    mockRestServiceServer.verify();
  }

  @Test
  public void deleteRepositoryIfEmpty_does_not_delete_non_empty_repository() throws Exception {
    String response =
        """
        [
          {"sha": "abc123"}
        ]
        """;

    mockRestServiceServer
        .expect(
            requestTo("https://api.github.com/repos/ucsb-cs156/lab01-student1/commits?per_page=1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess(response, MediaType.APPLICATION_JSON));

    assertFalse(repositoryService.deleteRepositoryIfEmpty(course, "lab01-student1"));
    mockRestServiceServer.verify();
  }

  @Test
  public void deleteRepositoryIfEmpty_propagates_delete_errors() {
    mockRestServiceServer
        .expect(
            requestTo("https://api.github.com/repos/ucsb-cs156/lab01-student1/commits?per_page=1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess("[]", MediaType.APPLICATION_JSON));

    mockRestServiceServer
        .expect(requestTo("https://api.github.com/repos/ucsb-cs156/lab01-student1"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.DELETE))
        .andRespond(withForbiddenRequest());

    assertThrows(
        HttpClientErrorException.class,
        () -> repositoryService.deleteRepositoryIfEmpty(course, "lab01-student1"));
    mockRestServiceServer.verify();
  }

  // ---- setSignedCommitsRequired ----

  private static final String RULESETS_URL =
      "https://api.github.com/repos/ucsb-cs156/lab01-student1/rulesets";
  private static final String LIST_URL = RULESETS_URL + "?includes_parents=false&per_page=100";

  private static final String SIGNED_COMMITS_RULESET_JSON =
      """
      {
        "name": "Require Signed Commits",
        "target": "branch",
        "enforcement": "active",
        "conditions": { "ref_name": { "include": ["~ALL"], "exclude": ["refs/heads/gh-pages"] } },
        "rules": [ { "type": "required_signatures" } ]
      }
      """;

  private void expectListRulesets(String responseJson) {
    mockRestServiceServer
        .expect(requestTo(LIST_URL))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withSuccess(responseJson, MediaType.APPLICATION_JSON));
  }

  @Test
  public void the_ruleset_name_is_Require_Signed_Commits() {
    assertEquals("Require Signed Commits", RepositoryService.SIGNED_COMMITS_RULESET_NAME);
  }

  @Test
  public void setSignedCommitsRequired_true_creates_the_ruleset_when_there_is_none()
      throws Exception {
    expectListRulesets("[]");
    mockRestServiceServer
        .expect(requestTo(RULESETS_URL))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.POST))
        .andExpect(content().json(SIGNED_COMMITS_RULESET_JSON, true))
        .andRespond(withStatus(HttpStatus.CREATED));

    repositoryService.setSignedCommitsRequired(course, "lab01-student1", true);

    mockRestServiceServer.verify();
  }

  @Test
  public void setSignedCommitsRequired_true_updates_the_ruleset_in_place_when_it_exists()
      throws Exception {
    expectListRulesets(
        """
        [
          { "id": 7, "name": "Something Else", "source_type": "Repository" },
          { "id": 42, "name": "Require Signed Commits", "source_type": "Repository" }
        ]
        """);
    mockRestServiceServer
        .expect(requestTo(RULESETS_URL + "/42"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(SIGNED_COMMITS_RULESET_JSON, true))
        .andRespond(withSuccess());

    repositoryService.setSignedCommitsRequired(course, "lab01-student1", true);

    // nothing was deleted first: the repository is never without the rule
    mockRestServiceServer.verify();
  }

  /** The ruleset, with the given bypass list. */
  private static String signedCommitsRulesetJson(String bypassActorsJson) {
    return SIGNED_COMMITS_RULESET_JSON.replace(
        "\"enforcement\": \"active\",",
        "\"enforcement\": \"active\", \"bypass_actors\": " + bypassActorsJson + ",");
  }

  private static final String ADMINS_BYPASS_JSON =
      """
      [ { "actor_id": 1, "actor_type": "OrganizationAdmin", "bypass_mode": "always" } ]
      """;

  @Test
  public void setSignedCommitsRequired_can_exempt_admins_when_it_creates_the_ruleset()
      throws Exception {
    expectListRulesets("[]");
    mockRestServiceServer
        .expect(requestTo(RULESETS_URL))
        .andExpect(method(HttpMethod.POST))
        .andExpect(content().json(signedCommitsRulesetJson(ADMINS_BYPASS_JSON), true))
        .andRespond(withStatus(HttpStatus.CREATED));

    repositoryService.setSignedCommitsRequired(course, "lab01-student1", true, true);

    mockRestServiceServer.verify();
  }

  @Test
  public void setSignedCommitsRequired_can_exempt_admins_when_it_updates_the_ruleset()
      throws Exception {
    expectListRulesets("[ { \"id\": 42, \"name\": \"Require Signed Commits\" } ]");
    mockRestServiceServer
        .expect(requestTo(RULESETS_URL + "/42"))
        .andExpect(method(HttpMethod.PUT))
        .andExpect(content().json(signedCommitsRulesetJson(ADMINS_BYPASS_JSON), true))
        .andRespond(withSuccess());

    repositoryService.setSignedCommitsRequired(course, "lab01-student1", true, true);

    mockRestServiceServer.verify();
  }

  @Test
  public void setSignedCommitsRequired_not_exempting_admins_sends_an_empty_bypass_list()
      throws Exception {
    expectListRulesets("[ { \"id\": 42, \"name\": \"Require Signed Commits\" } ]");
    mockRestServiceServer
        .expect(requestTo(RULESETS_URL + "/42"))
        .andExpect(method(HttpMethod.PUT))
        // empty, not left out: an exemption that was given before is taken away
        .andExpect(content().json(signedCommitsRulesetJson("[]"), true))
        .andRespond(withSuccess());

    repositoryService.setSignedCommitsRequired(course, "lab01-student1", true, false);

    mockRestServiceServer.verify();
  }

  @Test
  public void setSignedCommitsRequired_false_deletes_the_ruleset_even_if_admins_are_exempt()
      throws Exception {
    expectListRulesets("[ { \"id\": 42, \"name\": \"Require Signed Commits\" } ]");
    mockRestServiceServer
        .expect(requestTo(RULESETS_URL + "/42"))
        .andExpect(method(HttpMethod.DELETE))
        .andRespond(withStatus(HttpStatus.NO_CONTENT));

    repositoryService.setSignedCommitsRequired(course, "lab01-student1", false, true);

    mockRestServiceServer.verify();
  }

  @Test
  public void setSignedCommitsRequired_true_ignores_rulesets_with_other_names() throws Exception {
    expectListRulesets("[ { \"id\": 7, \"name\": \"Require Signed Commits 2\" } ]");
    mockRestServiceServer
        .expect(requestTo(RULESETS_URL))
        .andExpect(method(HttpMethod.POST))
        .andRespond(withStatus(HttpStatus.CREATED));

    repositoryService.setSignedCommitsRequired(course, "lab01-student1", true);

    mockRestServiceServer.verify();
  }

  @Test
  public void setSignedCommitsRequired_false_deletes_the_ruleset_when_it_exists() throws Exception {
    expectListRulesets(
        """
        [
          { "id": 7, "name": "Something Else" },
          { "id": 42, "name": "Require Signed Commits" }
        ]
        """);
    mockRestServiceServer
        .expect(requestTo(RULESETS_URL + "/42"))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.DELETE))
        .andRespond(withStatus(HttpStatus.NO_CONTENT));

    repositoryService.setSignedCommitsRequired(course, "lab01-student1", false);

    mockRestServiceServer.verify();
  }

  @Test
  public void setSignedCommitsRequired_false_changes_nothing_when_there_is_no_ruleset()
      throws Exception {
    expectListRulesets("[ { \"id\": 7, \"name\": \"Something Else\" } ]");

    repositoryService.setSignedCommitsRequired(course, "lab01-student1", false);

    // only the list was asked for
    mockRestServiceServer.verify();
  }

  @Test
  public void setSignedCommitsRequired_propagates_a_refusal_to_list_the_rulesets() {
    mockRestServiceServer
        .expect(requestTo(LIST_URL))
        .andExpect(method(HttpMethod.GET))
        .andRespond(withForbiddenRequest());

    assertThrows(
        HttpClientErrorException.class,
        () -> repositoryService.setSignedCommitsRequired(course, "lab01-student1", true));
    mockRestServiceServer.verify();
  }

  @Test
  public void setSignedCommitsRequired_propagates_a_refusal_to_create_the_ruleset() {
    expectListRulesets("[]");
    mockRestServiceServer
        .expect(requestTo(RULESETS_URL))
        .andExpect(method(HttpMethod.POST))
        .andRespond(withStatus(HttpStatus.FORBIDDEN));

    assertThrows(
        HttpClientErrorException.class,
        () -> repositoryService.setSignedCommitsRequired(course, "lab01-student1", true));
    mockRestServiceServer.verify();
  }

  @Test
  public void setSignedCommitsRequired_propagates_a_refusal_to_delete_the_ruleset() {
    expectListRulesets("[ { \"id\": 42, \"name\": \"Require Signed Commits\" } ]");
    mockRestServiceServer
        .expect(requestTo(RULESETS_URL + "/42"))
        .andExpect(method(HttpMethod.DELETE))
        .andRespond(withStatus(HttpStatus.FORBIDDEN));

    assertThrows(
        HttpClientErrorException.class,
        () -> repositoryService.setSignedCommitsRequired(course, "lab01-student1", false));
    mockRestServiceServer.verify();
  }

  // ---- setPullRequestCreationPolicy ----

  private static final String REPO_URL = "https://api.github.com/repos/ucsb-cs156/lab01-student1";

  @Test
  public void setPullRequestCreationPolicy_COLLABORATORS_ONLY_patches_the_repo() throws Exception {
    mockRestServiceServer
        .expect(requestTo(REPO_URL))
        .andExpect(header("Authorization", "Bearer real.installation.token"))
        .andExpect(header("Accept", "application/vnd.github+json"))
        .andExpect(header("X-GitHub-Api-Version", "2022-11-28"))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(
            content().json("{\"pull_request_creation_policy\":\"collaborators_only\"}", true))
        .andRespond(withSuccess());

    repositoryService.setPullRequestCreationPolicy(
        course, "lab01-student1", PullRequestCreationPolicy.COLLABORATORS_ONLY);

    mockRestServiceServer.verify();
  }

  @Test
  public void setPullRequestCreationPolicy_ALL_patches_the_repo() throws Exception {
    mockRestServiceServer
        .expect(requestTo(REPO_URL))
        .andExpect(method(HttpMethod.PATCH))
        .andExpect(content().json("{\"pull_request_creation_policy\":\"all\"}", true))
        .andRespond(withSuccess());

    repositoryService.setPullRequestCreationPolicy(
        course, "lab01-student1", PullRequestCreationPolicy.ALL);

    mockRestServiceServer.verify();
  }

  @Test
  public void setPullRequestCreationPolicy_propagates_a_refusal() {
    mockRestServiceServer
        .expect(requestTo(REPO_URL))
        .andExpect(method(HttpMethod.PATCH))
        .andRespond(withStatus(HttpStatus.FORBIDDEN));

    assertThrows(
        HttpClientErrorException.class,
        () ->
            repositoryService.setPullRequestCreationPolicy(
                course, "lab01-student1", PullRequestCreationPolicy.COLLABORATORS_ONLY));
    mockRestServiceServer.verify();
  }

  @Test
  public void PullRequestCreationPolicy_uses_the_values_github_expects() {
    assertEquals(
        "collaborators_only", PullRequestCreationPolicy.COLLABORATORS_ONLY.getGithubValue());
    assertEquals("all", PullRequestCreationPolicy.ALL.getGithubValue());
  }
}

package edu.ucsb.cs156.frontiers.controllers;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.ucsb.cs156.frontiers.ControllerTestCase;
import edu.ucsb.cs156.frontiers.annotations.WithInstructorCoursePermissions;
import edu.ucsb.cs156.frontiers.annotations.WithStaffCoursePermissions;
import edu.ucsb.cs156.frontiers.annotations.WithStudentCoursePermissions;
import edu.ucsb.cs156.frontiers.controllers.TeamProjectsController.CheckResult;
import edu.ucsb.cs156.frontiers.controllers.TeamProjectsController.MemberRow;
import edu.ucsb.cs156.frontiers.controllers.TeamProjectsController.UploadResult;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.CourseStaff;
import edu.ucsb.cs156.frontiers.entities.RosterStudent;
import edu.ucsb.cs156.frontiers.entities.Team;
import edu.ucsb.cs156.frontiers.entities.TeamMember;
import edu.ucsb.cs156.frontiers.entities.TeamProject;
import edu.ucsb.cs156.frontiers.errors.NoLinkedOrganizationException;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.repositories.RosterStudentRepository;
import edu.ucsb.cs156.frontiers.repositories.TeamProjectRepository;
import edu.ucsb.cs156.frontiers.repositories.TeamRepository;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService.TeamRepoAccess;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService.TeamRepoCheck;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService.CiStatus;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService.MemberStats;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService.RepoRequest;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService.RepoStats;
import edu.ucsb.cs156.frontiers.testconfig.TestConfig;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.web.server.ResponseStatusException;

@WebMvcTest(controllers = {TeamProjectsController.class})
@Import({TestConfig.class})
public class TeamProjectsControllerTests extends ControllerTestCase {

  @MockitoBean CourseRepository courseRepository;

  @MockitoBean TeamRepository teamRepository;

  @MockitoBean TeamProjectRepository teamProjectRepository;

  @MockitoBean RosterStudentRepository rosterStudentRepository;

  @MockitoBean TeamProjectGithubService teamProjectGithubService;

  @MockitoBean TeamProjectStatsService teamProjectStatsService;

  private static final String URL = "/api/teamprojects";
  private static final String CHECK_URL = "/api/teamprojects/check";
  private static final String UPLOAD_URL = "/api/teamprojects/upload/csv";
  private static final String DOWNLOAD_URL = "/api/teamprojects/csv";
  private static final String STUDENT_URL = "/api/teamprojects/student";
  private static final String DASHBOARD_URL = "/api/teamprojects/dashboard";
  private static final String STUDENT_DASHBOARD_URL = "/api/teamprojects/student/dashboard";

  /** The email of the user of {@code @WithMockUser}, as MockCurrentUserServiceImpl makes it. */
  private static final String USER_EMAIL = "user@example.org";

  private static final String ORG = "ucsb-cs156-s26";

  private Course course;
  private Team team1;
  private Team team2;
  private Team teamNotOnGithub;

  /** A team of a different course than the one in the request. */
  private Team otherCourseTeam;

  @BeforeEach
  public void setUp() {
    course = Course.builder().id(1L).courseName("CMPSC156").orgName(ORG).build();
    team1 = Team.builder().id(11L).name("s26-01").githubTeamSlug("s26-01").course(course).build();
    team2 = Team.builder().id(12L).name("s26-02").githubTeamSlug("s26-02").course(course).build();
    teamNotOnGithub = Team.builder().id(13L).name("s26-03").course(course).build();
    otherCourseTeam =
        Team.builder()
            .id(21L)
            .name("s26-01")
            .githubTeamSlug("s26-01")
            .course(Course.builder().id(2L).build())
            .build();
  }

  private static TeamProject project(Long id, Team team, String repoName) {
    return TeamProject.builder().id(id).team(team).repoName(repoName).build();
  }

  private Map<String, Object> body(MvcResult response) throws Exception {
    return mapper.readValue(response.getResponse().getContentAsString(), Map.class);
  }

  private static String reason(MvcResult response) {
    return ((ResponseStatusException) response.getResolvedException()).getReason();
  }

  private void givenCourseExists() {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.of(course));
  }

  private void givenTeams() {
    when(teamRepository.findById(eq(11L))).thenReturn(Optional.of(team1));
    when(teamRepository.findById(eq(12L))).thenReturn(Optional.of(team2));
    when(teamRepository.findById(eq(13L))).thenReturn(Optional.of(teamNotOnGithub));
    when(teamRepository.findById(eq(21L))).thenReturn(Optional.of(otherCourseTeam));
  }

  private void givenGithubSays(String slug, String asked, TeamRepoAccess access, String actual)
      throws Exception {
    when(teamProjectGithubService.checkTeamRepoAccess(eq(course), eq(slug), eq(asked)))
        .thenReturn(new TeamRepoCheck(access, actual));
  }

  private static MockHttpServletRequestBuilder checkRequest(String teamId, String repoName) {
    return get(CHECK_URL)
        .param("courseId", "1")
        .param("teamId", teamId)
        .param("repoName", repoName);
  }

  private static MockHttpServletRequestBuilder postProject(String teamId, String repoName) {
    return post(URL)
        .with(csrf())
        .param("courseId", "1")
        .param("teamId", teamId)
        .param("repoName", repoName);
  }

  private static MockHttpServletRequestBuilder deleteProject(String id) {
    return delete(URL).with(csrf()).param("courseId", "1").param("id", id);
  }

  private static MockHttpServletRequestBuilder upload(String csv) {
    MockMultipartFile file =
        new MockMultipartFile(
            "file",
            "projects.csv",
            MediaType.TEXT_PLAIN_VALUE,
            csv.getBytes(StandardCharsets.UTF_8));
    return multipart(UPLOAD_URL).file(file).param("courseId", "1").with(csrf());
  }

  private CheckResult performCheck(String teamId, String repoName) throws Exception {
    MvcResult response =
        mockMvc.perform(checkRequest(teamId, repoName)).andExpect(status().isOk()).andReturn();
    return mapper.readValue(response.getResponse().getContentAsString(), CheckResult.class);
  }

  private UploadResult performUpload(String csv) throws Exception {
    MvcResult response = mockMvc.perform(upload(csv)).andExpect(status().isOk()).andReturn();
    return mapper.readValue(response.getResponse().getContentAsString(), UploadResult.class);
  }

  // ---- security ----

  @Test
  public void logged_out_users_cannot_get() throws Exception {
    mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(get(DOWNLOAD_URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(checkRequest("11", "proj-x")).andExpect(status().is(403));
    mockMvc.perform(get(STUDENT_URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(get(DASHBOARD_URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(studentDashboard("11")).andExpect(status().is(403));
    verify(courseRepository, never()).findById(any());
  }

  @Test
  @WithMockUser(roles = {"USER"})
  public void users_without_course_permissions_cannot_use_any_endpoint() throws Exception {
    mockMvc.perform(get(STUDENT_URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(get(DOWNLOAD_URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(checkRequest("11", "proj-x")).andExpect(status().is(403));
    mockMvc.perform(postProject("11", "proj-x")).andExpect(status().is(403));
    mockMvc.perform(deleteProject("5")).andExpect(status().is(403));
    mockMvc.perform(upload("team,repo\n")).andExpect(status().is(403));
    mockMvc.perform(get(DASHBOARD_URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(studentDashboard("11")).andExpect(status().is(403));
    verify(courseRepository, never()).findById(any());
  }

  @Test
  @WithStudentCoursePermissions
  public void students_of_the_course_cannot_use_the_endpoints_for_staff() throws Exception {
    mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(get(DOWNLOAD_URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(checkRequest("11", "proj-x")).andExpect(status().is(403));
    mockMvc.perform(postProject("11", "proj-x")).andExpect(status().is(403));
    mockMvc.perform(get(DASHBOARD_URL).param("courseId", "1")).andExpect(status().is(403));
    verify(courseRepository, never()).findById(any());
  }

  // ---- list ----

  @Test
  @WithStaffCoursePermissions
  public void staff_can_list_the_projects_of_a_course() throws Exception {
    givenCourseExists();
    when(teamProjectRepository.findByTeamCourseIdOrderByTeamNameAscRepoNameAsc(eq(1L)))
        .thenReturn(
            List.of(
                project(5L, team1, "proj-courses-s26-01"),
                project(6L, team2, "proj-dining-s26-02")));

    MvcResult response =
        mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().isOk()).andReturn();

    // compared with literal values, not with rows serialized by the code under test
    assertEquals(
        List.of(
            Map.of(
                "id",
                5,
                "teamId",
                11,
                "teamName",
                "s26-01",
                "repoName",
                "proj-courses-s26-01",
                "repoUrl",
                "https://github.com/ucsb-cs156-s26/proj-courses-s26-01"),
            Map.of(
                "id",
                6,
                "teamId",
                12,
                "teamName",
                "s26-02",
                "repoName",
                "proj-dining-s26-02",
                "repoUrl",
                "https://github.com/ucsb-cs156-s26/proj-dining-s26-02")),
        mapper.readValue(response.getResponse().getContentAsString(), List.class));
  }

  @Test
  @WithInstructorCoursePermissions
  public void listing_the_projects_of_a_course_that_does_not_exist_is_a_404() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc
            .perform(get(URL).param("courseId", "1"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals("Course with id 1 not found", body(response).get("message"));
    verify(teamProjectRepository, never()).findByTeamCourseIdOrderByTeamNameAscRepoNameAsc(any());
  }

  // ---- a student's own teams ----

  private static RosterStudent onTeams(Team... teams) {
    RosterStudent student = RosterStudent.builder().id(40L).email(USER_EMAIL).build();
    student.setTeamMembers(
        Arrays.stream(teams)
            .map(team -> TeamMember.builder().team(team).rosterStudent(student).build())
            .toList());
    return student;
  }

  @Test
  @WithStudentCoursePermissions
  public void a_student_gets_their_own_teams_sorted_by_name_each_with_its_projects()
      throws Exception {
    givenCourseExists();
    // sorted by name ignoring case, so "alpha" comes before "Beta"
    Team alpha = Team.builder().id(31L).name("alpha").course(course).build();
    Team beta = Team.builder().id(32L).name("Beta").course(course).build();
    when(rosterStudentRepository.findByCourseIdAndEmail(eq(1L), eq(USER_EMAIL)))
        .thenReturn(Optional.of(onTeams(beta, alpha)));
    when(teamProjectRepository.findByTeamIdOrderByRepoNameAsc(eq(31L)))
        .thenReturn(List.of(project(5L, alpha, "proj-a"), project(6L, alpha, "proj-b")));
    when(teamProjectRepository.findByTeamIdOrderByRepoNameAsc(eq(32L))).thenReturn(List.of());

    MvcResult response =
        mockMvc
            .perform(get(STUDENT_URL).param("courseId", "1"))
            .andExpect(status().isOk())
            .andReturn();

    assertEquals(
        List.of(
            Map.of(
                "teamId",
                31,
                "teamName",
                "alpha",
                "projects",
                List.of(
                    Map.of(
                        "id",
                        5,
                        "teamId",
                        31,
                        "teamName",
                        "alpha",
                        "repoName",
                        "proj-a",
                        "repoUrl",
                        "https://github.com/ucsb-cs156-s26/proj-a"),
                    Map.of(
                        "id",
                        6,
                        "teamId",
                        31,
                        "teamName",
                        "alpha",
                        "repoName",
                        "proj-b",
                        "repoUrl",
                        "https://github.com/ucsb-cs156-s26/proj-b"))),
            Map.of("teamId", 32, "teamName", "Beta", "projects", List.of())),
        mapper.readValue(response.getResponse().getContentAsString(), List.class));
  }

  @Test
  @WithStudentCoursePermissions
  public void a_student_on_no_team_gets_an_empty_list() throws Exception {
    givenCourseExists();
    when(rosterStudentRepository.findByCourseIdAndEmail(eq(1L), eq(USER_EMAIL)))
        .thenReturn(Optional.of(onTeams()));

    MvcResult response =
        mockMvc
            .perform(get(STUDENT_URL).param("courseId", "1"))
            .andExpect(status().isOk())
            .andReturn();

    assertEquals("[]", response.getResponse().getContentAsString());
  }

  @Test
  @WithStaffCoursePermissions
  public void someone_who_is_not_on_the_roster_gets_an_empty_list() throws Exception {
    givenCourseExists();
    when(rosterStudentRepository.findByCourseIdAndEmail(eq(1L), eq(USER_EMAIL)))
        .thenReturn(Optional.empty());

    MvcResult response =
        mockMvc
            .perform(get(STUDENT_URL).param("courseId", "1"))
            .andExpect(status().isOk())
            .andReturn();

    assertEquals("[]", response.getResponse().getContentAsString());
    verify(rosterStudentRepository, times(1)).findByCourseIdAndEmail(eq(1L), eq(USER_EMAIL));
    verify(teamProjectRepository, never()).findByTeamIdOrderByRepoNameAsc(any());
  }

  @Test
  @WithStudentCoursePermissions
  public void a_students_teams_in_a_course_that_does_not_exist_is_a_404() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc
            .perform(get(STUDENT_URL).param("courseId", "1"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals("Course with id 1 not found", body(response).get("message"));
    verify(rosterStudentRepository, never()).findByCourseIdAndEmail(any(), any());
  }

  // ---- dashboard ----

  private static TeamMember member(
      Team team, String githubLogin, String firstName, String lastName) {
    return member(team, githubLogin, firstName, lastName, "someone@example.org");
  }

  private static TeamMember member(
      Team team, String githubLogin, String firstName, String lastName, String email) {
    return TeamMember.builder()
        .team(team)
        .rosterStudent(
            RosterStudent.builder()
                .githubLogin(githubLogin)
                .firstName(firstName)
                .lastName(lastName)
                .email(email)
                .build())
        .build();
  }

  private static CourseStaff staff(String githubLogin, String firstName, String lastName) {
    return staff(githubLogin, firstName, lastName, "staff@example.org");
  }

  private static CourseStaff staff(
      String githubLogin, String firstName, String lastName, String email) {
    return CourseStaff.builder()
        .githubLogin(githubLogin)
        .firstName(firstName)
        .lastName(lastName)
        .email(email)
        .build();
  }

  @Test
  @WithStaffCoursePermissions
  public void staff_get_the_dashboard_with_each_projects_statistics() throws Exception {
    givenCourseExists();
    team1.setTeamMembers(
        List.of(
            member(team1, "carol-gh", "Carol", "Diaz"),
            member(team1, null, "Bob", "Jones"),
            member(team1, "Alice-GH", "Alice", "Ng")));
    Team staffTeam =
        Team.builder().id(14L).name("s26-staff").course(course).isStaffTeam(true).build();
    staffTeam.setTeamMembers(List.of(member(staffTeam, "not-counted", "Not", "Counted")));
    // the current user is on the course staff, so on the staff team
    course.setCourseStaff(
        List.of(staff("prof-gh", "Pat", "Lee", "USER@example.org"), staff(null, "Sam", "Ta")));
    when(teamProjectRepository.findByTeamCourseIdOrderByTeamNameAscRepoNameAsc(eq(1L)))
        .thenReturn(List.of(project(5L, team1, "proj-a"), project(6L, staffTeam, "proj-gone")));
    when(teamProjectStatsService.statsFor(
            eq(course),
            eq(
                List.of(
                    new RepoRequest("proj-a", Set.of("Alice-GH", "carol-gh")),
                    new RepoRequest("proj-gone", Set.of("prof-gh"))))))
        .thenReturn(
            List.of(
                new RepoStats(
                    CiStatus.FAILURE,
                    2,
                    3,
                    4,
                    13,
                    Map.of(
                        "Alice-GH",
                        new MemberStats(1, 2, 3, 13),
                        "carol-gh",
                        new MemberStats(0, 0, 1, 0)),
                    null),
                new RepoStats(null, 0, 0, 0, 0, Map.of(), "Repository proj-gone was not found.")));

    MvcResult response =
        mockMvc
            .perform(get(DASHBOARD_URL).param("courseId", "1"))
            .andExpect(status().isOk())
            .andReturn();

    // compared with literal values, not with rows serialized by the code under test; members are
    // sorted by name, and have no numbers without a GitHub login or when GitHub did not give the
    // repository
    String expected =
        """
        [
          {"id": 5, "teamId": 11, "teamName": "s26-01", "repoName": "proj-a",
           "repoUrl": "https://github.com/ucsb-cs156-s26/proj-a",
           "ciStatus": "FAILURE", "openPullRequests": 2, "mergedPullRequests": 3,
           "teamCodeReviews": 4, "points": 13, "error": null,
           "members": [
             {"githubLogin": "Alice-GH", "firstName": "Alice", "lastName": "Ng", "currentUser": false,
              "openPullRequests": 1, "mergedPullRequests": 2, "codeReviews": 3, "points": 13},
             {"githubLogin": null, "firstName": "Bob", "lastName": "Jones", "currentUser": false,
              "openPullRequests": null, "mergedPullRequests": null, "codeReviews": null,
              "points": null},
             {"githubLogin": "carol-gh", "firstName": "Carol", "lastName": "Diaz", "currentUser": false,
              "openPullRequests": 0, "mergedPullRequests": 0, "codeReviews": 1, "points": 0}
           ]},
          {"id": 6, "teamId": 14, "teamName": "s26-staff", "repoName": "proj-gone",
           "repoUrl": "https://github.com/ucsb-cs156-s26/proj-gone",
           "ciStatus": null, "openPullRequests": 0, "mergedPullRequests": 0,
           "teamCodeReviews": 0, "points": 0, "error": "Repository proj-gone was not found.",
           "members": [
             {"githubLogin": "prof-gh", "firstName": "Pat", "lastName": "Lee", "currentUser": true,
              "openPullRequests": null, "mergedPullRequests": null, "codeReviews": null,
              "points": null},
             {"githubLogin": null, "firstName": "Sam", "lastName": "Ta", "currentUser": false,
              "openPullRequests": null, "mergedPullRequests": null, "codeReviews": null,
              "points": null}
           ]}
        ]
        """;
    assertEquals(
        mapper.readTree(expected), mapper.readTree(response.getResponse().getContentAsString()));
  }

  @Test
  @WithInstructorCoursePermissions
  public void the_dashboard_of_a_course_with_no_projects_is_empty() throws Exception {
    givenCourseExists();
    when(teamProjectRepository.findByTeamCourseIdOrderByTeamNameAscRepoNameAsc(eq(1L)))
        .thenReturn(List.of());
    when(teamProjectStatsService.statsFor(eq(course), eq(List.of()))).thenReturn(List.of());

    MvcResult response =
        mockMvc
            .perform(get(DASHBOARD_URL).param("courseId", "1"))
            .andExpect(status().isOk())
            .andReturn();

    assertEquals("[]", response.getResponse().getContentAsString());
  }

  @Test
  @WithInstructorCoursePermissions
  public void the_dashboard_of_a_course_without_a_github_organization_is_a_400() throws Exception {
    givenCourseExists();
    when(teamProjectRepository.findByTeamCourseIdOrderByTeamNameAscRepoNameAsc(eq(1L)))
        .thenReturn(List.of(project(5L, team1, "proj-a")));
    when(teamProjectStatsService.statsFor(eq(course), any()))
        .thenThrow(new NoLinkedOrganizationException("CMPSC156"));

    MvcResult response =
        mockMvc
            .perform(get(DASHBOARD_URL).param("courseId", "1"))
            .andExpect(status().isBadRequest())
            .andReturn();

    assertEquals("NoLinkedOrganizationException", body(response).get("type"));
  }

  @Test
  @WithInstructorCoursePermissions
  public void the_dashboard_of_a_course_that_does_not_exist_is_a_404() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc
            .perform(get(DASHBOARD_URL).param("courseId", "1"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals("Course with id 1 not found", body(response).get("message"));
    verify(teamProjectStatsService, never()).statsFor(any(), any());
  }

  @Test
  public void the_members_of_a_team_are_its_students_sorted_by_given_then_family_name() {
    team1.setTeamMembers(
        List.of(
            member(team1, "zoe-gh", "zoe", "Adams"),
            member(team1, "bob2-gh", "Bob", "Smith"),
            member(team1, null, null, "Nameless"),
            member(team1, "ann2-gh", "Ann", null),
            member(team1, "bob1-gh", "bob", "jones", "User@Example.org"),
            member(team1, "ann1-gh", "Ann", "Lee")));
    // case is ignored, and a missing name sorts last; the member whose email is the current
    // user's, whatever its case, is marked
    assertEquals(
        List.of(
            MemberRow.of("ann1-gh", "Ann", "Lee", false),
            MemberRow.of("ann2-gh", "Ann", null, false),
            MemberRow.of("bob1-gh", "bob", "jones", true),
            MemberRow.of("bob2-gh", "Bob", "Smith", false),
            MemberRow.of("zoe-gh", "zoe", "Adams", false),
            MemberRow.of(null, null, "Nameless", false)),
        TeamProjectsController.members(course, team1, USER_EMAIL));
  }

  @Test
  public void the_members_of_a_staff_team_are_the_course_staff() {
    Team staffTeam =
        Team.builder().id(14L).name("s26-staff").course(course).isStaffTeam(true).build();
    staffTeam.setTeamMembers(List.of(member(staffTeam, "not-counted", "Not", "Counted")));
    course.setCourseStaff(
        List.of(staff("ta-gh", "Sam", "Ta", USER_EMAIL), staff("prof-gh", "Pat", "Lee")));
    assertEquals(
        List.of(
            MemberRow.of("prof-gh", "Pat", "Lee", false), MemberRow.of("ta-gh", "Sam", "Ta", true)),
        TeamProjectsController.members(course, staffTeam, USER_EMAIL));
  }

  @Test
  public void a_team_whose_kind_is_not_set_is_not_a_staff_team() {
    team1.setIsStaffTeam(null);
    team1.setTeamMembers(List.of(member(team1, "alice-gh", "Alice", "Ng")));
    course.setCourseStaff(List.of(staff("prof-gh", "Pat", "Lee")));
    assertEquals(
        List.of(MemberRow.of("alice-gh", "Alice", "Ng", false)),
        TeamProjectsController.members(course, team1, USER_EMAIL));
  }

  @Test
  public void a_team_or_course_staff_not_yet_loaded_has_no_members() {
    Team staffTeam =
        Team.builder().id(14L).name("s26-staff").course(course).isStaffTeam(true).build();
    assertEquals(List.of(), TeamProjectsController.members(course, team1, USER_EMAIL));
    assertEquals(List.of(), TeamProjectsController.members(course, staffTeam, USER_EMAIL));
  }

  @Test
  public void the_github_logins_of_members_are_those_they_have() {
    assertEquals(
        Set.of("alice-gh", "bob-gh"),
        TeamProjectsController.githubLogins(
            List.of(
                MemberRow.of("alice-gh", "Alice", "Ng", false),
                MemberRow.of(null, "Carol", "Diaz", false),
                MemberRow.of("bob-gh", "Bob", "Jones", false))));
  }

  // ---- a student's own team's statistics ----

  private static MockHttpServletRequestBuilder studentDashboard(String teamId) {
    return get(STUDENT_DASHBOARD_URL).param("courseId", "1").param("teamId", teamId);
  }

  @Test
  @WithStudentCoursePermissions
  public void a_student_gets_the_statistics_of_their_own_teams_projects() throws Exception {
    givenCourseExists();
    team2.setTeamMembers(List.of(member(team2, "carol-gh", "Carol", "Diaz", USER_EMAIL)));
    RosterStudent student = onTeams(team1, team2);
    when(rosterStudentRepository.findByCourseIdAndEmail(eq(1L), eq(USER_EMAIL)))
        .thenReturn(Optional.of(student));
    when(teamProjectRepository.findByTeamIdOrderByRepoNameAsc(eq(12L)))
        .thenReturn(List.of(project(6L, team2, "proj-b")));
    when(teamProjectStatsService.statsFor(
            eq(course), eq(List.of(new RepoRequest("proj-b", Set.of("carol-gh"))))))
        .thenReturn(
            List.of(
                new RepoStats(
                    CiStatus.PENDING,
                    1,
                    2,
                    3,
                    5,
                    Map.of("carol-gh", new MemberStats(1, 2, 3, 5)),
                    null)));

    MvcResult response =
        mockMvc.perform(studentDashboard("12")).andExpect(status().isOk()).andReturn();

    String expected =
        """
        [
          {"id": 6, "teamId": 12, "teamName": "s26-02", "repoName": "proj-b",
           "repoUrl": "https://github.com/ucsb-cs156-s26/proj-b",
           "ciStatus": "PENDING", "openPullRequests": 1, "mergedPullRequests": 2,
           "teamCodeReviews": 3, "points": 5, "error": null,
           "members": [
             {"githubLogin": "carol-gh", "firstName": "Carol", "lastName": "Diaz", "currentUser": true,
              "openPullRequests": 1, "mergedPullRequests": 2, "codeReviews": 3, "points": 5}
           ]}
        ]
        """;
    assertEquals(
        mapper.readTree(expected), mapper.readTree(response.getResponse().getContentAsString()));
  }

  @Test
  @WithStudentCoursePermissions
  public void a_student_cannot_get_the_statistics_of_a_team_they_are_not_on() throws Exception {
    givenCourseExists();
    when(rosterStudentRepository.findByCourseIdAndEmail(eq(1L), eq(USER_EMAIL)))
        .thenReturn(Optional.of(onTeams(team1)));

    MvcResult response =
        mockMvc.perform(studentDashboard("12")).andExpect(status().isNotFound()).andReturn();

    assertEquals("Team with id 12 not found", body(response).get("message"));
    verify(teamProjectRepository, never()).findByTeamIdOrderByRepoNameAsc(any());
    verify(teamProjectStatsService, never()).statsFor(any(), any());
  }

  @Test
  @WithStaffCoursePermissions
  public void someone_not_on_the_roster_has_no_team_to_get_the_statistics_of() throws Exception {
    givenCourseExists();
    when(rosterStudentRepository.findByCourseIdAndEmail(eq(1L), eq(USER_EMAIL)))
        .thenReturn(Optional.empty());

    MvcResult response =
        mockMvc.perform(studentDashboard("11")).andExpect(status().isNotFound()).andReturn();

    assertEquals("Team with id 11 not found", body(response).get("message"));
    verify(teamProjectStatsService, never()).statsFor(any(), any());
  }

  @Test
  @WithStudentCoursePermissions
  public void a_students_team_statistics_in_a_course_that_does_not_exist_is_a_404()
      throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc.perform(studentDashboard("11")).andExpect(status().isNotFound()).andReturn();

    assertEquals("Course with id 1 not found", body(response).get("message"));
    verify(rosterStudentRepository, never()).findByCourseIdAndEmail(any(), any());
  }

  // ---- repository names ----

  @Test
  public void repo_names_follow_githubs_rules() {
    assertTrue(TeamProjectsController.isValidRepoName("proj-courses_s26.01"));
    assertTrue(TeamProjectsController.isValidRepoName("A"));
    assertTrue(TeamProjectsController.isValidRepoName("a".repeat(100)));
    assertTrue(TeamProjectsController.isValidRepoName(".github"));
    assertTrue(TeamProjectsController.isValidRepoName("..."));
    assertFalse(TeamProjectsController.isValidRepoName("a".repeat(101)));
    assertFalse(TeamProjectsController.isValidRepoName(""));
    assertFalse(TeamProjectsController.isValidRepoName("."));
    assertFalse(TeamProjectsController.isValidRepoName(".."));
    assertFalse(TeamProjectsController.isValidRepoName("proj courses"));
    assertFalse(TeamProjectsController.isValidRepoName("org/proj"));
  }

  @Test
  public void repo_urls_are_in_the_courses_organization() {
    assertEquals(
        "https://github.com/ucsb-cs156-s26/proj-x",
        TeamProjectsController.repoUrl(course, "proj-x"));
  }

  // ---- check ----

  @Test
  @WithStaffCoursePermissions
  public void check_says_ok_when_the_team_can_write_and_gives_githubs_spelling() throws Exception {
    givenCourseExists();
    givenTeams();
    givenGithubSays("s26-01", "proj-courses", TeamRepoAccess.WRITE, "Proj-Courses");

    CheckResult result = performCheck("11", "  proj-courses  ");

    assertEquals(
        new CheckResult(
            true,
            "Proj-Courses",
            "Team s26-01 has write permission or higher on ucsb-cs156-s26/Proj-Courses."),
        result);
    verify(teamProjectRepository, never()).save(any());
  }

  @Test
  @WithStaffCoursePermissions
  public void check_says_why_not_when_the_repo_does_not_exist() throws Exception {
    givenCourseExists();
    givenTeams();
    givenGithubSays("s26-01", "proj-x", TeamRepoAccess.REPO_NOT_FOUND, "proj-x");

    assertEquals(
        new CheckResult(
            false, "proj-x", "Repository ucsb-cs156-s26/proj-x was not found on GitHub."),
        performCheck("11", "proj-x"));
  }

  @Test
  @WithStaffCoursePermissions
  public void check_says_why_not_when_the_team_is_not_found_on_github() throws Exception {
    givenCourseExists();
    givenTeams();
    givenGithubSays("s26-01", "proj-x", TeamRepoAccess.TEAM_NOT_FOUND, "Proj-X");

    assertEquals(
        new CheckResult(
            false,
            "Proj-X",
            "Team s26-01 was not found on GitHub; push the teams to GitHub, then try again."),
        performCheck("11", "proj-x"));
  }

  @Test
  @WithStaffCoursePermissions
  public void check_says_why_not_when_the_team_has_no_access() throws Exception {
    givenCourseExists();
    givenTeams();
    givenGithubSays("s26-01", "proj-x", TeamRepoAccess.NO_ACCESS, "Proj-X");

    assertEquals(
        new CheckResult(
            false,
            "Proj-X",
            "Team s26-01 has no access to ucsb-cs156-s26/Proj-X; it needs write permission or"
                + " higher."),
        performCheck("11", "proj-x"));
  }

  @Test
  @WithStaffCoursePermissions
  public void check_says_why_not_when_the_team_can_only_read() throws Exception {
    givenCourseExists();
    givenTeams();
    givenGithubSays("s26-01", "proj-x", TeamRepoAccess.READ_ONLY, "Proj-X");

    assertEquals(
        new CheckResult(
            false,
            "Proj-X",
            "Team s26-01 can only read ucsb-cs156-s26/Proj-X; it needs write permission or"
                + " higher."),
        performCheck("11", "proj-x"));
  }

  @Test
  @WithStaffCoursePermissions
  public void check_does_not_ask_github_about_a_team_that_is_not_on_github() throws Exception {
    givenCourseExists();
    givenTeams();

    assertEquals(
        new CheckResult(
            false,
            "proj-x",
            "Team s26-03 is not on GitHub yet; push the teams to GitHub, then try again."),
        performCheck("13", "proj-x"));
    verify(teamProjectGithubService, never()).checkTeamRepoAccess(any(), any(), any());
  }

  @Test
  @WithStaffCoursePermissions
  public void check_of_an_invalid_repo_name_is_a_400() throws Exception {
    givenCourseExists();
    givenTeams();

    MvcResult response =
        mockMvc
            .perform(checkRequest("11", "proj x"))
            .andExpect(status().isBadRequest())
            .andReturn();

    assertEquals(
        "Repository name \"proj x\" is not valid: use at most 100 letters, digits, hyphens,"
            + " underscores and periods",
        body(response).get("message"));
    verify(teamProjectGithubService, never()).checkTeamRepoAccess(any(), any(), any());
  }

  @Test
  @WithStaffCoursePermissions
  public void check_with_a_team_of_another_course_or_no_team_is_a_404() throws Exception {
    givenCourseExists();
    givenTeams();
    when(teamRepository.findById(eq(99L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc.perform(checkRequest("21", "proj-x")).andExpect(status().isNotFound()).andReturn();
    assertEquals("Team with id 21 not found", body(response).get("message"));
    mockMvc.perform(checkRequest("99", "proj-x")).andExpect(status().isNotFound());
    verify(teamProjectGithubService, never()).checkTeamRepoAccess(any(), any(), any());
  }

  @Test
  @WithStaffCoursePermissions
  public void check_in_a_course_that_does_not_exist_is_a_404() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    mockMvc.perform(checkRequest("11", "proj-x")).andExpect(status().isNotFound());
    verify(teamRepository, never()).findById(any());
  }

  // ---- create ----

  @Test
  @WithStaffCoursePermissions
  public void create_saves_the_project_with_githubs_spelling_of_the_repo() throws Exception {
    givenCourseExists();
    givenTeams();
    when(teamProjectRepository.findByTeamIdAndRepoNameIgnoreCase(eq(11L), eq("proj-courses")))
        .thenReturn(Optional.empty());
    givenGithubSays("s26-01", "proj-courses", TeamRepoAccess.WRITE, "Proj-Courses");
    when(teamProjectRepository.save(any(TeamProject.class)))
        .thenAnswer(
            invocation -> {
              TeamProject saved = invocation.getArgument(0);
              saved.setId(5L);
              return saved;
            });

    MvcResult response =
        mockMvc.perform(postProject("11", " proj-courses ")).andExpect(status().isOk()).andReturn();

    ArgumentCaptor<TeamProject> saved = ArgumentCaptor.forClass(TeamProject.class);
    verify(teamProjectRepository).save(saved.capture());
    assertEquals(team1, saved.getValue().getTeam());
    assertEquals("Proj-Courses", saved.getValue().getRepoName());
    assertEquals(
        Map.of(
            "id",
            5,
            "teamId",
            11,
            "teamName",
            "s26-01",
            "repoName",
            "Proj-Courses",
            "repoUrl",
            "https://github.com/ucsb-cs156-s26/Proj-Courses"),
        body(response));
  }

  @Test
  @WithStaffCoursePermissions
  public void create_of_a_repo_the_team_already_has_is_a_409_and_github_is_not_asked()
      throws Exception {
    givenCourseExists();
    givenTeams();
    when(teamProjectRepository.findByTeamIdAndRepoNameIgnoreCase(eq(11L), eq("proj-courses")))
        .thenReturn(Optional.of(project(5L, team1, "Proj-Courses")));

    MvcResult response =
        mockMvc
            .perform(postProject("11", "proj-courses"))
            .andExpect(status().isConflict())
            .andReturn();

    assertEquals("Repository proj-courses is already a project of team s26-01", reason(response));
    verify(teamProjectGithubService, never()).checkTeamRepoAccess(any(), any(), any());
    verify(teamProjectRepository, never()).save(any());
  }

  @Test
  @WithStaffCoursePermissions
  public void create_is_a_400_with_githubs_answer_when_the_team_cannot_write() throws Exception {
    givenCourseExists();
    givenTeams();
    when(teamProjectRepository.findByTeamIdAndRepoNameIgnoreCase(eq(11L), eq("proj-x")))
        .thenReturn(Optional.empty());
    givenGithubSays("s26-01", "proj-x", TeamRepoAccess.READ_ONLY, "proj-x");

    MvcResult response =
        mockMvc.perform(postProject("11", "proj-x")).andExpect(status().isBadRequest()).andReturn();

    assertEquals(
        Map.of(
            "type",
            "IllegalArgumentException",
            "message",
            "Team s26-01 can only read ucsb-cs156-s26/proj-x; it needs write permission or"
                + " higher."),
        body(response));
    verify(teamProjectRepository, never()).save(any());
  }

  @Test
  @WithStaffCoursePermissions
  public void create_with_an_invalid_name_or_another_courses_team_fails() throws Exception {
    givenCourseExists();
    givenTeams();

    mockMvc.perform(postProject("11", "..")).andExpect(status().isBadRequest());
    mockMvc.perform(postProject("21", "proj-x")).andExpect(status().isNotFound());
    verify(teamProjectRepository, never()).save(any());
  }

  @Test
  @WithStaffCoursePermissions
  public void create_in_a_course_that_does_not_exist_is_a_404() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    mockMvc.perform(postProject("11", "proj-x")).andExpect(status().isNotFound());
    verify(teamProjectRepository, never()).save(any());
  }

  // ---- delete ----

  @Test
  @WithStaffCoursePermissions
  public void delete_removes_a_project_of_the_course() throws Exception {
    givenCourseExists();
    TeamProject existing = project(5L, team1, "proj-x");
    when(teamProjectRepository.findById(eq(5L))).thenReturn(Optional.of(existing));

    MvcResult response = mockMvc.perform(deleteProject("5")).andExpect(status().isOk()).andReturn();

    verify(teamProjectRepository).delete(existing);
    assertEquals("Team project with id 5 deleted", body(response).get("message"));
  }

  @Test
  @WithStaffCoursePermissions
  public void delete_of_a_project_of_another_course_or_of_no_project_is_a_404() throws Exception {
    givenCourseExists();
    when(teamProjectRepository.findById(eq(5L)))
        .thenReturn(Optional.of(project(5L, otherCourseTeam, "proj-x")));
    when(teamProjectRepository.findById(eq(6L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc.perform(deleteProject("5")).andExpect(status().isNotFound()).andReturn();
    assertEquals("TeamProject with id 5 not found", body(response).get("message"));
    mockMvc.perform(deleteProject("6")).andExpect(status().isNotFound());
    verify(teamProjectRepository, never()).delete(any());
  }

  @Test
  @WithStaffCoursePermissions
  public void delete_in_a_course_that_does_not_exist_is_a_404() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    mockMvc.perform(deleteProject("5")).andExpect(status().isNotFound());
    verify(teamProjectRepository, never()).findById(any());
  }

  // ---- CSV upload ----

  @Test
  @WithStaffCoursePermissions
  public void upload_creates_projects_and_reports_each_row_that_cannot_be_used() throws Exception {
    givenCourseExists();
    when(teamRepository.findByCourseIdAndName(eq(1L), eq("s26-01"))).thenReturn(Optional.of(team1));
    when(teamRepository.findByCourseIdAndName(eq(1L), eq("s26-02"))).thenReturn(Optional.of(team2));
    when(teamRepository.findByCourseIdAndName(eq(1L), eq("s26-03")))
        .thenReturn(Optional.of(teamNotOnGithub));
    when(teamRepository.findByCourseIdAndName(eq(1L), eq("s26-99"))).thenReturn(Optional.empty());
    when(teamProjectRepository.findByTeamIdAndRepoNameIgnoreCase(any(), any()))
        .thenReturn(Optional.empty());
    when(teamProjectRepository.findByTeamIdAndRepoNameIgnoreCase(eq(12L), eq("proj-old")))
        .thenReturn(Optional.of(project(7L, team2, "proj-old")));
    givenGithubSays("s26-01", "proj-new", TeamRepoAccess.WRITE, "Proj-New");
    givenGithubSays("s26-02", "proj-gone", TeamRepoAccess.REPO_NOT_FOUND, "proj-gone");

    String csv =
        "﻿ Team , REPO ,notes\n"
            + "s26-01, proj-new ,first\n"
            + "\n"
            + " , \n"
            + "s26-02,proj-old\n"
            + "s26-99,proj-x\n"
            + "s26-01,proj x\n"
            + "s26-02,proj-gone\n"
            + "s26-03,proj-y\n"
            + "s26-01\n";

    UploadResult result = performUpload(csv);

    assertEquals(
        new UploadResult(
            1,
            1,
            List.of(
                "Row 6: team s26-99 not found",
                "Row 7: repository name \"proj x\" is not valid",
                "Row 8: Repository ucsb-cs156-s26/proj-gone was not found on GitHub.",
                "Row 9: Team s26-03 is not on GitHub yet; push the teams to GitHub, then try"
                    + " again.",
                "Row 10: expected 2 columns (team,repo) but found 1")),
        result);
    ArgumentCaptor<TeamProject> saved = ArgumentCaptor.forClass(TeamProject.class);
    verify(teamProjectRepository, times(1)).save(saved.capture());
    assertEquals(team1, saved.getValue().getTeam());
    assertEquals("Proj-New", saved.getValue().getRepoName());
    verify(teamProjectGithubService, never())
        .checkTeamRepoAccess(any(), eq("s26-02"), eq("proj-old"));
  }

  @Test
  @WithStaffCoursePermissions
  public void upload_with_exactly_the_two_expected_headers_is_accepted() throws Exception {
    givenCourseExists();
    when(teamRepository.findByCourseIdAndName(eq(1L), eq("s26-01"))).thenReturn(Optional.of(team1));
    when(teamProjectRepository.findByTeamIdAndRepoNameIgnoreCase(eq(11L), eq("proj-old")))
        .thenReturn(Optional.of(project(7L, team1, "proj-old")));

    assertEquals(new UploadResult(0, 1, List.of()), performUpload("team,repo\ns26-01,proj-old\n"));
  }

  @Test
  @WithStaffCoursePermissions
  public void upload_of_an_empty_file_is_a_400() throws Exception {
    givenCourseExists();

    MvcResult response = mockMvc.perform(upload("")).andExpect(status().isBadRequest()).andReturn();

    assertEquals("CSV file is empty", reason(response));
  }

  @Test
  @WithStaffCoursePermissions
  public void upload_with_the_wrong_header_is_a_400() throws Exception {
    givenCourseExists();

    for (String header : List.of("team,app\n", "repo,team\n", "team\n")) {
      MvcResult response =
          mockMvc.perform(upload(header)).andExpect(status().isBadRequest()).andReturn();
      assertEquals(
          "CSV headers do not match expected format. Expected: team,repo", reason(response));
    }
    verify(teamProjectRepository, never()).save(any());
  }

  @Test
  @WithStaffCoursePermissions
  public void upload_to_a_course_that_does_not_exist_is_a_404() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    mockMvc.perform(upload("team,repo\n")).andExpect(status().isNotFound());
  }

  // ---- CSV download ----

  @Test
  @WithStaffCoursePermissions
  public void download_gives_the_projects_in_the_upload_format() throws Exception {
    givenCourseExists();
    when(teamProjectRepository.findByTeamCourseIdOrderByTeamNameAscRepoNameAsc(eq(1L)))
        .thenReturn(List.of(project(5L, team1, "proj-courses"), project(6L, team2, "proj-dining")));

    MvcResult response =
        mockMvc
            .perform(get(DOWNLOAD_URL).param("courseId", "1"))
            .andExpect(request().asyncStarted())
            .andDo(MvcResult::getAsyncResult)
            .andExpect(status().isOk())
            .andReturn();

    assertEquals(
        "team,repo\r\ns26-01,proj-courses\r\ns26-02,proj-dining\r\n",
        response.getResponse().getContentAsString());
    assertEquals(
        "attachment;filename=CMPSC156_team_projects.csv",
        response.getResponse().getHeader("Content-Disposition"));
    assertEquals("text/csv; charset=UTF-8", response.getResponse().getContentType());
    assertEquals(
        "Content-Disposition", response.getResponse().getHeader("Access-Control-Expose-Headers"));
  }

  @Test
  @WithStaffCoursePermissions
  public void download_for_a_course_that_does_not_exist_is_a_404() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    mockMvc.perform(get(DOWNLOAD_URL).param("courseId", "1")).andExpect(status().isNotFound());
  }
}

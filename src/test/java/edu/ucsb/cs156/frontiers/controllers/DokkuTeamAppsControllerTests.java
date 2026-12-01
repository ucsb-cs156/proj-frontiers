package edu.ucsb.cs156.frontiers.controllers;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.same;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.ucsb.cs156.frontiers.ControllerTestCase;
import edu.ucsb.cs156.frontiers.annotations.WithInstructorCoursePermissions;
import edu.ucsb.cs156.frontiers.annotations.WithStaffCoursePermissions;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.DokkuTeamApp;
import edu.ucsb.cs156.frontiers.entities.Team;
import edu.ucsb.cs156.frontiers.enums.DokkuAdminEmails;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.repositories.DokkuTeamAppRepository;
import edu.ucsb.cs156.frontiers.repositories.TeamRepository;
import edu.ucsb.cs156.frontiers.testconfig.TestConfig;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.web.server.ResponseStatusException;

@WebMvcTest(controllers = {DokkuTeamAppsController.class})
@Import({TestConfig.class})
public class DokkuTeamAppsControllerTests extends ControllerTestCase {

  @MockitoBean CourseRepository courseRepository;

  @MockitoBean TeamRepository teamRepository;

  @MockitoBean DokkuTeamAppRepository dokkuTeamAppRepository;

  private static final String URL = "/api/dokku/teamapps";
  private static final String UPLOAD_URL = "/api/dokku/teamapps/upload/csv";
  private static final String DOWNLOAD_URL = "/api/dokku/teamapps/csv";

  private static final String APP_NAME_RULES =
      "use lowercase letters, digits, hyphens and periods, starting with a letter or digit";

  private Course course;
  private Team team1;
  private Team team2;

  /** A team of a different course than the one in the request. */
  private Team otherCourseTeam;

  @BeforeEach
  public void setUp() {
    course = Course.builder().id(1L).courseName("CMPSC156").build();
    team1 = Team.builder().id(11L).name("s26-01").course(course).build();
    team2 = Team.builder().id(12L).name("s26-02").course(course).build();
    otherCourseTeam =
        Team.builder().id(21L).name("s26-01").course(Course.builder().id(2L).build()).build();
  }

  private static DokkuTeamApp app(
      Long id, Team team, String appName, DokkuAdminEmails adminEmails) {
    return DokkuTeamApp.builder()
        .id(id)
        .team(team)
        .appName(appName)
        .adminEmails(adminEmails)
        .build();
  }

  private Map<String, String> errorBody(MvcResult response) throws Exception {
    return mapper.readValue(response.getResponse().getContentAsString(), Map.class);
  }

  private static String reason(MvcResult response) {
    return ((ResponseStatusException) response.getResolvedException()).getReason();
  }

  private void givenCourseExists() {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.of(course));
  }

  private static MockHttpServletRequestBuilder postApp(
      String teamId, String appName, String adminEmails) {
    return post(URL)
        .with(csrf())
        .param("courseId", "1")
        .param("teamId", teamId)
        .param("appName", appName)
        .param("adminEmails", adminEmails);
  }

  private static MockHttpServletRequestBuilder putApp(
      String id, String teamId, String appName, String adminEmails) {
    return put(URL)
        .with(csrf())
        .param("courseId", "1")
        .param("id", id)
        .param("teamId", teamId)
        .param("appName", appName)
        .param("adminEmails", adminEmails);
  }

  private static MockHttpServletRequestBuilder deleteApp(String id) {
    return delete(URL).with(csrf()).param("courseId", "1").param("id", id);
  }

  private static MockHttpServletRequestBuilder upload(String csv) {
    MockMultipartFile file =
        new MockMultipartFile(
            "file", "apps.csv", MediaType.TEXT_PLAIN_VALUE, csv.getBytes(StandardCharsets.UTF_8));
    return multipart(UPLOAD_URL).file(file).param("courseId", "1").with(csrf());
  }

  private MvcResult performDownload() throws Exception {
    return mockMvc
        .perform(get(DOWNLOAD_URL).param("courseId", "1"))
        .andExpect(request().asyncStarted())
        .andDo(MvcResult::getAsyncResult)
        .andExpect(status().isOk())
        .andReturn();
  }

  // ---- security ----

  @Test
  public void logged_out_users_cannot_get() throws Exception {
    mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(get(DOWNLOAD_URL).param("courseId", "1")).andExpect(status().is(403));
    verify(courseRepository, never()).findById(any());
  }

  @Test
  @WithMockUser(roles = {"USER"})
  public void users_without_course_permissions_cannot_use_any_endpoint() throws Exception {
    mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(get(DOWNLOAD_URL).param("courseId", "1")).andExpect(status().is(403));
    mockMvc.perform(postApp("11", "proj-courses", "ALL")).andExpect(status().is(403));
    mockMvc.perform(putApp("5", "11", "proj-courses", "ALL")).andExpect(status().is(403));
    mockMvc.perform(deleteApp("5")).andExpect(status().is(403));
    mockMvc
        .perform(upload("team,app,admin_emails\ns26-01,proj-courses,All\n"))
        .andExpect(status().is(403));

    verify(courseRepository, never()).findById(any());
    verify(dokkuTeamAppRepository, never()).save(any());
    verify(dokkuTeamAppRepository, never()).delete(any());
  }

  // ---- GET ----

  @Test
  @WithStaffCoursePermissions
  public void get_returns_the_apps_in_the_order_the_repository_sorts_them() throws Exception {
    givenCourseExists();
    when(dokkuTeamAppRepository.findByTeamCourseIdOrderByTeamNameAscAppNameAsc(eq(1L)))
        .thenReturn(
            List.of(
                app(7L, team1, "proj-courses", DokkuAdminEmails.TEAM_AND_STAFF),
                app(5L, team1, "proj-courses-qa", DokkuAdminEmails.NONE),
                app(6L, team2, "proj-dining", DokkuAdminEmails.ALL)));

    MvcResult response =
        mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().isOk()).andReturn();

    assertEquals(
        "[{\"id\":7,\"teamId\":11,\"teamName\":\"s26-01\",\"appName\":\"proj-courses\","
            + "\"adminEmails\":\"TEAM_AND_STAFF\"},"
            + "{\"id\":5,\"teamId\":11,\"teamName\":\"s26-01\",\"appName\":\"proj-courses-qa\","
            + "\"adminEmails\":\"NONE\"},"
            + "{\"id\":6,\"teamId\":12,\"teamName\":\"s26-02\",\"appName\":\"proj-dining\","
            + "\"adminEmails\":\"ALL\"}]",
        response.getResponse().getContentAsString());
    verify(dokkuTeamAppRepository, times(1)).findByTeamCourseIdOrderByTeamNameAscAppNameAsc(eq(1L));
  }

  @Test
  @WithInstructorCoursePermissions
  public void get_returns_404_when_course_does_not_exist() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc
            .perform(get(URL).param("courseId", "1"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals(
        Map.of("message", "Course with id 1 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(dokkuTeamAppRepository, never()).findByTeamCourseIdOrderByTeamNameAscAppNameAsc(any());
  }

  // ---- POST ----

  @Test
  @WithInstructorCoursePermissions
  public void post_creates_an_app_with_the_name_stripped() throws Exception {
    givenCourseExists();
    when(teamRepository.findById(eq(11L))).thenReturn(Optional.of(team1));
    when(dokkuTeamAppRepository.findByTeamIdAndAppName(eq(11L), eq("proj-courses.qa-2")))
        .thenReturn(Optional.empty());
    DokkuTeamApp toSave = app(null, team1, "proj-courses.qa-2", DokkuAdminEmails.TEAM_AND_STAFF);
    when(dokkuTeamAppRepository.save(eq(toSave)))
        .thenReturn(app(5L, team1, "proj-courses.qa-2", DokkuAdminEmails.TEAM_AND_STAFF));

    MvcResult response =
        mockMvc
            .perform(postApp("11", "  proj-courses.qa-2 ", "TEAM_AND_STAFF"))
            .andExpect(status().isOk())
            .andReturn();

    verify(dokkuTeamAppRepository, times(1)).save(eq(toSave));
    assertEquals(
        "{\"id\":5,\"teamId\":11,\"teamName\":\"s26-01\",\"appName\":\"proj-courses.qa-2\","
            + "\"adminEmails\":\"TEAM_AND_STAFF\"}",
        response.getResponse().getContentAsString());
  }

  @Test
  @WithInstructorCoursePermissions
  public void post_accepts_an_app_name_of_the_maximum_length() throws Exception {
    givenCourseExists();
    when(teamRepository.findById(eq(11L))).thenReturn(Optional.of(team1));
    String longest = "a".repeat(DokkuTeamAppsController.MAX_APP_NAME_LENGTH);
    assertEquals(255, longest.length());
    when(dokkuTeamAppRepository.findByTeamIdAndAppName(eq(11L), eq(longest)))
        .thenReturn(Optional.empty());
    DokkuTeamApp toSave = app(null, team1, longest, DokkuAdminEmails.NONE);
    when(dokkuTeamAppRepository.save(eq(toSave))).thenReturn(toSave);

    mockMvc.perform(postApp("11", longest, "NONE")).andExpect(status().isOk());

    verify(dokkuTeamAppRepository, times(1)).save(eq(toSave));
  }

  @Test
  @WithInstructorCoursePermissions
  public void post_returns_400_when_the_app_name_is_too_long() throws Exception {
    givenCourseExists();
    when(teamRepository.findById(eq(11L))).thenReturn(Optional.of(team1));
    String tooLong = "a".repeat(256);

    MvcResult response =
        mockMvc
            .perform(postApp("11", tooLong, "NONE"))
            .andExpect(status().isBadRequest())
            .andReturn();

    assertEquals(
        Map.of(
            "message",
            "Dokku app name \"%s\" is not valid: %s".formatted(tooLong, APP_NAME_RULES),
            "type",
            "IllegalArgumentException"),
        errorBody(response));
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void post_returns_400_when_the_app_name_is_not_a_dokku_app_name() throws Exception {
    givenCourseExists();
    when(teamRepository.findById(eq(11L))).thenReturn(Optional.of(team1));

    for (String bad :
        List.of(
            "Proj-Courses", "-proj-courses", ".proj-courses", "proj courses", "proj_courses", "")) {
      MvcResult response =
          mockMvc
              .perform(postApp("11", " " + bad + " ", "NONE"))
              .andExpect(status().isBadRequest())
              .andReturn();

      assertEquals(
          Map.of(
              "message",
              "Dokku app name \"%s\" is not valid: %s".formatted(bad, APP_NAME_RULES),
              "type",
              "IllegalArgumentException"),
          errorBody(response));
    }
    verify(dokkuTeamAppRepository, never()).findByTeamIdAndAppName(any(), any());
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void post_returns_409_when_the_team_already_has_that_app() throws Exception {
    givenCourseExists();
    when(teamRepository.findById(eq(11L))).thenReturn(Optional.of(team1));
    when(dokkuTeamAppRepository.findByTeamIdAndAppName(eq(11L), eq("proj-courses")))
        .thenReturn(Optional.of(app(5L, team1, "proj-courses", DokkuAdminEmails.NONE)));

    MvcResult response =
        mockMvc
            .perform(postApp("11", "proj-courses", "ALL"))
            .andExpect(status().isConflict())
            .andReturn();

    assertEquals("Dokku app proj-courses already exists for team s26-01", reason(response));
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void post_returns_404_when_the_team_does_not_exist() throws Exception {
    givenCourseExists();
    when(teamRepository.findById(eq(99L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc
            .perform(postApp("99", "proj-courses", "ALL"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals(
        Map.of("message", "Team with id 99 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void post_returns_404_when_the_team_belongs_to_another_course() throws Exception {
    givenCourseExists();
    when(teamRepository.findById(eq(21L))).thenReturn(Optional.of(otherCourseTeam));

    MvcResult response =
        mockMvc
            .perform(postApp("21", "proj-courses", "ALL"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals(
        Map.of("message", "Team with id 21 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void post_returns_400_when_admin_emails_is_not_one_of_the_options() throws Exception {
    givenCourseExists();
    when(teamRepository.findById(eq(11L))).thenReturn(Optional.of(team1));

    mockMvc.perform(postApp("11", "proj-courses", "EVERYONE")).andExpect(status().isBadRequest());

    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void post_returns_404_when_course_does_not_exist() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());
    when(teamRepository.findById(eq(11L))).thenReturn(Optional.of(team1));

    MvcResult response =
        mockMvc
            .perform(postApp("11", "proj-courses", "ALL"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals(
        Map.of("message", "Course with id 1 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(teamRepository, never()).findById(any());
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  // ---- PUT ----

  @Test
  @WithInstructorCoursePermissions
  public void put_updates_the_team_the_name_and_the_admin_emails() throws Exception {
    givenCourseExists();
    DokkuTeamApp existing = app(5L, team1, "proj-courses", DokkuAdminEmails.NONE);
    when(dokkuTeamAppRepository.findById(eq(5L))).thenReturn(Optional.of(existing));
    when(teamRepository.findById(eq(12L))).thenReturn(Optional.of(team2));
    when(dokkuTeamAppRepository.findByTeamIdAndAppName(eq(12L), eq("proj-dining")))
        .thenReturn(Optional.empty());
    when(dokkuTeamAppRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

    MvcResult response =
        mockMvc
            .perform(putApp("5", "12", " proj-dining ", "ALL"))
            .andExpect(status().isOk())
            .andReturn();

    assertEquals(app(5L, team2, "proj-dining", DokkuAdminEmails.ALL), existing);
    verify(dokkuTeamAppRepository, times(1)).save(same(existing));
    assertEquals(
        "{\"id\":5,\"teamId\":12,\"teamName\":\"s26-02\",\"appName\":\"proj-dining\","
            + "\"adminEmails\":\"ALL\"}",
        response.getResponse().getContentAsString());
  }

  @Test
  @WithStaffCoursePermissions
  public void put_can_change_the_admin_emails_while_keeping_the_same_name() throws Exception {
    givenCourseExists();
    DokkuTeamApp existing = app(5L, team1, "proj-courses", DokkuAdminEmails.NONE);
    when(dokkuTeamAppRepository.findById(eq(5L))).thenReturn(Optional.of(existing));
    when(teamRepository.findById(eq(11L))).thenReturn(Optional.of(team1));
    // the row found with that team and name is the row being updated, so it is not a duplicate
    when(dokkuTeamAppRepository.findByTeamIdAndAppName(eq(11L), eq("proj-courses")))
        .thenReturn(Optional.of(existing));
    when(dokkuTeamAppRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

    MvcResult response =
        mockMvc
            .perform(putApp("5", "11", "proj-courses", "TEAM_AND_STAFF"))
            .andExpect(status().isOk())
            .andReturn();

    assertEquals(app(5L, team1, "proj-courses", DokkuAdminEmails.TEAM_AND_STAFF), existing);
    verify(dokkuTeamAppRepository, times(1)).save(same(existing));
    assertEquals(
        "{\"id\":5,\"teamId\":11,\"teamName\":\"s26-01\",\"appName\":\"proj-courses\","
            + "\"adminEmails\":\"TEAM_AND_STAFF\"}",
        response.getResponse().getContentAsString());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_returns_409_when_another_app_of_the_team_has_that_name() throws Exception {
    givenCourseExists();
    DokkuTeamApp existing = app(5L, team1, "proj-courses", DokkuAdminEmails.NONE);
    when(dokkuTeamAppRepository.findById(eq(5L))).thenReturn(Optional.of(existing));
    when(teamRepository.findById(eq(12L))).thenReturn(Optional.of(team2));
    when(dokkuTeamAppRepository.findByTeamIdAndAppName(eq(12L), eq("proj-dining")))
        .thenReturn(Optional.of(app(6L, team2, "proj-dining", DokkuAdminEmails.ALL)));

    MvcResult response =
        mockMvc
            .perform(putApp("5", "12", "proj-dining", "ALL"))
            .andExpect(status().isConflict())
            .andReturn();

    assertEquals("Dokku app proj-dining already exists for team s26-02", reason(response));
    assertEquals(app(5L, team1, "proj-courses", DokkuAdminEmails.NONE), existing);
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_returns_404_when_the_app_does_not_exist() throws Exception {
    givenCourseExists();
    when(dokkuTeamAppRepository.findById(eq(99L))).thenReturn(Optional.empty());
    when(teamRepository.findById(eq(11L))).thenReturn(Optional.of(team1));

    MvcResult response =
        mockMvc
            .perform(putApp("99", "11", "proj-courses", "ALL"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals(
        Map.of("message", "DokkuTeamApp with id 99 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_returns_404_when_the_app_belongs_to_another_course() throws Exception {
    givenCourseExists();
    DokkuTeamApp otherCourseApp = app(8L, otherCourseTeam, "proj-courses", DokkuAdminEmails.NONE);
    when(dokkuTeamAppRepository.findById(eq(8L))).thenReturn(Optional.of(otherCourseApp));
    when(teamRepository.findById(eq(11L))).thenReturn(Optional.of(team1));

    MvcResult response =
        mockMvc
            .perform(putApp("8", "11", "proj-renamed", "ALL"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals(
        Map.of("message", "DokkuTeamApp with id 8 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    assertEquals(app(8L, otherCourseTeam, "proj-courses", DokkuAdminEmails.NONE), otherCourseApp);
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_returns_404_when_the_new_team_is_not_in_the_course() throws Exception {
    givenCourseExists();
    DokkuTeamApp existing = app(5L, team1, "proj-courses", DokkuAdminEmails.NONE);
    when(dokkuTeamAppRepository.findById(eq(5L))).thenReturn(Optional.of(existing));
    when(teamRepository.findById(eq(21L))).thenReturn(Optional.of(otherCourseTeam));

    MvcResult response =
        mockMvc
            .perform(putApp("5", "21", "proj-courses", "ALL"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals(
        Map.of("message", "Team with id 21 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    assertEquals(app(5L, team1, "proj-courses", DokkuAdminEmails.NONE), existing);
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_returns_400_when_the_app_name_is_not_valid() throws Exception {
    givenCourseExists();
    DokkuTeamApp existing = app(5L, team1, "proj-courses", DokkuAdminEmails.NONE);
    when(dokkuTeamAppRepository.findById(eq(5L))).thenReturn(Optional.of(existing));
    when(teamRepository.findById(eq(11L))).thenReturn(Optional.of(team1));

    MvcResult response =
        mockMvc
            .perform(putApp("5", "11", "Proj Courses", "ALL"))
            .andExpect(status().isBadRequest())
            .andReturn();

    assertEquals(
        Map.of(
            "message",
            "Dokku app name \"Proj Courses\" is not valid: " + APP_NAME_RULES,
            "type",
            "IllegalArgumentException"),
        errorBody(response));
    assertEquals(app(5L, team1, "proj-courses", DokkuAdminEmails.NONE), existing);
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_returns_404_when_course_does_not_exist() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc
            .perform(putApp("5", "11", "proj-courses", "ALL"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals(
        Map.of("message", "Course with id 1 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(dokkuTeamAppRepository, never()).findById(any());
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  // ---- DELETE ----

  @Test
  @WithInstructorCoursePermissions
  public void delete_removes_an_existing_app() throws Exception {
    givenCourseExists();
    DokkuTeamApp existing = app(5L, team1, "proj-courses", DokkuAdminEmails.NONE);
    when(dokkuTeamAppRepository.findById(eq(5L))).thenReturn(Optional.of(existing));

    MvcResult response = mockMvc.perform(deleteApp("5")).andExpect(status().isOk()).andReturn();

    verify(dokkuTeamAppRepository, times(1)).delete(same(existing));
    assertEquals(Map.of("message", "Dokku team app with id 5 deleted"), errorBody(response));
  }

  @Test
  @WithInstructorCoursePermissions
  public void delete_returns_404_when_the_app_does_not_exist() throws Exception {
    givenCourseExists();
    when(dokkuTeamAppRepository.findById(eq(99L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc.perform(deleteApp("99")).andExpect(status().isNotFound()).andReturn();

    assertEquals(
        Map.of("message", "DokkuTeamApp with id 99 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(dokkuTeamAppRepository, never()).delete(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void delete_returns_404_when_the_app_belongs_to_another_course() throws Exception {
    givenCourseExists();
    when(dokkuTeamAppRepository.findById(eq(8L)))
        .thenReturn(Optional.of(app(8L, otherCourseTeam, "proj-courses", DokkuAdminEmails.NONE)));

    MvcResult response =
        mockMvc.perform(deleteApp("8")).andExpect(status().isNotFound()).andReturn();

    assertEquals(
        Map.of("message", "DokkuTeamApp with id 8 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(dokkuTeamAppRepository, never()).delete(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void delete_returns_404_when_course_does_not_exist() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());
    when(dokkuTeamAppRepository.findById(eq(5L)))
        .thenReturn(Optional.of(app(5L, team1, "proj-courses", DokkuAdminEmails.NONE)));

    MvcResult response =
        mockMvc.perform(deleteApp("5")).andExpect(status().isNotFound()).andReturn();

    assertEquals(
        Map.of("message", "Course with id 1 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(dokkuTeamAppRepository, never()).findById(any());
    verify(dokkuTeamAppRepository, never()).delete(any());
  }

  // ---- CSV upload ----

  @Test
  @WithInstructorCoursePermissions
  public void upload_creates_updates_and_rejects_rows_and_reports_each() throws Exception {
    givenCourseExists();
    when(teamRepository.findByCourseIdAndName(eq(1L), eq("s26-01"))).thenReturn(Optional.of(team1));
    when(teamRepository.findByCourseIdAndName(eq(1L), eq("s26-02"))).thenReturn(Optional.of(team2));
    when(teamRepository.findByCourseIdAndName(eq(1L), eq("s26-99"))).thenReturn(Optional.empty());

    DokkuTeamApp existingQa = app(5L, team1, "proj-courses-qa", DokkuAdminEmails.NONE);
    DokkuTeamApp existingDining = app(6L, team2, "proj-dining", DokkuAdminEmails.NONE);
    when(dokkuTeamAppRepository.findByTeamIdAndAppName(eq(11L), eq("proj-courses")))
        .thenReturn(Optional.empty());
    when(dokkuTeamAppRepository.findByTeamIdAndAppName(eq(11L), eq("proj-courses-qa")))
        .thenReturn(Optional.of(existingQa));
    when(dokkuTeamAppRepository.findByTeamIdAndAppName(eq(12L), eq("proj-dining")))
        .thenReturn(Optional.of(existingDining));

    // Excel writes a byte order mark; the header is matched ignoring case and spaces, and
    // columns after the third are ignored.
    String csv =
        "\uFEFFTeam, APP ,Admin_Emails,notes\n"
            + "s26-01,proj-courses,Team+Staff,our main app\n" // row 2: created
            + " s26-01 , proj-courses-qa , all \n" // row 3: updated
            + "s26-02,proj-dining,NONE\n" // row 4: unchanged
            + "\n" // row 5: blank line, skipped
            + "s26-02,proj-dining-qa\n" // row 6: too few columns
            + "s26-99,proj-x,None\n" // row 7: no such team
            + "s26-01,Proj_X,None\n" // row 8: bad app name
            + "s26-01,proj-y,Everyone\n" // row 9: bad admin_emails
            + " , ,\n"; // row 10: only blank cells, skipped

    MvcResult response = mockMvc.perform(upload(csv)).andExpect(status().isOk()).andReturn();

    assertEquals(
        "{\"created\":1,\"updated\":1,\"unchanged\":1,\"rejected\":["
            + "\"Row 6: expected 3 columns (team,app,admin_emails) but found 2\","
            + "\"Row 7: team s26-99 not found\","
            + "\"Row 8: app name \\\"Proj_X\\\" is not valid\","
            + "\"Row 9: admin_emails \\\"Everyone\\\" is not one of None, Staff, Team+Staff, All\"]}",
        response.getResponse().getContentAsString());

    verify(dokkuTeamAppRepository, times(1))
        .save(eq(app(null, team1, "proj-courses", DokkuAdminEmails.TEAM_AND_STAFF)));
    assertEquals(DokkuAdminEmails.ALL, existingQa.getAdminEmails());
    verify(dokkuTeamAppRepository, times(1)).save(same(existingQa));
    assertEquals(DokkuAdminEmails.NONE, existingDining.getAdminEmails());
    verify(dokkuTeamAppRepository, times(2)).save(any());
    verify(dokkuTeamAppRepository, never()).delete(any());
    // rows are rejected for a bad app name or admin_emails before the app is looked up
    verify(dokkuTeamAppRepository, never()).findByTeamIdAndAppName(any(), eq("Proj_X"));
    verify(dokkuTeamAppRepository, never()).findByTeamIdAndAppName(any(), eq("proj-y"));
  }

  @Test
  @WithInstructorCoursePermissions
  public void upload_accepts_each_of_the_four_admin_emails_choices() throws Exception {
    givenCourseExists();
    when(teamRepository.findByCourseIdAndName(eq(1L), eq("s26-01"))).thenReturn(Optional.of(team1));
    when(dokkuTeamAppRepository.findByTeamIdAndAppName(eq(11L), any()))
        .thenReturn(Optional.empty());

    String csv =
        "team,app,admin_emails\n"
            + "s26-01,app-none,None\n"
            + "s26-01,app-staff,Staff\n"
            + "s26-01,app-staff-by-name,staff\n"
            + "s26-01,app-team-and-staff,Team+Staff\n"
            + "s26-01,app-all,All\n";

    MvcResult response = mockMvc.perform(upload(csv)).andExpect(status().isOk()).andReturn();

    assertEquals(
        "{\"created\":5,\"updated\":0,\"unchanged\":0,\"rejected\":[]}",
        response.getResponse().getContentAsString());
    verify(dokkuTeamAppRepository, times(1))
        .save(eq(app(null, team1, "app-none", DokkuAdminEmails.NONE)));
    verify(dokkuTeamAppRepository, times(1))
        .save(eq(app(null, team1, "app-staff", DokkuAdminEmails.STAFF)));
    verify(dokkuTeamAppRepository, times(1))
        .save(eq(app(null, team1, "app-staff-by-name", DokkuAdminEmails.STAFF)));
    verify(dokkuTeamAppRepository, times(1))
        .save(eq(app(null, team1, "app-team-and-staff", DokkuAdminEmails.TEAM_AND_STAFF)));
    verify(dokkuTeamAppRepository, times(1))
        .save(eq(app(null, team1, "app-all", DokkuAdminEmails.ALL)));
    verify(dokkuTeamAppRepository, times(5)).save(any());
  }

  @Test
  @WithStaffCoursePermissions
  public void upload_with_only_a_header_does_nothing() throws Exception {
    givenCourseExists();

    MvcResult response =
        mockMvc.perform(upload("team,app,admin_emails\n")).andExpect(status().isOk()).andReturn();

    assertEquals(
        "{\"created\":0,\"updated\":0,\"unchanged\":0,\"rejected\":[]}",
        response.getResponse().getContentAsString());
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void upload_returns_400_for_an_empty_file() throws Exception {
    givenCourseExists();

    MvcResult response = mockMvc.perform(upload("")).andExpect(status().isBadRequest()).andReturn();

    assertEquals("CSV file is empty", reason(response));
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void upload_returns_400_when_the_header_is_not_team_app_admin_emails() throws Exception {
    givenCourseExists();
    when(teamRepository.findByCourseIdAndName(eq(1L), eq("s26-01"))).thenReturn(Optional.of(team1));
    when(dokkuTeamAppRepository.findByTeamIdAndAppName(any(), any())).thenReturn(Optional.empty());

    for (String header :
        List.of(
            "team,app",
            "name,app,admin_emails",
            "team,application,admin_emails",
            "team,app,admin",
            "app,team,admin_emails",
            "s26-01,proj-courses,All")) {
      MvcResult response =
          mockMvc
              .perform(upload(header + "\ns26-01,proj-courses,All\n"))
              .andExpect(status().isBadRequest())
              .andReturn();

      assertEquals(
          "CSV headers do not match expected format. Expected: team,app,admin_emails",
          reason(response),
          header);
    }
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void upload_returns_404_when_course_does_not_exist() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc
            .perform(upload("team,app,admin_emails\ns26-01,proj-courses,All\n"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals(
        Map.of("message", "Course with id 1 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(teamRepository, never()).findByCourseIdAndName(any(), any());
    verify(dokkuTeamAppRepository, never()).save(any());
  }

  // ---- CSV download ----

  @Test
  @WithStaffCoursePermissions
  public void download_writes_a_header_and_one_line_per_app_with_admin_emails_labels()
      throws Exception {
    givenCourseExists();
    when(dokkuTeamAppRepository.findByTeamCourseIdOrderByTeamNameAscAppNameAsc(eq(1L)))
        .thenReturn(
            List.of(
                app(7L, team1, "proj-courses", DokkuAdminEmails.TEAM_AND_STAFF),
                app(5L, team1, "proj-courses-qa", DokkuAdminEmails.NONE),
                app(6L, team2, "proj-dining", DokkuAdminEmails.ALL),
                app(8L, team2, "proj-dining-qa", DokkuAdminEmails.STAFF)));

    MvcResult response = performDownload();

    assertEquals(
        "team,app,admin_emails\r\n"
            + "s26-01,proj-courses,Team+Staff\r\n"
            + "s26-01,proj-courses-qa,None\r\n"
            + "s26-02,proj-dining,All\r\n"
            + "s26-02,proj-dining-qa,Staff\r\n",
        response.getResponse().getContentAsString());
    assertEquals(
        "attachment;filename=CMPSC156_dokku_team_apps.csv",
        response.getResponse().getHeader("Content-Disposition"));
    assertEquals("text/csv; charset=UTF-8", response.getResponse().getContentType());
    assertEquals(
        "Content-Disposition", response.getResponse().getHeader("Access-Control-Expose-Headers"));
  }

  @Test
  @WithInstructorCoursePermissions
  public void download_for_a_course_with_no_apps_has_only_the_header() throws Exception {
    givenCourseExists();
    when(dokkuTeamAppRepository.findByTeamCourseIdOrderByTeamNameAscAppNameAsc(eq(1L)))
        .thenReturn(List.of());

    MvcResult response = performDownload();

    assertEquals("team,app,admin_emails\r\n", response.getResponse().getContentAsString());
  }

  @Test
  @WithInstructorCoursePermissions
  public void download_returns_404_when_course_does_not_exist() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc
            .perform(get(DOWNLOAD_URL).param("courseId", "1"))
            .andExpect(status().isNotFound())
            .andReturn();

    assertEquals(
        Map.of("message", "Course with id 1 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(dokkuTeamAppRepository, never()).findByTeamCourseIdOrderByTeamNameAscAppNameAsc(any());
  }
}

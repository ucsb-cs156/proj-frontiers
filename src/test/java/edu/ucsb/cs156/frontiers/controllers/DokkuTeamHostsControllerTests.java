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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.ucsb.cs156.frontiers.ControllerTestCase;
import edu.ucsb.cs156.frontiers.annotations.WithInstructorCoursePermissions;
import edu.ucsb.cs156.frontiers.annotations.WithStaffCoursePermissions;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.DokkuTeamHost;
import edu.ucsb.cs156.frontiers.entities.Team;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.repositories.DokkuTeamHostRepository;
import edu.ucsb.cs156.frontiers.repositories.TeamRepository;
import edu.ucsb.cs156.frontiers.testconfig.TestConfig;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MvcResult;

@WebMvcTest(controllers = {DokkuTeamHostsController.class})
@Import({TestConfig.class})
public class DokkuTeamHostsControllerTests extends ControllerTestCase {

  @MockitoBean CourseRepository courseRepository;

  @MockitoBean TeamRepository teamRepository;

  @MockitoBean DokkuTeamHostRepository dokkuTeamHostRepository;

  private static final String URL = "/api/dokku/hosts";

  private Course course;
  private Team team1;
  private Team team2;
  private Team team3;
  private Team team4;
  private Team team5;

  @BeforeEach
  public void setUp() {
    course = Course.builder().id(1L).build();
    team1 = Team.builder().id(11L).name("s26-01").course(course).build();
    team2 = Team.builder().id(12L).name("s26-02").course(course).build();
    team3 = Team.builder().id(13L).name("s26-03").course(course).build();
    team4 = Team.builder().id(14L).name("s26-04").course(course).build();
    team5 = Team.builder().id(15L).name("s26-05").course(course).build();
  }

  private static DokkuTeamHost host(Long id, Team team, String host) {
    return DokkuTeamHost.builder().id(id).team(team).host(host).build();
  }

  private Map<String, String> errorBody(MvcResult response) throws Exception {
    return mapper.readValue(response.getResponse().getContentAsString(), Map.class);
  }

  /** The course exists and has the given teams and dokku hosts. */
  private void givenCourseWith(List<Team> teams, List<DokkuTeamHost> hosts) {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.of(course));
    when(teamRepository.findByCourseIdOrderByNameAsc(eq(1L))).thenReturn(teams);
    when(dokkuTeamHostRepository.findByTeamCourseId(eq(1L))).thenReturn(hosts);
  }

  private MvcResult performPut(String body) throws Exception {
    return mockMvc
        .perform(
            put(URL)
                .with(csrf())
                .param("courseId", "1")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
        .andReturn();
  }

  // ---- security ----

  @Test
  public void logged_out_users_cannot_get() throws Exception {
    mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().is(403));
    verify(courseRepository, never()).findById(any());
  }

  @Test
  @WithMockUser(roles = {"USER"})
  public void users_without_course_permissions_cannot_get_or_put() throws Exception {
    mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().is(403));
    assertEquals(
        403, performPut("[{\"teamId\":11,\"host\":\"dokku-01\"}]").getResponse().getStatus());
    verify(courseRepository, never()).findById(any());
    verify(dokkuTeamHostRepository, never()).save(any());
    verify(dokkuTeamHostRepository, never()).delete(any());
  }

  // ---- GET ----

  @Test
  @WithStaffCoursePermissions
  public void get_returns_one_row_per_team_with_an_empty_host_for_teams_without_one()
      throws Exception {
    givenCourseWith(
        List.of(team1, team2, team3),
        List.of(
            host(103L, team3, "dokku-03.cs.ucsb.edu"), host(101L, team1, "dokku-01.cs.ucsb.edu")));

    MvcResult response =
        mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().isOk()).andReturn();

    assertEquals(
        "[{\"teamId\":11,\"teamName\":\"s26-01\",\"host\":\"dokku-01.cs.ucsb.edu\"},"
            + "{\"teamId\":12,\"teamName\":\"s26-02\",\"host\":\"\"},"
            + "{\"teamId\":13,\"teamName\":\"s26-03\",\"host\":\"dokku-03.cs.ucsb.edu\"}]",
        response.getResponse().getContentAsString());
    verify(teamRepository, times(1)).findByCourseIdOrderByNameAsc(eq(1L));
    verify(dokkuTeamHostRepository, times(1)).findByTeamCourseId(eq(1L));
  }

  @Test
  @WithInstructorCoursePermissions
  public void get_returns_an_empty_list_for_a_course_with_no_teams() throws Exception {
    givenCourseWith(List.of(), List.of());

    MvcResult response =
        mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().isOk()).andReturn();

    assertEquals("[]", response.getResponse().getContentAsString());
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
    verify(teamRepository, never()).findByCourseIdOrderByNameAsc(any());
    verify(dokkuTeamHostRepository, never()).findByTeamCourseId(any());
  }

  // ---- PUT ----

  @Test
  @WithStaffCoursePermissions
  public void put_creates_updates_and_removes_hosts_and_returns_every_team() throws Exception {
    DokkuTeamHost existing1 = host(101L, team1, "old-01.cs.ucsb.edu");
    DokkuTeamHost existing3 = host(103L, team3, "dokku-03.cs.ucsb.edu");
    DokkuTeamHost existing4 = host(104L, team4, "dokku-04.cs.ucsb.edu");
    givenCourseWith(
        List.of(team1, team2, team3, team4, team5), List.of(existing1, existing3, existing4));

    // team1: changed; team2: new; team3: removed with blanks; team4: not mentioned;
    // team5: has no host and is given none
    MvcResult response =
        performPut(
            """
            [
              {"teamId": 11, "teamName": "s26-01", "host": "  dokku-01.cs.ucsb.edu "},
              {"teamId": 12, "host": "Dokku-02.CS.ucsb.edu"},
              {"teamId": 13, "host": "   "},
              {"teamId": 15, "host": ""}
            ]
            """);

    assertEquals(200, response.getResponse().getStatus());
    assertEquals(
        "[{\"teamId\":11,\"teamName\":\"s26-01\",\"host\":\"dokku-01.cs.ucsb.edu\"},"
            + "{\"teamId\":12,\"teamName\":\"s26-02\",\"host\":\"Dokku-02.CS.ucsb.edu\"},"
            + "{\"teamId\":13,\"teamName\":\"s26-03\",\"host\":\"\"},"
            + "{\"teamId\":14,\"teamName\":\"s26-04\",\"host\":\"dokku-04.cs.ucsb.edu\"},"
            + "{\"teamId\":15,\"teamName\":\"s26-05\",\"host\":\"\"}]",
        response.getResponse().getContentAsString());

    assertEquals("dokku-01.cs.ucsb.edu", existing1.getHost());
    assertEquals(101L, existing1.getId());
    verify(dokkuTeamHostRepository, times(1)).save(same(existing1));
    verify(dokkuTeamHostRepository, times(1))
        .save(eq(DokkuTeamHost.builder().team(team2).host("Dokku-02.CS.ucsb.edu").build()));
    verify(dokkuTeamHostRepository, times(2)).save(any());
    verify(dokkuTeamHostRepository, times(1)).delete(same(existing3));
    verify(dokkuTeamHostRepository, times(1)).delete(any());
    assertEquals("dokku-04.cs.ucsb.edu", existing4.getHost());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_removes_the_host_when_host_is_null_or_missing() throws Exception {
    DokkuTeamHost existing1 = host(101L, team1, "dokku-01.cs.ucsb.edu");
    DokkuTeamHost existing2 = host(102L, team2, "dokku-02.cs.ucsb.edu");
    givenCourseWith(List.of(team1, team2), List.of(existing1, existing2));

    MvcResult response = performPut("[{\"teamId\":11,\"host\":null},{\"teamId\":12}]");

    assertEquals(200, response.getResponse().getStatus());
    assertEquals(
        "[{\"teamId\":11,\"teamName\":\"s26-01\",\"host\":\"\"},"
            + "{\"teamId\":12,\"teamName\":\"s26-02\",\"host\":\"\"}]",
        response.getResponse().getContentAsString());
    verify(dokkuTeamHostRepository, times(1)).delete(same(existing1));
    verify(dokkuTeamHostRepository, times(1)).delete(same(existing2));
    verify(dokkuTeamHostRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_with_an_empty_list_changes_nothing() throws Exception {
    givenCourseWith(List.of(team1), List.of(host(101L, team1, "dokku-01.cs.ucsb.edu")));

    MvcResult response = performPut("[]");

    assertEquals(200, response.getResponse().getStatus());
    assertEquals(
        "[{\"teamId\":11,\"teamName\":\"s26-01\",\"host\":\"dokku-01.cs.ucsb.edu\"}]",
        response.getResponse().getContentAsString());
    verify(dokkuTeamHostRepository, never()).save(any());
    verify(dokkuTeamHostRepository, never()).delete(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_uses_the_last_entry_when_a_team_is_listed_twice() throws Exception {
    givenCourseWith(List.of(team1), List.of());

    MvcResult response =
        performPut("[{\"teamId\":11,\"host\":\"first\"},{\"teamId\":11,\"host\":\"second\"}]");

    assertEquals(200, response.getResponse().getStatus());
    assertEquals(
        "[{\"teamId\":11,\"teamName\":\"s26-01\",\"host\":\"second\"}]",
        response.getResponse().getContentAsString());
    verify(dokkuTeamHostRepository, times(1))
        .save(eq(DokkuTeamHost.builder().team(team1).host("second").build()));
    verify(dokkuTeamHostRepository, times(1)).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_accepts_a_host_of_the_maximum_length() throws Exception {
    givenCourseWith(List.of(team1), List.of());
    String longest = "a".repeat(DokkuTeamHostsController.MAX_HOST_LENGTH);
    assertEquals(255, longest.length());

    MvcResult response = performPut("[{\"teamId\":11,\"host\":\"%s\"}]".formatted(longest));

    assertEquals(200, response.getResponse().getStatus());
    verify(dokkuTeamHostRepository, times(1))
        .save(eq(DokkuTeamHost.builder().team(team1).host(longest).build()));
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_returns_400_and_saves_nothing_when_a_host_is_too_long() throws Exception {
    givenCourseWith(List.of(team1, team2), List.of());
    String tooLong = "a".repeat(256);

    MvcResult response =
        performPut(
            "[{\"teamId\":12,\"host\":\"dokku-02\"},{\"teamId\":11,\"host\":\"%s\"}]"
                .formatted(tooLong));

    assertEquals(400, response.getResponse().getStatus());
    assertEquals(
        Map.of(
            "message",
            "Dokku host \"%s\" for team s26-01 is not a valid host name".formatted(tooLong),
            "type",
            "IllegalArgumentException"),
        errorBody(response));
    verify(dokkuTeamHostRepository, never()).save(any());
    verify(dokkuTeamHostRepository, never()).delete(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_returns_400_and_changes_nothing_when_a_host_is_not_a_host_name()
      throws Exception {
    DokkuTeamHost existing1 = host(101L, team1, "dokku-01.cs.ucsb.edu");
    DokkuTeamHost existing2 = host(102L, team2, "dokku-02.cs.ucsb.edu");

    for (String bad :
        List.of(
            "dokku 03", "-dokku-03", ".dokku-03", "dokku_03", "https://dokku-03", "dokku-03!")) {
      givenCourseWith(List.of(team1, team2, team3), List.of(existing1, existing2));

      // The valid entries before the bad one must not be applied either
      MvcResult response =
          performPut(
              "[{\"teamId\":11,\"host\":\"new-01\"},{\"teamId\":12,\"host\":\"\"},"
                  + "{\"teamId\":13,\"host\":\" %s \"}]".formatted(bad));

      assertEquals(400, response.getResponse().getStatus(), bad);
      assertEquals(
          Map.of(
              "message",
              "Dokku host \"%s\" for team s26-03 is not a valid host name".formatted(bad),
              "type",
              "IllegalArgumentException"),
          errorBody(response));
    }
    assertEquals("dokku-01.cs.ucsb.edu", existing1.getHost());
    verify(dokkuTeamHostRepository, never()).save(any());
    verify(dokkuTeamHostRepository, never()).delete(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_returns_400_when_a_team_id_is_missing() throws Exception {
    givenCourseWith(List.of(team1), List.of());

    for (String body :
        List.of(
            "[{\"teamId\":11,\"host\":\"dokku-01\"},{\"host\":\"dokku-02\"}]",
            "[{\"teamId\":11,\"host\":\"dokku-01\"},{\"teamId\":null,\"host\":\"dokku-02\"}]",
            "[{\"teamId\":11,\"host\":\"dokku-01\"},null]")) {
      MvcResult response = performPut(body);

      assertEquals(400, response.getResponse().getStatus(), body);
      assertEquals(
          Map.of("message", "teamId is required", "type", "IllegalArgumentException"),
          errorBody(response));
    }
    verify(dokkuTeamHostRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_returns_404_and_saves_nothing_when_a_team_is_not_in_the_course()
      throws Exception {
    // team 99 exists, but in another course, so it is not among this course's teams
    givenCourseWith(List.of(team1), List.of());

    MvcResult response =
        performPut("[{\"teamId\":11,\"host\":\"dokku-01\"},{\"teamId\":99,\"host\":\"dokku-99\"}]");

    assertEquals(404, response.getResponse().getStatus());
    assertEquals(
        Map.of("message", "Team with id 99 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(dokkuTeamHostRepository, never()).save(any());
    verify(dokkuTeamHostRepository, never()).delete(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_returns_404_when_course_does_not_exist() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    MvcResult response = performPut("[{\"teamId\":11,\"host\":\"dokku-01\"}]");

    assertEquals(404, response.getResponse().getStatus());
    assertEquals(
        Map.of("message", "Course with id 1 not found", "type", "EntityNotFoundException"),
        errorBody(response));
    verify(teamRepository, never()).findByCourseIdOrderByNameAsc(any());
    verify(dokkuTeamHostRepository, never()).save(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void put_returns_400_when_the_body_is_not_a_json_list() throws Exception {
    givenCourseWith(List.of(team1), List.of());

    assertEquals(400, performPut("this is not json").getResponse().getStatus());
    assertEquals(
        400, performPut("{\"teamId\":11,\"host\":\"dokku-01\"}").getResponse().getStatus());
    verify(dokkuTeamHostRepository, never()).save(any());
  }
}

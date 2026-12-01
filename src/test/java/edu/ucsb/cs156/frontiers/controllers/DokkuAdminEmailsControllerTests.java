package edu.ucsb.cs156.frontiers.controllers;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.ucsb.cs156.frontiers.ControllerTestCase;
import edu.ucsb.cs156.frontiers.annotations.WithInstructorCoursePermissions;
import edu.ucsb.cs156.frontiers.annotations.WithStaffCoursePermissions;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.CourseStaff;
import edu.ucsb.cs156.frontiers.entities.DokkuTeamApp;
import edu.ucsb.cs156.frontiers.entities.RosterStudent;
import edu.ucsb.cs156.frontiers.entities.Team;
import edu.ucsb.cs156.frontiers.entities.TeamMember;
import edu.ucsb.cs156.frontiers.enums.DokkuAdminEmails;
import edu.ucsb.cs156.frontiers.enums.RosterStatus;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.repositories.CourseStaffRepository;
import edu.ucsb.cs156.frontiers.repositories.DokkuTeamAppRepository;
import edu.ucsb.cs156.frontiers.repositories.RosterStudentRepository;
import edu.ucsb.cs156.frontiers.testconfig.TestConfig;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MvcResult;

@WebMvcTest(controllers = {DokkuAdminEmailsController.class})
@Import({TestConfig.class})
public class DokkuAdminEmailsControllerTests extends ControllerTestCase {

  @MockitoBean CourseRepository courseRepository;

  @MockitoBean CourseStaffRepository courseStaffRepository;

  @MockitoBean RosterStudentRepository rosterStudentRepository;

  @MockitoBean DokkuTeamAppRepository dokkuTeamAppRepository;

  private static final String URL = "/api/dokku/adminemails";

  private static final String HOST_01 = "dokku-01.cs.ucsb.edu";

  private Course course;

  // students of the course
  private RosterStudent alice;
  private RosterStudent bob;
  private RosterStudent carol;
  private RosterStudent dave;
  private RosterStudent dropped;
  private RosterStudent noEmail;

  /** A student who is also on the staff, and so appears in both lists. */
  private RosterStudent taAsStudent;

  private Team team1;
  private Team team2;
  private Team staffTeam;

  @BeforeEach
  public void setUp() {
    course = Course.builder().id(1L).courseName("CMPSC156").build();

    alice = student("alice@ucsb.edu", RosterStatus.ROSTER);
    bob = student("bob@ucsb.edu", RosterStatus.MANUAL);
    carol = student("carol@ucsb.edu", RosterStatus.ROSTER);
    dave = student("dave@ucsb.edu", RosterStatus.ROSTER);
    dropped = student("dropped@ucsb.edu", RosterStatus.DROPPED);
    noEmail = student(null, RosterStatus.ROSTER);
    taAsStudent = student("ta@ucsb.edu", RosterStatus.ROSTER);

    // members are listed out of order, to show that they are sorted
    team1 = team(11L, "s26-01", taAsStudent, dropped, bob, alice);
    team2 = team(12L, "s26-02", noEmail, carol);
    // a staff team has no members of its own
    staffTeam = Team.builder().id(13L).name("staff").course(course).isStaffTeam(true).build();
  }

  private static RosterStudent student(String email, RosterStatus status) {
    return RosterStudent.builder().email(email).rosterStatus(status).build();
  }

  private Team team(Long id, String name, RosterStudent... students) {
    Team team = Team.builder().id(id).name(name).course(course).build();
    List<TeamMember> members = new ArrayList<>();
    for (RosterStudent student : students) {
      members.add(TeamMember.builder().team(team).rosterStudent(student).build());
    }
    team.setTeamMembers(members);
    return team;
  }

  private static CourseStaff staff(String email) {
    return CourseStaff.builder().email(email).build();
  }

  private static DokkuTeamApp app(
      Long id, Team team, String appName, DokkuAdminEmails adminEmails, String dokkuHost) {
    return DokkuTeamApp.builder()
        .id(id)
        .team(team)
        .appName(appName)
        .adminEmails(adminEmails)
        .dokkuHost(dokkuHost)
        .build();
  }

  private void givenCourseExists() {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.of(course));
  }

  /** Staff and students in an order that is not sorted, with entries that must be left out. */
  private void givenStaffAndStudents() {
    when(courseStaffRepository.findByCourseId(eq(1L)))
        .thenReturn(
            Arrays.asList(
                staff("zed@ucsb.edu"), staff(null), staff("  "), staff(""), staff("ta@ucsb.edu")));
    when(rosterStudentRepository.findByCourseId(eq(1L)))
        .thenReturn(List.of(dave, noEmail, carol, dropped, taAsStudent, bob, alice));
  }

  private String getAdminEmails() throws Exception {
    MvcResult response =
        mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().isOk()).andReturn();
    return response.getResponse().getContentAsString();
  }

  private static String row(
      long id,
      String teamName,
      String appName,
      String dokkuHost,
      String adminEmails,
      String... emails) {
    String host = dokkuHost == null ? "null" : "\"" + dokkuHost + "\"";
    String fullAppHost = dokkuHost == null ? "null" : "\"" + appName + "." + dokkuHost + "\"";
    String list = emails.length == 0 ? "[]" : "[\"" + String.join("\",\"", emails) + "\"]";
    return "{\"id\":%d,\"teamName\":\"%s\",\"appName\":\"%s\",\"dokkuHost\":%s,\"fullAppHost\":%s,\"adminEmails\":\"%s\",\"emails\":%s}"
        .formatted(id, teamName, appName, host, fullAppHost, adminEmails, list);
  }

  // ---- security ----

  @Test
  public void logged_out_users_cannot_get() throws Exception {
    mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().is(403));
    verify(courseRepository, never()).findById(any());
  }

  @Test
  @WithMockUser(roles = {"USER"})
  public void users_without_course_permissions_cannot_get() throws Exception {
    mockMvc.perform(get(URL).param("courseId", "1")).andExpect(status().is(403));

    verify(courseRepository, never()).findById(any());
    verify(rosterStudentRepository, never()).findByCourseId(any());
    verify(courseStaffRepository, never()).findByCourseId(any());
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
        mapper.readValue(response.getResponse().getContentAsString(), Map.class));
    verify(dokkuTeamAppRepository, never()).findByTeamCourseIdOrderByTeamNameAscAppNameAsc(any());
    verify(rosterStudentRepository, never()).findByCourseId(any());
    verify(courseStaffRepository, never()).findByCourseId(any());
  }

  // ---- what each choice stands for ----

  @Test
  @WithInstructorCoursePermissions
  public void each_app_gets_the_emails_that_its_choice_stands_for() throws Exception {
    givenCourseExists();
    givenStaffAndStudents();
    when(dokkuTeamAppRepository.findByTeamCourseIdOrderByTeamNameAscAppNameAsc(eq(1L)))
        .thenReturn(
            List.of(
                app(1L, team1, "app-none", DokkuAdminEmails.NONE, HOST_01),
                app(2L, team1, "app-staff", DokkuAdminEmails.STAFF, HOST_01),
                app(3L, team1, "app-team", DokkuAdminEmails.TEAM_AND_STAFF, HOST_01),
                app(4L, team1, "app-all", DokkuAdminEmails.ALL, HOST_01)));

    // Staff come first, then the members of the team, then the other students; each group is
    // sorted. ta@ucsb.edu is on the staff and on the team, and is listed once. The student who
    // dropped is left out, on the team and in the course, and so are missing and blank emails.
    assertEquals(
        "["
            + row(1, "s26-01", "app-none", HOST_01, "NONE")
            + ","
            + row(2, "s26-01", "app-staff", HOST_01, "STAFF", "ta@ucsb.edu", "zed@ucsb.edu")
            + ","
            + row(
                3,
                "s26-01",
                "app-team",
                HOST_01,
                "TEAM_AND_STAFF",
                "ta@ucsb.edu",
                "zed@ucsb.edu",
                "alice@ucsb.edu",
                "bob@ucsb.edu")
            + ","
            + row(
                4,
                "s26-01",
                "app-all",
                HOST_01,
                "ALL",
                "ta@ucsb.edu",
                "zed@ucsb.edu",
                "alice@ucsb.edu",
                "bob@ucsb.edu",
                "carol@ucsb.edu",
                "dave@ucsb.edu")
            + "]",
        getAdminEmails());

    verify(courseStaffRepository, times(1)).findByCourseId(eq(1L));
    verify(rosterStudentRepository, times(1)).findByCourseId(eq(1L));
    verify(dokkuTeamAppRepository, times(1)).findByTeamCourseIdOrderByTeamNameAscAppNameAsc(eq(1L));
  }

  @Test
  @WithStaffCoursePermissions
  public void the_team_of_each_app_decides_its_team_emails_and_its_host() throws Exception {
    givenCourseExists();
    givenStaffAndStudents();
    when(dokkuTeamAppRepository.findByTeamCourseIdOrderByTeamNameAscAppNameAsc(eq(1L)))
        .thenReturn(
            List.of(
                app(7L, team1, "proj-courses", DokkuAdminEmails.TEAM_AND_STAFF, HOST_01),
                // team2 has no dokku host, and one of its two members has no email
                app(6L, team2, "proj-dining", DokkuAdminEmails.TEAM_AND_STAFF, null),
                app(9L, team2, "proj-dining-qa", DokkuAdminEmails.ALL, null),
                // the staff team has no members of its own
                app(
                    8L,
                    staffTeam,
                    "proj-staff",
                    DokkuAdminEmails.TEAM_AND_STAFF,
                    "dokku-00.cs.ucsb.edu")));

    assertEquals(
        "["
            + row(
                7,
                "s26-01",
                "proj-courses",
                HOST_01,
                "TEAM_AND_STAFF",
                "ta@ucsb.edu",
                "zed@ucsb.edu",
                "alice@ucsb.edu",
                "bob@ucsb.edu")
            + ","
            + row(
                6,
                "s26-02",
                "proj-dining",
                null,
                "TEAM_AND_STAFF",
                "ta@ucsb.edu",
                "zed@ucsb.edu",
                "carol@ucsb.edu")
            + ","
            + row(
                9,
                "s26-02",
                "proj-dining-qa",
                null,
                "ALL",
                "ta@ucsb.edu",
                "zed@ucsb.edu",
                "carol@ucsb.edu",
                "alice@ucsb.edu",
                "bob@ucsb.edu",
                "dave@ucsb.edu")
            + ","
            + row(
                8,
                "staff",
                "proj-staff",
                "dokku-00.cs.ucsb.edu",
                "TEAM_AND_STAFF",
                "ta@ucsb.edu",
                "zed@ucsb.edu")
            + "]",
        getAdminEmails());
  }

  @Test
  @WithInstructorCoursePermissions
  public void a_course_without_staff_or_students_has_no_emails() throws Exception {
    givenCourseExists();
    when(courseStaffRepository.findByCourseId(eq(1L))).thenReturn(List.of());
    when(rosterStudentRepository.findByCourseId(eq(1L))).thenReturn(List.of());
    Team emptyTeam = team(14L, "s26-04");
    when(dokkuTeamAppRepository.findByTeamCourseIdOrderByTeamNameAscAppNameAsc(eq(1L)))
        .thenReturn(List.of(app(4L, emptyTeam, "app-all", DokkuAdminEmails.ALL, HOST_01)));

    assertEquals("[" + row(4, "s26-04", "app-all", HOST_01, "ALL") + "]", getAdminEmails());
  }

  @Test
  @WithInstructorCoursePermissions
  public void a_course_without_apps_has_no_rows() throws Exception {
    givenCourseExists();
    givenStaffAndStudents();
    when(dokkuTeamAppRepository.findByTeamCourseIdOrderByTeamNameAscAppNameAsc(eq(1L)))
        .thenReturn(List.of());

    assertEquals("[]", getAdminEmails());
  }
}

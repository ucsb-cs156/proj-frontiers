package edu.ucsb.cs156.frontiers.repositories;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.DokkuTeamApp;
import edu.ucsb.cs156.frontiers.entities.DokkuTeamHost;
import edu.ucsb.cs156.frontiers.entities.Team;
import edu.ucsb.cs156.frontiers.enums.DokkuAdminEmails;
import edu.ucsb.cs156.jobs.entities.Job;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.ActiveProfiles;

/**
 * Runs the dokku team host and dokku team app repositories against a real (H2) database whose
 * schema is built by the Liquibase changelog, not by Hibernate. This is the only place where the
 * derived query method names, the migration's table and column names, its unique constraints and
 * its ON DELETE CASCADE foreign keys are actually exercised; the controller tests mock the
 * repositories.
 *
 * <p>The jobs library's entities are scanned too, because some of this application's entities refer
 * to them; in the running application its auto-configuration does that.
 */
@DataJpaTest
@EntityScan(basePackageClasses = {Course.class, Job.class})
@ActiveProfiles("test")
public class DokkuTeamRepositoriesTests {

  @Autowired CourseRepository courseRepository;

  @Autowired TeamRepository teamRepository;

  @Autowired DokkuTeamHostRepository dokkuTeamHostRepository;

  @Autowired DokkuTeamAppRepository dokkuTeamAppRepository;

  @Autowired TestEntityManager entityManager;

  private Course course;
  private Course otherCourse;
  private Team team1;
  private Team team2;
  private Team otherCourseTeam;

  @BeforeEach
  public void setUp() {
    course = courseRepository.save(Course.builder().courseName("CMPSC156").build());
    otherCourse = courseRepository.save(Course.builder().courseName("CMPSC148").build());
    // saved out of name order, so that the sorted queries have something to sort
    team2 = teamRepository.save(Team.builder().name("s26-02").course(course).build());
    team1 = teamRepository.save(Team.builder().name("s26-01").course(course).build());
    otherCourseTeam =
        teamRepository.save(Team.builder().name("s26-01").course(otherCourse).build());

    dokkuTeamHostRepository.save(host(team1, "dokku-01.cs.ucsb.edu"));
    dokkuTeamHostRepository.save(host(otherCourseTeam, "dokku-09.cs.ucsb.edu"));

    dokkuTeamAppRepository.save(app(team2, "proj-dining", DokkuAdminEmails.ALL));
    dokkuTeamAppRepository.save(app(team1, "proj-courses-qa", DokkuAdminEmails.NONE));
    dokkuTeamAppRepository.save(app(team1, "proj-courses", DokkuAdminEmails.TEAM_AND_STAFF));
    dokkuTeamAppRepository.save(app(otherCourseTeam, "proj-courses", DokkuAdminEmails.NONE));

    flushAndClear();
  }

  private static DokkuTeamHost host(Team team, String host) {
    return DokkuTeamHost.builder().team(team).host(host).build();
  }

  private static DokkuTeamApp app(Team team, String appName, DokkuAdminEmails adminEmails) {
    return DokkuTeamApp.builder().team(team).appName(appName).adminEmails(adminEmails).build();
  }

  /** Writes pending changes to the database and forgets every loaded entity. */
  private void flushAndClear() {
    entityManager.flush();
    entityManager.clear();
  }

  private List<String> appsOf(Long courseId) {
    return dokkuTeamAppRepository.findByTeamCourseIdOrderByTeamNameAscAppNameAsc(courseId).stream()
        .map(a -> a.getTeam().getName() + "/" + a.getAppName() + "/" + a.getAdminEmails())
        .toList();
  }

  /** For each app of the course: its name, the dokku host of its team, and its full app host. */
  private List<String> hostsOfApps(Long courseId) {
    return dokkuTeamAppRepository.findByTeamCourseIdOrderByTeamNameAscAppNameAsc(courseId).stream()
        .map(a -> a.getAppName() + " " + a.getDokkuHost() + " " + a.getFullAppHost())
        .toList();
  }

  private List<String> hostsOf(Long courseId) {
    return dokkuTeamHostRepository.findByTeamCourseId(courseId).stream()
        .map(h -> h.getTeam().getName() + "/" + h.getHost())
        .toList();
  }

  @Test
  public void hosts_are_found_by_course_and_by_team() {
    assertEquals(List.of("s26-01/dokku-01.cs.ucsb.edu"), hostsOf(course.getId()));
    assertEquals(List.of("s26-01/dokku-09.cs.ucsb.edu"), hostsOf(otherCourse.getId()));

    Optional<DokkuTeamHost> found = dokkuTeamHostRepository.findByTeamId(team1.getId());
    assertTrue(found.isPresent());
    assertEquals("dokku-01.cs.ucsb.edu", found.get().getHost());
    assertEquals(team1.getId(), found.get().getTeam().getId());
    assertEquals(Optional.empty(), dokkuTeamHostRepository.findByTeamId(team2.getId()));
  }

  @Test
  public void apps_are_found_by_course_sorted_by_team_name_then_app_name() {
    assertEquals(
        List.of(
            "s26-01/proj-courses/TEAM_AND_STAFF",
            "s26-01/proj-courses-qa/NONE",
            "s26-02/proj-dining/ALL"),
        appsOf(course.getId()));
    assertEquals(List.of("s26-01/proj-courses/NONE"), appsOf(otherCourse.getId()));
  }

  @Test
  public void an_app_is_found_by_team_and_name() {
    Optional<DokkuTeamApp> found =
        dokkuTeamAppRepository.findByTeamIdAndAppName(team1.getId(), "proj-courses");
    assertTrue(found.isPresent());
    assertEquals(DokkuAdminEmails.TEAM_AND_STAFF, found.get().getAdminEmails());
    assertEquals(team1.getId(), found.get().getTeam().getId());

    // the same app name on another team is a different app, and team2 has no such app
    assertEquals(
        DokkuAdminEmails.NONE,
        dokkuTeamAppRepository
            .findByTeamIdAndAppName(otherCourseTeam.getId(), "proj-courses")
            .orElseThrow()
            .getAdminEmails());
    assertEquals(
        Optional.empty(),
        dokkuTeamAppRepository.findByTeamIdAndAppName(team2.getId(), "proj-courses"));
  }

  @Test
  public void an_app_is_loaded_with_the_dokku_host_of_its_team() {
    // team1 has a dokku host, and team2 has none
    assertEquals(
        List.of(
            "proj-courses dokku-01.cs.ucsb.edu proj-courses.dokku-01.cs.ucsb.edu",
            "proj-courses-qa dokku-01.cs.ucsb.edu proj-courses-qa.dokku-01.cs.ucsb.edu",
            "proj-dining null null"),
        hostsOfApps(course.getId()));
    // the app of the same name in the other course gets the host of its own team
    assertEquals(
        List.of("proj-courses dokku-09.cs.ucsb.edu proj-courses.dokku-09.cs.ucsb.edu"),
        hostsOfApps(otherCourse.getId()));

    DokkuTeamApp byId =
        dokkuTeamAppRepository
            .findByTeamIdAndAppName(team1.getId(), "proj-courses-qa")
            .orElseThrow();
    assertEquals("proj-courses-qa.dokku-01.cs.ucsb.edu", byId.getFullAppHost());
  }

  @Test
  public void the_dokku_host_of_an_app_follows_the_host_of_its_team() {
    DokkuTeamHost host = dokkuTeamHostRepository.findByTeamId(team1.getId()).orElseThrow();
    host.setHost("dokku-07.cs.ucsb.edu");
    dokkuTeamHostRepository.save(host);
    dokkuTeamHostRepository.save(
        host(teamRepository.findById(team2.getId()).orElseThrow(), "dokku-02.cs.ucsb.edu"));
    flushAndClear();

    assertEquals(
        List.of(
            "proj-courses dokku-07.cs.ucsb.edu proj-courses.dokku-07.cs.ucsb.edu",
            "proj-courses-qa dokku-07.cs.ucsb.edu proj-courses-qa.dokku-07.cs.ucsb.edu",
            "proj-dining dokku-02.cs.ucsb.edu proj-dining.dokku-02.cs.ucsb.edu"),
        hostsOfApps(course.getId()));

    dokkuTeamHostRepository.delete(
        dokkuTeamHostRepository.findByTeamId(team1.getId()).orElseThrow());
    flushAndClear();

    assertEquals(
        List.of(
            "proj-courses null null",
            "proj-courses-qa null null",
            "proj-dining dokku-02.cs.ucsb.edu proj-dining.dokku-02.cs.ucsb.edu"),
        hostsOfApps(course.getId()));
  }

  @Test
  public void saving_an_app_does_not_write_its_dokku_host() {
    // the host is read from the team's row; a value that is set on the app is not stored
    DokkuTeamApp app =
        dokkuTeamAppRepository.findByTeamIdAndAppName(team2.getId(), "proj-dining").orElseThrow();
    app.setDokkuHost("made-up.example.org");
    dokkuTeamAppRepository.save(app);
    flushAndClear();

    assertEquals("proj-dining null null", hostsOfApps(course.getId()).get(2));
  }

  @Test
  public void a_team_cannot_have_two_hosts() {
    assertThrows(
        DataIntegrityViolationException.class,
        () ->
            dokkuTeamHostRepository.saveAndFlush(
                host(
                    teamRepository.findById(team1.getId()).orElseThrow(), "dokku-02.cs.ucsb.edu")));
  }

  @Test
  public void a_team_cannot_have_two_apps_with_the_same_name() {
    assertThrows(
        DataIntegrityViolationException.class,
        () ->
            dokkuTeamAppRepository.saveAndFlush(
                app(
                    teamRepository.findById(team1.getId()).orElseThrow(),
                    "proj-courses",
                    DokkuAdminEmails.ALL)));
  }

  @Test
  public void deleting_a_team_the_way_the_teams_controller_does_removes_its_host_and_apps() {
    // the same steps as TeamsController.deleteTeam
    Team team = teamRepository.findById(team1.getId()).orElseThrow();
    team.getCourse().getTeams().remove(team);
    team.setCourse(null);
    teamRepository.delete(team);
    flushAndClear();

    assertEquals(Optional.empty(), teamRepository.findById(team1.getId()));
    assertEquals(List.of(), hostsOf(course.getId()));
    assertEquals(Optional.empty(), dokkuTeamHostRepository.findByTeamId(team1.getId()));
    assertEquals(List.of("s26-02/proj-dining/ALL"), appsOf(course.getId()));

    // the other course is untouched
    assertEquals(List.of("s26-01/dokku-09.cs.ucsb.edu"), hostsOf(otherCourse.getId()));
    assertEquals(List.of("s26-01/proj-courses/NONE"), appsOf(otherCourse.getId()));
  }

  @Test
  public void deleting_a_course_removes_the_hosts_and_apps_of_its_teams() {
    // the same call as CoursesController.deleteCourse, which cascades to the course's teams
    courseRepository.delete(courseRepository.findById(course.getId()).orElseThrow());
    flushAndClear();

    assertEquals(Optional.empty(), courseRepository.findById(course.getId()));
    assertEquals(Optional.empty(), teamRepository.findById(team1.getId()));
    assertEquals(List.of(), hostsOf(course.getId()));
    assertEquals(List.of(), appsOf(course.getId()));

    assertEquals(2, dokkuTeamHostRepository.count() + dokkuTeamAppRepository.count());
    assertEquals(List.of("s26-01/dokku-09.cs.ucsb.edu"), hostsOf(otherCourse.getId()));
    assertEquals(List.of("s26-01/proj-courses/NONE"), appsOf(otherCourse.getId()));
  }
}

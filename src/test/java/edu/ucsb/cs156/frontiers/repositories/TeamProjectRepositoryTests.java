package edu.ucsb.cs156.frontiers.repositories;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.Team;
import edu.ucsb.cs156.frontiers.entities.TeamProject;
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
 * Runs the team project repository against a real (H2) database whose schema is built by the
 * Liquibase changelog, not by Hibernate, so that the derived query method names, the migration's
 * table and column names, its unique constraint and its ON DELETE CASCADE foreign key are actually
 * exercised; the controller tests mock the repository. See also DokkuTeamRepositoriesTests.
 */
@DataJpaTest
@EntityScan(basePackageClasses = {Course.class, Job.class})
@ActiveProfiles("test")
public class TeamProjectRepositoryTests {

  @Autowired CourseRepository courseRepository;

  @Autowired TeamRepository teamRepository;

  @Autowired TeamProjectRepository teamProjectRepository;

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
    // saved out of name order, so that the sorted query has something to sort
    team2 = teamRepository.save(Team.builder().name("s26-02").course(course).build());
    team1 = teamRepository.save(Team.builder().name("s26-01").course(course).build());
    otherCourseTeam =
        teamRepository.save(Team.builder().name("s26-01").course(otherCourse).build());

    teamProjectRepository.save(project(team2, "proj-dining-s26-02"));
    teamProjectRepository.save(project(team1, "proj-organic-s26-01"));
    teamProjectRepository.save(project(team1, "proj-courses-s26-01"));
    teamProjectRepository.save(project(otherCourseTeam, "proj-courses-s26-01"));

    flushAndClear();
  }

  private static TeamProject project(Team team, String repoName) {
    return TeamProject.builder().team(team).repoName(repoName).build();
  }

  /** Writes pending changes to the database and forgets every loaded entity. */
  private void flushAndClear() {
    entityManager.flush();
    entityManager.clear();
  }

  private List<String> projectsOf(Long courseId) {
    return teamProjectRepository.findByTeamCourseIdOrderByTeamNameAscRepoNameAsc(courseId).stream()
        .map(p -> p.getTeam().getName() + "/" + p.getRepoName())
        .toList();
  }

  @Test
  public void projects_are_found_by_course_sorted_by_team_name_then_repo_name() {
    assertEquals(
        List.of(
            "s26-01/proj-courses-s26-01",
            "s26-01/proj-organic-s26-01",
            "s26-02/proj-dining-s26-02"),
        projectsOf(course.getId()));
    assertEquals(List.of("s26-01/proj-courses-s26-01"), projectsOf(otherCourse.getId()));
  }

  @Test
  public void projects_are_found_by_team_sorted_by_repo_name() {
    assertEquals(
        List.of("proj-courses-s26-01", "proj-organic-s26-01"),
        teamProjectRepository.findByTeamIdOrderByRepoNameAsc(team1.getId()).stream()
            .map(TeamProject::getRepoName)
            .toList());
    assertEquals(
        List.of("proj-dining-s26-02"),
        teamProjectRepository.findByTeamIdOrderByRepoNameAsc(team2.getId()).stream()
            .map(TeamProject::getRepoName)
            .toList());
  }

  @Test
  public void a_project_is_found_by_team_and_repo_name_whatever_the_case() {
    TeamProject found =
        teamProjectRepository
            .findByTeamIdAndRepoNameIgnoreCase(team1.getId(), "PROJ-Courses-S26-01")
            .orElseThrow();
    assertEquals("proj-courses-s26-01", found.getRepoName());
    assertEquals(team1.getId(), found.getTeam().getId());

    assertEquals(
        Optional.empty(),
        teamProjectRepository.findByTeamIdAndRepoNameIgnoreCase(
            team2.getId(), "proj-courses-s26-01"));
  }

  @Test
  public void a_team_cannot_have_the_same_repo_twice() {
    assertThrows(
        DataIntegrityViolationException.class,
        () ->
            teamProjectRepository.saveAndFlush(
                project(
                    teamRepository.findById(team1.getId()).orElseThrow(), "proj-courses-s26-01")));
  }

  @Test
  public void deleting_a_team_the_way_the_teams_controller_does_removes_its_projects() {
    // the same steps as TeamsController.deleteTeam
    Team team = teamRepository.findById(team1.getId()).orElseThrow();
    team.getCourse().getTeams().remove(team);
    team.setCourse(null);
    teamRepository.delete(team);
    flushAndClear();

    assertEquals(Optional.empty(), teamRepository.findById(team1.getId()));
    assertEquals(List.of("s26-02/proj-dining-s26-02"), projectsOf(course.getId()));
    assertEquals(List.of("s26-01/proj-courses-s26-01"), projectsOf(otherCourse.getId()));
  }

  @Test
  public void deleting_a_course_removes_the_projects_of_its_teams() {
    // the same call as CoursesController.deleteCourse, which cascades to the course's teams
    courseRepository.delete(courseRepository.findById(course.getId()).orElseThrow());
    flushAndClear();

    assertEquals(List.of(), projectsOf(course.getId()));
    assertEquals(1, teamProjectRepository.count());
    assertEquals(List.of("s26-01/proj-courses-s26-01"), projectsOf(otherCourse.getId()));
  }
}

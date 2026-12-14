package edu.ucsb.cs156.frontiers.controllers;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.RosterStudent;
import edu.ucsb.cs156.frontiers.entities.Team;
import edu.ucsb.cs156.frontiers.entities.TeamMember;
import edu.ucsb.cs156.frontiers.enums.RosterStatus;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.repositories.RosterStudentRepository;
import edu.ucsb.cs156.frontiers.repositories.TeamMemberRepository;
import edu.ucsb.cs156.frontiers.repositories.TeamRepository;
import edu.ucsb.cs156.frontiers.services.CurrentUserService;
import edu.ucsb.cs156.frontiers.services.OrganizationMemberService;
import edu.ucsb.cs156.frontiers.services.StudentDropService;
import edu.ucsb.cs156.frontiers.services.UpdateUserService;
import edu.ucsb.cs156.jobs.services.JobService;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.access.hierarchicalroles.RoleHierarchy;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Deletes students through the controller against a real (in-memory) database with the Liquibase
 * schema, and no surrounding test transaction, so each delete really commits.
 */
@DataJpaTest
@EntityScan(basePackages = {"edu.ucsb.cs156.frontiers.entities", "edu.ucsb.cs156.jobs.entities"})
@Import({RosterStudentsController.class, StudentDropService.class})
@Transactional(propagation = Propagation.NOT_SUPPORTED)
public class RosterStudentsDeleteDatabaseTests {

  @Autowired private RosterStudentsController controller;
  @Autowired private CourseRepository courseRepository;
  @Autowired private RosterStudentRepository rosterStudentRepository;
  @Autowired private TeamRepository teamRepository;
  @Autowired private TeamMemberRepository teamMemberRepository;
  @MockitoBean private JobService jobService;
  @MockitoBean private OrganizationMemberService organizationMemberService;
  @MockitoBean private UpdateUserService updateUserService;
  @MockitoBean private CurrentUserService currentUserService;
  @MockitoBean private RoleHierarchy roleHierarchy;

  private Course course;
  private RosterStudent retained;
  private Team teamA;
  private Team teamB;

  @BeforeEach
  public void setUp() {
    course =
        courseRepository.save(
            Course.builder().courseName("CS156").instructorEmail("prof@ucsb.edu").build());
    retained = saveStudent("2", RosterStatus.ROSTER);
    teamA = teamRepository.save(Team.builder().name("Team A").course(course).build());
    teamB = teamRepository.save(Team.builder().name("Team B").course(course).build());
    addToTeam(teamA, retained);
  }

  @AfterEach
  public void cleanUp() {
    teamMemberRepository.deleteAll();
    teamRepository.deleteAll();
    rosterStudentRepository.deleteAll();
    courseRepository.deleteAll();
  }

  private RosterStudent saveStudent(String studentId, RosterStatus rosterStatus) {
    return rosterStudentRepository.save(
        RosterStudent.builder()
            .course(course)
            .studentId(studentId)
            .firstName("Student")
            .lastName(studentId)
            .email(studentId + "@ucsb.edu")
            .rosterStatus(rosterStatus)
            .build());
  }

  private void addToTeam(Team team, RosterStudent student) {
    teamMemberRepository.save(TeamMember.builder().team(team).rosterStudent(student).build());
  }

  /** Only the retained student is left, and they are still the only member of Team A. */
  private void assertOnlyRetainedStudentIsLeft() {
    assertEquals(
        List.of(retained.getId()),
        rosterStudentRepository.findAll().stream().map(RosterStudent::getId).toList());
    List<TeamMember> members = teamMemberRepository.findAll();
    assertEquals(1, members.size());
    assertEquals(retained.getId(), members.get(0).getRosterStudent().getId());
    assertEquals(1, teamRepository.findById(teamA.getId()).orElseThrow().getTeamMembers().size());
    assertEquals(List.of(), teamRepository.findById(teamB.getId()).orElseThrow().getTeamMembers());
  }

  @ParameterizedTest
  @EnumSource(RosterStatus.class)
  public void deleting_a_student_removes_them_from_every_team(RosterStatus rosterStatus) {
    RosterStudent student = saveStudent("1", rosterStatus);
    addToTeam(teamA, student);
    addToTeam(teamB, student);

    controller.deleteRosterStudent(student.getId(), false);

    assertFalse(rosterStudentRepository.existsById(student.getId()));
    assertOnlyRetainedStudentIsLeft();
  }

  @Test
  public void purging_dropped_students_removes_them_from_every_team() {
    RosterStudent first = saveStudent("1", RosterStatus.DROPPED);
    RosterStudent second = saveStudent("3", RosterStatus.DROPPED);
    addToTeam(teamA, first);
    addToTeam(teamB, first);
    addToTeam(teamB, second);

    assertEquals(2, controller.purgeDroppedRosterStudents(course.getId(), false).deleted());

    assertOnlyRetainedStudentIsLeft();
  }
}

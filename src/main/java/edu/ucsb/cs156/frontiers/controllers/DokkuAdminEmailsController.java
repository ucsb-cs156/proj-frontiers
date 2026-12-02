package edu.ucsb.cs156.frontiers.controllers;

import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.CourseStaff;
import edu.ucsb.cs156.frontiers.entities.DokkuTeamApp;
import edu.ucsb.cs156.frontiers.entities.RosterStudent;
import edu.ucsb.cs156.frontiers.entities.Team;
import edu.ucsb.cs156.frontiers.entities.TeamMember;
import edu.ucsb.cs156.frontiers.enums.DokkuAdminEmails;
import edu.ucsb.cs156.frontiers.enums.RosterStatus;
import edu.ucsb.cs156.frontiers.errors.EntityNotFoundException;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.repositories.CourseStaffRepository;
import edu.ucsb.cs156.frontiers.repositories.DokkuTeamAppRepository;
import edu.ucsb.cs156.frontiers.repositories.RosterStudentRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Stream;
import java.util.stream.StreamSupport;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Works out, for each dokku app of the teams of a course, the emails that belong in the app's
 * {@code ADMIN_EMAILS} config variable. The choice that is stored for the app ({@link
 * DokkuAdminEmails}) says which groups of people are meant; this controller turns the groups into
 * emails.
 */
@Tag(name = "Dokku")
@RequestMapping("/api/dokku/adminemails")
@RestController
public class DokkuAdminEmailsController extends ApiController {

  @Autowired private DokkuTeamAppRepository dokkuTeamAppRepository;

  @Autowired private CourseRepository courseRepository;

  @Autowired private CourseStaffRepository courseStaffRepository;

  @Autowired private RosterStudentRepository rosterStudentRepository;

  /**
   * A dokku team app, with what is needed to set its ADMIN_EMAILS on its dokku host.
   *
   * @param id the id of the dokku team app
   * @param teamName the name of the team that the app belongs to
   * @param appName the name of the dokku app, e.g. {@code proj-courses-qa}
   * @param dokkuHost the dokku host of the team, or null if the team has none
   * @param fullAppHost the app name, a dot and the dokku host, or null if the team has no host
   * @param adminEmails the choice that is stored for the app
   * @param emails the emails that the choice stands for: staff first, then students, each group
   *     sorted, and no email twice
   */
  public record AdminEmailsRow(
      Long id,
      String teamName,
      String appName,
      String dokkuHost,
      String fullAppHost,
      DokkuAdminEmails adminEmails,
      List<String> emails) {}

  /**
   * Lists the dokku apps of every team of a course, each with the emails for its ADMIN_EMAILS.
   *
   * @param courseId the id of the course
   * @return the apps, sorted by team name and then by app name
   */
  @Operation(
      summary = "List the dokku apps of the teams of a course, each with its ADMIN_EMAILS",
      description =
          "For each dokku team app: its team, its dokku host, its full app host (app name, a dot,"
              + " and the dokku host) and the emails that its ADMIN_EMAILS choice stands for."
              + " None: no emails. Staff: the staff of the course. Team+Staff: the staff and the"
              + " members of the app's team. All: the staff and every student of the course."
              + " Students who dropped the course are left out. Sorted by team then app.")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @GetMapping("")
  public List<AdminEmailsRow> getAdminEmails(
      @Parameter(name = "courseId") @RequestParam Long courseId) {
    courseRepository
        .findById(courseId)
        .orElseThrow(() -> new EntityNotFoundException(Course.class, courseId));

    List<String> staff =
        sortedEmails(
            StreamSupport.stream(
                    courseStaffRepository.findByCourseId(courseId).spliterator(), false)
                .map(CourseStaff::getEmail));
    List<String> students =
        sortedEmails(
            StreamSupport.stream(
                    rosterStudentRepository.findByCourseId(courseId).spliterator(), false)
                .filter(DokkuAdminEmailsController::isOnRoster)
                .map(RosterStudent::getEmail));

    return dokkuTeamAppRepository.findByTeamCourseIdOrderByTeamNameAscAppNameAsc(courseId).stream()
        .map(
            app ->
                new AdminEmailsRow(
                    app.getId(),
                    app.getTeam().getName(),
                    app.getAppName(),
                    app.getDokkuHost(),
                    app.getFullAppHost(),
                    app.getAdminEmails(),
                    emailsFor(app, staff, students)))
        .toList();
  }

  /**
   * The emails that an app's ADMIN_EMAILS choice stands for.
   *
   * @param app the dokku team app
   * @param staff the emails of the staff of the course
   * @param students the emails of the students of the course
   * @return the emails, each once: staff, then the members of the team, then the other students
   */
  private static List<String> emailsFor(
      DokkuTeamApp app, List<String> staff, List<String> students) {
    DokkuAdminEmails choice = app.getAdminEmails();
    Set<String> emails = new LinkedHashSet<>();
    if (choice.includesStaff()) {
      emails.addAll(staff);
    }
    if (choice.includesTeam()) {
      emails.addAll(teamEmails(app.getTeam()));
    }
    if (choice.includesAllStudents()) {
      emails.addAll(students);
    }
    return List.copyOf(emails);
  }

  /** The emails of the members of a team; a staff team has no members of its own. */
  private static List<String> teamEmails(Team team) {
    List<TeamMember> members = team.getTeamMembers();
    if (members == null) {
      return List.of();
    }
    return sortedEmails(
        members.stream()
            .map(TeamMember::getRosterStudent)
            .filter(DokkuAdminEmailsController::isOnRoster)
            .map(RosterStudent::getEmail));
  }

  /** A student who dropped the course is no longer on its roster. */
  private static boolean isOnRoster(RosterStudent student) {
    return student.getRosterStatus() != RosterStatus.DROPPED;
  }

  /** Sorts emails, leaving out those that are missing or blank. */
  private static List<String> sortedEmails(Stream<String> emails) {
    return emails.filter(Objects::nonNull).filter(email -> !email.isBlank()).sorted().toList();
  }
}

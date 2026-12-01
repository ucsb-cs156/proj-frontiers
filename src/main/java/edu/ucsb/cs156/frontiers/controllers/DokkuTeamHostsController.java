package edu.ucsb.cs156.frontiers.controllers;

import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.DokkuTeamHost;
import edu.ucsb.cs156.frontiers.entities.Team;
import edu.ucsb.cs156.frontiers.errors.EntityNotFoundException;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.repositories.DokkuTeamHostRepository;
import edu.ucsb.cs156.frontiers.repositories.TeamRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Reads and sets the dokku host of each team of a course (see {@link DokkuTeamHost}).
 *
 * <p>Both endpoints work on the whole course at once: the list always has one row for every team of
 * the course, whether or not the team has a dokku host, so that it can be shown and edited as a
 * table of teams.
 */
@Tag(name = "Dokku")
@RequestMapping("/api/dokku/hosts")
@RestController
public class DokkuTeamHostsController extends ApiController {

  /** The longest dokku host that can be stored. */
  public static final int MAX_HOST_LENGTH = 255;

  /**
   * A host name: letters, digits, hyphens and periods, starting with a letter or digit, e.g. {@code
   * dokku-07.cs.ucsb.edu}.
   */
  static final Pattern HOST_PATTERN = Pattern.compile("^[A-Za-z0-9][A-Za-z0-9.-]*$");

  @Autowired private DokkuTeamHostRepository dokkuTeamHostRepository;

  @Autowired private TeamRepository teamRepository;

  @Autowired private CourseRepository courseRepository;

  /**
   * One row of the table of teams and their dokku hosts.
   *
   * @param teamId the id of the team
   * @param teamName the name of the team
   * @param host the team's dokku host, or the empty string if it has none
   */
  public record TeamHostRow(Long teamId, String teamName, String host) {}

  /**
   * A request to set the dokku host of one team.
   *
   * @param teamId the id of the team
   * @param host the new dokku host; null or blank removes the team's dokku host
   */
  public record TeamHostUpdate(Long teamId, String host) {}

  /**
   * Lists every team of a course with its dokku host.
   *
   * @param courseId the id of the course
   * @return one row per team of the course, sorted by team name
   */
  @Operation(
      summary = "List every team of a course with its dokku host",
      description =
          "Returns one row per team of the course, sorted by team name. The host is the empty"
              + " string for a team that has no dokku host.")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @GetMapping("")
  public List<TeamHostRow> getHosts(@Parameter(name = "courseId") @RequestParam Long courseId) {
    ensureCourseExists(courseId);
    return rows(teamsOf(courseId), hostsByTeamId(courseId));
  }

  /**
   * Sets the dokku hosts of some or all of the teams of a course. Teams that are not mentioned are
   * left as they are. Every entry is checked before anything is saved, so a request with an invalid
   * entry changes nothing.
   *
   * @param courseId the id of the course
   * @param updates the teams to change, each with its new dokku host
   * @return one row per team of the course, sorted by team name, as it is after the update
   */
  @Operation(
      summary = "Set the dokku hosts of teams of a course",
      description =
          "The request body is a JSON list of {teamId, host}. A blank host removes that team's"
              + " dokku host; teams not listed are unchanged. If any entry is invalid, nothing is"
              + " changed. Returns the same list as the GET endpoint, after the update.")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @PutMapping("")
  @Transactional
  public List<TeamHostRow> putHosts(
      @Parameter(name = "courseId") @RequestParam Long courseId,
      @RequestBody List<TeamHostUpdate> updates) {
    ensureCourseExists(courseId);
    List<Team> teams = teamsOf(courseId);
    Map<Long, Team> teamsById = new HashMap<>();
    for (Team team : teams) {
      teamsById.put(team.getId(), team);
    }

    // Check every entry before saving any of them. If a team is listed twice, the last one wins.
    Map<Long, String> newHosts = new LinkedHashMap<>();
    for (TeamHostUpdate update : updates) {
      if (update == null || update.teamId() == null) {
        throw new IllegalArgumentException("teamId is required");
      }
      Team team = teamsById.get(update.teamId());
      if (team == null) {
        throw new EntityNotFoundException(Team.class, update.teamId());
      }
      newHosts.put(update.teamId(), normalizeHost(update.host(), team));
    }

    Map<Long, DokkuTeamHost> hostsByTeamId = hostsByTeamId(courseId);
    for (Map.Entry<Long, String> entry : newHosts.entrySet()) {
      Long teamId = entry.getKey();
      String host = entry.getValue();
      DokkuTeamHost existing = hostsByTeamId.get(teamId);
      if (host.isEmpty()) {
        if (existing != null) {
          dokkuTeamHostRepository.delete(existing);
          hostsByTeamId.remove(teamId);
        }
      } else if (existing != null) {
        existing.setHost(host);
        dokkuTeamHostRepository.save(existing);
      } else {
        DokkuTeamHost created =
            DokkuTeamHost.builder().team(teamsById.get(teamId)).host(host).build();
        dokkuTeamHostRepository.save(created);
        hostsByTeamId.put(teamId, created);
      }
    }
    return rows(teams, hostsByTeamId);
  }

  private void ensureCourseExists(Long courseId) {
    courseRepository
        .findById(courseId)
        .orElseThrow(() -> new EntityNotFoundException(Course.class, courseId));
  }

  /** The teams of a course, sorted by name. */
  private List<Team> teamsOf(Long courseId) {
    List<Team> teams = new ArrayList<>();
    teamRepository.findByCourseIdOrderByNameAsc(courseId).forEach(teams::add);
    return teams;
  }

  /** The dokku hosts of the teams of a course, keyed by team id. */
  private Map<Long, DokkuTeamHost> hostsByTeamId(Long courseId) {
    Map<Long, DokkuTeamHost> hosts = new HashMap<>();
    for (DokkuTeamHost host : dokkuTeamHostRepository.findByTeamCourseId(courseId)) {
      hosts.put(host.getTeam().getId(), host);
    }
    return hosts;
  }

  private static List<TeamHostRow> rows(List<Team> teams, Map<Long, DokkuTeamHost> hostsByTeamId) {
    List<TeamHostRow> rows = new ArrayList<>();
    for (Team team : teams) {
      DokkuTeamHost host = hostsByTeamId.get(team.getId());
      rows.add(new TeamHostRow(team.getId(), team.getName(), host == null ? "" : host.getHost()));
    }
    return rows;
  }

  /**
   * Strips a dokku host and checks that it is a host name. Null and blank both mean "no dokku host"
   * and give the empty string.
   */
  private static String normalizeHost(String host, Team team) {
    String normalized = host == null ? "" : host.strip();
    if (normalized.isEmpty()) {
      return "";
    }
    if (normalized.length() > MAX_HOST_LENGTH || !HOST_PATTERN.matcher(normalized).matches()) {
      throw new IllegalArgumentException(
          "Dokku host \"%s\" for team %s is not a valid host name"
              .formatted(normalized, team.getName()));
    }
    return normalized;
  }
}

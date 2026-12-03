package edu.ucsb.cs156.frontiers.controllers;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.opencsv.CSVReader;
import com.opencsv.exceptions.CsvException;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.CourseStaff;
import edu.ucsb.cs156.frontiers.entities.RosterStudent;
import edu.ucsb.cs156.frontiers.entities.Team;
import edu.ucsb.cs156.frontiers.entities.TeamMember;
import edu.ucsb.cs156.frontiers.entities.TeamProject;
import edu.ucsb.cs156.frontiers.errors.EntityNotFoundException;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.repositories.RosterStudentRepository;
import edu.ucsb.cs156.frontiers.repositories.TeamProjectRepository;
import edu.ucsb.cs156.frontiers.repositories.TeamRepository;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService.TeamRepoCheck;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService.CiStatus;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService.MemberStats;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService.RepoRequest;
import edu.ucsb.cs156.frontiers.services.TeamProjectStatsService.RepoStats;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.security.NoSuchAlgorithmException;
import java.security.spec.InvalidKeySpecException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

/**
 * Create, list, delete, CSV upload and CSV download for {@link TeamProject}: the repositories that
 * the teams of a course work on. A repository can only be made a project of a team if it exists in
 * the course's GitHub organization and the team has write permission, or higher, on it; GitHub is
 * asked each time.
 *
 * <p>All of this is for the course staff, except {@code GET /student}, with which a student sees
 * the projects of their own teams, and {@code GET /student/dashboard}, with which a student sees
 * the statistics of one of their own teams' projects. {@code GET /dashboard} adds statistics from
 * GitHub to each project, for the Team Project Dashboard.
 */
@Tag(name = "Team Projects")
@RequestMapping("/api/teamprojects")
@RestController
public class TeamProjectsController extends ApiController {

  /** The header line of the CSV file, for both upload and download. */
  public static final String CSV_HEADERS = "team,repo";

  /**
   * A GitHub repository name: 1 to 100 letters, digits, hyphens, underscores and periods. GitHub
   * also refuses the names {@code .} and {@code ..}.
   */
  static final Pattern REPO_NAME_PATTERN = Pattern.compile("^[A-Za-z0-9._-]{1,100}$");

  /** What a valid repository name looks like, for error messages. */
  static final String REPO_NAME_RULES =
      "use at most 100 letters, digits, hyphens, underscores and periods";

  /** A UTF-8 byte order mark, which Excel writes at the start of the CSV files it saves. */
  private static final String BYTE_ORDER_MARK = "﻿";

  @Autowired private TeamProjectRepository teamProjectRepository;

  @Autowired private TeamRepository teamRepository;

  @Autowired private CourseRepository courseRepository;

  @Autowired private RosterStudentRepository rosterStudentRepository;

  @Autowired private TeamProjectGithubService teamProjectGithubService;

  @Autowired private TeamProjectStatsService teamProjectStatsService;

  /**
   * One row of the table of team projects.
   *
   * @param id the id of the team project
   * @param teamId the id of the team
   * @param teamName the name of the team
   * @param repoName the name of the repository
   * @param repoUrl the address of the repository on GitHub
   */
  public record TeamProjectRow(
      Long id, Long teamId, String teamName, String repoName, String repoUrl) {
    /**
     * Converts a team project to a row.
     *
     * @param project the team project
     * @param course the course of the project's team
     * @return the row for it
     */
    public static TeamProjectRow from(TeamProject project, Course course) {
      return new TeamProjectRow(
          project.getId(),
          project.getTeam().getId(),
          project.getTeam().getName(),
          project.getRepoName(),
          TeamProjectsController.repoUrl(course, project.getRepoName()));
    }
  }

  /**
   * One of the current user's teams, with its projects.
   *
   * @param teamId the id of the team
   * @param teamName the name of the team
   * @param projects the projects of the team, sorted by repository name
   */
  public record StudentTeamProjects(Long teamId, String teamName, List<TeamProjectRow> projects) {}

  /**
   * One member of a team, on a row of the Team Project Dashboard: who they are, and their own
   * statistics in the row's repository.
   *
   * @param githubLogin their GitHub login, or null if they have not linked a GitHub account
   * @param firstName their given name
   * @param lastName their family name
   * @param currentUser whether they are the current user: their email on the roster, or on the
   *     course staff for a staff team, is the current user's
   * @param openPullRequests the number of open pull requests that they opened; null if it is not
   *     known, because they have no GitHub login or GitHub did not give the repository
   * @param mergedPullRequests the number of merged pull requests that they opened; null if not
   *     known
   * @param codeReviews the number of code reviews that they wrote; null if not known
   * @param points the sum of the points labels of the merged pull requests that they opened; null
   *     if not known
   */
  public record MemberRow(
      String githubLogin,
      String firstName,
      String lastName,
      boolean currentUser,
      Integer openPullRequests,
      Integer mergedPullRequests,
      Integer codeReviews,
      Integer points) {
    /**
     * A member, without statistics.
     *
     * @param githubLogin their GitHub login, or null
     * @param firstName their given name
     * @param lastName their family name
     * @param currentUser whether they are the current user
     * @return the member row
     */
    public static MemberRow of(
        String githubLogin, String firstName, String lastName, boolean currentUser) {
      return new MemberRow(githubLogin, firstName, lastName, currentUser, null, null, null, null);
    }

    /**
     * This member, with their statistics in a repository, if it has them.
     *
     * @param stats the statistics of the repository
     * @return the member row with their statistics, or this one if there are none
     */
    public MemberRow withStats(RepoStats stats) {
      MemberStats memberStats = githubLogin == null ? null : stats.memberStats().get(githubLogin);
      if (memberStats == null) {
        return this;
      }
      return new MemberRow(
          githubLogin,
          firstName,
          lastName,
          currentUser,
          memberStats.openPullRequests(),
          memberStats.mergedPullRequests(),
          memberStats.codeReviews(),
          memberStats.points());
    }
  }

  /**
   * One row of the Team Project Dashboard: a team project, with statistics about its repository
   * from GitHub.
   *
   * @param id the id of the team project
   * @param teamId the id of the team
   * @param teamName the name of the team
   * @param repoName the name of the repository
   * @param repoUrl the address of the repository on GitHub
   * @param ciStatus the CI status of the default branch; null if there was an error
   * @param openPullRequests the number of open pull requests
   * @param mergedPullRequests the number of merged pull requests
   * @param teamCodeReviews the number of code reviews by members of the team
   * @param points the sum of the points labels of the merged pull requests
   * @param error why there are no statistics, or null if there are
   * @param members the members of the team, sorted by name, each with their own statistics
   */
  public record DashboardRow(
      Long id,
      Long teamId,
      String teamName,
      String repoName,
      String repoUrl,
      CiStatus ciStatus,
      int openPullRequests,
      int mergedPullRequests,
      int teamCodeReviews,
      int points,
      String error,
      List<MemberRow> members) {
    /**
     * Puts a team project's row, the statistics of its repository and its team's members together.
     *
     * @param row the row of the team project
     * @param stats the statistics of its repository
     * @param members the members of its team, without statistics
     * @return the dashboard row
     */
    public static DashboardRow from(TeamProjectRow row, RepoStats stats, List<MemberRow> members) {
      return new DashboardRow(
          row.id(),
          row.teamId(),
          row.teamName(),
          row.repoName(),
          row.repoUrl(),
          stats.ciStatus(),
          stats.openPullRequests(),
          stats.mergedPullRequests(),
          stats.teamCodeReviews(),
          stats.points(),
          stats.error(),
          members.stream().map(member -> member.withStats(stats)).toList());
    }
  }

  /**
   * Whether a repository can be made a project of a team.
   *
   * @param ok true if it can: it exists and the team has write permission, or higher, on it
   * @param repoName the name of the repository, as spelled on GitHub if it was found there
   * @param message what GitHub said, in words, for showing to the user
   */
  public record CheckResult(boolean ok, String repoName, String message) {}

  /**
   * What a CSV upload did.
   *
   * @param created the number of rows that created a new team project
   * @param unchanged the number of rows that named a team project that already existed
   * @param rejected one message per row that could not be used, each starting with its row number
   */
  public record UploadResult(int created, int unchanged, List<String> rejected) {}

  /**
   * Lists the projects of every team of a course.
   *
   * @param courseId the id of the course
   * @return the projects, sorted by team name and then by repository name
   */
  @Operation(summary = "List the team projects of a course, sorted by team then repository")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @GetMapping("")
  public List<TeamProjectRow> getTeamProjects(
      @Parameter(name = "courseId") @RequestParam Long courseId) {
    Course course = ensureCourseExists(courseId);
    return rows(course);
  }

  /**
   * Lists the current user's own teams in a course, each with its projects. The user is found on
   * the course's roster by email, as {@code CourseSecurity.hasCourseMemberPermissions} does; a user
   * who is not on the roster, such as a member of the course staff, has no teams here.
   *
   * @param courseId the id of the course
   * @return the user's teams, sorted by name, each with its projects sorted by repository name
   */
  @Operation(
      summary = "List the current user's teams in a course, each with its team projects",
      description =
          "For a student on the course's roster: their own teams, sorted by name, each with its"
              + " projects. Anyone else who may see the course gets an empty list.")
  @PreAuthorize("@CourseSecurity.hasCourseMemberPermissions(#root, #courseId)")
  @GetMapping("/student")
  public List<StudentTeamProjects> getStudentTeamProjects(
      @Parameter(name = "courseId") @RequestParam Long courseId) {
    Course course = ensureCourseExists(courseId);
    return currentUsersTeams(courseId).stream()
        .sorted(Comparator.comparing(Team::getName, String.CASE_INSENSITIVE_ORDER))
        .map(
            team ->
                new StudentTeamProjects(
                    team.getId(),
                    team.getName(),
                    teamProjectRepository.findByTeamIdOrderByRepoNameAsc(team.getId()).stream()
                        .map(project -> TeamProjectRow.from(project, course))
                        .toList()))
        .toList();
  }

  /**
   * The Team Project Dashboard: every team project of a course, with statistics about its
   * repository from GitHub, for the whole team and for each member; the current user, if they are a
   * member, is marked. GitHub is asked each time; with no team projects, it is not asked.
   *
   * @param courseId the id of the course
   * @return one row per team project, sorted by team name and then by repository name
   * @throws JsonProcessingException if the GitHub app's token cannot be made
   * @throws NoSuchAlgorithmException if the GitHub app's key cannot be used
   * @throws InvalidKeySpecException if the GitHub app's key cannot be used
   */
  @Operation(
      summary = "The team projects of a course, with statistics from GitHub",
      description =
          "For each team project: the CI status of the repository's default branch, its numbers of"
              + " open and merged pull requests, the number of code reviews by members of the team,"
              + " and the sum of the points labels (color #FBCA04, named with a whole number) of"
              + " its merged pull requests; and the team's members, each with the same numbers for"
              + " the pull requests they opened and the reviews they wrote. A repository that"
              + " GitHub does not give has an error instead.")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @GetMapping("/dashboard")
  public List<DashboardRow> getDashboard(@Parameter(name = "courseId") @RequestParam Long courseId)
      throws JsonProcessingException, NoSuchAlgorithmException, InvalidKeySpecException {
    Course course = ensureCourseExists(courseId);
    return dashboardRows(
        course, teamProjectRepository.findByTeamCourseIdOrderByTeamNameAscRepoNameAsc(courseId));
  }

  /**
   * The statistics of the projects of one of the current user's own teams in a course, as on the
   * Team Project Dashboard. The user is found on the course's roster by email, as {@code
   * CourseSecurity.hasCourseMemberPermissions} does; a team the user is not on is treated as not
   * found, and GitHub is not asked about it.
   *
   * @param courseId the id of the course
   * @param teamId the id of one of the current user's teams in the course
   * @return one row per project of the team, sorted by repository name
   * @throws JsonProcessingException if the GitHub app's token cannot be made
   * @throws NoSuchAlgorithmException if the GitHub app's key cannot be used
   * @throws InvalidKeySpecException if the GitHub app's key cannot be used
   */
  @Operation(
      summary = "The projects of one of the current user's teams, with statistics from GitHub",
      description =
          "The same statistics as the Team Project Dashboard, for the projects of one team that the"
              + " current user is on. A team the user is not on is a 404.")
  @PreAuthorize("@CourseSecurity.hasCourseMemberPermissions(#root, #courseId)")
  @GetMapping("/student/dashboard")
  public List<DashboardRow> getStudentTeamDashboard(
      @Parameter(name = "courseId") @RequestParam Long courseId,
      @Parameter(name = "teamId") @RequestParam Long teamId)
      throws JsonProcessingException, NoSuchAlgorithmException, InvalidKeySpecException {
    Course course = ensureCourseExists(courseId);
    Team team =
        currentUsersTeams(courseId).stream()
            .filter(candidate -> candidate.getId().equals(teamId))
            .findFirst()
            .orElseThrow(() -> new EntityNotFoundException(Team.class, teamId));
    return dashboardRows(
        course, teamProjectRepository.findByTeamIdOrderByRepoNameAsc(team.getId()));
  }

  /**
   * Asks GitHub whether a repository can be made a project of a team, without creating anything.
   *
   * @param courseId the id of the course
   * @param teamId the id of the team, which must be a team of the course
   * @param repoName the name of the repository
   * @return whether it can, and why not if it cannot
   * @throws JsonProcessingException if GitHub's answer cannot be read
   * @throws NoSuchAlgorithmException if the GitHub app's key cannot be used
   * @throws InvalidKeySpecException if the GitHub app's key cannot be used
   */
  @Operation(
      summary = "Check that a repository exists and that a team has write access to it",
      description =
          "Asks GitHub whether the repository exists in the course's organization and whether the"
              + " team has write, maintain or admin permission on it. Nothing is created.")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @GetMapping("/check")
  public CheckResult checkTeamProject(
      @Parameter(name = "courseId") @RequestParam Long courseId,
      @Parameter(name = "teamId") @RequestParam Long teamId,
      @Parameter(name = "repoName") @RequestParam String repoName)
      throws JsonProcessingException, NoSuchAlgorithmException, InvalidKeySpecException {
    Course course = ensureCourseExists(courseId);
    Team team = findTeamInCourse(courseId, teamId);
    return check(course, team, normalizeRepoName(repoName));
  }

  /**
   * Makes a repository a project of a team, after checking with GitHub that the repository exists
   * and that the team has write permission, or higher, on it.
   *
   * @param courseId the id of the course
   * @param teamId the id of the team, which must be a team of the course
   * @param repoName the name of the repository, which must not already be a project of the team
   * @return the created team project
   * @throws JsonProcessingException if GitHub's answer cannot be read
   * @throws NoSuchAlgorithmException if the GitHub app's key cannot be used
   * @throws InvalidKeySpecException if the GitHub app's key cannot be used
   */
  @Operation(
      summary = "Create a team project",
      description =
          "The repository must exist in the course's organization, and the team must have write,"
              + " maintain or admin permission on it. A repository that is already a project of"
              + " the team is a 409.")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @PostMapping("")
  public TeamProjectRow postTeamProject(
      @Parameter(name = "courseId") @RequestParam Long courseId,
      @Parameter(name = "teamId") @RequestParam Long teamId,
      @Parameter(name = "repoName") @RequestParam String repoName)
      throws JsonProcessingException, NoSuchAlgorithmException, InvalidKeySpecException {
    Course course = ensureCourseExists(courseId);
    Team team = findTeamInCourse(courseId, teamId);
    String normalizedRepoName = normalizeRepoName(repoName);

    if (isDuplicate(team, normalizedRepoName)) {
      throw duplicate(team, normalizedRepoName);
    }
    CheckResult checkResult = check(course, team, normalizedRepoName);
    if (!checkResult.ok()) {
      throw new IllegalArgumentException(checkResult.message());
    }

    // Stored as GitHub spells it; repository names are not case sensitive
    TeamProject project = TeamProject.builder().team(team).repoName(checkResult.repoName()).build();
    return TeamProjectRow.from(teamProjectRepository.save(project), course);
  }

  /**
   * Deletes a team project. The repository on GitHub is not changed.
   *
   * @param courseId the id of the course
   * @param id the id of the team project to delete
   * @return a message saying that the team project was deleted
   */
  @Operation(summary = "Delete a team project (the repository on GitHub is not changed)")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @DeleteMapping("")
  public Object deleteTeamProject(
      @Parameter(name = "courseId") @RequestParam Long courseId,
      @Parameter(name = "id") @RequestParam Long id) {
    ensureCourseExists(courseId);
    TeamProject existing = findTeamProjectInCourse(courseId, id);
    teamProjectRepository.delete(existing);
    return genericMessage("Team project with id %d deleted".formatted(id));
  }

  /**
   * Uploads team projects from a CSV file with the header {@code team,repo}. Each row makes the
   * repository a project of the team, after the same checks with GitHub as creating one. Projects
   * that are not in the file are left as they are. A row that cannot be used is reported and
   * skipped; it does not stop the rest of the file from being used.
   *
   * @param courseId the id of the course
   * @param file the CSV file
   * @return how many rows created or matched a project, and a message for each rejected row
   * @throws IOException if the file cannot be read
   * @throws CsvException if the file is not valid CSV
   * @throws NoSuchAlgorithmException if the GitHub app's key cannot be used
   * @throws InvalidKeySpecException if the GitHub app's key cannot be used
   */
  @Operation(
      summary = "Upload team projects; CSV in format team,repo",
      description =
          "Each row makes the repository a project of the team; projects not in the file are"
              + " unchanged. Rows that name a team that is not in the course, a repository that"
              + " does not exist, or a repository the team cannot write to, are reported as"
              + " rejected.")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @PostMapping(
      value = "/upload/csv",
      consumes = {"multipart/form-data"})
  public UploadResult uploadCsv(
      @Parameter(name = "courseId") @RequestParam Long courseId,
      @Parameter(name = "file") @RequestParam("file") MultipartFile file)
      throws IOException, CsvException, NoSuchAlgorithmException, InvalidKeySpecException {
    Course course = ensureCourseExists(courseId);

    int created = 0;
    int unchanged = 0;
    List<String> rejected = new ArrayList<>();

    try (InputStream inputStream = new BufferedInputStream(file.getInputStream());
        InputStreamReader reader = new InputStreamReader(inputStream, StandardCharsets.UTF_8);
        CSVReader csvReader = new CSVReader(reader)) {

      String[] headers = csvReader.readNext();
      if (headers == null) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CSV file is empty");
      }
      headers[0] = withoutByteOrderMark(headers[0]);
      if (!headersMatch(headers)) {
        throw new ResponseStatusException(
            HttpStatus.BAD_REQUEST,
            "CSV headers do not match expected format. Expected: %s".formatted(CSV_HEADERS));
      }

      // The header is row 1 of the spreadsheet, so the first row of data is row 2.
      int rowNumber = 1;
      String[] row;
      while ((row = csvReader.readNext()) != null) {
        rowNumber++;
        if (Arrays.stream(row).allMatch(String::isBlank)) {
          continue;
        }
        if (row.length < 2) {
          rejected.add(
              "Row %d: expected 2 columns (%s) but found %d"
                  .formatted(rowNumber, CSV_HEADERS, row.length));
          continue;
        }
        String teamName = row[0].strip();
        String repoName = row[1].strip();

        Optional<Team> team = teamRepository.findByCourseIdAndName(courseId, teamName);
        if (team.isEmpty()) {
          rejected.add("Row %d: team %s not found".formatted(rowNumber, teamName));
          continue;
        }
        if (!isValidRepoName(repoName)) {
          rejected.add(
              "Row %d: repository name \"%s\" is not valid".formatted(rowNumber, repoName));
          continue;
        }
        if (isDuplicate(team.get(), repoName)) {
          unchanged++;
          continue;
        }
        CheckResult checkResult = check(course, team.get(), repoName);
        if (!checkResult.ok()) {
          rejected.add("Row %d: %s".formatted(rowNumber, checkResult.message()));
          continue;
        }
        teamProjectRepository.save(
            TeamProject.builder().team(team.get()).repoName(checkResult.repoName()).build());
        created++;
      }
    }

    return new UploadResult(created, unchanged, rejected);
  }

  /**
   * Downloads the projects of every team of a course as a CSV file with the header {@code
   * team,repo}, in the format that the CSV upload accepts.
   *
   * @param courseId the id of the course
   * @return the CSV file
   */
  @Operation(
      summary = "Download the team projects of a course as a CSV file",
      description =
          "Returns a CSV file with the header team,repo and one line per team project, sorted by"
              + " team then repository. The file can be uploaded again with the CSV upload"
              + " endpoint.",
      responses = {
        @ApiResponse(
            responseCode = "200",
            description = "CSV file",
            content =
                @Content(
                    mediaType = "text/csv",
                    schema = @Schema(type = "string", format = "binary"))),
        @ApiResponse(responseCode = "404", description = "Course not found"),
        @ApiResponse(responseCode = "500", description = "Internal Server Error")
      })
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @GetMapping(value = "/csv", produces = "text/csv")
  public ResponseEntity<StreamingResponseBody> downloadCsv(
      @Parameter(name = "courseId", description = "course id", example = "1") @RequestParam
          Long courseId) {
    Course course = ensureCourseExists(courseId);
    // Loaded here, rather than while streaming, so that it happens on the request's own thread
    List<TeamProjectRow> rows = rows(course);

    StreamingResponseBody stream =
        (outputStream) -> {
          try (Writer writer = new OutputStreamWriter(outputStream, StandardCharsets.UTF_8);
              CSVPrinter csvPrinter = new CSVPrinter(writer, CSVFormat.DEFAULT)) {
            csvPrinter.printRecord((Object[]) CSV_HEADERS.split(","));
            for (TeamProjectRow row : rows) {
              csvPrinter.printRecord(row.teamName(), row.repoName());
            }
          }
        };

    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
        .header(
            HttpHeaders.CONTENT_DISPOSITION,
            String.format("attachment;filename=%s_team_projects.csv", course.getCourseName()))
        .header(HttpHeaders.CONTENT_TYPE, "text/csv; charset=UTF-8")
        .header(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, HttpHeaders.CONTENT_DISPOSITION)
        .body(stream);
  }

  /**
   * The address of a repository of the course's organization on GitHub.
   *
   * @param course the course
   * @param repoName the name of the repository
   * @return the address, e.g. {@code https://github.com/ucsb-cs156-s26/proj-courses-s26-01}
   */
  static String repoUrl(Course course, String repoName) {
    return "https://github.com/%s/%s".formatted(course.getOrgName(), repoName);
  }

  /**
   * Asks GitHub whether a repository can be a project of a team, and says so in words.
   *
   * @param course the course
   * @param team the team, which must be a team of the course
   * @param repoName the name of the repository, already checked to be a valid name
   * @return whether it can, and a message saying why or why not
   */
  CheckResult check(Course course, Team team, String repoName)
      throws JsonProcessingException, NoSuchAlgorithmException, InvalidKeySpecException {
    String fullName = "%s/%s".formatted(course.getOrgName(), repoName);
    if (team.getGithubTeamSlug() == null) {
      return new CheckResult(
          false,
          repoName,
          "Team %s is not on GitHub yet; push the teams to GitHub, then try again."
              .formatted(team.getName()));
    }
    TeamRepoCheck repoCheck =
        teamProjectGithubService.checkTeamRepoAccess(course, team.getGithubTeamSlug(), repoName);
    String actualFullName = "%s/%s".formatted(course.getOrgName(), repoCheck.repoName());
    return switch (repoCheck.access()) {
      case REPO_NOT_FOUND ->
          new CheckResult(
              false, repoName, "Repository %s was not found on GitHub.".formatted(fullName));
      case TEAM_NOT_FOUND ->
          new CheckResult(
              false,
              repoCheck.repoName(),
              "Team %s was not found on GitHub; push the teams to GitHub, then try again."
                  .formatted(team.getName()));
      case NO_ACCESS ->
          new CheckResult(
              false,
              repoCheck.repoName(),
              "Team %s has no access to %s; it needs write permission or higher."
                  .formatted(team.getName(), actualFullName));
      case READ_ONLY ->
          new CheckResult(
              false,
              repoCheck.repoName(),
              "Team %s can only read %s; it needs write permission or higher."
                  .formatted(team.getName(), actualFullName));
      case WRITE ->
          new CheckResult(
              true,
              repoCheck.repoName(),
              "Team %s has write permission or higher on %s."
                  .formatted(team.getName(), actualFullName));
    };
  }

  /** Members by given name, then by family name, ignoring case; a missing name sorts last. */
  private static final Comparator<MemberRow> BY_NAME =
      Comparator.comparing(
              MemberRow::firstName, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER))
          .thenComparing(MemberRow::lastName, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER));

  /**
   * The members of a team, as the dashboard lists them, without statistics. The members of a staff
   * team are the course staff.
   *
   * @param course the course of the team
   * @param team the team
   * @param currentUserEmail the email of the current user; the member with that email, whatever its
   *     case, is marked as the current user
   * @return its members, sorted by name
   */
  static List<MemberRow> members(Course course, Team team, String currentUserEmail) {
    Stream<MemberRow> members =
        Boolean.TRUE.equals(team.getIsStaffTeam())
            ? Objects.requireNonNullElse(course.getCourseStaff(), List.<CourseStaff>of()).stream()
                .map(
                    staff ->
                        MemberRow.of(
                            staff.getGithubLogin(),
                            staff.getFirstName(),
                            staff.getLastName(),
                            currentUserEmail.equalsIgnoreCase(staff.getEmail())))
            : Objects.requireNonNullElse(team.getTeamMembers(), List.<TeamMember>of()).stream()
                .map(TeamMember::getRosterStudent)
                .map(
                    student ->
                        MemberRow.of(
                            student.getGithubLogin(),
                            student.getFirstName(),
                            student.getLastName(),
                            currentUserEmail.equalsIgnoreCase(student.getEmail())));
    return members.sorted(BY_NAME).toList();
  }

  /**
   * The GitHub logins of members of a team, whose code reviews count on the dashboard. Members who
   * have not linked a GitHub account are left out.
   *
   * @param members the members of the team
   * @return their GitHub logins
   */
  static Set<String> githubLogins(List<MemberRow> members) {
    return members.stream()
        .map(MemberRow::githubLogin)
        .filter(Objects::nonNull)
        .collect(Collectors.toSet());
  }

  /**
   * Puts team projects and the statistics of their repositories together, asking GitHub about all
   * of them at once.
   */
  private List<DashboardRow> dashboardRows(Course course, List<TeamProject> projects)
      throws JsonProcessingException, NoSuchAlgorithmException, InvalidKeySpecException {
    String currentUserEmail = getCurrentUser().getUser().getEmail();
    List<List<MemberRow>> members =
        projects.stream()
            .map(project -> members(course, project.getTeam(), currentUserEmail))
            .toList();
    List<RepoRequest> requests = new ArrayList<>();
    for (int i = 0; i < projects.size(); i++) {
      requests.add(new RepoRequest(projects.get(i).getRepoName(), githubLogins(members.get(i))));
    }
    List<RepoStats> stats = teamProjectStatsService.statsFor(course, requests);
    List<DashboardRow> rows = new ArrayList<>();
    for (int i = 0; i < projects.size(); i++) {
      rows.add(
          DashboardRow.from(
              TeamProjectRow.from(projects.get(i), course), stats.get(i), members.get(i)));
    }
    return rows;
  }

  /**
   * The current user's teams in a course. The user is found on the course's roster by email; a user
   * who is not on the roster has no teams.
   */
  private List<Team> currentUsersTeams(Long courseId) {
    String email = getCurrentUser().getUser().getEmail();
    Optional<RosterStudent> rosterStudent =
        rosterStudentRepository.findByCourseIdAndEmail(courseId, email);
    if (rosterStudent.isEmpty()) {
      return List.of();
    }
    return rosterStudent.get().getTeamMembers().stream().map(TeamMember::getTeam).toList();
  }

  private Course ensureCourseExists(Long courseId) {
    return courseRepository
        .findById(courseId)
        .orElseThrow(() -> new EntityNotFoundException(Course.class, courseId));
  }

  private List<TeamProjectRow> rows(Course course) {
    return teamProjectRepository
        .findByTeamCourseIdOrderByTeamNameAscRepoNameAsc(course.getId())
        .stream()
        .map(project -> TeamProjectRow.from(project, course))
        .toList();
  }

  private boolean isDuplicate(Team team, String repoName) {
    return teamProjectRepository
        .findByTeamIdAndRepoNameIgnoreCase(team.getId(), repoName)
        .isPresent();
  }

  /**
   * Looks up a team by id and checks that it belongs to the given course. A team of another course
   * is treated as not found, so that callers cannot attach projects to teams of courses they do not
   * manage.
   */
  private Team findTeamInCourse(Long courseId, Long teamId) {
    return teamRepository
        .findById(teamId)
        .filter(team -> team.getCourse().getId().equals(courseId))
        .orElseThrow(() -> new EntityNotFoundException(Team.class, teamId));
  }

  /**
   * Looks up a team project by id and checks that its team belongs to the given course. A project
   * of another course is treated as not found.
   */
  private TeamProject findTeamProjectInCourse(Long courseId, Long id) {
    return teamProjectRepository
        .findById(id)
        .filter(project -> project.getTeam().getCourse().getId().equals(courseId))
        .orElseThrow(() -> new EntityNotFoundException(TeamProject.class, id));
  }

  /**
   * Whether a name is a valid GitHub repository name.
   *
   * @param repoName the name
   * @return true if GitHub would accept it as the name of a repository
   */
  static boolean isValidRepoName(String repoName) {
    return REPO_NAME_PATTERN.matcher(repoName).matches()
        && !repoName.equals(".")
        && !repoName.equals("..");
  }

  /** Strips a repository name; a name that is not a valid repository name is a 400. */
  private static String normalizeRepoName(String repoName) {
    String normalized = repoName.strip();
    if (!isValidRepoName(normalized)) {
      throw new IllegalArgumentException(
          "Repository name \"%s\" is not valid: %s".formatted(normalized, REPO_NAME_RULES));
    }
    return normalized;
  }

  private static ResponseStatusException duplicate(Team team, String repoName) {
    return new ResponseStatusException(
        HttpStatus.CONFLICT,
        "Repository %s is already a project of team %s".formatted(repoName, team.getName()));
  }

  /**
   * Removes a byte order mark from the start of a cell, if it has one. Only the first cell of a
   * file can have one.
   */
  private static String withoutByteOrderMark(String cell) {
    return cell.startsWith(BYTE_ORDER_MARK) ? cell.substring(BYTE_ORDER_MARK.length()) : cell;
  }

  /**
   * Checks that the first two cells of the header line are team and repo, ignoring case and
   * surrounding whitespace; further columns are allowed and ignored.
   */
  private static boolean headersMatch(String[] headers) {
    String[] expectedHeaders = CSV_HEADERS.split(",");
    if (headers.length < expectedHeaders.length) {
      return false;
    }
    for (int i = 0; i < expectedHeaders.length; i++) {
      if (!expectedHeaders[i].equalsIgnoreCase(headers[i].strip())) {
        return false;
      }
    }
    return true;
  }
}

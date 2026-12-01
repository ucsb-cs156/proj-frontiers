package edu.ucsb.cs156.frontiers.controllers;

import com.opencsv.CSVReader;
import com.opencsv.exceptions.CsvException;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.DokkuTeamApp;
import edu.ucsb.cs156.frontiers.entities.Team;
import edu.ucsb.cs156.frontiers.enums.DokkuAdminEmails;
import edu.ucsb.cs156.frontiers.errors.EntityNotFoundException;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.repositories.DokkuTeamAppRepository;
import edu.ucsb.cs156.frontiers.repositories.TeamRepository;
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
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

/**
 * CRUD, CSV upload and CSV download for {@link DokkuTeamApp}: the dokku apps that belong to each
 * team of a course, and who is in the {@code ADMIN_EMAILS} of each.
 */
@Tag(name = "Dokku")
@RequestMapping("/api/dokku/teamapps")
@RestController
public class DokkuTeamAppsController extends ApiController {

  /** The longest dokku app name that can be stored. */
  public static final int MAX_APP_NAME_LENGTH = 255;

  /** The header line of the CSV file, for both upload and download. */
  public static final String CSV_HEADERS = "team,app,admin_emails";

  /**
   * A dokku app name: lowercase letters, digits, hyphens and periods, starting with a letter or
   * digit, e.g. {@code proj-courses-qa}.
   */
  static final Pattern APP_NAME_PATTERN = Pattern.compile("^[a-z0-9][a-z0-9.-]*$");

  /** What a valid dokku app name looks like, for error messages. */
  private static final String APP_NAME_RULES =
      "use lowercase letters, digits, hyphens and periods, starting with a letter or digit";

  /** A UTF-8 byte order mark, which Excel writes at the start of the CSV files it saves. */
  private static final String BYTE_ORDER_MARK = "\uFEFF";

  @Autowired private DokkuTeamAppRepository dokkuTeamAppRepository;

  @Autowired private TeamRepository teamRepository;

  @Autowired private CourseRepository courseRepository;

  /**
   * One row of the table of dokku apps.
   *
   * @param id the id of the dokku team app
   * @param teamId the id of the team that the app belongs to
   * @param teamName the name of that team
   * @param appName the name of the dokku app
   * @param adminEmails who is listed in the app's ADMIN_EMAILS
   */
  public record TeamAppRow(
      Long id, Long teamId, String teamName, String appName, DokkuAdminEmails adminEmails) {
    /**
     * Converts a dokku team app to a row.
     *
     * @param app the dokku team app
     * @return the row for it
     */
    public static TeamAppRow from(DokkuTeamApp app) {
      return new TeamAppRow(
          app.getId(),
          app.getTeam().getId(),
          app.getTeam().getName(),
          app.getAppName(),
          app.getAdminEmails());
    }
  }

  /**
   * What a CSV upload did.
   *
   * @param created the number of rows that created a new dokku team app
   * @param updated the number of rows that changed the ADMIN_EMAILS of an existing dokku team app
   * @param unchanged the number of rows that matched an existing dokku team app exactly
   * @param rejected one message per row that could not be used, each starting with its row number
   */
  public record UploadResult(int created, int updated, int unchanged, List<String> rejected) {}

  /**
   * Lists the dokku apps of every team of a course.
   *
   * @param courseId the id of the course
   * @return the apps, sorted by team name and then by app name
   */
  @Operation(summary = "List the dokku apps of the teams of a course, sorted by team then app")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @GetMapping("")
  public List<TeamAppRow> getTeamApps(@Parameter(name = "courseId") @RequestParam Long courseId) {
    ensureCourseExists(courseId);
    return rows(courseId);
  }

  /**
   * Creates a dokku app for a team.
   *
   * @param courseId the id of the course
   * @param teamId the id of the team, which must be a team of the course
   * @param appName the name of the dokku app, which must be new for this team
   * @param adminEmails who is listed in the app's ADMIN_EMAILS
   * @return the created app
   */
  @Operation(summary = "Create a dokku app for a team")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @PostMapping("")
  public TeamAppRow postTeamApp(
      @Parameter(name = "courseId") @RequestParam Long courseId,
      @Parameter(name = "teamId") @RequestParam Long teamId,
      @Parameter(name = "appName") @RequestParam String appName,
      @Parameter(name = "adminEmails") @RequestParam DokkuAdminEmails adminEmails) {
    ensureCourseExists(courseId);
    Team team = findTeamInCourse(courseId, teamId);
    String normalizedAppName = normalizeAppName(appName);

    if (dokkuTeamAppRepository.findByTeamIdAndAppName(teamId, normalizedAppName).isPresent()) {
      throw duplicate(normalizedAppName, team);
    }

    DokkuTeamApp app =
        DokkuTeamApp.builder()
            .team(team)
            .appName(normalizedAppName)
            .adminEmails(adminEmails)
            .build();
    return TeamAppRow.from(dokkuTeamAppRepository.save(app));
  }

  /**
   * Updates a dokku team app.
   *
   * @param courseId the id of the course
   * @param id the id of the dokku team app to update
   * @param teamId the id of the team, which must be a team of the course
   * @param appName the name of the dokku app, which must not be the name of another app of the team
   * @param adminEmails who is listed in the app's ADMIN_EMAILS
   * @return the updated app
   */
  @Operation(summary = "Update a dokku team app")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @PutMapping("")
  public TeamAppRow putTeamApp(
      @Parameter(name = "courseId") @RequestParam Long courseId,
      @Parameter(name = "id") @RequestParam Long id,
      @Parameter(name = "teamId") @RequestParam Long teamId,
      @Parameter(name = "appName") @RequestParam String appName,
      @Parameter(name = "adminEmails") @RequestParam DokkuAdminEmails adminEmails) {
    ensureCourseExists(courseId);
    DokkuTeamApp existing = findTeamAppInCourse(courseId, id);
    Team team = findTeamInCourse(courseId, teamId);
    String normalizedAppName = normalizeAppName(appName);

    Optional<DokkuTeamApp> sameName =
        dokkuTeamAppRepository.findByTeamIdAndAppName(teamId, normalizedAppName);
    if (sameName.isPresent() && !sameName.get().getId().equals(id)) {
      throw duplicate(normalizedAppName, team);
    }

    existing.setTeam(team);
    existing.setAppName(normalizedAppName);
    existing.setAdminEmails(adminEmails);
    return TeamAppRow.from(dokkuTeamAppRepository.save(existing));
  }

  /**
   * Deletes a dokku team app.
   *
   * @param courseId the id of the course
   * @param id the id of the dokku team app to delete
   * @return a message indicating the dokku team app was deleted
   */
  @Operation(summary = "Delete a dokku team app")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @DeleteMapping("")
  public Object deleteTeamApp(
      @Parameter(name = "courseId") @RequestParam Long courseId,
      @Parameter(name = "id") @RequestParam Long id) {
    ensureCourseExists(courseId);
    DokkuTeamApp existing = findTeamAppInCourse(courseId, id);
    dokkuTeamAppRepository.delete(existing);
    return genericMessage("Dokku team app with id %d deleted".formatted(id));
  }

  /**
   * Uploads dokku team apps from a CSV file with the header {@code team,app,admin_emails}. Each row
   * creates the app for that team, or sets the ADMIN_EMAILS of the app if the team already has it.
   * Apps that are not in the file are left as they are. A row that cannot be used is reported and
   * skipped; it does not stop the rest of the file from being used.
   *
   * @param courseId the id of the course
   * @param file the CSV file
   * @return how many rows created, updated or matched an app, and a message for each rejected row
   * @throws IOException if the file cannot be read
   * @throws CsvException if the file is not valid CSV
   */
  @Operation(
      summary = "Upload dokku team apps; CSV in format team,app,admin_emails",
      description =
          "Each row creates the app for that team, or updates its admin_emails if the team already"
              + " has an app with that name; apps not in the file are unchanged. admin_emails is"
              + " one of None, Staff, Team+Staff, All. Rows that name a team that is not in the"
              + " course, or have an invalid app name or admin_emails value, are reported as"
              + " rejected.")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @PostMapping(
      value = "/upload/csv",
      consumes = {"multipart/form-data"})
  public UploadResult uploadCsv(
      @Parameter(name = "courseId") @RequestParam Long courseId,
      @Parameter(name = "file") @RequestParam("file") MultipartFile file)
      throws IOException, CsvException {
    ensureCourseExists(courseId);

    int created = 0;
    int updated = 0;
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
        if (row.length < 3) {
          rejected.add(
              "Row %d: expected 3 columns (%s) but found %d"
                  .formatted(rowNumber, CSV_HEADERS, row.length));
          continue;
        }
        String teamName = row[0].strip();
        String appName = row[1].strip();
        String adminEmailsText = row[2].strip();

        Optional<Team> team = teamRepository.findByCourseIdAndName(courseId, teamName);
        if (team.isEmpty()) {
          rejected.add("Row %d: team %s not found".formatted(rowNumber, teamName));
          continue;
        }
        if (!isValidAppName(appName)) {
          rejected.add("Row %d: app name \"%s\" is not valid".formatted(rowNumber, appName));
          continue;
        }
        Optional<DokkuAdminEmails> adminEmails = DokkuAdminEmails.fromText(adminEmailsText);
        if (adminEmails.isEmpty()) {
          rejected.add(
              "Row %d: admin_emails \"%s\" is not one of None, Staff, Team+Staff, All"
                  .formatted(rowNumber, adminEmailsText));
          continue;
        }

        Optional<DokkuTeamApp> existing =
            dokkuTeamAppRepository.findByTeamIdAndAppName(team.get().getId(), appName);
        if (existing.isEmpty()) {
          dokkuTeamAppRepository.save(
              DokkuTeamApp.builder()
                  .team(team.get())
                  .appName(appName)
                  .adminEmails(adminEmails.get())
                  .build());
          created++;
        } else if (existing.get().getAdminEmails() != adminEmails.get()) {
          existing.get().setAdminEmails(adminEmails.get());
          dokkuTeamAppRepository.save(existing.get());
          updated++;
        } else {
          unchanged++;
        }
      }
    }

    return new UploadResult(created, updated, unchanged, rejected);
  }

  /**
   * Downloads the dokku apps of every team of a course as a CSV file with the header {@code
   * team,app,admin_emails}, in the format that the CSV upload accepts.
   *
   * @param courseId the id of the course
   * @return the CSV file
   */
  @Operation(
      summary = "Download the dokku team apps of a course as a CSV file",
      description =
          "Returns a CSV file with the header team,app,admin_emails and one line per dokku team"
              + " app, sorted by team then app. admin_emails is one of None, Staff, Team+Staff,"
              + " All. The file can be uploaded again with the CSV upload endpoint.",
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
    List<TeamAppRow> rows = rows(courseId);

    StreamingResponseBody stream =
        (outputStream) -> {
          try (Writer writer = new OutputStreamWriter(outputStream, StandardCharsets.UTF_8);
              CSVPrinter csvPrinter = new CSVPrinter(writer, CSVFormat.DEFAULT)) {
            csvPrinter.printRecord((Object[]) CSV_HEADERS.split(","));
            for (TeamAppRow row : rows) {
              csvPrinter.printRecord(row.teamName(), row.appName(), row.adminEmails().getLabel());
            }
          }
        };

    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
        .header(
            HttpHeaders.CONTENT_DISPOSITION,
            String.format("attachment;filename=%s_dokku_team_apps.csv", course.getCourseName()))
        .header(HttpHeaders.CONTENT_TYPE, "text/csv; charset=UTF-8")
        .header(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, HttpHeaders.CONTENT_DISPOSITION)
        .body(stream);
  }

  private Course ensureCourseExists(Long courseId) {
    return courseRepository
        .findById(courseId)
        .orElseThrow(() -> new EntityNotFoundException(Course.class, courseId));
  }

  private List<TeamAppRow> rows(Long courseId) {
    return dokkuTeamAppRepository.findByTeamCourseIdOrderByTeamNameAscAppNameAsc(courseId).stream()
        .map(TeamAppRow::from)
        .toList();
  }

  /**
   * Looks up a team by id and checks that it belongs to the given course. A team of another course
   * is treated as not found, so that callers cannot attach apps to teams of courses they do not
   * manage.
   */
  private Team findTeamInCourse(Long courseId, Long teamId) {
    return teamRepository
        .findById(teamId)
        .filter(team -> team.getCourse().getId().equals(courseId))
        .orElseThrow(() -> new EntityNotFoundException(Team.class, teamId));
  }

  /**
   * Looks up a dokku team app by id and checks that its team belongs to the given course. An app of
   * another course is treated as not found, so that callers cannot read or change the apps of
   * courses they do not manage.
   */
  private DokkuTeamApp findTeamAppInCourse(Long courseId, Long id) {
    return dokkuTeamAppRepository
        .findById(id)
        .filter(app -> app.getTeam().getCourse().getId().equals(courseId))
        .orElseThrow(() -> new EntityNotFoundException(DokkuTeamApp.class, id));
  }

  private static boolean isValidAppName(String appName) {
    return appName.length() <= MAX_APP_NAME_LENGTH && APP_NAME_PATTERN.matcher(appName).matches();
  }

  /** Strips an app name; a name that is not a valid dokku app name is a 400. */
  private static String normalizeAppName(String appName) {
    String normalized = appName.strip();
    if (!isValidAppName(normalized)) {
      throw new IllegalArgumentException(
          "Dokku app name \"%s\" is not valid: %s".formatted(normalized, APP_NAME_RULES));
    }
    return normalized;
  }

  private static ResponseStatusException duplicate(String appName, Team team) {
    return new ResponseStatusException(
        HttpStatus.CONFLICT,
        "Dokku app %s already exists for team %s".formatted(appName, team.getName()));
  }

  /**
   * Removes a byte order mark from the start of a cell, if it has one. Only the first cell of a
   * file can have one.
   */
  private static String withoutByteOrderMark(String cell) {
    return cell.startsWith(BYTE_ORDER_MARK) ? cell.substring(BYTE_ORDER_MARK.length()) : cell;
  }

  /**
   * Checks that the first three cells of the header line are team, app and admin_emails, ignoring
   * case and surrounding whitespace; further columns are allowed and ignored.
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

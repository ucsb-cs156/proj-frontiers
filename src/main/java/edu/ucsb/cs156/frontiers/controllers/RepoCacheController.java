package edu.ucsb.cs156.frontiers.controllers;

import edu.ucsb.cs156.frontiers.entities.CachedRepo;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.errors.EntityNotFoundException;
import edu.ucsb.cs156.frontiers.errors.NoLinkedOrganizationException;
import edu.ucsb.cs156.frontiers.jobs.RefreshRepoCacheJob;
import edu.ucsb.cs156.frontiers.repositories.CachedRepoRepository;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService;
import edu.ucsb.cs156.jobs.entities.Job;
import edu.ucsb.cs156.jobs.services.JobService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * The repo cache of a course: the repositories of its GitHub organization, kept in the database so
 * that they can be looked up by name quickly (see {@link CachedRepo}). The course staff can refresh
 * it, by launching {@link RefreshRepoCacheJob}, and search it.
 */
@Tag(name = "Repo Cache")
@RequestMapping("/api/repocache")
@RestController
public class RepoCacheController extends ApiController {

  /** The most repositories that a search gives. */
  public static final int MAX_RESULTS = 20;

  @Autowired private CourseRepository courseRepository;

  @Autowired private CachedRepoRepository cachedRepoRepository;

  @Autowired private TeamProjectGithubService teamProjectGithubService;

  @Autowired private JobService jobService;

  /**
   * A cached repository.
   *
   * @param githubRepoId the repository's id on GitHub
   * @param repoName the repository's name, without the organization
   */
  public record CachedRepoRow(Long githubRepoId, String repoName) {}

  /**
   * Launches a job that refreshes the repo cache of a course from GitHub.
   *
   * @param courseId the id of the course
   * @return the job
   */
  @Operation(
      summary = "Refresh the repo cache of a course",
      description =
          "Launches a job that lists the repositories of the course's GitHub organization and"
              + " updates the cache to match. A course with no linked organization is a 400.")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @PostMapping("/refresh")
  public Job refreshRepoCache(@Parameter(name = "courseId") @RequestParam Long courseId) {
    Course course = ensureCourseExists(courseId);
    if (course.getOrgName() == null || course.getInstallationId() == null) {
      throw new NoLinkedOrganizationException(course.getCourseName());
    }
    RefreshRepoCacheJob job =
        RefreshRepoCacheJob.builder()
            .courseId(courseId)
            .courseRepository(courseRepository)
            .cachedRepoRepository(cachedRepoRepository)
            .teamProjectGithubService(teamProjectGithubService)
            .build();
    return jobService.runAsJob(job);
  }

  /**
   * Searches the repo cache of a course by name, ignoring case.
   *
   * @param courseId the id of the course
   * @param query what to look for in the names; spaces around it are ignored
   * @return up to {@link #MAX_RESULTS} repositories: those whose names start with the query, sorted
   *     by name, then those whose names contain it elsewhere, sorted by name; none for a blank
   *     query
   */
  @Operation(
      summary = "Search the repo cache of a course by name",
      description =
          "Repositories whose names start with the query come first, then those whose names"
              + " contain it; at most 20, ignoring case.")
  @PreAuthorize("@CourseSecurity.hasManagePermissions(#root, #courseId)")
  @GetMapping("/search")
  public List<CachedRepoRow> searchRepoCache(
      @Parameter(name = "courseId") @RequestParam Long courseId,
      @Parameter(name = "query") @RequestParam String query) {
    ensureCourseExists(courseId);
    String text = query.strip();
    if (text.isEmpty()) {
      return List.of();
    }
    // by GitHub id, so that a repository found by both searches is listed once, where it starts
    Map<Long, CachedRepo> found = new LinkedHashMap<>();
    for (CachedRepo repo :
        cachedRepoRepository.findTop20ByCourseIdAndRepoNameStartingWithIgnoreCaseOrderByRepoNameAsc(
            courseId, text)) {
      found.put(repo.getGithubRepoId(), repo);
    }
    for (CachedRepo repo :
        cachedRepoRepository.findTop20ByCourseIdAndRepoNameContainingIgnoreCaseOrderByRepoNameAsc(
            courseId, text)) {
      found.putIfAbsent(repo.getGithubRepoId(), repo);
    }
    return found.values().stream()
        .limit(MAX_RESULTS)
        .map(repo -> new CachedRepoRow(repo.getGithubRepoId(), repo.getRepoName()))
        .toList();
  }

  private Course ensureCourseExists(Long courseId) {
    return courseRepository
        .findById(courseId)
        .orElseThrow(() -> new EntityNotFoundException(Course.class, courseId));
  }
}

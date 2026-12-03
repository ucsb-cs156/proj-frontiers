package edu.ucsb.cs156.frontiers.repositories;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import edu.ucsb.cs156.frontiers.entities.CachedRepo;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.jobs.entities.Job;
import java.util.List;
import java.util.Optional;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.ActiveProfiles;

/**
 * Runs the cached repo repository against a real (H2) database whose schema is built by the
 * Liquibase changelog, so that the derived queries, the migration's unique constraint and its ON
 * DELETE CASCADE foreign key are actually exercised; the controller and job tests mock the
 * repository.
 */
@DataJpaTest
@EntityScan(basePackageClasses = {Course.class, Job.class})
@ActiveProfiles("test")
public class CachedRepoRepositoryTests {

  @Autowired CourseRepository courseRepository;

  @Autowired CachedRepoRepository cachedRepoRepository;

  @Autowired TestEntityManager entityManager;

  private Course course;
  private Course otherCourse;

  @BeforeEach
  public void setUp() {
    course = courseRepository.save(Course.builder().courseName("CMPSC156").build());
    otherCourse = courseRepository.save(Course.builder().courseName("CMPSC148").build());
    // saved out of name order, so that the sorted queries have something to sort
    cachedRepoRepository.save(repo(course, 3L, "proj-organic-s26-01"));
    cachedRepoRepository.save(repo(course, 1L, "Proj-Courses-s26-01"));
    cachedRepoRepository.save(repo(course, 2L, "jpa00-alice"));
    cachedRepoRepository.save(repo(course, 4L, "my_proj"));
    cachedRepoRepository.save(repo(course, 5L, "myxproj"));
    cachedRepoRepository.save(repo(course, 6L, "100%-done"));
    cachedRepoRepository.save(repo(otherCourse, 1L, "proj-courses-s26-01"));
    flushAndClear();
  }

  private static CachedRepo repo(Course course, Long githubRepoId, String repoName) {
    return CachedRepo.builder()
        .course(course)
        .githubRepoId(githubRepoId)
        .repoName(repoName)
        .build();
  }

  /** Writes pending changes to the database and forgets every loaded entity. */
  private void flushAndClear() {
    entityManager.flush();
    entityManager.clear();
  }

  private static List<String> names(List<CachedRepo> repos) {
    return repos.stream().map(CachedRepo::getRepoName).toList();
  }

  @Test
  public void repos_are_found_by_course() {
    assertEquals(
        List.of(1L, 2L, 3L, 4L, 5L, 6L),
        cachedRepoRepository.findByCourseId(course.getId()).stream()
            .map(CachedRepo::getGithubRepoId)
            .sorted()
            .toList());
    assertEquals(
        List.of("proj-courses-s26-01"),
        names(cachedRepoRepository.findByCourseId(otherCourse.getId())));
  }

  @Test
  public void a_repo_is_found_by_course_and_github_id() {
    assertEquals(
        "Proj-Courses-s26-01",
        cachedRepoRepository
            .findByCourseIdAndGithubRepoId(course.getId(), 1L)
            .orElseThrow()
            .getRepoName());
    assertEquals(
        "proj-courses-s26-01",
        cachedRepoRepository
            .findByCourseIdAndGithubRepoId(otherCourse.getId(), 1L)
            .orElseThrow()
            .getRepoName());
    assertEquals(
        Optional.empty(),
        cachedRepoRepository.findByCourseIdAndGithubRepoId(otherCourse.getId(), 2L));
  }

  @Test
  public void repos_are_found_by_a_prefix_of_their_name_ignoring_case_sorted_by_name() {
    assertEquals(
        List.of("Proj-Courses-s26-01", "proj-organic-s26-01"),
        names(
            cachedRepoRepository
                .findTop20ByCourseIdAndRepoNameStartingWithIgnoreCaseOrderByRepoNameAsc(
                    course.getId(), "PROJ-")));
    assertEquals(
        List.of(),
        names(
            cachedRepoRepository
                .findTop20ByCourseIdAndRepoNameStartingWithIgnoreCaseOrderByRepoNameAsc(
                    course.getId(), "s26")));
  }

  @Test
  public void repos_are_found_by_any_part_of_their_name_ignoring_case_sorted_by_name() {
    assertEquals(
        List.of("Proj-Courses-s26-01", "proj-organic-s26-01"),
        names(
            cachedRepoRepository
                .findTop20ByCourseIdAndRepoNameContainingIgnoreCaseOrderByRepoNameAsc(
                    course.getId(), "S26")));
  }

  @Test
  public void underscore_and_percent_in_a_search_are_ordinary_characters() {
    assertEquals(
        List.of("my_proj"),
        names(
            cachedRepoRepository
                .findTop20ByCourseIdAndRepoNameContainingIgnoreCaseOrderByRepoNameAsc(
                    course.getId(), "y_p")));
    assertEquals(
        List.of("100%-done"),
        names(
            cachedRepoRepository
                .findTop20ByCourseIdAndRepoNameStartingWithIgnoreCaseOrderByRepoNameAsc(
                    course.getId(), "100%")));
  }

  @Test
  public void a_search_finds_at_most_20_repos() {
    IntStream.range(10, 40)
        .forEach(i -> cachedRepoRepository.save(repo(course, (long) i, "lab-" + i)));
    flushAndClear();

    List<String> found =
        names(
            cachedRepoRepository
                .findTop20ByCourseIdAndRepoNameContainingIgnoreCaseOrderByRepoNameAsc(
                    course.getId(), "lab-"));
    assertEquals(20, found.size());
    assertEquals("lab-10", found.get(0));
    assertEquals("lab-29", found.get(19));
  }

  @Test
  public void a_github_repo_is_cached_at_most_once_per_course() {
    // the same GitHub id in another course is fine
    cachedRepoRepository.save(repo(otherCourse, 2L, "jpa00-alice"));
    flushAndClear();

    assertThrows(
        DataIntegrityViolationException.class,
        () -> cachedRepoRepository.saveAndFlush(repo(course, 1L, "renamed")));
  }

  @Test
  public void deleting_a_course_removes_its_cached_repos() {
    courseRepository.delete(courseRepository.findById(course.getId()).orElseThrow());
    flushAndClear();

    assertEquals(List.of(), cachedRepoRepository.findByCourseId(course.getId()));
    assertEquals(1, cachedRepoRepository.count());
  }
}

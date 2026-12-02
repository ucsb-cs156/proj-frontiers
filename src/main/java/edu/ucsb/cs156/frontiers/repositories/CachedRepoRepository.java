package edu.ucsb.cs156.frontiers.repositories;

import edu.ucsb.cs156.frontiers.entities.CachedRepo;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * The cached repositories of courses' GitHub organizations. The name searches ignore case, and
 * treat {@code %} and {@code _} as ordinary characters.
 */
@Repository
public interface CachedRepoRepository extends JpaRepository<CachedRepo, Long> {
  List<CachedRepo> findByCourseId(Long courseId);

  Optional<CachedRepo> findByCourseIdAndGithubRepoId(Long courseId, Long githubRepoId);

  List<CachedRepo> findTop20ByCourseIdAndRepoNameStartingWithIgnoreCaseOrderByRepoNameAsc(
      Long courseId, String prefix);

  List<CachedRepo> findTop20ByCourseIdAndRepoNameContainingIgnoreCaseOrderByRepoNameAsc(
      Long courseId, String text);
}

package edu.ucsb.cs156.frontiers.jobs;

import edu.ucsb.cs156.frontiers.entities.CachedRepo;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.repositories.CachedRepoRepository;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService.OrgRepo;
import edu.ucsb.cs156.jobs.services.JobContext;
import edu.ucsb.cs156.jobs.services.JobContextConsumer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import lombok.Builder;

/**
 * Refreshes the repo cache of a course: the {@link CachedRepo} rows become the repositories that
 * GitHub lists for the course's organization. Repositories are matched by their GitHub id, so a
 * renamed repository keeps its row; the cache is updated in place rather than emptied first, so
 * that it can still be searched while the job runs.
 */
@Builder
public class RefreshRepoCacheJob implements JobContextConsumer {
  Long courseId;
  CourseRepository courseRepository;
  CachedRepoRepository cachedRepoRepository;
  TeamProjectGithubService teamProjectGithubService;

  @Override
  public String getScopeType() {
    return "course";
  }

  @Override
  public Long getScopeId() {
    return courseId;
  }

  @Override
  public void accept(JobContext ctx) throws Exception {
    ctx.log("Refreshing the repo cache of course ID: %d".formatted(courseId));
    Optional<Course> courseOpt = courseRepository.findById(courseId);
    if (courseOpt.isEmpty()) {
      ctx.log("ERROR: Course with ID %d not found".formatted(courseId));
      return;
    }
    Course course = courseOpt.get();

    // a course with no organization, or a GitHub error, fails the job
    List<OrgRepo> repos = teamProjectGithubService.listOrgRepos(course);
    ctx.log("GitHub lists %d repositories in %s".formatted(repos.size(), course.getOrgName()));

    Map<Long, CachedRepo> cached = new HashMap<>();
    for (CachedRepo repo : cachedRepoRepository.findByCourseId(courseId)) {
      cached.put(repo.getGithubRepoId(), repo);
    }
    List<CachedRepo> changed = new ArrayList<>();
    int added = 0;
    int renamed = 0;
    for (OrgRepo repo : repos) {
      // what is left in cached afterwards is no longer on GitHub
      CachedRepo cachedRepo = cached.remove(repo.id());
      if (cachedRepo == null) {
        changed.add(
            CachedRepo.builder()
                .course(course)
                .githubRepoId(repo.id())
                .repoName(repo.name())
                .build());
        added++;
      } else if (!cachedRepo.getRepoName().equals(repo.name())) {
        cachedRepo.setRepoName(repo.name());
        changed.add(cachedRepo);
        renamed++;
      }
    }
    cachedRepoRepository.saveAll(changed);
    cachedRepoRepository.deleteAll(cached.values());
    ctx.log(
        "Done: %d added, %d renamed, %d removed".formatted(added, renamed, cached.values().size()));
  }
}

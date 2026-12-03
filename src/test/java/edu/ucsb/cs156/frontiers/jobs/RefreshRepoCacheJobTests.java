package edu.ucsb.cs156.frontiers.jobs;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import edu.ucsb.cs156.frontiers.entities.CachedRepo;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.errors.NoLinkedOrganizationException;
import edu.ucsb.cs156.frontiers.repositories.CachedRepoRepository;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService.OrgRepo;
import edu.ucsb.cs156.jobs.entities.Job;
import edu.ucsb.cs156.jobs.services.JobContext;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
public class RefreshRepoCacheJobTests {

  @Mock private CourseRepository courseRepository;
  @Mock private CachedRepoRepository cachedRepoRepository;
  @Mock private TeamProjectGithubService teamProjectGithubService;

  private final Job jobStarted = Job.builder().build();
  private final JobContext ctx = new JobContext(null, jobStarted);

  private final Course course =
      Course.builder().id(1L).orgName("ucsb-cs156-s26").installationId("123").build();

  private RefreshRepoCacheJob job;

  @BeforeEach
  public void setUp() {
    job =
        RefreshRepoCacheJob.builder()
            .courseId(1L)
            .courseRepository(courseRepository)
            .cachedRepoRepository(cachedRepoRepository)
            .teamProjectGithubService(teamProjectGithubService)
            .build();
  }

  private CachedRepo cached(Long id, Long githubRepoId, String repoName) {
    return CachedRepo.builder()
        .id(id)
        .course(course)
        .githubRepoId(githubRepoId)
        .repoName(repoName)
        .build();
  }

  @Test
  public void the_job_is_scoped_to_the_course() {
    assertEquals("course", job.getScopeType());
    assertEquals(1L, job.getScopeId());
  }

  @Test
  public void the_cache_becomes_what_github_lists() throws Exception {
    when(courseRepository.findById(1L)).thenReturn(Optional.of(course));
    when(teamProjectGithubService.listOrgRepos(course))
        .thenReturn(
            List.of(
                new OrgRepo(11, "proj-courses-s26-01"),
                new OrgRepo(12, "jpa00-renamed"),
                new OrgRepo(14, "proj-new")));
    CachedRepo unchanged = cached(1L, 11L, "proj-courses-s26-01");
    CachedRepo renamed = cached(2L, 12L, "jpa00");
    CachedRepo gone = cached(3L, 13L, "proj-gone");
    when(cachedRepoRepository.findByCourseId(1L))
        .thenReturn(new ArrayList<>(List.of(unchanged, renamed, gone)));

    job.accept(ctx);

    ArgumentCaptor<List<CachedRepo>> saved = ArgumentCaptor.forClass(List.class);
    verify(cachedRepoRepository).saveAll(saved.capture());
    // only what changed is saved: the renamed repository, in place, and the new one
    assertEquals(
        List.of(
            cached(2L, 12L, "jpa00-renamed"),
            CachedRepo.builder().course(course).githubRepoId(14L).repoName("proj-new").build()),
        saved.getValue());
    ArgumentCaptor<Iterable<CachedRepo>> deleted = ArgumentCaptor.forClass(Iterable.class);
    verify(cachedRepoRepository).deleteAll(deleted.capture());
    assertEquals(List.of(gone), List.copyOf((Collection<CachedRepo>) deleted.getValue()));
    assertEquals(
        String.join(
            "\n",
            "Refreshing the repo cache of course ID: 1",
            "GitHub lists 3 repositories in ucsb-cs156-s26",
            "Done: 1 added, 1 renamed, 1 removed"),
        jobStarted.getLog());
  }

  @Test
  public void a_course_that_does_not_exist_is_logged_and_nothing_is_changed() throws Exception {
    when(courseRepository.findById(1L)).thenReturn(Optional.empty());

    job.accept(ctx);

    verifyNoInteractions(cachedRepoRepository, teamProjectGithubService);
    assertEquals(
        String.join(
            "\n", "Refreshing the repo cache of course ID: 1", "ERROR: Course with ID 1 not found"),
        jobStarted.getLog());
  }

  @Test
  public void a_course_without_an_organization_fails_the_job_and_changes_nothing()
      throws Exception {
    when(courseRepository.findById(1L)).thenReturn(Optional.of(course));
    when(teamProjectGithubService.listOrgRepos(course))
        .thenThrow(new NoLinkedOrganizationException("CMPSC156"));

    assertThrows(NoLinkedOrganizationException.class, () -> job.accept(ctx));

    verify(cachedRepoRepository, never()).saveAll(any());
    verify(cachedRepoRepository, never()).deleteAll(any());
  }
}

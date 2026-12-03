package edu.ucsb.cs156.frontiers.controllers;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.ucsb.cs156.frontiers.ControllerTestCase;
import edu.ucsb.cs156.frontiers.annotations.WithInstructorCoursePermissions;
import edu.ucsb.cs156.frontiers.annotations.WithStaffCoursePermissions;
import edu.ucsb.cs156.frontiers.annotations.WithStudentCoursePermissions;
import edu.ucsb.cs156.frontiers.entities.CachedRepo;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.jobs.RefreshRepoCacheJob;
import edu.ucsb.cs156.frontiers.repositories.CachedRepoRepository;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.services.TeamProjectGithubService;
import edu.ucsb.cs156.frontiers.testconfig.TestConfig;
import edu.ucsb.cs156.jobs.entities.Job;
import edu.ucsb.cs156.jobs.services.JobContextConsumer;
import edu.ucsb.cs156.jobs.services.JobService;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.LongStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@WebMvcTest(controllers = {RepoCacheController.class})
@Import({TestConfig.class})
public class RepoCacheControllerTests extends ControllerTestCase {

  @MockitoBean CourseRepository courseRepository;

  @MockitoBean CachedRepoRepository cachedRepoRepository;

  @MockitoBean TeamProjectGithubService teamProjectGithubService;

  @MockitoBean JobService jobService;

  private Course course;

  @BeforeEach
  public void setUp() {
    course =
        Course.builder()
            .id(1L)
            .courseName("CMPSC156")
            .orgName("ucsb-cs156-s26")
            .installationId("123")
            .build();
  }

  private void givenCourseExists() {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.of(course));
  }

  private static MockHttpServletRequestBuilder refresh() {
    return post("/api/repocache/refresh").with(csrf()).param("courseId", "1");
  }

  private static MockHttpServletRequestBuilder search(String query) {
    return get("/api/repocache/search").param("courseId", "1").param("query", query);
  }

  private CachedRepo cached(long githubRepoId, String repoName) {
    return CachedRepo.builder()
        .id(githubRepoId + 100)
        .course(course)
        .githubRepoId(githubRepoId)
        .repoName(repoName)
        .build();
  }

  private Map<String, Object> body(MvcResult response) throws Exception {
    return mapper.readValue(response.getResponse().getContentAsString(), Map.class);
  }

  // ---- security ----

  @Test
  public void logged_out_users_cannot_use_the_repo_cache() throws Exception {
    mockMvc.perform(refresh()).andExpect(status().is(403));
    mockMvc.perform(search("proj")).andExpect(status().is(403));
    verifyNoInteractions(courseRepository, jobService);
  }

  @Test
  @WithMockUser(roles = {"USER"})
  public void users_without_course_permissions_cannot_use_the_repo_cache() throws Exception {
    mockMvc.perform(refresh()).andExpect(status().is(403));
    mockMvc.perform(search("proj")).andExpect(status().is(403));
    verifyNoInteractions(courseRepository, jobService);
  }

  @Test
  @WithStudentCoursePermissions
  public void students_cannot_use_the_repo_cache() throws Exception {
    mockMvc.perform(refresh()).andExpect(status().is(403));
    mockMvc.perform(search("proj")).andExpect(status().is(403));
    verifyNoInteractions(courseRepository, jobService);
  }

  // ---- refresh ----

  @Test
  @WithStaffCoursePermissions
  public void staff_can_launch_a_job_that_refreshes_the_repo_cache() throws Exception {
    givenCourseExists();
    when(jobService.runAsJob(any())).thenReturn(Job.builder().id(17L).status("running").build());

    MvcResult response = mockMvc.perform(refresh()).andExpect(status().isOk()).andReturn();

    assertEquals(17, body(response).get("id"));
    assertEquals("running", body(response).get("status"));
    ArgumentCaptor<JobContextConsumer> job = ArgumentCaptor.forClass(JobContextConsumer.class);
    verify(jobService).runAsJob(job.capture());
    assertInstanceOf(RefreshRepoCacheJob.class, job.getValue());
    assertEquals("course", job.getValue().getScopeType());
    assertEquals(1L, job.getValue().getScopeId());
  }

  @Test
  @WithInstructorCoursePermissions
  public void a_course_without_an_organization_is_a_400_and_no_job_is_launched() throws Exception {
    givenCourseExists();
    course.setOrgName(null);

    MvcResult response = mockMvc.perform(refresh()).andExpect(status().isBadRequest()).andReturn();

    assertEquals("NoLinkedOrganizationException", body(response).get("type"));
    verify(jobService, never()).runAsJob(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void a_course_without_an_installation_is_a_400_and_no_job_is_launched() throws Exception {
    givenCourseExists();
    course.setInstallationId(null);

    mockMvc.perform(refresh()).andExpect(status().isBadRequest());

    verify(jobService, never()).runAsJob(any());
  }

  @Test
  @WithInstructorCoursePermissions
  public void refreshing_the_repo_cache_of_a_course_that_does_not_exist_is_a_404()
      throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    MvcResult response = mockMvc.perform(refresh()).andExpect(status().isNotFound()).andReturn();

    assertEquals("Course with id 1 not found", body(response).get("message"));
    verify(jobService, never()).runAsJob(any());
  }

  // ---- search ----

  @Test
  @WithStaffCoursePermissions
  public void a_search_gives_the_names_that_start_with_the_query_first_each_once()
      throws Exception {
    givenCourseExists();
    when(cachedRepoRepository
            .findTop20ByCourseIdAndRepoNameStartingWithIgnoreCaseOrderByRepoNameAsc(
                eq(1L), eq("proj")))
        .thenReturn(List.of(cached(1, "proj-a"), cached(2, "Proj-B")));
    when(cachedRepoRepository.findTop20ByCourseIdAndRepoNameContainingIgnoreCaseOrderByRepoNameAsc(
            eq(1L), eq("proj")))
        .thenReturn(List.of(cached(3, "my-proj"), cached(1, "proj-a"), cached(2, "Proj-B")));

    // spaces around the query are ignored
    MvcResult response = mockMvc.perform(search("  proj ")).andExpect(status().isOk()).andReturn();

    String expected =
        """
        [
          {"githubRepoId": 1, "repoName": "proj-a"},
          {"githubRepoId": 2, "repoName": "Proj-B"},
          {"githubRepoId": 3, "repoName": "my-proj"}
        ]
        """;
    assertEquals(
        mapper.readTree(expected), mapper.readTree(response.getResponse().getContentAsString()));
  }

  @Test
  @WithStaffCoursePermissions
  public void a_search_gives_at_most_20_repos() throws Exception {
    givenCourseExists();
    when(cachedRepoRepository
            .findTop20ByCourseIdAndRepoNameStartingWithIgnoreCaseOrderByRepoNameAsc(
                eq(1L), eq("lab")))
        .thenReturn(LongStream.range(0, 15).mapToObj(i -> cached(i, "lab-" + i)).toList());
    when(cachedRepoRepository.findTop20ByCourseIdAndRepoNameContainingIgnoreCaseOrderByRepoNameAsc(
            eq(1L), eq("lab")))
        .thenReturn(LongStream.range(15, 35).mapToObj(i -> cached(i, "my-lab-" + i)).toList());

    MvcResult response = mockMvc.perform(search("lab")).andExpect(status().isOk()).andReturn();

    List<Map<String, Object>> rows =
        mapper.readValue(response.getResponse().getContentAsString(), List.class);
    assertEquals(RepoCacheController.MAX_RESULTS, rows.size());
    assertEquals("lab-0", rows.get(0).get("repoName"));
    assertEquals("my-lab-15", rows.get(15).get("repoName"));
    assertEquals("my-lab-19", rows.get(19).get("repoName"));
  }

  @Test
  @WithStaffCoursePermissions
  public void a_blank_search_gives_nothing_without_searching() throws Exception {
    givenCourseExists();

    MvcResult response = mockMvc.perform(search("   ")).andExpect(status().isOk()).andReturn();

    assertEquals("[]", response.getResponse().getContentAsString());
    verifyNoInteractions(cachedRepoRepository);
  }

  @Test
  @WithStaffCoursePermissions
  public void searching_the_repo_cache_of_a_course_that_does_not_exist_is_a_404() throws Exception {
    when(courseRepository.findById(eq(1L))).thenReturn(Optional.empty());

    MvcResult response =
        mockMvc.perform(search("proj")).andExpect(status().isNotFound()).andReturn();

    assertEquals("Course with id 1 not found", body(response).get("message"));
    verifyNoInteractions(cachedRepoRepository);
  }
}

package edu.ucsb.cs156.frontiers.controllers;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import edu.ucsb.cs156.frontiers.ControllerTestCase;
import edu.ucsb.cs156.frontiers.entities.CachedRepo;
import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.CourseStaff;
import edu.ucsb.cs156.frontiers.entities.RosterStudent;
import edu.ucsb.cs156.frontiers.enums.OrgStatus;
import edu.ucsb.cs156.frontiers.repositories.CachedRepoRepository;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.repositories.CourseStaffRepository;
import edu.ucsb.cs156.frontiers.repositories.RosterStudentRepository;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@WebMvcTest(controllers = WebhookController.class)
@TestPropertySource(properties = "app.webhook.secret=test_webhook_secret_123")
public class WebhookControllerTests extends ControllerTestCase {

  @MockitoBean RosterStudentRepository rosterStudentRepository;

  @MockitoBean CourseRepository courseRepository;

  @MockitoBean CourseStaffRepository courseStaffRepository;

  @MockitoBean CachedRepoRepository cachedRepoRepository;

  private static final String TEST_SECRET = "test_webhook_secret_123";

  // Helper method to generate valid signatures for testing
  private String generateValidSignature(String payload, String secret) throws Exception {
    Mac mac = Mac.getInstance("HmacSHA256");
    SecretKeySpec secretKeySpec =
        new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    mac.init(secretKeySpec);
    byte[] signature = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
    return "sha256=" + bytesToHex(signature);
  }

  private String bytesToHex(byte[] bytes) {
    StringBuilder result = new StringBuilder();
    for (byte b : bytes) {
      result.append(String.format("%02x", b));
    }
    return result.toString();
  }

  @Test
  public void webhookWithoutSignature_returnsUnauthorized() throws Exception {
    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "direct_member",
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON))
            .andExpect(status().isUnauthorized())
            .andReturn();

    String actualBody = response.getResponse().getContentAsString();
    assertEquals("Unauthorized: Invalid signature", actualBody);

    verifyNoInteractions(rosterStudentRepository);
    verifyNoInteractions(courseRepository);
    verifyNoInteractions(courseStaffRepository);
  }

  @Test
  public void webhookWithInvalidSignature_returnsUnauthorized() throws Exception {
    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "direct_member",
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", "sha256=invalid_signature"))
            .andExpect(status().isUnauthorized())
            .andReturn();

    String actualBody = response.getResponse().getContentAsString();
    assertEquals("Unauthorized: Invalid signature", actualBody);

    verifyNoInteractions(rosterStudentRepository);
    verifyNoInteractions(courseRepository);
    verifyNoInteractions(courseStaffRepository);
  }

  @Test
  public void successfulWebhook_member() throws Exception {
    Course course = Course.builder().installationId("1234").build();
    RosterStudent student = RosterStudent.builder().githubLogin("testLogin").course(course).build();
    RosterStudent updated =
        RosterStudent.builder()
            .githubLogin("testLogin")
            .course(course)
            .orgStatus(OrgStatus.MEMBER)
            .build();

    doReturn(Optional.of(course)).when(courseRepository).findByInstallationId(contains("1234"));
    doReturn(Optional.of(student))
        .when(rosterStudentRepository)
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    doReturn(updated).when(rosterStudentRepository).save(eq(updated));

    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "direct_member",
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(1))
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    verify(courseRepository, times(1)).findByInstallationId(contains("1234"));
    verify(rosterStudentRepository, times(1)).save(eq(updated));
    String actualBody = response.getResponse().getContentAsString();
    assertEquals(updated.toString(), actualBody);
  }

  @Test
  public void successfulWebhook_admin() throws Exception {
    Course course = Course.builder().installationId("1234").build();
    RosterStudent student = RosterStudent.builder().githubLogin("testLogin").course(course).build();
    RosterStudent updated =
        RosterStudent.builder()
            .githubLogin("testLogin")
            .course(course)
            .orgStatus(OrgStatus.OWNER)
            .build();

    doReturn(Optional.of(course)).when(courseRepository).findByInstallationId(contains("1234"));
    doReturn(Optional.of(student))
        .when(rosterStudentRepository)
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    doReturn(updated).when(rosterStudentRepository).save(eq(updated));

    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "admin",
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(1))
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    verify(courseRepository, times(1)).findByInstallationId(contains("1234"));
    verify(rosterStudentRepository, times(1)).save(eq(updated));
    String actualBody = response.getResponse().getContentAsString();
    assertEquals(updated.toString(), actualBody);
  }

  @Test
  public void noStudent() throws Exception {
    Course course = Course.builder().installationId("1234").build();
    doReturn(Optional.of(course)).when(courseRepository).findByInstallationId(contains("1234"));
    doReturn(Optional.empty())
        .when(rosterStudentRepository)
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));

    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "direct_member",
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(1))
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    verify(courseRepository, times(1)).findByInstallationId(contains("1234"));
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void noCourse() throws Exception {
    doReturn(Optional.empty()).when(courseRepository).findByInstallationId(contains("1234"));

    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "direct_member",
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(1)).findByInstallationId(contains("1234"));
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void action_wrong() throws Exception {
    String sendBody =
        """
                {
                "action" : "member_removed",
                "membership": {
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(contains("1234"));
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void no_action() throws Exception {
    String sendBody =
        """
                {
                "membership": {
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(contains("1234"));
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void successfulWebhook_memberInvited() throws Exception {
    Course course = Course.builder().installationId("1234").build();
    RosterStudent student = RosterStudent.builder().githubLogin("testLogin").course(course).build();
    RosterStudent updated =
        RosterStudent.builder()
            .githubLogin("testLogin")
            .course(course)
            .orgStatus(OrgStatus.INVITED)
            .build();

    // Create argument captor to capture the actual student being saved
    ArgumentCaptor<RosterStudent> studentCaptor = ArgumentCaptor.forClass(RosterStudent.class);

    doReturn(Optional.of(course)).when(courseRepository).findByInstallationId(contains("1234"));
    doReturn(Optional.of(student))
        .when(rosterStudentRepository)
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    doReturn(updated).when(rosterStudentRepository).save(studentCaptor.capture());

    String sendBody =
        """
                {
                "action" : "member_invited",
                "user": {
                    "login": "testLogin"
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();

    // Verify the methods were called
    verify(rosterStudentRepository, times(1))
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    verify(courseRepository, times(1)).findByInstallationId(contains("1234"));
    verify(rosterStudentRepository, times(1)).save(any(RosterStudent.class));

    // Verify that the status was set to INVITED
    assertEquals(OrgStatus.INVITED, studentCaptor.getValue().getOrgStatus());

    String actualBody = response.getResponse().getContentAsString();
    assertEquals(updated.toString(), actualBody);
  }

  @Test
  public void memberAdded_missingMembershipField() throws Exception {
    String sendBody =
        """
                {
                "action" : "member_added",
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void memberAdded_missingUserField() throws Exception {
    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "direct_member"
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void memberAdded_missingLoginField() throws Exception {
    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "direct_member",
                    "user": {
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void memberAdded_missingInstallationField() throws Exception {
    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "direct_member",
                    "user": {
                        "login": "testLogin"
                    }
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void memberAdded_missingInstallationIdField() throws Exception {
    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "direct_member",
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void memberInvited_missingUserField() throws Exception {
    String sendBody =
        """
                {
                "action" : "member_invited",
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void memberInvited_missingLoginField() throws Exception {
    String sendBody =
        """
                {
                "action" : "member_invited",
                "user": {
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void memberInvited_missingInstallationField() throws Exception {
    String sendBody =
        """
                {
                "action" : "member_invited",
                "user": {
                    "login": "testLogin"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void memberInvited_missingInstallationIdField() throws Exception {
    String sendBody =
        """
                {
                "action" : "member_invited",
                "user": {
                    "login": "testLogin"
                },
                "installation":{
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void testUnrecognizedAction_withValidFields() throws Exception {
    String sendBody =
        """
                {
                "action" : "some_other_action",
                "membership": {
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void testNullGithubLoginAndInstallationId() throws Exception {
    // This test creates a situation where the action is recognized but the
    // extraction
    // of githubLogin and installationId fails in an unexpected way
    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "user": {
                        "not_login": "testLogin"
                    }
                },
                "installation":{
                    "not_id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void testMemberRemoved_withValidFields() throws Exception {
    // This test creates a situation where we have a valid action that's not handled
    // but all fields are present, to test the specific branch where githubLogin and
    // installationId
    // are extracted but the action isn't one we process further
    String sendBody =
        """
                {
                "action" : "member_removed",
                "membership": {
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(rosterStudentRepository, times(0)).findByCourseAndGithubLogin(any(), any());
    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(rosterStudentRepository, times(0)).save(any());
    String actualBody = response.getResponse().getContentAsString();
    assertEquals("success", actualBody);
  }

  @Test
  public void courseStaffInvited() throws Exception {
    Course course = Course.builder().installationId("1234").build();
    CourseStaff staff = CourseStaff.builder().githubLogin("testLogin").course(course).build();
    CourseStaff updated =
        CourseStaff.builder()
            .githubLogin("testLogin")
            .course(course)
            .orgStatus(OrgStatus.INVITED)
            .build();

    doReturn(Optional.of(course)).when(courseRepository).findByInstallationId(contains("1234"));
    doReturn(Optional.of(staff))
        .when(courseStaffRepository)
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    String sendBody =
        """
                {
                "action" : "member_invited",
                "user": {
                    "login": "testLogin"
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();

    verify(courseStaffRepository, times(1))
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    verify(courseRepository, times(1)).findByInstallationId(contains("1234"));
    verify(courseStaffRepository, times(1)).save(eq(updated));
    verifyNoMoreInteractions(courseStaffRepository, courseStaffRepository);
    verify(rosterStudentRepository, never()).save(any(RosterStudent.class));

    String actualBody = response.getResponse().getContentAsString();
    assertEquals(updated.toString(), actualBody);
  }

  @Test
  public void successfulWebhook_member_course_staff() throws Exception {
    Course course = Course.builder().installationId("1234").build();
    CourseStaff staff = CourseStaff.builder().githubLogin("testLogin").course(course).build();
    CourseStaff updated =
        CourseStaff.builder()
            .githubLogin("testLogin")
            .course(course)
            .orgStatus(OrgStatus.MEMBER)
            .build();

    doReturn(Optional.of(course)).when(courseRepository).findByInstallationId(contains("1234"));
    doReturn(Optional.of(staff))
        .when(courseStaffRepository)
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    doReturn(updated).when(courseStaffRepository).save(eq(updated));

    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "direct_member",
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(courseStaffRepository, times(1))
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    verify(courseRepository, times(1)).findByInstallationId(contains("1234"));
    verify(courseStaffRepository, times(1)).save(eq(updated));
    String actualBody = response.getResponse().getContentAsString();
    assertEquals(updated.toString(), actualBody);
  }

  @Test
  public void successfulWebhook_admin_course_staff() throws Exception {
    Course course = Course.builder().installationId("1234").build();
    CourseStaff staff = CourseStaff.builder().githubLogin("testLogin").course(course).build();
    CourseStaff updated =
        CourseStaff.builder()
            .githubLogin("testLogin")
            .course(course)
            .orgStatus(OrgStatus.OWNER)
            .build();

    doReturn(Optional.of(course)).when(courseRepository).findByInstallationId(contains("1234"));
    doReturn(Optional.of(staff))
        .when(courseStaffRepository)
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    doReturn(updated).when(courseStaffRepository).save(eq(updated));

    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "admin",
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();
    verify(courseStaffRepository, times(1))
        .findByCourseAndGithubLogin(eq(course), contains("testLogin"));
    verify(courseRepository, times(1)).findByInstallationId(contains("1234"));
    verify(courseStaffRepository, times(1)).save(eq(updated));
    String actualBody = response.getResponse().getContentAsString();
    assertEquals(updated.toString(), actualBody);
  }

  @Test
  public void unsuccessfulWebhook_invalidSignature() throws Exception {

    String sendBody =
        """
                {
                "action" : "member_added",
                "membership": {
                    "role": "admin",
                    "user": {
                        "login": "testLogin"
                    }
                },
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String invalid_signature = "INVALID SIGNATURE";

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", invalid_signature))
            .andExpect(status().isUnauthorized())
            .andReturn();

    String actualBody = response.getResponse().getContentAsString();
    assertEquals("Unauthorized: Invalid signature", actualBody);
  }

  @Test
  public void unsuccessfulWebhook_noXHubSignature() throws Exception {

    String sendBody = "{}";
    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON))
            .andExpect(status().isUnauthorized())
            .andReturn();

    String actualBody = response.getResponse().getContentAsString();
    assertEquals("Unauthorized: Invalid signature", actualBody);
  }

  @Test
  public void unsuccessfulWebhook_badJSON() throws Exception {

    String sendBody =
        """
                INVALID JSON
                  """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isBadRequest())
            .andReturn();

    String actualBody = response.getResponse().getContentAsString();
    assertEquals("Invalid JSON", actualBody);
  }

  @Test
  public void uninstall_success_clears_installation_and_orgName() throws Exception {
    Course course = Course.builder().installationId("1234").orgName("ucsb-cs156-s25").build();

    ArgumentCaptor<Course> courseCaptor = ArgumentCaptor.forClass(Course.class);

    doReturn(Optional.of(course)).when(courseRepository).findByInstallationId(contains("1234"));
    doReturn(course).when(courseRepository).save(courseCaptor.capture());

    String sendBody =
        """
                {
                "action" : "deleted",
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();

    verify(courseRepository, times(1)).findByInstallationId(contains("1234"));
    verify(courseRepository, times(1)).save(any(Course.class));

    Course saved = courseCaptor.getValue();
    assertEquals(null, saved.getInstallationId());
    assertEquals(null, saved.getOrgName());

    String actualBody2 = response.getResponse().getContentAsString();
    assertEquals("success", actualBody2);
  }

  @Test
  public void uninstall_missingInstallationField_returns_success_noops() throws Exception {
    String sendBody =
        """
                {
                "action" : "deleted"
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();

    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(courseRepository, times(0)).save(any());

    String actualBody3 = response.getResponse().getContentAsString();
    assertEquals("success", actualBody3);
  }

  @Test
  public void uninstall_missingInstallationIdField_returns_success_noops() throws Exception {
    String sendBody =
        """
                {
                "action" : "deleted",
                "installation":{
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();

    verify(courseRepository, times(0)).findByInstallationId(any());
    verify(courseRepository, times(0)).save(any());

    String actualBody4 = response.getResponse().getContentAsString();
    assertEquals("success", actualBody4);
  }

  @Test
  public void uninstall_noCourseFound_returns_success() throws Exception {
    doReturn(Optional.empty()).when(courseRepository).findByInstallationId(contains("1234"));

    String sendBody =
        """
                {
                "action" : "deleted",
                "installation":{
                    "id": "1234"
                }
                }
                """;

    String signature = generateValidSignature(sendBody, TEST_SECRET);

    MvcResult response =
        mockMvc
            .perform(
                post("/api/webhooks/github")
                    .content(sendBody)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Hub-Signature-256", signature))
            .andExpect(status().isOk())
            .andReturn();

    verify(courseRepository, times(1)).findByInstallationId(contains("1234"));
    verify(courseRepository, times(0)).save(any());

    String actualBody5 = response.getResponse().getContentAsString();
    assertEquals("success", actualBody5);
  }

  // Repository events, which keep the repo cache up to date

  private static final long GITHUB_REPO_ID = 987654321012L;

  /**
   * A {@code repository} event as GitHub sends it, with the fields that are not used left out. The
   * ids are numbers, as they are on GitHub; the repository's is too large for an int.
   */
  private static String repositoryEvent(String action, String repoName) {
    return """
        {
          "action": "%s",
          "repository": {
            "id": 987654321012,
            "name": "%s",
            "full_name": "ucsb-cs156-s26/%s"
          },
          "organization": { "login": "ucsb-cs156-s26" },
          "installation": { "id": 12345 }
        }
        """
        .formatted(action, repoName, repoName);
  }

  /** Posts a signed webhook, with an X-GitHub-Event header unless event is null. */
  private MvcResult postWebhook(String body, String event) throws Exception {
    MockHttpServletRequestBuilder request =
        post("/api/webhooks/github")
            .content(body)
            .contentType(MediaType.APPLICATION_JSON)
            .header("X-Hub-Signature-256", generateValidSignature(body, TEST_SECRET));
    if (event != null) {
      request = request.header("X-GitHub-Event", event);
    }
    return mockMvc.perform(request).andExpect(status().isOk()).andReturn();
  }

  private static CachedRepo cachedRepo(Long id, Course course, String repoName) {
    return CachedRepo.builder()
        .id(id)
        .course(course)
        .githubRepoId(GITHUB_REPO_ID)
        .repoName(repoName)
        .build();
  }

  @Test
  public void
      repository_created_adds_it_to_the_repo_cache_of_each_course_linked_to_the_installation()
          throws Exception {
    Course course1 = Course.builder().id(1L).installationId("12345").build();
    Course course2 = Course.builder().id(2L).installationId("12345").build();
    doReturn(List.of(course1, course2)).when(courseRepository).findAllByInstallationId("12345");
    doReturn(Optional.empty())
        .when(cachedRepoRepository)
        .findByCourseIdAndGithubRepoId(any(), any());

    MvcResult response = postWebhook(repositoryEvent("created", "proj-new"), "repository");

    assertEquals("success", response.getResponse().getContentAsString());
    verify(cachedRepoRepository).findByCourseIdAndGithubRepoId(1L, GITHUB_REPO_ID);
    verify(cachedRepoRepository).findByCourseIdAndGithubRepoId(2L, GITHUB_REPO_ID);
    ArgumentCaptor<CachedRepo> saved = ArgumentCaptor.forClass(CachedRepo.class);
    verify(cachedRepoRepository, times(2)).save(saved.capture());
    assertEquals(
        List.of(cachedRepo(null, course1, "proj-new"), cachedRepo(null, course2, "proj-new")),
        saved.getAllValues());
    assertSame(course1, saved.getAllValues().get(0).getCourse());
    assertSame(course2, saved.getAllValues().get(1).getCourse());
    verify(cachedRepoRepository, never()).delete(any());
    verify(courseRepository, never()).save(any());
  }

  @Test
  public void repository_renamed_renames_the_cached_repo() throws Exception {
    Course course = Course.builder().id(1L).installationId("12345").build();
    CachedRepo cached = cachedRepo(7L, course, "old-name");
    doReturn(List.of(course)).when(courseRepository).findAllByInstallationId("12345");
    doReturn(Optional.of(cached))
        .when(cachedRepoRepository)
        .findByCourseIdAndGithubRepoId(1L, GITHUB_REPO_ID);

    MvcResult response = postWebhook(repositoryEvent("renamed", "new-name"), "repository");

    assertEquals("success", response.getResponse().getContentAsString());
    verify(cachedRepoRepository).save(cached);
    assertEquals(cachedRepo(7L, course, "new-name"), cached);
    verify(cachedRepoRepository, never()).delete(any());
  }

  @Test
  public void repository_renamed_adds_a_repo_that_is_not_cached_yet() throws Exception {
    Course course = Course.builder().id(1L).installationId("12345").build();
    doReturn(List.of(course)).when(courseRepository).findAllByInstallationId("12345");
    doReturn(Optional.empty())
        .when(cachedRepoRepository)
        .findByCourseIdAndGithubRepoId(1L, GITHUB_REPO_ID);

    postWebhook(repositoryEvent("renamed", "new-name"), "repository");

    verify(cachedRepoRepository).save(cachedRepo(null, course, "new-name"));
  }

  @Test
  public void repository_deleted_removes_it_from_the_repo_cache_and_does_not_unlink_the_course()
      throws Exception {
    Course course =
        Course.builder().id(1L).installationId("12345").orgName("ucsb-cs156-s26").build();
    CachedRepo cached = cachedRepo(7L, course, "proj-gone");
    doReturn(List.of(course)).when(courseRepository).findAllByInstallationId("12345");
    doReturn(Optional.of(cached))
        .when(cachedRepoRepository)
        .findByCourseIdAndGithubRepoId(1L, GITHUB_REPO_ID);

    MvcResult response = postWebhook(repositoryEvent("deleted", "proj-gone"), "repository");

    assertEquals("success", response.getResponse().getContentAsString());
    verify(cachedRepoRepository).delete(cached);
    verify(cachedRepoRepository, never()).save(any());
    verify(courseRepository, never()).findByInstallationId(any());
    verify(courseRepository, never()).save(any());
    assertEquals("12345", course.getInstallationId());
    assertEquals("ucsb-cs156-s26", course.getOrgName());
  }

  @Test
  public void repository_deleted_that_is_not_cached_changes_nothing() throws Exception {
    Course course = Course.builder().id(1L).installationId("12345").build();
    doReturn(List.of(course)).when(courseRepository).findAllByInstallationId("12345");
    doReturn(Optional.empty())
        .when(cachedRepoRepository)
        .findByCourseIdAndGithubRepoId(1L, GITHUB_REPO_ID);

    postWebhook(repositoryEvent("deleted", "proj-gone"), "repository");

    verify(cachedRepoRepository).findByCourseIdAndGithubRepoId(1L, GITHUB_REPO_ID);
    verify(cachedRepoRepository, never()).delete(any());
    verify(cachedRepoRepository, never()).save(any());
  }

  @Test
  public void repository_event_for_an_installation_no_course_is_linked_to_is_ignored()
      throws Exception {
    doReturn(List.of()).when(courseRepository).findAllByInstallationId("12345");

    MvcResult response = postWebhook(repositoryEvent("created", "proj-new"), "repository");

    assertEquals("success", response.getResponse().getContentAsString());
    verify(courseRepository).findAllByInstallationId("12345");
    verifyNoInteractions(cachedRepoRepository);
  }

  @Test
  public void repository_event_with_another_action_is_ignored() throws Exception {
    MvcResult response = postWebhook(repositoryEvent("archived", "proj-old"), "repository");

    assertEquals("success", response.getResponse().getContentAsString());
    verifyNoInteractions(courseRepository, cachedRepoRepository);
  }

  @Test
  public void repository_event_without_a_repository_id_is_ignored() throws Exception {
    String body =
        """
        {
          "action": "created",
          "repository": { "name": "proj-new" },
          "installation": { "id": 12345 }
        }
        """;

    MvcResult response = postWebhook(body, "repository");

    assertEquals("success", response.getResponse().getContentAsString());
    verifyNoInteractions(courseRepository, cachedRepoRepository);
  }

  @Test
  public void repository_event_without_a_repository_name_is_ignored() throws Exception {
    String body =
        """
        {
          "action": "created",
          "repository": { "id": 987654321012 },
          "installation": { "id": 12345 }
        }
        """;

    MvcResult response = postWebhook(body, "repository");

    assertEquals("success", response.getResponse().getContentAsString());
    verifyNoInteractions(courseRepository, cachedRepoRepository);
  }

  @Test
  public void repository_event_without_an_installation_id_is_ignored() throws Exception {
    String body =
        """
        {
          "action": "created",
          "repository": { "id": 987654321012, "name": "proj-new" },
          "installation": {}
        }
        """;

    MvcResult response = postWebhook(body, "repository");

    assertEquals("success", response.getResponse().getContentAsString());
    verifyNoInteractions(courseRepository, cachedRepoRepository);
  }

  @Test
  public void deleted_event_about_a_repository_without_the_event_header_does_not_unlink_the_course()
      throws Exception {
    MvcResult response = postWebhook(repositoryEvent("deleted", "proj-gone"), null);

    assertEquals("success", response.getResponse().getContentAsString());
    verifyNoInteractions(courseRepository, cachedRepoRepository);
  }

  @Test
  public void uninstall_sent_as_an_installation_event_clears_installation_and_orgName()
      throws Exception {
    Course course =
        Course.builder().id(1L).installationId("12345").orgName("ucsb-cs156-s26").build();
    doReturn(Optional.of(course)).when(courseRepository).findByInstallationId("12345");

    String body =
        """
        {
          "action": "deleted",
          "installation": { "id": 12345 },
          "repositories": [ { "id": 987654321012, "name": "proj-courses-s26-01" } ]
        }
        """;

    MvcResult response = postWebhook(body, "installation");

    assertEquals("success", response.getResponse().getContentAsString());
    verify(courseRepository).save(course);
    assertNull(course.getInstallationId());
    assertNull(course.getOrgName());
    verifyNoInteractions(cachedRepoRepository);
  }
}

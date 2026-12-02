package edu.ucsb.cs156.frontiers.entities;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import edu.ucsb.cs156.frontiers.enums.DokkuAdminEmails;
import org.junit.jupiter.api.Test;

public class DokkuTeamAppTests {

  private static DokkuTeamApp app(String appName, String dokkuHost) {
    return DokkuTeamApp.builder()
        .id(5L)
        .team(Team.builder().id(11L).name("f26-01").build())
        .appName(appName)
        .adminEmails(DokkuAdminEmails.NONE)
        .dokkuHost(dokkuHost)
        .build();
  }

  @Test
  public void fullAppHost_is_the_app_name_a_dot_and_the_dokku_host_of_the_team() {
    assertEquals(
        "courses.dokku-01.cs.ucsb.edu", app("courses", "dokku-01.cs.ucsb.edu").getFullAppHost());
    assertEquals(
        "courses-qa.dokku-01.cs.ucsb.edu",
        app("courses-qa", "dokku-01.cs.ucsb.edu").getFullAppHost());
    assertEquals(
        "proj-courses.dokku-16.cs.ucsb.edu",
        app("proj-courses", "dokku-16.cs.ucsb.edu").getFullAppHost());
  }

  @Test
  public void fullAppHost_is_null_when_the_team_has_no_dokku_host() {
    assertNull(app("courses", null).getFullAppHost());
    assertNull(app("courses", null).getDokkuHost());
  }

  @Test
  public void fullAppHost_follows_the_app_name_and_the_host() {
    DokkuTeamApp app = app("courses", "dokku-01.cs.ucsb.edu");
    app.setAppName("dining");
    assertEquals("dining.dokku-01.cs.ucsb.edu", app.getFullAppHost());
    app.setDokkuHost("dokku-02.cs.ucsb.edu");
    assertEquals("dining.dokku-02.cs.ucsb.edu", app.getFullAppHost());
    assertEquals("dokku-02.cs.ucsb.edu", app.getDokkuHost());
  }
}

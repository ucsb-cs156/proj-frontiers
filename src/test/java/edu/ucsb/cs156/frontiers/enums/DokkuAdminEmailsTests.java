package edu.ucsb.cs156.frontiers.enums;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import org.junit.jupiter.api.Test;

public class DokkuAdminEmailsTests {

  @Test
  public void values_are_in_the_order_shown_to_users() {
    assertArrayEquals(
        new DokkuAdminEmails[] {
          DokkuAdminEmails.NONE,
          DokkuAdminEmails.STAFF,
          DokkuAdminEmails.TEAM_AND_STAFF,
          DokkuAdminEmails.ALL
        },
        DokkuAdminEmails.values());
  }

  @Test
  public void labels_are_the_human_readable_forms() {
    assertEquals("None", DokkuAdminEmails.NONE.getLabel());
    assertEquals("Staff", DokkuAdminEmails.STAFF.getLabel());
    assertEquals("Team+Staff", DokkuAdminEmails.TEAM_AND_STAFF.getLabel());
    assertEquals("All", DokkuAdminEmails.ALL.getLabel());
  }

  @Test
  public void each_value_stands_for_its_groups_of_people() {
    // {staff, the members of the app's team, every student of the course}
    assertGroups(DokkuAdminEmails.NONE, false, false, false);
    assertGroups(DokkuAdminEmails.STAFF, true, false, false);
    assertGroups(DokkuAdminEmails.TEAM_AND_STAFF, true, true, false);
    assertGroups(DokkuAdminEmails.ALL, true, true, true);
  }

  private static void assertGroups(
      DokkuAdminEmails value, boolean staff, boolean team, boolean allStudents) {
    assertEquals(staff, value.includesStaff(), value + " staff");
    assertEquals(team, value.includesTeam(), value + " team");
    assertEquals(allStudents, value.includesAllStudents(), value + " all students");
  }

  @Test
  public void fromText_accepts_labels() {
    assertEquals(Optional.of(DokkuAdminEmails.NONE), DokkuAdminEmails.fromText("None"));
    assertEquals(Optional.of(DokkuAdminEmails.STAFF), DokkuAdminEmails.fromText("Staff"));
    assertEquals(
        Optional.of(DokkuAdminEmails.TEAM_AND_STAFF), DokkuAdminEmails.fromText("Team+Staff"));
    assertEquals(Optional.of(DokkuAdminEmails.ALL), DokkuAdminEmails.fromText("All"));
  }

  @Test
  public void fromText_accepts_enum_names() {
    assertEquals(Optional.of(DokkuAdminEmails.NONE), DokkuAdminEmails.fromText("NONE"));
    assertEquals(Optional.of(DokkuAdminEmails.STAFF), DokkuAdminEmails.fromText("STAFF"));
    assertEquals(
        Optional.of(DokkuAdminEmails.TEAM_AND_STAFF), DokkuAdminEmails.fromText("TEAM_AND_STAFF"));
    assertEquals(Optional.of(DokkuAdminEmails.ALL), DokkuAdminEmails.fromText("ALL"));
  }

  @Test
  public void fromText_ignores_case_and_surrounding_whitespace() {
    assertEquals(
        Optional.of(DokkuAdminEmails.TEAM_AND_STAFF), DokkuAdminEmails.fromText("  team+staff "));
    assertEquals(
        Optional.of(DokkuAdminEmails.TEAM_AND_STAFF),
        DokkuAdminEmails.fromText("\tteam_and_staff\n"));
    assertEquals(Optional.of(DokkuAdminEmails.ALL), DokkuAdminEmails.fromText(" all"));
    assertEquals(Optional.of(DokkuAdminEmails.NONE), DokkuAdminEmails.fromText("none "));
    assertEquals(Optional.of(DokkuAdminEmails.STAFF), DokkuAdminEmails.fromText(" sTaFf\t"));
  }

  @Test
  public void fromText_is_empty_for_null_blank_and_unknown_text() {
    assertEquals(Optional.empty(), DokkuAdminEmails.fromText(null));
    assertEquals(Optional.empty(), DokkuAdminEmails.fromText(""));
    assertEquals(Optional.empty(), DokkuAdminEmails.fromText("   "));
    assertEquals(Optional.empty(), DokkuAdminEmails.fromText("Everyone"));
    assertEquals(Optional.empty(), DokkuAdminEmails.fromText("Team + Staff"));
    assertEquals(Optional.empty(), DokkuAdminEmails.fromText("Team"));
    assertEquals(Optional.empty(), DokkuAdminEmails.fromText("Staff+Team"));
    assertEquals(Optional.empty(), DokkuAdminEmails.fromText("Staffs"));
  }

  @Test
  public void json_serialization_uses_the_enum_name() throws Exception {
    ObjectMapper mapper = new ObjectMapper();
    assertEquals("\"TEAM_AND_STAFF\"", mapper.writeValueAsString(DokkuAdminEmails.TEAM_AND_STAFF));
    assertEquals(
        DokkuAdminEmails.TEAM_AND_STAFF,
        mapper.readValue("\"TEAM_AND_STAFF\"", DokkuAdminEmails.class));
    assertEquals("\"STAFF\"", mapper.writeValueAsString(DokkuAdminEmails.STAFF));
    assertEquals(DokkuAdminEmails.STAFF, mapper.readValue("\"STAFF\"", DokkuAdminEmails.class));
  }
}

package edu.ucsb.cs156.frontiers.enums;

import java.util.Optional;

/**
 * The choice of whose emails belong in the {@code ADMIN_EMAILS} config variable of a team's dokku
 * app. Stored and serialized to JSON by enum name; the label is what is shown to people, and what
 * is written to CSV downloads.
 *
 * <p>The values are in the order in which they are shown, from the fewest people to the most.
 *
 * <p>Each value says which groups of people it stands for. The emails themselves are worked out
 * from those groups by {@code DokkuAdminEmailsController}.
 */
public enum DokkuAdminEmails {
  /** No users. Shown as {@code None}. */
  NONE("None", false, false, false),
  /** All staff for the course. Shown as {@code Staff}. */
  STAFF("Staff", true, false, false),
  /** All members of the team and all staff for the course. Shown as {@code Team+Staff}. */
  TEAM_AND_STAFF("Team+Staff", true, true, false),
  /** All staff and students in the entire course. Shown as {@code All}. */
  ALL("All", true, true, true);

  private final String label;
  private final boolean staff;
  private final boolean team;
  private final boolean allStudents;

  DokkuAdminEmails(String label, boolean staff, boolean team, boolean allStudents) {
    this.label = label;
    this.staff = staff;
    this.team = team;
    this.allStudents = allStudents;
  }

  /**
   * Whether the staff of the course are among the people this value stands for.
   *
   * @return true if the staff are included
   */
  public boolean includesStaff() {
    return staff;
  }

  /**
   * Whether the members of the app's team are among the people this value stands for.
   *
   * @return true if the members of the team are included
   */
  public boolean includesTeam() {
    return team;
  }

  /**
   * Whether every student of the course is among the people this value stands for.
   *
   * @return true if all students of the course are included
   */
  public boolean includesAllStudents() {
    return allStudents;
  }

  /**
   * The human readable form of this value, e.g. {@code Team+Staff}.
   *
   * @return the label
   */
  public String getLabel() {
    return label;
  }

  /**
   * Parses text such as a CSV cell. Either the label ({@code Team+Staff}) or the enum name ({@code
   * TEAM_AND_STAFF}) is accepted, ignoring case and surrounding whitespace.
   *
   * @param text the text to parse (may be null)
   * @return the matching value, or empty if the text is null or matches no value
   */
  public static Optional<DokkuAdminEmails> fromText(String text) {
    if (text == null) {
      return Optional.empty();
    }
    String stripped = text.strip();
    for (DokkuAdminEmails value : values()) {
      if (value.label.equalsIgnoreCase(stripped) || value.name().equalsIgnoreCase(stripped)) {
        return Optional.of(value);
      }
    }
    return Optional.empty();
  }
}

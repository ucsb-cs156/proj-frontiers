package edu.ucsb.cs156.frontiers.enums;

import java.util.Optional;

/**
 * The choice of whose emails belong in the {@code ADMIN_EMAILS} config variable of a team's dokku
 * app. Stored and serialized to JSON by enum name; the label is what is shown to people, and what
 * is written to CSV downloads.
 *
 * <p>The values are in the order in which they are shown, from the fewest people to the most.
 *
 * <p>This only records the choice. Nothing in this application yet works out the emails that a
 * choice stands for; scripts that set {@code ADMIN_EMAILS} on each app are to follow.
 */
public enum DokkuAdminEmails {
  /** No users. Shown as {@code None}. */
  NONE("None"),
  /** All staff for the course. Shown as {@code Staff}. */
  STAFF("Staff"),
  /** All members of the team and all staff for the course. Shown as {@code Team+Staff}. */
  TEAM_AND_STAFF("Team+Staff"),
  /** All staff and students in the entire course. Shown as {@code All}. */
  ALL("All");

  private final String label;

  DokkuAdminEmails(String label) {
    this.label = label;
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

package edu.ucsb.cs156.frontiers.entities;

import com.fasterxml.jackson.annotation.JsonIgnore;
import edu.ucsb.cs156.frontiers.enums.DokkuAdminEmails;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;
import org.hibernate.annotations.Formula;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/**
 * A dokku app that belongs to a team, e.g. {@code proj-courses} or {@code proj-courses-qa}. A team
 * may have any number of apps, but an app name appears at most once per team.
 *
 * <p>The row belongs to its team: the foreign key is {@code ON DELETE CASCADE}, so deleting a team
 * (directly, or by deleting its course) removes the team's apps.
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Entity
@Table(
    name = "dokku_team_app",
    uniqueConstraints = {
      @UniqueConstraint(
          name = "UK_DOKKU_TEAM_APP_TEAM_APP_NAME",
          columnNames = {"team_id", "app_name"})
    })
public class DokkuTeamApp {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne
  @JoinColumn(name = "team_id", nullable = false)
  @OnDelete(action = OnDeleteAction.CASCADE)
  @JsonIgnore
  @ToString.Exclude
  private Team team;

  /** The name of the dokku app, e.g. {@code proj-courses}. */
  @Column(name = "app_name", nullable = false)
  private String appName;

  /** Who is listed in the app's {@code ADMIN_EMAILS} config variable. */
  @Enumerated(EnumType.STRING)
  @Column(name = "admin_emails", nullable = false)
  private DokkuAdminEmails adminEmails;

  /**
   * The dokku host of the app's team, e.g. {@code dokku-01.cs.ucsb.edu}, or null if the team has
   * none. This is not a column of this table: it is read from the team's row in {@code
   * dokku_team_host} each time the app is loaded from the database, and it is never written. An app
   * that was just built or saved, and not loaded, has no value here.
   */
  @Formula("(select h.host from dokku_team_host h where h.team_id = team_id)")
  private String dokkuHost;

  /**
   * The host name that the app is served at: the app name, a dot, and the dokku host of the app's
   * team. For example, the app {@code proj-courses-qa} of a team whose dokku host is {@code
   * dokku-01.cs.ucsb.edu} is at {@code proj-courses-qa.dokku-01.cs.ucsb.edu}.
   *
   * @return the full app host, or null if the team has no dokku host
   */
  public String getFullAppHost() {
    return dokkuHost == null ? null : appName + "." + dokkuHost;
  }
}

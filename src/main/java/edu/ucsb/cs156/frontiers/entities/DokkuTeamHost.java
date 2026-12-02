package edu.ucsb.cs156.frontiers.entities;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/**
 * Maps a team to the dokku host that the team deploys to, e.g. {@code dokku-07.cs.ucsb.edu}. A team
 * has at most one dokku host; a team with no row here has no dokku host set.
 *
 * <p>The row belongs to its team: the foreign key is {@code ON DELETE CASCADE}, so deleting a team
 * (directly, or by deleting its course) removes the row.
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Entity
@Table(name = "dokku_team_host")
public class DokkuTeamHost {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @OneToOne
  @JoinColumn(name = "team_id", nullable = false, unique = true)
  @OnDelete(action = OnDeleteAction.CASCADE)
  @JsonIgnore
  @ToString.Exclude
  private Team team;

  /** The host name of the dokku server, e.g. {@code dokku-07.cs.ucsb.edu}. */
  @Column(nullable = false)
  private String host;
}

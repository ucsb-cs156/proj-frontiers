package edu.ucsb.cs156.frontiers.entities;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

/**
 * A team project: a repository in the course's GitHub organization that a team of the course works
 * on, e.g. team {@code s26-01} and repository {@code proj-courses-s26-01}. A team can have any
 * number of projects, but each repository at most once.
 *
 * <p>The row belongs to its team: the foreign key is {@code ON DELETE CASCADE}, so deleting a team
 * (directly, or by deleting its course) removes its projects. The repository on GitHub is never
 * changed or deleted by this application.
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Entity
@Table(name = "team_project")
public class TeamProject {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne
  @JoinColumn(name = "team_id", nullable = false)
  @OnDelete(action = OnDeleteAction.CASCADE)
  @JsonIgnore
  @ToString.Exclude
  private Team team;

  /**
   * The name of the repository, without the organization, e.g. {@code proj-courses-s26-01}, spelled
   * as it is on GitHub.
   */
  @Column(nullable = false)
  private String repoName;
}

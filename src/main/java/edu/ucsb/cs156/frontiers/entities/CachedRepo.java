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
 * A repository of a course's GitHub organization, as last seen on GitHub: a cache, so that
 * repositories can be looked up by name quickly, e.g. to suggest names while a team project is
 * created. It is refreshed by {@code RefreshRepoCacheJob}, and kept up to date between refreshes by
 * GitHub's {@code repository} webhooks ({@code WebhookController}).
 *
 * <p>A repository is identified by its GitHub id, which stays the same when it is renamed. The row
 * belongs to its course: the foreign key is {@code ON DELETE CASCADE}.
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
@Entity
@Table(name = "cached_repo")
public class CachedRepo {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne
  @JoinColumn(name = "course_id", nullable = false)
  @OnDelete(action = OnDeleteAction.CASCADE)
  @JsonIgnore
  @ToString.Exclude
  private Course course;

  /** The repository's id on GitHub. */
  @Column(nullable = false)
  private Long githubRepoId;

  /** The name of the repository, without the organization, spelled as it is on GitHub. */
  @Column(nullable = false)
  private String repoName;
}

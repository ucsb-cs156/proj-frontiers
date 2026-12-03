package edu.ucsb.cs156.frontiers.repositories;

import edu.ucsb.cs156.frontiers.entities.TeamProject;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/** Repository for {@link TeamProject}: the repositories that the teams of a course work on. */
@Repository
public interface TeamProjectRepository extends JpaRepository<TeamProject, Long> {
  /**
   * Finds the projects of every team in a course.
   *
   * @param courseId the id of the course
   * @return the projects, sorted by team name and then by repository name
   */
  List<TeamProject> findByTeamCourseIdOrderByTeamNameAscRepoNameAsc(Long courseId);

  /**
   * Finds the projects of one team.
   *
   * @param teamId the id of the team
   * @return the projects, sorted by repository name
   */
  List<TeamProject> findByTeamIdOrderByRepoNameAsc(Long teamId);

  /**
   * Finds a team's project by the name of its repository. Repository names on GitHub are not case
   * sensitive, so neither is this.
   *
   * @param teamId the id of the team
   * @param repoName the name of the repository
   * @return the project, or empty if the team has no project with that repository
   */
  Optional<TeamProject> findByTeamIdAndRepoNameIgnoreCase(Long teamId, String repoName);
}

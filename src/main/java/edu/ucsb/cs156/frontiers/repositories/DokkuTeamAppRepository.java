package edu.ucsb.cs156.frontiers.repositories;

import edu.ucsb.cs156.frontiers.entities.DokkuTeamApp;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/** Repository for {@link DokkuTeamApp}: the dokku apps that belong to each team. */
@Repository
public interface DokkuTeamAppRepository extends JpaRepository<DokkuTeamApp, Long> {
  /**
   * Finds the dokku apps of every team in a course.
   *
   * @param courseId the id of the course
   * @return the apps, sorted by team name and then by app name
   */
  List<DokkuTeamApp> findByTeamCourseIdOrderByTeamNameAscAppNameAsc(Long courseId);

  /**
   * Finds a team's dokku app by its name.
   *
   * @param teamId the id of the team
   * @param appName the name of the app
   * @return the app, or empty if the team has no app with that name
   */
  Optional<DokkuTeamApp> findByTeamIdAndAppName(Long teamId, String appName);
}

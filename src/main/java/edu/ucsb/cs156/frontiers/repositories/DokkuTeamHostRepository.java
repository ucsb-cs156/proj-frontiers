package edu.ucsb.cs156.frontiers.repositories;

import edu.ucsb.cs156.frontiers.entities.DokkuTeamHost;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/** Repository for {@link DokkuTeamHost}: the dokku host of each team that has one. */
@Repository
public interface DokkuTeamHostRepository extends JpaRepository<DokkuTeamHost, Long> {
  /**
   * Finds the dokku hosts of every team in a course.
   *
   * @param courseId the id of the course
   * @return one entry per team of the course that has a dokku host
   */
  List<DokkuTeamHost> findByTeamCourseId(Long courseId);

  /**
   * Finds the dokku host of a team.
   *
   * @param teamId the id of the team
   * @return the team's dokku host, or empty if it has none
   */
  Optional<DokkuTeamHost> findByTeamId(Long teamId);
}

package edu.ucsb.cs156.frontiers.repositories;

import edu.ucsb.cs156.frontiers.entities.Course;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CourseRepository extends JpaRepository<Course, Long> {

  Optional<Course> findByInstallationId(String installationId);

  /** Every course linked to this installation of the GitHub App, i.e. to its organization. */
  List<Course> findAllByInstallationId(String installationId);

  List<Course> findByInstructorEmail(String instructorEmail);
}

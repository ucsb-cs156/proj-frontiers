package edu.ucsb.cs156.frontiers.repositories;

import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.CourseStaff;
import edu.ucsb.cs156.frontiers.entities.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CourseStaffRepository extends JpaRepository<CourseStaff, Long> {
  /**
   * This method returns a CourseStaff entity with a given email.
   *
   * @param email email address of the course staff
   * @return List of CourseStaff (empty if not found)
   */
  List<CourseStaff> findAllByEmail(String email);

  /** Returns all CourseStaff rows attached to the given user. */
  List<CourseStaff> findAllByUser(User user);

  /**
   * This method returns a list of CourseStaff entities associated with a given course ID.
   *
   * @param courseId ID of the course
   * @return Iterable of CourseStaff (empty if not found)
   */
  public Iterable<CourseStaff> findByCourseId(Long courseId);

  /**
   * This method returns a CourseStaff entity with a given email and course.
   *
   * @param email email address of the course staff
   * @param course the course associated with the course staff
   * @return Optional of CourseStaff (empty if not found)
   */
  Optional<CourseStaff> findByEmailAndCourse(String email, Course course);

  /**
   * Returns whether any CourseStaff with the given email exists on the given course. Unlike
   * findByEmailAndCourse, this is safe when duplicate rows exist.
   *
   * @param email email address of the course staff
   * @param course the course associated with the course staff
   * @return true if at least one matching row exists
   */
  boolean existsByEmailAndCourse(String email, Course course);

  Optional<CourseStaff> findByCourseAndGithubLogin(Course course, String githubLogin);

  /**
   * This method returns whether a course already has a staff member with a given email, ignoring
   * the difference between upper and lower case letters.
   *
   * @param course the course
   * @param email email address to look for
   * @return true if the course has a staff member with that email in any letter case
   */
  boolean existsByCourseAndEmailIgnoreCase(Course course, String email);
}

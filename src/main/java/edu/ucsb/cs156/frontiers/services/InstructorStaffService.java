package edu.ucsb.cs156.frontiers.services;

import edu.ucsb.cs156.frontiers.entities.Course;
import edu.ucsb.cs156.frontiers.entities.CourseStaff;
import edu.ucsb.cs156.frontiers.entities.User;
import edu.ucsb.cs156.frontiers.enums.OrgStatus;
import edu.ucsb.cs156.frontiers.repositories.CourseRepository;
import edu.ucsb.cs156.frontiers.repositories.CourseStaffRepository;
import edu.ucsb.cs156.frontiers.repositories.UserRepository;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/** Keeps the instructor of each course listed as one of that course's staff members. */
@Slf4j
@Service
public class InstructorStaffService {

  private final CourseRepository courseRepository;
  private final CourseStaffRepository courseStaffRepository;
  private final UserRepository userRepository;

  public InstructorStaffService(
      CourseRepository courseRepository,
      CourseStaffRepository courseStaffRepository,
      UserRepository userRepository) {
    this.courseRepository = courseRepository;
    this.courseStaffRepository = courseStaffRepository;
    this.userRepository = userRepository;
  }

  /**
   * Adds the course's instructor as a staff member, unless they already are one (in any letter
   * case). Does nothing for a course without an instructor email.
   */
  public void ensureInstructorIsStaff(Course course) {
    String email = course.getInstructorEmail();
    if (email == null || email.isBlank()) {
      return;
    }
    if (courseStaffRepository.existsByCourseAndEmailIgnoreCase(course, email)) {
      return;
    }
    Optional<User> user = userRepository.findByEmail(email);
    CourseStaff staff =
        CourseStaff.builder()
            .email(email)
            .firstName(user.map(User::getGivenName).orElse(""))
            .lastName(user.map(User::getFamilyName).orElse(""))
            .user(user.orElse(null))
            .course(course)
            .orgStatus(
                course.getInstallationId() != null ? OrgStatus.JOINCOURSE : OrgStatus.PENDING)
            .build();
    courseStaffRepository.save(staff);
  }

  /**
   * Checks every course and fixes any where the instructor is not a staff member. An error on one
   * course is logged, and does not stop the others.
   */
  public void ensureAllInstructorsAreStaff() {
    for (Course course : courseRepository.findAll()) {
      try {
        ensureInstructorIsStaff(course);
      } catch (Exception e) {
        log.error("Error adding instructor as staff for course id {}:", course.getId(), e);
      }
    }
  }
}

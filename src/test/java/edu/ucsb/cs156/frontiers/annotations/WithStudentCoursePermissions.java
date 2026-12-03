package edu.ucsb.cs156.frontiers.annotations;

import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import org.springframework.security.test.context.support.WithMockUser;

/**
 * This annotation interacts with the mock CourseSecurity annotation. It adds authorities that tell
 * the CourseSecurity annotation used in testing that the user is a student on the roster of the
 * course being accessed, but cannot manage it. It should be used on methods that have the
 * <i>@PreAuthorize("@CourseSecurity.hasCourseMemberPermissions")</i>. This should not be combined
 * with <i>@WithMockUser</i>.
 */
@Retention(RetentionPolicy.RUNTIME)
@WithMockUser(authorities = {"COURSE_MEMBER_PERMISSIONS", "ROLE_USER"})
public @interface WithStudentCoursePermissions {}

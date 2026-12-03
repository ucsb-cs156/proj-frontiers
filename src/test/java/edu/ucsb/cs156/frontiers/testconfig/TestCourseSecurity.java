package edu.ucsb.cs156.frontiers.testconfig;

import org.springframework.boot.test.context.TestComponent;
import org.springframework.security.access.expression.method.MethodSecurityExpressionOperations;
import org.springframework.security.access.prepost.PreAuthorize;

@TestComponent("CourseSecurity")
public class TestCourseSecurity {
  @PreAuthorize(
      "((hasRole('ROLE_INSTRUCTOR') || hasRole('ROLE_USER')) && hasAuthority('COURSE_PERMISSIONS'))|| hasRole('ROLE_ADMIN')")
  public Boolean hasManagePermissions(
      MethodSecurityExpressionOperations operations, Long courseId) {
    return true;
  }

  @PreAuthorize(
      "(hasRole('ROLE_INSTRUCTOR') && hasAuthority('COURSE_PERMISSIONS'))|| hasRole('ROLE_ADMIN')")
  public Boolean hasInstructorPermissions(
      MethodSecurityExpressionOperations operations, Long courseId) {
    return true;
  }

  @PreAuthorize(
      "((hasRole('ROLE_INSTRUCTOR') || hasRole('ROLE_USER')) && (hasAuthority('COURSE_PERMISSIONS') || hasAuthority('COURSE_MEMBER_PERMISSIONS')))|| hasRole('ROLE_ADMIN')")
  public Boolean hasCourseMemberPermissions(
      MethodSecurityExpressionOperations operations, Long courseId) {
    return true;
  }

  @PreAuthorize(
      "((hasRole('ROLE_INSTRUCTOR') || hasRole('ROLE_USER')) && hasAuthority('COURSE_PERMISSIONS'))|| hasRole('ROLE_ADMIN')")
  public Boolean hasRosterStudentManagementPermissions(
      MethodSecurityExpressionOperations operations, Long rosterStudentId) {
    return true;
  }

  @PreAuthorize(
      "((hasRole('ROLE_INSTRUCTOR') || hasRole('ROLE_USER')) && hasAuthority('COURSE_PERMISSIONS'))|| hasRole('ROLE_ADMIN')")
  public Boolean hasDownloadPermissions(
      MethodSecurityExpressionOperations operations, Long downloadRequestId) {
    return true;
  }
}

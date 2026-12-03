import { useBackend } from "main/utils/useBackend";

// Words whose branding does not follow plain title case.
const SPECIAL_CASE_WORDS = {
  edudora: "EduDora",
  catme: "CATME",
};

export function titleCaseFromOption(option) {
  return option
    .toLowerCase()
    .split("_")
    .map(
      (word) =>
        SPECIAL_CASE_WORDS[word] ??
        word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(" ");
}

export function courseOptionsQueryKey(courseId) {
  return `/api/course/options/?courseId=${courseId}`;
}

/**
 * Fetch the map of course options (e.g. { TRANSLATE_SECTIONS: true, ... })
 * for a course. All callers share the same query key, so toggling an option
 * anywhere (e.g. on the Settings tab) refreshes every consumer.
 *
 * @param courseId id of the course
 * @param options extra react-query options (e.g. { enabled: false })
 */
export function useCourseOptions(courseId, options = {}) {
  return useBackend(
    [courseOptionsQueryKey(courseId)],
    {
      // Stryker disable next-line StringLiteral : GET and "" are equivalent
      method: "GET",
      url: "/api/course/options",
      params: { courseId },
    },
    {},
    false,
    options,
  );
}

export function studentCourseOptionsQueryKey(courseId) {
  return `/api/course/options/student?courseId=${courseId}`;
}

/**
 * Fetch the course options that the students of a course may read (e.g.
 * { TRACK_TEAM_PROJECTS: true }). Anyone on the course's roster can read
 * these, as well as its staff and instructor. Errors are not shown, since a
 * course page simply shows no option-dependent tabs when these cannot be read.
 *
 * @param courseId id of the course
 */
export function useStudentCourseOptions(courseId) {
  return useBackend(
    [studentCourseOptionsQueryKey(courseId)],
    {
      // Stryker disable next-line StringLiteral : GET and "" are equivalent
      method: "GET",
      url: "/api/course/options/student",
      params: { courseId },
    },
    {},
    true,
  );
}

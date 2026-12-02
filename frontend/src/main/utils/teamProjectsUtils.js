import { toast } from "react-toastify";

/**
 * Query key, and URL, of the list of a course's team projects.
 */
export function teamProjectsQueryKey(courseId) {
  return `/api/teamprojects?courseId=${courseId}`;
}

/**
 * Query key, and URL, of the teams of a course. TeamsTabComponent loads the
 * same list under the same key, so the two share it.
 */
export function courseTeamsQueryKey(courseId) {
  return `/api/teams/all?courseId=${courseId}`;
}

/**
 * URL of the CSV download of a course's team projects.
 */
export function teamProjectsCsvUrl(courseId) {
  return `/api/teamprojects/csv?courseId=${courseId}`;
}

/**
 * Where the Set up Team Projects card of a course keeps, in local storage,
 * whether it was left open.
 */
export function setUpTeamProjectsCardStorageKey(courseId) {
  return `frontiers.teamProjects.${courseId}.setUpCard`;
}

/**
 * Query key, and URL, of the current user's teams in a course, each with its
 * projects; what a student sees on their Team Projects tab.
 */
export function studentTeamProjectsQueryKey(courseId) {
  return `/api/teamprojects/student?courseId=${courseId}`;
}

/**
 * Where the card of one of a student's teams keeps, in local storage, whether
 * it was left open.
 */
export function studentTeamCardStorageKey(courseId, teamId) {
  return `frontiers.studentTeamProjects.${courseId}.${teamId}.card`;
}

/**
 * GitHub repository names are 1 to 100 letters, digits, hyphens, underscores
 * and periods, and are not "." or "..". The backend applies the same rule.
 */
export const REPO_NAME_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;

export const REPO_NAME_RULES =
  "Use at most 100 letters, digits, hyphens, underscores and periods.";

export function isValidRepoName(repoName) {
  return (
    REPO_NAME_PATTERN.test(repoName) && repoName !== "." && repoName !== ".."
  );
}

/**
 * The team projects whose team or repository contains the search text,
 * ignoring case and the spaces around the search text. An empty search
 * keeps every project.
 */
export function filterTeamProjects(teamProjects, search) {
  const term = search.trim().toLowerCase();
  return teamProjects.filter(
    (project) =>
      project.teamName.toLowerCase().includes(term) ||
      project.repoName.toLowerCase().includes(term),
  );
}

/**
 * The message to show for a failed team project request: the explanation
 * the backend sent, if it sent one, and otherwise the error itself.
 */
export function teamProjectErrorMessage(error) {
  return error.response?.data?.message ?? `${error}`;
}

/**
 * onError handler for creating a team project. A 409 from the backend means
 * that the team already has that repository as a project.
 */
export function onTeamProjectMutationError(error) {
  if (error.response?.status === 409) {
    toast("That team already has that repository as a project.");
  } else {
    toast(teamProjectErrorMessage(error));
  }
}

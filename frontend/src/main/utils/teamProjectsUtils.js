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
 * Query key of the statistics of the projects of one of the current user's
 * teams, as on the Team Project Dashboard.
 */
export function studentTeamDashboardQueryKey(courseId, teamId) {
  return [
    `/api/teamprojects/student/dashboard?courseId=${courseId}&teamId=${teamId}`,
  ];
}

/**
 * Where the card of one of a student's teams keeps, in local storage, whether
 * it was left open.
 */
export function studentTeamCardStorageKey(courseId, teamId) {
  return `frontiers.studentTeamProjects.${courseId}.${teamId}.card`;
}

/**
 * Query key of the Team Project Dashboard of a course. It starts with the key
 * of the list of team projects, so that creating, deleting or uploading team
 * projects, which invalidate that key, also invalidate the dashboard: React
 * Query invalidates every query whose key starts with the given one.
 */
export function teamProjectDashboardQueryKey(courseId) {
  return [teamProjectsQueryKey(courseId), "dashboard"];
}

/**
 * Where the Team Project Dashboard card of a course keeps, in local storage,
 * whether it was left open.
 */
export function teamProjectDashboardCardStorageKey(courseId) {
  return `frontiers.teamProjects.${courseId}.dashboardCard`;
}

/**
 * The link, from a course page, to a team on its Teams tab, which opens the
 * team, scrolls to it and highlights it.
 */
export function teamsTabLink(teamId) {
  return `?tab=teams&team=${teamId}`;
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

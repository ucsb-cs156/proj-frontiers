import { toast } from "react-toastify";

/**
 * Query key for the (global) list of dokku account translations. The list
 * itself is not per-course, but it is always fetched from a course's Dokku
 * tab, which passes the courseId for authorization.
 */
export function dokkuTranslationsQueryKey(courseId) {
  return `/api/dokku/translations?courseId=${courseId}`;
}

/**
 * URL of the dokku_users_list.csv download for a course.
 */
export function dokkuUsersListUrl(courseId) {
  return `/api/dokku/dokku_users_list?courseId=${courseId}`;
}

/**
 * Shared onError handler for dokku account translation create/update
 * mutations. A 409 from the backend means that email already has a
 * translation.
 */
export function onDokkuTranslationMutationError(error) {
  if (error.response.status === 409) {
    toast("A dokku account translation for that email already exists.");
  } else {
    toast(`${error}`);
  }
}

/**
 * Query key for a course's dokku users list header (the extra lines placed at
 * the start of dokku_users_list.csv).
 */
export function dokkuUsersListHeaderQueryKey(courseId) {
  return `/api/dokku/users_list_header?courseId=${courseId}`;
}

/**
 * Query key for a course's dokku hosts: one row per team of the course, with
 * the dokku host assigned to that team (an empty string if it has none).
 */
export function dokkuTeamHostsQueryKey(courseId) {
  return `/api/dokku/hosts?courseId=${courseId}`;
}

/**
 * Query key for a course's dokku team apps: one row per dokku app of a team.
 */
export function dokkuTeamAppsQueryKey(courseId) {
  return `/api/dokku/teamapps?courseId=${courseId}`;
}

/**
 * URL of the CSV download of a course's dokku team apps.
 */
export function dokkuTeamAppsCsvUrl(courseId) {
  return `/api/dokku/teamapps/csv?courseId=${courseId}`;
}

/**
 * The choices for the ADMIN_EMAILS setting of a dokku team app: the value the
 * backend stores, and the label shown for it. In the order shown, from the
 * fewest people to the most:
 *
 *   None        no users
 *   Staff       all staff for the course
 *   Team+Staff  all members of the team and all staff for the course
 *   All         all staff and students in the entire course
 */
export const DOKKU_ADMIN_EMAILS_OPTIONS = [
  { value: "NONE", label: "None" },
  { value: "STAFF", label: "Staff" },
  { value: "TEAM_AND_STAFF", label: "Team+Staff" },
  { value: "ALL", label: "All" },
];

/**
 * Dokku app names are lowercase letters, digits, hyphens and periods, and
 * start with a letter or digit. The backend applies the same rule.
 */
export const DOKKU_APP_NAME_PATTERN = /^[a-z0-9][a-z0-9.-]*$/;

/**
 * The message to show for a failed dokku request: the explanation the backend
 * sent, if it sent one, and otherwise the error itself.
 */
export function dokkuErrorMessage(error) {
  return error.response?.data?.message ?? `${error}`;
}

/**
 * Shared onError handler for dokku team app create/update mutations. A 409
 * from the backend means that team already has an app with that name.
 */
export function onDokkuTeamAppMutationError(error) {
  if (error.response?.status === 409) {
    toast("That team already has a dokku app with that name.");
  } else {
    toast(dokkuErrorMessage(error));
  }
}

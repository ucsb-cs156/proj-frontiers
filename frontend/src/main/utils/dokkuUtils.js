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
 * Query key for a course's dokku admin emails: one row per dokku team app,
 * with the dokku host of its team, its full app host (the app name, a dot and
 * the dokku host) and the emails that its ADMIN_EMAILS choice stands for.
 */
export function dokkuAdminEmailsQueryKey(courseId) {
  return `/api/dokku/adminemails?courseId=${courseId}`;
}

/**
 * The dokku team apps whose full app host matches a regular expression. The
 * expression matches anywhere in the host name unless it is anchored with ^
 * and $; an empty expression matches every app. An app whose team has no
 * dokku host has no full app host, and never matches.
 *
 * Returns { matches, error }: the matching apps, and null or, when the
 * expression is not a valid regular expression, the reason.
 */
export function matchDokkuAppHosts(apps, expression) {
  let regularExpression;
  try {
    regularExpression = new RegExp(expression);
  } catch (error) {
    return { matches: [], error: error.message };
  }
  return {
    matches: apps.filter(
      (app) => app.fullAppHost && regularExpression.test(app.fullAppHost),
    ),
    error: null,
  };
}

/**
 * An email that can stand in a shell command as it is, without quotes. The
 * commands of the ADMIN_EMAILS script are read by two shells, the one that
 * runs ssh and the one on the dokku host, so an email with any other
 * character (a quote, a space, a semicolon) is left out of the script.
 */
export const DOKKU_SCRIPT_SAFE_EMAIL_PATTERN =
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+$/;

/**
 * The script that sets ADMIN_EMAILS on each of the given dokku team apps: one
 * line per app, in the form
 *
 *   ssh <dokku host> dokku config:set <app name> ADMIN_EMAILS=<emails> --no-restart
 *
 * with the emails separated by commas. With build, --no-restart is left out,
 * so that dokku rebuilds and restarts the app with the new value.
 *
 * Returns { script, skipped }: the script, and one { fullAppHost, email }
 * for each email that was left out because it is not safe in a shell command.
 */
export function dokkuAdminEmailsScript(apps, build) {
  const noRestart = build ? "" : " --no-restart";
  const skipped = [];
  const lines = apps.map((app) => {
    const emails = app.emails.filter((email) => {
      const safe = DOKKU_SCRIPT_SAFE_EMAIL_PATTERN.test(email);
      if (!safe) {
        skipped.push({ fullAppHost: app.fullAppHost, email });
      }
      return safe;
    });
    return `ssh ${app.dokkuHost} dokku config:set ${app.appName} ADMIN_EMAILS=${emails.join(",")}${noRestart}`;
  });
  return { script: lines.join("\n"), skipped };
}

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

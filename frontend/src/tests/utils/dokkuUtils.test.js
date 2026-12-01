import { beforeEach, describe, expect, test, vi } from "vitest";
import { toast } from "react-toastify";
import {
  DOKKU_ADMIN_EMAILS_OPTIONS,
  DOKKU_APP_NAME_PATTERN,
  DOKKU_SCRIPT_SAFE_EMAIL_PATTERN,
  dokkuAdminEmailsQueryKey,
  dokkuAdminEmailsScript,
  dokkuErrorMessage,
  dokkuTeamAppsCsvUrl,
  dokkuTeamAppsQueryKey,
  dokkuTeamHostsQueryKey,
  dokkuTranslationsQueryKey,
  dokkuUsersListHeaderQueryKey,
  dokkuUsersListUrl,
  matchDokkuAppHosts,
  onDokkuTeamAppMutationError,
  onDokkuTranslationMutationError,
} from "main/utils/dokkuUtils";
import { dokkuAdminEmailsFixtures } from "fixtures/dokkuAdminEmailsFixtures";

vi.mock("react-toastify", async (importOriginal) => {
  const mockToast = vi.fn();
  return {
    ...(await importOriginal()),
    toast: mockToast,
  };
});

describe("dokkuUtils tests", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("dokkuTranslationsQueryKey includes the course id", () => {
    expect(dokkuTranslationsQueryKey(7)).toBe(
      "/api/dokku/translations?courseId=7",
    );
    expect(dokkuTranslationsQueryKey("12")).toBe(
      "/api/dokku/translations?courseId=12",
    );
  });

  test("dokkuUsersListHeaderQueryKey includes the course id", () => {
    expect(dokkuUsersListHeaderQueryKey(7)).toBe(
      "/api/dokku/users_list_header?courseId=7",
    );
    expect(dokkuUsersListHeaderQueryKey("12")).toBe(
      "/api/dokku/users_list_header?courseId=12",
    );
  });

  test("dokkuUsersListUrl includes the course id", () => {
    expect(dokkuUsersListUrl(7)).toBe("/api/dokku/dokku_users_list?courseId=7");
    expect(dokkuUsersListUrl("12")).toBe(
      "/api/dokku/dokku_users_list?courseId=12",
    );
  });

  test("onDokkuTranslationMutationError toasts the duplicate message on 409", () => {
    onDokkuTranslationMutationError({ response: { status: 409 } });
    expect(toast).toHaveBeenCalledWith(
      "A dokku account translation for that email already exists.",
    );
  });

  test("onDokkuTranslationMutationError toasts the error otherwise", () => {
    const error = new Error("Request failed with status code 500");
    error.response = { status: 500 };
    onDokkuTranslationMutationError(error);
    expect(toast).toHaveBeenCalledWith(
      "Error: Request failed with status code 500",
    );
  });

  test("dokkuTeamHostsQueryKey includes the course id", () => {
    expect(dokkuTeamHostsQueryKey(7)).toBe("/api/dokku/hosts?courseId=7");
    expect(dokkuTeamHostsQueryKey("12")).toBe("/api/dokku/hosts?courseId=12");
  });

  test("dokkuTeamAppsQueryKey includes the course id", () => {
    expect(dokkuTeamAppsQueryKey(7)).toBe("/api/dokku/teamapps?courseId=7");
    expect(dokkuTeamAppsQueryKey("12")).toBe("/api/dokku/teamapps?courseId=12");
  });

  test("dokkuTeamAppsCsvUrl includes the course id", () => {
    expect(dokkuTeamAppsCsvUrl(7)).toBe("/api/dokku/teamapps/csv?courseId=7");
    expect(dokkuTeamAppsCsvUrl("12")).toBe(
      "/api/dokku/teamapps/csv?courseId=12",
    );
  });

  test("DOKKU_ADMIN_EMAILS_OPTIONS lists the four choices in order", () => {
    expect(DOKKU_ADMIN_EMAILS_OPTIONS).toEqual([
      { value: "NONE", label: "None" },
      { value: "STAFF", label: "Staff" },
      { value: "TEAM_AND_STAFF", label: "Team+Staff" },
      { value: "ALL", label: "All" },
    ]);
  });

  test("DOKKU_APP_NAME_PATTERN accepts dokku app names", () => {
    const names = [
      "proj-courses",
      "proj-courses-s26-07-qa",
      "my.app-2",
      "7up",
      "a",
    ];
    expect(names.filter((name) => DOKKU_APP_NAME_PATTERN.test(name))).toEqual(
      names,
    );
  });

  test("DOKKU_APP_NAME_PATTERN rejects names dokku would not accept", () => {
    const names = [
      "",
      "Proj",
      "Aproj",
      "projA",
      "-proj",
      ".proj",
      "proj_courses",
      "proj courses",
      "proj/courses",
      "proj!",
    ];
    expect(names.filter((name) => DOKKU_APP_NAME_PATTERN.test(name))).toEqual(
      [],
    );
  });

  test("dokkuErrorMessage is the message the backend sent, if there is one", () => {
    const error = new Error("Request failed with status code 400");
    error.response = {
      status: 400,
      data: { type: "IllegalArgumentException", message: "bad host name" },
    };
    expect(dokkuErrorMessage(error)).toBe("bad host name");
  });

  test("dokkuErrorMessage is the error itself when the backend sent no message", () => {
    const withEmptyBody = new Error("Request failed with status code 500");
    withEmptyBody.response = { status: 500, data: "" };
    expect(dokkuErrorMessage(withEmptyBody)).toBe(
      "Error: Request failed with status code 500",
    );

    const withNoBody = new Error("Request failed with status code 502");
    withNoBody.response = { status: 502 };
    expect(dokkuErrorMessage(withNoBody)).toBe(
      "Error: Request failed with status code 502",
    );
  });

  test("dokkuErrorMessage is the error itself when there was no response", () => {
    expect(dokkuErrorMessage(new Error("Network Error"))).toBe(
      "Error: Network Error",
    );
  });

  test("onDokkuTeamAppMutationError toasts the duplicate message on 409", () => {
    onDokkuTeamAppMutationError({
      response: { status: 409, data: { message: "ignored" } },
    });
    expect(toast).toHaveBeenCalledWith(
      "That team already has a dokku app with that name.",
    );
    expect(toast).toHaveBeenCalledTimes(1);
  });

  test("onDokkuTeamAppMutationError toasts the backend's message otherwise", () => {
    const error = new Error("Request failed with status code 400");
    error.response = {
      status: 400,
      data: { message: 'Dokku app name "Bad_Name" is not valid' },
    };
    onDokkuTeamAppMutationError(error);
    expect(toast).toHaveBeenCalledWith(
      'Dokku app name "Bad_Name" is not valid',
    );
    expect(toast).toHaveBeenCalledTimes(1);
  });

  test("onDokkuTeamAppMutationError toasts the error when there was no response", () => {
    onDokkuTeamAppMutationError(new Error("Network Error"));
    expect(toast).toHaveBeenCalledWith("Error: Network Error");
    expect(toast).toHaveBeenCalledTimes(1);
  });

  test("dokkuAdminEmailsQueryKey includes the course id", () => {
    expect(dokkuAdminEmailsQueryKey(7)).toBe(
      "/api/dokku/adminemails?courseId=7",
    );
    expect(dokkuAdminEmailsQueryKey("12")).toBe(
      "/api/dokku/adminemails?courseId=12",
    );
  });

  describe("matchDokkuAppHosts", () => {
    const apps = dokkuAdminEmailsFixtures.fourApps;
    const hostsOf = (result) => result.matches.map((app) => app.fullAppHost);

    test("an empty expression matches every app that has a full app host", () => {
      const result = matchDokkuAppHosts(apps, "");
      expect(hostsOf(result)).toEqual([
        "proj-courses.dokku-01.cs.ucsb.edu",
        "proj-courses-qa.dokku-01.cs.ucsb.edu",
        "proj-dining.dokku-02.cs.ucsb.edu",
      ]);
      expect(result.error).toBeNull();
      // the matches are the apps themselves, not copies of their names
      expect(result.matches[0]).toBe(apps[0]);
    });

    test("an expression matches anywhere in the host unless it is anchored", () => {
      expect(hostsOf(matchDokkuAppHosts(apps, "courses"))).toEqual([
        "proj-courses.dokku-01.cs.ucsb.edu",
        "proj-courses-qa.dokku-01.cs.ucsb.edu",
      ]);
      expect(hostsOf(matchDokkuAppHosts(apps, "dokku-02"))).toEqual([
        "proj-dining.dokku-02.cs.ucsb.edu",
      ]);
      expect(hostsOf(matchDokkuAppHosts(apps, "^proj-courses\\."))).toEqual([
        "proj-courses.dokku-01.cs.ucsb.edu",
      ]);
      expect(hostsOf(matchDokkuAppHosts(apps, "-qa\\.dokku-\\d+"))).toEqual([
        "proj-courses-qa.dokku-01.cs.ucsb.edu",
      ]);
      expect(hostsOf(matchDokkuAppHosts(apps, "^courses"))).toEqual([]);
      expect(matchDokkuAppHosts(apps, "^courses").error).toBeNull();
    });

    test("an expression is case sensitive", () => {
      expect(hostsOf(matchDokkuAppHosts(apps, "PROJ"))).toEqual([]);
    });

    test("an app whose team has no dokku host never matches", () => {
      expect(hostsOf(matchDokkuAppHosts(apps, "happycows"))).toEqual([]);
      expect(hostsOf(matchDokkuAppHosts(apps, "null"))).toEqual([]);
      // "null" would match, if a missing host were turned into text
      expect(
        hostsOf(
          matchDokkuAppHosts(
            [{ fullAppHost: null }, { fullAppHost: undefined }],
            "",
          ),
        ),
      ).toEqual([]);
    });

    test("an expression that is not valid gives its error and no matches", () => {
      const result = matchDokkuAppHosts(apps, "proj-(courses");
      expect(result.matches).toEqual([]);
      expect(result.error).toBe(
        "Invalid regular expression: /proj-(courses/: Unterminated group",
      );
      expect(matchDokkuAppHosts(apps, "[a-").error).toMatch(
        /^Invalid regular expression: /,
      );
    });

    test("no apps, no matches", () => {
      expect(matchDokkuAppHosts([], "proj")).toEqual({
        matches: [],
        error: null,
      });
    });
  });

  test("DOKKU_SCRIPT_SAFE_EMAIL_PATTERN accepts ordinary emails", () => {
    const emails = [
      "cgaucho@ucsb.edu",
      "Chris.Gaucho@UCSB.EDU",
      "c_gaucho-2+dokku%x@cs.ucsb.edu",
      "a@b",
      "A@B",
      "7@7",
      ".@.",
      "_@-",
      "%@a",
      "+@a",
      "-@a",
      "ab@cd",
    ];
    expect(
      emails.filter((email) => DOKKU_SCRIPT_SAFE_EMAIL_PATTERN.test(email)),
    ).toEqual(emails);
  });

  test("DOKKU_SCRIPT_SAFE_EMAIL_PATTERN rejects what is not safe in a command", () => {
    const emails = [
      "",
      "cgaucho",
      "@ucsb.edu",
      "cgaucho@",
      "o'brien@ucsb.edu",
      "two words@ucsb.edu",
      "cgaucho@ucsb.edu; rm -rf /",
      "$(whoami)@ucsb.edu",
      "cgaucho@ucsb.edu\nssh evil",
      " cgaucho@ucsb.edu",
      "cgaucho@ucsb.edu ",
      "a@b@c",
      "cgaucho@ucsb_edu",
      "cgaucho@ucsb+edu",
      "cgaucho@ucsb%edu",
      '"cgaucho"@ucsb.edu',
      "c`id`@ucsb.edu",
      "c|d@ucsb.edu",
      "c&d@ucsb.edu",
      "c>d@ucsb.edu",
      "c*@ucsb.edu",
      "c\\d@ucsb.edu",
    ];
    expect(
      emails.filter((email) => DOKKU_SCRIPT_SAFE_EMAIL_PATTERN.test(email)),
    ).toEqual([]);
  });

  describe("dokkuAdminEmailsScript", () => {
    const apps = dokkuAdminEmailsFixtures.fourApps.slice(0, 3);

    test("writes one command per app, ending in --no-restart", () => {
      expect(dokkuAdminEmailsScript(apps, false)).toEqual({
        script:
          "ssh dokku-01.cs.ucsb.edu dokku config:set proj-courses ADMIN_EMAILS=staff1@ucsb.edu,staff2@ucsb.edu,student1@ucsb.edu,student2@ucsb.edu --no-restart\n" +
          "ssh dokku-01.cs.ucsb.edu dokku config:set proj-courses-qa ADMIN_EMAILS=staff1@ucsb.edu,staff2@ucsb.edu,student1@ucsb.edu,student2@ucsb.edu,student3@ucsb.edu --no-restart\n" +
          "ssh dokku-02.cs.ucsb.edu dokku config:set proj-dining ADMIN_EMAILS= --no-restart",
        skipped: [],
      });
    });

    test("with build, the commands do not end in --no-restart, or in a space", () => {
      expect(dokkuAdminEmailsScript(apps, true)).toEqual({
        script:
          "ssh dokku-01.cs.ucsb.edu dokku config:set proj-courses ADMIN_EMAILS=staff1@ucsb.edu,staff2@ucsb.edu,student1@ucsb.edu,student2@ucsb.edu\n" +
          "ssh dokku-01.cs.ucsb.edu dokku config:set proj-courses-qa ADMIN_EMAILS=staff1@ucsb.edu,staff2@ucsb.edu,student1@ucsb.edu,student2@ucsb.edu,student3@ucsb.edu\n" +
          "ssh dokku-02.cs.ucsb.edu dokku config:set proj-dining ADMIN_EMAILS=",
        skipped: [],
      });
    });

    test("leaves out, and reports, emails that are not safe in a command", () => {
      expect(
        dokkuAdminEmailsScript(
          dokkuAdminEmailsFixtures.oneAppWithUnsafeEmails,
          false,
        ),
      ).toEqual({
        script:
          "ssh dokku-04.cs.ucsb.edu dokku config:set proj-frontiers ADMIN_EMAILS=staff1@ucsb.edu --no-restart",
        skipped: [
          {
            fullAppHost: "proj-frontiers.dokku-04.cs.ucsb.edu",
            email: "o'brien@ucsb.edu",
          },
          {
            fullAppHost: "proj-frontiers.dokku-04.cs.ucsb.edu",
            email: "two words@ucsb.edu",
          },
        ],
      });
    });

    test("no apps, an empty script", () => {
      expect(dokkuAdminEmailsScript([], false)).toEqual({
        script: "",
        skipped: [],
      });
    });
  });
});

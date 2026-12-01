import { beforeEach, describe, expect, test, vi } from "vitest";
import { toast } from "react-toastify";
import {
  DOKKU_ADMIN_EMAILS_OPTIONS,
  DOKKU_APP_NAME_PATTERN,
  dokkuErrorMessage,
  dokkuTeamAppsCsvUrl,
  dokkuTeamAppsQueryKey,
  dokkuTeamHostsQueryKey,
  dokkuTranslationsQueryKey,
  dokkuUsersListHeaderQueryKey,
  dokkuUsersListUrl,
  onDokkuTeamAppMutationError,
  onDokkuTranslationMutationError,
} from "main/utils/dokkuUtils";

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
});

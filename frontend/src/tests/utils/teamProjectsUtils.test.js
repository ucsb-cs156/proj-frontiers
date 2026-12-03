import { beforeEach, describe, expect, test, vi } from "vitest";
import { toast } from "react-toastify";

import {
  REPO_NAME_PATTERN,
  REPO_NAME_RULES,
  courseTeamsQueryKey,
  filterTeamProjects,
  isValidRepoName,
  onTeamProjectMutationError,
  setUpTeamProjectsCardStorageKey,
  studentTeamCardStorageKey,
  studentTeamDashboardQueryKey,
  teamProjectDashboardCardStorageKey,
  teamProjectDashboardQueryKey,
  teamsTabLink,
  studentTeamProjectsQueryKey,
  teamProjectErrorMessage,
  teamProjectsCsvUrl,
  teamProjectsQueryKey,
} from "main/utils/teamProjectsUtils";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";

vi.mock("react-toastify", async (importOriginal) => ({
  ...(await importOriginal()),
  toast: vi.fn(),
}));

describe("teamProjectsUtils tests", () => {
  beforeEach(() => {
    vi.mocked(toast).mockClear();
  });

  test("query keys, URLs and the storage key", () => {
    expect(teamProjectsQueryKey(7)).toBe("/api/teamprojects?courseId=7");
    expect(courseTeamsQueryKey(7)).toBe("/api/teams/all?courseId=7");
    expect(teamProjectsCsvUrl(7)).toBe("/api/teamprojects/csv?courseId=7");
    expect(setUpTeamProjectsCardStorageKey(7)).toBe(
      "frontiers.teamProjects.7.setUpCard",
    );
    expect(studentTeamProjectsQueryKey(7)).toBe(
      "/api/teamprojects/student?courseId=7",
    );
    expect(studentTeamCardStorageKey(7, 11)).toBe(
      "frontiers.studentTeamProjects.7.11.card",
    );
    expect(teamProjectDashboardQueryKey(7)).toEqual([
      "/api/teamprojects?courseId=7",
      "dashboard",
    ]);
    expect(teamProjectDashboardCardStorageKey(7)).toBe(
      "frontiers.teamProjects.7.dashboardCard",
    );
    expect(teamsTabLink(12)).toBe("?tab=teams&team=12");
    expect(studentTeamDashboardQueryKey(7, 11)).toEqual([
      "/api/teamprojects/student/dashboard?courseId=7&teamId=11",
    ]);
  });

  test("repository names follow GitHub's rules", () => {
    expect(REPO_NAME_PATTERN.source).toBe("^[A-Za-z0-9._-]{1,100}$");
    expect(REPO_NAME_RULES).toBe(
      "Use at most 100 letters, digits, hyphens, underscores and periods.",
    );
    expect(isValidRepoName("proj-courses_s26.01")).toBe(true);
    expect(isValidRepoName("A")).toBe(true);
    expect(isValidRepoName("a".repeat(100))).toBe(true);
    expect(isValidRepoName(".github")).toBe(true);
    expect(isValidRepoName("...")).toBe(true);
    expect(isValidRepoName("a".repeat(101))).toBe(false);
    expect(isValidRepoName("")).toBe(false);
    expect(isValidRepoName(".")).toBe(false);
    expect(isValidRepoName("..")).toBe(false);
    expect(isValidRepoName("proj courses")).toBe(false);
    expect(isValidRepoName("org/proj")).toBe(false);
    expect(isValidRepoName("x proj-courses")).toBe(false);
    expect(isValidRepoName("proj-courses x")).toBe(false);
  });

  describe("filterTeamProjects", () => {
    const projects = teamProjectsFixtures.threeProjects;
    const repos = (list) => list.map((p) => p.repoName);

    test("an empty or blank search keeps every project", () => {
      expect(filterTeamProjects(projects, "")).toEqual(projects);
      expect(filterTeamProjects(projects, "   ")).toEqual(projects);
    });

    test("matches the team name, ignoring case and surrounding spaces", () => {
      expect(repos(filterTeamProjects(projects, " S26-02 "))).toEqual([
        "proj-dining-s26-02",
      ]);
      // a team name that the repository name does not contain
      const alpha = [{ ...projects[0], teamName: "Team-Alpha" }];
      expect(filterTeamProjects(alpha, "alpha")).toEqual(alpha);
      expect(filterTeamProjects(alpha, "ALPHA")).toEqual(alpha);
    });

    test("matches the repository name, ignoring case", () => {
      expect(repos(filterTeamProjects(projects, "ORGANIC"))).toEqual([
        "proj-organic-s26-01",
      ]);
    });

    test("matches either", () => {
      expect(repos(filterTeamProjects(projects, "s26-01"))).toEqual([
        "proj-courses-s26-01",
        "proj-organic-s26-01",
      ]);
      expect(filterTeamProjects(projects, "nothing")).toEqual([]);
    });
  });

  test("teamProjectErrorMessage gives the backend's message, or the error", () => {
    expect(
      teamProjectErrorMessage({
        response: { data: { message: "Repository x was not found" } },
      }),
    ).toBe("Repository x was not found");
    expect(
      teamProjectErrorMessage(
        Object.assign(new Error("Request failed with status code 502"), {
          response: { status: 502 },
        }),
      ),
    ).toBe("Error: Request failed with status code 502");
    expect(teamProjectErrorMessage(new Error("Network Error"))).toBe(
      "Error: Network Error",
    );
  });

  test("onTeamProjectMutationError explains a 409, and otherwise shows the backend's message", () => {
    onTeamProjectMutationError({ response: { status: 409, data: {} } });
    expect(toast).toHaveBeenCalledWith(
      "That team already has that repository as a project.",
    );

    onTeamProjectMutationError({
      response: { status: 400, data: { message: "Team s26-01 can only read" } },
    });
    expect(toast).toHaveBeenLastCalledWith("Team s26-01 can only read");

    onTeamProjectMutationError(new Error("Network Error"));
    expect(toast).toHaveBeenLastCalledWith("Error: Network Error");
  });
});

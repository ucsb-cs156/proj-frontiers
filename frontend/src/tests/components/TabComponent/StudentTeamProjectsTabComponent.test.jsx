import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { beforeEach, describe, expect, test, vi } from "vitest";

import StudentTeamProjectsTabComponent from "main/components/TabComponent/StudentTeamProjectsTabComponent";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";
import * as useBackendModule from "main/utils/useBackend";

const mockToast = vi.fn();
vi.mock("react-toastify", async (importOriginal) => ({
  ...(await importOriginal()),
  toast: (x) => mockToast(x),
}));

const useBackendSpy = vi.spyOn(useBackendModule, "useBackend");
const axiosMock = new AxiosMockAdapter(axios);
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});
const tabId = "TestPrefix-team-projects-tab-component";

const renderTab = () =>
  render(
    <QueryClientProvider client={queryClient}>
      <StudentTeamProjectsTabComponent courseId={7} testIdPrefix="TestPrefix" />
    </QueryClientProvider>,
  );

describe("StudentTeamProjectsTabComponent tests", () => {
  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    mockToast.mockClear();
    useBackendSpy.mockClear();
    window.localStorage.clear();
  });

  test("says it is loading until the student's teams arrive, then shows a card for each", async () => {
    axiosMock
      .onGet("/api/teamprojects/student")
      .reply(200, teamProjectsFixtures.studentTeams);
    renderTab();

    expect(screen.getByTestId(`${tabId}-loading`)).toHaveTextContent(
      "Loading your teams...",
    );
    expect(screen.queryByTestId(`${tabId}-no-teams`)).not.toBeInTheDocument();

    expect(
      await screen.findByRole("button", { name: "Team s26-01" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId(tabId)).toContainElement(
      screen.getByTestId("TestPrefix-team-11-card"),
    );
    expect(screen.getByTestId("TestPrefix-team-14-card")).toBeInTheDocument();
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Team s26-01", "Team s26-pair-07"]);
    expect(screen.getByTestId(`${tabId}-text`)).toHaveTextContent(
      "The repositories that your teams work on, with statistics from GitHub. Open a team to see them; each repository opens on GitHub. Team code reviews are reviews by members of the team. Points are the sum of the labels, colored #FBCA04 and named with a whole number, on merged pull requests. Click + on a repository to see the numbers of each member of the team; your own row says (me).",
    );
    expect(screen.queryByTestId(`${tabId}-loading`)).not.toBeInTheDocument();
    expect(screen.queryByTestId(`${tabId}-no-teams`)).not.toBeInTheDocument();

    // each card is remembered on its own, for this course
    screen.getByRole("button", { name: "Team s26-01" }).click();
    await waitFor(() =>
      expect(
        window.localStorage.getItem("frontiers.studentTeamProjects.7.11.card"),
      ).toBe("true"),
    );

    expect(useBackendSpy).toHaveBeenCalledWith(
      ["/api/teamprojects/student?courseId=7"],
      {
        method: "GET",
        url: "/api/teamprojects/student",
        params: { courseId: 7 },
      },
      null,
    );
    expect(axiosMock.history.get[0].params).toEqual({ courseId: 7 });
  });

  test("says so when the student is on no team", async () => {
    axiosMock.onGet("/api/teamprojects/student").reply(200, []);
    renderTab();

    expect(await screen.findByTestId(`${tabId}-no-teams`)).toHaveTextContent(
      "You are not on a team in this course yet, so you have no team projects.",
    );
    expect(screen.queryByTestId(`${tabId}-text`)).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  test("an error loading the teams is shown", async () => {
    axiosMock.onGet("/api/teamprojects/student").reply(500);
    renderTab();

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        "Error communicating with backend via GET on /api/teamprojects/student",
      ),
    );
    expect(screen.getByTestId(`${tabId}-loading`)).toBeInTheDocument();
  });
});

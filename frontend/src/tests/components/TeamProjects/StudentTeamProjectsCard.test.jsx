import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, test } from "vitest";

import StudentTeamProjectsCard from "main/components/TeamProjects/StudentTeamProjectsCard";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";

const axiosMock = new AxiosMockAdapter(axios);

const [teamWithProjects, teamWithoutProjects] =
  teamProjectsFixtures.studentTeams;
// the statistics of team s26-01's two projects
const teamRows = teamProjectsFixtures.dashboardRows.slice(0, 2);
const testId = "Prefix";
const storageKey = "frontiers.studentTeamProjects.7.11.card";

describe("StudentTeamProjectsCard tests", () => {
  let queryClient;

  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    window.localStorage.clear();
    queryClient = new QueryClient();
  });

  const renderCard = (team, props = { testIdPrefix: testId }) =>
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <StudentTeamProjectsCard courseId={7} team={team} {...props} />
        </MemoryRouter>
      </QueryClientProvider>,
    );

  const toggle = (name = "Team s26-01") => screen.getByRole("button", { name });

  test("is a card named after the team, closed at first, that remembers when it is opened", () => {
    renderCard(teamWithProjects);

    expect(screen.getByTestId(`${testId}-card`)).toHaveAttribute(
      "class",
      "mt-3 card",
    );
    expect(toggle()).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggle());

    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(window.localStorage.getItem(storageKey)).toBe("true");
  });

  test("asks GitHub for the team's statistics only once it is opened", async () => {
    axiosMock.onGet("/api/teamprojects/student/dashboard").reply(200, teamRows);
    renderCard(teamWithProjects);

    // give any query a chance to start
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(axiosMock.history.get.length).toBe(0);

    fireEvent.click(toggle());

    await screen.findByTestId(`${testId}-table`);
    expect(axiosMock.history.get.length).toBe(1);
    expect(axiosMock.history.get[0].params).toEqual({
      courseId: 7,
      teamId: 11,
    });
    expect(
      queryClient.getQueryData([
        "/api/teamprojects/student/dashboard?courseId=7&teamId=11",
      ]),
    ).toEqual(teamRows);
  });

  test("starts out open, and loads, when it was left open", async () => {
    window.localStorage.setItem(storageKey, "true");
    axiosMock.onGet("/api/teamprojects/student/dashboard").reply(200, teamRows);

    renderCard(teamWithProjects);

    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    await screen.findByTestId(`${testId}-table`);
  });

  test("shows the team's projects with the dashboard's statistics, but no Team column", async () => {
    axiosMock.onGet("/api/teamprojects/student/dashboard").reply(200, teamRows);
    renderCard(teamWithProjects);
    fireEvent.click(toggle());
    await screen.findByTestId(`${testId}-table`);

    const headers = screen
      .getAllByRole("columnheader")
      .map((header) => header.textContent);
    expect(headers).toEqual([
      "Repo",
      "Main branch CI/CD status",
      "Open PRs",
      "Merged PRs",
      "Team code reviews",
      "Points",
    ]);
    const link = screen.getByTestId(
      `${testId}-table-cell-row-0-col-repoName-link`,
    );
    expect(link).toHaveTextContent("proj-courses-s26-01");
    expect(link).toHaveAttribute(
      "href",
      "https://github.com/ucsb-cs156-s26/proj-courses-s26-01",
    );
    expect(
      screen.getByTestId(`${testId}-table-cell-row-0-col-ciStatus-status`),
    ).toHaveTextContent("Success");
    expect(
      screen.getByTestId(`${testId}-table-cell-row-1-col-points`),
    ).toHaveTextContent(/^5$/);
    expect(screen.getByTestId(`${testId}-refresh-button`)).toBeInTheDocument();
    // the tab explains the statistics once, rather than each card
    expect(screen.queryByTestId(`${testId}-text`)).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-no-projects`),
    ).not.toBeInTheDocument();
  });

  test("says so when the team's projects were deleted since the page was loaded", async () => {
    axiosMock.onGet("/api/teamprojects/student/dashboard").reply(200, []);
    renderCard(teamWithProjects);
    fireEvent.click(toggle());

    expect(await screen.findByTestId(`${testId}-empty`)).toHaveTextContent(
      /^This team has no projects yet\.$/,
    );
  });

  test("says so, without asking GitHub, when the team has no projects", async () => {
    renderCard(teamWithoutProjects);
    fireEvent.click(toggle("Team s26-pair-07"));

    const noProjects = screen.getByTestId(`${testId}-no-projects`);
    expect(noProjects).toHaveTextContent(/^This team has no projects yet\.$/);
    expect(noProjects).toHaveClass("card-text");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(axiosMock.history.get.length).toBe(0);
    expect(screen.queryByTestId(`${testId}-loading`)).not.toBeInTheDocument();
  });

  test("has a default test id prefix", async () => {
    window.localStorage.setItem(storageKey, "true");
    axiosMock.onGet("/api/teamprojects/student/dashboard").reply(200, teamRows);

    renderCard(teamWithProjects, {});

    expect(
      screen.getByTestId("StudentTeamProjectsCard-card"),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByTestId(
          "StudentTeamProjectsCard-table-cell-row-0-col-repoName-link",
        ),
      ).toBeInTheDocument(),
    );
  });
});

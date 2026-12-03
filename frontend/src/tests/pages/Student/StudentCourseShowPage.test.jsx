import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import StudentCourseShowPage from "main/pages/Student/StudentCourseShowPage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import coursesFixtures from "fixtures/coursesFixtures";
import { teamsFixtures } from "fixtures/TeamsFixtures";

import { apiCurrentUserFixtures } from "fixtures/currentUserFixtures";
import { systemInfoFixtures } from "fixtures/systemInfoFixtures";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { afterEach, expect, vi } from "vitest";
import * as useBackendModule from "main/utils/useBackend";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";

const axiosMock = new AxiosMockAdapter(axios);
const queryClient = new QueryClient();
const useBackendSpy = vi.spyOn(useBackendModule, "useBackend");

describe("StudentCourseShowPage tests", () => {
  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    axiosMock
      .onGet("/api/currentUser")
      .reply(200, apiCurrentUserFixtures.userOnly);
    axiosMock
      .onGet("/api/systemInfo")
      .reply(200, systemInfoFixtures.showingNeither);
  });

  afterEach(() => {
    useBackendSpy.mockClear();
  });

  test("renders loading message", async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={["/student/courses/1"]}>
          <Routes>
            <Route
              path="/student/courses/:id"
              element={<StudentCourseShowPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(
      screen.getByTestId("StudentCourseShowPage-loading"),
    ).toHaveTextContent("Course: Loading...");
  });

  test("renders course header and my teams tab", async () => {
    axiosMock.onGet("/api/courses/1").reply(200, {
      ...coursesFixtures.oneCourseWithEachStatus[0],
      id: 1,
    });
    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={["/student/courses/1"]}>
          <Routes>
            <Route
              path="/student/courses/:id"
              element={<StudentCourseShowPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("StudentCourseShowPage-title"),
      ).toHaveTextContent("CMPSC 156");
    });

    expect(screen.getByText("Spring 2025")).toBeInTheDocument();
    expect(screen.getByText("My Teams")).toHaveAttribute(
      "data-rr-ui-event-key",
      "teams",
    );
    expect(screen.getByRole("tab", { name: "My Teams" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.queryByText("Placeholder")).not.toBeInTheDocument();
    expect(
      screen.queryByText("More features coming soon"),
    ).not.toBeInTheDocument();
    expect(await screen.findByText("team1")).toBeInTheDocument();
    expect(screen.getByText("team2")).toBeInTheDocument();
    expect(screen.queryByText("Roster Student ID")).not.toBeInTheDocument();
    expect(screen.getAllByText("GitHub ID")[0]).toBeInTheDocument();
    expect(screen.queryByText("GitHub Login")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("StudentCourseShowPage-post-button"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("StudentCourseShowPage-csv-button"),
    ).not.toBeInTheDocument();
    expect(useBackendSpy).toHaveBeenCalledWith(
      ["/api/courses/1"],
      { method: "GET", url: "/api/courses/1" },
      null,
      true,
    );
    expect(useBackendSpy).toHaveBeenCalledWith(
      ["/api/teams/all?courseId=1"],
      { method: "GET", url: "/api/teams/all?courseId=1" },
      [],
      true,
    );
  });
  describe("Team Projects tab", () => {
    const setupCourse1 = (studentOptionsReply) => {
      axiosMock.onGet("/api/courses/1").reply(200, {
        ...coursesFixtures.oneCourseWithEachStatus[0],
        id: 1,
      });
      axiosMock
        .onGet("/api/teams/all?courseId=1")
        .reply(200, teamsFixtures.teams);
      axiosMock
        .onGet("/api/course/options/student")
        .reply(...studentOptionsReply);
    };

    const renderPage = () =>
      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={["/student/courses/1"]}>
            <Routes>
              <Route
                path="/student/courses/:id"
                element={<StudentCourseShowPage />}
              />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>,
      );

    const waitForOptions = async () => {
      await waitFor(() =>
        expect(
          axiosMock.history.get.some(
            (request) => request.url === "/api/course/options/student",
          ),
        ).toBe(true),
      );
      await waitFor(() =>
        expect(
          queryClient.getQueryState(["/api/course/options/student?courseId=1"])
            ?.status,
        ).not.toBe("pending"),
      );
    };

    test("is shown after My Teams when the TRACK_TEAM_PROJECTS option is on, and reads only the options students may read", async () => {
      setupCourse1([200, { TRACK_TEAM_PROJECTS: true }]);
      axiosMock
        .onGet("/api/teamprojects/student")
        .reply(200, teamProjectsFixtures.studentTeams);

      renderPage();

      const tab = await screen.findByRole("tab", { name: "Team Projects" });
      expect(tab).toHaveAttribute("data-rr-ui-event-key", "team-projects");
      expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual([
        "My Teams",
        "Team Projects",
      ]);
      // My Teams is still the tab shown first
      expect(screen.getByRole("tab", { name: "My Teams" })).toHaveAttribute(
        "aria-selected",
        "true",
      );

      fireEvent.click(tab);
      expect(tab).toHaveAttribute("aria-selected", "true");
      const component = screen.getByTestId(
        "StudentCourseShowPage-team-projects-tab-component",
      );
      expect(component.parentElement).toHaveClass("pt-2");
      expect(
        await screen.findByRole("button", { name: "Team s26-01" }),
      ).toBeInTheDocument();
      expect(component).toContainElement(
        screen.getByTestId("StudentCourseShowPage-team-11-card"),
      );

      expect(useBackendSpy).toHaveBeenCalledWith(
        ["/api/course/options/student?courseId=1"],
        {
          method: "GET",
          url: "/api/course/options/student",
          params: { courseId: "1" },
        },
        {},
        true,
      );
      const optionsRequests = axiosMock.history.get.filter((request) =>
        request.url.startsWith("/api/course/options"),
      );
      expect(optionsRequests.map((request) => request.url)).toEqual([
        "/api/course/options/student",
      ]);
      expect(optionsRequests[0].params).toEqual({ courseId: "1" });
    });

    test("is hidden when the TRACK_TEAM_PROJECTS option is off", async () => {
      setupCourse1([200, { TRACK_TEAM_PROJECTS: false }]);

      renderPage();

      await waitForOptions();
      expect(screen.getByRole("tab", { name: "My Teams" })).toBeInTheDocument();
      expect(
        screen.queryByRole("tab", { name: "Team Projects" }),
      ).not.toBeInTheDocument();
    });

    test("is hidden when the TRACK_TEAM_PROJECTS option is not strictly true", async () => {
      setupCourse1([200, { TRACK_TEAM_PROJECTS: "unexpected" }]);

      renderPage();

      await waitForOptions();
      expect(
        queryClient.getQueryData(["/api/course/options/student?courseId=1"]),
      ).toEqual({ TRACK_TEAM_PROJECTS: "unexpected" });
      expect(
        screen.queryByRole("tab", { name: "Team Projects" }),
      ).not.toBeInTheDocument();
    });

    test("is hidden, and the page still works, when the options cannot be read", async () => {
      setupCourse1([403]);

      renderPage();

      await waitForOptions();
      expect(screen.getByRole("tab", { name: "My Teams" })).toBeInTheDocument();
      expect(
        screen.queryByRole("tab", { name: "Team Projects" }),
      ).not.toBeInTheDocument();
    });
  });
});

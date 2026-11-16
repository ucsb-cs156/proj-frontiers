import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { teamsFixtures, loadTeamResultFixtures } from "fixtures/TeamsFixtures";
import AxiosMockAdapter from "axios-mock-adapter";
import axios from "axios";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import userEvent from "@testing-library/user-event";
import { currentUserFixtures } from "fixtures/currentUserFixtures";
import { describe, expect, test, vi } from "vitest";
import { toast } from "react-toastify";
import TeamsTabComponent from "main/components/TabComponent/TeamsTabComponent";
import { MemoryRouter } from "react-router";

const axiosMock = new AxiosMockAdapter(axios);
const queryClient = new QueryClient();
const testId = "InstructorCourseShowPage";

vi.mock("react-toastify", async (importOriginal) => {
  const mockToast = vi.fn();
  mockToast.error = vi.fn();
  return {
    ...(await importOriginal()),
    toast: mockToast,
  };
});

const ArbitraryTestQueryComponent = () => {
  const _arbitraryQuery = useQuery({
    queryKey: ["arbitraryQuery"],
    queryFn: () => "banana",
  });
  return <></>;
};

describe("TeamTabComponent tests", () => {
  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    vi.resetAllMocks();
  });

  test("Table Renders and expected content appears", async () => {
    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    render(
      <QueryClientProvider client={queryClient}>
        <TeamsTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("team1")).toBeInTheDocument();
    });

    expect(
      screen.getByTestId(`${testId}-teams-tab-component`),
    ).toBeInTheDocument();

    expect(screen.getByTestId(`${testId}-search`)).toBeInTheDocument();
    expect(screen.getByTestId(`${testId}-post-button`)).toBeInTheDocument();
    expect(screen.getByTestId(`${testId}-csv-button`)).toBeInTheDocument();

    expect(
      screen.getByTestId(`${testId}-teams-table-accordion`),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId(`${testId}-teams-table-3-delete-button`),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId(`${testId}-teams-table-4-delete-button`),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId(`${testId}-teams-table-3-members-table`),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId(`${testId}-teams-table-4-members-table`),
    ).toBeInTheDocument();

    expect(screen.queryByText("Cancel")).not.toBeInTheDocument();
    expect(screen.queryByTestId(`TeamsForm-cancel`)).not.toBeInTheDocument();
  });

  test("opens, scrolls to and highlights the team it is given", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    render(
      <QueryClientProvider client={queryClient}>
        <TeamsTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
          highlightedTeamId="4"
        />
      </QueryClientProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId(`${testId}-teams-table-4-item`)).toHaveClass(
        "border-warning",
      ),
    );
    expect(
      screen.getByTestId(`${testId}-teams-table-4-name`).closest("button"),
    ).toHaveAttribute("aria-expanded", "true");
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
    delete Element.prototype.scrollIntoView;
  });

  test("student view shows only current user's teams with no instructor controls", async () => {
    const studentTeams = [
      ...teamsFixtures.teams,
      {
        id: 10,
        name: "team-without-current-student",
        teamMembers: [
          {
            id: 20,
            rosterStudent: {
              id: 30,
              firstName: "Other",
              lastName: "Student",
              email: "other@example.org",
              githubLogin: "other-student",
              user: { id: 999 },
            },
          },
        ],
      },
    ];

    axiosMock.onGet("/api/teams/all?courseId=1").reply(200, studentTeams);

    render(
      <QueryClientProvider client={queryClient}>
        <TeamsTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.userOnly}
          instructorView={false}
        />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("team1")).toBeInTheDocument();
    expect(screen.getByText("team2")).toBeInTheDocument();
    expect(
      screen.queryByText("team-without-current-student"),
    ).not.toBeInTheDocument();

    expect(screen.getByRole("button", { name: /team1/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: /team1/ }));
    expect(screen.getByRole("button", { name: /team1/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByRole("button", { name: /team2/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    expect(screen.queryByTestId(`${testId}-search`)).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-post-button`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-csv-button`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-push-teams-button`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-pull-teams-button`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-teams-table-3-add-member-button`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-teams-table-3-delete-button`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(
        `${testId}-teams-table-3-cell-row-0-col-Remove-button`,
      ),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Roster Student ID")).not.toBeInTheDocument();
    expect(screen.getAllByText("First Name")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Last Name")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Email")[0]).toBeInTheDocument();
    expect(screen.getAllByText("GitHub ID")[0]).toBeInTheDocument();
    expect(screen.getAllByText("26347897")[0]).toBeInTheDocument();
    expect(screen.queryByText("GitHub Login")).not.toBeInTheDocument();
    expect(
      axiosMock.history.get.some((request) =>
        request.url.includes("/api/rosterstudents/course/1"),
      ),
    ).toBe(false);
  });

  test("student view matches teams by user id or email and ignores missing members", async () => {
    const studentUser = {
      loggedIn: true,
      root: {
        user: {
          id: 200,
          email: "student@example.edu",
          githubLogin: "student-gh",
          githubId: 999,
        },
        rolesList: ["ROLE_USER"],
      },
    };
    const studentTeams = [
      {
        id: 20,
        name: "email-team",
        teamMembers: [
          {
            id: 200,
            rosterStudent: {
              firstName: "Email",
              lastName: "Match",
              email: "student@example.edu",
              githubId: 100,
              githubLogin: "other-gh",
              user: null,
            },
          },
        ],
      },
      {
        id: 21,
        name: "user-id-team",
        teamMembers: [
          {
            id: 201,
            rosterStudent: {
              firstName: "User",
              lastName: "Match",
              email: "user-id@example.edu",
              githubId: 101,
              githubLogin: "other-gh",
              user: { id: 200 },
            },
          },
        ],
      },
      { id: 23, name: "no-members-team" },
      {
        id: 24,
        name: "missing-roster-student-team",
        teamMembers: [{ id: 203, rosterStudent: null }],
      },
    ];

    axiosMock.onGet("/api/teams/all?courseId=1").reply(200, studentTeams);

    render(
      <QueryClientProvider client={queryClient}>
        <TeamsTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={studentUser}
          instructorView={false}
        />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("email-team")).toBeInTheDocument();
    expect(screen.getByText("user-id-team")).toBeInTheDocument();
    expect(screen.queryByText("no-members-team")).not.toBeInTheDocument();
    expect(
      screen.queryByText("missing-roster-student-team"),
    ).not.toBeInTheDocument();
  });

  test("Cancel button is not rendered when not editing", async () => {
    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <TeamsTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    const openModal = await screen.findByTestId(`${testId}-post-button`);
    fireEvent.click(openModal);
    await screen.findByLabelText("Team Name");

    expect(screen.queryByText("Cancel")).not.toBeInTheDocument();
    expect(screen.queryByTestId(`TeamsForm-cancel`)).not.toBeInTheDocument();
  });
  test("Uploads valid CSV with no errors and clears search filter", async () => {
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });
    const invalidateQueriesSpy = vi.spyOn(
      queryClientSpecific,
      "invalidateQueries",
    );
    const file = new File(["there"], "egrades.csv", { type: "text/csv" });

    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    axiosMock.onPost("/api/teams/upload/csv").reply(200, {
      created: 5,
      existing: 0,
    });

    const user = userEvent.setup();
    render(
      <QueryClientProvider client={queryClientSpecific}>
        <ArbitraryTestQueryComponent />
        <TeamsTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );
    const openModal = await screen.findByTestId(`${testId}-csv-button`);

    const arbitraryUpdateCount = queryClientSpecific.getQueryState([
      "arbitraryQuery",
    ]).dataUpdateCount;

    const updateTeamCount = queryClientSpecific.getQueryState([
      "/api/teams/all?courseId=1",
    ]).dataUpdateCount;

    // Get the search input and set a search term
    const searchInput = screen.getByTestId("InstructorCourseShowPage-search");
    fireEvent.change(searchInput, { target: { value: "test search" } });
    expect(searchInput.value).toBe("test search");

    fireEvent.click(openModal);
    expect(screen.getByTestId(`${testId}-csv-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );

    const upload = await screen.findByTestId("TeamsCSVUploadForm-upload");
    const submitButton = screen.getByTestId("TeamsCSVUploadForm-submit");
    await user.upload(upload, file);
    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(axiosMock.history.post[0].params).toEqual({
        courseId: 1,
      });
    });
    expect(axiosMock.history.post[0].data.get("file")).toEqual(file);
    expect(
      queryClientSpecific.getQueryState(["arbitraryQuery"]).dataUpdateCount,
    ).toBe(arbitraryUpdateCount);
    expect(
      queryClientSpecific.getQueryState(["/api/teams/all?courseId=1"])
        .dataUpdateCount,
    ).toEqual(updateTeamCount + 1);
    // the Teams column on the Students tab comes from the roster query
    await waitFor(() => {
      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: ["/api/teams/all?courseId=1"],
      });
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: ["/api/rosterstudents/course/1"],
    });

    // Verify that the CSV modal closes
    await waitFor(() => {
      expect(
        screen.queryByTestId(`${testId}-csv-modal`),
      ).not.toBeInTheDocument();
    });

    // Verify that success modal appears
    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-success-post-csv-team-modal`),
      ).toBeInTheDocument();
    });

    const successModal = screen.getByTestId(
      `${testId}-success-post-csv-team-modal`,
    );
    expect(successModal).toHaveTextContent("CSV Import Successful");
    expect(successModal).toHaveTextContent(
      "New members: 5, Existing members: 0",
    );
    expect(successModal).toHaveClass("modal-dialog modal-dialog-centered");

    // Close the success modal
    let closeButton = await screen.findByRole("button", { name: "Close" });
    fireEvent.click(closeButton);
    await waitFor(() => {
      expect(
        screen.queryByTestId(`${testId}-success-post-csv-team-modal`),
      ).not.toBeInTheDocument();
    });
    // Verify that the search filter is cleared
    await waitFor(() => {
      expect(searchInput.value).toBe("");
    });
  });
  test("Uploads valid CSV with some rejected members and clears search filter", async () => {
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });
    const file = new File(["there"], "egrades.csv", { type: "text/csv" });

    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    axiosMock.onPost("/api/teams/upload/csv").reply(409, {
      created: 5,
      existing: 0,
      rejected: ["user@ucsb.edu", "user2@ucsb.edu"],
    });

    const user = userEvent.setup();
    render(
      <QueryClientProvider client={queryClientSpecific}>
        <ArbitraryTestQueryComponent />
        <TeamsTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );
    const openModal = await screen.findByTestId(`${testId}-csv-button`);

    const arbitraryUpdateCount = queryClientSpecific.getQueryState([
      "arbitraryQuery",
    ]).dataUpdateCount;

    const updateTeamCount = queryClientSpecific.getQueryState([
      "/api/teams/all?courseId=1",
    ]).dataUpdateCount;

    // Get the search input and set a search term
    const searchInput = screen.getByTestId("InstructorCourseShowPage-search");
    fireEvent.change(searchInput, { target: { value: "test search" } });
    expect(searchInput.value).toBe("test search");

    fireEvent.click(openModal);
    expect(screen.getByTestId(`${testId}-csv-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );

    const upload = await screen.findByTestId("TeamsCSVUploadForm-upload");
    const submitButton = screen.getByTestId("TeamsCSVUploadForm-submit");
    await user.upload(upload, file);
    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(axiosMock.history.post[0].params).toEqual({
        courseId: 1,
      });
    });
    expect(axiosMock.history.post[0].data.get("file")).toEqual(file);
    expect(
      queryClientSpecific.getQueryState(["arbitraryQuery"]).dataUpdateCount,
    ).toBe(arbitraryUpdateCount);
    expect(
      queryClientSpecific.getQueryState(["/api/teams/all?courseId=1"])
        .dataUpdateCount,
    ).toEqual(updateTeamCount + 1);

    // Verify that the CSV modal closes
    await waitFor(() => {
      expect(
        screen.queryByTestId(`${testId}-csv-modal`),
      ).not.toBeInTheDocument();
    });

    // Verify that error modal appears
    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-partial-success-post-csv-team-modal`),
      ).toBeInTheDocument();
    });

    const responseModal = screen.getByTestId(
      `${testId}-partial-success-post-csv-team-modal`,
    );
    expect(responseModal).toHaveTextContent("CSV Import Completed with Errors");
    expect(responseModal).toHaveTextContent(
      'CSV Import Complete with Rejected Members (Error 409). Rejected Students: [ "user@ucsb.edu", "user2@ucsb.edu" ], Existing Students: 0, New Students: 5',
    );
    expect(responseModal).toHaveClass("modal-dialog modal-dialog-centered");

    // Close the success modal
    let closeButton = await screen.findByRole("button", { name: "Close" });
    fireEvent.click(closeButton);
    await waitFor(() => {
      expect(
        screen.queryByTestId(`${testId}-partial-success-post-csv-team-modal`),
      ).not.toBeInTheDocument();
    });

    // Verify that the search filter is cleared
    await waitFor(() => {
      expect(searchInput.value).toBe("");
    });
  });
  test("Returns correct modal for invalid CSV format and clears search filter", async () => {
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });
    const file = new File(["there"], "egrades.csv", { type: "text/csv" });

    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    axiosMock.onPost("/api/teams/upload/csv").reply(400, {});

    const user = userEvent.setup();
    render(
      <QueryClientProvider client={queryClientSpecific}>
        <ArbitraryTestQueryComponent />
        <TeamsTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );
    const openModal = await screen.findByTestId(`${testId}-csv-button`);

    // Get the search input and set a search term
    const searchInput = screen.getByTestId("InstructorCourseShowPage-search");
    fireEvent.change(searchInput, { target: { value: "test search" } });
    expect(searchInput.value).toBe("test search");

    fireEvent.click(openModal);
    expect(screen.getByTestId(`${testId}-csv-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );

    const upload = await screen.findByTestId("TeamsCSVUploadForm-upload");
    const submitButton = screen.getByTestId("TeamsCSVUploadForm-submit");
    await user.upload(upload, file);
    fireEvent.click(submitButton);

    // Verify that the CSV modal closes
    await waitFor(() => {
      expect(
        screen.queryByTestId(`${testId}-csv-modal`),
      ).not.toBeInTheDocument();
    });

    // Verify that error modal appears
    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-error-post-csv-team-modal`),
      ).toBeInTheDocument();
    });

    const responseModal = screen.getByTestId(
      `${testId}-error-post-csv-team-modal`,
    );
    expect(responseModal).toHaveTextContent("CSV Import Unsuccessful");
    expect(responseModal).toHaveTextContent(
      "Upload failed (Error 400). Please ensure your CSV follows one of the formats documented in the 'Help' section.",
    );

    // Close the success modal
    let closeButton = await screen.findByRole("button", { name: "Close" });
    fireEvent.click(closeButton);
    await waitFor(() => {
      expect(
        screen.queryByTestId(`${testId}-error-post-csv-team-modal`),
      ).not.toBeInTheDocument();
    });

    // Verify that the search filter is cleared
    await waitFor(() => {
      expect(searchInput.value).toBe("");
    });
  });
  test("Returns correct error modal for CSV when unexpected error occurs and clears search filter", async () => {
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });
    const file = new File(["there"], "egrades.csv", { type: "text/csv" });

    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    axiosMock.onPost("/api/teams/upload/csv").reply(500);

    const user = userEvent.setup();
    render(
      <QueryClientProvider client={queryClientSpecific}>
        <ArbitraryTestQueryComponent />
        <TeamsTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );
    const openModal = await screen.findByTestId(`${testId}-csv-button`);

    // Get the search input and set a search term
    const searchInput = screen.getByTestId("InstructorCourseShowPage-search");
    fireEvent.change(searchInput, { target: { value: "test search" } });
    expect(searchInput.value).toBe("test search");

    fireEvent.click(openModal);
    expect(screen.getByTestId(`${testId}-csv-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );

    const upload = await screen.findByTestId("TeamsCSVUploadForm-upload");
    const submitButton = screen.getByTestId("TeamsCSVUploadForm-submit");
    await user.upload(upload, file);
    fireEvent.click(submitButton);

    // Verify that the CSV modal closes
    await waitFor(() => {
      expect(
        screen.queryByTestId(`${testId}-csv-modal`),
      ).not.toBeInTheDocument();
    });

    // Verify that error modal appears
    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-error-post-csv-team-modal`),
      ).toBeInTheDocument();
    });

    const responseModal = screen.getByTestId(
      `${testId}-error-post-csv-team-modal`,
    );
    expect(responseModal).toHaveTextContent("CSV Import Unsuccessful");
    expect(responseModal).toHaveTextContent(
      "500 error occurred while processing the CSV file.",
    );

    expect(responseModal).toHaveClass("modal-dialog modal-dialog-centered");

    // Close the success modal
    let closeButton = await screen.findByRole("button", { name: "Close" });
    fireEvent.click(closeButton);
    await waitFor(() => {
      expect(
        screen.queryByTestId(`${testId}-error-post-csv-team-modal`),
      ).not.toBeInTheDocument();
    });

    // Verify that the search filter is cleared
    await waitFor(() => {
      expect(searchInput.value).toBe("");
    });
  });
  test("TeamsForm submit works and clears search filter", async () => {
    const addGithubTeamSuccessMessage =
      "Add team to Github job successfully started.";

    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });
    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    axiosMock.onPost("/api/teams/post").reply(200, { name: "team5" });
    axiosMock
      .onPost("/api/jobs/launch/addTeamToGithub")
      .reply(200, { addGithubTeamSuccessMessage });

    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClientSpecific}>
          <ArbitraryTestQueryComponent />
          <TeamsTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    expect(
      screen.getByTestId(`${testId}-teams-tab-component`),
    ).toBeInTheDocument();

    //Great time to check initial values
    expect(
      queryClientSpecific.getQueryData(["/api/teams/all?courseId=1"]),
    ).toStrictEqual([]);

    const openModal = await screen.findByTestId(`${testId}-post-button`);
    const arbitraryUpdateCount = queryClientSpecific.getQueryState([
      "arbitraryQuery",
    ]).dataUpdateCount;
    const updateCountTeam = queryClientSpecific.getQueryState([
      "/api/teams/all?courseId=1",
    ]).dataUpdateCount;

    // Get the search input and set a search term
    const searchInput = screen.getByTestId("InstructorCourseShowPage-search");
    fireEvent.change(searchInput, { target: { value: "test search" } });
    expect(searchInput.value).toBe("test search");

    expect(screen.queryByText("Cancel")).not.toBeInTheDocument();

    fireEvent.click(openModal);
    await screen.findByLabelText("Team Name");

    expect(screen.getByTestId(`${testId}-post-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );

    const teamNameInput = screen.getByTestId("TeamsForm-name");

    fireEvent.change(teamNameInput, {
      target: { value: "team5" },
    });

    expect(teamNameInput.value).toBe("team5");
    fireEvent.click(screen.getByTestId("TeamsForm-submit"));
    await waitFor(() => expect(axiosMock.history.post.length).toEqual(2));

    expect(axiosMock.history.post[0].params).toEqual({
      courseId: 1,
      name: "team5",
      isStaffTeam: false,
    });
    expect(axiosMock.history.post[1].url).toBe(
      "/api/jobs/launch/addTeamToGithub",
    );
    expect(axiosMock.history.post[1].params).toEqual({
      courseId: 1,
      teamName: "team5",
    });

    expect(toast).toBeCalledWith("Team successfully added.");
    expect(toast).toBeCalledWith(addGithubTeamSuccessMessage);
    expect(
      queryClientSpecific.getQueryState(["arbitraryQuery"]).dataUpdateCount,
    ).toBe(arbitraryUpdateCount);
    expect(
      queryClientSpecific.getQueryState(["/api/teams/all?courseId=1"])
        .dataUpdateCount,
    ).toEqual(updateCountTeam + 1);

    // Verify that the search filter is cleared
    await waitFor(() => {
      expect(screen.getByTestId("InstructorCourseShowPage-search").value).toBe(
        "",
      );
    });
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-post-modal`),
      ).not.toBeInTheDocument(),
    );
  });
  test("Modals close on close buttons, push teams button is enabled", async () => {
    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <ArbitraryTestQueryComponent />
          <TeamsTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    const openModalPost = await screen.findByTestId(`${testId}-post-button`);
    fireEvent.click(openModalPost);
    let closeButton = await screen.findByRole("button", { name: "Close" });
    fireEvent.click(closeButton);
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-post-modal`),
      ).not.toBeInTheDocument(),
    );
    const openModalCsv = await screen.findByTestId(`${testId}-csv-button`);
    fireEvent.click(openModalCsv);
    closeButton = await screen.findByRole("button", { name: "Close" });
    fireEvent.click(closeButton);
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-csv-modal`),
      ).not.toBeInTheDocument(),
    );

    const pushTeamsButton = await screen.findByTestId(
      `${testId}-push-teams-button`,
    );
    expect(pushTeamsButton).toBeInTheDocument();
    expect(pushTeamsButton).toBeEnabled();
  });
  test("Info icon displays tooltip and opens help page on click", async () => {
    const openMock = vi.fn();
    window.open = openMock;

    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    const user = userEvent.setup();

    render(
      <QueryClientProvider client={queryClient}>
        <TeamsTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId(`${testId}-csv-button`)).toBeInTheDocument();
    });

    const infoIcon = screen.getByTestId(`${testId}-csv-info-icon`);
    expect(infoIcon).toBeInTheDocument();
    expect(infoIcon).toHaveStyle({ position: "absolute" });
    expect(infoIcon).toHaveStyle({ top: "50%" });
    expect(infoIcon.style.right).toBe("0.75rem");
    expect(infoIcon).toHaveStyle({ transform: "translateY(-50%)" });
    expect(infoIcon).toHaveStyle({ color: "#fff" });
    expect(infoIcon).toHaveStyle({ cursor: "pointer" });
    expect(infoIcon.style.fontSize).toBe("0.9rem");
    expect(infoIcon).toHaveStyle({ userSelect: "none" });
    expect(infoIcon.tagName.toLowerCase()).toBe("svg");

    await user.hover(infoIcon);

    await waitFor(() => {
      expect(
        screen.getByText("Team CSV Upload Format Help"),
      ).toBeInTheDocument();
    });

    fireEvent.click(infoIcon);

    await waitFor(() => {
      expect(openMock).toHaveBeenCalledWith(
        "/help/csv#team-information",
        "_blank",
      );
    });
  });
  test("TeamForm (adding individual team) returns correct error when team already exists", async () => {
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });

    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    axiosMock.onPost("/api/teams/post").reply(409);
    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClientSpecific}>
          <ArbitraryTestQueryComponent />
          <TeamsTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    //Great time to check initial values
    expect(
      queryClientSpecific.getQueryData(["/api/teams/all?courseId=1"]),
    ).toStrictEqual([]);

    const openModal = await screen.findByTestId(`${testId}-post-button`);

    fireEvent.click(openModal);
    await screen.findByLabelText("Team Name");
    expect(screen.getByTestId(`${testId}-post-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );

    // Get the search input and set a search term
    const teamNameInput = screen.getByTestId("TeamsForm-name");

    fireEvent.change(teamNameInput, {
      target: { value: "team2" },
    });

    fireEvent.click(screen.getByTestId("TeamsForm-submit"));

    const errorModal = await screen.findByTestId(
      `${testId}-error-post-team-modal`,
    );
    expect(screen.getByTestId(`${testId}-error-post-team-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );

    expect(errorModal).toBeInTheDocument();
    expect(errorModal).toHaveTextContent(
      "Team name already exists. Please choose a different name.",
    );
    expect(errorModal).toHaveTextContent("Error Creating Team");
    const closeButton = await screen.findByRole("button", { name: "Close" });
    fireEvent.click(closeButton);
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-error-post-team-modal`),
      ).not.toBeInTheDocument(),
    );
  });
  test("TeamForm (adding individual team) returns correct error modal when an unexpected error occurs", async () => {
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });

    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    axiosMock.onPost("/api/teams/post").reply(500);
    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClientSpecific}>
          <ArbitraryTestQueryComponent />
          <TeamsTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    //Great time to check initial values
    expect(
      queryClientSpecific.getQueryData(["/api/teams/all?courseId=1"]),
    ).toStrictEqual([]);

    const openModal = await screen.findByTestId(`${testId}-post-button`);

    fireEvent.click(openModal);
    await screen.findByLabelText("Team Name");
    expect(screen.getByTestId(`${testId}-post-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );

    // Get the search input and set a search term
    const teamNameInput = screen.getByTestId("TeamsForm-name");

    fireEvent.change(teamNameInput, {
      target: { value: "team2" },
    });
    fireEvent.click(screen.getByTestId("TeamsForm-submit"));

    const errorModal = await screen.findByTestId(
      `${testId}-error-post-team-modal`,
    );
    expect(errorModal).toBeInTheDocument();
    expect(errorModal).toHaveTextContent(
      "500 error occurred while attempting to create team.",
    );
    expect(errorModal).toHaveTextContent("Error Creating Team");
    const closeButton = await screen.findByRole("button", { name: "Close" });
    fireEvent.click(closeButton);
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-error-post-team-modal`),
      ).not.toBeInTheDocument(),
    );
  });
  test("CsvForm error returns correctly", async () => {
    const file = new File(["there"], "egrades.csv", { type: "text/csv" });

    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    axiosMock
      .onPost("/api/teams/upload/csv")
      .reply(409, loadTeamResultFixtures.failed);

    const user = userEvent.setup();
    render(
      <QueryClientProvider client={queryClient}>
        <TeamsTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );
    const openModal = await screen.findByTestId(`${testId}-csv-button`);

    // Get the search input and set a search term
    const searchInput = screen.getByTestId("InstructorCourseShowPage-search");
    fireEvent.change(searchInput, { target: { value: "test search" } });
    expect(searchInput.value).toBe("test search");

    fireEvent.click(openModal);
    expect(screen.getByTestId(`${testId}-csv-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );

    const upload = await screen.findByTestId("TeamsCSVUploadForm-upload");
    const submitButton = screen.getByTestId("TeamsCSVUploadForm-submit");
    await user.upload(upload, file);
    fireEvent.click(submitButton);

    const errorModal = await screen.findByTestId(
      `${testId}-partial-success-post-csv-team-modal`,
    );
    expect(errorModal).toBeInTheDocument();
    const closeButton = await screen.findByRole("button", { name: "Close" });
    fireEvent.click(closeButton);
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-error-post-csv-team-modal`),
      ).not.toBeInTheDocument(),
    );
  });
  describe("CSV upload rows without a team", () => {
    const uploadCsv = async (responseBody) => {
      const file = new File(["there"], "teams.csv", { type: "text/csv" });
      axiosMock
        .onGet("/api/teams/all?courseId=1")
        .reply(200, teamsFixtures.teams);
      axiosMock.onPost("/api/teams/upload/csv").reply(409, responseBody);

      const user = userEvent.setup();
      render(
        <QueryClientProvider client={queryClient}>
          <TeamsTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>,
      );
      fireEvent.click(await screen.findByTestId(`${testId}-csv-button`));
      const upload = await screen.findByTestId("TeamsCSVUploadForm-upload");
      await user.upload(upload, file);
      fireEvent.click(screen.getByTestId("TeamsCSVUploadForm-submit"));
      return await screen.findByTestId(
        `${testId}-partial-success-post-csv-team-modal`,
      );
    };

    test("lists the emails that did not have a team, and still reports the others", async () => {
      const modal = await uploadCsv({
        created: 3,
        existing: 1,
        rejected: [],
        noTeam: ["noteam@ucsb.edu", "other@ucsb.edu"],
      });
      expect(modal).toHaveTextContent(
        "Existing Students: 1, New Students: 3. The following emails did not have a team: noteam@ucsb.edu, other@ucsb.edu",
      );
    });

    test("does not mention teams when every row had one", async () => {
      const modal = await uploadCsv({
        created: 3,
        existing: 1,
        rejected: ["user@ucsb.edu"],
        noTeam: [],
      });
      expect(modal).toHaveTextContent(/New Students: 3$/);
      expect(modal).not.toHaveTextContent("did not have a team");
    });

    test("does not mention teams when the response has no noTeam list", async () => {
      const modal = await uploadCsv({
        created: 3,
        existing: 1,
        rejected: ["user@ucsb.edu"],
      });
      expect(modal).toHaveTextContent(/New Students: 3$/);
      expect(modal).not.toHaveTextContent("did not have a team");
    });
  });
  describe("Search filter works correctly", () => {
    const testId = "InstructorCourseShowPage";
    beforeEach(() => {
      axiosMock
        .onGet("/api/teams/all?courseId=1")
        .reply(200, teamsFixtures.teams);
    });

    test("Search has Placeholder, initial check", async () => {
      render(
        <QueryClientProvider client={queryClient}>
          <TeamsTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>,
      );
      await waitFor(() => {
        expect(screen.getByTestId(`${testId}-search`)).toBeInTheDocument();
      });

      const searchInput = screen.getByTestId(`${testId}-search`);
      expect(searchInput).toBeInTheDocument();
      expect(searchInput).toHaveAttribute(
        "placeholder",
        "Search by Team Name.",
      );
    });

    test("Search by Team Name.", async () => {
      render(
        <QueryClientProvider client={queryClient}>
          <TeamsTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>,
      );

      await waitFor(() => {
        expect(screen.getByTestId(`${testId}-search`)).toBeInTheDocument();
      });

      const teamName = teamsFixtures.teams[0].name; // team1
      fireEvent.change(screen.getByTestId(`${testId}-search`), {
        target: {
          value: teamName.toUpperCase(),
        },
      });

      expect(
        screen.getByTestId(`InstructorCourseShowPage-teams-table-3-name`),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId(`InstructorCourseShowPage-teams-table-3-name`),
      ).toHaveTextContent(teamName);

      fireEvent.change(screen.getByTestId(`${testId}-search`), {
        target: {
          value: "",
        },
      });

      expect(
        screen.getByTestId(`InstructorCourseShowPage-teams-table-3-name`),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId(`InstructorCourseShowPage-teams-table-4-name`),
      ).toBeInTheDocument();

      fireEvent.change(screen.getByTestId(`${testId}-search`), {
        target: {
          value: teamsFixtures.teams[1].name.toUpperCase(),
        },
      });
      expect(
        screen.getByTestId(`InstructorCourseShowPage-teams-table-4-name`),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId(`InstructorCourseShowPage-teams-table-4-name`),
      ).toHaveTextContent(teamsFixtures.teams[1].name);
      expect(
        screen.queryByTestId(`InstructorCourseShowPage-teams-table-3-name`),
      ).not.toBeInTheDocument();
    });
  });
  test("Renders correctly when teams data is null/undefined", async () => {
    axiosMock.onGet("/api/teams/all?courseId=1").reply(200, null);

    render(
      <QueryClientProvider client={queryClient}>
        <TeamsTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-teams-tab-component`),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByTestId(`${testId}-teams-table-accordion`),
    ).toBeInTheDocument();

    expect(screen.queryByText("team1")).not.toBeInTheDocument();

    const searchInput = screen.getByTestId(`${testId}-search`);
    fireEvent.change(searchInput, { target: { value: "test" } });
    expect(searchInput.value).toBe("test");
  });
  test("Push teams to Github button works correctly", async () => {
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });
    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);

    axiosMock.onPost("/api/jobs/launch/pushTeamsToGithub").reply(200, {
      id: 1,
      status: "running",
    });

    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClientSpecific}>
          <TeamsTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    const pushTeamsButton = await screen.findByTestId(
      `${testId}-push-teams-button`,
    );
    expect(pushTeamsButton).toBeInTheDocument();
    expect(pushTeamsButton).toBeEnabled();

    fireEvent.click(pushTeamsButton);

    await waitFor(() => {
      expect(axiosMock.history.post.length).toEqual(1);
    });

    expect(axiosMock.history.post[0].url).toBe(
      "/api/jobs/launch/pushTeamsToGithub",
    );
    expect(axiosMock.history.post[0].params).toEqual({
      courseId: 1,
    });

    expect(toast).toBeCalledWith(
      "Push teams to Github job successfully started.",
    );
  });

  test("Pull teams from Github button works correctly", async () => {
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });

    axiosMock.onPost("/api/jobs/launch/pullTeamsFromGithub").reply(200, {
      id: 1,
      status: "running",
    });

    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClientSpecific}>
          <TeamsTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    const pullTeamsButton = await screen.findByTestId(
      `${testId}-pull-teams-button`,
    );
    expect(pullTeamsButton).toBeInTheDocument();
    expect(pullTeamsButton).toBeEnabled();

    fireEvent.click(pullTeamsButton);

    await waitFor(() => {
      expect(axiosMock.history.post.length).toEqual(1);
    });

    expect(axiosMock.history.post[0].url).toBe(
      "/api/jobs/launch/pullTeamsFromGithub",
    );
    expect(axiosMock.history.post[0].params).toEqual({
      courseId: 1,
    });

    expect(toast).toBeCalledWith(
      "Pull teams from Github job successfully started.",
    );
  });

  test("creating a team with the Staff Team switch on posts isStaffTeam true", async () => {
    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, teamsFixtures.teams);
    axiosMock
      .onPost("/api/teams/post")
      .reply(200, { name: "Staff", isStaffTeam: true });
    axiosMock
      .onPost("/api/jobs/launch/addTeamToGithub")
      .reply(200, { message: "started" });

    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <TeamsTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByTestId(`${testId}-post-button`));
    await screen.findByLabelText("Team Name");

    fireEvent.change(screen.getByTestId("TeamsForm-name"), {
      target: { value: "Staff" },
    });
    const staffSwitch = screen.getByTestId("TeamsForm-isStaffTeam");
    expect(staffSwitch).not.toBeChecked();
    fireEvent.click(staffSwitch);
    expect(staffSwitch).toBeChecked();

    fireEvent.click(screen.getByTestId("TeamsForm-submit"));
    await waitFor(() => expect(axiosMock.history.post.length).toEqual(2));

    expect(axiosMock.history.post[0].url).toBe("/api/teams/post");
    expect(axiosMock.history.post[0].params).toEqual({
      courseId: 1,
      name: "Staff",
      isStaffTeam: true,
    });
    expect(axiosMock.history.post[1].params).toEqual({
      courseId: 1,
      teamName: "Staff",
    });
  });

  test("student view never shows a staff team, since it has no student members", async () => {
    axiosMock
      .onGet("/api/teams/all?courseId=1")
      .reply(200, [...teamsFixtures.teams, teamsFixtures.staffTeam]);

    render(
      <QueryClientProvider client={queryClient}>
        <TeamsTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.userOnly}
          instructorView={false}
        />
      </QueryClientProvider>,
    );

    await screen.findByTestId(`${testId}-teams-table-accordion`);
    await waitFor(() => expect(axiosMock.history.get.length).toBe(1));
    expect(screen.queryByText(/Staff/)).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-teams-table-7-name`),
    ).not.toBeInTheDocument();
  });
});

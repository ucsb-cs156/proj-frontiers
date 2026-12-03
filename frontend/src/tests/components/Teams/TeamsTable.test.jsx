import {
  act,
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import { teamsFixtures } from "fixtures/TeamsFixtures";
import TeamsTable from "main/components/Teams/TeamsTable";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { currentUserFixtures } from "fixtures/currentUserFixtures";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { expect, test, vi } from "vitest";
import { rosterStudentFixtures } from "fixtures/rosterStudentFixtures";
import { courseStaffFixtures } from "fixtures/courseStaffFixtures";

const queryClient = new QueryClient();
const axiosMock = new AxiosMockAdapter(axios);
const mockToast = vi.fn();
vi.mock("react-toastify", async (importOriginal) => {
  return {
    ...(await importOriginal()),
    toast: (x) => mockToast(x),
  };
});
describe("TeamsTable tests", () => {
  let invalidateQueriesSpy;

  const expectedHeaders = [
    "rosterStudent.firstName",
    "rosterStudent.lastName",
    "rosterStudent.email",
    "rosterStudent.githubLogin",
    "rosterStudent.id",
  ];
  const expectedFields = [
    "Roster Student ID",
    "First Name",
    "Last Name",
    "Email",
    "GitHub Login",
  ];

  const testId = "TeamsTable";

  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    mockToast.mockClear();

    invalidateQueriesSpy = vi.spyOn(queryClient, "invalidateQueries");
    invalidateQueriesSpy.mockClear();
  });
  test("table renders corretly when there are teams", () => {
    // arrange
    const currentUser = currentUserFixtures.adminUser;

    // act
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={[teamsFixtures.teams[0]]}
            currentUser={currentUser}
            courseId="12"
            testIdPrefix={testId}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText("team1")).toBeInTheDocument();

    // assert
    expectedHeaders.forEach((headerText) => {
      expect(
        screen.getByTestId(`${testId}-3-members-table-header-${headerText}`),
      ).toBeInTheDocument();
    });

    expectedFields.forEach((expectedField) => {
      const header = screen.getByText(expectedField);
      expect(header).toBeInTheDocument();
    });
  });
  test("nothing renders when teams are empty", () => {
    // arrange
    const currentUser = currentUserFixtures.adminUser;

    // act
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={[]}
            currentUser={currentUser}
            courseId="12"
            testIdPrefix={testId}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    // assert
    expectedHeaders.forEach((headerText) => {
      expect(
        screen.queryByText(`${testId}-3-members-table-header-${headerText}`),
      ).not.toBeInTheDocument();
    });
  });
  test("If the user is not an instructor/admin, remove buttons are not rendered", async () => {
    // arrange
    const currentUser = currentUserFixtures.studentUser;

    // act
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={[teamsFixtures.teams[0]]}
            currentUser={currentUser}
            courseId="12"
            testIdPrefix={testId}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    // Expand the accordion
    const teamAccordion = screen.getByTestId("TeamsTable-3-name");
    fireEvent.click(teamAccordion);

    expect(
      screen.queryByTestId("TeamsTable-3-cell-row-0-col-Remove-button"),
    ).not.toBeInTheDocument();
  });
  test("delete team calls correct API endpoint with correct params", async () => {
    const successMessage = "Team removed successfully";
    const deleteTeamFromGithubSuccessMessage =
      "Delete GitHub team job launched successfully";
    axiosMock.onDelete("/api/teams").reply(200, { successMessage });
    axiosMock
      .onPost("/api/jobs/launch/deleteTeamFromGithub")
      .reply(200, { deleteTeamFromGithubSuccessMessage });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={teamsFixtures.teams}
            currentUser={currentUserFixtures.adminUser}
            courseId="12"
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const deleteButton = screen.getByTestId("TeamsTable-3-delete-button");
    fireEvent.click(deleteButton);

    await waitFor(() => {
      expect(axiosMock.history.delete.length).toBe(1);
    });

    await waitFor(() => {
      expect(axiosMock.history.post.length).toBe(1);
    });

    // This verifies cellToAxiosParamDeleteTeam worked correctly
    expect(axiosMock.history.delete[0].url).toBe("/api/teams");
    expect(axiosMock.history.delete[0].params).toEqual({
      id: 3,
      courseId: "12",
    });

    expect(axiosMock.history.post[0].url).toBe(
      "/api/jobs/launch/deleteTeamFromGithub",
    );
    expect(axiosMock.history.post[0].params).toEqual({
      githubTeamId: 1111111,
      courseId: "12",
    });

    await waitFor(() => expect(invalidateQueriesSpy).toHaveBeenCalledTimes(3));
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: ["/api/teams/all?courseId=12"],
    });
    // deleting a team changes the Teams column on the Students tab
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: ["/api/rosterstudents/course/12"],
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: ["/api/jobs/launch/deleteTeamFromGithub"],
    });

    expect(mockToast).toHaveBeenCalledWith(successMessage);
    expect(mockToast).toHaveBeenCalledWith(deleteTeamFromGithubSuccessMessage);
  });
  test("delete member calls correct API endpoint with correct params", async () => {
    const successMessage = "Member removed successfully";
    const githubMemberSuccessMessage =
      "Delete GitHub team member job launched successfully";
    axiosMock
      .onDelete("/api/teams/removeMember")
      .reply(200, { successMessage });
    axiosMock
      .onPost("/api/jobs/launch/deleteTeamMemberFromGithub")
      .reply(200, { githubMemberSuccessMessage });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={teamsFixtures.teams}
            currentUser={currentUserFixtures.instructorUser}
            courseId="12"
            testIdPrefix="TeamsTable"
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    // Expand the accordion
    const teamAccordion = screen.getByTestId("TeamsTable-3-name");
    fireEvent.click(teamAccordion);

    // Wait for the remove button to appear and get the element
    const deleteButton = await screen.findByTestId(
      "TeamsTable-3-cell-row-0-col-Remove-button",
    );

    expect(deleteButton).toHaveClass("btn-danger");

    fireEvent.click(deleteButton);

    await waitFor(() => {
      expect(axiosMock.history.delete.length).toBe(1);
    });

    await waitFor(() => {
      expect(axiosMock.history.post.length).toBe(1);
    });

    expect(axiosMock.history.delete[0].url).toBe("/api/teams/removeMember");
    expect(axiosMock.history.delete[0].params).toEqual({
      teamMemberId: 4,
      courseId: "12",
    });

    expect(axiosMock.history.post[0].url).toBe(
      "/api/jobs/launch/deleteTeamMemberFromGithub",
    );
    expect(axiosMock.history.post[0].params).toEqual({
      memberGithubLogin: "Division7",
      githubTeamId: 1111111,
      courseId: "12",
    });

    await waitFor(() => expect(invalidateQueriesSpy).toHaveBeenCalledTimes(3));
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: ["/api/teams/all?courseId=12"],
    });
    // removing a member changes the Teams column on the Students tab
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: ["/api/rosterstudents/course/12"],
    });

    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: ["/api/jobs/launch/deleteTeamMemberFromGithub"],
    });

    expect(mockToast).toHaveBeenCalledWith(successMessage);
    expect(mockToast).toHaveBeenCalledWith(githubMemberSuccessMessage);
  });
  test("add member calls correct API endpoint with correct params", async () => {
    const successMessage = "Member added successfully";
    const githubMemberSuccessMessage =
      "Add GitHub team member job launched successfully";

    // Mock returns the created team member with id and rosterStudent
    const createdTeamMember = {
      id: 5,
      rosterStudent: { id: 4 },
    };
    axiosMock.onPost("/api/teams/addMember").reply(200, createdTeamMember);

    axiosMock
      .onGet("/api/rosterstudents/course/12")
      .reply(200, rosterStudentFixtures.studentsWithEachStatus);
    axiosMock
      .onPost("/api/jobs/launch/addTeamMemberToGithub")
      .reply(200, { githubMemberSuccessMessage });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={teamsFixtures.teams}
            currentUser={currentUserFixtures.instructorUser}
            courseId="12"
            testIdPrefix="TeamsTable"
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    // Wait for the add button to appear and get the element
    const addButton = await screen.findByTestId(
      "TeamsTable-3-add-member-button",
    );

    expect(addButton).toHaveClass("me-3");

    expect(
      screen.queryByTestId("TeamsTable-post-modal"),
    ).not.toBeInTheDocument();

    fireEvent.click(addButton);

    const input = await screen.findByTestId("RosterStudentDropdown");
    fireEvent.change(input, { target: { value: "4" } });

    expect(screen.queryByTestId("TeamsTable-post-modal")).toBeInTheDocument();

    const submitButton = screen.getByTestId("TeamMemberForm-submit");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(axiosMock.history.post.length).toBe(2);
    });

    expect(axiosMock.history.post[0].url).toBe("/api/teams/addMember");
    expect(axiosMock.history.post[0].params).toEqual({
      rosterStudentId: "4",
      courseId: "12",
      teamId: 3,
    });

    expect(axiosMock.history.post[1].url).toBe(
      "/api/jobs/launch/addTeamMemberToGithub",
    );
    expect(axiosMock.history.post[1].params).toEqual({
      memberGithubLogin: "jonsnow",
      githubTeamId: 1111111,
      teamMemberId: 5,
      courseId: "12",
    });

    await waitFor(() => expect(invalidateQueriesSpy).toHaveBeenCalledTimes(3));
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: ["/api/teams/all?courseId=12"],
    });
    // adding a member changes the Teams column on the Students tab
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: ["/api/rosterstudents/course/12"],
    });

    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: ["/api/jobs/launch/addTeamMemberToGithub"],
    });

    expect(mockToast).toHaveBeenCalledWith(successMessage);
    expect(mockToast).toHaveBeenCalledWith(githubMemberSuccessMessage);

    await waitFor(() => {
      expect(
        screen.queryByTestId("TeamsTable-post-modal"),
      ).not.toBeInTheDocument();
    });
  });
  test("add member returns 409 error modal when member is already in the team", async () => {
    axiosMock.onPost("/api/teams/addMember").reply(409);

    axiosMock
      .onGet("/api/rosterstudents/course/12")
      .reply(200, rosterStudentFixtures.studentsWithEachStatus);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={teamsFixtures.teams}
            currentUser={currentUserFixtures.instructorUser}
            courseId="12"
            testIdPrefix="TeamsTable"
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    // Wait for the add button to appear and get the element
    const addButton = await screen.findByTestId(
      "TeamsTable-3-add-member-button",
    );

    expect(addButton).toHaveClass("me-3");

    expect(
      screen.queryByTestId("TeamsTable-post-modal"),
    ).not.toBeInTheDocument();

    fireEvent.click(addButton);

    const input = await screen.findByTestId("RosterStudentDropdown");
    fireEvent.change(input, { target: { value: "1" } });

    expect(screen.queryByTestId("TeamsTable-post-modal")).toBeInTheDocument();

    const submitButton = screen.getByTestId("TeamMemberForm-submit");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.queryByTestId("TeamsTable-post-modal"),
      ).not.toBeInTheDocument();
    });

    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-error-post-member-modal`),
      ).toBeInTheDocument();
    });

    expect(screen.getByTestId(`${testId}-error-post-member-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );

    expect(
      screen.getByTestId(`${testId}-error-post-member-modal`),
    ).toHaveTextContent("This member is already in this team.");

    const closeButton = screen.getByLabelText("Close");
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(
        screen.queryByTestId(`${testId}-error-post-member-modal`),
      ).not.toBeInTheDocument();
    });
  });
  test("add member returns generic error modal an unexpected error occurs", async () => {
    axiosMock.onPost("/api/teams/addMember").reply(500);

    axiosMock
      .onGet("/api/rosterstudents/course/12")
      .reply(200, rosterStudentFixtures.studentsWithEachStatus);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={teamsFixtures.teams}
            currentUser={currentUserFixtures.instructorUser}
            courseId="12"
            testIdPrefix="TeamsTable"
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    // Wait for the add button to appear and get the element
    const addButton = await screen.findByTestId(
      "TeamsTable-3-add-member-button",
    );

    expect(addButton).toHaveClass("me-3");

    expect(
      screen.queryByTestId("TeamsTable-post-modal"),
    ).not.toBeInTheDocument();

    fireEvent.click(addButton);

    const input = await screen.findByTestId("RosterStudentDropdown");
    expect(input).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "1" } });

    expect(screen.queryByTestId("TeamsTable-post-modal")).toBeInTheDocument();

    const submitButton = screen.getByTestId("TeamMemberForm-submit");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.queryByTestId("TeamsTable-post-modal"),
      ).not.toBeInTheDocument();
    });

    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-error-post-member-modal`),
      ).toBeInTheDocument();
    });

    expect(screen.getByTestId(`${testId}-error-post-member-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );

    expect(
      screen.getByTestId(`${testId}-error-post-member-modal`),
    ).toHaveTextContent("500 error occurred while adding member to the team.");

    const closeButton = screen.getByLabelText("Close");
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(
        screen.queryByTestId(`${testId}-error-post-member-modal`),
      ).not.toBeInTheDocument();
    });
  });
  test("modal closes when onHide is triggered", async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={teamsFixtures.teams}
            currentUser={currentUserFixtures.instructorUser}
            courseId="12"
            testIdPrefix="TeamsTable"
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const addButton = await screen.findByTestId(
      "TeamsTable-3-add-member-button",
    );

    expect(addButton).toHaveClass("me-3");

    expect(
      screen.queryByTestId("TeamsTable-post-modal"),
    ).not.toBeInTheDocument();

    fireEvent.click(addButton);

    // modal should be visible
    expect(screen.getByTestId("TeamsTable-post-modal")).toBeInTheDocument();

    // trigger the bootstrap onHide
    fireEvent.click(screen.getByLabelText("Close"));

    await waitFor(() => {
      expect(
        screen.queryByTestId("TeamsTable-post-modal"),
      ).not.toBeInTheDocument();
    });
  });
  test("TeamsForm submit works and clears search filter", async () => {
    axiosMock.onPost("/api/teams/post").reply(200);
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={teamsFixtures.teams}
            currentUser={currentUserFixtures.instructorUser}
            courseId="12"
            testIdPrefix="TeamsTable"
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const addButton = await screen.findByTestId(
      "TeamsTable-3-add-member-button",
    );
    expect(addButton).toHaveClass("me-3");

    expect(
      screen.queryByTestId(`${testId}-post-modal`),
    ).not.toBeInTheDocument();

    fireEvent.click(addButton);
    await screen.findByLabelText("Select Student");

    expect(screen.getByTestId(`${testId}-post-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );
  });

  test("Uses correct query key for roster students", async () => {
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });
    axiosMock.onGet("/api/rosterstudents/course/12").reply(200, []);

    render(
      <QueryClientProvider client={queryClientSpecific}>
        <MemoryRouter>
          <TeamsTable
            teams={teamsFixtures.teams}
            currentUser={currentUserFixtures.instructorUser}
            courseId="12"
            testIdPrefix="TeamsTable"
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    //Great time to check initial values
    expect(
      queryClientSpecific.getQueryData(["/api/rosterstudents/course/12"]),
    ).toStrictEqual([]);
  });

  describe("staff teams", () => {
    const staffColumns = [
      "id",
      "firstName",
      "lastName",
      "email",
      "githubLogin",
    ];
    const staffHeaders = [
      "Id",
      "First Name",
      "Last Name",
      "Email",
      "GitHub Login",
    ];

    // These two tests use their own QueryClient, so that nothing cached by
    // other tests can stand in for what this component loads.
    const renderWithStaffTeam = (client) =>
      render(
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <TeamsTable
              teams={[teamsFixtures.teams[0], teamsFixtures.staffTeam]}
              currentUser={currentUserFixtures.instructorUser}
              courseId="12"
              testIdPrefix={testId}
            />
          </MemoryRouter>
        </QueryClientProvider>,
      );

    test("the course staff are cached under the same query key as on the Staff tab", async () => {
      axiosMock
        .onGet("/api/coursestaff/course?courseId=12")
        .reply(200, courseStaffFixtures.staffWithEachStatus);
      axiosMock.onGet("/api/rosterstudents/course/12").reply(200, []);
      const client = new QueryClient();

      renderWithStaffTeam(client);

      await waitFor(() =>
        expect(
          client.getQueryData(["/api/coursestaff/course?courseId=12"]),
        ).toEqual(courseStaffFixtures.staffWithEachStatus),
      );
    });

    test("a staff team has no members while the course staff cannot be loaded", async () => {
      axiosMock.onGet("/api/coursestaff/course?courseId=12").reply(500);
      axiosMock.onGet("/api/rosterstudents/course/12").reply(200, []);
      const client = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });

      renderWithStaffTeam(client);

      await waitFor(() =>
        expect(
          client.getQueryState(["/api/coursestaff/course?courseId=12"]).status,
        ).toBe("error"),
      );
      expect(
        screen.queryByTestId(`${testId}-7-members-table-cell-row-0-col-id`),
      ).not.toBeInTheDocument();
    });

    test("the course staff are loaded under their own query key, with no members until they arrive", async () => {
      let respond;
      axiosMock
        .onGet("/api/coursestaff/course?courseId=12")
        .reply(() => new Promise((resolve) => (respond = resolve)));
      axiosMock.onGet("/api/rosterstudents/course/12").reply(200, []);

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <TeamsTable
              teams={[teamsFixtures.staffTeam]}
              currentUser={currentUserFixtures.instructorUser}
              courseId="12"
              testIdPrefix={testId}
            />
          </MemoryRouter>
        </QueryClientProvider>,
      );

      // while the course staff load, the staff team shows no members
      expect(
        screen.getByTestId(`${testId}-7-members-table`),
      ).toBeInTheDocument();
      expect(
        screen.queryByTestId(`${testId}-7-members-table-cell-row-0-col-id`),
      ).not.toBeInTheDocument();

      await waitFor(() => expect(respond).toBeDefined());
      await act(async () =>
        respond([200, courseStaffFixtures.staffWithEachStatus]),
      );

      await waitFor(() =>
        expect(
          screen.getByTestId(`${testId}-7-members-table-cell-row-0-col-id`),
        ).toHaveTextContent("1"),
      );
      expect(
        queryClient.getQueryData(["/api/coursestaff/course?courseId=12"]),
      ).toEqual(courseStaffFixtures.staffWithEachStatus);
    });

    test("a staff team shows the course staff as its members, with no add or remove controls", async () => {
      axiosMock
        .onGet("/api/coursestaff/course?courseId=12")
        .reply(200, courseStaffFixtures.staffWithEachStatus);
      axiosMock.onGet("/api/rosterstudents/course/12").reply(200, []);

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <TeamsTable
              teams={[teamsFixtures.teams[0], teamsFixtures.staffTeam]}
              currentUser={currentUserFixtures.instructorUser}
              courseId="12"
              testIdPrefix={testId}
            />
          </MemoryRouter>
        </QueryClientProvider>,
      );

      // heading: the staff team is labelled, the regular team is not
      expect(screen.getByTestId(`${testId}-7-name`)).toHaveTextContent(
        "Staff (Staff Team)",
      );
      expect(screen.getByTestId(`${testId}-3-name`).textContent).toBe("team1");

      // buttons: a disabled "Staff Team" button instead of "Add Team Member"; Delete remains
      const staffButton = screen.getByTestId(`${testId}-7-staff-team-button`);
      expect(staffButton).toBeDisabled();
      expect(staffButton).toHaveTextContent("Staff Team");
      expect(staffButton).toHaveClass("me-3");
      expect(
        screen.queryByTestId(`${testId}-7-add-member-button`),
      ).not.toBeInTheDocument();
      expect(
        screen.getByTestId(`${testId}-7-delete-button`),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId(`${testId}-3-add-member-button`),
      ).toBeInTheDocument();

      // members: the course staff, fetched from the backend
      await waitFor(() =>
        expect(
          screen.getByTestId(`${testId}-7-members-table-cell-row-0-col-id`),
        ).toHaveTextContent("1"),
      );
      expect(
        axiosMock.history.get.some(
          (req) => req.url === "/api/coursestaff/course?courseId=12",
        ),
      ).toBe(true);
      staffColumns.forEach((col) =>
        expect(
          screen.getByTestId(`${testId}-7-members-table-header-${col}`),
        ).toBeInTheDocument(),
      );
      staffHeaders.forEach((header) =>
        expect(
          screen.getByTestId(
            `${testId}-7-members-table-header-${staffColumns[staffHeaders.indexOf(header)]}`,
          ),
        ).toHaveTextContent(header),
      );
      expect(
        screen.getByTestId(
          `${testId}-7-members-table-cell-row-0-col-firstName`,
        ),
      ).toHaveTextContent("Dr. John");
      expect(
        screen.getByTestId(`${testId}-7-members-table-cell-row-0-col-lastName`),
      ).toHaveTextContent("Professor");
      expect(
        screen.getByTestId(`${testId}-7-members-table-cell-row-0-col-email`),
      ).toHaveTextContent("johnprof@ucsb.edu");
      expect(
        screen.getByTestId(
          `${testId}-7-members-table-cell-row-2-col-githubLogin`,
        ),
      ).toBeInTheDocument();
      expect(
        screen.queryByTestId(`${testId}-7-members-table-header-Remove`),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId(`${testId}-7-cell-row-0-col-Remove-button`),
      ).not.toBeInTheDocument();

      // the regular team still has its Remove column
      expect(
        screen.getByTestId(`${testId}-3-cell-row-0-col-Remove-button`),
      ).toBeInTheDocument();
    });

    test("the course staff are not fetched when there is no staff team", async () => {
      axiosMock.onGet("/api/rosterstudents/course/12").reply(200, []);
      axiosMock.onGet("/api/coursestaff/course?courseId=12").reply(200, []);

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <TeamsTable
              teams={teamsFixtures.teams}
              currentUser={currentUserFixtures.instructorUser}
              courseId="12"
              testIdPrefix={testId}
            />
          </MemoryRouter>
        </QueryClientProvider>,
      );

      await waitFor(() =>
        expect(
          axiosMock.history.get.some(
            (req) => req.url === "/api/rosterstudents/course/12",
          ),
        ).toBe(true),
      );
      expect(
        axiosMock.history.get.some(
          (req) => req.url === "/api/coursestaff/course?courseId=12",
        ),
      ).toBe(false);
      expect(
        screen.queryByTestId(`${testId}-3-staff-team-button`),
      ).not.toBeInTheDocument();
    });

    test("the course staff are not fetched outside the instructor view", async () => {
      axiosMock.onGet("/api/coursestaff/course?courseId=12").reply(200, []);
      axiosMock.onGet("/api/rosterstudents/course/12").reply(200, []);

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <TeamsTable
              teams={[teamsFixtures.staffTeam]}
              currentUser={currentUserFixtures.instructorUser}
              courseId="12"
              testIdPrefix={testId}
              instructorView={false}
            />
          </MemoryRouter>
        </QueryClientProvider>,
      );

      expect(screen.getByTestId(`${testId}-7-name`)).toHaveTextContent(
        "Staff (Staff Team)",
      );
      // give any query a chance to fire
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(axiosMock.history.get.length).toBe(0);
    });
  });

  test("the header buttons do not toggle the accordion", async () => {
    axiosMock.onGet("/api/rosterstudents/course/12").reply(200, []);
    axiosMock.onDelete("/api/teams").reply(200, {});
    axiosMock.onPost("/api/jobs/launch/deleteTeamFromGithub").reply(200, {});

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={teamsFixtures.teams}
            currentUser={currentUserFixtures.instructorUser}
            courseId="12"
            testIdPrefix={testId}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const header = screen.getByTestId(`${testId}-3-name`).closest("button");
    expect(header).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(screen.getByTestId(`${testId}-3-add-member-button`));
    expect(screen.getByTestId(`${testId}-post-modal`)).toBeInTheDocument();
    expect(header).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(screen.getByTestId(`${testId}-3-delete-button`));
    await waitFor(() => expect(axiosMock.history.delete.length).toBe(1));
    expect(header).toHaveAttribute("aria-expanded", "false");

    // the header itself still toggles
    fireEvent.click(header);
    expect(header).toHaveAttribute("aria-expanded", "true");
  });

  describe("Expand All and Collapse All", () => {
    const renderTable = (teams, instructorView = true) => (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={teams}
            currentUser={currentUserFixtures.instructorUser}
            courseId="12"
            testIdPrefix={testId}
            instructorView={instructorView}
          />
        </MemoryRouter>
      </QueryClientProvider>
    );
    const header = (teamId) =>
      screen.getByTestId(`${testId}-${teamId}-name`).closest("button");

    beforeEach(() => {
      axiosMock.onGet("/api/rosterstudents/course/12").reply(200, []);
    });

    test("instructors get Expand All and Collapse All buttons", () => {
      render(renderTable(teamsFixtures.teams));

      const expandAll = screen.getByTestId(`${testId}-expand-all`);
      const collapseAll = screen.getByTestId(`${testId}-collapse-all`);
      expect(expandAll).toHaveTextContent("Expand All");
      expect(collapseAll).toHaveTextContent("Collapse All");
      for (const button of [expandAll, collapseAll]) {
        expect(button).toHaveClass("btn-outline-secondary");
        expect(button).toHaveClass("btn-sm");
      }
      expect(expandAll.parentElement).toHaveClass(
        "d-flex justify-content-end gap-2 mb-2",
      );
    });

    test("teams start closed; Expand All opens them all and Collapse All closes them all", () => {
      render(renderTable(teamsFixtures.teams));

      expect(header(3)).toHaveAttribute("aria-expanded", "false");
      expect(header(4)).toHaveAttribute("aria-expanded", "false");

      fireEvent.click(screen.getByTestId(`${testId}-expand-all`));
      expect(header(3)).toHaveAttribute("aria-expanded", "true");
      expect(header(4)).toHaveAttribute("aria-expanded", "true");

      fireEvent.click(screen.getByTestId(`${testId}-collapse-all`));
      expect(header(3)).toHaveAttribute("aria-expanded", "false");
      expect(header(4)).toHaveAttribute("aria-expanded", "false");
    });

    test("opening a team leaves the other open teams open", () => {
      render(renderTable(teamsFixtures.teams));

      fireEvent.click(header(3));
      expect(header(3)).toHaveAttribute("aria-expanded", "true");
      expect(header(4)).toHaveAttribute("aria-expanded", "false");

      fireEvent.click(header(4));
      expect(header(3)).toHaveAttribute("aria-expanded", "true");
      expect(header(4)).toHaveAttribute("aria-expanded", "true");

      fireEvent.click(header(3));
      expect(header(3)).toHaveAttribute("aria-expanded", "false");
      expect(header(4)).toHaveAttribute("aria-expanded", "true");
    });

    test("an open team stays open when the list of teams shown changes", () => {
      const [team3, team4] = teamsFixtures.teams;
      const { rerender } = render(renderTable([team3, team4]));

      fireEvent.click(header(4));
      expect(header(4)).toHaveAttribute("aria-expanded", "true");

      // e.g. a search that hides team 3, which moves team 4 to the top
      rerender(renderTable([team4]));
      expect(header(4)).toHaveAttribute("aria-expanded", "true");

      rerender(renderTable([team3, team4]));
      expect(header(3)).toHaveAttribute("aria-expanded", "false");
      expect(header(4)).toHaveAttribute("aria-expanded", "true");
    });

    test("students get no Expand All or Collapse All buttons, and their teams start open", () => {
      render(renderTable(teamsFixtures.teams, false));

      expect(
        screen.queryByTestId(`${testId}-expand-all`),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId(`${testId}-collapse-all`),
      ).not.toBeInTheDocument();
      expect(header(3)).toHaveAttribute("aria-expanded", "true");
      expect(header(4)).toHaveAttribute("aria-expanded", "true");
    });
  });

  describe("a highlighted team", () => {
    let scrollIntoView;
    let focus;

    beforeEach(() => {
      // jsdom does not scroll
      scrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoView;
      focus = vi.spyOn(HTMLElement.prototype, "focus");
      axiosMock.onGet("/api/rosterstudents/course/12").reply(200, []);
    });

    afterEach(() => {
      delete Element.prototype.scrollIntoView;
      focus.mockRestore();
    });

    const renderTable = (teams, highlightedTeamId, instructorView = true) => (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamsTable
            teams={teams}
            currentUser={currentUserFixtures.instructorUser}
            courseId="12"
            testIdPrefix={testId}
            instructorView={instructorView}
            highlightedTeamId={highlightedTeamId}
          />
        </MemoryRouter>
      </QueryClientProvider>
    );

    const headerOf = (teamId) =>
      screen.getByTestId(`${testId}-${teamId}-name`).closest("button");

    test("is opened, highlighted, scrolled to and focused", () => {
      render(renderTable(teamsFixtures.teams, "4"));

      const item = screen.getByTestId(`${testId}-4-item`);
      expect(item).toHaveClass("accordion-item border border-3 border-warning");
      expect(headerOf(4)).toHaveAttribute("aria-expanded", "true");
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView.mock.contexts[0]).toBe(item);
      expect(scrollIntoView).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "start",
      });
      expect(document.activeElement).toBe(headerOf(4));
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });

      // the other teams are as they would be
      expect(screen.getByTestId(`${testId}-3-item`)).not.toHaveClass(
        "border-warning",
      );
      expect(headerOf(3)).toHaveAttribute("aria-expanded", "false");
    });

    test("can be the first team", () => {
      render(renderTable(teamsFixtures.teams, "3"));

      expect(screen.getByTestId(`${testId}-3-item`)).toHaveClass(
        "border-warning",
      );
      expect(headerOf(3)).toHaveAttribute("aria-expanded", "true");
      expect(headerOf(4)).toHaveAttribute("aria-expanded", "false");
      expect(scrollIntoView.mock.contexts[0]).toBe(
        screen.getByTestId(`${testId}-3-item`),
      );
    });

    test("is highlighted once the teams have loaded", () => {
      const { rerender } = render(renderTable([], "4"));
      expect(scrollIntoView).not.toHaveBeenCalled();

      rerender(renderTable(teamsFixtures.teams, "4"));

      expect(headerOf(4)).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByTestId(`${testId}-4-item`)).toHaveClass(
        "border-warning",
      );
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(headerOf(4));
    });

    test("that is not among the teams changes nothing", () => {
      render(renderTable(teamsFixtures.teams, "999"));

      expect(headerOf(3)).toHaveAttribute("aria-expanded", "false");
      expect(headerOf(4)).toHaveAttribute("aria-expanded", "false");
      expect(screen.getByTestId(`${testId}-3-item`)).toHaveAttribute(
        "class",
        "accordion-item",
      );
      expect(screen.getByTestId(`${testId}-4-item`)).toHaveAttribute(
        "class",
        "accordion-item",
      );
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    test("is not needed: with none, no team is open", () => {
      render(renderTable(teamsFixtures.teams, undefined));

      expect(headerOf(3)).toHaveAttribute("aria-expanded", "false");
      expect(headerOf(4)).toHaveAttribute("aria-expanded", "false");
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    test("is opened again each time it is newly highlighted, leaving the other open teams open", () => {
      const { rerender } = render(renderTable(teamsFixtures.teams, "4"));
      expect(headerOf(4)).toHaveAttribute("aria-expanded", "true");

      fireEvent.click(headerOf(4));
      fireEvent.click(headerOf(3));
      expect(headerOf(3)).toHaveAttribute("aria-expanded", "true");
      expect(headerOf(4)).toHaveAttribute("aria-expanded", "false");

      // e.g. going to another tab (which drops ?team= from the URL) ...
      rerender(renderTable(teamsFixtures.teams, null));
      expect(headerOf(3)).toHaveAttribute("aria-expanded", "true");
      expect(headerOf(4)).toHaveAttribute("aria-expanded", "false");

      // ... and then clicking team 4 on the Team Project Dashboard again
      rerender(renderTable(teamsFixtures.teams, "4"));
      expect(headerOf(3)).toHaveAttribute("aria-expanded", "true");
      expect(headerOf(4)).toHaveAttribute("aria-expanded", "true");
      expect(scrollIntoView).toHaveBeenCalledTimes(2);
    });
  });
});

import { fireEvent, render, waitFor, screen } from "@testing-library/react";
import { rosterStudentFixtures } from "fixtures/rosterStudentFixtures";
import { sectionsFixtures } from "fixtures/sectionsFixtures";
import RosterStudentTable from "main/components/RosterStudent/RosterStudentTable";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { currentUserFixtures } from "fixtures/currentUserFixtures";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { expect, vi } from "vitest";

const queryClient = new QueryClient();
const axiosMock = new AxiosMockAdapter(axios);
const flushQueries = () => new Promise((resolve) => setTimeout(resolve, 100));
const mockToast = vi.fn();
vi.mock("react-toastify", async (importOriginal) => {
  return {
    ...(await importOriginal()),
    toast: (x) => mockToast(x),
  };
});
describe("RosterStudentTable tests", () => {
  const expectedHeaders = [
    "id",
    "Student Id",
    "First Name",
    "Last Name",
    "Email",
    "Section",
    "Status",
    "GitHub Login",
    "Teams",
  ];
  const expectedFields = [
    "id",
    "studentId",
    "firstName",
    "lastName",
    "email",
    "section",
    "orgStatus",
    "githubLogin",
    "teams",
  ];
  const testId = "RosterStudentTable";

  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
  });
  test("renders empty table correctly", () => {
    // arrange
    const currentUser = currentUserFixtures.adminUser;

    // act
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={[]}
            currentUser={currentUser}
            courseId="7"
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    // assert

    const courseIdHiddenElement = screen.getByTestId(`${testId}-courseId`);
    expect(courseIdHiddenElement).toBeInTheDocument();
    expect(courseIdHiddenElement).toHaveAttribute("data-course-id", "7");
    // Expect it to have style display:none
    expect(courseIdHiddenElement).toHaveStyle("display: none");

    expectedHeaders.forEach((headerText) => {
      const header = screen.getByText(headerText);
      expect(header).toBeInTheDocument();
    });

    expectedFields.forEach((field) => {
      const fieldElement = screen.queryByTestId(
        `${testId}-cell-row-0-col-${field}`,
      );
      expect(fieldElement).not.toBeInTheDocument();
    });
  });
  test("Has the expected column headers, content and buttons for admin user", () => {
    // arrange
    const currentUser = currentUserFixtures.adminUser;

    // act
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.studentsWithEachStatus}
            currentUser={currentUser}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    // assert
    expectedHeaders.forEach((headerText) => {
      const header = screen.getByText(headerText);
      expect(header).toBeInTheDocument();
    });

    expect(screen.queryByText("Edit Student")).not.toBeInTheDocument();

    expectedFields.forEach((field) => {
      const header = screen.getByTestId(`${testId}-cell-row-0-col-${field}`);
      expect(header).toBeInTheDocument();
    });

    expect(screen.getByTestId(`${testId}-cell-row-0-col-id`)).toHaveTextContent(
      "1",
    );
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-studentId`),
    ).toHaveTextContent("A123456");

    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-firstName`),
    ).toHaveTextContent("Alice");
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-lastName`),
    ).toHaveTextContent("Brown");
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-email`),
    ).toHaveTextContent("alicebrown@ucsb.edu");
    expect(
      screen.getByTestId(`${testId}-cell-row-3-col-githubLogin`),
    ).toHaveTextContent("jonsnow");
    expect(
      screen.getByTestId(`${testId}-cell-row-3-col-teams`),
    ).toHaveTextContent("Team A, Team B");

    const pending = screen.getByText("Pending");
    expect(pending).toBeInTheDocument();
    expect(pending).toHaveClass("text-danger");

    const joinCourse = screen.getByText("Join Course");
    expect(joinCourse).toBeInTheDocument();
    expect(joinCourse).toHaveClass("text-primary");

    const member = screen.getByText("Member");
    expect(member).toBeInTheDocument();
    expect(member).toHaveClass("text-success");

    const owner = screen.getByText("Owner");
    expect(owner).toBeInTheDocument();
    expect(owner).toHaveStyle("color: rgb(128, 0, 128)");

    const invited = screen.getByText("Invited");
    expect(invited).toBeInTheDocument();
    expect(invited).toHaveClass("text-primary");

    const unexpected = screen.getByText("Illegal status that will never occur");
    expect(unexpected).toBeInTheDocument();
    expect(unexpected).not.toHaveClass("text-danger");

    const editButton = screen.getByTestId(
      `${testId}-cell-row-0-col-Edit-button`,
    );
    expect(editButton).toBeInTheDocument();
    expect(editButton).toHaveClass("btn-primary");

    const deleteButton = screen.getByTestId(
      `${testId}-cell-row-0-col-Delete-button`,
    );
    expect(deleteButton).toBeInTheDocument();
    expect(deleteButton).toHaveClass("btn-danger");
  });
  test("Has the expected column headers, content for ordinary user", () => {
    // arrange
    const currentUser = currentUserFixtures.userOnly;

    // act
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents}
            currentUser={currentUser}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    // assert
    expectedHeaders.forEach((headerText) => {
      const header = screen.getByText(headerText);
      expect(header).toBeInTheDocument();
    });

    expectedFields.forEach((field) => {
      const header = screen.getByTestId(`${testId}-cell-row-0-col-${field}`);
      expect(header).toBeInTheDocument();
    });

    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-studentId`),
    ).toHaveTextContent("2");
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-firstName`),
    ).toHaveTextContent("Alice");
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-lastName`),
    ).toHaveTextContent("Brown");
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-email`),
    ).toHaveTextContent("alicebrown@ucsb.edu");

    expect(screen.queryByText("Delete")).not.toBeInTheDocument();
    expect(screen.queryByText("Edit")).not.toBeInTheDocument();
  });

  test("Edit button navigates to the edit page", async () => {
    const currentUser = currentUserFixtures.adminUser;
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });
    queryClientSpecific.setQueryData(
      ["/api/rosterstudents/course/7"],
      rosterStudentFixtures.threeStudents,
    );
    queryClientSpecific.setQueryData(["/api/teams/all?courseId=7"], []);
    queryClientSpecific.setQueryData(["mock queryData"], null);
    axiosMock.onPut("/api/rosterstudents/update").reply(200);
    render(
      <QueryClientProvider client={queryClientSpecific}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents}
            currentUser={currentUser}
            courseId={7}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const editButton = screen.getByTestId(
      "RosterStudentTable-cell-row-0-col-Edit-button",
    );
    fireEvent.click(editButton);
    await screen.findByText("Edit Student");
    expect(screen.getByTestId("RosterStudentTable-modal-body")).toHaveClass(
      "pb-3",
    );
    expect(screen.queryByText("Cancel")).not.toBeInTheDocument();
    expect(screen.getByText("Update")).toBeInTheDocument();
    expect(screen.getByTestId("RosterStudentForm-section")).toHaveValue("0100");
    fireEvent.change(screen.getByTestId("RosterStudentForm-section"), {
      target: { value: "0150" },
    });
    fireEvent.click(screen.getByText("Update"));
    await waitFor(() => axiosMock.history.put.length === 1);
    expect(axiosMock.history.put[0].params).toEqual({
      firstName: "Alice",
      id: 3,
      lastName: "Brown",
      studentId: "A123456",
      section: "0150",
    });
    await waitFor(() =>
      expect(screen.queryByText("Edit Student")).not.toBeInTheDocument(),
    );
    expect(mockToast).toBeCalledWith("Student updated successfully.");
    expect(
      queryClientSpecific.getQueryState(["/api/rosterstudents/course/7"])
        .isInvalidated,
    ).toBe(true);
    // the Teams tab shows the names of the team members
    expect(
      queryClientSpecific.getQueryState(["/api/teams/all?courseId=7"])
        .isInvalidated,
    ).toBe(true);
    expect(
      queryClientSpecific.getQueryState(["mock queryData"]).isInvalidated,
    ).toBe(false);
  });

  test("Delete button calls delete callback", async () => {
    const currentUser = currentUserFixtures.adminUser;
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });
    queryClientSpecific.setQueryData(
      ["/api/rosterstudents/course/7"],
      rosterStudentFixtures.threeStudents,
    );
    queryClientSpecific.setQueryData(["/api/teams/all?courseId=7"], []);
    queryClientSpecific.setQueryData(["mock queryData"], null);
    axiosMock.onDelete("/api/rosterstudents/delete").reply(200);
    render(
      <QueryClientProvider client={queryClientSpecific}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents}
            currentUser={currentUser}
            courseId={7}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const deleteButton = screen.getByTestId(
      "RosterStudentTable-cell-row-0-col-Delete-button",
    );
    fireEvent.click(deleteButton);
    await screen.findByTestId("RosterStudentDeleteModal");
    fireEvent.click(screen.getByText("Delete Student"));
    await waitFor(() => axiosMock.history.delete.length === 1);
    expect(axiosMock.history.delete[0].params).toEqual({
      id: 3,
      removeFromOrg: "false",
    });
    await waitFor(() =>
      expect(screen.queryByText("Delete Student")).not.toBeInTheDocument(),
    );
    expect(mockToast).toBeCalledWith("Student deleted successfully.");
    expect(
      queryClientSpecific.getQueryState(["/api/rosterstudents/course/7"])
        .isInvalidated,
    ).toBe(true);
    // deleting a student also removes them from their teams
    expect(
      queryClientSpecific.getQueryState(["/api/teams/all?courseId=7"])
        .isInvalidated,
    ).toBe(true);
    expect(
      queryClientSpecific.getQueryState(["mock queryData"]).isInvalidated,
    ).toBe(false);
  });

  test("page size selector defaults to 100 and hides pagination when not needed", () => {
    const currentUser = currentUserFixtures.adminUser;

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents}
            currentUser={currentUser}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const pageSizeSelect = screen.getByTestId(`${testId}-pageSizeSelect`);
    expect(pageSizeSelect).toHaveValue("100");
    expect(pageSizeSelect).toHaveAttribute("id", `${testId}-pageSizeSelect`);
    expect(pageSizeSelect.style.width).toBe("auto");
    expect(screen.getByLabelText("Page Size:")).toBe(pageSizeSelect);
    expect(
      screen.queryByTestId(`${testId}-pagination-prev`),
    ).not.toBeInTheDocument();
  });

  test("shows only the total count when no totalStudents prop is given or filtering is not in effect", () => {
    const currentUser = currentUserFixtures.adminUser;

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents}
            currentUser={currentUser}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const heading = screen.getByTestId(`${testId}-count-heading`);
    expect(heading).toHaveTextContent("Students (3 total)");
    expect(heading).not.toHaveTextContent("shown");
  });

  test("shows both the total count and the shown count when students are filtered", () => {
    const currentUser = currentUserFixtures.adminUser;

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents.slice(0, 1)}
            totalStudents={rosterStudentFixtures.threeStudents.length}
            currentUser={currentUser}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const heading = screen.getByTestId(`${testId}-count-heading`);
    expect(heading).toHaveTextContent("Students (3 total) (1 shown)");
  });

  test("pagination appears and lets user navigate when there are more students than the page size", () => {
    const currentUser = currentUserFixtures.adminUser;
    const manyStudents = Array.from({ length: 12 }, (_, index) => ({
      id: index + 1,
      studentId: `S${index + 1}`,
      firstName: `First${index + 1}`,
      lastName: `Last${index + 1}`,
      email: `student${index + 1}@ucsb.edu`,
    }));

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={manyStudents}
            currentUser={currentUser}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const pageSizeSelect = screen.getByTestId(`${testId}-pageSizeSelect`);
    fireEvent.change(pageSizeSelect, { target: { value: "10" } });
    expect(pageSizeSelect).toHaveValue("10");

    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-studentId`),
    ).toHaveTextContent("S1");
    expect(
      screen.getByTestId(`${testId}-cell-row-9-col-studentId`),
    ).toHaveTextContent("S10");
    expect(
      screen.queryByTestId(`${testId}-cell-row-10-col-studentId`),
    ).not.toBeInTheDocument();

    const nextButton = screen.getByTestId(`${testId}-pagination-next`);
    fireEvent.click(nextButton);

    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-studentId`),
    ).toHaveTextContent("S11");

    expect(pageSizeSelect).toHaveValue("10");
    fireEvent.change(pageSizeSelect, { target: { value: "100" } });
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-studentId`),
    ).toHaveTextContent("S1");
    expect(
      screen.queryByTestId(`${testId}-pagination-prev`),
    ).not.toBeInTheDocument();
  });

  test("changing the page size goes back to the first page", () => {
    const currentUser = currentUserFixtures.adminUser;
    const manyStudents = Array.from({ length: 60 }, (_, index) => ({
      id: index + 1,
      studentId: `S${index + 1}`,
      firstName: `First${index + 1}`,
      lastName: `Last${index + 1}`,
      email: `student${index + 1}@ucsb.edu`,
    }));

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={manyStudents}
            currentUser={currentUser}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const pageSizeSelect = screen.getByTestId(`${testId}-pageSizeSelect`);
    fireEvent.change(pageSizeSelect, { target: { value: "10" } });
    fireEvent.click(screen.getByTestId(`${testId}-pagination-3`));
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-studentId`),
    ).toHaveTextContent("S21");

    // With 25 per page there is still a page 3, so only the reset brings us back to page 1
    fireEvent.change(pageSizeSelect, { target: { value: "25" } });
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-studentId`),
    ).toHaveTextContent("S1");
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-studentId`),
    ).not.toHaveTextContent("S51");
  });

  test("resets to the last valid page if the student list shrinks below the current page", () => {
    const currentUser = currentUserFixtures.adminUser;
    const manyStudents = Array.from({ length: 25 }, (_, index) => ({
      id: index + 1,
      studentId: `S${index + 1}`,
      firstName: `First${index + 1}`,
      lastName: `Last${index + 1}`,
      email: `student${index + 1}@ucsb.edu`,
    }));

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={manyStudents}
            currentUser={currentUser}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const pageSizeSelect = screen.getByTestId(`${testId}-pageSizeSelect`);
    fireEvent.change(pageSizeSelect, { target: { value: "10" } });

    fireEvent.click(screen.getByTestId(`${testId}-pagination-3`));
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-studentId`),
    ).toHaveTextContent("S21");

    rerender(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents}
            currentUser={currentUser}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-studentId`),
    ).toHaveTextContent("A123456");
    expect(
      screen.queryByTestId(`${testId}-pagination-prev`),
    ).not.toBeInTheDocument();
  });

  test("shows the raw section value when translateSections is not enabled", async () => {
    const currentUser = currentUserFixtures.adminUser;

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents}
            currentUser={currentUser}
            courseId={7}
            translateSections={false}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() =>
      expect(
        screen.getByTestId(`${testId}-cell-row-0-col-section`),
      ).toHaveTextContent("0100"),
    );
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-section`),
    ).not.toHaveTextContent("Tue 9:00am");
  });

  test("defaults translateSections to false when the prop is not provided", async () => {
    const currentUser = currentUserFixtures.adminUser;
    axiosMock
      .onGet("/api/courses/7/sections")
      .reply(200, sectionsFixtures.threeSections);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents}
            currentUser={currentUser}
            courseId={7}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() =>
      expect(
        screen.getByTestId(`${testId}-cell-row-0-col-section`),
      ).toHaveTextContent("0100"),
    );
    // give a sections request time to finish, so a translation would have shown up by now
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-section`),
    ).not.toHaveTextContent("Tue 9:00am");
  });

  test("shows the translated section label when translateSections is enabled", async () => {
    const currentUser = currentUserFixtures.adminUser;
    axiosMock
      .onGet("/api/courses/7/sections")
      .reply(200, sectionsFixtures.threeSections);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents}
            currentUser={currentUser}
            courseId={7}
            translateSections={true}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() =>
      expect(
        screen.getByTestId(`${testId}-cell-row-0-col-section`),
      ).toHaveTextContent("Tue 9:00am"),
    );
    expect(
      screen.getByTestId(`${testId}-cell-row-1-col-section`),
    ).toHaveTextContent("Tue 10:00am");
  });

  test("shows a blank section when translateSections is enabled but section is unset", async () => {
    const currentUser = currentUserFixtures.adminUser;
    axiosMock
      .onGet("/api/courses/7/sections")
      .reply(200, sectionsFixtures.threeSections);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents}
            currentUser={currentUser}
            courseId={7}
            translateSections={true}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() =>
      expect(
        screen.getByTestId(`${testId}-cell-row-1-col-section`),
      ).toHaveTextContent("Tue 10:00am"),
    );
    expect(
      screen.getByTestId(`${testId}-cell-row-2-col-section`),
    ).toHaveTextContent("");
  });

  test("shows the raw section value when there is no matching translation", async () => {
    const currentUser = currentUserFixtures.adminUser;
    axiosMock.onGet("/api/courses/7/sections").reply(200, []);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents}
            currentUser={currentUser}
            courseId={7}
            translateSections={true}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() =>
      expect(
        screen.getByTestId(`${testId}-cell-row-0-col-section`),
      ).toHaveTextContent("0100"),
    );
  });

  test("does not translate sections or fetch them when translateSections is not passed", async () => {
    axiosMock.resetHistory();
    axiosMock
      .onGet("/api/courses/7/sections")
      .reply(200, sectionsFixtures.threeSections);

    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <RosterStudentTable
            students={rosterStudentFixtures.threeStudents}
            currentUser={currentUserFixtures.adminUser}
            courseId={7}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await flushQueries();
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-section`),
    ).toHaveTextContent("0100");
    expect(
      axiosMock.history.get.some((r) => r.url === "/api/courses/7/sections"),
    ).toBe(false);
  });

  test("changing the page size goes back to the first page", () => {
    const manyStudents = Array.from({ length: 30 }, (_, index) => ({
      id: index + 1,
      studentId: `S${index + 1}`,
      firstName: `First${index + 1}`,
      lastName: `Last${index + 1}`,
      email: `student${index + 1}@ucsb.edu`,
    }));

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <RosterStudentTable
            students={manyStudents}
            currentUser={currentUserFixtures.adminUser}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const pageSizeSelect = screen.getByTestId(`${testId}-pageSizeSelect`);
    expect(pageSizeSelect.style.width).toBe("auto");

    fireEvent.change(pageSizeSelect, { target: { value: "10" } });
    fireEvent.click(screen.getByTestId(`${testId}-pagination-next`));
    fireEvent.click(screen.getByTestId(`${testId}-pagination-next`));
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-studentId`),
    ).toHaveTextContent("S21");

    fireEvent.change(pageSizeSelect, { target: { value: "25" } });
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-studentId`),
    ).toHaveTextContent("S1");
  });
});
test("tooltips for Team column name", async () => {
  const currentUser = currentUserFixtures.adminUser;
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RosterStudentTable
          students={rosterStudentFixtures.studentsWithEachStatus}
          currentUser={currentUser}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  fireEvent.mouseOver(screen.getByText("Teams"));

  await waitFor(() => {
    expect(
      screen.getByText("A list of teams that the student is a member of."),
    ).toBeInTheDocument();
  });
  expect(screen.getByRole("tooltip")).toHaveAttribute(
    "id",
    "tooltip-teams-header",
  );
});
test("tooltips for PENDING status", async () => {
  const currentUser = currentUserFixtures.adminUser;
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RosterStudentTable
          students={rosterStudentFixtures.studentsWithEachStatus}
          currentUser={currentUser}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  fireEvent.mouseOver(screen.getByText("Pending"));

  await waitFor(() => {
    expect(
      screen.getByText(
        "Student cannot join the course until it has been completely set up.",
      ),
    ).toBeInTheDocument();
  });
});
test("tooltips for JOINCOURSE status", async () => {
  const currentUser = currentUserFixtures.adminUser;
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RosterStudentTable
          students={rosterStudentFixtures.studentsWithEachStatus}
          currentUser={currentUser}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  fireEvent.mouseOver(screen.getByText("Join Course"));

  await waitFor(() => {
    expect(
      screen.getByText(
        "Student has been prompted to join, but hasn't yet clicked the 'Join Course' button to generate an invite to the organization.",
      ),
    ).toBeInTheDocument();
  });
});
test("tooltips for INVITED status", async () => {
  const currentUser = currentUserFixtures.adminUser;
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RosterStudentTable
          students={rosterStudentFixtures.studentsWithEachStatus}
          currentUser={currentUser}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  fireEvent.mouseOver(screen.getByText("Invited"));
  await waitFor(() => {
    expect(
      screen.getByText(
        "Student has generated an invite, but has not yet accepted or declined the invitation.",
      ),
    ).toBeInTheDocument();
  });
});
test("tooltips for OWNER status", async () => {
  const currentUser = currentUserFixtures.adminUser;
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RosterStudentTable
          students={rosterStudentFixtures.studentsWithEachStatus}
          currentUser={currentUser}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  fireEvent.mouseOver(screen.getByText("Owner"));
  await waitFor(() => {
    expect(
      screen.getByText(
        "Student is an owner of the GitHub organization associated with this course.",
      ),
    ).toBeInTheDocument();
  });
});
test("tooltips for MEMBER status", async () => {
  const currentUser = currentUserFixtures.adminUser;
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RosterStudentTable
          students={rosterStudentFixtures.studentsWithEachStatus}
          currentUser={currentUser}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  fireEvent.mouseOver(screen.getByText("Member"));

  await waitFor(() => {
    expect(
      screen.getByText(
        "Student is a member of the GitHub organization associated with this course.",
      ),
    ).toBeInTheDocument();
  });
});
test("tooltips for an illegal status", async () => {
  const currentUser = currentUserFixtures.adminUser;

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RosterStudentTable
          students={rosterStudentFixtures.studentsWithEachStatus}
          currentUser={currentUser}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  fireEvent.mouseOver(screen.getByText("Illegal status that will never occur"));

  await waitFor(() => {
    expect(
      screen.getByText("Tooltip for illegal status that will never occur"),
    ).toBeInTheDocument();
  });
});
test("expect the correct tooltip ID", async () => {
  const currentUser = currentUserFixtures.adminUser;

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RosterStudentTable
          students={rosterStudentFixtures.studentsWithEachStatus}
          currentUser={currentUser}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  fireEvent.mouseOver(screen.getByText("Member"));

  const tooltip = await screen.findByRole("tooltip");
  expect(tooltip).toHaveAttribute("id", "member-tooltip");
});
test("if teams is null, shows empty string", async () => {
  const currentUser = currentUserFixtures.adminUser;
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RosterStudentTable
          students={rosterStudentFixtures.studentsWithEachStatus}
          currentUser={currentUser}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  expect(
    screen.getByTestId("RosterStudentTable-cell-row-0-col-teams"),
  ).toHaveTextContent("");
});

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AxiosMockAdapter from "axios-mock-adapter";
import axios from "axios";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import StaffTabComponent from "main/components/TabComponent/StaffTabComponent";
import { currentUserFixtures } from "fixtures/currentUserFixtures";
import { courseStaffFixtures } from "fixtures/courseStaffFixtures";
import { vi } from "vitest";

const queryClient = new QueryClient();
const testId = "InstructorCourseShowPage";
const mockToast = vi.fn();
const mockToastError = vi.fn();
vi.mock("react-toastify", async (importOriginal) => {
  const toast = (x) => mockToast(x);
  toast.error = (x) => mockToastError(x);
  return {
    ...(await importOriginal()),
    toast,
  };
});

const mockedNavigate = vi.fn();
vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => mockedNavigate,
}));

const ArbitraryTestQueryComponent = () => {
  const _arbitraryQuery = useQuery({
    queryKey: ["arbitraryQuery"],
    queryFn: () => "banana",
  });
  return <></>;
};

let axiosMock;

describe("StaffTabComponent Tests", () => {
  beforeEach(() => {
    axiosMock = new AxiosMockAdapter(axios);
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    mockToast.mockClear();
    mockToastError.mockClear();
  });

  afterEach(() => {
    axiosMock.restore();
  });

  const openStaffForm = async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={7}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Add Staff Member" }),
    );
    await userEvent.type(screen.getByLabelText("First Name"), "Casey");
    await userEvent.type(screen.getByLabelText("Last Name"), "Reviewer");
    await userEvent.type(screen.getByLabelText("Email"), "johnprof@ucsb.edu");
  };

  const duplicateMessage =
    "johnprof@ucsb.edu is already on this course's staff. Enter a different email address to add another staff member.";

  test("duplicate feedback preserves the form and roster, then a corrected retry succeeds", async () => {
    let roster = courseStaffFixtures.oneStaff;
    axiosMock
      .onGet("/api/coursestaff/course?courseId=7")
      .reply(() => [200, roster]);
    axiosMock
      .onPost("/api/coursestaff/post")
      .replyOnce(409, { message: duplicateMessage });
    let finishRequest;
    axiosMock.onPost("/api/coursestaff/post").reply(
      () =>
        new Promise((resolve) => {
          finishRequest = resolve;
        }),
    );

    await openStaffForm();
    await userEvent.click(screen.getByRole("button", { name: "Create" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      duplicateMessage,
    );
    expect(screen.getByLabelText("First Name")).toHaveValue("Casey");
    expect(screen.getByLabelText("Last Name")).toHaveValue("Reviewer");
    expect(screen.getByLabelText("Email")).toHaveValue("johnprof@ucsb.edu");
    expect(screen.getByText("Dr. John")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create" })).toBeEnabled();
    expect(mockToast).not.toHaveBeenCalled();
    expect(mockToastError).not.toHaveBeenCalled();

    await userEvent.clear(screen.getByLabelText("Email"));
    await userEvent.type(
      screen.getByLabelText("Email"),
      "new.staff@example.com",
    );
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    await waitFor(() => expect(axiosMock.history.post).toHaveLength(2));
    expect(axiosMock.history.post[1].params).toEqual({
      courseId: 7,
      firstName: "Casey",
      lastName: "Reviewer",
      email: "new.staff@example.com",
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(axiosMock.history.post).toHaveLength(2);

    const newStaff = {
      id: 2,
      firstName: "Casey",
      lastName: "Reviewer",
      email: "new.staff@example.com",
    };
    roster = [...roster, newStaff];
    finishRequest([200, newStaff]);
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-post-modal`),
      ).not.toBeInTheDocument(),
    );
    expect(
      await screen.findByText("new.staff@example.com"),
    ).toBeInTheDocument();
    expect(screen.getByText("Dr. John")).toBeInTheDocument();
    expect(mockToast).toHaveBeenCalledWith(
      "Staff roster successfully updated.",
    );
  });

  test("closing a duplicate error and reopening starts a fresh form", async () => {
    axiosMock
      .onGet("/api/coursestaff/course?courseId=7")
      .reply(200, courseStaffFixtures.oneStaff);
    axiosMock
      .onPost("/api/coursestaff/post")
      .reply(409, { message: duplicateMessage });
    await openStaffForm();
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    await screen.findByRole("alert");
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-post-modal`),
      ).not.toBeInTheDocument(),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Add Staff Member" }),
    );
    expect(screen.getByLabelText("Email")).toHaveValue("");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("opening the dialog for the first time shows no error", async () => {
    axiosMock
      .onGet("/api/coursestaff/course?courseId=7")
      .reply(200, courseStaffFixtures.oneStaff);

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={7}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Add Staff Member" }),
    );

    expect(await screen.findByLabelText("First Name")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test.each([
    ["server error", 500, { message: "Internal database details" }],
    ["missing conflict response", 409, undefined],
    ["invalid conflict message", 409, { message: { detail: "invalid" } }],
    ["network error", null, undefined],
  ])(
    "%s shows a safe retry message and keeps the form open",
    async (_name, status, data) => {
      axiosMock
        .onGet("/api/coursestaff/course?courseId=7")
        .reply(200, courseStaffFixtures.oneStaff);
      if (status === null) {
        axiosMock.onPost("/api/coursestaff/post").networkError();
      } else {
        axiosMock.onPost("/api/coursestaff/post").reply(status, data);
      }
      await openStaffForm();
      await userEvent.click(screen.getByRole("button", { name: "Create" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Could not add staff member. Please try again.",
      );
      expect(screen.getByLabelText("Email")).toHaveValue("johnprof@ucsb.edu");
      expect(screen.getByRole("button", { name: "Create" })).toBeEnabled();
      expect(mockToast).not.toHaveBeenCalled();
    },
  );

  test("StaffTabComponent Renders", async () => {
    axiosMock
      .onGet("/api/coursestaff/course?courseId=1")
      .reply(200, courseStaffFixtures.threeStaff);

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    const rsTestId = "InstructorCourseShowPage-CourseStaffTable";

    await waitFor(() => {
      expect(
        screen.getByTestId(`${rsTestId}-cell-row-0-col-id`),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByTestId(`InstructorCourseShowPage-StaffTabComponent`),
    ).toBeInTheDocument();

    expect(
      screen.getByTestId(`${rsTestId}-cell-row-0-col-id`),
    ).toHaveTextContent(courseStaffFixtures.threeStaff[0].id);

    const staffFirstName0 = screen.getByText(
      courseStaffFixtures.threeStaff[0].firstName,
    );
    expect(staffFirstName0).toBeInTheDocument();

    const staffId0 = screen.getByTestId(`${rsTestId}-cell-row-0-col-id`);
    expect(staffId0).toHaveTextContent(courseStaffFixtures.threeStaff[0].id);
  });

  test("StaffTabComponent displays Instructor instead of Delete for the instructor", async () => {
    axiosMock
      .onGet("/api/coursestaff/course?courseId=1")
      .reply(200, courseStaffFixtures.threeStaff);

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
          instructorEmail="johnprof@ucsb.edu"
        />
      </QueryClientProvider>,
    );

    const rsTestId = "InstructorCourseShowPage-CourseStaffTable";

    await waitFor(() => {
      expect(
        screen.getByTestId(`${rsTestId}-cell-row-0-col-Delete-instructor`),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByTestId(`${rsTestId}-cell-row-0-col-Delete-instructor`),
    ).toHaveTextContent("Instructor");
  });

  test("StaffTabComponent hides staff management controls when not instructor", async () => {
    axiosMock
      .onGet("/api/coursestaff/course?courseId=1")
      .reply(200, courseStaffFixtures.threeStaff);

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
          isInstructor={false}
        />
      </QueryClientProvider>,
    );

    const rsTestId = "InstructorCourseShowPage-CourseStaffTable";

    await waitFor(() => {
      expect(
        screen.getByTestId(`${rsTestId}-cell-row-0-col-id`),
      ).toBeInTheDocument();
    });

    expect(
      screen.queryByTestId(`${testId}-post-button`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-csv-button`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-download-csv-button`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-download-csv-info-icon`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${rsTestId}-cell-row-0-col-Edit-button`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${rsTestId}-cell-row-0-col-Delete-button`),
    ).not.toBeInTheDocument();
  });

  test("Table Renders with no students", async () => {
    axiosMock.onGet("/api/coursestaff/course?courseId=7").reply(200, []);

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={7}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId(
          "InstructorCourseShowPage-CourseStaffTable-header-id",
        ),
      ).toBeInTheDocument();
    });

    expect(
      screen.queryByTestId(`${testId}-cell-row-0-col-id`),
    ).not.toBeInTheDocument();

    const expectedHeaders = ["id", "First Name", "Last Name", "Email"];
    const expectedFields = ["id", "firstName", "lastName", "email"];

    // assert
    expectedHeaders.forEach((headerText, index) => {
      const header = screen.getByTestId(
        `InstructorCourseShowPage-CourseStaffTable-header-${expectedFields[index]}`,
      );
      expect(header).toHaveTextContent(headerText);
    });

    expectedFields.forEach((field) => {
      const fieldElement = screen.queryByTestId(
        `${testId}-cell-row-0-col-${field}`,
      );
      expect(fieldElement).not.toBeInTheDocument();
    });
    expect(screen.queryByTestId(`${testId}-csv-modal`)).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-post-modal`),
    ).not.toBeInTheDocument();
  });

  test("StaffForm submit works and clears search filter", async () => {
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
      },
    });
    axiosMock
      .onGet("/api/coursestaff/course?courseId=7")
      .reply(200, courseStaffFixtures.threeStaff);

    axiosMock.onPost("/api/coursestaff/post").reply(200);
    render(
      <QueryClientProvider client={queryClientSpecific}>
        <ArbitraryTestQueryComponent />
        <StaffTabComponent
          courseId={7}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    //Great time to check initial values
    expect(
      queryClientSpecific.getQueryData(["/api/coursestaff/course?courseId=7"]),
    ).toStrictEqual([]);

    const openModal = await screen.findByTestId(`${testId}-post-button`);
    const arbitraryUpdateCount = queryClientSpecific.getQueryState([
      "arbitraryQuery",
    ]).dataUpdateCount;
    const updateCountStudent = queryClientSpecific.getQueryState([
      "/api/coursestaff/course?courseId=7",
    ]).dataUpdateCount;

    fireEvent.click(openModal);
    await screen.findByLabelText("First Name");
    expect(screen.getByTestId(`${testId}-post-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );

    // Get the search input and set a search term
    const searchInput = screen.getByTestId("InstructorCourseShowPage-search");
    fireEvent.change(searchInput, { target: { value: "test search" } });
    expect(searchInput.value).toBe("test search");

    expect(screen.queryByText("Cancel")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("First Name"), {
      target: { value: "Chris" },
    });
    fireEvent.change(screen.getByLabelText("Last Name"), {
      target: { value: "Gaucho" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "cgaucho@ucsb.edu" },
    });
    fireEvent.click(screen.getByTestId("CourseStaffForm-submit"));
    await waitFor(() => expect(axiosMock.history.post.length).toEqual(1));
    expect(axiosMock.history.post[0].params).toEqual({
      courseId: 7,
      firstName: "Chris",
      lastName: "Gaucho",
      email: "cgaucho@ucsb.edu",
    });
    await waitFor(() => expect(mockToast).toBeCalled());
    expect(mockToast).toBeCalledWith("Staff roster successfully updated.");
    expect(
      queryClientSpecific.getQueryState(["arbitraryQuery"]).dataUpdateCount,
    ).toBe(arbitraryUpdateCount);
    expect(
      queryClientSpecific.getQueryState(["/api/coursestaff/course?courseId=7"])
        .dataUpdateCount,
    ).toEqual(updateCountStudent + 1);

    // Verify that the search filter is cleared
    await waitFor(() => {
      expect(searchInput.value).toBe("");
    });
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-post-modal`),
      ).not.toBeInTheDocument(),
    );
  });

  describe("Search filter works correctly", () => {
    const testId = "InstructorCourseShowPage";
    const rsTestId = "InstructorCourseShowPage-CourseStaffTable";
    const staffList = [
      ...courseStaffFixtures.staffWithEachStatus,
      {
        id: 7,
        firstName: "Fake",
        lastName: "Name",
        email: "fakename@ucsb.edu",
        githubLogin: "DifferingGitHub",
        orgStatus: "JOINCOURSE",
      },
    ];

    beforeEach(() => {
      axiosMock = new AxiosMockAdapter(axios);
      axiosMock.reset();
      axiosMock.resetHistory();
      axiosMock
        .onGet("/api/coursestaff/course?courseId=1")
        .reply(200, staffList);
      queryClient.clear();
      mockToast.mockClear();
      mockToastError.mockClear();
    });

    test("Placeholder, initial check", async () => {
      render(
        <QueryClientProvider client={queryClient}>
          <StaffTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>,
      );
      await waitFor(() => {
        expect(
          screen.getByTestId(`${rsTestId}-cell-row-0-col-id`),
        ).toBeInTheDocument();
      });

      const searchInput = screen.getByTestId(`${testId}-search`);
      expect(searchInput).toBeInTheDocument();
      expect(searchInput).toHaveAttribute(
        "placeholder",
        "Search by name, email, or Github Login",
      );
      expect(
        screen.getByTestId(`${rsTestId}-cell-row-0-col-firstName`),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId(`${rsTestId}-cell-row-1-col-firstName`),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId(`${rsTestId}-cell-row-2-col-firstName`),
      ).toBeInTheDocument();
    });

    test("First Name, Email", async () => {
      render(
        <QueryClientProvider client={queryClient}>
          <StaffTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>,
      );

      await waitFor(() => {
        expect(
          screen.getByTestId(`${rsTestId}-cell-row-0-col-id`),
        ).toBeInTheDocument();
      });

      // Verify search input is rendered
      const searchInput = screen.getByTestId(`${testId}-search`);

      const fullNameStaff = courseStaffFixtures.staffWithEachStatus[2]; // Emma Watson
      fireEvent.change(searchInput, {
        target: {
          value:
            `${fullNameStaff.firstName} ${fullNameStaff.lastName}`.toUpperCase(),
        },
      });

      expect(
        screen.getByTestId(`${rsTestId}-cell-row-0-col-firstName`),
      ).toHaveTextContent(fullNameStaff.firstName);
      expect(
        screen.getByTestId(`${rsTestId}-cell-row-0-col-lastName`),
      ).toHaveTextContent(fullNameStaff.lastName);
      expect(
        screen.queryByTestId(`${rsTestId}-cell-row-1-col-firstName`),
      ).not.toBeInTheDocument();

      fireEvent.change(searchInput, { target: { value: "" } });

      expect(
        screen.getByTestId(`${rsTestId}-cell-row-0-col-firstName`),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId(`${rsTestId}-cell-row-1-col-firstName`),
      ).toBeInTheDocument();
      expect(
        screen.getByTestId(`${rsTestId}-cell-row-2-col-firstName`),
      ).toBeInTheDocument();

      fireEvent.change(searchInput, {
        target: {
          value: courseStaffFixtures.staffWithEachStatus[1].email.toUpperCase(),
        },
      });

      expect(
        screen.getByTestId(`${rsTestId}-cell-row-0-col-email`),
      ).toHaveTextContent(courseStaffFixtures.staffWithEachStatus[1].email);
      expect(
        screen.queryByTestId(`${rsTestId}-cell-row-1-col-email`),
      ).not.toBeInTheDocument();
    });

    test("GitHub Login, Student ID", async () => {
      render(
        <QueryClientProvider client={queryClient}>
          <StaffTabComponent
            courseId={1}
            testIdPrefix={testId}
            currentUser={currentUserFixtures.instructorUser}
          />
        </QueryClientProvider>,
      );
      await waitFor(() => {
        expect(
          screen.getByTestId(`${rsTestId}-cell-row-0-col-id`),
        ).toBeInTheDocument();
      });

      const searchInput = screen.getByTestId(`${testId}-search`);
      const staffWithGithub = staffList[6].githubLogin;
      fireEvent.change(searchInput, {
        target: { value: staffWithGithub.toUpperCase() },
      });

      expect(
        screen.getByTestId(`${rsTestId}-cell-row-0-col-githubLogin`),
      ).toHaveTextContent(staffWithGithub);
      expect(
        screen.queryByTestId(`${rsTestId}-cell-row-1-col-firstName`),
      ).not.toBeInTheDocument();
    });
  });

  test("shows the Emails card, with the STAFF emails of this course, below the staff table", async () => {
    axiosMock
      .onGet("/api/coursestaff/course?courseId=7")
      .reply(200, courseStaffFixtures.threeStaff);
    axiosMock
      .onGet("/api/courses/emails")
      .reply(200, "a@ucsb.edu\r\nb@ucsb.edu");

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={7}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    const cardId = `${testId}-StaffEmailsCard`;
    const card = await screen.findByTestId(`${cardId}-card`);
    expect(screen.getByRole("button", { name: "Emails" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await waitFor(() =>
      expect(screen.getByTestId(`${cardId}-emails`)).toHaveValue(
        "a@ucsb.edu\nb@ucsb.edu",
      ),
    );

    const emailsRequests = axiosMock.history.get.filter(
      (request) => request.url === "/api/courses/emails",
    );
    expect(emailsRequests.length).toBe(1);
    expect(emailsRequests[0].params).toEqual({
      courseId: 7,
      type: "STAFF",
      format: "ONE_PER_LINE",
    });
    expect(emailsRequests[0].params).not.toHaveProperty("team");

    // the card comes after the staff table
    const table = screen.getByTestId(
      "InstructorCourseShowPage-CourseStaffTable",
    );
    expect(
      table.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  test("shows the Emails card to non-instructors too", async () => {
    axiosMock
      .onGet("/api/coursestaff/course?courseId=7")
      .reply(200, courseStaffFixtures.threeStaff);
    axiosMock.onGet("/api/courses/emails").reply(200, "a@ucsb.edu");

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={7}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
          isInstructor={false}
        />
      </QueryClientProvider>,
    );

    expect(
      await screen.findByTestId(`${testId}-StaffEmailsCard-card`),
    ).toBeInTheDocument();
  });

  test("adding a staff member refetches the emails", async () => {
    axiosMock
      .onGet("/api/coursestaff/course?courseId=7")
      .reply(200, courseStaffFixtures.threeStaff);
    axiosMock.onGet("/api/courses/emails").reply(200, "a@ucsb.edu");
    axiosMock.onPost("/api/coursestaff/post").reply(200);

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={7}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    const emailsRequests = () =>
      axiosMock.history.get.filter(
        (request) => request.url === "/api/courses/emails",
      );
    await waitFor(() => expect(emailsRequests().length).toBe(1));

    fireEvent.click(await screen.findByTestId(`${testId}-post-button`));
    await screen.findByTestId("CourseStaffForm-firstName");
    fireEvent.change(screen.getByTestId("CourseStaffForm-firstName"), {
      target: { value: "Chris" },
    });
    fireEvent.change(screen.getByTestId("CourseStaffForm-lastName"), {
      target: { value: "Gaucho" },
    });
    fireEvent.change(screen.getByTestId("CourseStaffForm-email"), {
      target: { value: "cgaucho@ucsb.edu" },
    });
    fireEvent.click(screen.getByTestId("CourseStaffForm-submit"));

    await waitFor(() => expect(axiosMock.history.post.length).toBe(1));
    await waitFor(() => expect(emailsRequests().length).toBe(2));
  });

  test("Upload Staff CSV button opens modal", async () => {
    axiosMock
      .onGet("/api/coursestaff/course?courseId=1")
      .reply(200, courseStaffFixtures.threeStaff);

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-CourseStaffTable`),
      ).toBeInTheDocument();
    });

    const uploadCsvButton = screen.getByTestId(`${testId}-csv-button`);
    expect(uploadCsvButton).not.toBeDisabled();
    expect(uploadCsvButton).toHaveTextContent("Upload Staff CSV");

    fireEvent.click(uploadCsvButton);

    await waitFor(() => {
      expect(screen.getByTestId(`${testId}-csv-modal`)).toBeInTheDocument();
    });

    expect(
      screen.getByTestId("CourseStaffCSVUploadForm-upload"),
    ).toBeInTheDocument();
    const modal = screen.getByTestId(`${testId}-csv-modal`);
    expect(modal).toHaveTextContent("Upload Staff CSV");
    expect(modal).toHaveClass("modal-dialog modal-dialog-centered");
  });

  test("CSV upload modal closes on close button", async () => {
    axiosMock
      .onGet("/api/coursestaff/course?courseId=1")
      .reply(200, courseStaffFixtures.threeStaff);

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-CourseStaffTable`),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId(`${testId}-csv-button`));
    await waitFor(() => {
      expect(screen.getByTestId(`${testId}-csv-modal`)).toBeInTheDocument();
    });

    const closeButton = screen.getByRole("button", { name: "Close" });
    fireEvent.click(closeButton);
    await waitFor(() => {
      expect(
        screen.queryByTestId(`${testId}-csv-modal`),
      ).not.toBeInTheDocument();
    });
  });

  test("CSV upload submits and invalidates cache", async () => {
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: Infinity,
        },
        mutations: {
          retry: false,
        },
      },
    });

    axiosMock
      .onGet("/api/coursestaff/course?courseId=7")
      .reply(200, courseStaffFixtures.threeStaff);
    axiosMock.onGet("/api/courses/emails").reply(200, "a@ucsb.edu");
    axiosMock
      .onPost("/api/coursestaff/upload/csv")
      .reply(200, { count: 2, errors: [] });

    render(
      <QueryClientProvider client={queryClientSpecific}>
        <ArbitraryTestQueryComponent />
        <StaffTabComponent
          courseId={7}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    // Use findByTestId (same pattern as the working "StaffForm submit" test)
    const csvButton = await screen.findByTestId(`${testId}-csv-button`);
    const updateCountBefore = queryClientSpecific.getQueryState([
      "/api/coursestaff/course?courseId=7",
    ]).dataUpdateCount;
    const emailsRequests = () =>
      axiosMock.history.get.filter(
        (request) => request.url === "/api/courses/emails",
      );
    const emailsRequestsBefore = emailsRequests().length;

    fireEvent.click(csvButton);
    await waitFor(() => {
      expect(screen.getByTestId(`${testId}-csv-modal`)).toBeInTheDocument();
    });

    const file = new File(
      ["firstName,lastName,email\nChris,Gaucho,cgaucho@ucsb.edu"],
      "staff.csv",
      { type: "text/csv" },
    );
    const input = screen.getByTestId("CourseStaffCSVUploadForm-upload");
    await userEvent.upload(input, file);

    await userEvent.click(
      screen.getByTestId("CourseStaffCSVUploadForm-submit"),
    );

    await waitFor(() => expect(axiosMock.history.post.length).toEqual(1));
    expect(axiosMock.history.post[0].url).toBe("/api/coursestaff/upload/csv");
    expect(axiosMock.history.post[0].params).toEqual({ courseId: 7 });
    expect(axiosMock.history.post[0].data.get("file")).toBe(file);
    expect(
      await screen.findByText("Staff added: 2. Rows not imported: 0."),
    ).toBeInTheDocument();
    expect(mockToast).not.toBeCalled();

    await waitFor(() => {
      expect(
        queryClientSpecific.getQueryState([
          "/api/coursestaff/course?courseId=7",
        ]).dataUpdateCount,
      ).toEqual(updateCountBefore + 1);
    });
    // the Emails card shows the staff, so it is refetched too
    await waitFor(() =>
      expect(emailsRequests().length).toBe(emailsRequestsBefore + 1),
    );

    await waitFor(() => {
      expect(
        screen.queryByTestId(`${testId}-csv-modal`),
      ).not.toBeInTheDocument();
    });
  });

  test("CSV upload keeps the form open and shows a readable error on failure", async () => {
    const queryClientSpecific = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
        mutations: {
          retry: false,
        },
      },
    });

    axiosMock
      .onGet("/api/coursestaff/course?courseId=1")
      .reply(200, courseStaffFixtures.threeStaff);
    axiosMock
      .onPost("/api/coursestaff/upload/csv")
      .reply(400, { message: "Invalid CSV format" });

    render(
      <QueryClientProvider client={queryClientSpecific}>
        <StaffTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-CourseStaffTable`),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId(`${testId}-csv-button`));
    await waitFor(() => {
      expect(screen.getByTestId(`${testId}-csv-modal`)).toBeInTheDocument();
    });

    const file = new File(["bad,headers\nfoo,bar"], "staff.csv", {
      type: "text/csv",
    });
    const input = screen.getByTestId("CourseStaffCSVUploadForm-upload");
    await userEvent.upload(input, file);

    await userEvent.click(
      screen.getByTestId("CourseStaffCSVUploadForm-submit"),
    );

    await waitFor(() => expect(axiosMock.history.post.length).toEqual(1));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid CSV format",
    );
    expect(screen.getByTestId(`${testId}-csv-modal`)).toBeInTheDocument();
    expect(screen.getByTestId("CourseStaffCSVUploadForm-submit")).toBeEnabled();
    expect(mockToastError).not.toBeCalled();
  });

  test("CSV help icon opens help page", async () => {
    const openSpy = vi.fn();
    window.open = openSpy;

    axiosMock
      .onGet("/api/coursestaff/course?courseId=1")
      .reply(200, courseStaffFixtures.threeStaff);

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-CourseStaffTable`),
      ).toBeInTheDocument();
    });

    const infoIcon = screen.getByTestId(`${testId}-csv-info-icon`);
    expect(infoIcon).toHaveStyle({
      position: "absolute",
      top: "50%",
      transform: "translateY(-50%)",
      color: "#fff",
      cursor: "pointer",
      userSelect: "none",
    });
    expect(infoIcon.style.right).toBe("0.75rem");
    expect(infoIcon.style.fontSize).toBe("0.9rem");
    fireEvent.click(infoIcon);
    expect(openSpy).toHaveBeenCalledWith(
      "/help/csv#staff-information",
      "_blank",
    );
  });

  test("Download Staff CSV help icon has correct styles and opens help page", async () => {
    const openSpy = vi.fn();
    window.open = openSpy;

    axiosMock
      .onGet("/api/coursestaff/course?courseId=1")
      .reply(200, courseStaffFixtures.threeStaff);

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-CourseStaffTable`),
      ).toBeInTheDocument();
    });

    const infoIcon = screen.getByTestId(`${testId}-download-csv-info-icon`);
    expect(infoIcon).toHaveStyle({
      position: "absolute",
      top: "50%",
      transform: "translateY(-50%)",
      color: "#fff",
      cursor: "pointer",
      userSelect: "none",
    });
    expect(infoIcon.style.right).toBe("0.75rem");
    expect(infoIcon.style.fontSize).toBe("0.9rem");

    fireEvent.click(infoIcon);
    expect(openSpy).toHaveBeenCalledWith(
      "/help/csv#staff-information",
      "_blank",
    );
  });

  test("the Download Staff CSV help icon has a tooltip", async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={7}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    fireEvent.mouseOver(
      await screen.findByTestId(`${testId}-download-csv-info-icon`),
    );
    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveAttribute("id", "csv-download-help-tooltip");
    // the button is at the right edge of the page, so the tooltip is on the left
    expect(tooltip).toHaveClass("bs-tooltip-start");
    expect(tooltip).toHaveTextContent(
      "Staff CSV Download Format Help (same format as upload)",
    );
  });

  test("the Upload Staff CSV help icon has a tooltip", async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={7}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    fireEvent.mouseOver(await screen.findByTestId(`${testId}-csv-info-icon`));
    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveAttribute("id", "csv-help-tooltip");
    expect(tooltip).toHaveClass("bs-tooltip-end");
    expect(tooltip).toHaveTextContent("Staff CSV Upload Format Help");
  });

  test("Download Staff CSV button is enabled and triggers download on click", async () => {
    const download = vi.fn();
    window.open = (a, b) => download(a, b);

    render(
      <QueryClientProvider client={queryClient}>
        <StaffTabComponent
          courseId={1}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
    );

    // Wait for table to render
    await waitFor(() => {
      expect(
        screen.getByTestId(`${testId}-CourseStaffTable`),
      ).toBeInTheDocument();
    });

    const downloadCsvButton = screen.getByTestId(
      `${testId}-download-csv-button`,
    );
    expect(downloadCsvButton).toBeInTheDocument();
    expect(downloadCsvButton).toBeEnabled();

    fireEvent.click(downloadCsvButton);
    await waitFor(() => expect(download).toBeCalled());
    expect(download).toBeCalledWith(
      "/api/csv/coursestaff?courseId=1",
      "_blank",
    );
  });

  test("Create Staff Member Modals closes on close button", async () => {
    const download = vi.fn();
    window.open = (a, b) => download(a, b);
    axiosMock
      .onGet("/api/coursestaff/course?courseId=1")
      .reply(200, courseStaffFixtures.threeStaff);

    render(
      <QueryClientProvider client={queryClient}>
        <ArbitraryTestQueryComponent />
        <StaffTabComponent
          courseId={7}
          testIdPrefix={testId}
          currentUser={currentUserFixtures.instructorUser}
        />
      </QueryClientProvider>,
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
  });
});

import StaffTabComponent from "main/components/TabComponent/StaffTabComponent";
import { currentUserFixtures } from "fixtures/currentUserFixtures";
import { courseStaffFixtures } from "fixtures/courseStaffFixtures";
import coursesFixtures from "fixtures/coursesFixtures";
import { MixedResults } from "../CourseStaff/CourseStaffCSVUploadResult.stories";
import { http, HttpResponse } from "msw";
import { toast } from "react-toastify";
import { expect, userEvent, within } from "storybook/test";

const course = { ...coursesFixtures.oneCourseWithEachStatus[0], id: 7 };
const staff = courseStaffFixtures.threeStaff.map((member, index) => ({
  ...member,
  course,
  githubLogin: ["johnprof", "janeinstr", null][index],
  orgStatus: ["OWNER", "MEMBER", "INVITED"][index],
}));
const importedStaff = {
  id: 90,
  course,
  firstName: "Casey",
  lastName: "Gaucho",
  email: "caseygaucho@ucsb.edu",
  githubLogin: null,
  orgStatus: "JOINCOURSE",
};

export default {
  title: "components/TabComponent/StaffTabComponent",
  component: StaffTabComponent,
  args: {
    courseId: course.id,
    testIdPrefix: "StaffTabComponent",
    currentUser: currentUserFixtures.instructorUser,
    isInstructor: true,
  },
  argTypes: {
    courseId: { control: false },
    currentUser: { control: false },
    testIdPrefix: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Standalone staff roster with instructor and non-instructor views. Search Mark, janeinstr, or an email; inspect status tooltips and switch the Emails format. Add, edit, and delete update the local roster and email list. Uploading any CSV adds the deterministic Casey Gaucho example (the file is not parsed). CSV help displays a preview toast. Reopening a story resets its data.",
      },
    },
  },
};

function staffStory(initialStaff, args = {}) {
  let members = structuredClone(initialStaff);
  let nextId = 100;

  return {
    args,
    beforeEach: () => {
      members = structuredClone(initialStaff);
      nextId = 100;
      const originalOpen = window.open;
      window.open = (url) => {
        toast(`Storybook preview: would open ${url}`);
        return null;
      };
      return () => {
        window.open = originalOpen;
      };
    },
    parameters: {
      msw: {
        handlers: [
          http.get("/api/coursestaff/course", () => HttpResponse.json(members)),
          http.get("/api/courses/emails", ({ request }) => {
            const format = new URL(request.url).searchParams.get("format");
            return HttpResponse.text(
              members
                .map((member) => member.email)
                .join(format === "COMMA_SEPARATED" ? "," : "\r\n"),
            );
          }),
          http.post("/api/coursestaff/post", ({ request }) => {
            const member = {
              ...importedStaff,
              ...Object.fromEntries(new URL(request.url).searchParams),
              id: nextId++,
            };
            members = [...members, member];
            return HttpResponse.json(member);
          }),
          http.post("/api/coursestaff/upload/csv", () => {
            const created = members.some(
              (member) => member.id === importedStaff.id,
            )
              ? 0
              : 1;
            if (created) members = [...members, structuredClone(importedStaff)];
            return HttpResponse.json({ count: created, errors: [] });
          }),
          http.put("/api/coursestaff", ({ request }) => {
            const params = new URL(request.url).searchParams;
            members = members.map((member) =>
              member.id === Number(params.get("id"))
                ? { ...member, ...Object.fromEntries(params), id: member.id }
                : member,
            );
            return HttpResponse.json({});
          }),
          http.delete("/api/coursestaff/delete", ({ request }) => {
            const id = Number(new URL(request.url).searchParams.get("id"));
            members = members.filter((member) => member.id !== id);
            return HttpResponse.json({});
          }),
        ],
      },
    },
  };
}

export const InstructorStaff = staffStory(staff);

const existingStaff = {
  id: 1,
  firstName: "Casey",
  lastName: "Reviewer",
  email: "staff.review@example.com",
  orgStatus: "PENDING",
};
let duplicateStoryStaff;

export const DuplicateEmail = {
  args: { testIdPrefix: "StaffTab" },
  loaders: [
    () => {
      duplicateStoryStaff = [existingStaff];
      return {};
    },
  ],
  parameters: {
    msw: {
      handlers: [
        http.get("/api/coursestaff/course", () =>
          HttpResponse.json(duplicateStoryStaff),
        ),
        http.get("/api/courses/emails", () =>
          HttpResponse.text(
            duplicateStoryStaff.map((member) => member.email).join(","),
          ),
        ),
        http.post("/api/coursestaff/post", ({ request }) => {
          const params = new URL(request.url).searchParams;
          const email = params.get("email").trim();
          if (duplicateStoryStaff.some((member) => member.email === email)) {
            return HttpResponse.json(
              {
                message: `${email} is already on this course's staff. Enter a different email address to add another staff member.`,
              },
              { status: 409 },
            );
          }
          const added = {
            id: duplicateStoryStaff.length + 1,
            firstName: params.get("firstName"),
            lastName: params.get("lastName"),
            email,
            orgStatus: "PENDING",
          };
          duplicateStoryStaff = [...duplicateStoryStaff, added];
          return HttpResponse.json(added);
        }),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    // The modal is rendered in a portal outside the story's canvas.
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      page.getByRole("button", { name: "Add Staff Member" }),
    );
    await userEvent.type(page.getByLabelText("First Name"), "Casey");
    await userEvent.type(page.getByLabelText("Last Name"), "Reviewer");
    await userEvent.type(page.getByLabelText("Email"), existingStaff.email);
    await userEvent.click(page.getByRole("button", { name: "Create" }));
    await expect(page.findByRole("alert")).resolves.toHaveTextContent(
      "staff.review@example.com is already on this course's staff.",
    );
  },
};

export const EmptyStaff = staffStory([]);

export const NonInstructor = staffStory(staff, {
  currentUser: currentUserFixtures.userOnly,
  isInstructor: false,
});

const csvHandlers = (result, status = 200) => [
  http.get("/api/coursestaff/course", () =>
    HttpResponse.json(courseStaffFixtures.threeStaff),
  ),
  http.get("/api/courses/emails", () => HttpResponse.text("staff@example.com")),
  http.post("/api/coursestaff/upload/csv", () =>
    HttpResponse.json(result, { status }),
  ),
];

export const CsvMixedResults = {
  parameters: { msw: csvHandlers(MixedResults.args.result) },
};

export const CsvAllValid = {
  parameters: { msw: csvHandlers({ count: 2, errors: [] }) },
};

export const CsvAllRejected = {
  parameters: { msw: csvHandlers({ ...MixedResults.args.result, count: 0 }) },
};

export const CsvInvalidFile = {
  parameters: {
    msw: csvHandlers(
      {
        message:
          "CSV headers do not match expected format. Expected: firstName,lastName,email",
      },
      400,
    ),
  },
};

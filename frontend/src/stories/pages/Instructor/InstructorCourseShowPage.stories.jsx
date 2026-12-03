import { apiCurrentUserFixtures } from "fixtures/currentUserFixtures";
import { systemInfoFixtures } from "fixtures/systemInfoFixtures";
import { http, HttpResponse } from "msw";
import MockDate from "mockdate";

import {
  withRouter,
  reactRouterParameters,
} from "storybook-addon-remix-react-router";

import InstructorCourseShowPage from "main/pages/Instructor/InstructorCourseShowPage";
import coursesFixtures from "fixtures/coursesFixtures";
import { rosterStudentFixtures } from "fixtures/rosterStudentFixtures";
import { courseStaffFixtures } from "fixtures/courseStaffFixtures";
import { teamsFixtures } from "fixtures/TeamsFixtures";
import { showOrganizationAgeWarning } from "fixtures/courseWarningFixtures";
import { jobsByCourseFixtures } from "fixtures/jobsByCourseFixtures";
import { sectionsFixtures } from "fixtures/sectionsFixtures";
import { dokkuAccountTranslationsFixtures } from "fixtures/dokkuAccountTranslationsFixtures";
import { dokkuAdminEmailsFixtures } from "fixtures/dokkuAdminEmailsFixtures";
import { dokkuTeamAppsFixtures } from "fixtures/dokkuTeamAppsFixtures";
import { dokkuTeamHostsFixtures } from "fixtures/dokkuTeamHostsFixtures";
import { newAssignmentsFixtures } from "fixtures/newAssignmentsFixtures";
import { apiKeysFixtures, apiKeysFixturesNow } from "fixtures/apiKeysFixtures";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";

export default {
  title: "pages/Instructor/InstructorCourseShowPage",
  component: InstructorCourseShowPage,
  decorators: [withRouter],
  parameters: {
    reactRouter: reactRouterParameters({
      location: {
        pathParams: { id: "7" },
      },
      routing: { path: "/instructor/courses/:id" },
    }),
  },
};

const Template = () => <InstructorCourseShowPage />;

const exampleCourse = {
  ...coursesFixtures.oneCourseWithEachStatus[0],
  id: 7,
  createdByEmail: "phtcon@ucsb.edu",
};

const rosterStudents = rosterStudentFixtures.threeStudents;
const courseStaff = courseStaffFixtures.threeStaff;
const courseJobs = jobsByCourseFixtures.threeJobs;

export const ExampleCourseNoStudents = Template.bind({});
ExampleCourseNoStudents.args = {
  suppressMemoryRouter: true,
};

const basicHandlers = [
  http.get("/api/currentUser", () => {
    return HttpResponse.json(apiCurrentUserFixtures.adminUser);
  }),
  http.get("/api/systemInfo", () => {
    return HttpResponse.json(systemInfoFixtures.showingNeither);
  }),
  http.get("/api/courses/7", () => {
    return HttpResponse.json(exampleCourse, {
      status: 200,
    });
  }),
  http.get("/api/teams/all", () => {
    return HttpResponse.json(teamsFixtures.teams, { status: 200 });
  }),
  http.get("/api/courses/emails", ({ request }) => {
    const format = new URL(request.url).searchParams.get("format");
    const type = new URL(request.url).searchParams.get("type");
    const team = new URL(request.url).searchParams.get("team");
    const studentEmails = team
      ? []
      : rosterStudents.map((student) => student.email);
    const staffEmails = team ? [] : courseStaff.map((staff) => staff.email);
    const emails =
      type === "ALL"
        ? studentEmails.concat(staffEmails)
        : type === "STAFF"
          ? staffEmails
          : studentEmails;
    return HttpResponse.text(
      format === "COMMA_SEPARATED" ? emails.join(",") : emails.join("\r\n"),
      { status: 200 },
    );
  }),
  http.post("/api/repos/createRepos", ({ request }) => {
    window.alert(
      `Would have made HTTP request: ${request.method} ${request.url}`,
    );
    return HttpResponse.json([], {
      status: 200,
    });
  }),
  http.post("/api/rosterstudents/post", ({ request }) => {
    window.alert(
      `Would have made HTTP request: ${request.method} ${request.url}`,
    );
    return HttpResponse.json([], {
      status: 200,
    });
  }),
  http.put("/api/rosterstudents/update", ({ request }) => {
    window.alert(
      `Would have made HTTP request: ${request.method} ${request.url}`,
    );
    return HttpResponse.json([], {
      status: 200,
    });
  }),
  http.post("/api/coursestaff/post", ({ request }) => {
    window.alert(
      `Would have made HTTP request: ${request.method} ${request.url}`,
    );
    return HttpResponse.json([], {
      status: 200,
    });
  }),
  http.put("/api/coursestaff", ({ request }) => {
    window.alert(
      `Would have made HTTP request: ${request.method} ${request.url}`,
    );
    return HttpResponse.json([], {
      status: 200,
    });
  }),

  http.delete("/api/rosterstudents/delete", ({ request }) => {
    window.alert(
      `Would have made HTTP request: ${request.method} ${request.url}`,
    );
    return HttpResponse.json([], {
      status: 200,
    });
  }),
  http.delete("/api/coursestaff/delete", ({ request }) => {
    window.alert(
      `Would have made HTTP request: ${request.method} ${request.url}`,
    );
    return HttpResponse.json([], {
      status: 200,
    });
  }),
  http.post("/api/rosterstudents/upload/csv", async ({ request }) => {
    window.alert(
      `Would have made HTTP request: ${request.method} ${request.url}`,
    );
    return HttpResponse.json([], {
      status: 200,
    });
  }),
];

ExampleCourseNoStudents.parameters = {
  msw: {
    handlers: [
      ...basicHandlers,
      http.get("/api/rosterStudents/course/7", () => {
        return HttpResponse.json([], {
          status: 200,
        });
      }),
      http.get("/api/coursestaff/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/jobs/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
    ],
  },
};

export const ExampleCourseThreeStudents = Template.bind({});
ExampleCourseThreeStudents.args = {
  suppressMemoryRouter: true,
};
ExampleCourseThreeStudents.parameters = {
  msw: {
    handlers: [
      ...basicHandlers,
      http.get("/api/rosterStudents/course/7", () => {
        return HttpResponse.json(rosterStudents, {
          status: 200,
        });
      }),
      http.get("/api/coursestaff/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/jobs/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
    ],
  },
};

export const ExampleCourseThreeStudentsThreeStaff = Template.bind({});
ExampleCourseThreeStudentsThreeStaff.args = {
  suppressMemoryRouter: true,
};
ExampleCourseThreeStudentsThreeStaff.parameters = {
  msw: {
    handlers: [
      ...basicHandlers,
      http.get("/api/rosterStudents/course/7", () => {
        return HttpResponse.json(rosterStudents, {
          status: 200,
        });
      }),
      http.get("/api/coursestaff/course", ({ request }) => {
        const url = new URL(request.url);
        const courseId = url.searchParams.get("courseId");
        if (courseId === "7") {
          return HttpResponse.json(courseStaff, {
            status: 200,
          });
        }
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/teams/all", () => {
        return HttpResponse.json(teamsFixtures.teams, { status: 200 });
      }),
      http.get("/api/jobs/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
    ],
  },
};

export const ExampleWithOrganizationAgeWarning = Template.bind({});
ExampleWithOrganizationAgeWarning.args = {
  suppressMemoryRouter: true,
};
ExampleWithOrganizationAgeWarning.parameters = {
  msw: {
    handlers: [
      ...basicHandlers,
      http.get("/api/rosterStudents/course/7", () => {
        return HttpResponse.json(rosterStudents, {
          status: 200,
        });
      }),
      http.get("/api/coursestaff/course", ({ request }) => {
        const url = new URL(request.url);
        const courseId = url.searchParams.get("courseId");
        if (courseId === "7") {
          return HttpResponse.json(courseStaff, {
            status: 200,
          });
        }
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/teams/all", () => {
        return HttpResponse.json(teamsFixtures.teams, { status: 200 });
      }),
      http.get("/api/courses/warnings/7", () =>
        HttpResponse.json(showOrganizationAgeWarning),
      ),
      http.get("/api/jobs/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
    ],
  },
};

export const ExampleCourseThreeStudentsThreeStaffsThreeJobs = Template.bind({});
ExampleCourseThreeStudentsThreeStaffsThreeJobs.args = {
  suppressMemoryRouter: true,
};
ExampleCourseThreeStudentsThreeStaffsThreeJobs.parameters = {
  msw: {
    handlers: [
      ...basicHandlers,
      http.get("/api/rosterStudents/course/7", () => {
        return HttpResponse.json(rosterStudents, {
          status: 200,
        });
      }),
      http.get("/api/coursestaff/course", ({ request }) => {
        const url = new URL(request.url);
        const courseId = url.searchParams.get("courseId");
        if (courseId === "7") {
          return HttpResponse.json(courseStaff, {
            status: 200,
          });
        }
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/teams/all", () => {
        return HttpResponse.json(teamsFixtures.teams, { status: 200 });
      }),
      http.get("/api/jobs/course", ({ request }) => {
        const url = new URL(request.url);
        const courseId = url.searchParams.get("courseId");
        if (courseId === "7") {
          return HttpResponse.json(courseJobs, { status: 200 });
        }
        return HttpResponse.json([], { status: 200 });
      }),
    ],
  },
};

export const ExampleCourseWithSectionsTab = Template.bind({});
ExampleCourseWithSectionsTab.args = {
  suppressMemoryRouter: true,
};
ExampleCourseWithSectionsTab.parameters = {
  msw: {
    handlers: [
      ...basicHandlers,
      http.get("/api/rosterStudents/course/7", () => {
        return HttpResponse.json(rosterStudents, {
          status: 200,
        });
      }),
      http.get("/api/coursestaff/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/jobs/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/course/options", () => {
        return HttpResponse.json(
          {
            ENABLE_CANVAS: false,
            TRANSLATE_SECTIONS: true,
            DOKKU_MANAGER: false,
            ENABLE_API_KEYS: false,
          },
          { status: 200 },
        );
      }),
      http.get("/api/courses/7/sections", () => {
        return HttpResponse.json(sectionsFixtures.threeSections, {
          status: 200,
        });
      }),
      http.post("/api/courses/7/sections", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json({}, { status: 200 });
      }),
      http.put("/api/courses/7/sections/:id", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json({}, { status: 200 });
      }),
      http.delete("/api/courses/7/sections/:id", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json({}, { status: 200 });
      }),
    ],
  },
};

export const ExampleCourseWithDokkuTab = Template.bind({});
ExampleCourseWithDokkuTab.args = {
  suppressMemoryRouter: true,
};
ExampleCourseWithDokkuTab.parameters = {
  msw: {
    handlers: [
      ...basicHandlers,
      http.get("/api/rosterStudents/course/7", () => {
        return HttpResponse.json(rosterStudents, {
          status: 200,
        });
      }),
      http.get("/api/coursestaff/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/jobs/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/course/options", () => {
        return HttpResponse.json(
          {
            ENABLE_CANVAS: false,
            TRANSLATE_SECTIONS: false,
            DOKKU_MANAGER: true,
            ENABLE_API_KEYS: false,
          },
          { status: 200 },
        );
      }),
      http.get("/api/dokku/translations", () => {
        return HttpResponse.json(
          dokkuAccountTranslationsFixtures.threeTranslations,
          { status: 200 },
        );
      }),
      http.get("/api/dokku/users_list_header", () => {
        return HttpResponse.text("eci,dokku-00\neci,dokku-01", {
          status: 200,
        });
      }),
      http.get("/api/dokku/hosts", () => {
        return HttpResponse.json(dokkuTeamHostsFixtures.threeTeams, {
          status: 200,
        });
      }),
      http.get("/api/dokku/teamapps", () => {
        return HttpResponse.json(dokkuTeamAppsFixtures.threeTeamApps, {
          status: 200,
        });
      }),
      http.get("/api/dokku/adminemails", () => {
        return HttpResponse.json(dokkuAdminEmailsFixtures.fourApps, {
          status: 200,
        });
      }),
      http.put("/api/dokku/hosts", async ({ request }) => {
        const body = await request.text();
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url} with body:\n${body}`,
        );
        return HttpResponse.json(dokkuTeamHostsFixtures.threeTeams, {
          status: 200,
        });
      }),
      http.all("/api/dokku/teamapps", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json(dokkuTeamAppsFixtures.oneTeamApp[0], {
          status: 200,
        });
      }),
      http.post("/api/dokku/teamapps/upload/csv", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json(dokkuTeamAppsFixtures.uploadAllAccepted, {
          status: 200,
        });
      }),
      http.put("/api/dokku/users_list_header", async ({ request }) => {
        const body = await request.text();
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url} with body:\n${body}`,
        );
        return HttpResponse.text(body, { status: 200 });
      }),
      http.post("/api/dokku/translations", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json({}, { status: 200 });
      }),
      http.put("/api/dokku/translations", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json({}, { status: 200 });
      }),
      http.delete("/api/dokku/translations", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json({}, { status: 200 });
      }),
    ],
  },
};

export const ExampleCourseWithApiKeysTab = Template.bind({});
ExampleCourseWithApiKeysTab.args = {
  suppressMemoryRouter: true,
};
// The API Keys tab warns about keys that expire soon, counting from the
// current date. Freeze the date so that the story looks the same every day.
ExampleCourseWithApiKeysTab.beforeEach = () => {
  MockDate.set(apiKeysFixturesNow);
  return () => MockDate.reset();
};
ExampleCourseWithApiKeysTab.parameters = {
  msw: {
    handlers: [
      ...basicHandlers,
      http.get("/api/rosterStudents/course/7", () => {
        return HttpResponse.json(rosterStudents, {
          status: 200,
        });
      }),
      http.get("/api/coursestaff/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/jobs/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/course/options", () => {
        return HttpResponse.json(
          {
            ENABLE_CANVAS: false,
            TRANSLATE_SECTIONS: false,
            DOKKU_MANAGER: false,
            ENABLE_API_KEYS: true,
          },
          { status: 200 },
        );
      }),
      http.get("/api/courses/key", () => {
        return HttpResponse.json(apiKeysFixtures.severalKeys, {
          status: 200,
        });
      }),
      http.post("/api/courses/key", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json(apiKeysFixtures.issuedKey, { status: 200 });
      }),
      http.delete("/api/courses/key", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json(
          { message: "API key revoked" },
          { status: 200 },
        );
      }),
    ],
  },
};

const catmeCourseParameters = (enabled) => ({
  msw: {
    handlers: [
      ...basicHandlers,
      http.get("/api/rosterStudents/course/7", () =>
        HttpResponse.json(rosterStudents),
      ),
      http.get("/api/coursestaff/course", () => HttpResponse.json([])),
      http.get("/api/jobs/course", () => HttpResponse.json([])),
      http.get("/api/course/options", () =>
        HttpResponse.json({ ENABLE_CATME: enabled }),
      ),
    ],
  },
});

export const CATMEDisabled = Template.bind({});
CATMEDisabled.args = { suppressMemoryRouter: true };
CATMEDisabled.parameters = catmeCourseParameters(false);

export const CATMEEnabled = Template.bind({});
CATMEEnabled.args = { suppressMemoryRouter: true };
CATMEEnabled.parameters = catmeCourseParameters(true);

export const ExampleCourseWithEduDoraTab = Template.bind({});
ExampleCourseWithEduDoraTab.args = {
  suppressMemoryRouter: true,
};
ExampleCourseWithEduDoraTab.parameters = {
  msw: {
    handlers: [
      ...basicHandlers,
      http.get("/api/rosterStudents/course/7", () => {
        return HttpResponse.json(rosterStudents, {
          status: 200,
        });
      }),
      http.get("/api/coursestaff/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/jobs/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/course/options", () => {
        return HttpResponse.json(
          {
            ENABLE_CANVAS: false,
            TRANSLATE_SECTIONS: false,
            DOKKU_MANAGER: false,
            ENABLE_API_KEYS: false,
            ENABLE_EDUDORA: true,
          },
          { status: 200 },
        );
      }),
    ],
  },
};

export const ExampleCourseWithTeamProjectsTab = Template.bind({});
ExampleCourseWithTeamProjectsTab.args = {
  suppressMemoryRouter: true,
};
ExampleCourseWithTeamProjectsTab.parameters = {
  msw: {
    handlers: [
      ...basicHandlers,
      http.get("/api/rosterStudents/course/7", () => {
        return HttpResponse.json(rosterStudents, {
          status: 200,
        });
      }),
      http.get("/api/coursestaff/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/jobs/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/course/options", () => {
        return HttpResponse.json(
          {
            ENABLE_CANVAS: false,
            TRANSLATE_SECTIONS: false,
            DOKKU_MANAGER: false,
            ENABLE_API_KEYS: false,
            TRACK_TEAM_PROJECTS: true,
          },
          { status: 200 },
        );
      }),
      http.get("/api/teams/all", () => {
        return HttpResponse.json(teamProjectsFixtures.teams, { status: 200 });
      }),
      http.get("/api/teamprojects", () => {
        return HttpResponse.json(teamProjectsFixtures.threeProjects, {
          status: 200,
        });
      }),
      http.get("/api/teamprojects/dashboard", () => {
        return HttpResponse.json(teamProjectsFixtures.dashboardRows, {
          status: 200,
        });
      }),
    ],
  },
};

// The Team Projects tab, with the Team Project Dashboard open. Clicking a
// team on it goes to that team on the Teams tab.
function dashboardOpen(Story) {
  window.localStorage.setItem("frontiers.teamProjects.7.dashboardCard", "true");
  window.localStorage.removeItem("frontiers.teamProjects.7.setUpCard");
  return <Story />;
}

export const ExampleCourseWithTeamProjectDashboard = Template.bind({});
ExampleCourseWithTeamProjectDashboard.args = {
  suppressMemoryRouter: true,
};
ExampleCourseWithTeamProjectDashboard.decorators = [dashboardOpen];
ExampleCourseWithTeamProjectDashboard.parameters = {
  reactRouter: reactRouterParameters({
    location: {
      pathParams: { id: "7" },
      searchParams: { tab: "team-projects" },
    },
    routing: { path: "/instructor/courses/:id" },
  }),
  msw: ExampleCourseWithTeamProjectsTab.parameters.msw,
};

export const ExampleCourseWithNewAssignmentsTab = Template.bind({});
ExampleCourseWithNewAssignmentsTab.args = {
  suppressMemoryRouter: true,
};
ExampleCourseWithNewAssignmentsTab.parameters = {
  msw: {
    handlers: [
      ...basicHandlers,
      http.get("/api/rosterStudents/course/7", () => {
        return HttpResponse.json(rosterStudents, {
          status: 200,
        });
      }),
      http.get("/api/coursestaff/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/jobs/course", () => {
        return HttpResponse.json([], { status: 200 });
      }),
      http.get("/api/course/options", () => {
        return HttpResponse.json(
          {
            ENABLE_CANVAS: false,
            TRANSLATE_SECTIONS: false,
            DOKKU_MANAGER: false,
            ENABLE_API_KEYS: false,
            NEW_ASSIGNMENT_FEATURES: true,
          },
          { status: 200 },
        );
      }),
      http.get("/api/assignments", () => {
        return HttpResponse.json(newAssignmentsFixtures.threeAssignments, {
          status: 200,
        });
      }),
      http.get("/api/jobs/course/logs/tail", () => {
        return HttpResponse.json(
          {
            status: "complete",
            lines: [
              {
                id: 1,
                jobId: 12,
                message: "Creating repository lab01-cgaucho",
              },
              { id: 2, jobId: 12, message: "Done" },
            ],
          },
          { status: 200 },
        );
      }),
      http.post("/api/assignments/launch", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json(newAssignmentsFixtures.savedWithJob, {
          status: 200,
        });
      }),
      http.post("/api/assignments/post", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json(newAssignmentsFixtures.savedWithJob, {
          status: 200,
        });
      }),
      http.put("/api/assignments/put", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json(newAssignmentsFixtures.savedWithJob, {
          status: 200,
        });
      }),
      http.delete("/api/assignments/:id", ({ request }) => {
        window.alert(
          `Would have made HTTP request: ${request.method} ${request.url}`,
        );
        return HttpResponse.json({}, { status: 200 });
      }),
    ],
  },
};

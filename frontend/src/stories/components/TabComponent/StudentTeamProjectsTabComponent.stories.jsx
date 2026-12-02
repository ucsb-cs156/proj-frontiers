import React from "react";
import StudentTeamProjectsTabComponent from "main/components/TabComponent/StudentTeamProjectsTabComponent";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";
import { studentTeamCardStorageKey } from "main/utils/teamProjectsUtils";
import { http, HttpResponse } from "msw";

export default {
  title: "components/TabComponent/StudentTeamProjectsTabComponent",
  component: StudentTeamProjectsTabComponent,
};

const Template = (args) => {
  return <StudentTeamProjectsTabComponent {...args} />;
};

// The first team's card is shown open, and the second one closed, every time
const firstTeamOpen = (Story) => {
  const [first, second] = teamProjectsFixtures.studentTeams;
  window.localStorage.setItem(
    studentTeamCardStorageKey(7, first.teamId),
    "true",
  );
  window.localStorage.removeItem(studentTeamCardStorageKey(7, second.teamId));
  return <Story />;
};

export const Default = Template.bind({});
Default.args = {
  courseId: 7,
  testIdPrefix: "StudentTeamProjectsTabComponent",
};
Default.decorators = [firstTeamOpen];
Default.parameters = {
  msw: [
    http.get("/api/teamprojects/student", () => {
      return HttpResponse.json(teamProjectsFixtures.studentTeams, {
        status: 200,
      });
    }),
    http.get("/api/teamprojects/student/dashboard", () => {
      return HttpResponse.json(teamProjectsFixtures.dashboardRows.slice(0, 2), {
        status: 200,
      });
    }),
  ],
};

export const NoTeams = Template.bind({});
NoTeams.args = {
  courseId: 7,
  testIdPrefix: "StudentTeamProjectsTabComponent",
};
NoTeams.parameters = {
  msw: [
    http.get("/api/teamprojects/student", () => {
      return HttpResponse.json([], { status: 200 });
    }),
  ],
};

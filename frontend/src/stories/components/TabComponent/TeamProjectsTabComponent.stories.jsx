import React from "react";
import TeamProjectsTabComponent from "main/components/TabComponent/TeamProjectsTabComponent";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";
import { setUpTeamProjectsCardStorageKey } from "main/utils/teamProjectsUtils";
import { http, HttpResponse } from "msw";

export default {
  title: "components/TabComponent/TeamProjectsTabComponent",
  component: TeamProjectsTabComponent,
};

const Template = (args) => {
  return <TeamProjectsTabComponent {...args} />;
};

// The Set up Team Projects card remembers whether it was left open; this
// story always shows it open.
const startsOpen = (Story) => {
  window.localStorage.setItem(setUpTeamProjectsCardStorageKey(7), "true");
  return <Story />;
};

export const Default = Template.bind({});
Default.args = {
  courseId: 7,
  testIdPrefix: "TeamProjectsTabComponent",
};
Default.decorators = [startsOpen];
Default.parameters = {
  msw: [
    http.get("/api/teamprojects", () => {
      return HttpResponse.json(teamProjectsFixtures.threeProjects, {
        status: 200,
      });
    }),
    http.get("/api/teams/all", () => {
      return HttpResponse.json(teamProjectsFixtures.teams, { status: 200 });
    }),
    http.get("/api/teamprojects/check", () => {
      return HttpResponse.json(teamProjectsFixtures.checkOk, { status: 200 });
    }),
  ],
};

import React from "react";
import StudentTeamProjectsCard from "main/components/TeamProjects/StudentTeamProjectsCard";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";
import { studentTeamCardStorageKey } from "main/utils/teamProjectsUtils";
import { http, HttpResponse } from "msw";

export default {
  title: "components/TeamProjects/StudentTeamProjectsCard",
  component: StudentTeamProjectsCard,
};

const Template = (args) => {
  return <StudentTeamProjectsCard {...args} />;
};

const [teamWithProjects, teamWithoutProjects] =
  teamProjectsFixtures.studentTeams;

// The card remembers whether it was left open; these decorators make each
// story start out the same way every time it is shown.
const setOpen = (team, open) => {
  const key = studentTeamCardStorageKey(7, team.teamId);
  if (open) {
    window.localStorage.setItem(key, "true");
  } else {
    window.localStorage.removeItem(key);
  }
};
const closedCard = (Story) => {
  setOpen(teamWithProjects, false);
  return <Story />;
};
const openCardWithProjects = (Story) => {
  setOpen(teamWithProjects, true);
  return <Story />;
};
const openCardWithoutProjects = (Story) => {
  setOpen(teamWithoutProjects, true);
  return <Story />;
};

// The statistics of team s26-01's two projects
const statisticsHandlers = [
  http.get("/api/teamprojects/student/dashboard", () => {
    return HttpResponse.json(teamProjectsFixtures.dashboardRows.slice(0, 2), {
      status: 200,
    });
  }),
];

export const Closed = Template.bind({});
Closed.args = {
  courseId: 7,
  team: teamWithProjects,
};
Closed.decorators = [closedCard];
Closed.parameters = { msw: statisticsHandlers };

export const WithProjects = Template.bind({});
WithProjects.args = {
  courseId: 7,
  team: teamWithProjects,
};
WithProjects.decorators = [openCardWithProjects];
WithProjects.parameters = { msw: statisticsHandlers };

export const NoProjects = Template.bind({});
NoProjects.args = {
  courseId: 7,
  team: teamWithoutProjects,
};
NoProjects.decorators = [openCardWithoutProjects];

import React from "react";
import TeamProjectDashboardCard from "main/components/TeamProjects/TeamProjectDashboardCard";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";
import { teamProjectDashboardCardStorageKey } from "main/utils/teamProjectsUtils";
import { http, HttpResponse } from "msw";
import { userEvent, within } from "storybook/test";

export default {
  title: "components/TeamProjects/TeamProjectDashboardCard",
  component: TeamProjectDashboardCard,
};

const Template = (args) => {
  return <TeamProjectDashboardCard {...args} />;
};

// The card remembers whether it was left open; these decorators make each
// story start out the same way every time it is shown.
function startsOpen(Story) {
  window.localStorage.setItem(teamProjectDashboardCardStorageKey(7), "true");
  return <Story />;
}
function startsClosed(Story) {
  window.localStorage.removeItem(teamProjectDashboardCardStorageKey(7));
  return <Story />;
}

const dashboardReturns = (body, status = 200) => [
  http.get("/api/teamprojects/dashboard", () => {
    return HttpResponse.json(body, { status });
  }),
];

export const Closed = Template.bind({});
Closed.args = {
  courseId: 7,
};
Closed.decorators = [startsClosed];
Closed.parameters = {
  msw: dashboardReturns(teamProjectsFixtures.dashboardRows),
};

// One row of each kind: CI passing, pending, failing and with no checks, and
// a repository that GitHub did not give.
export const WithStatistics = Template.bind({});
WithStatistics.args = {
  courseId: 7,
};
WithStatistics.decorators = [startsOpen];
WithStatistics.parameters = {
  msw: dashboardReturns(teamProjectsFixtures.dashboardRows),
};

// The members of two team projects shown, as if their + buttons had been
// clicked: one with each member's numbers, including a member with no GitHub
// account, and one whose repository GitHub did not give.
export const WithMembersShown = Template.bind({});
WithMembersShown.args = {
  courseId: 7,
};
WithMembersShown.decorators = [startsOpen];
WithMembersShown.parameters = {
  msw: dashboardReturns(teamProjectsFixtures.dashboardRows),
};
WithMembersShown.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const buttons = await canvas.findAllByRole("button", {
    name: /^Members of/,
  });
  await userEvent.click(buttons[0]);
  await userEvent.click(buttons[4]);
};

export const NoTeamProjects = Template.bind({});
NoTeamProjects.args = {
  courseId: 7,
};
NoTeamProjects.decorators = [startsOpen];
NoTeamProjects.parameters = {
  msw: dashboardReturns([]),
};

export const GitHubCannotBeAsked = Template.bind({});
GitHubCannotBeAsked.args = {
  courseId: 7,
};
GitHubCannotBeAsked.decorators = [startsOpen];
GitHubCannotBeAsked.parameters = {
  msw: dashboardReturns(
    {
      type: "NoLinkedOrganizationException",
      message: "No linked GitHub Organization to CMPSC 156.",
    },
    400,
  ),
};

import React from "react";
import TeamProjectsTable from "main/components/TeamProjects/TeamProjectsTable";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";
import { http, HttpResponse } from "msw";

export default {
  title: "components/TeamProjects/TeamProjectsTable",
  component: TeamProjectsTable,
};

const Template = (args) => {
  return <TeamProjectsTable {...args} />;
};

export const Empty = Template.bind({});
Empty.args = {
  teamProjects: [],
  courseId: 7,
};

export const ThreeProjects = Template.bind({});
ThreeProjects.args = {
  teamProjects: teamProjectsFixtures.threeProjects,
  courseId: 7,
};
ThreeProjects.parameters = {
  msw: [
    http.delete("/api/teamprojects", ({ request }) => {
      window.alert("Invoked DELETE with URL: " + request.url);
      return HttpResponse.json(
        { message: "Team project with id 1 deleted" },
        { status: 200 },
      );
    }),
  ],
};

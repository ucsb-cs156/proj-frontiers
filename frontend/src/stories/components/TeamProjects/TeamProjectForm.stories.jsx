import React from "react";
import TeamProjectForm from "main/components/TeamProjects/TeamProjectForm";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";
import { http, HttpResponse } from "msw";

export default {
  title: "components/TeamProjects/TeamProjectForm",
  component: TeamProjectForm,
};

const Template = (args) => {
  return <TeamProjectForm {...args} />;
};

const submitAction = (data) => {
  console.log("Submit was clicked with data: ", data);
  window.alert("Submit was clicked with data: " + JSON.stringify(data));
};

// Leaving the repository box, or choosing another team, asks the backend to
// check the repository on GitHub; here every check gets the same answer.
const checkHandler = (result) =>
  http.get("/api/teamprojects/check", () => {
    return HttpResponse.json(result, { status: 200 });
  });

export const Create = Template.bind({});
Create.args = {
  teams: teamProjectsFixtures.teams,
  courseId: 7,
  submitAction,
};
Create.parameters = {
  msw: [checkHandler(teamProjectsFixtures.checkOk)],
};

export const TeamCanOnlyRead = Template.bind({});
TeamCanOnlyRead.args = {
  teams: teamProjectsFixtures.teams,
  courseId: 7,
  submitAction,
};
TeamCanOnlyRead.parameters = {
  msw: [checkHandler(teamProjectsFixtures.checkReadOnly)],
};

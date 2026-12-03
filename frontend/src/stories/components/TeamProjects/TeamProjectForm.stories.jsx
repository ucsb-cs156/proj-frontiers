import React from "react";
import TeamProjectForm from "main/components/TeamProjects/TeamProjectForm";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";
import { http, HttpResponse } from "msw";
import { userEvent, within } from "storybook/test";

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

// Typing in the repository box searches the repo cache of the fixtures.
const searchHandler = http.get("/api/repocache/search", ({ request }) => {
  const query = new URL(request.url).searchParams.get("query");
  return HttpResponse.json(teamProjectsFixtures.searchRepoCache(query), {
    status: 200,
  });
});

export const Create = Template.bind({});
Create.args = {
  teams: teamProjectsFixtures.teams,
  courseId: 7,
  submitAction,
};
Create.parameters = {
  msw: [checkHandler(teamProjectsFixtures.checkOk), searchHandler],
};

export const TeamCanOnlyRead = Template.bind({});
TeamCanOnlyRead.args = {
  teams: teamProjectsFixtures.teams,
  courseId: 7,
  submitAction,
};
TeamCanOnlyRead.parameters = {
  msw: [checkHandler(teamProjectsFixtures.checkReadOnly), searchHandler],
};

// "proj" has been typed in the repository box: the repo cache suggests the
// repositories whose names contain it.
export const WithSuggestions = Template.bind({});
WithSuggestions.args = {
  teams: teamProjectsFixtures.teams,
  courseId: 7,
  submitAction,
};
WithSuggestions.parameters = {
  msw: [checkHandler(teamProjectsFixtures.checkOk), searchHandler],
};
WithSuggestions.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await userEvent.type(canvas.getByLabelText("Repository"), "proj");
  await canvas.findByRole("option", { name: "proj-courses-s26-01" });
};

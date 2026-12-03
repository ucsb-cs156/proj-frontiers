import React from "react";
import SetUpTeamProjectsCard from "main/components/TeamProjects/SetUpTeamProjectsCard";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";
import { setUpTeamProjectsCardStorageKey } from "main/utils/teamProjectsUtils";
import { http, HttpResponse } from "msw";

export default {
  title: "components/TeamProjects/SetUpTeamProjectsCard",
  component: SetUpTeamProjectsCard,
};

const Template = (args) => {
  return <SetUpTeamProjectsCard {...args} />;
};

// The card remembers whether it was left open; these decorators make each
// story start out the same way every time it is shown.
const startsOpen = (Story) => {
  window.localStorage.setItem(setUpTeamProjectsCardStorageKey(7), "true");
  return <Story />;
};
const startsClosed = (Story) => {
  window.localStorage.removeItem(setUpTeamProjectsCardStorageKey(7));
  return <Story />;
};

const alertWithParams = (method, request) => {
  const url = new URL(request.url);
  window.alert(
    "Invoked " +
      method +
      " with URL: " +
      url +
      " and params: " +
      JSON.stringify(Object.fromEntries(url.searchParams)),
  );
};

const handlers = (projects, uploadResult) => [
  http.get("/api/teamprojects", () => {
    return HttpResponse.json(projects, { status: 200 });
  }),
  http.get("/api/teams/all", () => {
    return HttpResponse.json(teamProjectsFixtures.teams, { status: 200 });
  }),
  http.get("/api/teamprojects/check", () => {
    return HttpResponse.json(teamProjectsFixtures.checkOk, { status: 200 });
  }),
  http.get("/api/repocache/search", ({ request }) => {
    const query = new URL(request.url).searchParams.get("query");
    return HttpResponse.json(teamProjectsFixtures.searchRepoCache(query), {
      status: 200,
    });
  }),
  http.post("/api/teamprojects/upload/csv", ({ request }) => {
    alertWithParams("POST", request);
    return HttpResponse.json(uploadResult, { status: 200 });
  }),
  http.post("/api/teamprojects", ({ request }) => {
    alertWithParams("POST", request);
    return HttpResponse.json(teamProjectsFixtures.created, { status: 200 });
  }),
  http.delete("/api/teamprojects", ({ request }) => {
    alertWithParams("DELETE", request);
    return HttpResponse.json({}, { status: 200 });
  }),
  http.post("/api/repocache/refresh", ({ request }) => {
    alertWithParams("POST", request);
    return HttpResponse.json({ id: 17, status: "running" }, { status: 200 });
  }),
];

export const Closed = Template.bind({});
Closed.args = {
  courseId: 7,
};
Closed.decorators = [startsClosed];
Closed.parameters = {
  msw: handlers(teamProjectsFixtures.threeProjects, {
    created: 1,
    unchanged: 0,
    rejected: [],
  }),
};

export const Empty = Template.bind({});
Empty.args = {
  courseId: 7,
};
Empty.decorators = [startsOpen];
Empty.parameters = {
  msw: handlers([], { created: 1, unchanged: 0, rejected: [] }),
};

export const ThreeProjects = Template.bind({});
ThreeProjects.args = {
  courseId: 7,
};
ThreeProjects.decorators = [startsOpen];
ThreeProjects.parameters = {
  msw: handlers(teamProjectsFixtures.threeProjects, {
    created: 1,
    unchanged: 0,
    rejected: [],
  }),
};

// Uploading any file here answers that some of its rows could not be used
export const UploadWithRejectedRows = Template.bind({});
UploadWithRejectedRows.args = {
  courseId: 7,
};
UploadWithRejectedRows.decorators = [startsOpen];
UploadWithRejectedRows.parameters = {
  msw: handlers(
    teamProjectsFixtures.threeProjects,
    teamProjectsFixtures.uploadResult,
  ),
};

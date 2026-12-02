import React from "react";
import DokkuTeamAppsCard from "main/components/Dokku/DokkuTeamAppsCard";
import { dokkuTeamAppsFixtures } from "fixtures/dokkuTeamAppsFixtures";
import { dokkuTeamHostsFixtures } from "fixtures/dokkuTeamHostsFixtures";
import { http, HttpResponse } from "msw";

export default {
  title: "components/Dokku/DokkuTeamAppsCard",
  component: DokkuTeamAppsCard,
};

const Template = (args) => {
  return <DokkuTeamAppsCard {...args} />;
};

const teamsHandler = http.get("/api/dokku/hosts", () => {
  return HttpResponse.json(dokkuTeamHostsFixtures.threeTeams, { status: 200 });
});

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

const mutationHandlers = [
  http.post("/api/dokku/teamapps", ({ request }) => {
    alertWithParams("POST", request);
    return HttpResponse.json(dokkuTeamAppsFixtures.oneTeamApp[0], {
      status: 200,
    });
  }),
  http.put("/api/dokku/teamapps", ({ request }) => {
    alertWithParams("PUT", request);
    return HttpResponse.json(dokkuTeamAppsFixtures.oneTeamApp[0], {
      status: 200,
    });
  }),
  http.delete("/api/dokku/teamapps", ({ request }) => {
    alertWithParams("DELETE", request);
    return HttpResponse.json({}, { status: 200 });
  }),
];

export const Empty = Template.bind({});
Empty.args = {
  courseId: 7,
};
Empty.parameters = {
  msw: [
    teamsHandler,
    http.get("/api/dokku/teamapps", () => {
      return HttpResponse.json([], { status: 200 });
    }),
    ...mutationHandlers,
    http.post("/api/dokku/teamapps/upload/csv", () => {
      return HttpResponse.json(dokkuTeamAppsFixtures.uploadAllAccepted, {
        status: 200,
      });
    }),
  ],
};

export const ThreeTeamApps = Template.bind({});
ThreeTeamApps.args = {
  courseId: 7,
};
ThreeTeamApps.parameters = {
  msw: [
    teamsHandler,
    http.get("/api/dokku/teamapps", () => {
      return HttpResponse.json(dokkuTeamAppsFixtures.threeTeamApps, {
        status: 200,
      });
    }),
    ...mutationHandlers,
    http.post("/api/dokku/teamapps/upload/csv", () => {
      return HttpResponse.json(dokkuTeamAppsFixtures.uploadAllAccepted, {
        status: 200,
      });
    }),
  ],
};

// Uploading any file here answers that some of its rows could not be used
export const UploadWithRejectedRows = Template.bind({});
UploadWithRejectedRows.args = {
  courseId: 7,
};
UploadWithRejectedRows.parameters = {
  msw: [
    teamsHandler,
    http.get("/api/dokku/teamapps", () => {
      return HttpResponse.json(dokkuTeamAppsFixtures.threeTeamApps, {
        status: 200,
      });
    }),
    ...mutationHandlers,
    http.post("/api/dokku/teamapps/upload/csv", () => {
      return HttpResponse.json(dokkuTeamAppsFixtures.uploadSomeRejected, {
        status: 200,
      });
    }),
  ],
};

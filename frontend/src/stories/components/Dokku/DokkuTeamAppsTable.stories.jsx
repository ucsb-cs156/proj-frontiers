import React from "react";
import DokkuTeamAppsTable from "main/components/Dokku/DokkuTeamAppsTable";
import { dokkuTeamAppsFixtures } from "fixtures/dokkuTeamAppsFixtures";
import { dokkuTeamHostsFixtures } from "fixtures/dokkuTeamHostsFixtures";
import { http, HttpResponse } from "msw";

export default {
  title: "components/Dokku/DokkuTeamAppsTable",
  component: DokkuTeamAppsTable,
};

const Template = (args) => {
  return <DokkuTeamAppsTable {...args} />;
};

const alertingHandlers = [
  http.put("/api/dokku/teamapps", ({ request }) => {
    const url = new URL(request.url);
    window.alert(
      "Invoked PUT with URL: " +
        url +
        " and params: " +
        JSON.stringify(Object.fromEntries(url.searchParams)),
    );
    return HttpResponse.json(dokkuTeamAppsFixtures.oneTeamApp[0], {
      status: 200,
    });
  }),
  http.delete("/api/dokku/teamapps", ({ request }) => {
    window.alert("Invoked DELETE with URL: " + request.url);
    return HttpResponse.json({}, { status: 200 });
  }),
];

export const Empty = Template.bind({});
Empty.args = {
  teamApps: [],
  teams: dokkuTeamHostsFixtures.threeTeams,
  courseId: 7,
};

export const ThreeTeamApps = Template.bind({});
ThreeTeamApps.args = {
  teamApps: dokkuTeamAppsFixtures.threeTeamApps,
  teams: dokkuTeamHostsFixtures.threeTeams,
  courseId: 7,
};
ThreeTeamApps.parameters = {
  msw: alertingHandlers,
};

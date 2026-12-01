import React from "react";
import DokkuTeamHostsCard from "main/components/Dokku/DokkuTeamHostsCard";
import { dokkuTeamHostsFixtures } from "fixtures/dokkuTeamHostsFixtures";
import { http, HttpResponse } from "msw";

export default {
  title: "components/Dokku/DokkuTeamHostsCard",
  component: DokkuTeamHostsCard,
};

const Template = (args) => {
  return <DokkuTeamHostsCard {...args} />;
};

// Answers a save with the three teams, each with the host that was sent for
// it, or the host from the fixture if none was sent.
const savingHandler = http.put("/api/dokku/hosts", async ({ request }) => {
  const changes = await request.json();
  window.alert(
    "Invoked PUT with URL: " +
      request.url +
      " and body: " +
      JSON.stringify(changes),
  );
  const saved = dokkuTeamHostsFixtures.threeTeams.map((row) => {
    const change = changes.find((c) => c.teamId === row.teamId);
    return change ? { ...row, host: change.host } : row;
  });
  return HttpResponse.json(saved, { status: 200 });
});

export const NoTeams = Template.bind({});
NoTeams.args = {
  courseId: 7,
};
NoTeams.parameters = {
  msw: [
    http.get("/api/dokku/hosts", () => {
      return HttpResponse.json([], { status: 200 });
    }),
  ],
};

export const ThreeTeams = Template.bind({});
ThreeTeams.args = {
  courseId: 7,
};
ThreeTeams.parameters = {
  msw: [
    http.get("/api/dokku/hosts", () => {
      return HttpResponse.json(dokkuTeamHostsFixtures.threeTeams, {
        status: 200,
      });
    }),
    savingHandler,
  ],
};

export const SaveRejected = Template.bind({});
SaveRejected.args = {
  courseId: 7,
};
SaveRejected.parameters = {
  msw: [
    http.get("/api/dokku/hosts", () => {
      return HttpResponse.json(dokkuTeamHostsFixtures.threeTeams, {
        status: 200,
      });
    }),
    http.put("/api/dokku/hosts", () => {
      return HttpResponse.json(
        {
          type: "IllegalArgumentException",
          message:
            'Dokku host "not a host" for team s26-03 is not a valid host name',
        },
        { status: 400 },
      );
    }),
  ],
};

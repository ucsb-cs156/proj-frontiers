import React from "react";
import DokkuTeamAppsForm from "main/components/Dokku/DokkuTeamAppsForm";
import { dokkuTeamAppsFixtures } from "fixtures/dokkuTeamAppsFixtures";
import { dokkuTeamHostsFixtures } from "fixtures/dokkuTeamHostsFixtures";

export default {
  title: "components/Dokku/DokkuTeamAppsForm",
  component: DokkuTeamAppsForm,
};

const Template = (args) => {
  return <DokkuTeamAppsForm {...args} />;
};

export const Create = Template.bind({});
Create.args = {
  teams: dokkuTeamHostsFixtures.threeTeams,
  buttonLabel: "Create",
  submitAction: (data) => {
    console.log("Submit was clicked with data: ", data);
    window.alert("Submit was clicked with data: " + JSON.stringify(data));
  },
};

export const Update = Template.bind({});
Update.args = {
  teams: dokkuTeamHostsFixtures.threeTeams,
  initialContents: dokkuTeamAppsFixtures.threeTeamApps[1],
  buttonLabel: "Update",
  submitAction: (data) => {
    console.log("Submit was clicked with data: ", data);
    window.alert("Submit was clicked with data: " + JSON.stringify(data));
  },
};

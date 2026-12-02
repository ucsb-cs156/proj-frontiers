import React from "react";
import DokkuTeamAppsCSVUploadForm from "main/components/Dokku/DokkuTeamAppsCSVUploadForm";

export default {
  title: "components/Dokku/DokkuTeamAppsCSVUploadForm",
  component: DokkuTeamAppsCSVUploadForm,
};

const Template = (args) => {
  return <DokkuTeamAppsCSVUploadForm {...args} />;
};

export const Default = Template.bind({});
Default.args = {
  submitAction: (data) => {
    console.log("Submit was clicked with data: ", data);
    window.alert("Submit was clicked with file: " + data.upload[0].name);
  },
};

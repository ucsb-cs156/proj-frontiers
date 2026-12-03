import React from "react";
import TeamProjectsCSVUploadForm from "main/components/TeamProjects/TeamProjectsCSVUploadForm";

export default {
  title: "components/TeamProjects/TeamProjectsCSVUploadForm",
  component: TeamProjectsCSVUploadForm,
};

const Template = (args) => {
  return <TeamProjectsCSVUploadForm {...args} />;
};

export const Default = Template.bind({});
Default.args = {
  submitAction: (data) => {
    console.log("Submit was clicked with data: ", data);
    window.alert("Submit was clicked with file: " + data.upload[0].name);
  },
};

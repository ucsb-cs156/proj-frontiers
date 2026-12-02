import React from "react";
import TeamProjectsTabComponent from "main/components/TabComponent/TeamProjectsTabComponent";

export default {
  title: "components/TabComponent/TeamProjectsTabComponent",
  component: TeamProjectsTabComponent,
};

const Template = (args) => {
  return <TeamProjectsTabComponent {...args} />;
};

export const Default = Template.bind({});
Default.args = {
  courseId: 7,
  testIdPrefix: "TeamProjectsTabComponent",
};

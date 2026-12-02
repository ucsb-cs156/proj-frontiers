import React from "react";
import StudentTeamProjectsTabComponent from "main/components/TabComponent/StudentTeamProjectsTabComponent";

export default {
  title: "components/TabComponent/StudentTeamProjectsTabComponent",
  component: StudentTeamProjectsTabComponent,
};

const Template = (args) => {
  return <StudentTeamProjectsTabComponent {...args} />;
};

export const Default = Template.bind({});
Default.args = {
  courseId: 7,
  testIdPrefix: "StudentTeamProjectsTabComponent",
};

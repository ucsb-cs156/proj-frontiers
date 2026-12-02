import React from "react";

import SetUpTeamProjectsCard from "main/components/TeamProjects/SetUpTeamProjectsCard";
import TeamProjectDashboardCard from "main/components/TeamProjects/TeamProjectDashboardCard";

// The Team Projects tab of the instructor and staff course pages, shown when
// the TRACK_TEAM_PROJECTS course option is on.
export default function TeamProjectsTabComponent({ courseId, testIdPrefix }) {
  return (
    <div data-testid={`${testIdPrefix}-team-projects-tab-component`}>
      <TeamProjectDashboardCard
        courseId={courseId}
        testIdPrefix={`${testIdPrefix}-team-project-dashboard`}
      />
      <SetUpTeamProjectsCard
        courseId={courseId}
        testIdPrefix={`${testIdPrefix}-set-up-team-projects`}
      />
    </div>
  );
}

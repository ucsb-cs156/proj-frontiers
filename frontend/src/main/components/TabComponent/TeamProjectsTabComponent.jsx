import React from "react";

import SetUpTeamProjectsCard from "main/components/TeamProjects/SetUpTeamProjectsCard";

// The Team Projects tab of the instructor and staff course pages, shown when
// the TRACK_TEAM_PROJECTS course option is on.
export default function TeamProjectsTabComponent({ courseId, testIdPrefix }) {
  return (
    <div data-testid={`${testIdPrefix}-team-projects-tab-component`}>
      <SetUpTeamProjectsCard
        courseId={courseId}
        testIdPrefix={`${testIdPrefix}-set-up-team-projects`}
      />
    </div>
  );
}

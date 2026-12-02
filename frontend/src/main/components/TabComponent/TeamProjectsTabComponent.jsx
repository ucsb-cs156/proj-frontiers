import React from "react";

// The Team Projects tab of the instructor and staff course pages, shown when
// the TRACK_TEAM_PROJECTS course option is on. Its cards come in later
// sub-issues of the Team Projects epic (#888).
export default function TeamProjectsTabComponent({ testIdPrefix }) {
  return (
    <div data-testid={`${testIdPrefix}-team-projects-tab-component`}>
      <p>Team projects for this course will appear here.</p>
    </div>
  );
}

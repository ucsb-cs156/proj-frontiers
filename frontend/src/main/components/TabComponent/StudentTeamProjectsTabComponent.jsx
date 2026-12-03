import React from "react";

// The Team Projects tab of the student course page, shown when the
// TRACK_TEAM_PROJECTS course option is on. Its contents come in later
// sub-issues of the Team Projects epic (#888).
export default function StudentTeamProjectsTabComponent({ testIdPrefix }) {
  return (
    <div data-testid={`${testIdPrefix}-team-projects-tab-component`}>
      <p>The projects of your team(s) will appear here.</p>
    </div>
  );
}

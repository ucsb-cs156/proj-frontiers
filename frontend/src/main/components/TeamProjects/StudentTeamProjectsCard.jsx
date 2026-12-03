import React, { useState } from "react";
import { Card } from "react-bootstrap";

import CollapsibleCard from "main/components/Common/CollapsibleCard";
import TeamProjectStats from "main/components/TeamProjects/TeamProjectStats";
import { getStoredOpen } from "main/utils/collapsibleCardUtils";
import {
  studentTeamCardStorageKey,
  studentTeamDashboardQueryKey,
} from "main/utils/teamProjectsUtils";

const NO_PROJECTS = "This team has no projects yet.";

// One of a student's teams, as GET /api/teamprojects/student gives it:
// { teamId, teamName, projects }. Once the card is open, it shows the team's
// projects with the same statistics from GitHub as the Team Project
// Dashboard, each linking to its repository on GitHub, and with a + that shows
// each member's own, marking the student's own row; a team with no
// projects says so without asking GitHub. Like the other cards of the Team
// Projects tabs, it starts out closed and remembers whether it was left open.
export default function StudentTeamProjectsCard({
  courseId,
  team,
  testIdPrefix = "StudentTeamProjectsCard",
}) {
  const storageKey = studentTeamCardStorageKey(courseId, team.teamId);
  const [open, setOpen] = useState(() => getStoredOpen(storageKey, false));

  return (
    <CollapsibleCard
      title={`Team ${team.teamName}`}
      className="mt-3"
      defaultOpen={false}
      storageKey={storageKey}
      onOpenChange={setOpen}
      testId={`${testIdPrefix}-card`}
    >
      {team.projects.length === 0 ? (
        <Card.Text data-testid={`${testIdPrefix}-no-projects`}>
          {NO_PROJECTS}
        </Card.Text>
      ) : (
        <TeamProjectStats
          queryKey={studentTeamDashboardQueryKey(courseId, team.teamId)}
          url="/api/teamprojects/student/dashboard"
          params={{ courseId, teamId: team.teamId }}
          enabled={open}
          showMembers={true}
          // the projects may have been deleted since the card was loaded
          emptyText={NO_PROJECTS}
          testIdPrefix={testIdPrefix}
        />
      )}
    </CollapsibleCard>
  );
}

import React, { useState } from "react";

import CollapsibleCard from "main/components/Common/CollapsibleCard";
import TeamProjectStats from "main/components/TeamProjects/TeamProjectStats";
import { getStoredOpen } from "main/utils/collapsibleCardUtils";
import {
  teamProjectDashboardCardStorageKey,
  teamProjectDashboardQueryKey,
} from "main/utils/teamProjectsUtils";

// The Team Project Dashboard card of the instructor and staff Team Projects
// tab: for each team project, statistics about its repository from GitHub,
// with a + that shows each member's own.
// Like the other cards of the tab, it starts out closed and remembers whether
// it was left open. GitHub is only asked once the card is open; see
// TeamProjectStats.
export default function TeamProjectDashboardCard({
  courseId,
  testIdPrefix = "TeamProjectDashboardCard",
}) {
  const storageKey = teamProjectDashboardCardStorageKey(courseId);
  const [open, setOpen] = useState(() => getStoredOpen(storageKey, false));

  return (
    <CollapsibleCard
      title="Team Project Dashboard"
      className="mt-3"
      defaultOpen={false}
      storageKey={storageKey}
      onOpenChange={setOpen}
      testId={`${testIdPrefix}-card`}
    >
      <TeamProjectStats
        queryKey={teamProjectDashboardQueryKey(courseId)}
        url="/api/teamprojects/dashboard"
        params={{ courseId }}
        enabled={open}
        showTeam={true}
        showMembers={true}
        introText="Statistics about each team project's repository, from GitHub. Points are the sum of the labels, colored #FBCA04 and named with a whole number, on merged pull requests. Click + to see each member's own numbers: the pull requests they opened, the code reviews they wrote, and the points of their merged pull requests. Click a team to see it on the Teams tab."
        emptyText="No Team Projects exist yet; use the Set up Team Projects tab below if you want to set some up"
        testIdPrefix={testIdPrefix}
      />
    </CollapsibleCard>
  );
}

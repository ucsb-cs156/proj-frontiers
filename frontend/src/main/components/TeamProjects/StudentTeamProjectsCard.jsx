import React from "react";

import CollapsibleCard from "main/components/Common/CollapsibleCard";
import OurTable from "main/components/OurTable";
import { studentTeamCardStorageKey } from "main/utils/teamProjectsUtils";

// One of a student's teams, as GET /api/teamprojects/student gives it:
// { teamId, teamName, projects }, each project { id, repoName, repoUrl, ... }.
// The card lists the team's projects, each linking to its repository on
// GitHub. Like the other cards of the Team Projects tabs, it starts out
// closed and remembers whether it was left open.
export default function StudentTeamProjectsCard({
  courseId,
  team,
  testIdPrefix = "StudentTeamProjectsCard",
}) {
  const columns = [
    {
      header: "Repository",
      accessorKey: "repoName",
      id: "repoName",
      cell: ({ row }) => (
        <a
          href={row.original.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`${testIdPrefix}-table-cell-row-${row.index}-col-repoName-link`}
        >
          {row.original.repoName}
        </a>
      ),
    },
  ];

  return (
    <CollapsibleCard
      title={`Team ${team.teamName}`}
      className="mt-3"
      defaultOpen={false}
      storageKey={studentTeamCardStorageKey(courseId, team.teamId)}
      testId={`${testIdPrefix}-card`}
    >
      {team.projects.length === 0 ? (
        <p data-testid={`${testIdPrefix}-no-projects`} className="mb-0">
          This team has no projects yet.
        </p>
      ) : (
        <OurTable
          data={team.projects}
          columns={columns}
          testid={`${testIdPrefix}-table`}
        />
      )}
    </CollapsibleCard>
  );
}

import React from "react";

import StudentTeamProjectsCard from "main/components/TeamProjects/StudentTeamProjectsCard";
import { useBackend } from "main/utils/useBackend";
import { studentTeamProjectsQueryKey } from "main/utils/teamProjectsUtils";

// The Team Projects tab of the student course page, shown when the
// TRACK_TEAM_PROJECTS course option is on: a card for each of the student's
// teams, listing that team's projects.
export default function StudentTeamProjectsTabComponent({
  courseId,
  testIdPrefix,
}) {
  // null until the teams have been loaded, so that "not on a team" is not
  // shown while they are still loading
  const { data: teams } = useBackend(
    [studentTeamProjectsQueryKey(courseId)],
    // Stryker disable next-line StringLiteral : GET and empty string are equivalent
    { method: "GET", url: "/api/teamprojects/student", params: { courseId } },
    null,
  );

  const testId = `${testIdPrefix}-team-projects-tab-component`;

  let contents;
  if (teams === null) {
    contents = <p data-testid={`${testId}-loading`}>Loading your teams...</p>;
  } else if (teams.length === 0) {
    contents = (
      <p data-testid={`${testId}-no-teams`}>
        You are not on a team in this course yet, so you have no team projects.
      </p>
    );
  } else {
    contents = (
      <>
        <p data-testid={`${testId}-text`}>
          The repositories that your teams work on, with statistics from GitHub.
          Open a team to see them; each repository opens on GitHub. Team code
          reviews are reviews by members of the team. Points are the sum of the
          labels, colored #FBCA04 and named with a whole number, on merged pull
          requests. Click + on a repository to see the numbers of each member of
          the team; your own row says (me).
        </p>
        {teams.map((team) => (
          <StudentTeamProjectsCard
            key={team.teamId}
            courseId={courseId}
            team={team}
            testIdPrefix={`${testIdPrefix}-team-${team.teamId}`}
          />
        ))}
      </>
    );
  }

  return <div data-testid={testId}>{contents}</div>;
}

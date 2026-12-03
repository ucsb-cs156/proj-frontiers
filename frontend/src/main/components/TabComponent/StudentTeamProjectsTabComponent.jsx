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
          The repositories that your team works on. Open a team to see them;
          each one opens on GitHub.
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

import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import StudentTeamProjectsTabComponent from "main/components/TabComponent/StudentTeamProjectsTabComponent";

describe("StudentTeamProjectsTabComponent tests", () => {
  test("renders the placeholder text", () => {
    render(
      <StudentTeamProjectsTabComponent
        courseId={7}
        testIdPrefix="TestPrefix"
      />,
    );

    const tab = screen.getByTestId("TestPrefix-team-projects-tab-component");
    expect(tab).toHaveTextContent(
      "The projects of your team(s) will appear here.",
    );
  });
});

import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import TeamProjectsTabComponent from "main/components/TabComponent/TeamProjectsTabComponent";

describe("TeamProjectsTabComponent tests", () => {
  test("renders the placeholder text", () => {
    render(<TeamProjectsTabComponent courseId={7} testIdPrefix="TestPrefix" />);

    const tab = screen.getByTestId("TestPrefix-team-projects-tab-component");
    expect(tab).toHaveTextContent(
      "Team projects for this course will appear here.",
    );
  });
});

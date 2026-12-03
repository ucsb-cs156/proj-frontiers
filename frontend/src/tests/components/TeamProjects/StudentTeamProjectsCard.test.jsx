import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test } from "vitest";

import StudentTeamProjectsCard from "main/components/TeamProjects/StudentTeamProjectsCard";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";

const [teamWithProjects, teamWithoutProjects] =
  teamProjectsFixtures.studentTeams;
const testId = "Prefix";

const renderCard = (team, props = {}) =>
  render(
    <StudentTeamProjectsCard
      courseId={7}
      team={team}
      testIdPrefix={testId}
      {...props}
    />,
  );

describe("StudentTeamProjectsCard tests", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  test("is a card named after the team, closed at first, that remembers when it is opened", () => {
    renderCard(teamWithProjects);

    expect(screen.getByTestId(`${testId}-card`)).toHaveAttribute(
      "class",
      "mt-3 card",
    );
    const toggle = screen.getByRole("button", { name: "Team s26-01" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(
      window.localStorage.getItem("frontiers.studentTeamProjects.7.11.card"),
    ).toBe("true");
  });

  test("starts out open when it was left open", () => {
    window.localStorage.setItem(
      "frontiers.studentTeamProjects.7.11.card",
      "true",
    );
    renderCard(teamWithProjects);
    expect(screen.getByRole("button", { name: "Team s26-01" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  test("lists the team's projects, each linking to its repository on GitHub", () => {
    renderCard(teamWithProjects);

    expect(
      screen.getByTestId(`${testId}-table-header-repoName`),
    ).toHaveTextContent("Repository");
    const links = [0, 1].map((i) =>
      screen.getByTestId(`${testId}-table-cell-row-${i}-col-repoName-link`),
    );
    expect(links.map((link) => link.textContent)).toEqual([
      "proj-courses-s26-01",
      "proj-organic-s26-01",
    ]);
    expect(links[0]).toHaveAttribute(
      "href",
      "https://github.com/ucsb-cs156-s26/proj-courses-s26-01",
    );
    expect(links[1]).toHaveAttribute(
      "href",
      "https://github.com/ucsb-cs156-s26/proj-organic-s26-01",
    );
    expect(links[0]).toHaveAttribute("target", "_blank");
    expect(links[0]).toHaveAttribute("rel", "noopener noreferrer");
    expect(
      screen.queryByTestId(`${testId}-no-projects`),
    ).not.toBeInTheDocument();
  });

  test("clicking the Repository header sorts by repository", () => {
    renderCard(teamWithProjects);
    fireEvent.click(screen.getByRole("button", { name: "Team s26-01" }));
    // in the order shown; the test ids of the cells follow the order of the
    // data, not the order shown
    const repos = () =>
      screen.getAllByRole("link").map((link) => link.textContent);
    // the header is drawn again after each sort, so it is looked up each time
    const clickHeader = () =>
      fireEvent.click(
        screen.getByTestId(`${testId}-table-header-repoName-sort-header`),
      );

    clickHeader();
    expect(repos()).toEqual(["proj-courses-s26-01", "proj-organic-s26-01"]);
    clickHeader();
    expect(repos()).toEqual(["proj-organic-s26-01", "proj-courses-s26-01"]);
  });

  test("says so when the team has no projects", () => {
    renderCard(teamWithoutProjects);

    expect(
      screen.getByRole("button", { name: "Team s26-pair-07" }),
    ).toBeInTheDocument();
    const noProjects = screen.getByTestId(`${testId}-no-projects`);
    expect(noProjects).toHaveTextContent("This team has no projects yet.");
    expect(noProjects).toHaveClass("mb-0");
    expect(
      screen.queryByTestId(`${testId}-table-header-repoName`),
    ).not.toBeInTheDocument();
  });

  test("has a default test id prefix", () => {
    render(<StudentTeamProjectsCard courseId={7} team={teamWithProjects} />);
    expect(
      screen.getByTestId("StudentTeamProjectsCard-card"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId(
        "StudentTeamProjectsCard-table-cell-row-0-col-repoName-link",
      ),
    ).toBeInTheDocument();
  });
});

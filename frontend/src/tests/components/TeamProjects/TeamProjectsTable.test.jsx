import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { beforeEach, describe, expect, test, vi } from "vitest";

import TeamProjectsTable from "main/components/TeamProjects/TeamProjectsTable";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";

const mockToast = vi.fn();
vi.mock("react-toastify", async (importOriginal) => ({
  ...(await importOriginal()),
  toast: (x) => mockToast(x),
}));

const axiosMock = new AxiosMockAdapter(axios);
const queryClient = new QueryClient();
const testId = "TeamProjectsTable";

const renderTable = (props = {}) =>
  render(
    <QueryClientProvider client={queryClient}>
      <TeamProjectsTable
        teamProjects={teamProjectsFixtures.threeProjects}
        courseId={7}
        {...props}
      />
    </QueryClientProvider>,
  );

const column = (col) =>
  [0, 1, 2].map(
    (row) =>
      screen.getByTestId(`${testId}-cell-row-${row}-col-${col}`).textContent,
  );

const shownRepos = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.querySelectorAll("td")[1].textContent);

describe("TeamProjectsTable tests", () => {
  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    mockToast.mockClear();
  });

  test("shows each project's team and repository, linked to GitHub", () => {
    renderTable();

    expect(screen.getByTestId(`${testId}-header-teamName`)).toHaveTextContent(
      "Team",
    );
    expect(screen.getByTestId(`${testId}-header-repoName`)).toHaveTextContent(
      "Repository",
    );
    expect(screen.getByTestId(`${testId}-header-Delete`)).toHaveTextContent(
      "Delete",
    );
    expect(column("teamName")).toEqual(["s26-01", "s26-01", "s26-02"]);
    expect(column("repoName")).toEqual([
      "proj-courses-s26-01",
      "proj-organic-s26-01",
      "proj-dining-s26-02",
    ]);

    const link = screen.getByTestId(`${testId}-cell-row-2-col-repoName-link`);
    expect(link).toHaveAttribute(
      "href",
      "https://github.com/ucsb-cs156-s26/proj-dining-s26-02",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveTextContent("proj-dining-s26-02");
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-Delete-button`),
    ).toHaveClass("btn-danger");
  });

  test("uses the test id it is given", () => {
    renderTable({ testIdPrefix: "Other" });
    expect(screen.getByTestId("Other")).toBeInTheDocument();
    expect(
      screen.getByTestId("Other-cell-row-0-col-repoName-link"),
    ).toBeInTheDocument();
  });

  test("sorts by team or by repository when the header is clicked", () => {
    renderTable();

    fireEvent.click(
      screen.getByTestId(`${testId}-header-repoName-sort-header`),
    );
    expect(shownRepos()).toEqual([
      "proj-courses-s26-01",
      "proj-dining-s26-02",
      "proj-organic-s26-01",
    ]);

    fireEvent.click(
      screen.getByTestId(`${testId}-header-teamName-sort-header`),
    );
    fireEvent.click(
      screen.getByTestId(`${testId}-header-teamName-sort-header`),
    );
    expect(shownRepos()[0]).toBe("proj-dining-s26-02");
  });

  test("Delete asks first, then deletes the project and says so", async () => {
    axiosMock
      .onDelete("/api/teamprojects")
      .reply(200, { message: "Team project with id 2 deleted" });
    const projectsKey = ["/api/teamprojects?courseId=7"];
    queryClient.setQueryData(projectsKey, teamProjectsFixtures.threeProjects);
    renderTable();

    fireEvent.click(
      screen.getByTestId(`${testId}-cell-row-1-col-Delete-button`),
    );

    expect(
      await screen.findByTestId(`${testId}-delete-confirmation-message`),
    ).toHaveTextContent(
      "Are you sure you want to remove the repository proj-organic-s26-01 from the projects of team s26-01? The repository itself is not changed.",
    );
    expect(axiosMock.history.delete.length).toBe(0);

    fireEvent.click(screen.getByText("Yes, I'd like to do this"));

    await waitFor(() => expect(axiosMock.history.delete.length).toBe(1));
    expect(axiosMock.history.delete[0].params).toEqual({ courseId: 7, id: 2 });
    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith("Team project deleted."),
    );
    // the list of projects is loaded again
    await waitFor(() =>
      expect(queryClient.getQueryState(projectsKey).isInvalidated).toBe(true),
    );
  });

  test("a failed delete shows the error", async () => {
    axiosMock.onDelete("/api/teamprojects").reply(500);
    renderTable();

    fireEvent.click(
      screen.getByTestId(`${testId}-cell-row-0-col-Delete-button`),
    );
    fireEvent.click(await screen.findByText("Yes, I'd like to do this"));

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        "Error: Request failed with status code 500",
      ),
    );
  });
});

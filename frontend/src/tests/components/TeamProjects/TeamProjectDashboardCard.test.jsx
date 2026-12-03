import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
} from "@tanstack/react-query";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import TeamProjectDashboardCard from "main/components/TeamProjects/TeamProjectDashboardCard";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";

const axiosMock = new AxiosMockAdapter(axios);

const mockToast = vi.fn();
vi.mock("react-toastify", async (importOriginal) => ({
  ...(await importOriginal()),
  toast: (message) => mockToast(message),
}));

const prefix = "TestDashboard";
const storageKey = "frontiers.teamProjects.7.dashboardCard";
const rows = teamProjectsFixtures.dashboardRows;

const MINUTE = 60 * 1000;

describe("TeamProjectDashboardCard tests", () => {
  let queryClient;

  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    window.localStorage.clear();
    mockToast.mockClear();
    queryClient = new QueryClient();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderCard = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter
          initialEntries={["/instructor/courses/7?tab=team-projects"]}
        >
          <TeamProjectDashboardCard courseId={7} testIdPrefix={prefix} />
        </MemoryRouter>
      </QueryClientProvider>,
    );

  const toggle = () => screen.getByTestId(`${prefix}-card-toggle`);
  const cell = (row, column) =>
    screen.getByTestId(`${prefix}-table-cell-row-${row}-col-${column}`);

  const openWithRows = async () => {
    axiosMock.onGet("/api/teamprojects/dashboard").reply(200, rows);
    renderCard();
    fireEvent.click(toggle());
    await screen.findByTestId(`${prefix}-table`);
  };

  test("starts out closed, and asks nothing of the backend until opened", async () => {
    axiosMock.onGet("/api/teamprojects/dashboard").reply(200, rows);
    renderCard();

    expect(screen.getByTestId(`${prefix}-card`)).toHaveClass("mt-3");
    expect(toggle()).toHaveTextContent("Team Project Dashboard");
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    // give any query a chance to start
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(axiosMock.history.get.length).toBe(0);

    fireEvent.click(toggle());

    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(window.localStorage.getItem(storageKey)).toBe("true");
    await screen.findByTestId(`${prefix}-table`);
    expect(axiosMock.history.get.length).toBe(1);
    expect(axiosMock.history.get[0].url).toBe("/api/teamprojects/dashboard");
    expect(axiosMock.history.get[0].params).toEqual({ courseId: 7 });
  });

  test("loads at once when it was left open", async () => {
    window.localStorage.setItem(storageKey, "true");
    axiosMock.onGet("/api/teamprojects/dashboard").reply(200, rows);

    renderCard();

    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    await screen.findByTestId(`${prefix}-table`);
    expect(axiosMock.history.get.length).toBe(1);
  });

  test("says that it is getting the statistics while it waits for them", async () => {
    let respond;
    axiosMock
      .onGet("/api/teamprojects/dashboard")
      .reply(() => new Promise((resolve) => (respond = resolve)));
    renderCard();
    fireEvent.click(toggle());

    expect(await screen.findByTestId(`${prefix}-loading`)).toHaveTextContent(
      "Getting the statistics from GitHub...",
    );
    expect(
      screen.queryByTestId(`${prefix}-refresh-button`),
    ).not.toBeInTheDocument();

    await waitFor(() => expect(respond).toBeDefined());
    await act(async () => respond([200, rows]));

    await screen.findByTestId(`${prefix}-table`);
    expect(screen.queryByTestId(`${prefix}-loading`)).not.toBeInTheDocument();
  });

  test("with no team projects, says so", async () => {
    axiosMock.onGet("/api/teamprojects/dashboard").reply(200, []);
    renderCard();
    fireEvent.click(toggle());

    expect(await screen.findByTestId(`${prefix}-empty`)).toHaveTextContent(
      "No Team Projects exist yet; use the Set up Team Projects tab below if you want to set some up",
    );
    expect(screen.queryByTestId(`${prefix}-table`)).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${prefix}-refresh-button`),
    ).not.toBeInTheDocument();
  });

  test("shows a row for each team project, with the columns in order", async () => {
    await openWithRows();

    expect(screen.getByTestId(`${prefix}-text`)).toHaveTextContent(
      "Statistics about each team project's repository, from GitHub. Points are the sum of the labels, colored #FBCA04 and named with a whole number, on merged pull requests. Click + to see each member's own numbers: the pull requests they opened, the code reviews they wrote, and the points of their merged pull requests. Click a team to see it on the Teams tab.",
    );
    const headers = screen
      .getAllByRole("columnheader")
      .map((header) => header.textContent);
    expect(headers).toEqual([
      // the column of + buttons is named for screen readers only
      "Members",
      "Team",
      "Repo",
      "Main branch CI/CD status",
      "Open PRs",
      "Merged PRs",
      "Team code reviews",
      "Points",
    ]);
    expect(screen.getAllByRole("row")).toHaveLength(rows.length + 1);
    expect(
      screen
        .getByTestId(`${prefix}-table-header-members`)
        .querySelector("span"),
    ).toHaveClass("visually-hidden");

    expect(cell(0, "openPullRequests")).toHaveTextContent(/^2$/);
    expect(cell(0, "mergedPullRequests")).toHaveTextContent(/^14$/);
    expect(cell(0, "teamCodeReviews")).toHaveTextContent(/^9$/);
    expect(cell(0, "points")).toHaveTextContent(/^21$/);
    expect(cell(2, "openPullRequests")).toHaveTextContent(/^4$/);
    expect(cell(2, "points")).toHaveTextContent(/^8$/);
  });

  test("has a default test id prefix", () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TeamProjectDashboardCard courseId={7} />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(
      screen.getByTestId("TeamProjectDashboardCard-card"),
    ).toBeInTheDocument();
  });

  test("sorts by team, by repository and by CI status", async () => {
    await openWithRows();
    const repoOrder = () =>
      screen
        .getAllByTestId(/-col-repoName-link$/)
        .map((link) => link.textContent);
    const sortBy = (column) =>
      fireEvent.click(
        screen.getByTestId(`${prefix}-table-header-${column}-sort-header`),
      );

    // the rows are already in team order, so the second click shows sorting
    sortBy("teamName");
    sortBy("teamName");
    expect(repoOrder()[0]).toBe("proj-gone-s26-03");

    sortBy("repoName");
    expect(repoOrder()).toEqual([
      "proj-courses-s26-01",
      "proj-dining-s26-02",
      "proj-gone-s26-03",
      "proj-happycows-s26-02",
      "proj-organic-s26-01",
    ]);

    // a repository GitHub did not give has no CI status, and comes first
    sortBy("ciStatus");
    expect(repoOrder()).toEqual([
      "proj-gone-s26-03",
      "proj-dining-s26-02",
      "proj-happycows-s26-02",
      "proj-organic-s26-01",
      "proj-courses-s26-01",
    ]);
  });

  test("team names link to the team on the Teams tab", async () => {
    await openWithRows();

    const link = screen.getByTestId(
      `${prefix}-table-cell-row-2-col-teamName-link`,
    );
    expect(link).toHaveTextContent("s26-02");
    expect(link).toHaveClass("text-nowrap");
    expect(link).toHaveAttribute(
      "href",
      "/instructor/courses/7?tab=teams&team=12",
    );
  });

  test("repository names link to the repository on GitHub, in a new tab", async () => {
    await openWithRows();

    const link = screen.getByTestId(
      `${prefix}-table-cell-row-0-col-repoName-link`,
    );
    expect(link).toHaveTextContent("proj-courses-s26-01");
    expect(link).toHaveClass("text-nowrap");
    expect(link).toHaveAttribute(
      "href",
      "https://github.com/ucsb-cs156-s26/proj-courses-s26-01",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  test("shows the CI status with GitHub's icons, and says it in words for screen readers", async () => {
    await openWithRows();

    const expected = [
      [0, "Success", "#1a7f37"],
      [1, "Pending", "#9a6700"],
      [2, "Failed", "#d1242f"],
    ];
    expected.forEach(([row, label, color]) => {
      const status = screen.getByTestId(
        `${prefix}-table-cell-row-${row}-col-ciStatus-status`,
      );
      expect(status).toHaveTextContent(new RegExp(`^${label}$`));
      expect(status.querySelector(".visually-hidden")).toHaveTextContent(label);
      const icon = status.querySelector("svg");
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon).toHaveStyle({ color });
    });

    const none = screen.getByTestId(
      `${prefix}-table-cell-row-3-col-ciStatus-status`,
    );
    expect(none).toHaveTextContent(/^No checks$/);
    expect(none).toHaveClass("text-muted");
    expect(none.querySelector("svg")).toBeNull();
  });

  test("a repository GitHub did not give shows why, and no statistics", async () => {
    await openWithRows();

    const error = screen.getByTestId(
      `${prefix}-table-cell-row-4-col-ciStatus-error`,
    );
    expect(error).toHaveTextContent(
      "Repository ucsb-cs156-s26/proj-gone-s26-03 was not found on GitHub, or the GitHub app cannot read it.",
    );
    expect(error).toHaveClass("text-danger");
    expect(
      screen.queryByTestId(`${prefix}-table-cell-row-4-col-ciStatus-status`),
    ).not.toBeInTheDocument();

    [
      "openPullRequests",
      "mergedPullRequests",
      "teamCodeReviews",
      "points",
    ].forEach((column) => {
      const notAvailable = cell(4, column);
      expect(notAvailable).toHaveTextContent(/^—Not available$/);
      expect(
        notAvailable.querySelector("[aria-hidden='true']"),
      ).toHaveTextContent(/^—$/);
      expect(notAvailable.querySelector(".visually-hidden")).toHaveTextContent(
        /^Not available$/,
      );
    });
    // a repository with statistics of 0 shows them
    expect(cell(3, "points")).toHaveTextContent(/^0$/);
  });

  test("Refresh asks GitHub again, and says so while it does", async () => {
    await openWithRows();
    const refresh = screen.getByTestId(`${prefix}-refresh-button`);
    expect(refresh).toHaveTextContent("Refresh");
    expect(refresh).toHaveClass("btn btn-outline-primary btn-sm mb-3");
    expect(refresh).toBeEnabled();

    let respond;
    axiosMock
      .onGet("/api/teamprojects/dashboard")
      .reply(() => new Promise((resolve) => (respond = resolve)));
    fireEvent.click(refresh);

    await waitFor(() => expect(refresh).toBeDisabled());
    expect(refresh).toHaveTextContent("Refreshing...");
    await waitFor(() => expect(respond).toBeDefined());
    await act(async () => respond([200, [rows[0]]]));

    await waitFor(() => expect(refresh).toBeEnabled());
    expect(refresh).toHaveTextContent(/^Refresh$/);
    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(axiosMock.history.get.length).toBe(2);
  });

  test("when GitHub cannot be asked, says why, once, and Refresh tries again", async () => {
    axiosMock.onGet("/api/teamprojects/dashboard").replyOnce(400, {
      type: "NoLinkedOrganizationException",
      message: "No linked GitHub Organization to CMPSC 156.",
    });
    axiosMock.onGet("/api/teamprojects/dashboard").replyOnce(200, rows);
    renderCard();
    fireEvent.click(toggle());

    const error = await screen.findByTestId(`${prefix}-error`);
    expect(error).toHaveTextContent(
      "Could not get the statistics from GitHub: No linked GitHub Organization to CMPSC 156.",
    );
    expect(error).toHaveClass("text-danger");
    // not retried, and said on the card rather than in a toast
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(axiosMock.history.get.length).toBe(1);
    expect(mockToast).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId(`${prefix}-refresh-button`));

    await screen.findByTestId(`${prefix}-table`);
    expect(screen.queryByTestId(`${prefix}-error`)).not.toBeInTheDocument();
    expect(axiosMock.history.get.length).toBe(2);
  });

  test("keeps the statistics for 5 minutes, even when the window gets focus again", async () => {
    const start = Date.now();
    const now = vi.spyOn(Date, "now").mockReturnValue(start);
    await openWithRows();
    expect(axiosMock.history.get.length).toBe(1);

    // closed and opened again 4 minutes later: still kept
    now.mockReturnValue(start + 4 * MINUTE);
    fireEvent.click(toggle());
    expect(window.localStorage.getItem(storageKey)).toBe("false");
    fireEvent.click(toggle());
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(axiosMock.history.get.length).toBe(1);

    // later, the window getting focus does not ask again
    now.mockReturnValue(start + 6 * MINUTE);
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    focusManager.setFocused(undefined);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(axiosMock.history.get.length).toBe(1);

    // but opening the card again does
    fireEvent.click(toggle());
    fireEvent.click(toggle());
    await waitFor(() => expect(axiosMock.history.get.length).toBe(2));
  });

  describe("members", () => {
    const rowTestIds = () =>
      screen
        .getAllByRole("row")
        .slice(1)
        .map((row) =>
          row.getAttribute("data-testid").replace(`${prefix}-table-row-`, ""),
        );
    const membersButton = (row) =>
      screen.getByTestId(`${prefix}-table-cell-row-${row}-col-members-button`);

    test("each row has a + that shows its team's members under it, and hides them again", async () => {
      await openWithRows();

      const button = membersButton(0);
      expect(button).toBe(
        screen.getByRole("button", {
          name: "Members of s26-01 on proj-courses-s26-01",
        }),
      );
      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(button).toHaveClass("btn btn-outline-secondary btn-sm py-0 px-1");
      const plus = button.querySelector("svg");
      expect(plus).toHaveAttribute("aria-hidden", "true");
      expect(rowTestIds()).toEqual(["0", "1", "2", "3", "4"]);

      fireEvent.click(button);

      expect(button).toHaveAttribute("aria-expanded", "true");
      // the icon changes from + to -
      expect(button.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      expect(button.querySelector("svg").innerHTML).not.toBe(plus.innerHTML);
      expect(rowTestIds()).toEqual([
        "0",
        "0.0",
        "0.1",
        "0.2",
        "1",
        "2",
        "3",
        "4",
      ]);

      fireEvent.click(button);

      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(button.querySelector("svg").innerHTML).toBe(plus.innerHTML);
      expect(rowTestIds()).toEqual(["0", "1", "2", "3", "4"]);
    });

    test("a member's row has their GitHub login, their given name, and their own numbers", async () => {
      await openWithRows();
      fireEvent.click(membersButton(0));

      const login = screen.getByTestId(
        `${prefix}-table-cell-row-0.0-col-teamName-githubLogin`,
      );
      expect(login).toHaveTextContent(/^alicegaucho$/);
      expect(login).toHaveClass("ms-3 text-nowrap");
      expect(cell("0.0", "repoName")).toHaveTextContent(/^Alice$/);
      expect(cell("0.0", "ciStatus")).toBeEmptyDOMElement();
      expect(cell("0.0", "openPullRequests")).toHaveTextContent(/^1$/);
      expect(cell("0.0", "mergedPullRequests")).toHaveTextContent(/^8$/);
      expect(cell("0.0", "teamCodeReviews")).toHaveTextContent(/^5$/);
      expect(cell("0.0", "points")).toHaveTextContent(/^13$/);
      // a member's row has no + of its own, and no links
      expect(cell("0.0", "members")).toBeEmptyDOMElement();
      expect(cell("0.0", "teamName").querySelector("a")).toBeNull();
      expect(cell("0.0", "repoName").querySelector("a")).toBeNull();

      expect(cell("0.2", "repoName")).toHaveTextContent(/^Chris$/);
      expect(cell("0.2", "points")).toHaveTextContent(/^8$/);
    });

    test("a member with no GitHub account is listed, with blank numbers", async () => {
      await openWithRows();
      fireEvent.click(membersButton(0));

      const login = screen.getByTestId(
        `${prefix}-table-cell-row-0.1-col-teamName-githubLogin`,
      );
      expect(login).toHaveTextContent(/^No GitHub account$/);
      expect(login.querySelector("span")).toHaveClass("text-muted");
      expect(cell("0.1", "repoName")).toHaveTextContent(/^Bob$/);
      [
        "openPullRequests",
        "mergedPullRequests",
        "teamCodeReviews",
        "points",
      ].forEach((column) => expect(cell("0.1", column)).toBeEmptyDOMElement());
    });

    test("the members of a repository GitHub did not give have blank numbers", async () => {
      await openWithRows();
      fireEvent.click(membersButton(4));

      expect(
        screen.getByTestId(
          `${prefix}-table-cell-row-4.0-col-teamName-githubLogin`,
        ),
      ).toHaveTextContent(/^fran-ucsb$/);
      expect(cell("4.0", "ciStatus")).toBeEmptyDOMElement();
      [
        "openPullRequests",
        "mergedPullRequests",
        "teamCodeReviews",
        "points",
      ].forEach((column) => expect(cell("4.0", column)).toBeEmptyDOMElement());
    });

    test("the + is a button that can be used with the keyboard", async () => {
      const user = userEvent.setup();
      await openWithRows();
      const button = membersButton(1);
      expect(button.tagName).toBe("BUTTON");
      expect(button).toHaveAttribute("type", "button");

      button.focus();
      expect(button).toHaveFocus();
      await user.keyboard("{Enter}");
      expect(button).toHaveAttribute("aria-expanded", "true");
      expect(rowTestIds()).toEqual([
        "0",
        "1",
        "1.0",
        "1.1",
        "1.2",
        "2",
        "3",
        "4",
      ]);

      await user.keyboard(" ");
      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(rowTestIds()).toEqual(["0", "1", "2", "3", "4"]);
    });

    test("a team project whose team has no members has no +", async () => {
      axiosMock
        .onGet("/api/teamprojects/dashboard")
        .reply(200, [{ ...rows[0], members: [] }, rows[1]]);
      renderCard();
      fireEvent.click(toggle());
      await screen.findByTestId(`${prefix}-table`);

      expect(cell(0, "members")).toBeEmptyDOMElement();
      expect(membersButton(1)).toBeInTheDocument();
    });

    test("sorting a column sorts each team's members by it too", async () => {
      await openWithRows();
      fireEvent.click(membersButton(0));

      fireEvent.click(
        screen.getByTestId(
          `${prefix}-table-header-teamCodeReviews-sort-header`,
        ),
      );

      // numbers sort from the highest first; a member's blank number is lowest
      expect(rowTestIds()).toEqual([
        "0",
        "0.0",
        "0.2",
        "0.1",
        "2",
        "1",
        "3",
        "4",
      ]);
    });

    test("members stay shown when the statistics are refreshed", async () => {
      await openWithRows();
      fireEvent.click(membersButton(0));

      fireEvent.click(screen.getByTestId(`${prefix}-refresh-button`));
      await waitFor(() => expect(axiosMock.history.get.length).toBe(2));
      await waitFor(() =>
        expect(screen.getByTestId(`${prefix}-refresh-button`)).toBeEnabled(),
      );

      expect(membersButton(0)).toHaveAttribute("aria-expanded", "true");
      expect(rowTestIds()).toEqual([
        "0",
        "0.0",
        "0.1",
        "0.2",
        "1",
        "2",
        "3",
        "4",
      ]);
    });
  });
});

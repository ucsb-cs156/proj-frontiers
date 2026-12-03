import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { beforeEach, describe, expect, test, vi } from "vitest";

import SetUpTeamProjectsCard from "main/components/TeamProjects/SetUpTeamProjectsCard";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";
import * as useBackendModule from "main/utils/useBackend";

const mockToast = vi.fn();
vi.mock("react-toastify", async (importOriginal) => ({
  ...(await importOriginal()),
  toast: (x) => mockToast(x),
}));

const useBackendSpy = vi.spyOn(useBackendModule, "useBackend");
const axiosMock = new AxiosMockAdapter(axios);
const queryClient = new QueryClient();
const testId = "Prefix";
const formId = "TeamProjectForm";
const csvFormId = "TeamProjectsCSVUploadForm";

const projectsUrl = "/api/teamprojects";
const teamsUrl = "/api/teams/all?courseId=7";

const csvFile = new File(["team,repo\ns26-01,proj-x\n"], "projects.csv", {
  type: "text/csv",
});

const renderCard = (props = {}) =>
  render(
    <QueryClientProvider client={queryClient}>
      <SetUpTeamProjectsCard courseId={7} testIdPrefix={testId} {...props} />
    </QueryClientProvider>,
  );

const openCard = () =>
  fireEvent.click(screen.getByRole("button", { name: "Set up Team Projects" }));

const shownRepos = () =>
  screen
    .queryAllByTestId(/^Prefix-table-cell-row-\d+-col-repoName$/)
    .map((cell) => cell.textContent);

const uploadCsv = async () => {
  const user = userEvent.setup();
  fireEvent.click(screen.getByTestId(`${testId}-csv-upload-button`));
  await user.upload(await screen.findByTestId(`${csvFormId}-upload`), csvFile);
  fireEvent.click(screen.getByTestId(`${csvFormId}-submit`));
};

describe("SetUpTeamProjectsCard tests", () => {
  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    mockToast.mockClear();
    useBackendSpy.mockClear();
    window.localStorage.clear();
    axiosMock.onGet(projectsUrl).reply(200, teamProjectsFixtures.threeProjects);
    axiosMock.onGet(teamsUrl).reply(200, teamProjectsFixtures.teams);
  });

  test("starts out closed, remembers when it is opened, and loads the projects and the teams", async () => {
    renderCard();

    const card = screen.getByTestId(`${testId}-card`);
    expect(card).toHaveAttribute("class", "mt-3 card");
    const toggle = screen.getByRole("button", { name: "Set up Team Projects" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    openCard();

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    // no modal is open at first
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-create-modal`),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId(`${testId}-csv-modal`)).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`${testId}-csv-result-modal`),
    ).not.toBeInTheDocument();
    expect(
      window.localStorage.getItem("frontiers.teamProjects.7.setUpCard"),
    ).toBe("true");
    await waitFor(() =>
      expect(shownRepos()).toEqual([
        "proj-courses-s26-01",
        "proj-organic-s26-01",
        "proj-dining-s26-02",
      ]),
    );
    expect(useBackendSpy).toHaveBeenCalledWith(
      ["/api/teamprojects?courseId=7"],
      { method: "GET", url: "/api/teamprojects", params: { courseId: 7 } },
      [],
      true,
    );
    expect(useBackendSpy).toHaveBeenCalledWith(
      [teamsUrl],
      { method: "GET", url: teamsUrl },
      [],
      true,
    );
    expect(screen.getByTestId(`${testId}-text`)).toHaveTextContent(
      "A team project is a repository in the course's GitHub organization that a team works on. A team can have any number of projects. The repository must already exist, and the team must have write permission or higher on it; this is checked with GitHub.",
    );
    expect(screen.getByTestId(`${testId}-csv-text`)).toHaveTextContent(
      "Upload CSV adds projects from a CSV file whose first line is team,repo. Projects that are not in the file are left as they are. Download CSV gives this table in the same format.",
    );
    expect(screen.getByTestId(`${testId}-create-button`)).toHaveTextContent(
      "Create Team Project",
    );
    expect(screen.getByTestId(`${testId}-create-button`)).toHaveClass("w-100");
    expect(screen.getByTestId(`${testId}-csv-upload-button`)).toHaveTextContent(
      "Upload CSV",
    );
    expect(screen.getByTestId(`${testId}-csv-upload-button`)).toHaveClass(
      "w-100",
    );
    expect(
      screen.getByTestId(`${testId}-csv-download-button`),
    ).toHaveTextContent("Download CSV");
    expect(screen.getByTestId(`${testId}-csv-download-button`)).toHaveClass(
      "w-100",
    );
  });

  test("starts out open when it was left open", () => {
    window.localStorage.setItem("frontiers.teamProjects.7.setUpCard", "true");
    renderCard();
    expect(
      screen.getByRole("button", { name: "Set up Team Projects" }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  test("has a default test id prefix", () => {
    render(
      <QueryClientProvider client={queryClient}>
        <SetUpTeamProjectsCard courseId={7} />
      </QueryClientProvider>,
    );
    expect(
      screen.getByTestId("SetUpTeamProjectsCard-card"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("SetUpTeamProjectsCard-table"),
    ).toBeInTheDocument();
  });

  test("the search box keeps the projects whose team or repository matches", async () => {
    renderCard();
    openCard();
    await waitFor(() => expect(shownRepos().length).toBe(3));

    const search = screen.getByLabelText("Search by team or repository");
    expect(search).toBe(screen.getByTestId(`${testId}-search`));
    expect(search).toHaveAttribute("type", "search");
    expect(search).toHaveValue("");

    fireEvent.change(search, { target: { value: "S26-02" } });
    expect(search).toHaveValue("S26-02");
    expect(shownRepos()).toEqual(["proj-dining-s26-02"]);

    fireEvent.change(search, { target: { value: "organic" } });
    expect(shownRepos()).toEqual(["proj-organic-s26-01"]);

    fireEvent.change(search, { target: { value: "" } });
    expect(shownRepos().length).toBe(3);
  });

  test("creating a team project posts it, says so, closes the modal and reloads the list", async () => {
    axiosMock
      .onGet("/api/teamprojects/check")
      .reply(200, teamProjectsFixtures.checkOk);
    axiosMock.onPost(projectsUrl).reply(200, teamProjectsFixtures.created);
    renderCard();
    openCard();

    fireEvent.click(screen.getByTestId(`${testId}-create-button`));
    const modal = await screen.findByTestId(`${testId}-create-modal`);
    expect(modal).toHaveTextContent("Create Team Project");
    expect(modal).toHaveClass("modal-dialog modal-dialog-centered");
    await waitFor(() =>
      expect(screen.getByTestId(`${formId}-teamId`)).toHaveTextContent(
        "s26-02",
      ),
    );

    fireEvent.change(screen.getByTestId(`${formId}-teamId`), {
      target: { value: "12" },
    });
    fireEvent.change(screen.getByTestId(`${formId}-repoName`), {
      target: { value: "proj-happycows-s26-02" },
    });
    fireEvent.click(screen.getByTestId(`${formId}-submit`));

    await waitFor(() => expect(axiosMock.history.post.length).toBe(1));
    expect(axiosMock.history.post[0].params).toEqual({
      courseId: 7,
      teamId: 12,
      repoName: "proj-happycows-s26-02",
    });
    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        "Repository proj-happycows-s26-02 is now a project of team s26-02.",
      ),
    );
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-create-modal`),
      ).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        axiosMock.history.get.filter((r) => r.url === projectsUrl).length,
      ).toBe(2),
    );
  });

  test("a create that the backend refuses shows why, and leaves the modal open", async () => {
    axiosMock.onPost(projectsUrl).reply(409);
    renderCard();
    openCard();

    fireEvent.click(screen.getByTestId(`${testId}-create-button`));
    await screen.findByTestId(`${testId}-create-modal`);
    await waitFor(() =>
      expect(screen.getByTestId(`${formId}-teamId`)).toHaveTextContent(
        "s26-01",
      ),
    );
    fireEvent.change(screen.getByTestId(`${formId}-teamId`), {
      target: { value: "11" },
    });
    fireEvent.change(screen.getByTestId(`${formId}-repoName`), {
      target: { value: "proj-courses-s26-01" },
    });
    fireEvent.click(screen.getByTestId(`${formId}-submit`));

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        "That team already has that repository as a project.",
      ),
    );
    expect(screen.getByTestId(`${testId}-create-modal`)).toBeInTheDocument();
  });

  test("the create modal can be closed without creating anything", async () => {
    renderCard();
    openCard();

    fireEvent.click(screen.getByTestId(`${testId}-create-button`));
    const modal = await screen.findByTestId(`${testId}-create-modal`);
    fireEvent.click(modal.querySelector(".btn-close"));

    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-create-modal`),
      ).not.toBeInTheDocument(),
    );
    expect(axiosMock.history.post.length).toBe(0);
  });

  test("Download CSV opens the CSV of this course in a new tab", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    renderCard();
    openCard();

    fireEvent.click(screen.getByTestId(`${testId}-csv-download-button`));

    expect(open).toHaveBeenCalledWith(
      "/api/teamprojects/csv?courseId=7",
      "_blank",
    );
    open.mockRestore();
  });

  test("an upload sends the file, then shows the counts and the rejected rows, and reloads the list", async () => {
    axiosMock
      .onPost("/api/teamprojects/upload/csv")
      .reply(200, teamProjectsFixtures.uploadResult);
    renderCard();
    openCard();

    await uploadCsv();

    await waitFor(() => expect(axiosMock.history.post.length).toBe(1));
    expect(axiosMock.history.post[0].params).toEqual({ courseId: 7 });
    expect(axiosMock.history.post[0].data.get("file")).toStrictEqual(csvFile);

    const resultModal = await screen.findByTestId(`${testId}-csv-result-modal`);
    expect(resultModal).toHaveTextContent("Team Projects CSV Uploaded");
    expect(resultModal).toHaveClass("modal-dialog modal-dialog-centered");
    expect(screen.getByTestId(`${testId}-csv-result-counts`)).toHaveTextContent(
      "Created: 2, already there: 1.",
    );
    const rejected = screen.getByTestId(`${testId}-csv-result-rejected`);
    expect(rejected).toHaveTextContent("These rows were not uploaded:");
    expect(screen.getByText("These rows were not uploaded:")).toHaveClass(
      "text-danger",
    );
    expect(
      [...rejected.querySelectorAll("li")].map((li) => li.textContent),
    ).toEqual(teamProjectsFixtures.uploadResult.rejected);
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-csv-modal`),
      ).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        axiosMock.history.get.filter((r) => r.url === projectsUrl).length,
      ).toBe(2),
    );

    fireEvent.click(resultModal.querySelector(".btn-close"));
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-csv-result-modal`),
      ).not.toBeInTheDocument(),
    );
  });

  test("an upload with no rejected rows lists none", async () => {
    axiosMock
      .onPost("/api/teamprojects/upload/csv")
      .reply(200, { created: 1, unchanged: 0, rejected: [] });
    renderCard();
    openCard();

    await uploadCsv();

    expect(
      await screen.findByTestId(`${testId}-csv-result-counts`),
    ).toHaveTextContent("Created: 1, already there: 0.");
    expect(
      screen.queryByTestId(`${testId}-csv-result-rejected`),
    ).not.toBeInTheDocument();
  });

  test("a file that is not accepted says what the first line must be", async () => {
    axiosMock.onPost("/api/teamprojects/upload/csv").reply(400);
    renderCard();
    openCard();

    await uploadCsv();

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        "The file was not uploaded. It must be a CSV file whose first line is team,repo",
      ),
    );
    expect(screen.getByTestId(`${testId}-csv-modal`)).toBeInTheDocument();
  });

  test("another upload error shows the backend's message", async () => {
    axiosMock
      .onPost("/api/teamprojects/upload/csv")
      .reply(500, { message: "GitHub is down" });
    renderCard();
    openCard();

    await uploadCsv();

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith("GitHub is down"),
    );
  });

  test("an upload that gets no answer shows the error", async () => {
    axiosMock.onPost("/api/teamprojects/upload/csv").networkError();
    renderCard();
    openCard();

    await uploadCsv();

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith("Error: Network Error"),
    );
    expect(screen.getByTestId(`${testId}-csv-modal`)).toBeInTheDocument();
  });

  test("the upload modal can be closed without uploading", async () => {
    renderCard();
    openCard();

    fireEvent.click(screen.getByTestId(`${testId}-csv-upload-button`));
    const modal = await screen.findByTestId(`${testId}-csv-modal`);
    expect(modal).toHaveTextContent("Upload Team Projects CSV");
    expect(modal).toHaveClass("modal-dialog modal-dialog-centered");
    fireEvent.click(modal.querySelector(".btn-close"));

    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-csv-modal`),
      ).not.toBeInTheDocument(),
    );
    expect(axiosMock.history.post.length).toBe(0);
  });

  test("Refresh Repo Cache launches the job, says that it started, and is disabled until it has", async () => {
    let respond;
    axiosMock
      .onPost("/api/repocache/refresh")
      .reply(() => new Promise((resolve) => (respond = resolve)));
    renderCard();
    openCard();

    expect(screen.getByTestId(`${testId}-repo-cache-text`)).toHaveTextContent(
      "Frontiers keeps a list of the organization's repositories, the repo cache, to look them up by name quickly. If a repository is not coming up, click Refresh Repo Cache to get the list from GitHub again.",
    );
    const button = screen.getByTestId(`${testId}-refresh-repo-cache-button`);
    expect(button).toHaveTextContent(/^Refresh Repo Cache$/);
    expect(button).toHaveAttribute("class", "w-100 btn btn-outline-primary");
    expect(button).toBeEnabled();

    fireEvent.click(button);

    await waitFor(() => expect(button).toBeDisabled());
    await waitFor(() => expect(respond).toBeDefined());
    expect(axiosMock.history.post[0].params).toEqual({ courseId: 7 });
    await act(async () => respond([200, { id: 17, status: "running" }]));

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        "Refreshing the repo cache (job 17). It may take a minute.",
      ),
    );
    await waitFor(() => expect(button).toBeEnabled());
  });

  test("a repo cache refresh that the backend refuses says why", async () => {
    axiosMock.onPost("/api/repocache/refresh").reply(400, {
      type: "NoLinkedOrganizationException",
      message: "No linked GitHub Organization to CMPSC 156.",
    });
    renderCard();
    openCard();

    fireEvent.click(screen.getByTestId(`${testId}-refresh-repo-cache-button`));

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        "No linked GitHub Organization to CMPSC 156.",
      ),
    );
  });
});

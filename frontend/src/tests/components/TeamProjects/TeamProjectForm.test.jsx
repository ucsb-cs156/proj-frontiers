import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { beforeEach, describe, expect, test, vi } from "vitest";

import TeamProjectForm from "main/components/TeamProjects/TeamProjectForm";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";

const mockToast = vi.fn();
vi.mock("react-toastify", async (importOriginal) => ({
  ...(await importOriginal()),
  toast: (x) => mockToast(x),
}));

const axiosMock = new AxiosMockAdapter(axios);
const queryClient = new QueryClient();
const formId = "TeamProjectForm";
const checkUrl = "/api/teamprojects/check";
const searchUrl = "/api/repocache/search";

const renderForm = (submitAction = vi.fn()) => {
  render(
    <QueryClientProvider client={queryClient}>
      <TeamProjectForm
        teams={teamProjectsFixtures.teams}
        courseId={7}
        submitAction={submitAction}
      />
    </QueryClientProvider>,
  );
  return submitAction;
};

const teamSelect = () => screen.getByLabelText("Team");
const repoInput = () => screen.getByLabelText("Repository");
const checkArea = () => screen.getByTestId(`${formId}-check`);
const suggestionsStatus = () =>
  screen.getByTestId(`${formId}-suggestions-status`);
// The suggestions in the listbox under the repository field (the team
// dropdown's choices are options too).
const suggestionOptions = () => {
  const listbox = screen.queryByRole("listbox");
  return listbox ? within(listbox).queryAllByRole("option") : [];
};
const optionNames = () =>
  suggestionOptions().map((option) => option.textContent);

// The form also searches the repo cache as the name is typed, so the requests
// to check a repository on GitHub, and the searches, are counted apart.
const checkRequests = () =>
  axiosMock.history.get.filter((request) => request.url === checkUrl);
const searchRequests = () =>
  axiosMock.history.get.filter((request) => request.url === searchUrl);

// The repo cache of the fixtures, searched as the backend does.
const answerSearches = () =>
  axiosMock
    .onGet(searchUrl)
    .reply((config) => [
      200,
      teamProjectsFixtures.searchRepoCache(config.params.query),
    ]);

const typeRepo = (value) => {
  fireEvent.change(repoInput(), { target: { value } });
  fireEvent.blur(repoInput());
};

describe("TeamProjectForm tests", () => {
  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    mockToast.mockClear();
    answerSearches();
  });

  test("has a team dropdown, a repository field with its help, and a Create button", () => {
    renderForm();

    expect(teamSelect()).toBe(screen.getByTestId(`${formId}-teamId`));
    expect(teamSelect()).toHaveAttribute("id", "teamProjectTeamId");
    expect(
      [...teamSelect().querySelectorAll("option")].map((o) => [
        o.value,
        o.textContent,
      ]),
    ).toEqual([
      ["", "Select a team"],
      ["11", "s26-01"],
      ["12", "s26-02"],
    ]);
    expect(repoInput()).toBe(screen.getByTestId(`${formId}-repoName`));
    expect(repoInput()).toHaveAttribute("id", "teamProjectRepoName");
    expect(repoInput()).toHaveAttribute("type", "text");
    expect(repoInput()).toHaveValue("");
    expect(repoInput()).toHaveAttribute("role", "combobox");
    expect(repoInput()).toHaveAttribute("aria-autocomplete", "both");
    expect(repoInput()).toHaveAttribute("aria-expanded", "false");
    expect(suggestionsStatus()).toHaveAttribute("role", "status");
    expect(suggestionsStatus()).toHaveClass("visually-hidden");
    expect(suggestionsStatus()).toBeEmptyDOMElement();
    expect(repoInput()).toHaveAttribute(
      "aria-describedby",
      "teamProjectRepoNameHelp teamProjectRepoNameCheck",
    );
    expect(
      document.getElementById("teamProjectRepoNameHelp"),
    ).toHaveTextContent(
      "The name of a repository in the course's GitHub organization, without the organization. The team needs write permission or higher on it. Start typing to pick one from the repo cache. If a repository is not coming up, type its full name, or close this window and click Refresh Repo Cache.",
    );
    expect(checkArea()).toHaveAttribute("id", "teamProjectRepoNameCheck");
    expect(checkArea()).toHaveAttribute("aria-live", "polite");
    expect(checkArea()).toHaveClass("mt-1");
    expect(checkArea()).toBeEmptyDOMElement();
    expect(screen.getByTestId(`${formId}-submit`)).toHaveTextContent("Create");
    expect(screen.getByTestId(`${formId}-submit`)).toHaveAttribute(
      "type",
      "submit",
    );
  });

  test("a team and a repository are required, and the name must be valid", async () => {
    const submitAction = renderForm();

    fireEvent.click(screen.getByTestId(`${formId}-submit`));

    expect(await screen.findByText("Team is required.")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Use at most 100 letters, digits, hyphens, underscores and periods.",
      ),
    ).toBeInTheDocument();
    expect(teamSelect()).toHaveClass("is-invalid");
    expect(repoInput()).toHaveClass("is-invalid");
    expect(screen.getByTestId(`${formId}-repoName-error`)).toHaveClass(
      "invalid-feedback d-block",
    );

    fireEvent.change(repoInput(), { target: { value: "proj courses" } });
    fireEvent.click(screen.getByTestId(`${formId}-submit`));
    await waitFor(() =>
      expect(
        screen.getByText(
          "Use at most 100 letters, digits, hyphens, underscores and periods.",
        ),
      ).toBeInTheDocument(),
    );
    expect(submitAction).not.toHaveBeenCalled();
    expect(checkRequests().length).toBe(0);
  });

  test("submits the team id and the name without surrounding spaces", async () => {
    axiosMock.onGet(checkUrl).reply(200, teamProjectsFixtures.checkOk);
    const submitAction = renderForm();

    fireEvent.change(teamSelect(), { target: { value: "12" } });
    fireEvent.change(repoInput(), {
      target: { value: "  proj-happycows-s26-02 " },
    });
    fireEvent.click(screen.getByTestId(`${formId}-submit`));

    await waitFor(() =>
      expect(submitAction).toHaveBeenCalledWith({
        teamId: 12,
        repoName: "proj-happycows-s26-02",
      }),
    );
    expect(teamSelect()).not.toHaveClass("is-invalid");
    expect(repoInput()).not.toHaveClass("is-invalid");
    expect(
      screen.queryByTestId(`${formId}-repoName-error`),
    ).not.toBeInTheDocument();
  });

  test("leaving the repository field asks GitHub, through the backend, and shows a good answer", async () => {
    let resolveCheck;
    axiosMock.onGet(checkUrl).reply(
      () =>
        new Promise((resolve) => {
          resolveCheck = () => resolve([200, teamProjectsFixtures.checkOk]);
        }),
    );
    renderForm();

    fireEvent.change(teamSelect(), { target: { value: "11" } });
    // only the team so far: nothing to check yet
    expect(checkRequests().length).toBe(0);
    typeRepo(" proj-courses-s26-01 ");

    await waitFor(() => expect(checkRequests().length).toBe(1));
    expect(checkRequests()[0].url).toBe(checkUrl);
    expect(checkRequests()[0].method).toBe("get");
    expect(checkRequests()[0].params).toEqual({
      courseId: 7,
      teamId: 11,
      repoName: "proj-courses-s26-01",
    });
    expect(await screen.findByText("Checking on GitHub...")).toHaveClass(
      "text-muted",
    );

    resolveCheck();

    const result = await screen.findByTestId(`${formId}-check-result`);
    expect(result).toHaveTextContent(
      "✓ Team s26-01 has write permission or higher on ucsb-cs156-s26/proj-courses-s26-01.",
    );
    expect(result).toHaveClass("text-success");
    expect(result).not.toHaveClass("text-danger");
    expect(result.firstChild).toHaveAttribute("aria-hidden", "true");
    expect(result.firstChild).toHaveTextContent("✓");
    expect(screen.queryByText("Checking on GitHub...")).not.toBeInTheDocument();
    expect(mockToast).not.toHaveBeenCalled();
  });

  test("shows a bad answer in red, with a cross", async () => {
    axiosMock.onGet(checkUrl).reply(200, teamProjectsFixtures.checkReadOnly);
    renderForm();

    fireEvent.change(teamSelect(), { target: { value: "11" } });
    typeRepo("proj-courses-s26-01");

    const result = await screen.findByTestId(`${formId}-check-result`);
    expect(result).toHaveTextContent(
      "✗ Team s26-01 can only read ucsb-cs156-s26/proj-courses-s26-01; it needs write permission or higher.",
    );
    expect(result).toHaveClass("text-danger");
    expect(result).not.toHaveClass("text-success");
    expect(result.firstChild).toHaveTextContent("✗");
  });

  test("a failed check shows the backend's message instead of a toast", async () => {
    axiosMock
      .onGet(checkUrl)
      .reply(400, { message: "Repository name is not valid" });
    renderForm();

    fireEvent.change(teamSelect(), { target: { value: "11" } });
    typeRepo("proj-x");

    const result = await screen.findByTestId(`${formId}-check-result`);
    expect(result).toHaveTextContent("✗ Repository name is not valid");
    expect(result).toHaveClass("text-danger");
    expect(mockToast).not.toHaveBeenCalled();
  });

  test("changing the team checks again, and editing the name clears the answer", async () => {
    axiosMock.onGet(checkUrl).reply(200, teamProjectsFixtures.checkOk);
    renderForm();

    // a name first, then the team
    typeRepo("proj-courses-s26-01");
    expect(checkRequests().length).toBe(0);
    fireEvent.change(teamSelect(), { target: { value: "12" } });

    await screen.findByTestId(`${formId}-check-result`);
    expect(checkRequests()[0].params.teamId).toBe(12);

    fireEvent.change(repoInput(), { target: { value: "proj-courses-s26-0" } });
    expect(
      screen.queryByTestId(`${formId}-check-result`),
    ).not.toBeInTheDocument();
  });

  test("an invalid name, or no team, is not checked, and clears an earlier answer", async () => {
    axiosMock.onGet(checkUrl).reply(200, teamProjectsFixtures.checkOk);
    renderForm();

    // a valid name, before any team is chosen
    typeRepo("proj-courses-s26-01");
    expect(checkRequests().length).toBe(0);
    expect(
      screen.queryByTestId(`${formId}-check-result`),
    ).not.toBeInTheDocument();

    fireEvent.change(teamSelect(), { target: { value: "11" } });
    await screen.findByTestId(`${formId}-check-result`);

    // choosing "Select a team" again clears the answer without asking
    fireEvent.change(teamSelect(), { target: { value: "" } });
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${formId}-check-result`),
      ).not.toBeInTheDocument(),
    );
    expect(checkRequests().length).toBe(1);

    fireEvent.change(teamSelect(), { target: { value: "11" } });
    await screen.findByTestId(`${formId}-check-result`);
    expect(checkRequests().length).toBe(2);

    typeRepo("proj courses");
    expect(
      screen.queryByTestId(`${formId}-check-result`),
    ).not.toBeInTheDocument();
    fireEvent.blur(repoInput());
    expect(checkRequests().length).toBe(2);
  });
});

describe("TeamProjectForm suggestions from the repo cache", () => {
  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    mockToast.mockClear();
    answerSearches();
  });

  test("typing suggests the matching repositories of the repo cache, in a listbox", async () => {
    renderForm();
    expect(searchRequests().length).toBe(0);

    fireEvent.change(repoInput(), { target: { value: "proj-c" } });

    await waitFor(() =>
      expect(optionNames()).toEqual([
        "proj-courses-s26-01",
        "proj-courses-s26-02",
      ]),
    );
    expect(searchRequests().length).toBe(1);
    expect(searchRequests()[0].method).toBe("get");
    expect(searchRequests()[0].params).toEqual({
      courseId: 7,
      query: "proj-c",
    });
    expect(repoInput()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("listbox")).toHaveAttribute(
      "id",
      "teamProjectRepoNameSuggestions",
    );
    expect(suggestionsStatus()).toHaveTextContent(
      "2 repositories in the repo cache match.",
    );
    // a suggestion is not a check: nothing is asked of GitHub yet
    expect(checkRequests().length).toBe(0);
  });

  test("searches once typing pauses, ignoring case and surrounding spaces", async () => {
    renderForm();

    fireEvent.change(repoInput(), { target: { value: "p" } });
    fireEvent.change(repoInput(), { target: { value: " JPA " } });

    await waitFor(() => expect(optionNames()).toEqual(["jpa00-alice"]));
    expect(searchRequests().map((request) => request.params.query)).toEqual([
      "JPA",
    ]);
    expect(suggestionsStatus()).toHaveTextContent(
      "1 repository in the repo cache matches.",
    );
  });

  test("nothing is searched until something other than spaces is typed", async () => {
    renderForm();

    // longer than the pause before a search, with nothing typed yet
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(searchRequests().length).toBe(0);
    expect(suggestionsStatus()).toBeEmptyDOMElement();

    fireEvent.change(repoInput(), { target: { value: "   " } });

    // longer than the pause before a search
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(searchRequests().length).toBe(0);
    expect(suggestionsStatus()).toBeEmptyDOMElement();
  });

  test("while it searches, it says so, and narrows down the last suggestions", async () => {
    renderForm();
    fireEvent.change(repoInput(), { target: { value: "proj" } });
    await waitFor(() => expect(optionNames().length).toBe(5));
    expect(suggestionsStatus()).toHaveTextContent(
      "5 repositories in the repo cache match.",
    );

    // from now on, searches are answered only when the test says so
    const unanswered = [];
    axiosMock.onGet(searchUrl).reply(
      (config) =>
        new Promise((resolve) => {
          unanswered.push(() =>
            resolve([
              200,
              teamProjectsFixtures.searchRepoCache(config.params.query),
            ]),
          );
        }),
    );
    fireEvent.change(repoInput(), { target: { value: "proj-o" } });

    // until the answer comes, the last suggestions that still match stay
    expect(optionNames()).toEqual(["proj-organic-s26-01"]);
    expect(suggestionsStatus()).toBeEmptyDOMElement();
    await waitFor(() => expect(searchRequests().length).toBe(2));

    fireEvent.change(repoInput(), { target: { value: "proj-oz" } });
    expect(
      await screen.findByText("Searching the repo cache..."),
    ).toBeInTheDocument();
    await waitFor(() => expect(searchRequests().length).toBe(3));
    expect(screen.getByText("Searching the repo cache...")).toBeInTheDocument();

    unanswered.forEach((answer) => answer());
    expect(
      await screen.findByText(
        "No repository in the repo cache matches. You can still type its full name.",
      ),
    ).toBeInTheDocument();
    expect(suggestionsStatus()).toHaveTextContent(
      "No repository in the repo cache matches.",
    );
  });

  test("a suggestion picked with the keyboard is the name, and is checked on GitHub", async () => {
    axiosMock.onGet(checkUrl).reply(200, teamProjectsFixtures.checkOk);
    const submitAction = renderForm();
    fireEvent.change(teamSelect(), { target: { value: "11" } });

    fireEvent.change(repoInput(), { target: { value: "organic" } });
    await waitFor(() => expect(optionNames()).toEqual(["proj-organic-s26-01"]));

    fireEvent.keyDown(repoInput(), { key: "ArrowDown" });
    expect(repoInput()).toHaveAttribute(
      "aria-activedescendant",
      "teamProjectRepoNameSuggestions-item-0",
    );
    fireEvent.keyDown(repoInput(), { key: "Enter" });

    expect(repoInput()).toHaveValue("proj-organic-s26-01");
    await waitFor(() => expect(checkRequests().length).toBe(1));
    expect(checkRequests()[0].params).toEqual({
      courseId: 7,
      teamId: 11,
      repoName: "proj-organic-s26-01",
    });
    expect(
      await screen.findByTestId(`${formId}-check-result`),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByTestId(`${formId}-submit`));
    await waitFor(() =>
      expect(submitAction).toHaveBeenCalledWith({
        teamId: 11,
        repoName: "proj-organic-s26-01",
      }),
    );
  });

  test("typing after a suggestion is clicked makes the typed text the name", async () => {
    axiosMock.onGet(checkUrl).reply(200, teamProjectsFixtures.checkOk);
    const submitAction = renderForm();
    fireEvent.change(teamSelect(), { target: { value: "12" } });

    fireEvent.change(repoInput(), { target: { value: "dining" } });
    await waitFor(() => expect(optionNames()).toEqual(["proj-dining-s26-02"]));
    fireEvent.click(suggestionOptions()[0]);
    expect(repoInput()).toHaveValue("proj-dining-s26-02");
    await screen.findByTestId(`${formId}-check-result`);

    fireEvent.change(repoInput(), {
      target: { value: "proj-dining-s26-02-old" },
    });
    expect(
      screen.queryByTestId(`${formId}-check-result`),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId(`${formId}-submit`));

    await waitFor(() =>
      expect(submitAction).toHaveBeenCalledWith({
        teamId: 12,
        repoName: "proj-dining-s26-02-old",
      }),
    );
  });

  test("a name the repo cache does not have can still be typed, checked and submitted", async () => {
    axiosMock.onGet(checkUrl).reply(200, teamProjectsFixtures.checkOk);
    const submitAction = renderForm();
    fireEvent.change(teamSelect(), { target: { value: "11" } });

    typeRepo("proj-brand-new");

    await waitFor(() =>
      expect(suggestionsStatus()).toHaveTextContent(
        "No repository in the repo cache matches.",
      ),
    );
    expect(checkRequests()[0].params.repoName).toBe("proj-brand-new");
    fireEvent.click(screen.getByTestId(`${formId}-submit`));
    await waitFor(() =>
      expect(submitAction).toHaveBeenCalledWith({
        teamId: 11,
        repoName: "proj-brand-new",
      }),
    );
  });

  test("a failed search is not retried, and shows no suggestions and no toast", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    axiosMock.onGet(searchUrl).reply(500);
    renderForm();

    fireEvent.change(repoInput(), { target: { value: "proj" } });

    await waitFor(() =>
      expect(optionNames()).toEqual([
        "No repository in the repo cache matches. You can still type its full name.",
      ]),
    );
    expect(consoleError).toHaveBeenCalled();
    expect(mockToast).not.toHaveBeenCalled();
    expect(searchRequests().length).toBe(1);
    consoleError.mockRestore();
  });
});

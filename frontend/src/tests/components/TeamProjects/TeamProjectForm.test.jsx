import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
    expect(repoInput()).toHaveAttribute(
      "aria-describedby",
      "teamProjectRepoNameHelp teamProjectRepoNameCheck",
    );
    expect(
      document.getElementById("teamProjectRepoNameHelp"),
    ).toHaveTextContent(
      "The name of a repository in the course's GitHub organization, without the organization. The team needs write permission or higher on it.",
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
    expect(axiosMock.history.get.length).toBe(0);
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
    expect(axiosMock.history.get.length).toBe(0);
    typeRepo(" proj-courses-s26-01 ");

    await waitFor(() => expect(axiosMock.history.get.length).toBe(1));
    expect(axiosMock.history.get[0].url).toBe(checkUrl);
    expect(axiosMock.history.get[0].method).toBe("get");
    expect(axiosMock.history.get[0].params).toEqual({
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
    expect(axiosMock.history.get.length).toBe(0);
    fireEvent.change(teamSelect(), { target: { value: "12" } });

    await screen.findByTestId(`${formId}-check-result`);
    expect(axiosMock.history.get[0].params.teamId).toBe(12);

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
    expect(axiosMock.history.get.length).toBe(0);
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
    expect(axiosMock.history.get.length).toBe(1);

    fireEvent.change(teamSelect(), { target: { value: "11" } });
    await screen.findByTestId(`${formId}-check-result`);
    expect(axiosMock.history.get.length).toBe(2);

    typeRepo("proj courses");
    expect(
      screen.queryByTestId(`${formId}-check-result`),
    ).not.toBeInTheDocument();
    fireEvent.blur(repoInput());
    expect(axiosMock.history.get.length).toBe(2);
  });
});

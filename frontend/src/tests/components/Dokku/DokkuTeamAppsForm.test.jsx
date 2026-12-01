import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import DokkuTeamAppsForm from "main/components/Dokku/DokkuTeamAppsForm";
import { dokkuTeamAppsFixtures } from "fixtures/dokkuTeamAppsFixtures";
import { dokkuTeamHostsFixtures } from "fixtures/dokkuTeamHostsFixtures";

const testId = "DokkuTeamAppsForm";
const teams = dokkuTeamHostsFixtures.threeTeams;
const patternMessage =
  "Use lowercase letters, digits, hyphens and periods, starting with a letter or digit.";

const optionsOf = (select) =>
  Array.from(select.options).map((option) => [option.value, option.text]);

describe("DokkuTeamAppsForm tests", () => {
  test("renders correctly with no initialContents", () => {
    render(<DokkuTeamAppsForm teams={teams} submitAction={vi.fn()} />);

    expect(screen.getByLabelText("Team")).toBe(
      screen.getByTestId(`${testId}-teamId`),
    );
    expect(screen.getByLabelText("Dokku App")).toBe(
      screen.getByTestId(`${testId}-appName`),
    );
    expect(screen.getByLabelText("ADMIN_EMAILS")).toBe(
      screen.getByTestId(`${testId}-adminEmails`),
    );

    expect(optionsOf(screen.getByTestId(`${testId}-teamId`))).toEqual([
      ["", "Select a team"],
      ["3", "s26-01"],
      ["4", "s26-02"],
      ["5", "s26-03"],
    ]);
    expect(optionsOf(screen.getByTestId(`${testId}-adminEmails`))).toEqual([
      ["NONE", "None"],
      ["STAFF", "Staff"],
      ["TEAM_AND_STAFF", "Team+Staff"],
      ["ALL", "All"],
    ]);

    expect(screen.getByTestId(`${testId}-teamId`)).toHaveValue("");
    expect(screen.getByTestId(`${testId}-appName`)).toHaveValue("");
    expect(screen.getByTestId(`${testId}-adminEmails`)).toHaveValue("NONE");
    expect(screen.getByTestId(`${testId}-submit`)).toHaveTextContent("Create");
  });

  test("renders correctly with initialContents and a custom button label", () => {
    render(
      <DokkuTeamAppsForm
        teams={teams}
        submitAction={vi.fn()}
        initialContents={dokkuTeamAppsFixtures.threeTeamApps[1]}
        buttonLabel="Update"
      />,
    );

    expect(screen.getByTestId(`${testId}-teamId`)).toHaveValue("3");
    expect(screen.getByTestId(`${testId}-appName`)).toHaveValue(
      "proj-courses-qa",
    );
    expect(screen.getByTestId(`${testId}-adminEmails`)).toHaveValue("ALL");
    expect(screen.getByTestId(`${testId}-submit`)).toHaveTextContent("Update");
  });

  test("shows validation errors and does not submit when fields are empty", async () => {
    const submitAction = vi.fn();
    render(<DokkuTeamAppsForm teams={teams} submitAction={submitAction} />);

    expect(screen.getByTestId(`${testId}-teamId`)).not.toHaveClass(
      "is-invalid",
    );
    expect(screen.getByTestId(`${testId}-appName`)).not.toHaveClass(
      "is-invalid",
    );

    fireEvent.click(screen.getByTestId(`${testId}-submit`));

    await screen.findByText("Team is required.");
    expect(screen.getByText("Dokku App is required.")).toBeInTheDocument();
    expect(screen.getByTestId(`${testId}-teamId`)).toHaveClass("is-invalid");
    expect(screen.getByTestId(`${testId}-appName`)).toHaveClass("is-invalid");
    expect(submitAction).not.toHaveBeenCalled();
  });

  test("rejects an app name that dokku would not accept", async () => {
    const submitAction = vi.fn();
    render(<DokkuTeamAppsForm teams={teams} submitAction={submitAction} />);

    fireEvent.change(screen.getByTestId(`${testId}-teamId`), {
      target: { value: "4" },
    });
    fireEvent.change(screen.getByTestId(`${testId}-appName`), {
      target: { value: "Proj_Courses" },
    });
    fireEvent.click(screen.getByTestId(`${testId}-submit`));

    await screen.findByText(patternMessage);
    expect(screen.getByTestId(`${testId}-appName`)).toHaveClass("is-invalid");
    expect(screen.getByTestId(`${testId}-teamId`)).not.toHaveClass(
      "is-invalid",
    );
    expect(screen.queryByText("Team is required.")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Dokku App is required."),
    ).not.toBeInTheDocument();
    expect(submitAction).not.toHaveBeenCalled();
  });

  test("calls submitAction with the entered values, the team id as a number", async () => {
    const submitAction = vi.fn();
    render(<DokkuTeamAppsForm teams={teams} submitAction={submitAction} />);

    fireEvent.change(screen.getByTestId(`${testId}-teamId`), {
      target: { value: "4" },
    });
    fireEvent.change(screen.getByTestId(`${testId}-appName`), {
      target: { value: "proj-dining" },
    });
    fireEvent.change(screen.getByTestId(`${testId}-adminEmails`), {
      target: { value: "ALL" },
    });
    fireEvent.click(screen.getByTestId(`${testId}-submit`));

    await waitFor(() => expect(submitAction).toHaveBeenCalledTimes(1));
    expect(submitAction.mock.calls[0][0]).toStrictEqual({
      teamId: 4,
      appName: "proj-dining",
      adminEmails: "ALL",
    });
    expect(screen.queryByText("Team is required.")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Dokku App is required."),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(patternMessage)).not.toBeInTheDocument();
  });

  test("ADMIN_EMAILS is None unless another value is chosen", async () => {
    const submitAction = vi.fn();
    render(<DokkuTeamAppsForm teams={teams} submitAction={submitAction} />);

    fireEvent.change(screen.getByTestId(`${testId}-teamId`), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByTestId(`${testId}-appName`), {
      target: { value: "proj-courses" },
    });
    fireEvent.click(screen.getByTestId(`${testId}-submit`));

    await waitFor(() => expect(submitAction).toHaveBeenCalledTimes(1));
    expect(submitAction.mock.calls[0][0]).toStrictEqual({
      teamId: 5,
      appName: "proj-courses",
      adminEmails: "NONE",
    });
  });

  test("when editing, submits the id of the app along with the new values", async () => {
    const submitAction = vi.fn();
    render(
      <DokkuTeamAppsForm
        teams={teams}
        submitAction={submitAction}
        initialContents={dokkuTeamAppsFixtures.threeTeamApps[0]}
        buttonLabel="Update"
      />,
    );

    fireEvent.change(screen.getByTestId(`${testId}-appName`), {
      target: { value: "proj-courses-dev" },
    });
    fireEvent.click(screen.getByTestId(`${testId}-submit`));

    await waitFor(() => expect(submitAction).toHaveBeenCalledTimes(1));
    expect(submitAction.mock.calls[0][0]).toStrictEqual({
      id: 1,
      teamId: 3,
      teamName: "s26-01",
      appName: "proj-courses-dev",
      adminEmails: "TEAM_AND_STAFF",
    });
  });

  test("when editing, the team can be changed", async () => {
    const submitAction = vi.fn();
    render(
      <DokkuTeamAppsForm
        teams={teams}
        submitAction={submitAction}
        initialContents={dokkuTeamAppsFixtures.threeTeamApps[0]}
        buttonLabel="Update"
      />,
    );

    fireEvent.change(screen.getByTestId(`${testId}-teamId`), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByTestId(`${testId}-adminEmails`), {
      target: { value: "NONE" },
    });
    fireEvent.click(screen.getByTestId(`${testId}-submit`));

    await waitFor(() => expect(submitAction).toHaveBeenCalledTimes(1));
    expect(submitAction.mock.calls[0][0]).toMatchObject({
      id: 1,
      teamId: 5,
      appName: "proj-courses",
      adminEmails: "NONE",
    });
  });
});

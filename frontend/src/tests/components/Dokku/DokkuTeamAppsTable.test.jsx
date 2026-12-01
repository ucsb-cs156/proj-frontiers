import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { toast } from "react-toastify";

import DokkuTeamAppsTable from "main/components/Dokku/DokkuTeamAppsTable";
import { dokkuTeamAppsFixtures } from "fixtures/dokkuTeamAppsFixtures";
import { dokkuTeamHostsFixtures } from "fixtures/dokkuTeamHostsFixtures";

vi.mock("react-toastify", async (importOriginal) => {
  const mockToast = vi.fn();
  return {
    ...(await importOriginal()),
    toast: mockToast,
  };
});

const axiosMock = new AxiosMockAdapter(axios);
const queryClient = new QueryClient();
const testId = "DokkuTeamAppsTable";
const formId = "DokkuTeamAppsForm";
const url = "/api/dokku/teamapps";
const duplicateMessage = "That team already has a dokku app with that name.";

const adminEmailsSelect = (row, prefix = testId) =>
  screen.getByTestId(`${prefix}-cell-row-${row}-col-adminEmails-select`);

// The list of dokku team apps is refetched after every change to it
const expectTeamAppsInvalidated = (invalidateQueries) =>
  expect(invalidateQueries).toHaveBeenCalledWith({
    queryKey: ["/api/dokku/teamapps?courseId=1"],
  });

const renderTable = (props = {}) =>
  render(
    <QueryClientProvider client={queryClient}>
      <DokkuTeamAppsTable
        teamApps={dokkuTeamAppsFixtures.threeTeamApps}
        teams={dokkuTeamHostsFixtures.threeTeams}
        courseId={1}
        {...props}
      />
    </QueryClientProvider>,
  );

describe("DokkuTeamAppsTable tests", () => {
  let invalidateQueries;

  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    vi.restoreAllMocks();
    vi.resetAllMocks();
    invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  });

  test("renders headers, rows, dropdowns and buttons with default testIdPrefix", () => {
    renderTable();

    expect(screen.getByTestId(testId)).toBeInTheDocument();
    expect(screen.getByTestId(`${testId}-header-teamName`)).toHaveTextContent(
      "Team",
    );
    expect(screen.getByTestId(`${testId}-header-appName`)).toHaveTextContent(
      "Dokku App",
    );
    expect(
      screen.getByTestId(`${testId}-header-adminEmails`),
    ).toHaveTextContent("ADMIN_EMAILS");
    expect(screen.getByTestId(`${testId}-header-Edit`)).toHaveTextContent(
      "Edit",
    );
    expect(screen.getByTestId(`${testId}-header-Delete`)).toHaveTextContent(
      "Delete",
    );

    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-teamName`),
    ).toHaveTextContent("s26-01");
    expect(
      screen.getByTestId(`${testId}-cell-row-0-col-appName`),
    ).toHaveTextContent("proj-courses");
    expect(adminEmailsSelect(0)).toHaveValue("TEAM_AND_STAFF");
    expect(
      screen.getByTestId(`${testId}-cell-row-1-col-appName`),
    ).toHaveTextContent("proj-courses-qa");
    expect(adminEmailsSelect(1)).toHaveValue("ALL");
    expect(
      screen.getByTestId(`${testId}-cell-row-2-col-teamName`),
    ).toHaveTextContent("s26-02");
    expect(
      screen.getByTestId(`${testId}-cell-row-2-col-appName`),
    ).toHaveTextContent("proj-dining");
    expect(adminEmailsSelect(2)).toHaveValue("NONE");
    expect(screen.getByTestId(`${testId}-row-2`)).toBeInTheDocument();
    expect(screen.queryByTestId(`${testId}-row-3`)).not.toBeInTheDocument();

    expect(
      Array.from(adminEmailsSelect(0).options).map((option) => [
        option.value,
        option.text,
      ]),
    ).toEqual([
      ["NONE", "None"],
      ["STAFF", "Staff"],
      ["TEAM_AND_STAFF", "Team+Staff"],
      ["ALL", "All"],
    ]);
    expect(
      screen.getByLabelText("ADMIN_EMAILS for proj-courses-qa (s26-01)"),
    ).toBe(adminEmailsSelect(1));

    const editButton = screen.getByTestId(
      `${testId}-cell-row-0-col-Edit-button`,
    );
    expect(editButton).toHaveTextContent("Edit");
    expect(editButton).toHaveClass("btn-primary");
    const deleteButton = screen.getByTestId(
      `${testId}-cell-row-0-col-Delete-button`,
    );
    expect(deleteButton).toHaveTextContent("Delete");
    expect(deleteButton).toHaveClass("btn-danger");

    expect(
      screen.queryByTestId(`${testId}-edit-modal-body`),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("ConfirmationModal-base"),
    ).not.toBeInTheDocument();
    expect(axiosMock.history.put.length).toBe(0);
  });

  test("renders an empty table", () => {
    renderTable({ teamApps: [] });
    expect(screen.getByTestId(`${testId}-header-teamName`)).toBeInTheDocument();
    expect(screen.queryByTestId(`${testId}-row-0`)).not.toBeInTheDocument();
  });

  test("uses custom testIdPrefix", () => {
    renderTable({ testIdPrefix: "Custom" });
    expect(screen.getByTestId("Custom")).toBeInTheDocument();
    expect(screen.getByTestId("Custom-row-0")).toBeInTheDocument();
    expect(adminEmailsSelect(0, "Custom")).toBeInTheDocument();
    expect(
      screen.getByTestId("Custom-cell-row-0-col-Edit-button"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("Custom-cell-row-0-col-Delete-button"),
    ).toBeInTheDocument();
  });

  test("choosing a value in a row's ADMIN_EMAILS dropdown saves it at once", async () => {
    axiosMock.onPut(url).reply(200, {
      ...dokkuTeamAppsFixtures.threeTeamApps[2],
      adminEmails: "ALL",
    });

    renderTable();

    fireEvent.change(adminEmailsSelect(2), { target: { value: "ALL" } });

    await waitFor(() => expect(axiosMock.history.put.length).toBe(1));
    expect(axiosMock.history.put[0].url).toBe(url);
    expect(axiosMock.history.put[0].params).toEqual({
      courseId: 1,
      id: 3,
      teamId: 4,
      appName: "proj-dining",
      adminEmails: "ALL",
    });

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "ADMIN_EMAILS for proj-dining (s26-02) updated.",
      ),
    );
    expect(toast).toHaveBeenCalledTimes(1);
    await waitFor(() => expectTeamAppsInvalidated(invalidateQueries));
    // no modal is involved
    expect(
      screen.queryByTestId(`${testId}-edit-modal-body`),
    ).not.toBeInTheDocument();
  });

  test("a failed ADMIN_EMAILS change shows the backend's message", async () => {
    axiosMock.onPut(url).reply(404, {
      type: "EntityNotFoundException",
      message: "DokkuTeamApp with id 1 not found",
    });

    renderTable();

    fireEvent.change(adminEmailsSelect(0), { target: { value: "NONE" } });

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith("DokkuTeamApp with id 1 not found"),
    );
    expect(toast).toHaveBeenCalledTimes(1);
    expect(axiosMock.history.put[0].params).toEqual({
      courseId: 1,
      id: 1,
      teamId: 3,
      appName: "proj-courses",
      adminEmails: "NONE",
    });
  });

  test("edit button opens modal prefilled, submitting sends PUT and closes modal", async () => {
    axiosMock.onPut(url).reply(200, {
      ...dokkuTeamAppsFixtures.threeTeamApps[1],
      teamId: 5,
      teamName: "s26-03",
      appName: "proj-courses-prod",
    });

    renderTable();

    fireEvent.click(screen.getByTestId(`${testId}-cell-row-1-col-Edit-button`));

    expect(
      await screen.findByTestId(`${testId}-edit-modal-body`),
    ).toBeInTheDocument();
    expect(screen.getByTestId(`${testId}-edit-modal`)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );
    expect(screen.getByText("Edit Dokku Team App")).toBeInTheDocument();
    expect(screen.getByTestId(`${formId}-teamId`)).toHaveValue("3");
    expect(
      Array.from(screen.getByTestId(`${formId}-teamId`).options).map(
        (option) => option.text,
      ),
    ).toEqual(["Select a team", "s26-01", "s26-02", "s26-03"]);
    expect(screen.getByTestId(`${formId}-appName`)).toHaveValue(
      "proj-courses-qa",
    );
    expect(screen.getByTestId(`${formId}-adminEmails`)).toHaveValue("ALL");
    expect(screen.getByTestId(`${formId}-submit`)).toHaveTextContent("Update");

    fireEvent.change(screen.getByTestId(`${formId}-teamId`), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByTestId(`${formId}-appName`), {
      target: { value: "proj-courses-prod" },
    });
    fireEvent.click(screen.getByTestId(`${formId}-submit`));

    await waitFor(() => expect(axiosMock.history.put.length).toBe(1));
    expect(axiosMock.history.put[0].url).toBe(url);
    expect(axiosMock.history.put[0].params).toEqual({
      courseId: 1,
      id: 2,
      teamId: 5,
      appName: "proj-courses-prod",
      adminEmails: "ALL",
    });

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "Dokku team app updated successfully.",
      ),
    );
    expect(toast).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-edit-modal-body`),
      ).not.toBeInTheDocument(),
    );
    await waitFor(() => expectTeamAppsInvalidated(invalidateQueries));
  });

  test("edit modal can be closed without submitting", async () => {
    renderTable();

    fireEvent.click(screen.getByTestId(`${testId}-cell-row-0-col-Edit-button`));
    expect(
      await screen.findByTestId(`${testId}-edit-modal-body`),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Close"));

    await waitFor(() =>
      expect(
        screen.queryByTestId(`${testId}-edit-modal-body`),
      ).not.toBeInTheDocument(),
    );
    expect(axiosMock.history.put.length).toBe(0);
    expect(toast).not.toHaveBeenCalled();
  });

  test("edit shows duplicate message on 409 and keeps modal open", async () => {
    axiosMock.onPut(url).reply(409);

    renderTable();

    fireEvent.click(screen.getByTestId(`${testId}-cell-row-0-col-Edit-button`));
    expect(
      await screen.findByTestId(`${testId}-edit-modal-body`),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByTestId(`${formId}-appName`), {
      target: { value: "proj-courses-qa" },
    });
    fireEvent.click(screen.getByTestId(`${formId}-submit`));

    await waitFor(() => expect(axiosMock.history.put.length).toBe(1));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(duplicateMessage));
    expect(toast).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId(`${testId}-edit-modal-body`)).toBeInTheDocument();
  });

  test("delete button opens confirmation, confirming sends DELETE", async () => {
    axiosMock.onDelete(url).reply(200, {
      message: "Dokku team app with id 3 deleted",
    });

    renderTable();

    fireEvent.click(
      screen.getByTestId(`${testId}-cell-row-2-col-Delete-button`),
    );

    expect(
      await screen.findByTestId("ConfirmationModal-base"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId(`${testId}-delete-confirmation-message`),
    ).toHaveTextContent(
      "Are you sure you want to delete the dokku app proj-dining of team s26-02?",
    );

    fireEvent.click(screen.getByText("Yes, I'd like to do this"));

    await waitFor(() => expect(axiosMock.history.delete.length).toBe(1));
    expect(axiosMock.history.delete[0].url).toBe(url);
    expect(axiosMock.history.delete[0].params).toEqual({
      courseId: 1,
      id: 3,
    });
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "Dokku team app deleted successfully.",
      ),
    );
    expect(toast).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(
        screen.queryByTestId("ConfirmationModal-base"),
      ).not.toBeInTheDocument(),
    );
    await waitFor(() => expectTeamAppsInvalidated(invalidateQueries));
  });

  test("delete confirmation can be declined", async () => {
    renderTable();

    fireEvent.click(
      screen.getByTestId(`${testId}-cell-row-0-col-Delete-button`),
    );
    expect(
      await screen.findByTestId("ConfirmationModal-base"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("No, take me back"));

    await waitFor(() =>
      expect(
        screen.queryByTestId("ConfirmationModal-base"),
      ).not.toBeInTheDocument(),
    );
    expect(axiosMock.history.delete.length).toBe(0);
    expect(toast).not.toHaveBeenCalled();
  });

  test("a failed delete shows the error", async () => {
    axiosMock.onDelete(url).reply(500);

    renderTable();

    fireEvent.click(
      screen.getByTestId(`${testId}-cell-row-0-col-Delete-button`),
    );
    expect(
      await screen.findByTestId("ConfirmationModal-base"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByText("Yes, I'd like to do this"));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "Error: Request failed with status code 500",
      ),
    );
    expect(toast).toHaveBeenCalledTimes(1);
  });
});

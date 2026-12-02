import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { toast } from "react-toastify";

import DokkuTeamAppsCard from "main/components/Dokku/DokkuTeamAppsCard";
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
const testId = "InstructorCourseShowPage";
const tableId = `${testId}-dokku-team-apps-table`;
const formId = "DokkuTeamAppsForm";
const csvFormId = "DokkuTeamAppsCSVUploadForm";

const teamAppsUrl = "/api/dokku/teamapps";
const hostsUrl = "/api/dokku/hosts";
const csvUploadUrl = "/api/dokku/teamapps/upload/csv";
const getHistory = (url) =>
  axiosMock.history.get.filter((request) => request.url === url);

const createButtonId = `${testId}-create-dokku-team-app-button`;
const createModalId = `${testId}-create-dokku-team-app-modal`;
const csvUploadButtonId = `${testId}-dokku-team-apps-csv-upload-button`;
const csvDownloadButtonId = `${testId}-dokku-team-apps-csv-download-button`;
const csvModalId = `${testId}-dokku-team-apps-csv-modal`;
const csvResultModalId = `${testId}-dokku-team-apps-csv-result-modal`;
const csvResultCountsId = `${testId}-dokku-team-apps-csv-result-counts`;
const csvResultRejectedId = `${testId}-dokku-team-apps-csv-result-rejected`;

const csvFile = new File(
  ["team,app,admin_emails\ns26-01,proj-courses,All\n"],
  "dokku_team_apps.csv",
  { type: "text/csv" },
);

const renderCard = (props = {}) =>
  render(
    <QueryClientProvider client={queryClient}>
      <DokkuTeamAppsCard courseId={7} testIdPrefix={testId} {...props} />
    </QueryClientProvider>,
  );

// Opens the upload modal, chooses the CSV file and submits it
const uploadCsv = async () => {
  const user = userEvent.setup();
  fireEvent.click(screen.getByTestId(csvUploadButtonId));
  await user.upload(await screen.findByTestId(`${csvFormId}-upload`), csvFile);
  fireEvent.click(screen.getByTestId(`${csvFormId}-submit`));
};

describe("DokkuTeamAppsCard tests", () => {
  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    vi.resetAllMocks();
    axiosMock.onGet(hostsUrl).reply(200, dokkuTeamHostsFixtures.threeTeams);
    axiosMock
      .onGet(teamAppsUrl)
      .reply(200, dokkuTeamAppsFixtures.threeTeamApps);
  });

  test("renders the card, its buttons and the table from the backend", async () => {
    renderCard();

    expect(
      screen.getByTestId(`${testId}-dokku-team-apps-card`),
    ).toHaveTextContent("Set Dokku Team Apps");
    expect(
      screen.getByTestId(`${testId}-dokku-team-apps-card`),
    ).toHaveAttribute("class", "mt-3 card");
    expect(
      screen.getByRole("heading", { level: 5, name: "Set Dokku Team Apps" }),
    ).toHaveClass("card-header");
    // the card can be closed by clicking its header, and opened again
    const toggle = screen.getByRole("button", { name: "Set Dokku Team Apps" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByTestId(`${testId}-dokku-team-apps-text`),
    ).not.toBeVisible();
    fireEvent.click(toggle);
    expect(screen.getByTestId(`${testId}-dokku-team-apps-text`)).toBeVisible();
    expect(
      screen.getByTestId(`${testId}-dokku-team-apps-text`),
    ).toHaveTextContent(
      "Each row is a dokku app that belongs to a team; a team can have any number of " +
        "apps. ADMIN_EMAILS records whose emails belong in the app's ADMIN_EMAILS config " +
        "variable: None, Staff, Team+Staff, or All. Choosing a value in the table saves it at once.",
    );
    expect(
      screen.getByTestId(`${testId}-dokku-team-apps-csv-text`),
    ).toHaveTextContent(
      "Upload CSV adds or updates apps from a CSV file whose first line is " +
        "team,app,admin_emails, where admin_emails is None, Staff, Team+Staff or All. Apps " +
        "that are not in the file are left as they are. Download CSV gives this table " +
        "in the same format.",
    );
    expect(screen.getByTestId(createButtonId)).toHaveTextContent(
      "Create Team App",
    );
    expect(screen.getByTestId(csvUploadButtonId)).toHaveTextContent(
      "Upload CSV",
    );
    expect(screen.getByTestId(csvDownloadButtonId)).toHaveTextContent(
      "Download CSV",
    );

    // nothing is shown until the apps have been loaded
    expect(screen.getByTestId(tableId)).toBeInTheDocument();
    expect(screen.queryByTestId(`${tableId}-row-0`)).not.toBeInTheDocument();

    expect(
      await screen.findByTestId(`${tableId}-cell-row-0-col-appName`),
    ).toHaveTextContent("proj-courses");
    expect(
      screen.getByTestId(`${tableId}-cell-row-2-col-teamName`),
    ).toHaveTextContent("s26-02");
    expect(
      screen.getByTestId(`${tableId}-cell-row-2-col-adminEmails-select`),
    ).toHaveValue("NONE");

    expect(getHistory(teamAppsUrl).length).toBe(1);
    expect(getHistory(teamAppsUrl)[0].params).toEqual({ courseId: 7 });
    await waitFor(() => expect(getHistory(hostsUrl).length).toBe(1));
    expect(getHistory(hostsUrl)[0].params).toEqual({ courseId: 7 });

    // no modal is open
    expect(screen.queryByText("Create Dokku Team App")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Upload Dokku Team Apps CSV"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Dokku Team Apps CSV Uploaded"),
    ).not.toBeInTheDocument();
    expect(toast).not.toHaveBeenCalled();
  });

  test("uses a default testIdPrefix", async () => {
    renderCard({ testIdPrefix: undefined });

    expect(
      screen.getByTestId("DokkuTeamAppsCard-dokku-team-apps-card"),
    ).toBeInTheDocument();
    expect(
      await screen.findByTestId(
        "DokkuTeamAppsCard-dokku-team-apps-table-cell-row-0-col-appName",
      ),
    ).toBeInTheDocument();
  });

  test("does not toast when the team apps request fails", async () => {
    axiosMock.onGet(teamAppsUrl).reply(500);

    renderCard();

    await waitFor(() => expect(getHistory(teamAppsUrl).length).toBe(1));
    await waitFor(() => expect(getHistory(hostsUrl).length).toBe(1));
    expect(toast).not.toHaveBeenCalled();
    expect(screen.queryByTestId(`${tableId}-row-0`)).not.toBeInTheDocument();
  });

  test("does not toast when the teams request fails, and then offers no teams", async () => {
    axiosMock.onGet(hostsUrl).reply(500);

    renderCard();

    await waitFor(() => expect(getHistory(hostsUrl).length).toBe(1));
    await screen.findByTestId(`${tableId}-cell-row-0-col-appName`);
    expect(toast).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId(createButtonId));
    const teamSelect = await screen.findByTestId(`${formId}-teamId`);
    expect(Array.from(teamSelect.options).map((option) => option.text)).toEqual(
      ["Select a team"],
    );
  });

  test("download button opens the CSV URL in a new tab", async () => {
    const download = vi.fn();
    window.open = (a, b) => download(a, b);

    renderCard();

    fireEvent.click(screen.getByTestId(csvDownloadButtonId));

    await waitFor(() => expect(download).toBeCalled());
    expect(download).toBeCalledWith(
      "/api/dokku/teamapps/csv?courseId=7",
      "_blank",
    );
    expect(download).toHaveBeenCalledTimes(1);
  });

  test("create button opens modal, submitting sends POST, closes modal and refetches", async () => {
    axiosMock.onPost(teamAppsUrl).reply(200, {
      id: 9,
      teamId: 5,
      teamName: "s26-03",
      appName: "proj-happycows",
      adminEmails: "TEAM_AND_STAFF",
    });

    renderCard();
    await screen.findByTestId(`${tableId}-cell-row-0-col-appName`);

    fireEvent.click(screen.getByTestId(createButtonId));

    expect(
      await screen.findByText("Create Dokku Team App", {
        selector: ".modal-title",
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId(createModalId)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );
    // the teams of the course are offered
    const teamSelect = screen.getByTestId(`${formId}-teamId`);
    expect(Array.from(teamSelect.options).map((option) => option.text)).toEqual(
      ["Select a team", "s26-01", "s26-02", "s26-03"],
    );
    expect(teamSelect).toHaveValue("");
    expect(screen.getByTestId(`${formId}-appName`)).toHaveValue("");
    expect(screen.getByTestId(`${formId}-submit`)).toHaveTextContent("Create");

    fireEvent.change(teamSelect, { target: { value: "5" } });
    fireEvent.change(screen.getByTestId(`${formId}-appName`), {
      target: { value: "proj-happycows" },
    });
    fireEvent.change(screen.getByTestId(`${formId}-adminEmails`), {
      target: { value: "TEAM_AND_STAFF" },
    });
    fireEvent.click(screen.getByTestId(`${formId}-submit`));

    await waitFor(() => expect(axiosMock.history.post.length).toBe(1));
    expect(axiosMock.history.post[0].url).toBe(teamAppsUrl);
    expect(axiosMock.history.post[0].params).toEqual({
      courseId: 7,
      teamId: 5,
      appName: "proj-happycows",
      adminEmails: "TEAM_AND_STAFF",
    });

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "Dokku team app successfully created.",
      ),
    );
    expect(toast).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(
        screen.queryByText("Create Dokku Team App"),
      ).not.toBeInTheDocument(),
    );
    // the list of team apps is refetched after a successful create
    await waitFor(() => expect(getHistory(teamAppsUrl).length).toBe(2));
    expect(getHistory(teamAppsUrl)[1].params).toEqual({ courseId: 7 });
  });

  test("create modal can be closed without submitting", async () => {
    renderCard();

    fireEvent.click(screen.getByTestId(createButtonId));
    expect(
      await screen.findByText("Create Dokku Team App"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Close"));

    await waitFor(() =>
      expect(
        screen.queryByText("Create Dokku Team App"),
      ).not.toBeInTheDocument(),
    );
    expect(axiosMock.history.post.length).toBe(0);
    expect(toast).not.toHaveBeenCalled();
  });

  test("create shows duplicate message on 409 and keeps modal open", async () => {
    axiosMock.onPost(teamAppsUrl).reply(409);

    renderCard();
    await screen.findByTestId(`${tableId}-cell-row-0-col-appName`);

    fireEvent.click(screen.getByTestId(createButtonId));
    fireEvent.change(await screen.findByTestId(`${formId}-teamId`), {
      target: { value: "3" },
    });
    fireEvent.change(screen.getByTestId(`${formId}-appName`), {
      target: { value: "proj-courses" },
    });
    fireEvent.click(screen.getByTestId(`${formId}-submit`));

    await waitFor(() => expect(axiosMock.history.post.length).toBe(1));
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "That team already has a dokku app with that name.",
      ),
    );
    expect(toast).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Create Dokku Team App")).toBeInTheDocument();
  });

  test("the table's own changes are sent for this course", async () => {
    axiosMock.onDelete(teamAppsUrl).reply(200, {
      message: "Dokku team app with id 2 deleted",
    });

    renderCard();

    fireEvent.click(
      await screen.findByTestId(`${tableId}-cell-row-1-col-Delete-button`),
    );
    expect(
      await screen.findByTestId("ConfirmationModal-base"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByText("Yes, I'd like to do this"));

    await waitFor(() => expect(axiosMock.history.delete.length).toBe(1));
    expect(axiosMock.history.delete[0].params).toEqual({ courseId: 7, id: 2 });
    await waitFor(() => expect(getHistory(teamAppsUrl).length).toBe(2));
  });

  test("the table's edit form offers the teams of the course", async () => {
    renderCard();

    fireEvent.click(
      await screen.findByTestId(`${tableId}-cell-row-2-col-Edit-button`),
    );
    const teamSelect = await screen.findByTestId(`${formId}-teamId`);
    expect(Array.from(teamSelect.options).map((option) => option.text)).toEqual(
      ["Select a team", "s26-01", "s26-02", "s26-03"],
    );
    expect(teamSelect).toHaveValue("4");
  });

  test("uploading a CSV sends the file, shows the counts and refetches", async () => {
    axiosMock
      .onPost(csvUploadUrl)
      .reply(200, dokkuTeamAppsFixtures.uploadAllAccepted);

    renderCard();
    await screen.findByTestId(`${tableId}-cell-row-0-col-appName`);

    fireEvent.click(screen.getByTestId(csvUploadButtonId));
    expect(
      await screen.findByText("Upload Dokku Team Apps CSV", {
        selector: ".modal-title",
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId(csvModalId)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );
    const user = userEvent.setup();
    await user.upload(screen.getByTestId(`${csvFormId}-upload`), csvFile);
    fireEvent.click(screen.getByTestId(`${csvFormId}-submit`));

    await waitFor(() => expect(axiosMock.history.post.length).toBe(1));
    expect(axiosMock.history.post[0].url).toBe(csvUploadUrl);
    expect(axiosMock.history.post[0].params).toEqual({ courseId: 7 });
    expect(axiosMock.history.post[0].data.get("file")).toStrictEqual(csvFile);

    // the upload modal closes and the result is shown
    expect(
      await screen.findByText("Dokku Team Apps CSV Uploaded", {
        selector: ".modal-title",
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId(csvResultModalId)).toHaveClass(
      "modal-dialog modal-dialog-centered",
    );
    expect(screen.getByTestId(csvResultCountsId)).toHaveTextContent(
      "Created: 2, updated: 1, unchanged: 3.",
    );
    expect(screen.queryByTestId(csvResultRejectedId)).not.toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.queryByText("Upload Dokku Team Apps CSV"),
      ).not.toBeInTheDocument(),
    );
    expect(toast).not.toHaveBeenCalled();
    await waitFor(() => expect(getHistory(teamAppsUrl).length).toBe(2));

    // the result can be dismissed
    fireEvent.click(screen.getByLabelText("Close"));
    await waitFor(() =>
      expect(
        screen.queryByText("Dokku Team Apps CSV Uploaded"),
      ).not.toBeInTheDocument(),
    );
  });

  test("an upload with rows that could not be used lists them", async () => {
    axiosMock
      .onPost(csvUploadUrl)
      .reply(200, dokkuTeamAppsFixtures.uploadSomeRejected);

    renderCard();
    await screen.findByTestId(`${tableId}-cell-row-0-col-appName`);
    await uploadCsv();

    expect(await screen.findByTestId(csvResultCountsId)).toHaveTextContent(
      "Created: 1, updated: 0, unchanged: 0.",
    );
    const rejected = screen.getByTestId(csvResultRejectedId);
    expect(rejected).toHaveTextContent("These rows were not uploaded:");
    expect(
      Array.from(rejected.querySelectorAll("li")).map(
        (item) => item.textContent,
      ),
    ).toEqual([
      "Row 3: team s26-99 not found",
      'Row 4: admin_emails "Everyone" is not one of None, Staff, Team+Staff, All',
    ]);
  });

  test("the upload modal can be closed without uploading", async () => {
    renderCard();

    fireEvent.click(screen.getByTestId(csvUploadButtonId));
    expect(
      await screen.findByText("Upload Dokku Team Apps CSV"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Close"));

    await waitFor(() =>
      expect(
        screen.queryByText("Upload Dokku Team Apps CSV"),
      ).not.toBeInTheDocument(),
    );
    expect(axiosMock.history.post.length).toBe(0);
    expect(
      screen.queryByText("Dokku Team Apps CSV Uploaded"),
    ).not.toBeInTheDocument();
  });

  test("a file that is not a team apps CSV is explained, and the modal stays open", async () => {
    axiosMock.onPost(csvUploadUrl).reply(400, {});

    renderCard();
    await screen.findByTestId(`${tableId}-cell-row-0-col-appName`);
    await uploadCsv();

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "The file was not uploaded. It must be a CSV file whose first line is team,app,admin_emails",
      ),
    );
    expect(toast).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Upload Dokku Team Apps CSV")).toBeInTheDocument();
    expect(
      screen.queryByText("Dokku Team Apps CSV Uploaded"),
    ).not.toBeInTheDocument();
  });

  test("any other upload failure shows the error", async () => {
    axiosMock.onPost(csvUploadUrl).reply(500);

    renderCard();
    await screen.findByTestId(`${tableId}-cell-row-0-col-appName`);
    await uploadCsv();

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "Error: Request failed with status code 500",
      ),
    );
    expect(toast).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Upload Dokku Team Apps CSV")).toBeInTheDocument();
  });

  test("an upload that gets no response shows the error", async () => {
    axiosMock.onPost(csvUploadUrl).networkError();

    renderCard();
    await screen.findByTestId(`${tableId}-cell-row-0-col-appName`);
    await uploadCsv();

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith("Error: Network Error"),
    );
    expect(toast).toHaveBeenCalledTimes(1);
  });
});

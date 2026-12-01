import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { toast } from "react-toastify";

import DokkuTeamHostsCard from "main/components/Dokku/DokkuTeamHostsCard";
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
const tableId = `${testId}-dokku-hosts-table`;
const submitId = `${testId}-dokku-hosts-submit`;

const hostsUrl = "/api/dokku/hosts";
const hostsGetHistory = () =>
  axiosMock.history.get.filter((request) => request.url === hostsUrl);
const hostInput = (row) =>
  screen.getByTestId(`${tableId}-cell-row-${row}-col-host-input`);
const never = () => new Promise(() => {});

const renderCard = (props = {}) =>
  render(
    <QueryClientProvider client={queryClient}>
      <DokkuTeamHostsCard courseId={7} testIdPrefix={testId} {...props} />
    </QueryClientProvider>,
  );

describe("DokkuTeamHostsCard tests", () => {
  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    vi.resetAllMocks();
  });

  test("renders the card with one row per team and its saved host", async () => {
    axiosMock.onGet(hostsUrl).reply(200, dokkuTeamHostsFixtures.threeTeams);

    renderCard();

    expect(screen.getByTestId(`${testId}-dokku-hosts-card`)).toHaveTextContent(
      "Set Dokku Hosts",
    );
    expect(screen.getByTestId(`${testId}-dokku-hosts-card`)).toHaveAttribute(
      "class",
      "mt-3 card",
    );
    expect(
      screen.getByRole("heading", { level: 5, name: "Set Dokku Hosts" }),
    ).toHaveClass("card-header");
    // the card can be closed by clicking its header, and opened again
    const toggle = screen.getByRole("button", { name: "Set Dokku Hosts" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByTestId(`${testId}-dokku-hosts-text`)).not.toBeVisible();
    fireEvent.click(toggle);
    expect(screen.getByTestId(`${testId}-dokku-hosts-text`)).toBeVisible();
    expect(screen.getByTestId(`${testId}-dokku-hosts-text`)).toHaveTextContent(
      "Enter the dokku host of each team of this course, for example " +
        "dokku-07.cs.ucsb.edu, then save. Leave the field blank for a team that " +
        "has no dokku host. Teams are added on the Teams tab.",
    );
    expect(screen.getByTestId(`${tableId}-header-teamName`)).toHaveTextContent(
      "Team",
    );
    expect(screen.getByTestId(`${tableId}-header-host`)).toHaveTextContent(
      "Dokku Host",
    );
    // nothing is shown until the teams have been loaded
    expect(screen.queryByTestId(`${tableId}-row-0`)).not.toBeInTheDocument();
    expect(screen.getByTestId(submitId)).toHaveTextContent("Save Dokku Hosts");
    expect(screen.getByTestId(submitId)).toBeDisabled();

    expect(
      await screen.findByTestId(`${tableId}-cell-row-0-col-teamName`),
    ).toHaveTextContent("s26-01");
    expect(
      screen.getByTestId(`${tableId}-cell-row-1-col-teamName`),
    ).toHaveTextContent("s26-02");
    expect(
      screen.getByTestId(`${tableId}-cell-row-2-col-teamName`),
    ).toHaveTextContent("s26-03");
    expect(screen.getByTestId(`${tableId}-row-2`)).toBeInTheDocument();
    expect(screen.queryByTestId(`${tableId}-row-3`)).not.toBeInTheDocument();

    expect(hostInput(0)).toHaveValue("dokku-01.cs.ucsb.edu");
    expect(hostInput(1)).toHaveValue("dokku-02.cs.ucsb.edu");
    expect(hostInput(2)).toHaveValue("");
    expect(screen.getByLabelText("Dokku host for team s26-01")).toBe(
      hostInput(0),
    );
    expect(screen.getByLabelText("Dokku host for team s26-03")).toBe(
      hostInput(2),
    );

    // with nothing edited, there is nothing to save
    expect(screen.getByTestId(submitId)).toBeDisabled();
    expect(hostsGetHistory().length).toBe(1);
    expect(hostsGetHistory()[0].params).toEqual({ courseId: 7 });
  });

  test("uses a default testIdPrefix", async () => {
    axiosMock.onGet(hostsUrl).reply(200, []);

    renderCard({ testIdPrefix: undefined });

    expect(
      screen.getByTestId("DokkuTeamHostsCard-dokku-hosts-card"),
    ).toBeInTheDocument();
    await waitFor(() => expect(hostsGetHistory().length).toBe(1));
  });

  test("a course with no teams has an empty table and nothing to save", async () => {
    axiosMock.onGet(hostsUrl).reply(200, []);

    renderCard();

    await waitFor(() => expect(hostsGetHistory().length).toBe(1));
    expect(screen.getByTestId(tableId)).toBeInTheDocument();
    expect(screen.queryByTestId(`${tableId}-row-0`)).not.toBeInTheDocument();
    expect(screen.getByTestId(submitId)).toBeDisabled();
    expect(toast).not.toHaveBeenCalled();
  });

  test("saving sends only the hosts that changed, trimmed, and shows what the backend saved", async () => {
    axiosMock.onGet(hostsUrl).replyOnce(200, dokkuTeamHostsFixtures.threeTeams);
    // The refetch after the save never finishes, so what is shown after the
    // save can only have come from the response to the save itself.
    axiosMock.onGet(hostsUrl).reply(never);
    const saved = [
      { teamId: 3, teamName: "s26-01", host: "dokku-11.cs.ucsb.edu" },
      { teamId: 4, teamName: "s26-02", host: "dokku-02.cs.ucsb.edu" },
      { teamId: 5, teamName: "s26-03", host: "dokku-03.cs.ucsb.edu" },
    ];
    axiosMock.onPut(hostsUrl).reply(200, saved);

    renderCard();

    await waitFor(() =>
      expect(hostInput(0)).toHaveValue("dokku-01.cs.ucsb.edu"),
    );

    fireEvent.change(hostInput(0), {
      target: { value: "dokku-11.cs.ucsb.edu" },
    });
    expect(hostInput(0)).toHaveValue("dokku-11.cs.ucsb.edu");
    expect(screen.getByTestId(submitId)).not.toBeDisabled();

    // a second edit keeps the first one
    fireEvent.change(hostInput(2), {
      target: { value: "  dokku-03.cs.ucsb.edu " },
    });
    expect(hostInput(0)).toHaveValue("dokku-11.cs.ucsb.edu");
    expect(hostInput(1)).toHaveValue("dokku-02.cs.ucsb.edu");
    expect(hostInput(2)).toHaveValue("  dokku-03.cs.ucsb.edu ");

    fireEvent.click(screen.getByTestId(submitId));

    await waitFor(() => expect(axiosMock.history.put.length).toBe(1));
    expect(axiosMock.history.put[0].url).toBe(hostsUrl);
    expect(axiosMock.history.put[0].params).toEqual({ courseId: 7 });
    expect(JSON.parse(axiosMock.history.put[0].data)).toEqual([
      { teamId: 3, host: "dokku-11.cs.ucsb.edu" },
      { teamId: 5, host: "dokku-03.cs.ucsb.edu" },
    ]);

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith("Dokku hosts saved."),
    );
    expect(toast).toHaveBeenCalledTimes(1);

    // the fields now show the saved hosts, and there is nothing left to save
    await waitFor(() =>
      expect(hostInput(2)).toHaveValue("dokku-03.cs.ucsb.edu"),
    );
    expect(hostInput(0)).toHaveValue("dokku-11.cs.ucsb.edu");
    expect(hostInput(1)).toHaveValue("dokku-02.cs.ucsb.edu");
    expect(screen.getByTestId(submitId)).toBeDisabled();

    // and the list is refetched
    await waitFor(() => expect(hostsGetHistory().length).toBe(2));
    expect(hostsGetHistory()[1].params).toEqual({ courseId: 7 });
  });

  test("submitting the form (for example with Enter) saves, without the browser reloading the page", async () => {
    axiosMock.onGet(hostsUrl).reply(200, dokkuTeamHostsFixtures.threeTeams);
    axiosMock.onPut(hostsUrl).reply(200, dokkuTeamHostsFixtures.threeTeams);

    renderCard();

    await waitFor(() =>
      expect(hostInput(0)).toHaveValue("dokku-01.cs.ucsb.edu"),
    );
    fireEvent.change(hostInput(0), { target: { value: "dokku-11" } });

    // fireEvent returns false when the event's default action was prevented;
    // the default action of a submit event is to load the form's target page.
    const form = screen.getByTestId(tableId).closest("form");
    expect(fireEvent.submit(form)).toBe(false);

    await waitFor(() => expect(axiosMock.history.put.length).toBe(1));
    expect(JSON.parse(axiosMock.history.put[0].data)).toEqual([
      { teamId: 3, host: "dokku-11" },
    ]);
  });

  test("clearing a field saves an empty host for that team", async () => {
    axiosMock.onGet(hostsUrl).reply(200, dokkuTeamHostsFixtures.threeTeams);
    axiosMock.onPut(hostsUrl).reply(200, dokkuTeamHostsFixtures.threeTeams);

    renderCard();

    await waitFor(() =>
      expect(hostInput(1)).toHaveValue("dokku-02.cs.ucsb.edu"),
    );
    fireEvent.change(hostInput(1), { target: { value: "" } });
    expect(hostInput(1)).toHaveValue("");
    fireEvent.click(screen.getByTestId(submitId));

    await waitFor(() => expect(axiosMock.history.put.length).toBe(1));
    expect(JSON.parse(axiosMock.history.put[0].data)).toEqual([
      { teamId: 4, host: "" },
    ]);
  });

  test("a field that is put back to its saved host is not a change", async () => {
    axiosMock.onGet(hostsUrl).reply(200, dokkuTeamHostsFixtures.threeTeams);

    renderCard();

    await waitFor(() =>
      expect(hostInput(0)).toHaveValue("dokku-01.cs.ucsb.edu"),
    );

    fireEvent.change(hostInput(0), { target: { value: "dokku-99" } });
    expect(screen.getByTestId(submitId)).not.toBeDisabled();

    fireEvent.change(hostInput(0), {
      target: { value: "dokku-01.cs.ucsb.edu" },
    });
    expect(screen.getByTestId(submitId)).toBeDisabled();

    // spaces around the saved host do not count as a change either
    fireEvent.change(hostInput(0), {
      target: { value: " dokku-01.cs.ucsb.edu  " },
    });
    expect(screen.getByTestId(submitId)).toBeDisabled();
    fireEvent.change(hostInput(2), { target: { value: "   " } });
    expect(screen.getByTestId(submitId)).toBeDisabled();

    expect(axiosMock.history.put.length).toBe(0);
  });

  test("shows the backend's message when a host is rejected, and keeps what was typed", async () => {
    axiosMock.onGet(hostsUrl).reply(200, dokkuTeamHostsFixtures.threeTeams);
    axiosMock.onPut(hostsUrl).reply(400, {
      type: "IllegalArgumentException",
      message:
        'Dokku host "not a host" for team s26-03 is not a valid host name',
    });

    renderCard();

    await waitFor(() =>
      expect(hostInput(0)).toHaveValue("dokku-01.cs.ucsb.edu"),
    );
    fireEvent.change(hostInput(2), { target: { value: "not a host" } });
    fireEvent.click(screen.getByTestId(submitId));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        'Dokku host "not a host" for team s26-03 is not a valid host name',
      ),
    );
    expect(toast).toHaveBeenCalledTimes(1);
    expect(hostInput(2)).toHaveValue("not a host");
    expect(screen.getByTestId(submitId)).not.toBeDisabled();
  });

  test("shows the error when saving fails without a message", async () => {
    axiosMock.onGet(hostsUrl).reply(200, dokkuTeamHostsFixtures.threeTeams);
    axiosMock.onPut(hostsUrl).reply(500);

    renderCard();

    await waitFor(() =>
      expect(hostInput(0)).toHaveValue("dokku-01.cs.ucsb.edu"),
    );
    fireEvent.change(hostInput(0), { target: { value: "dokku-11" } });
    fireEvent.click(screen.getByTestId(submitId));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "Error: Request failed with status code 500",
      ),
    );
    expect(toast).toHaveBeenCalledTimes(1);
    expect(hostInput(0)).toHaveValue("dokku-11");
  });

  test("does not toast when the hosts request fails", async () => {
    axiosMock.onGet(hostsUrl).reply(500);

    renderCard();

    await waitFor(() => expect(hostsGetHistory().length).toBe(1));
    expect(toast).not.toHaveBeenCalled();
    expect(screen.getByTestId(tableId)).toBeInTheDocument();
    expect(screen.queryByTestId(`${tableId}-row-0`)).not.toBeInTheDocument();
  });
});

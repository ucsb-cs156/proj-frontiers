import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { toast } from "react-toastify";

import DokkuAdminEmailsCard from "main/components/Dokku/DokkuAdminEmailsCard";
import { dokkuAdminEmailsFixtures } from "fixtures/dokkuAdminEmailsFixtures";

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
const id = `${testId}-dokku-admin-emails`;

const adminEmailsUrl = "/api/dokku/adminemails";
const getHistory = () =>
  axiosMock.history.get.filter((request) => request.url === adminEmailsUrl);

const expression = () => screen.getByTestId(`${id}-expression`);
const count = () => screen.getByTestId(`${id}-count`);
const matches = () => screen.getByTestId(`${id}-matches`);
const build = () => screen.getByTestId(`${id}-build`);
const generate = () => screen.getByTestId(`${id}-generate`);
const script = () => screen.getByTestId(`${id}-script`);
const type = (text) =>
  fireEvent.change(expression(), { target: { value: text } });

// The style that is set on the two panels of text, as it is written
const panelStyleOf = (element) => ({
  fontFamily: element.style.fontFamily,
  backgroundColor: element.style.backgroundColor,
  color: element.style.color,
  minHeight: element.style.minHeight,
  maxHeight: element.style.maxHeight,
  overflow: element.style.overflow,
  whiteSpace: element.style.whiteSpace,
});
const panelStyle = {
  fontFamily: "monospace",
  backgroundColor: "black",
  color: "white",
  minHeight: "2.5em",
  maxHeight: "20em",
  overflow: "auto",
  whiteSpace: "pre",
};

const courses =
  "ssh dokku-01.cs.ucsb.edu dokku config:set proj-courses ADMIN_EMAILS=staff1@ucsb.edu,staff2@ucsb.edu,student1@ucsb.edu,student2@ucsb.edu";
const coursesQa =
  "ssh dokku-01.cs.ucsb.edu dokku config:set proj-courses-qa ADMIN_EMAILS=staff1@ucsb.edu,staff2@ucsb.edu,student1@ucsb.edu,student2@ucsb.edu,student3@ucsb.edu";
const dining =
  "ssh dokku-02.cs.ucsb.edu dokku config:set proj-dining ADMIN_EMAILS=";

const renderCard = (props = {}) =>
  render(
    <QueryClientProvider client={queryClient}>
      <DokkuAdminEmailsCard courseId={7} testIdPrefix={testId} {...props} />
    </QueryClientProvider>,
  );

// Renders the card with the four apps of the fixture, and waits for them
const renderWithFourApps = async () => {
  axiosMock.onGet(adminEmailsUrl).reply(200, dokkuAdminEmailsFixtures.fourApps);
  renderCard();
  await waitFor(() =>
    expect(count()).toHaveTextContent("Matching apps: 3 of 3"),
  );
};

describe("DokkuAdminEmailsCard tests", () => {
  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
    queryClient.clear();
    vi.resetAllMocks();
  });

  test("renders the card, and lists every app that has a full app host", async () => {
    await renderWithFourApps();

    expect(screen.getByTestId(`${id}-card`)).toHaveAttribute(
      "class",
      "mt-3 card",
    );
    expect(
      screen.getByRole("heading", { level: 5, name: "Set ADMIN_EMAILS" }),
    ).toHaveClass("card-header");
    expect(screen.getByTestId(`${id}-text`)).toHaveTextContent(
      "Generate a script that sets the ADMIN_EMAILS config variable of dokku team " +
        "apps, from the choice made for each app in Set Dokku Team Apps: None, Staff, " +
        "Team+Staff, or All. Apps are chosen by their full app host, which is the app " +
        "name, a dot, and the dokku host of the team, for example " +
        "proj-courses.dokku-01.cs.ucsb.edu.",
    );

    // the regular expression field
    expect(screen.getByLabelText("Regular expression")).toBe(expression());
    expect(expression()).toHaveValue("");
    expect(expression()).toHaveAttribute("id", `${id}-expression`);
    expect(expression()).toHaveAttribute("type", "text");
    expect(expression()).toHaveAttribute("autocomplete", "off");
    expect(expression()).toHaveAttribute("spellcheck", "false");
    expect(expression().style.fontFamily).toBe("monospace");
    expect(expression()).not.toHaveClass("is-invalid");
    expect(expression()).toHaveAttribute("aria-invalid", "false");
    expect(expression()).toHaveAttribute(
      "aria-describedby",
      `${id}-expression-help`,
    );
    expect(document.getElementById(`${id}-expression-help`)).toHaveTextContent(
      "Matched against the full app host of each app, anywhere in it unless the " +
        "expression starts with ^ or ends with $. Leave it empty to match every app.",
    );
    expect(
      screen.queryByTestId(`${id}-expression-error`),
    ).not.toBeInTheDocument();

    // the matching full app hosts: a panel that can scroll, so it can be
    // reached with the Tab key and has a name
    expect(count()).toHaveAttribute("role", "status");
    expect(matches().textContent).toBe(
      "proj-courses.dokku-01.cs.ucsb.edu\n" +
        "proj-courses-qa.dokku-01.cs.ucsb.edu\n" +
        "proj-dining.dokku-02.cs.ucsb.edu",
    );
    expect(
      screen.getByRole("region", { name: "Full app hosts that match" }),
    ).toBe(matches());
    expect(matches()).toHaveAttribute("tabindex", "0");
    expect(matches()).toHaveAttribute("class", "rounded p-2 mb-3");
    expect(panelStyleOf(matches())).toEqual(panelStyle);

    // the app of the team that has no dokku host
    expect(screen.getByTestId(`${id}-without-host`)).toHaveTextContent(
      "Not listed, because their team has no dokku host (see Set Dokku Hosts): " +
        "proj-happycows (s26-03).",
    );
    expect(screen.getByTestId(`${id}-without-host`)).toHaveClass(
      "text-body-secondary",
    );

    expect(build()).not.toBeChecked();
    expect(build()).toHaveAttribute("type", "checkbox");
    expect(build()).toHaveAttribute("id", `${id}-build`);
    expect(build().parentElement).toHaveClass("mb-3");
    expect(
      screen.getByLabelText(
        "Build: restart each app with the new value. When this is not checked, " +
          "each command ends in --no-restart.",
      ),
    ).toBe(build());
    expect(generate()).toHaveTextContent("Generate Script");
    expect(generate()).toBeEnabled();
    expect(
      screen.queryByTestId(`${id}-script-section`),
    ).not.toBeInTheDocument();

    expect(getHistory().length).toBe(1);
    expect(getHistory()[0].params).toEqual({ courseId: 7 });
    // the list is kept under the key that the other Dokku cards refresh
    expect(
      queryClient.getQueryData(["/api/dokku/adminemails?courseId=7"]),
    ).toEqual(dokkuAdminEmailsFixtures.fourApps);
  });

  test("does not toast when the request for the apps fails", async () => {
    axiosMock.onGet(adminEmailsUrl).reply(500);

    renderCard();

    await waitFor(() => expect(getHistory().length).toBe(1));
    expect(toast).not.toHaveBeenCalled();
    expect(count()).toHaveTextContent("Matching apps: 0 of 0");
    expect(generate()).toBeDisabled();
  });

  test("with no apps there is nothing to match and nothing to generate", async () => {
    axiosMock.onGet(adminEmailsUrl).reply(200, []);

    renderCard();

    expect(count()).toHaveTextContent("Matching apps: 0 of 0");
    await waitFor(() => expect(getHistory().length).toBe(1));
    expect(count()).toHaveTextContent("Matching apps: 0 of 0");
    expect(matches().textContent).toBe("");
    expect(generate()).toBeDisabled();
    expect(screen.queryByTestId(`${id}-without-host`)).not.toBeInTheDocument();
  });

  test("typing a regular expression shows the full app hosts that match it", async () => {
    await renderWithFourApps();

    type("courses");

    expect(expression()).toHaveValue("courses");
    expect(count()).toHaveTextContent("Matching apps: 2 of 3");
    expect(matches().textContent).toBe(
      "proj-courses.dokku-01.cs.ucsb.edu\n" +
        "proj-courses-qa.dokku-01.cs.ucsb.edu",
    );
    expect(generate()).toBeEnabled();

    type("^proj-(dining|courses)\\.");

    expect(count()).toHaveTextContent("Matching apps: 2 of 3");
    expect(matches().textContent).toBe(
      "proj-courses.dokku-01.cs.ucsb.edu\n" +
        "proj-dining.dokku-02.cs.ucsb.edu",
    );

    type("happycows");

    expect(count()).toHaveTextContent("Matching apps: 0 of 3");
    expect(matches().textContent).toBe("");
    expect(generate()).toBeDisabled();
  });

  test("an expression that is not valid is marked, with the reason", async () => {
    await renderWithFourApps();

    type("proj-(courses");

    expect(expression()).toHaveClass("is-invalid");
    expect(expression()).toHaveAttribute("aria-invalid", "true");
    expect(expression()).toHaveAttribute(
      "aria-describedby",
      `${id}-expression-help ${id}-expression-error`,
    );
    const error = screen.getByTestId(`${id}-expression-error`);
    expect(error).toHaveTextContent(
      "This is not a valid regular expression: Invalid regular expression: " +
        "/proj-(courses/: Unterminated group",
    );
    expect(error).toHaveAttribute("id", `${id}-expression-error`);
    expect(error).toHaveClass("invalid-feedback");
    expect(count()).toHaveTextContent("Matching apps: 0 of 3");
    expect(matches().textContent).toBe("");
    expect(generate()).toBeDisabled();

    type("proj-(courses)");

    expect(expression()).not.toHaveClass("is-invalid");
    expect(expression()).toHaveAttribute("aria-invalid", "false");
    expect(
      screen.queryByTestId(`${id}-expression-error`),
    ).not.toBeInTheDocument();
    expect(count()).toHaveTextContent("Matching apps: 2 of 3");
  });

  test("Generate Script shows one command for each matching app", async () => {
    await renderWithFourApps();

    fireEvent.click(generate());

    expect(screen.getByTestId(`${id}-script-section`)).toHaveClass("mt-3");
    expect(script().textContent).toBe(
      `${courses} --no-restart\n${coursesQa} --no-restart\n${dining} --no-restart`,
    );
    // a panel in a code-like font that can scroll, named by the line above it
    const label = document.getElementById(`${id}-script-label`);
    expect(label).toHaveTextContent(
      "Script: one command for each matching app",
    );
    expect(label.parentElement).toHaveAttribute(
      "class",
      "d-flex align-items-center justify-content-between mb-1",
    );
    expect(
      screen.getByRole("region", {
        name: "Script: one command for each matching app",
      }),
    ).toBe(script());
    expect(script()).toHaveAttribute("tabindex", "0");
    expect(script()).toHaveAttribute("class", "rounded p-2");
    expect(panelStyleOf(script())).toEqual(panelStyle);
    expect(screen.queryByTestId(`${id}-skipped`)).not.toBeInTheDocument();

    // the copy button is an icon, so it has a name
    const copy = screen.getByRole("button", {
      name: "Copy the script to the clipboard",
    });
    expect(copy).toBe(screen.getByTestId(`${id}-copy`));
    expect(copy).toHaveAttribute("title", "Copy the script to the clipboard");
    expect(copy).toHaveAttribute("class", "btn btn-outline-secondary btn-sm");
    expect(copy.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  test("the script is for the apps that match the expression", async () => {
    await renderWithFourApps();
    type("dokku-01");

    fireEvent.click(generate());

    expect(script().textContent).toBe(
      `${courses} --no-restart\n${coursesQa} --no-restart`,
    );
  });

  test("changing the expression hides the script until it is generated again", async () => {
    await renderWithFourApps();
    fireEvent.click(generate());
    expect(script()).toBeInTheDocument();

    type("dining");

    expect(
      screen.queryByTestId(`${id}-script-section`),
    ).not.toBeInTheDocument();

    fireEvent.click(generate());

    expect(script().textContent).toBe(`${dining} --no-restart`);
  });

  test("with Build checked the commands do not end in --no-restart", async () => {
    await renderWithFourApps();
    fireEvent.click(generate());
    expect(script().textContent).toContain(" --no-restart");

    fireEvent.click(build());

    // the script on the page was made without Build, so it is taken away
    expect(build()).toBeChecked();
    expect(
      screen.queryByTestId(`${id}-script-section`),
    ).not.toBeInTheDocument();

    fireEvent.click(generate());

    expect(script().textContent).toBe(`${courses}\n${coursesQa}\n${dining}`);

    fireEvent.click(build());

    expect(build()).not.toBeChecked();
    expect(
      screen.queryByTestId(`${id}-script-section`),
    ).not.toBeInTheDocument();

    fireEvent.click(generate());

    expect(script().textContent).toBe(
      `${courses} --no-restart\n${coursesQa} --no-restart\n${dining} --no-restart`,
    );
  });

  test("the copy button copies the whole script", async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    await renderWithFourApps();
    type("dining");
    fireEvent.click(generate());

    fireEvent.click(screen.getByTestId(`${id}-copy`));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith("Script copied to the clipboard."),
    );
    expect(writeText).toHaveBeenCalledWith(`${dining} --no-restart`);
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledTimes(1);
  });

  test("says so when the script cannot be copied", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("not allowed"));
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    await renderWithFourApps();
    fireEvent.click(generate());

    fireEvent.click(screen.getByTestId(`${id}-copy`));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "Unable to copy the script to the clipboard.",
      ),
    );
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledTimes(1);
  });

  test("emails that are not safe in a command are left out, and listed", async () => {
    // React reports list items that share a key through console.error
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    axiosMock
      .onGet(adminEmailsUrl)
      .reply(200, dokkuAdminEmailsFixtures.oneAppWithUnsafeEmails);
    renderCard();
    await waitFor(() =>
      expect(count()).toHaveTextContent("Matching apps: 1 of 1"),
    );
    // every app of this course has a dokku host
    expect(screen.queryByTestId(`${id}-without-host`)).not.toBeInTheDocument();

    fireEvent.click(generate());

    expect(script().textContent).toBe(
      "ssh dokku-04.cs.ucsb.edu dokku config:set proj-frontiers ADMIN_EMAILS=staff1@ucsb.edu --no-restart",
    );
    const skipped = screen.getByTestId(`${id}-skipped`);
    expect(skipped).toHaveClass("mt-2");
    expect(skipped.querySelector("p")).toHaveTextContent(
      "These emails are not in the script, because they have characters that " +
        "are not safe in a command:",
    );
    expect(skipped.querySelector("p")).toHaveAttribute(
      "class",
      "text-danger mb-1",
    );
    expect(
      Array.from(skipped.querySelectorAll("li")).map(
        (item) => item.textContent,
      ),
    ).toEqual([
      "o'brien@ucsb.edu (proj-frontiers.dokku-04.cs.ucsb.edu)",
      "two words@ucsb.edu (proj-frontiers.dokku-04.cs.ucsb.edu)",
    ]);
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  test("several apps without a dokku host are listed, separated by commas", async () => {
    axiosMock.onGet(adminEmailsUrl).reply(200, [
      { ...dokkuAdminEmailsFixtures.fourApps[3] },
      {
        ...dokkuAdminEmailsFixtures.fourApps[3],
        id: 9,
        appName: "proj-happycows-qa",
      },
    ]);

    renderCard();

    expect(await screen.findByTestId(`${id}-without-host`)).toHaveTextContent(
      "Not listed, because their team has no dokku host (see Set Dokku Hosts): " +
        "proj-happycows (s26-03), proj-happycows-qa (s26-03).",
    );
    expect(count()).toHaveTextContent("Matching apps: 0 of 0");
    expect(generate()).toBeDisabled();
  });

  test("the card can be closed by clicking its header, and has a default test id", async () => {
    axiosMock.onGet(adminEmailsUrl).reply(200, []);
    render(
      <QueryClientProvider client={queryClient}>
        <DokkuAdminEmailsCard courseId={7} />
      </QueryClientProvider>,
    );
    const defaultId = "DokkuAdminEmailsCard-dokku-admin-emails";
    const toggle = screen.getByRole("button", { name: "Set ADMIN_EMAILS" });
    expect(toggle).toBe(screen.getByTestId(`${defaultId}-card-toggle`));
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId(`${defaultId}-expression`)).toBeVisible();

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByTestId(`${defaultId}-expression`)).not.toBeVisible();
    await waitFor(() => expect(getHistory().length).toBe(1));
  });
});

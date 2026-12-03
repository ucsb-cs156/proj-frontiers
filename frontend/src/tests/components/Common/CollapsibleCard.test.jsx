import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import CollapsibleCard from "main/components/Common/CollapsibleCard";

const toggleClasses =
  "d-flex w-100 align-items-center justify-content-between border-0 bg-transparent text-start text-reset fw-medium px-3 py-2";

describe("CollapsibleCard tests", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("starts out open, as a card with a button in its heading", () => {
    render(
      <CollapsibleCard title="Set Dokku Hosts" className="mt-3" testId="hosts">
        <p>The body of the card</p>
      </CollapsibleCard>,
    );

    const card = screen.getByTestId("hosts");
    expect(card).toHaveClass("card", "mt-3");

    // the header is still a heading, and the button is inside it
    const heading = screen.getByRole("heading", {
      level: 5,
      name: "Set Dokku Hosts",
    });
    expect(heading).toHaveAttribute("class", "p-0 card-header");
    const toggle = screen.getByRole("button", { name: "Set Dokku Hosts" });
    expect(heading).toContainElement(toggle);
    expect(toggle).toBe(screen.getByTestId("hosts-toggle"));
    expect(toggle).toHaveAttribute("type", "button");
    expect(toggle).toHaveAttribute("class", toggleClasses);
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    // the button names the body that it opens and closes, and the body is a
    // region that is named after the button
    const body = screen.getByTestId("hosts-body");
    expect(toggle.id).toMatch(/-toggle$/);
    expect(body.id).toMatch(/-body$/);
    expect(body.id).toBe(toggle.id.replace(/-toggle$/, "-body"));
    expect(toggle).toHaveAttribute("aria-controls", body.id);
    expect(body).toHaveAttribute("aria-labelledby", toggle.id);
    expect(screen.getByRole("region", { name: "Set Dokku Hosts" })).toBe(body);
    expect(body).not.toHaveAttribute("hidden");
    expect(body.firstChild).toHaveClass("card-body");
    expect(screen.getByText("The body of the card")).toBeVisible();

    // the arrow is decoration
    expect(screen.getByTestId("hosts-open-icon")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.queryByTestId("hosts-closed-icon")).not.toBeInTheDocument();
  });

  test("clicking the header closes the card, and clicking it again opens it", () => {
    render(
      <CollapsibleCard title="Set Dokku Hosts" testId="hosts">
        <input aria-label="Host" defaultValue="" />
      </CollapsibleCard>,
    );
    const toggle = screen.getByTestId("hosts-toggle");
    const body = screen.getByTestId("hosts-body");
    fireEvent.change(screen.getByLabelText("Host"), {
      target: { value: "dokku-07.cs.ucsb.edu" },
    });

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(body).toHaveAttribute("hidden");
    // hidden from sight, from the Tab key and from screen readers
    expect(screen.getByLabelText("Host")).not.toBeVisible();
    expect(
      screen.queryByRole("region", { name: "Set Dokku Hosts" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByTestId("hosts-closed-icon")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.queryByTestId("hosts-open-icon")).not.toBeInTheDocument();
    // the heading and its button stay; a closed card has no line under them
    const heading = screen.getByRole("heading", {
      level: 5,
      name: "Set Dokku Hosts",
    });
    expect(heading).toBeVisible();
    expect(heading).toHaveAttribute("class", "p-0 border-bottom-0 card-header");

    fireEvent.click(toggle);

    expect(heading).toHaveAttribute("class", "p-0 card-header");

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(body).not.toHaveAttribute("hidden");
    // what was typed before the card was closed is still there
    expect(screen.getByLabelText("Host")).toBeVisible();
    expect(screen.getByLabelText("Host")).toHaveValue("dokku-07.cs.ucsb.edu");
    expect(screen.getByTestId("hosts-open-icon")).toBeInTheDocument();
    expect(screen.queryByTestId("hosts-closed-icon")).not.toBeInTheDocument();
  });

  test("can be reached and operated with the keyboard", async () => {
    const user = userEvent.setup();
    render(
      <CollapsibleCard title="Set Dokku Hosts" testId="hosts">
        <button>Save</button>
      </CollapsibleCard>,
    );
    const toggle = screen.getByTestId("hosts-toggle");

    await user.tab();
    expect(toggle).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    // a closed card's controls are skipped by the Tab key
    await user.tab();
    expect(screen.getByText("Save")).not.toHaveFocus();

    await user.tab({ shift: true });
    expect(toggle).toHaveFocus();
    await user.keyboard(" ");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await user.tab();
    expect(screen.getByText("Save")).toHaveFocus();
  });

  test("can start out closed", () => {
    render(
      <CollapsibleCard title="Closed" defaultOpen={false} testId="closed">
        <p>Not shown yet</p>
      </CollapsibleCard>,
    );

    expect(screen.getByTestId("closed-toggle")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByTestId("closed-body")).toHaveAttribute("hidden");
    expect(screen.getByText("Not shown yet")).not.toBeVisible();
    expect(screen.getByTestId("closed-closed-icon")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("closed-toggle"));

    expect(screen.getByText("Not shown yet")).toBeVisible();
  });

  test("has a default test id and no class of its own", () => {
    render(<CollapsibleCard title="Plain">Body</CollapsibleCard>);

    expect(screen.getByTestId("CollapsibleCard")).toHaveAttribute(
      "class",
      "card",
    );
    expect(screen.getByTestId("CollapsibleCard-toggle")).toHaveTextContent(
      "Plain",
    );
    expect(screen.getByTestId("CollapsibleCard-body")).toHaveTextContent(
      "Body",
    );
    expect(screen.getByTestId("CollapsibleCard-open-icon")).toBeInTheDocument();
  });

  test("two cards on a page do not share ids, and open and close separately", () => {
    render(
      <>
        <CollapsibleCard title="First" testId="first">
          One
        </CollapsibleCard>
        <CollapsibleCard title="Second" testId="second">
          Two
        </CollapsibleCard>
      </>,
    );
    const first = screen.getByTestId("first-toggle");
    const second = screen.getByTestId("second-toggle");

    expect(first.id).not.toBe(second.id);
    expect(screen.getByTestId("first-body").id).not.toBe(
      screen.getByTestId("second-body").id,
    );

    fireEvent.click(first);

    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId("first-body")).toHaveAttribute("hidden");
    expect(screen.getByTestId("second-body")).not.toHaveAttribute("hidden");
  });
  describe("remembering whether the card is open", () => {
    test("without a storageKey, nothing is stored or read", () => {
      // "undefined" is what a missing key would be stored under
      window.localStorage.setItem("undefined", "false");
      render(
        <CollapsibleCard title="Plain" testId="plain">
          Body
        </CollapsibleCard>,
      );
      const toggle = screen.getByTestId("plain-toggle");
      expect(toggle).toHaveAttribute("aria-expanded", "true");

      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-expanded", "true");

      // had the card been stored, it would now be stored as open
      expect(window.localStorage.getItem("undefined")).toBe("false");
      expect(window.localStorage.length).toBe(1);
    });

    test("with a storageKey and nothing stored, defaultOpen applies, and opening and closing is stored", () => {
      render(
        <CollapsibleCard
          title="Remembered"
          defaultOpen={false}
          storageKey="test.card"
          testId="remembered"
        >
          Body
        </CollapsibleCard>,
      );
      const toggle = screen.getByTestId("remembered-toggle");
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(window.localStorage.getItem("test.card")).toBeNull();

      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-expanded", "true");
      expect(window.localStorage.getItem("test.card")).toBe("true");

      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(window.localStorage.getItem("test.card")).toBe("false");
    });

    test("onOpenChange is told each time the card is opened or closed", () => {
      const onOpenChange = vi.fn();
      render(
        <CollapsibleCard
          title="Told"
          defaultOpen={false}
          storageKey="test.card"
          onOpenChange={onOpenChange}
          testId="told"
        >
          Body
        </CollapsibleCard>,
      );
      expect(onOpenChange).not.toHaveBeenCalled();

      fireEvent.click(screen.getByTestId("told-toggle"));
      expect(onOpenChange).toHaveBeenLastCalledWith(true);

      fireEvent.click(screen.getByTestId("told-toggle"));
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      expect(onOpenChange).toHaveBeenCalledTimes(2);
    });

    test("a card stored as open starts out open, even when defaultOpen is false", () => {
      window.localStorage.setItem("test.card", "true");
      render(
        <CollapsibleCard
          title="Remembered"
          defaultOpen={false}
          storageKey="test.card"
          testId="remembered"
        >
          Body
        </CollapsibleCard>,
      );

      expect(screen.getByTestId("remembered-toggle")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      expect(screen.getByText("Body")).toBeVisible();
    });

    test("a card stored as closed starts out closed, even when defaultOpen is true", () => {
      window.localStorage.setItem("test.card", "false");
      render(
        <CollapsibleCard title="Remembered" storageKey="test.card" testId="r">
          Body
        </CollapsibleCard>,
      );

      expect(screen.getByTestId("r-toggle")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    });

    test("a stored value that is not true or false is ignored", () => {
      window.localStorage.setItem("test.card", "maybe");
      render(
        <>
          <CollapsibleCard title="Open" storageKey="test.card" testId="open">
            Body
          </CollapsibleCard>
          <CollapsibleCard
            title="Closed"
            defaultOpen={false}
            storageKey="test.card"
            testId="closed"
          >
            Body
          </CollapsibleCard>
        </>,
      );

      expect(screen.getByTestId("open-toggle")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      expect(screen.getByTestId("closed-toggle")).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    });

    test("works, without remembering, when local storage cannot be used", () => {
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("blocked");
      });
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("blocked");
      });
      render(
        <CollapsibleCard
          title="Remembered"
          defaultOpen={false}
          storageKey="test.card"
          testId="remembered"
        >
          Body
        </CollapsibleCard>,
      );
      const toggle = screen.getByTestId("remembered-toggle");
      expect(toggle).toHaveAttribute("aria-expanded", "false");

      fireEvent.click(toggle);

      expect(toggle).toHaveAttribute("aria-expanded", "true");
    });
  });
});

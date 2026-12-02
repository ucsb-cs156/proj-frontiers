import React, { useId, useState } from "react";
import { Card } from "react-bootstrap";
import { BsChevronDown, BsChevronRight } from "react-icons/bs";

// Local storage can be unavailable (for example, blocked by browser settings);
// remembering whether a card is open is a convenience, so that is never
// treated as an error.
function getStoredOpen(storageKey, defaultOpen) {
  if (storageKey) {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === "true" || stored === "false") {
        return stored === "true";
      }
    } catch {
      // ignored; see above
    }
  }
  return defaultOpen;
}

function storeOpen(storageKey, open) {
  try {
    window.localStorage.setItem(storageKey, String(open));
  } catch {
    // ignored; see above
  }
}

/**
 * A card whose body can be closed, and opened again, by clicking anywhere on
 * its header line.
 *
 * Accessibility (the WAI-ARIA "disclosure" pattern):
 * - The header is still a heading, so the card can be found by its heading.
 *   Inside the heading is a real button, so it can be reached with Tab and
 *   operated with Enter or Space, and it shows the browser's focus outline.
 * - The button says whether the card is open (aria-expanded) and which part
 *   of the page it opens and closes (aria-controls).
 * - A closed body has the hidden attribute, which takes it, and every control
 *   in it, out of the tab order and out of what a screen reader reads. It is
 *   not removed from the page, so what was typed in it is kept.
 * - The body is a region named after the button, so a screen reader can jump
 *   to it and announces which card it belongs to.
 * - The arrow that shows open or closed is decoration (aria-hidden); the state
 *   is in aria-expanded, and does not depend on colour.
 * - Opening and closing is not animated, so there is no motion to turn off.
 *
 * title: the text of the header line.
 * defaultOpen: whether the card starts out open.
 * className: passed on to the card, e.g. "mt-3".
 * testId: the data-testid of the card; its button is `${testId}-toggle` and
 * its body is `${testId}-body`.
 * storageKey: if given, the key under which whether the card is open is kept
 * in the browser's local storage, so that the card is opened or closed as it
 * was left the next time the page is shown. Until the card has been opened or
 * closed, defaultOpen applies.
 */
export default function CollapsibleCard({
  title,
  children,
  defaultOpen = true,
  className,
  testId = "CollapsibleCard",
  storageKey,
}) {
  const [open, setOpen] = useState(() =>
    getStoredOpen(storageKey, defaultOpen),
  );
  const toggle = () => {
    const nowOpen = !open;
    setOpen(nowOpen);
    if (storageKey) {
      storeOpen(storageKey, nowOpen);
    }
  };
  const id = useId();
  const toggleId = `${id}-toggle`;
  const bodyId = `${id}-body`;

  return (
    <Card className={className} data-testid={testId}>
      {/* A closed card ends at its header, which then needs no line under it */}
      <Card.Header as="h5" className={open ? "p-0" : "p-0 border-bottom-0"}>
        <button
          type="button"
          id={toggleId}
          className="d-flex w-100 align-items-center justify-content-between border-0 bg-transparent text-start text-reset fw-medium px-3 py-2"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={toggle}
          data-testid={`${testId}-toggle`}
        >
          <span>{title}</span>
          {open ? (
            <BsChevronDown
              aria-hidden="true"
              data-testid={`${testId}-open-icon`}
            />
          ) : (
            <BsChevronRight
              aria-hidden="true"
              data-testid={`${testId}-closed-icon`}
            />
          )}
        </button>
      </Card.Header>
      <div
        id={bodyId}
        role="region"
        aria-labelledby={toggleId}
        hidden={!open}
        data-testid={`${testId}-body`}
      >
        <Card.Body>{children}</Card.Body>
      </div>
    </Card>
  );
}

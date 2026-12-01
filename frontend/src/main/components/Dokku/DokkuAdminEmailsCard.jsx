import React, { useState } from "react";
import { Button, Card, Form } from "react-bootstrap";
import { BsClipboard } from "react-icons/bs";
import { toast } from "react-toastify";

import CollapsibleCard from "main/components/Common/CollapsibleCard";
import { useBackend } from "main/utils/useBackend";
import {
  dokkuAdminEmailsQueryKey,
  dokkuAdminEmailsScript,
  matchDokkuAppHosts,
} from "main/utils/dokkuUtils";

// The two panels of text, the matching host names and the script, look like
// code. They can scroll, so they can be reached with the Tab key (tabIndex)
// and are named for screen readers (role and aria-label).
const panelStyle = {
  fontFamily: "monospace",
  backgroundColor: "black",
  color: "white",
  minHeight: "2.5em",
  maxHeight: "20em",
  overflow: "auto",
  whiteSpace: "pre",
};

/**
 * The Set ADMIN_EMAILS card of the Dokku tab: type a regular expression, see
 * which dokku team apps it matches by their full app host, and generate a
 * script that sets ADMIN_EMAILS on each of them.
 */
export default function DokkuAdminEmailsCard({
  courseId,
  testIdPrefix = "DokkuAdminEmailsCard",
}) {
  // One row per dokku team app: { id, teamName, appName, dokkuHost,
  // fullAppHost, adminEmails, emails }
  const { data: apps } = useBackend(
    [dokkuAdminEmailsQueryKey(courseId)],
    // Stryker disable next-line StringLiteral : GET and empty string are equivalent
    { method: "GET", url: "/api/dokku/adminemails", params: { courseId } },
    [],
    true,
  );

  const [expression, setExpression] = useState("");
  const [build, setBuild] = useState(false);
  // The script is worked out from what is on the page each time it is shown,
  // so it cannot be out of date. Changing the expression or the checkbox hides
  // it until Generate Script is clicked again.
  const [showScript, setShowScript] = useState(false);

  const { matches, error } = matchDokkuAppHosts(apps, expression);
  const appsWithHost = apps.filter((app) => app.fullAppHost);
  const appsWithoutHost = apps.filter((app) => !app.fullAppHost);
  const { script, skipped } = dokkuAdminEmailsScript(matches, build);

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(script);
      toast("Script copied to the clipboard.");
    } catch {
      toast("Unable to copy the script to the clipboard.");
    }
  };

  const id = `${testIdPrefix}-dokku-admin-emails`;

  return (
    <CollapsibleCard
      title="Set ADMIN_EMAILS"
      className="mt-3"
      testId={`${id}-card`}
    >
      <Card.Text data-testid={`${id}-text`}>
        Generate a script that sets the <code>ADMIN_EMAILS</code> config
        variable of dokku team apps, from the choice made for each app in{" "}
        <b>Set Dokku Team Apps</b>: None, Staff, Team+Staff, or All. Apps are
        chosen by their full app host, which is the app name, a dot, and the
        dokku host of the team, for example{" "}
        <code>proj-courses.dokku-01.cs.ucsb.edu</code>.
      </Card.Text>

      <Form.Group className="mb-3" controlId={`${id}-expression`}>
        <Form.Label>Regular expression</Form.Label>
        <Form.Control
          type="text"
          value={expression}
          onChange={(event) => {
            setExpression(event.target.value);
            setShowScript(false);
          }}
          isInvalid={error !== null}
          aria-invalid={error !== null}
          aria-describedby={
            error === null
              ? `${id}-expression-help`
              : `${id}-expression-help ${id}-expression-error`
          }
          autoComplete="off"
          spellCheck={false}
          style={{ fontFamily: "monospace" }}
          data-testid={`${id}-expression`}
        />
        {error !== null && (
          <Form.Control.Feedback
            type="invalid"
            id={`${id}-expression-error`}
            data-testid={`${id}-expression-error`}
          >
            This is not a valid regular expression: {error}
          </Form.Control.Feedback>
        )}
        <Form.Text id={`${id}-expression-help`}>
          Matched against the full app host of each app, anywhere in it unless
          the expression starts with <code>^</code> or ends with <code>$</code>.
          Leave it empty to match every app.
        </Form.Text>
      </Form.Group>

      <p role="status" data-testid={`${id}-count`}>
        Matching apps: {matches.length} of {appsWithHost.length}
      </p>
      <div
        role="region"
        aria-label="Full app hosts that match"
        tabIndex={0}
        className="rounded p-2 mb-3"
        style={panelStyle}
        data-testid={`${id}-matches`}
      >
        {matches.map((app) => app.fullAppHost).join("\n")}
      </div>

      {appsWithoutHost.length > 0 && (
        <p className="text-body-secondary" data-testid={`${id}-without-host`}>
          Not listed, because their team has no dokku host (see{" "}
          <b>Set Dokku Hosts</b>):{" "}
          {appsWithoutHost
            .map((app) => `${app.appName} (${app.teamName})`)
            .join(", ")}
          .
        </p>
      )}

      <Form.Check
        type="checkbox"
        id={`${id}-build`}
        className="mb-3"
        label="Build: restart each app with the new value. When this is not checked, each command ends in --no-restart."
        checked={build}
        onChange={(event) => {
          setBuild(event.target.checked);
          setShowScript(false);
        }}
        data-testid={`${id}-build`}
      />

      <Button
        onClick={() => setShowScript(true)}
        disabled={matches.length === 0}
        data-testid={`${id}-generate`}
      >
        Generate Script
      </Button>

      {showScript && (
        <div className="mt-3" data-testid={`${id}-script-section`}>
          <div className="d-flex align-items-center justify-content-between mb-1">
            <span id={`${id}-script-label`}>
              Script: one command for each matching app
            </span>
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={copyScript}
              aria-label="Copy the script to the clipboard"
              title="Copy the script to the clipboard"
              data-testid={`${id}-copy`}
            >
              <BsClipboard aria-hidden="true" />
            </Button>
          </div>
          <div
            role="region"
            aria-labelledby={`${id}-script-label`}
            tabIndex={0}
            className="rounded p-2"
            style={panelStyle}
            data-testid={`${id}-script`}
          >
            {script}
          </div>
          {skipped.length > 0 && (
            <div className="mt-2" data-testid={`${id}-skipped`}>
              <p className="text-danger mb-1">
                These emails are not in the script, because they have characters
                that are not safe in a command:
              </p>
              <ul>
                {skipped.map((entry) => (
                  <li key={`${entry.fullAppHost} ${entry.email}`}>
                    <code>{entry.email}</code> ({entry.fullAppHost})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </CollapsibleCard>
  );
}

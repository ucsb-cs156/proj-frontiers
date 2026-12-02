import React, { useState } from "react";
import { Button, Card, Form } from "react-bootstrap";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";

import CollapsibleCard from "main/components/Common/CollapsibleCard";
import { useBackend, useBackendMutation } from "main/utils/useBackend";
import {
  dokkuAdminEmailsQueryKey,
  dokkuErrorMessage,
  dokkuTeamHostsQueryKey,
} from "main/utils/dokkuUtils";

export default function DokkuTeamHostsCard({
  courseId,
  testIdPrefix = "DokkuTeamHostsCard",
}) {
  const queryClient = useQueryClient();
  const queryKey = dokkuTeamHostsQueryKey(courseId);

  // One row per team of the course: { teamId, teamName, host }
  const { data: teamHosts } = useBackend(
    [queryKey],
    // Stryker disable next-line StringLiteral : GET and empty string are equivalent
    { method: "GET", url: "/api/dokku/hosts", params: { courseId } },
    [],
    true,
  );

  // What has been typed since the last save, keyed by team id. A team that is
  // not in here shows its saved host, so a host that someone else changes
  // appears as soon as the list is refetched.
  const [edits, setEdits] = useState({});

  const hostFor = (row) => edits[row.teamId] ?? row.host;

  // Only the hosts that differ from what is saved are sent, so that saving
  // never overwrites a team that this person did not touch.
  const changes = teamHosts
    .filter((row) => hostFor(row).trim() !== row.host)
    .map((row) => ({ teamId: row.teamId, host: hostFor(row).trim() }));

  const objectToAxiosParams = (changedHosts) => ({
    url: "/api/dokku/hosts",
    method: "PUT",
    params: { courseId },
    data: changedHosts,
  });

  // The response is the whole list as it now stands. Showing it at once,
  // rather than waiting for the refetch, keeps the fields from going back to
  // the old hosts for a moment when the edits are cleared.
  const onSuccess = (savedTeamHosts) => {
    queryClient.setQueryData([queryKey], savedTeamHosts);
    setEdits({});
    toast("Dokku hosts saved.");
  };

  const onError = (error) => {
    toast(dokkuErrorMessage(error));
  };

  // A full app host is made from the dokku host of the team, so the Set
  // ADMIN_EMAILS card is told to load its list again as well.
  const mutation = useBackendMutation(
    objectToAxiosParams,
    { onSuccess, onError },
    [queryKey, dokkuAdminEmailsQueryKey(courseId)],
  );

  const onSubmit = (event) => {
    event.preventDefault();
    mutation.mutate(changes);
  };

  const tableId = `${testIdPrefix}-dokku-hosts-table`;

  return (
    <CollapsibleCard
      title="Set Dokku Hosts"
      className="mt-3"
      testId={`${testIdPrefix}-dokku-hosts-card`}
    >
      <Card.Text data-testid={`${testIdPrefix}-dokku-hosts-text`}>
        Enter the dokku host of each team of this course, for example{" "}
        <code>dokku-07.cs.ucsb.edu</code>, then save. Leave the field blank for
        a team that has no dokku host. Teams are added on the Teams tab.
      </Card.Text>
      <Form onSubmit={onSubmit}>
        <table
          className="table table-striped table-bordered"
          data-testid={tableId}
        >
          <thead>
            <tr>
              <th data-testid={`${tableId}-header-teamName`}>Team</th>
              <th data-testid={`${tableId}-header-host`}>Dokku Host</th>
            </tr>
          </thead>
          <tbody>
            {teamHosts.map((row, index) => (
              <tr key={row.teamId} data-testid={`${tableId}-row-${index}`}>
                <td data-testid={`${tableId}-cell-row-${index}-col-teamName`}>
                  {row.teamName}
                </td>
                <td>
                  <Form.Control
                    type="text"
                    aria-label={`Dokku host for team ${row.teamName}`}
                    value={hostFor(row)}
                    onChange={(event) =>
                      setEdits({
                        ...edits,
                        [row.teamId]: event.target.value,
                      })
                    }
                    data-testid={`${tableId}-cell-row-${index}-col-host-input`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Button
          type="submit"
          disabled={changes.length === 0}
          data-testid={`${testIdPrefix}-dokku-hosts-submit`}
        >
          Save Dokku Hosts
        </Button>
      </Form>
    </CollapsibleCard>
  );
}

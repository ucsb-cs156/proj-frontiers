import React from "react";
import { Button, Card } from "react-bootstrap";
import { Link } from "react-router";

import CiStatus from "main/components/TeamProjects/CiStatus";
import OurTable from "main/components/OurTable";
import { useBackend } from "main/utils/useBackend";
import {
  teamProjectErrorMessage,
  teamsTabLink,
} from "main/utils/teamProjectsUtils";

// How long the statistics are kept before they are asked of GitHub again, in
// milliseconds; Refresh asks again at once.
const STALE_TIME = 5 * 60 * 1000;

// A statistic of a repository that GitHub did not give.
function NotAvailable() {
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="visually-hidden">Not available</span>
    </>
  );
}

// Statistics from GitHub about team projects' repositories, as the backend
// gives them for the Team Project Dashboard: one row per team project, with
// ciStatus, openPullRequests, mergedPullRequests, teamCodeReviews, points, and
// error for a repository that GitHub did not give.
//
// GitHub is only asked while `enabled` (e.g. while the card showing this is
// open), and the answer is kept for STALE_TIME, so that showing it again does
// not ask again; Refresh does.
//
// queryKey, url, params: the query, and the GET request that answers it.
// showTeam: whether there is a Team column, linking to the team on the Teams
// tab.
// introText: shown above the table, if given.
// emptyText: shown instead of the table when there are no team projects.
export default function TeamProjectStats({
  queryKey,
  url,
  params,
  enabled,
  showTeam = false,
  introText,
  emptyText,
  testIdPrefix = "TeamProjectStats",
}) {
  const {
    data: rows,
    error,
    isFetching,
    refetch,
  } = useBackend(
    queryKey,
    // Stryker disable next-line StringLiteral : GET and empty string are equivalent
    { method: "GET", url, params },
    // No initial data: with it, the query would count as fresh and would not
    // ask the backend when it is enabled.
    undefined,
    true,
    {
      enabled,
      staleTime: STALE_TIME,
      refetchOnWindowFocus: false,
      retry: false,
    },
  );

  const statistic = (accessorKey, header) => ({
    header,
    accessorKey,
    id: accessorKey,
    cell: ({ row, getValue }) =>
      row.original.error ? <NotAvailable /> : getValue(),
  });

  // Team and repository names are kept on one line; otherwise a narrow column
  // breaks names like s26-01 at the hyphen.
  const teamColumn = {
    header: "Team",
    accessorKey: "teamName",
    id: "teamName",
    cell: ({ row }) => (
      <Link
        to={teamsTabLink(row.original.teamId)}
        className="text-nowrap"
        data-testid={`${testIdPrefix}-table-cell-row-${row.index}-col-teamName-link`}
      >
        {row.original.teamName}
      </Link>
    ),
  };

  const columns = [
    ...(showTeam ? [teamColumn] : []),
    {
      header: "Repo",
      accessorKey: "repoName",
      id: "repoName",
      cell: ({ row }) => (
        <a
          href={row.original.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-nowrap"
          data-testid={`${testIdPrefix}-table-cell-row-${row.index}-col-repoName-link`}
        >
          {row.original.repoName}
        </a>
      ),
    },
    {
      header: "Main branch CI/CD status",
      accessorKey: "ciStatus",
      id: "ciStatus",
      cell: ({ row }) =>
        row.original.error ? (
          <span
            className="text-danger"
            data-testid={`${testIdPrefix}-table-cell-row-${row.index}-col-ciStatus-error`}
          >
            {row.original.error}
          </span>
        ) : (
          <CiStatus
            ciStatus={row.original.ciStatus}
            testId={`${testIdPrefix}-table-cell-row-${row.index}-col-ciStatus-status`}
          />
        ),
    },
    statistic("openPullRequests", "Open PRs"),
    statistic("mergedPullRequests", "Merged PRs"),
    statistic("teamCodeReviews", "Team code reviews"),
    statistic("points", "Points"),
  ];

  const refreshButton = (
    <Button
      variant="outline-primary"
      size="sm"
      className="mb-3"
      onClick={() => refetch()}
      disabled={isFetching}
      data-testid={`${testIdPrefix}-refresh-button`}
    >
      {isFetching ? "Refreshing..." : "Refresh"}
    </Button>
  );

  if (error) {
    return (
      <>
        <Card.Text
          className="text-danger"
          data-testid={`${testIdPrefix}-error`}
        >
          Could not get the statistics from GitHub:{" "}
          {teamProjectErrorMessage(error)}
        </Card.Text>
        {refreshButton}
      </>
    );
  }
  if (rows === undefined) {
    return (
      <Card.Text data-testid={`${testIdPrefix}-loading`}>
        Getting the statistics from GitHub...
      </Card.Text>
    );
  }
  if (rows.length === 0) {
    return (
      <Card.Text data-testid={`${testIdPrefix}-empty`}>{emptyText}</Card.Text>
    );
  }
  return (
    <>
      {introText && (
        <Card.Text data-testid={`${testIdPrefix}-text`}>{introText}</Card.Text>
      )}
      {refreshButton}
      <OurTable
        data={rows}
        columns={columns}
        testid={`${testIdPrefix}-table`}
      />
    </>
  );
}

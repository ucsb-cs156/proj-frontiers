import React from "react";
import { Button, Card } from "react-bootstrap";
import { GoDash, GoPlus } from "react-icons/go";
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
// error for a repository that GitHub did not give; and members, the members of
// the team, each with githubLogin, firstName, currentUser, and their own
// openPullRequests, mergedPullRequests, codeReviews and points, which are null
// when not known.
//
// GitHub is only asked while `enabled` (e.g. while the card showing this is
// open), and the answer is kept for STALE_TIME, so that showing it again does
// not ask again; Refresh does.
//
// queryKey, url, params: the query, and the GET request that answers it.
// showTeam: whether there is a Team column, linking to the team on the Teams
// tab.
// showMembers: whether each row has a + button that shows the members' rows
// under it: their GitHub login in the Team column and their given name in the
// Repo column, or, with no Team column, both in the Repo column; and their own
// numbers. The current user's row says "(me)" after their name, and stands out
// with a background color and a heavy dark border.
// introText: shown above the table, if given.
// emptyText: shown instead of the table when there are no team projects.
export default function TeamProjectStats({
  queryKey,
  url,
  params,
  enabled,
  showTeam = false,
  showMembers = false,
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

  // A row nested under a team project's row is one of the team's members.
  const isMember = (row) => row.depth > 0;

  // A team project's number is in accessorKey, and a member's own number in
  // memberKey; a member's is null when it is not known, and is left blank.
  const statistic = (accessorKey, header, memberKey = accessorKey) => ({
    header,
    accessorFn: (data) => data[accessorKey] ?? data[memberKey],
    id: accessorKey,
    cell: ({ row, getValue }) =>
      row.original.error ? <NotAvailable /> : getValue(),
  });

  const membersColumn = {
    header: () => <span className="visually-hidden">Members</span>,
    id: "members",
    cell: ({ row }) =>
      row.getCanExpand() && (
        <Button
          variant="outline-secondary"
          size="sm"
          className="py-0 px-1"
          onClick={row.getToggleExpandedHandler()}
          aria-expanded={row.getIsExpanded()}
          aria-label={`Members of ${row.original.teamName} on ${row.original.repoName}`}
          data-testid={`${testIdPrefix}-table-cell-row-${row.id}-col-members-button`}
        >
          {row.getIsExpanded() ? (
            <GoDash aria-hidden="true" />
          ) : (
            <GoPlus aria-hidden="true" />
          )}
        </Button>
      ),
  };

  // A member's GitHub login, or that they have none.
  const githubLogin = (row, columnId, className) => (
    <span
      className={className}
      data-testid={`${testIdPrefix}-table-cell-row-${row.id}-col-${columnId}-githubLogin`}
    >
      {row.original.githubLogin ?? (
        <span className="text-muted">No GitHub account</span>
      )}
    </span>
  );

  // A member's given name, with "(me)" after the current user's.
  const memberName = (row, className) => (
    <span
      className={className}
      data-testid={`${testIdPrefix}-table-cell-row-${row.id}-col-repoName-name`}
    >
      {row.original.firstName}
      {row.original.currentUser && " (me)"}
    </span>
  );

  // The current user's row stands out in more ways than color: it says
  // "(me)", has a heavy dark border, and is marked for screen readers.
  const rowProps = (row) =>
    row.original.currentUser
      ? {
          className: "table-info border border-3 border-dark",
          "aria-current": "true",
        }
      : {};

  // Team and repository names are kept on one line; otherwise a narrow column
  // breaks names like s26-01 at the hyphen.
  const teamColumn = {
    header: "Team",
    accessorKey: "teamName",
    id: "teamName",
    cell: ({ row }) =>
      isMember(row) ? (
        githubLogin(row, "teamName", "ms-3 text-nowrap")
      ) : (
        <Link
          to={teamsTabLink(row.original.teamId)}
          className="text-nowrap"
          data-testid={`${testIdPrefix}-table-cell-row-${row.id}-col-teamName-link`}
        >
          {row.original.teamName}
        </Link>
      ),
  };

  // A member's row, with no Team column: their name, then their GitHub login.
  const memberWithoutTeamColumn = (row) => (
    <>
      {memberName(row, "ms-3")}
      {githubLogin(row, "repoName", "ms-2 text-muted text-nowrap")}
    </>
  );

  const columns = [
    ...(showMembers ? [membersColumn] : []),
    ...(showTeam ? [teamColumn] : []),
    {
      header: "Repo",
      accessorKey: "repoName",
      id: "repoName",
      cell: ({ row }) => {
        if (isMember(row)) {
          return showTeam
            ? memberName(row, undefined)
            : memberWithoutTeamColumn(row);
        }
        return (
          <a
            href={row.original.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-nowrap"
            data-testid={`${testIdPrefix}-table-cell-row-${row.id}-col-repoName-link`}
          >
            {row.original.repoName}
          </a>
        );
      },
    },
    {
      header: "Main branch CI/CD status",
      accessorKey: "ciStatus",
      id: "ciStatus",
      cell: ({ row }) => {
        if (isMember(row)) {
          return null;
        }
        return row.original.error ? (
          <span
            className="text-danger"
            data-testid={`${testIdPrefix}-table-cell-row-${row.id}-col-ciStatus-error`}
          >
            {row.original.error}
          </span>
        ) : (
          <CiStatus
            ciStatus={row.original.ciStatus}
            testId={`${testIdPrefix}-table-cell-row-${row.id}-col-ciStatus-status`}
          />
        );
      },
    },
    statistic("openPullRequests", "Open PRs"),
    statistic("mergedPullRequests", "Merged PRs"),
    statistic("teamCodeReviews", "Team code reviews", "codeReviews"),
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
        getSubRows={showMembers ? (row) => row.members : undefined}
        getRowProps={rowProps}
        testid={`${testIdPrefix}-table`}
      />
    </>
  );
}

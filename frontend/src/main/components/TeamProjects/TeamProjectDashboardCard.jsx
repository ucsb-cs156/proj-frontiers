import React, { useState } from "react";
import { Button, Card } from "react-bootstrap";
import { GoCheckCircleFill, GoDotFill, GoXCircleFill } from "react-icons/go";
import { Link } from "react-router";

import CollapsibleCard from "main/components/Common/CollapsibleCard";
import OurTable from "main/components/OurTable";
import { getStoredOpen } from "main/utils/collapsibleCardUtils";
import { useBackend } from "main/utils/useBackend";
import {
  teamProjectDashboardCardStorageKey,
  teamProjectDashboardQueryKey,
  teamProjectErrorMessage,
  teamsTabLink,
} from "main/utils/teamProjectsUtils";

// How long the statistics are kept before they are asked of GitHub again, in
// milliseconds; Refresh asks again at once.
export const DASHBOARD_STALE_TIME = 5 * 60 * 1000;

// GitHub's icons and colors for the state of a commit's checks. The icon is
// decoration; what it means is in text that screen readers read.
const CI_STATUS = {
  SUCCESS: { Icon: GoCheckCircleFill, color: "#1a7f37", label: "Success" },
  FAILURE: { Icon: GoXCircleFill, color: "#d1242f", label: "Failed" },
  PENDING: { Icon: GoDotFill, color: "#9a6700", label: "Pending" },
};

function CiStatus({ ciStatus, testId }) {
  const status = CI_STATUS[ciStatus];
  if (!status) {
    return (
      <span className="text-muted" data-testid={testId}>
        No checks
      </span>
    );
  }
  const { Icon, color, label } = status;
  return (
    <span data-testid={testId}>
      <Icon aria-hidden="true" color={color} size={18} />
      <span className="visually-hidden">{label}</span>
    </span>
  );
}

// A statistic of a repository that GitHub did not give.
function NotAvailable() {
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="visually-hidden">Not available</span>
    </>
  );
}

// The Team Project Dashboard card of the instructor and staff Team Projects
// tab: for each team project, statistics about its repository from GitHub.
// Like the other cards of the tab, it starts out closed and remembers whether
// it was left open. GitHub is only asked once the card is open, and the
// answer is kept for DASHBOARD_STALE_TIME, so that opening the tab again does
// not ask again; Refresh does.
export default function TeamProjectDashboardCard({
  courseId,
  testIdPrefix = "TeamProjectDashboardCard",
}) {
  const storageKey = teamProjectDashboardCardStorageKey(courseId);
  const [open, setOpen] = useState(() => getStoredOpen(storageKey, false));

  const {
    data: rows,
    error,
    isFetching,
    refetch,
  } = useBackend(
    teamProjectDashboardQueryKey(courseId),
    // Stryker disable next-line StringLiteral : GET and empty string are equivalent
    { method: "GET", url: "/api/teamprojects/dashboard", params: { courseId } },
    // No initial data: with it, the query would count as fresh and would not
    // ask the backend when the card is opened.
    undefined,
    true,
    {
      enabled: open,
      staleTime: DASHBOARD_STALE_TIME,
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
  const columns = [
    {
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
    },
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

  let content;
  if (error) {
    content = (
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
  } else if (rows === undefined) {
    content = (
      <Card.Text data-testid={`${testIdPrefix}-loading`}>
        Getting the statistics from GitHub...
      </Card.Text>
    );
  } else if (rows.length === 0) {
    content = (
      <Card.Text data-testid={`${testIdPrefix}-empty`}>
        No Team Projects exist yet; use the Set up Team Projects tab below if
        you want to set some up
      </Card.Text>
    );
  } else {
    content = (
      <>
        <Card.Text data-testid={`${testIdPrefix}-text`}>
          Statistics about each team project&apos;s repository, from GitHub.
          Points are the sum of the labels, colored #FBCA04 and named with a
          whole number, on merged pull requests. Click a team to see its members
          on the Teams tab.
        </Card.Text>
        {refreshButton}
        <OurTable
          data={rows}
          columns={columns}
          testid={`${testIdPrefix}-table`}
        />
      </>
    );
  }

  return (
    <CollapsibleCard
      title="Team Project Dashboard"
      className="mt-3"
      defaultOpen={false}
      storageKey={storageKey}
      onOpenChange={setOpen}
      testId={`${testIdPrefix}-card`}
    >
      {content}
    </CollapsibleCard>
  );
}

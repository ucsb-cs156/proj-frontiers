import React from "react";
import { GoCheckCircleFill, GoDotFill, GoXCircleFill } from "react-icons/go";

// GitHub's icons and colors for the state of a commit's checks. The icon is
// decoration; what it means is in text that screen readers read.
const CI_STATUS = {
  SUCCESS: { Icon: GoCheckCircleFill, color: "#1a7f37", label: "Success" },
  FAILURE: { Icon: GoXCircleFill, color: "#d1242f", label: "Failed" },
  PENDING: { Icon: GoDotFill, color: "#9a6700", label: "Pending" },
};

// The CI status of a repository's default branch, as the backend gives it:
// SUCCESS, FAILURE, PENDING, or NONE when there are no checks.
export default function CiStatus({ ciStatus, testId }) {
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

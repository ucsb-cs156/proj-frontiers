import React, { useState } from "react";
import { toast } from "react-toastify";

import OurTable, { ButtonColumn } from "main/components/OurTable";
import ConfirmationModal from "main/components/Common/ConfirmationModal";
import { useBackendMutation } from "main/utils/useBackend";
import { teamProjectsQueryKey } from "main/utils/teamProjectsUtils";

// teamProjects: the team projects to show, as { id, teamId, teamName,
// repoName, repoUrl }. Clicking the Team or Repository header sorts by it.
export default function TeamProjectsTable({
  teamProjects,
  courseId,
  testIdPrefix = "TeamProjectsTable",
}) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteProject, setDeleteProject] = useState(null);

  const deleteMutation = useBackendMutation(
    (project) => ({
      url: "/api/teamprojects",
      method: "DELETE",
      params: { courseId: courseId, id: project.id },
    }),
    { onSuccess: () => toast("Team project deleted.") },
    [teamProjectsQueryKey(courseId)],
  );

  const deleteCallback = (cell) => {
    setDeleteProject(cell.row.original);
    setShowDeleteModal(true);
  };

  const columns = [
    {
      header: "Team",
      accessorKey: "teamName",
      id: "teamName",
    },
    {
      header: "Repository",
      accessorKey: "repoName",
      id: "repoName",
      cell: ({ row }) => (
        <a
          href={row.original.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`${testIdPrefix}-cell-row-${row.index}-col-repoName-link`}
        >
          {row.original.repoName}
        </a>
      ),
    },
    ButtonColumn("Delete", "danger", deleteCallback, testIdPrefix),
  ];

  return (
    <>
      <ConfirmationModal
        showModal={showDeleteModal}
        setShowModal={setShowDeleteModal}
        onYes={() => deleteMutation.mutate(deleteProject)}
      >
        <span data-testid={`${testIdPrefix}-delete-confirmation-message`}>
          Are you sure you want to remove the repository{" "}
          {deleteProject?.repoName} from the projects of team{" "}
          {deleteProject?.teamName}? The repository itself is not changed.
        </span>
      </ConfirmationModal>
      <OurTable data={teamProjects} columns={columns} testid={testIdPrefix} />
    </>
  );
}

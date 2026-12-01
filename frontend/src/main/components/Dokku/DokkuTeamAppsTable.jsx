import React, { useState } from "react";
import { Button, Form } from "react-bootstrap";
import Modal from "react-bootstrap/Modal";
import { toast } from "react-toastify";

import ConfirmationModal from "main/components/Common/ConfirmationModal";
import DokkuTeamAppsForm from "main/components/Dokku/DokkuTeamAppsForm";
import { useBackendMutation } from "main/utils/useBackend";
import {
  DOKKU_ADMIN_EMAILS_OPTIONS,
  dokkuAdminEmailsQueryKey,
  dokkuTeamAppsQueryKey,
  onDokkuTeamAppMutationError,
} from "main/utils/dokkuUtils";

// teamApps: the dokku team apps to show, as { id, teamId, teamName, appName,
// adminEmails }. teams: the teams of the course, as { teamId, teamName }, for
// the Team dropdown of the edit form.
//
// This is a plain table rather than an OurTable because of the ADMIN_EMAILS
// dropdown in each row: OurTable builds its cells again on every render, which
// would close a dropdown that is open while another row is being saved.
export default function DokkuTeamAppsTable({
  teamApps,
  teams,
  courseId,
  testIdPrefix = "DokkuTeamAppsTable",
}) {
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTeamApp, setEditTeamApp] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTeamApp, setDeleteTeamApp] = useState(null);

  const queryKey = dokkuTeamAppsQueryKey(courseId);
  // The Set ADMIN_EMAILS card lists these apps too, so it is told to load its
  // list again whenever an app is changed or deleted here.
  const queryKeysToRefresh = [queryKey, dokkuAdminEmailsQueryKey(courseId)];

  const teamAppToAxiosParamsPut = (teamApp) => ({
    url: "/api/dokku/teamapps",
    method: "PUT",
    params: {
      courseId: courseId,
      id: teamApp.id,
      teamId: teamApp.teamId,
      appName: teamApp.appName,
      adminEmails: teamApp.adminEmails,
    },
  });

  const teamAppToAxiosParamsDelete = (teamApp) => ({
    url: "/api/dokku/teamapps",
    method: "DELETE",
    params: {
      courseId: courseId,
      id: teamApp.id,
    },
  });

  const onEditSuccess = () => {
    toast("Dokku team app updated successfully.");
    setShowEditModal(false);
  };

  const onAdminEmailsSuccess = (savedTeamApp) => {
    toast(
      `ADMIN_EMAILS for ${savedTeamApp.appName} (${savedTeamApp.teamName}) updated.`,
    );
  };

  const onDeleteSuccess = () => {
    toast("Dokku team app deleted successfully.");
  };

  const editMutation = useBackendMutation(
    teamAppToAxiosParamsPut,
    { onSuccess: onEditSuccess, onError: onDokkuTeamAppMutationError },
    queryKeysToRefresh,
  );

  // Choosing a value in a row's ADMIN_EMAILS dropdown saves it right away
  const adminEmailsMutation = useBackendMutation(
    teamAppToAxiosParamsPut,
    { onSuccess: onAdminEmailsSuccess, onError: onDokkuTeamAppMutationError },
    queryKeysToRefresh,
  );

  const deleteMutation = useBackendMutation(
    teamAppToAxiosParamsDelete,
    { onSuccess: onDeleteSuccess },
    queryKeysToRefresh,
  );

  const openEditModal = (teamApp) => {
    setEditTeamApp(teamApp);
    setShowEditModal(true);
  };

  const openDeleteModal = (teamApp) => {
    setDeleteTeamApp(teamApp);
    setShowDeleteModal(true);
  };

  const submitEditForm = (data) => {
    editMutation.mutate(data);
  };

  const confirmDelete = () => {
    deleteMutation.mutate(deleteTeamApp);
  };

  return (
    <>
      <Modal
        show={showEditModal}
        onHide={() => setShowEditModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-edit-modal`}
      >
        <Modal.Header closeButton>
          <Modal.Title>Edit Dokku Team App</Modal.Title>
        </Modal.Header>
        <Modal.Body data-testid={`${testIdPrefix}-edit-modal-body`}>
          <DokkuTeamAppsForm
            initialContents={editTeamApp}
            teams={teams}
            submitAction={submitEditForm}
            buttonLabel="Update"
          />
        </Modal.Body>
      </Modal>
      <ConfirmationModal
        showModal={showDeleteModal}
        setShowModal={setShowDeleteModal}
        onYes={confirmDelete}
      >
        <span data-testid={`${testIdPrefix}-delete-confirmation-message`}>
          Are you sure you want to delete the dokku app {deleteTeamApp?.appName}{" "}
          of team {deleteTeamApp?.teamName}?
        </span>
      </ConfirmationModal>
      <table
        className="table table-striped table-bordered"
        data-testid={testIdPrefix}
      >
        <thead>
          <tr>
            <th data-testid={`${testIdPrefix}-header-teamName`}>Team</th>
            <th data-testid={`${testIdPrefix}-header-appName`}>Dokku App</th>
            <th data-testid={`${testIdPrefix}-header-adminEmails`}>
              ADMIN_EMAILS
            </th>
            <th data-testid={`${testIdPrefix}-header-Edit`}>Edit</th>
            <th data-testid={`${testIdPrefix}-header-Delete`}>Delete</th>
          </tr>
        </thead>
        <tbody>
          {teamApps.map((teamApp, index) => {
            const cellId = `${testIdPrefix}-cell-row-${index}-col`;
            return (
              <tr key={teamApp.id} data-testid={`${testIdPrefix}-row-${index}`}>
                <td data-testid={`${cellId}-teamName`}>{teamApp.teamName}</td>
                <td data-testid={`${cellId}-appName`}>{teamApp.appName}</td>
                <td>
                  <Form.Select
                    aria-label={`ADMIN_EMAILS for ${teamApp.appName} (${teamApp.teamName})`}
                    value={teamApp.adminEmails}
                    onChange={(event) =>
                      adminEmailsMutation.mutate({
                        ...teamApp,
                        adminEmails: event.target.value,
                      })
                    }
                    data-testid={`${cellId}-adminEmails-select`}
                  >
                    {DOKKU_ADMIN_EMAILS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Form.Select>
                </td>
                <td>
                  <Button
                    variant="primary"
                    onClick={() => openEditModal(teamApp)}
                    data-testid={`${cellId}-Edit-button`}
                  >
                    Edit
                  </Button>
                </td>
                <td>
                  <Button
                    variant="danger"
                    onClick={() => openDeleteModal(teamApp)}
                    data-testid={`${cellId}-Delete-button`}
                  >
                    Delete
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

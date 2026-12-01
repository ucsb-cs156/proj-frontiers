import React, { useState } from "react";
import { Button, Card, Col, Row } from "react-bootstrap";
import Modal from "react-bootstrap/Modal";
import { toast } from "react-toastify";

import CollapsibleCard from "main/components/Common/CollapsibleCard";
import { useBackend, useBackendMutation } from "main/utils/useBackend";
import DokkuTeamAppsCSVUploadForm from "main/components/Dokku/DokkuTeamAppsCSVUploadForm";
import DokkuTeamAppsForm from "main/components/Dokku/DokkuTeamAppsForm";
import DokkuTeamAppsTable from "main/components/Dokku/DokkuTeamAppsTable";
import {
  dokkuAdminEmailsQueryKey,
  dokkuTeamAppsCsvUrl,
  dokkuTeamAppsQueryKey,
  dokkuTeamHostsQueryKey,
  onDokkuTeamAppMutationError,
} from "main/utils/dokkuUtils";

export default function DokkuTeamAppsCard({
  courseId,
  testIdPrefix = "DokkuTeamAppsCard",
}) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  // The result of the last CSV upload is kept while its modal closes, so that
  // the modal does not empty out as it fades away.
  const [csvResult, setCsvResult] = useState(null);
  const [showCsvResultModal, setShowCsvResultModal] = useState(false);

  const queryKey = dokkuTeamAppsQueryKey(courseId);
  // The Set ADMIN_EMAILS card lists these apps too, so it is told to load its
  // list again whenever an app is created or uploaded here.
  const queryKeysToRefresh = [queryKey, dokkuAdminEmailsQueryKey(courseId)];

  const { data: teamApps } = useBackend(
    [queryKey],
    // Stryker disable next-line StringLiteral : GET and empty string are equivalent
    { method: "GET", url: "/api/dokku/teamapps", params: { courseId } },
    [],
    true,
  );

  // The teams of the course, for the Team dropdown of the create and edit
  // forms. The dokku hosts list has one row per team, and is already loaded
  // (under the same query key) by the Set Dokku Hosts card.
  const { data: teams } = useBackend(
    [dokkuTeamHostsQueryKey(courseId)],
    // Stryker disable next-line StringLiteral : GET and empty string are equivalent
    { method: "GET", url: "/api/dokku/hosts", params: { courseId } },
    [],
    true,
  );

  const downloadCsv = () => {
    window.open(dokkuTeamAppsCsvUrl(courseId), "_blank");
  };

  const objectToAxiosParamsPost = (teamApp) => ({
    url: "/api/dokku/teamapps",
    method: "POST",
    params: {
      courseId: courseId,
      teamId: teamApp.teamId,
      appName: teamApp.appName,
      adminEmails: teamApp.adminEmails,
    },
  });

  const onCreateSuccess = () => {
    toast("Dokku team app successfully created.");
    setShowCreateModal(false);
  };

  const createMutation = useBackendMutation(
    objectToAxiosParamsPost,
    { onSuccess: onCreateSuccess, onError: onDokkuTeamAppMutationError },
    queryKeysToRefresh,
  );

  const handleCreateSubmit = (teamApp) => {
    createMutation.mutate(teamApp);
  };

  const objectToAxiosParamsCsv = (formData) => {
    const data = new FormData();
    data.append("file", formData.upload[0]);
    return {
      url: "/api/dokku/teamapps/upload/csv",
      method: "POST",
      params: { courseId: courseId },
      data: data,
    };
  };

  const onCsvSuccess = (result) => {
    setShowCsvModal(false);
    setCsvResult(result);
    setShowCsvResultModal(true);
  };

  // A 400 means that the file itself was not acceptable (it was empty, or its
  // first line was not the expected header); rows that could not be used are
  // instead listed in the result of a successful upload.
  const onCsvError = (error) => {
    if (error.response?.status === 400) {
      toast(
        "The file was not uploaded. It must be a CSV file whose first line is team,app,admin_emails",
      );
    } else {
      toast(`${error}`);
    }
  };

  const csvMutation = useBackendMutation(
    objectToAxiosParamsCsv,
    { onSuccess: onCsvSuccess, onError: onCsvError },
    queryKeysToRefresh,
  );

  const handleCsvSubmit = (formData) => {
    csvMutation.mutate(formData);
  };

  return (
    <CollapsibleCard
      title="Set Dokku Team Apps"
      className="mt-3"
      testId={`${testIdPrefix}-dokku-team-apps-card`}
    >
      <Modal
        show={showCreateModal}
        onHide={() => setShowCreateModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-create-dokku-team-app-modal`}
      >
        <Modal.Header closeButton>
          <Modal.Title>Create Dokku Team App</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <DokkuTeamAppsForm teams={teams} submitAction={handleCreateSubmit} />
        </Modal.Body>
      </Modal>
      <Modal
        show={showCsvModal}
        onHide={() => setShowCsvModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-dokku-team-apps-csv-modal`}
      >
        <Modal.Header closeButton>
          <Modal.Title>Upload Dokku Team Apps CSV</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <DokkuTeamAppsCSVUploadForm submitAction={handleCsvSubmit} />
        </Modal.Body>
      </Modal>
      <Modal
        show={showCsvResultModal}
        onHide={() => setShowCsvResultModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-dokku-team-apps-csv-result-modal`}
      >
        <Modal.Header closeButton>
          <Modal.Title>Dokku Team Apps CSV Uploaded</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p data-testid={`${testIdPrefix}-dokku-team-apps-csv-result-counts`}>
            Created: {csvResult?.created}, updated: {csvResult?.updated},
            unchanged: {csvResult?.unchanged}.
          </p>
          {csvResult?.rejected.length > 0 && (
            <div
              data-testid={`${testIdPrefix}-dokku-team-apps-csv-result-rejected`}
            >
              <p className="text-danger">These rows were not uploaded:</p>
              <ul>
                {csvResult.rejected.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </div>
          )}
        </Modal.Body>
      </Modal>

      <Card.Text data-testid={`${testIdPrefix}-dokku-team-apps-text`}>
        Each row is a dokku app that belongs to a team; a team can have any
        number of apps. ADMIN_EMAILS records whose emails belong in the
        app&apos;s <code>ADMIN_EMAILS</code> config variable: None, Staff,
        Team+Staff, or All. Choosing a value in the table saves it at once.
      </Card.Text>
      <Card.Text data-testid={`${testIdPrefix}-dokku-team-apps-csv-text`}>
        Upload CSV adds or updates apps from a CSV file whose first line is{" "}
        <code>team,app,admin_emails</code>, where <code>admin_emails</code> is{" "}
        <code>None</code>, <code>Staff</code>, <code>Team+Staff</code> or{" "}
        <code>All</code>. Apps that are not in the file are left as they are.
        Download CSV gives this table in the same format.
      </Card.Text>
      <Row sm={4} className="g-3 mb-3">
        <Col>
          <Button
            onClick={() => setShowCreateModal(true)}
            data-testid={`${testIdPrefix}-create-dokku-team-app-button`}
            className="w-100"
          >
            Create Team App
          </Button>
        </Col>
        <Col>
          <Button
            onClick={() => setShowCsvModal(true)}
            data-testid={`${testIdPrefix}-dokku-team-apps-csv-upload-button`}
            className="w-100"
          >
            Upload CSV
          </Button>
        </Col>
        <Col>
          <Button
            onClick={downloadCsv}
            data-testid={`${testIdPrefix}-dokku-team-apps-csv-download-button`}
            className="w-100"
          >
            Download CSV
          </Button>
        </Col>
      </Row>
      <Row>
        <DokkuTeamAppsTable
          teamApps={teamApps}
          teams={teams}
          courseId={courseId}
          testIdPrefix={`${testIdPrefix}-dokku-team-apps-table`}
        />
      </Row>
    </CollapsibleCard>
  );
}

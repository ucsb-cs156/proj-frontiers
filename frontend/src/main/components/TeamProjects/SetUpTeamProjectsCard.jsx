import React, { useState } from "react";
import { Button, Card, Col, Form, Row } from "react-bootstrap";
import Modal from "react-bootstrap/Modal";
import { toast } from "react-toastify";

import CollapsibleCard from "main/components/Common/CollapsibleCard";
import TeamProjectForm from "main/components/TeamProjects/TeamProjectForm";
import TeamProjectsCSVUploadForm from "main/components/TeamProjects/TeamProjectsCSVUploadForm";
import TeamProjectsTable from "main/components/TeamProjects/TeamProjectsTable";
import { useBackend, useBackendMutation } from "main/utils/useBackend";
import {
  courseTeamsQueryKey,
  filterTeamProjects,
  onTeamProjectMutationError,
  setUpTeamProjectsCardStorageKey,
  teamProjectErrorMessage,
  teamProjectsCsvUrl,
  teamProjectsQueryKey,
} from "main/utils/teamProjectsUtils";

// The Set up Team Projects card of the instructor and staff Team Projects tab:
// create a team project (a team and a repository it works on), list them with
// a search box, delete them, upload or download them as CSV, and refresh the
// repo cache (the organization's repositories, as Frontiers last saw them).
export default function SetUpTeamProjectsCard({
  courseId,
  testIdPrefix = "SetUpTeamProjectsCard",
}) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  // The result of the last CSV upload is kept while its modal closes, so that
  // the modal does not empty out as it fades away.
  const [csvResult, setCsvResult] = useState(null);
  const [showCsvResultModal, setShowCsvResultModal] = useState(false);
  const [search, setSearch] = useState("");

  const queryKey = teamProjectsQueryKey(courseId);

  const { data: teamProjects } = useBackend(
    [queryKey],
    // Stryker disable next-line StringLiteral : GET and empty string are equivalent
    { method: "GET", url: "/api/teamprojects", params: { courseId } },
    [],
    true,
  );

  const { data: teams } = useBackend(
    [courseTeamsQueryKey(courseId)],
    // Stryker disable next-line StringLiteral : GET and empty string are equivalent
    { method: "GET", url: courseTeamsQueryKey(courseId) },
    [],
    true,
  );

  const createMutation = useBackendMutation(
    (teamProject) => ({
      url: "/api/teamprojects",
      method: "POST",
      params: {
        courseId: courseId,
        teamId: teamProject.teamId,
        repoName: teamProject.repoName,
      },
    }),
    {
      onSuccess: (created) => {
        toast(
          `Repository ${created.repoName} is now a project of team ${created.teamName}.`,
        );
        setShowCreateModal(false);
      },
      onError: onTeamProjectMutationError,
    },
    [queryKey],
  );

  const csvMutation = useBackendMutation(
    (formData) => {
      const data = new FormData();
      data.append("file", formData.upload[0]);
      return {
        url: "/api/teamprojects/upload/csv",
        method: "POST",
        params: { courseId: courseId },
        data: data,
      };
    },
    {
      onSuccess: (result) => {
        setShowCsvModal(false);
        setCsvResult(result);
        setShowCsvResultModal(true);
      },
      // A 400 means that the file itself was not acceptable (it was empty, or
      // its first line was not the expected header); rows that could not be
      // used are instead listed in the result of a successful upload.
      onError: (error) => {
        if (error.response?.status === 400) {
          toast(
            "The file was not uploaded. It must be a CSV file whose first line is team,repo",
          );
        } else {
          toast(teamProjectErrorMessage(error));
        }
      },
    },
    [queryKey],
  );

  // Launches a job; no query shows the repo cache yet, so none is refreshed.
  const refreshRepoCacheMutation = useBackendMutation(
    () => ({
      url: "/api/repocache/refresh",
      method: "POST",
      params: { courseId: courseId },
    }),
    {
      onSuccess: (job) => {
        toast(
          `Refreshing the repo cache (job ${job.id}). It may take a minute.`,
        );
      },
      onError: (error) => toast(teamProjectErrorMessage(error)),
    },
  );

  const visibleProjects = filterTeamProjects(teamProjects, search);

  return (
    <CollapsibleCard
      title="Set up Team Projects"
      className="mt-3"
      defaultOpen={false}
      storageKey={setUpTeamProjectsCardStorageKey(courseId)}
      testId={`${testIdPrefix}-card`}
    >
      <Modal
        show={showCreateModal}
        onHide={() => setShowCreateModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-create-modal`}
      >
        <Modal.Header closeButton>
          <Modal.Title>Create Team Project</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <TeamProjectForm
            teams={teams}
            courseId={courseId}
            submitAction={(teamProject) => createMutation.mutate(teamProject)}
          />
        </Modal.Body>
      </Modal>
      <Modal
        show={showCsvModal}
        onHide={() => setShowCsvModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-csv-modal`}
      >
        <Modal.Header closeButton>
          <Modal.Title>Upload Team Projects CSV</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <TeamProjectsCSVUploadForm
            submitAction={(formData) => csvMutation.mutate(formData)}
          />
        </Modal.Body>
      </Modal>
      <Modal
        show={showCsvResultModal}
        onHide={() => setShowCsvResultModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-csv-result-modal`}
      >
        <Modal.Header closeButton>
          <Modal.Title>Team Projects CSV Uploaded</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p data-testid={`${testIdPrefix}-csv-result-counts`}>
            Created: {csvResult?.created}, already there: {csvResult?.unchanged}
            .
          </p>
          {csvResult?.rejected.length > 0 && (
            <div data-testid={`${testIdPrefix}-csv-result-rejected`}>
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

      <Card.Text data-testid={`${testIdPrefix}-text`}>
        A team project is a repository in the course&apos;s GitHub organization
        that a team works on. A team can have any number of projects. The
        repository must already exist, and the team must have write permission
        or higher on it; this is checked with GitHub.
      </Card.Text>
      <Card.Text data-testid={`${testIdPrefix}-csv-text`}>
        Upload CSV adds projects from a CSV file whose first line is{" "}
        <code>team,repo</code>. Projects that are not in the file are left as
        they are. Download CSV gives this table in the same format.
      </Card.Text>
      <Card.Text data-testid={`${testIdPrefix}-repo-cache-text`}>
        Frontiers keeps a list of the organization&apos;s repositories, the repo
        cache, to look them up by name quickly. If a repository is not coming
        up, click Refresh Repo Cache to get the list from GitHub again.
      </Card.Text>
      <Row sm={4} className="g-3 mb-3">
        <Col>
          <Button
            onClick={() => setShowCreateModal(true)}
            data-testid={`${testIdPrefix}-create-button`}
            className="w-100"
          >
            Create Team Project
          </Button>
        </Col>
        <Col>
          <Button
            onClick={() => setShowCsvModal(true)}
            data-testid={`${testIdPrefix}-csv-upload-button`}
            className="w-100"
          >
            Upload CSV
          </Button>
        </Col>
        <Col>
          <Button
            onClick={() => window.open(teamProjectsCsvUrl(courseId), "_blank")}
            data-testid={`${testIdPrefix}-csv-download-button`}
            className="w-100"
          >
            Download CSV
          </Button>
        </Col>
        <Col>
          <Button
            variant="outline-primary"
            onClick={() => refreshRepoCacheMutation.mutate()}
            disabled={refreshRepoCacheMutation.isPending}
            data-testid={`${testIdPrefix}-refresh-repo-cache-button`}
            className="w-100"
          >
            Refresh Repo Cache
          </Button>
        </Col>
      </Row>
      <Form.Group className="mb-3">
        <Form.Label htmlFor={`${testIdPrefix}-search`}>
          Search by team or repository
        </Form.Label>
        <Form.Control
          id={`${testIdPrefix}-search`}
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          data-testid={`${testIdPrefix}-search`}
        />
      </Form.Group>
      <TeamProjectsTable
        teamProjects={visibleProjects}
        courseId={courseId}
        testIdPrefix={`${testIdPrefix}-table`}
      />
    </CollapsibleCard>
  );
}

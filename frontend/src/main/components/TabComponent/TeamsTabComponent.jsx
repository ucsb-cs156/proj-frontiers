import { toast } from "react-toastify";
import { useBackend, useBackendMutation } from "main/utils/useBackend";
import React, { useState } from "react";
import {
  Button,
  Col,
  Form,
  ModalBody,
  ModalHeader,
  Row,
  OverlayTrigger,
  Tooltip,
} from "react-bootstrap";
import { BsInfoCircle } from "react-icons/bs";
import TeamsCSVUploadForm from "main/components/Teams/TeamsCSVUploadForm";
import TeamsForm from "main/components/Teams/TeamsForm";
import Modal from "react-bootstrap/Modal";
import TeamsTable from "main/components/Teams/TeamsTable";

export default function TeamsTabComponent({
  courseId,
  testIdPrefix,
  currentUser,
  instructorView = true,
  canManageTeams,
  highlightedTeamId,
}) {
  const [postTeamModal, setPostTeamModal] = useState(false);
  const [csvModal, setCsvModal] = useState(false);
  const [errorPostTeamModal, setErrorPostTeamModal] = useState(false);
  const [errorPostCSVTeamModal, setErrorPostCSVTeamModal] = useState(false);
  const [partialSuccessPostCSVTeamModal, setPartialSuccessPostCSVTeamModal] =
    useState(false);
  const [successPostCSVTeamModal, setSuccessPostCSVTeamModal] = useState(false);

  const { data: teams } = useBackend(
    [`/api/teams/all?courseId=${courseId}`],
    // Stryker disable next-line StringLiteral : GET and empty string are equivalent
    { method: "GET", url: `/api/teams/all?courseId=${courseId}` },
    [],
    true,
  );
  const [searchTeams, setSearchTeams] = useState("");

  const currentUserDetails = currentUser.root?.user;
  const rosterStudentMatchesCurrentUser = (rosterStudent) => {
    if (!currentUserDetails || !rosterStudent) {
      return false;
    }

    return (
      rosterStudent.user?.id === currentUserDetails.id ||
      rosterStudent.email === currentUserDetails.email
    );
  };

  const teamsList = Array.isArray(teams) ? teams : [];
  const visibleTeams = instructorView
    ? teamsList.filter((team) =>
        team.name.toLowerCase().includes(searchTeams.toLowerCase()),
      )
    : teamsList.filter(
        (team) =>
          Array.isArray(team.teamMembers) &&
          team.teamMembers.some((member) =>
            rosterStudentMatchesCurrentUser(member.rosterStudent),
          ),
      );

  const objectToAxiosParamsCSV = (formData) => {
    const file = new FormData();
    file.append("file", formData.upload[0]);
    return {
      url: `/api/teams/upload/csv`,
      data: file,
      params: {
        courseId: courseId,
      },
      method: "POST",
    };
  };

  const objectToAxiosParamsPost = (team) => ({
    url: `/api/teams/post`,
    method: "POST",
    params: {
      courseId: courseId,
      name: team.name,
      isStaffTeam: team.isStaffTeam,
    },
  });

  const objectToAxiosParamsPushTeamsToGithub = () => ({
    url: `/api/jobs/launch/pushTeamsToGithub`,
    method: "POST",
    params: {
      courseId: courseId,
    },
  });

  const objectToAxiosParamsPullTeamsFromGithub = () => ({
    url: `/api/jobs/launch/pullTeamsFromGithub`,
    method: "POST",
    params: {
      courseId: courseId,
    },
  });

  const objectToAxiosParamsAddTeamToGithub = (team) => ({
    url: `/api/jobs/launch/addTeamToGithub`,
    method: "POST",
    params: {
      courseId: courseId,
      teamName: team.name,
    },
  });

  const onSuccessTeams = (modalFn) => {
    toast("Team successfully added.");
    setSearchTeams("");
    modalFn(false);
  };

  const onSuccessPushTeamsToGithub = () => {
    toast("Push teams to Github job successfully started.");
  };

  const onSuccessPullTeamsFromGithub = () => {
    toast("Pull teams from Github job successfully started.");
  };

  const onSuccessAddTeamToGithub = () => {
    toast("Add team to Github job successfully started.");
  };

  const teamPostMutation = useBackendMutation(
    objectToAxiosParamsPost,
    {
      onSuccess: (createdTeam) => {
        onSuccessTeams(setPostTeamModal);
        addTeamToGithubMutation.mutate(createdTeam);
      },
      onError: (error) => {
        setPostTeamModal(false);
        if (error.response.status === 409) {
          setErrorPostTeamModal({
            message: `Team name already exists. Please choose a different name.`,
          });
        } else {
          setErrorPostTeamModal({
            message: `${JSON.stringify(error.response.status)} error occurred while attempting to create team.`,
          });
        }
      },
    },
    [`/api/teams/all?courseId=${courseId}`],
  );

  const teamCsvMutation = useBackendMutation(
    objectToAxiosParamsCSV,
    {
      onSuccess: (data) => {
        setCsvModal(false);
        setSearchTeams("");
        setSuccessPostCSVTeamModal({
          message: `New members: ${data.created}, Existing members: ${data.existing}`,
        });
      },
      onError: (error) => {
        setCsvModal(false);
        setSearchTeams("");
        if (error.response.status === 400) {
          setErrorPostCSVTeamModal({
            message: `Upload failed (Error 400). Please ensure your CSV follows one of the formats documented in the 'Help' section.`,
          });
        } else if (error.response.status === 409) {
          const missingTeamEmails = error.response.data.missingTeamEmails ?? [];
          setPartialSuccessPostCSVTeamModal({
            message: (
              <>
                {missingTeamEmails.length > 0 && (
                  <p>
                    The following emails did not have a team:{" "}
                    {missingTeamEmails.join(", ")}
                  </p>
                )}
                <p>{`CSV Import Complete with Rejected Members (Error 409). Rejected Students: ${JSON.stringify(error.response.data.rejected, null, 2)}, Existing Students: ${JSON.stringify(error.response.data.existing, null, 2)}, New Students: ${JSON.stringify(error.response.data.created, null, 2)}`}</p>
              </>
            ),
          });
        } else {
          setErrorPostCSVTeamModal({
            message: `${JSON.stringify(error.response.status, null, 2)} error occurred while processing the CSV file.`,
          });
        }
      },
    },
    [`/api/teams/all?courseId=${courseId}`],
  );

  const pushTeamsToGithubMutation = useBackendMutation(
    objectToAxiosParamsPushTeamsToGithub,
    { onSuccess: onSuccessPushTeamsToGithub },
  );

  const pullTeamsFromGithubMutation = useBackendMutation(
    objectToAxiosParamsPullTeamsFromGithub,
    { onSuccess: onSuccessPullTeamsFromGithub },
  );

  const addTeamToGithubMutation = useBackendMutation(
    objectToAxiosParamsAddTeamToGithub,
    { onSuccess: onSuccessAddTeamToGithub },
  );

  const handleCsvSubmit = (formData) => {
    teamCsvMutation.mutate(formData);
  };

  const handlePostSubmit = (team) => {
    teamPostMutation.mutate(team);
  };

  const handlePushTeamsToGithub = () => {
    pushTeamsToGithubMutation.mutate();
  };

  const handlePullTeamsFromGithub = () => {
    pullTeamsFromGithubMutation.mutate();
  };

  const openCsvHelp = () => {
    window.open("/help/csv#team-information", "_blank");
  };

  return (
    <div data-testid={`${testIdPrefix}-teams-tab-component`}>
      <Modal
        show={csvModal}
        onHide={() => setCsvModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-csv-modal`}
      >
        <ModalHeader closeButton>Upload Teams by CSV</ModalHeader>
        <ModalBody>
          <TeamsCSVUploadForm submitAction={handleCsvSubmit} />
        </ModalBody>
      </Modal>
      <Modal
        show={postTeamModal}
        onHide={() => setPostTeamModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-post-modal`}
      >
        <ModalHeader closeButton>Add Individual Team</ModalHeader>
        <ModalBody>
          <TeamsForm submitAction={handlePostSubmit} cancelDisabled={true} />
        </ModalBody>
      </Modal>
      <Modal
        show={errorPostTeamModal}
        onHide={() => setErrorPostTeamModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-error-post-team-modal`}
      >
        <ModalHeader closeButton>
          <h4 className="text-danger"> Error Creating Team </h4>
        </ModalHeader>
        <ModalBody>{errorPostTeamModal.message}</ModalBody>
      </Modal>
      <Modal
        show={errorPostCSVTeamModal}
        onHide={() => setErrorPostCSVTeamModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-error-post-csv-team-modal`}
      >
        <ModalHeader closeButton>
          <h4 className="text-danger"> CSV Import Unsuccessful </h4>
        </ModalHeader>
        <ModalBody>{errorPostCSVTeamModal.message}</ModalBody>
      </Modal>
      <Modal
        show={successPostCSVTeamModal}
        onHide={() => setSuccessPostCSVTeamModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-success-post-csv-team-modal`}
      >
        <ModalHeader closeButton>
          <h4 className="text-success"> CSV Import Successful </h4>
        </ModalHeader>
        <ModalBody>{successPostCSVTeamModal.message}</ModalBody>
      </Modal>
      <Modal
        show={partialSuccessPostCSVTeamModal}
        onHide={() => setPartialSuccessPostCSVTeamModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-partial-success-post-csv-team-modal`}
      >
        <ModalHeader closeButton>
          <h4 className="text-danger"> CSV Import Completed with Errors </h4>
        </ModalHeader>
        <ModalBody>{partialSuccessPostCSVTeamModal.message}</ModalBody>
      </Modal>
      {instructorView && (
        <>
          <Row sm={4} className="p-2 g-3">
            <Col>
              <div className="d-flex align-items-center position-relative">
                <Button
                  onClick={() => setCsvModal(true)}
                  data-testid={`${testIdPrefix}-csv-button`}
                  className="w-100 pe-5"
                >
                  Upload Teams by CSV
                </Button>
                <OverlayTrigger
                  placement="right"
                  overlay={
                    <Tooltip id="csv-help-tooltip">
                      Team CSV Upload Format Help
                    </Tooltip>
                  }
                >
                  <BsInfoCircle
                    onClick={openCsvHelp}
                    style={{
                      position: "absolute",
                      top: "50%",
                      right: "0.75rem",
                      transform: "translateY(-50%)",
                      color: "#fff",
                      cursor: "pointer",
                      fontSize: "0.9rem",
                      userSelect: "none",
                    }}
                    data-testid={`${testIdPrefix}-csv-info-icon`}
                  />
                </OverlayTrigger>
              </div>
            </Col>
            <Col>
              <Button
                onClick={() => setPostTeamModal(true)}
                data-testid={`${testIdPrefix}-post-button`}
                className="w-100"
              >
                Add Individual Team
              </Button>
            </Col>
            <Col>
              <Button
                onClick={handlePushTeamsToGithub}
                className="w-100"
                data-testid={`${testIdPrefix}-push-teams-button`}
              >
                Push Teams to Github
              </Button>
            </Col>
            <Col>
              <Button
                onClick={handlePullTeamsFromGithub}
                className="w-100"
                data-testid={`${testIdPrefix}-pull-teams-button`}
              >
                Pull Teams From Github
              </Button>
            </Col>
          </Row>
          <Row className="mb-1 py-2">
            <Form>
              <Form.Group as={Row} controlId="searchFilter">
                <Form.Label column sm={2}>
                  Search Teams:
                </Form.Label>
                <Col sm={10}>
                  <Form.Control
                    type="text"
                    placeholder="Search by Team Name."
                    value={searchTeams}
                    onChange={(e) => setSearchTeams(e.target.value)}
                    data-testid={`${testIdPrefix}-search`}
                  />
                </Col>
              </Form.Group>
            </Form>
          </Row>
        </>
      )}
      <Row>
        <TeamsTable
          teams={visibleTeams}
          currentUser={currentUser}
          courseId={courseId}
          testIdPrefix={`${testIdPrefix}-teams-table`}
          instructorView={instructorView}
          canManageTeams={canManageTeams}
          highlightedTeamId={highlightedTeamId}
        />
      </Row>
    </div>
  );
}

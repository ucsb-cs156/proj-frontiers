import React, { useEffect, useRef } from "react";
import { Accordion, Button } from "react-bootstrap";

import { useBackendMutation } from "main/utils/useBackend";
import { hasRole } from "main/utils/currentUser";
import OurTable, { ButtonColumn } from "main/components/OurTable";
import { toast } from "react-toastify";
import { useState } from "react";
import { useBackend } from "main/utils/useBackend";

import Modal from "react-bootstrap/Modal";
import { ModalBody, ModalHeader } from "react-bootstrap";
import TeamMemberForm from "main/components/Teams/TeamMemberForm";

export default function TeamsTable({
  teams,
  currentUser,
  courseId,
  testIdPrefix = "TeamsTable",
  instructorView = true,
  canManageTeams,
  highlightedTeamId,
}) {
  const [postMemberModal, setPostMemberModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [errorPostMemberModal, setErrorPostMemberModal] = useState(false);
  const [selectedTeamKeys, setSelectedTeamKeys] = useState();
  const canManage =
    canManageTeams ??
    (instructorView && hasRole(currentUser, "ROLE_INSTRUCTOR"));
  // Each team's accordion item is keyed by its id, so the same teams stay open
  // when the list of teams shown changes (e.g. when it is searched). Which
  // teams are open is a single piece of state, so Expand All and Collapse All
  // each cause a single re-render. Instructors start with every team closed;
  // students, who usually have one or two teams, start with them all open.
  const teamKey = (team) => `${team.id}`;
  // Stryker disable next-line ArrayDeclaration : a key that matches no team opens no team, just like no key
  const defaultOpenTeamKeys = instructorView ? [] : teams.map(teamKey);
  const openTeamKeys = selectedTeamKeys ?? defaultOpenTeamKeys;

  // highlightedTeamId (a string, as it comes from the URL) is a team to open,
  // scroll to, focus and highlight, e.g. after clicking it on the Team Project
  // Dashboard. The teams may still be loading, so this happens once it is
  // among them. It is opened, along with whichever teams are already open,
  // each time a team is newly highlighted; after that it opens and closes
  // like any other team.
  const highlightedIndex = teams.findIndex(
    (team) => teamKey(team) === highlightedTeamId,
  );
  const highlightFound = highlightedIndex >= 0;
  const highlightToOpen = highlightFound ? highlightedTeamId : undefined;
  const [openedHighlight, setOpenedHighlight] = useState();
  if (highlightToOpen !== openedHighlight) {
    setOpenedHighlight(highlightToOpen);
    // Stryker disable next-line ConditionalExpression : a key that matches no team opens no team, just like no key
    if (highlightFound) {
      setSelectedTeamKeys([...openTeamKeys, highlightedTeamId]);
    }
  }
  const highlightedItem = useRef(null);
  useEffect(() => {
    if (highlightFound) {
      highlightedItem.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      highlightedItem.current
        .querySelector(".accordion-button")
        .focus({ preventScroll: true });
    }
  }, [highlightFound, highlightedTeamId]);

  const { data: rosterStudents } = useBackend(
    [`/api/rosterstudents/course/${courseId}`],
    // Stryker disable next-line all : GET and empty string are equivalent
    { method: "GET", url: `/api/rosterstudents/course/${courseId}` },
    [],
    true,
    { enabled: instructorView },
  );

  // The members of a staff team are the course staff, so they are only needed
  // when there is a staff team to show.
  const hasStaffTeam = teams.some((team) => team.isStaffTeam);
  const { data: courseStaff } = useBackend(
    [`/api/coursestaff/course?courseId=${courseId}`],
    // Stryker disable next-line all : GET and empty string are equivalent
    { method: "GET", url: `/api/coursestaff/course?courseId=${courseId}` },
    [],
    true,
    { enabled: instructorView && hasStaffTeam },
  );
  const onSuccessMember = (modalFn) => {
    toast("Member added successfully");
    modalFn(false);
  };

  const onDeleteMember = () => {
    toast("Member removed successfully");
  };

  const onDeleteTeam = () => {
    toast("Team removed successfully");
  };

  const onDeleteGithubTeam = () => {
    toast("Delete GitHub team job launched successfully");
  };

  const onDeleteGithubMember = () => {
    toast("Delete GitHub team member job launched successfully");
  };

  const onAddGithubMember = () => {
    toast("Add GitHub team member job launched successfully");
  };

  const cellToAxiosParamsPost = (data) => ({
    url: `/api/teams/addMember`,
    method: "POST",
    params: {
      courseId: courseId,
      teamId: selectedTeam.id,
      rosterStudentId: data.rosterStudentId,
    },
  });

  const cellToAxiosParamDeleteTeam = (team) => ({
    method: "DELETE",
    url: `/api/teams`,
    params: { id: team.id, courseId: courseId },
  });

  const cellToAxiosParamDeleteMember = (member) => ({
    method: "DELETE",
    url: `/api/teams/removeMember`,
    params: { teamMemberId: member.id, courseId: courseId },
  });

  const cellToAxiosParamDeleteGithubTeam = (team) => ({
    method: "POST",
    url: `/api/jobs/launch/deleteTeamFromGithub`,
    params: { githubTeamId: team.githubTeamId, courseId: courseId },
  });

  const cellToAxiosParamDeleteGithubMember = (data) => ({
    method: "POST",
    url: `/api/jobs/launch/deleteTeamMemberFromGithub`,
    params: {
      memberGithubLogin: data.memberGithubLogin,
      githubTeamId: data.githubTeamId,
      courseId: courseId,
    },
  });

  const cellToAxiosParamAddGithubMember = (data) => ({
    method: "POST",
    url: `/api/jobs/launch/addTeamMemberToGithub`,
    params: {
      memberGithubLogin: data.memberGithubLogin,
      githubTeamId: data.githubTeamId,
      teamMemberId: data.teamMemberId,
      courseId: courseId,
    },
  });

  const deleteTeamMutation = useBackendMutation(
    cellToAxiosParamDeleteTeam,
    { onSuccess: onDeleteTeam },
    [
      `/api/teams/all?courseId=${courseId}`,
      `/api/rosterstudents/course/${courseId}`,
    ],
  );

  const deleteMemberMutation = useBackendMutation(
    cellToAxiosParamDeleteMember,
    { onSuccess: onDeleteMember },
    [
      `/api/teams/all?courseId=${courseId}`,
      `/api/rosterstudents/course/${courseId}`,
    ],
  );

  const deleteGithubTeamMutation = useBackendMutation(
    cellToAxiosParamDeleteGithubTeam,
    { onSuccess: onDeleteGithubTeam },
    [`/api/jobs/launch/deleteTeamFromGithub`],
  );

  const deleteGithubMemberMutation = useBackendMutation(
    cellToAxiosParamDeleteGithubMember,
    { onSuccess: onDeleteGithubMember },
    [`/api/jobs/launch/deleteTeamMemberFromGithub`],
  );

  const addGithubMemberMutation = useBackendMutation(
    cellToAxiosParamAddGithubMember,
    { onSuccess: onAddGithubMember },
    [`/api/jobs/launch/addTeamMemberToGithub`],
  );

  const memberPostMutation = useBackendMutation(
    cellToAxiosParamsPost,
    {
      onSuccess: (createdTeamMember) => {
        onSuccessMember(setPostMemberModal);
        const rosterStudent = rosterStudents.find(
          (rs) => rs.id === createdTeamMember.rosterStudent.id,
        );
        addGithubMemberMutation.mutate({
          memberGithubLogin: rosterStudent.githubLogin,
          githubTeamId: selectedTeam.githubTeamId,
          teamMemberId: createdTeamMember.id,
        });
      },
      onError: (error) => {
        setPostMemberModal(false);
        if (error.response.status === 409) {
          setErrorPostMemberModal({
            message: `This member is already in this team.`,
          });
        } else {
          setErrorPostMemberModal({
            message: `${JSON.stringify(error.status)} error occurred while adding member to the team.`,
          });
        }
      },
    },
    [
      `/api/teams/all?courseId=${courseId}`,
      `/api/rosterstudents/course/${courseId}`,
    ],
  );

  const handlePostSubmit = (data) => {
    memberPostMutation.mutate(data);
  };

  const deleteTeamCallback = async (team) => {
    deleteTeamMutation.mutate(team);
    deleteGithubTeamMutation.mutate(team);
  };

  const deleteMemberCallback = async (cell, team) => {
    const member = cell.row.original;
    deleteMemberMutation.mutate(member);
    deleteGithubMemberMutation.mutate({
      memberGithubLogin: member.rosterStudent.githubLogin,
      githubTeamId: team.githubTeamId,
    });
  };

  const memberColumns = [
    ...(instructorView
      ? [
          {
            Header: "Roster Student ID",
            accessor: "rosterStudent.id",
          },
        ]
      : []),
    {
      Header: "First Name",
      accessor: "rosterStudent.firstName",
    },
    {
      Header: "Last Name",
      accessor: "rosterStudent.lastName",
    },
    {
      Header: "Email",
      accessor: "rosterStudent.email",
    },
    instructorView
      ? {
          Header: "GitHub Login",
          accessor: "rosterStudent.githubLogin",
        }
      : {
          Header: "GitHub ID",
          accessor: "rosterStudent.githubId",
        },
  ];

  const staffColumns = [
    {
      Header: "Id",
      accessor: "id",
    },
    {
      Header: "First Name",
      accessor: "firstName",
    },
    {
      Header: "Last Name",
      accessor: "lastName",
    },
    {
      Header: "Email",
      accessor: "email",
    },
    {
      Header: "GitHub Login",
      accessor: "githubLogin",
    },
  ];

  return (
    <>
      <Modal
        show={postMemberModal}
        onHide={() => {
          setPostMemberModal(false);
          // Stryker disable next-line all : selectedTeam is only read while the modal is open
          setSelectedTeam(null);
        }}
        centered={true}
        data-testid={`${testIdPrefix}-post-modal`}
      >
        <ModalHeader closeButton>Add Team Member</ModalHeader>
        <ModalBody>
          <TeamMemberForm
            submitAction={handlePostSubmit}
            rosterStudents={rosterStudents}
          />
        </ModalBody>
      </Modal>
      <Modal
        show={errorPostMemberModal}
        onHide={() => setErrorPostMemberModal(false)}
        centered={true}
        data-testid={`${testIdPrefix}-error-post-member-modal`}
      >
        <ModalHeader closeButton>
          <h4 className="text-danger"> Error Creating Member </h4>
        </ModalHeader>
        <ModalBody>{errorPostMemberModal.message}</ModalBody>
      </Modal>
      {instructorView && (
        <div className="d-flex justify-content-end gap-2 mb-2">
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={() => setSelectedTeamKeys(teams.map(teamKey))}
            data-testid={`${testIdPrefix}-expand-all`}
          >
            Expand All
          </Button>
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={() => {
              // Stryker disable next-line ArrayDeclaration : a key that matches no team opens no team, just like no key
              setSelectedTeamKeys([]);
            }}
            data-testid={`${testIdPrefix}-collapse-all`}
          >
            Collapse All
          </Button>
        </div>
      )}
      <Accordion
        alwaysOpen
        activeKey={openTeamKeys}
        onSelect={setSelectedTeamKeys}
        data-testid={`${testIdPrefix}-accordion`}
      >
        {teams.map((team, index) => (
          <Accordion.Item
            eventKey={teamKey(team)}
            key={team.id}
            ref={index === highlightedIndex ? highlightedItem : undefined}
            className={
              index === highlightedIndex
                ? "border border-3 border-warning"
                : undefined
            }
            data-testid={`${testIdPrefix}-${team.id}-item`}
          >
            <Accordion.Header>
              <span className="d-flex align-items-center justify-content-between w-100">
                <h3 data-testid={`${testIdPrefix}-${team.id}-name`}>
                  {team.name}
                  {team.isStaffTeam ? " (Staff Team)" : ""}
                </h3>

                {canManage && (
                  <span className="ms-auto me-3">
                    {team.isStaffTeam ? (
                      <Button
                        disabled
                        data-testid={`${testIdPrefix}-${team.id}-staff-team-button`}
                        className="me-3"
                      >
                        Staff Team
                      </Button>
                    ) : (
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          setPostMemberModal(true);
                          setSelectedTeam(team);
                        }}
                        data-testid={`${testIdPrefix}-${team.id}-add-member-button`}
                        className="me-3"
                      >
                        Add Team Member
                      </Button>
                    )}
                    <Button
                      variant="danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteTeamCallback(team);
                      }}
                      data-testid={`${testIdPrefix}-${team.id}-delete-button`}
                    >
                      Delete
                    </Button>
                  </span>
                )}
              </span>
            </Accordion.Header>
            <Accordion.Body>
              {team.isStaffTeam ? (
                <OurTable
                  data={courseStaff}
                  columns={staffColumns}
                  testid={`${testIdPrefix}-${team.id}-members-table`}
                />
              ) : (
                <OurTable
                  data={team.teamMembers}
                  columns={[
                    ...memberColumns,
                    ...(canManage
                      ? [
                          ButtonColumn(
                            "Remove",
                            "danger",
                            (cell) => deleteMemberCallback(cell, team),
                            `${testIdPrefix}-${team.id}`,
                          ),
                        ]
                      : []),
                  ]}
                  testid={`${testIdPrefix}-${team.id}-members-table`}
                />
              )}
            </Accordion.Body>
          </Accordion.Item>
        ))}
      </Accordion>
    </>
  );
}

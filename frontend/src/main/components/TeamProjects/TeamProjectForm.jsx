import React, { useState } from "react";
import { Button, Form } from "react-bootstrap";
import { useForm } from "react-hook-form";

import { useBackendMutation } from "main/utils/useBackend";
import {
  REPO_NAME_RULES,
  isValidRepoName,
  teamProjectErrorMessage,
} from "main/utils/teamProjectsUtils";

// The form of the Create Team Project modal.
//
// teams: the teams of the course, as { id, name }, for the Team dropdown.
//
// The repository name is checked here against GitHub's rules for names. As
// soon as a team is chosen and a valid name has been typed (when the name
// field is left, or the team is changed), the form also asks the backend
// whether the repository exists and whether the team can write to it, and
// says what it found under the name field. The backend checks again when the
// project is created.
export default function TeamProjectForm({ teams, courseId, submitAction }) {
  const {
    register,
    formState: { errors },
    handleSubmit,
    getValues,
  } = useForm();
  const [checkResult, setCheckResult] = useState(null);

  const testIdPrefix = "TeamProjectForm";

  const checkMutation = useBackendMutation(
    ({ teamId, repoName }) => ({
      url: "/api/teamprojects/check",
      // Stryker disable next-line StringLiteral : GET and "" are equivalent
      method: "GET",
      params: { courseId, teamId, repoName },
    }),
    {
      onSuccess: (result) => setCheckResult(result),
      onError: (error) =>
        setCheckResult({ ok: false, message: teamProjectErrorMessage(error) }),
    },
  );

  const checkOnGithub = () => {
    const teamId = getValues("teamId");
    const repoName = getValues("repoName").trim();
    if (teamId && isValidRepoName(repoName)) {
      checkMutation.mutate({ teamId, repoName });
    } else {
      setCheckResult(null);
    }
  };

  const submit = (data) => {
    submitAction({ teamId: data.teamId, repoName: data.repoName.trim() });
  };

  return (
    <Form onSubmit={handleSubmit(submit)}>
      <Form.Group className="mb-3">
        <Form.Label htmlFor="teamProjectTeamId">Team</Form.Label>
        <Form.Select
          data-testid={`${testIdPrefix}-teamId`}
          id="teamProjectTeamId"
          isInvalid={Boolean(errors.teamId)}
          {...register("teamId", {
            required: "Team is required.",
            valueAsNumber: true,
            onChange: checkOnGithub,
          })}
        >
          <option value="">Select a team</option>
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </Form.Select>
        <Form.Control.Feedback type="invalid">
          {errors.teamId?.message}
        </Form.Control.Feedback>
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label htmlFor="teamProjectRepoName">Repository</Form.Label>
        <Form.Control
          data-testid={`${testIdPrefix}-repoName`}
          id="teamProjectRepoName"
          type="text"
          aria-describedby="teamProjectRepoNameHelp teamProjectRepoNameCheck"
          isInvalid={Boolean(errors.repoName)}
          {...register("repoName", {
            validate: (value) =>
              isValidRepoName(value.trim()) || REPO_NAME_RULES,
            onChange: () => setCheckResult(null),
            onBlur: checkOnGithub,
          })}
        />
        <Form.Text id="teamProjectRepoNameHelp">
          The name of a repository in the course&apos;s GitHub organization,
          without the organization. The team needs write permission or higher on
          it.
        </Form.Text>
        <Form.Control.Feedback type="invalid">
          {errors.repoName?.message}
        </Form.Control.Feedback>
        <div
          id="teamProjectRepoNameCheck"
          aria-live="polite"
          className="mt-1"
          data-testid={`${testIdPrefix}-check`}
        >
          {checkMutation.isPending ? (
            <span className="text-muted">Checking on GitHub...</span>
          ) : (
            checkResult && (
              <span
                className={checkResult.ok ? "text-success" : "text-danger"}
                data-testid={`${testIdPrefix}-check-result`}
              >
                <span aria-hidden="true">{checkResult.ok ? "✓ " : "✗ "}</span>
                {checkResult.message}
              </span>
            )
          )}
        </div>
      </Form.Group>

      <Button type="submit" data-testid={`${testIdPrefix}-submit`}>
        Create
      </Button>
    </Form>
  );
}

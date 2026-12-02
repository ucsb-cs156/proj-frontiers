import { Button, Form } from "react-bootstrap";
import { useForm } from "react-hook-form";

import {
  DOKKU_ADMIN_EMAILS_OPTIONS,
  DOKKU_APP_NAME_PATTERN,
} from "main/utils/dokkuUtils";

// teams: the teams of the course, as { teamId, teamName }, for the Team
// dropdown. initialContents: the dokku team app being edited, or nothing when
// creating one, in which case no team is selected and ADMIN_EMAILS starts at
// its first choice, None.
function DokkuTeamAppsForm({
  initialContents,
  teams,
  submitAction,
  buttonLabel = "Create",
}) {
  const {
    register,
    formState: { errors },
    handleSubmit,
  } = useForm({ defaultValues: initialContents });

  const testIdPrefix = "DokkuTeamAppsForm";

  return (
    <Form onSubmit={handleSubmit(submitAction)}>
      <Form.Group className="mb-3">
        <Form.Label htmlFor="teamId">Team</Form.Label>
        <Form.Select
          data-testid={testIdPrefix + "-teamId"}
          id="teamId"
          isInvalid={Boolean(errors.teamId)}
          {...register("teamId", {
            required: "Team is required.",
            valueAsNumber: true,
          })}
        >
          <option value="">Select a team</option>
          {teams.map((team) => (
            <option key={team.teamId} value={team.teamId}>
              {team.teamName}
            </option>
          ))}
        </Form.Select>
        <Form.Control.Feedback type="invalid">
          {errors.teamId?.message}
        </Form.Control.Feedback>
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label htmlFor="appName">Dokku App</Form.Label>
        <Form.Control
          data-testid={testIdPrefix + "-appName"}
          id="appName"
          type="text"
          isInvalid={Boolean(errors.appName)}
          {...register("appName", {
            required: "Dokku App is required.",
            pattern: {
              value: DOKKU_APP_NAME_PATTERN,
              message:
                "Use lowercase letters, digits, hyphens and periods, starting with a letter or digit.",
            },
          })}
        />
        <Form.Control.Feedback type="invalid">
          {errors.appName?.message}
        </Form.Control.Feedback>
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label htmlFor="adminEmails">ADMIN_EMAILS</Form.Label>
        <Form.Select
          data-testid={testIdPrefix + "-adminEmails"}
          id="adminEmails"
          {...register("adminEmails")}
        >
          {DOKKU_ADMIN_EMAILS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Form.Select>
      </Form.Group>

      <Button type="submit" data-testid={testIdPrefix + "-submit"}>
        {buttonLabel}
      </Button>
    </Form>
  );
}

export default DokkuTeamAppsForm;

import { useForm } from "react-hook-form";
import { Button, Form, OverlayTrigger, Tooltip } from "react-bootstrap";
import { BsInfoCircle } from "react-icons/bs";
import {
  DEFAULT_TEAM_REGEX,
  PERMISSION_LABELS,
} from "main/utils/newAssignmentsUtils";

const testIdPrefix = "NewTeamAssignmentForm";

export default function NewTeamAssignmentForm({
  initialContents,
  submitAction,
  buttonLabel = "Create",
}) {
  // Stryker disable all
  const {
    register,
    formState: { errors },
    handleSubmit,
    watch,
  } = useForm({
    defaultValues: {
      isPrivate: false,
      permission: "MAINTAIN",
      requireSignedCommit: false,
      exemptAdminsFromSignedCommits: false,
      restrictPrsToContributors: false,
      teamRegex: DEFAULT_TEAM_REGEX,
      ...initialContents,
    },
  });
  // Stryker restore all

  const signedCommitsRequired = watch("requireSignedCommit");

  return (
    <Form onSubmit={handleSubmit(submitAction)} data-testid={testIdPrefix}>
      <Form.Group className="mb-3">
        <Form.Label htmlFor="repoPrefix">Team Repository Prefix</Form.Label>
        <Form.Control
          id="repoPrefix"
          type="text"
          isInvalid={Boolean(errors.repoPrefix)}
          data-testid={`${testIdPrefix}-repoPrefix`}
          {...register("repoPrefix", {
            validate: (value) =>
              value.trim().length > 0 || "Team Repository Prefix is required.",
          })}
        />
        <Form.Control.Feedback type="invalid">
          {errors.repoPrefix?.message}
        </Form.Control.Feedback>
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Check
          id="isPrivate"
          type="switch"
          label="Private Repositories?"
          data-testid={`${testIdPrefix}-isPrivate`}
          {...register("isPrivate")}
        />
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Label htmlFor="permission">Team Permissions</Form.Label>
        <Form.Select
          id="permission"
          data-testid={`${testIdPrefix}-permission`}
          {...register("permission")}
        >
          {Object.entries(PERMISSION_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Form.Select>
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Check
          id="requireSignedCommit"
          type="switch"
          label="Require Signed Commits?"
          data-testid={`${testIdPrefix}-requireSignedCommit`}
          {...register("requireSignedCommit")}
        />
        <Form.Text
          muted
          data-testid={`${testIdPrefix}-requireSignedCommit-help`}
        >
          Repositories get a ruleset that requires signed commits on every
          branch except gh-pages. When this is off, that ruleset is removed from
          them.
        </Form.Text>
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Check
          id="exemptAdminsFromSignedCommits"
          type="checkbox"
          label="Exempt Organization Admins from Signed Commits"
          disabled={!signedCommitsRequired}
          data-testid={`${testIdPrefix}-exemptAdminsFromSignedCommits`}
          {...register("exemptAdminsFromSignedCommits")}
        />
        <Form.Text
          muted
          data-testid={`${testIdPrefix}-exemptAdminsFromSignedCommits-help`}
        >
          Lets owners of the GitHub organization, such as course staff, push
          unsigned commits, for example starter code with an older history. Only
          applies when signed commits are required.
        </Form.Text>
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Check id="restrictPrsToContributors" type="checkbox">
          <Form.Check.Input
            type="checkbox"
            data-testid={`${testIdPrefix}-restrictPrsToContributors`}
            {...register("restrictPrsToContributors")}
          />
          <Form.Check.Label>
            {"Restrict PRs to Contibutors "}
            <OverlayTrigger
              placement="right"
              overlay={
                <Tooltip id="restrictPrsToContributors-tooltip">
                  When repos are open source, this ensures that PRs only come
                  from users with Write access to the repo. In practice, this
                  typically restricts it to the students from your course and
                  your course staff.
                </Tooltip>
              }
            >
              <span
                data-testid={`${testIdPrefix}-restrictPrsToContributors-info`}
              >
                <BsInfoCircle />
              </span>
            </OverlayTrigger>
          </Form.Check.Label>
        </Form.Check>
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Label htmlFor="teamRegex">
          {"Team Regex "}
          <OverlayTrigger
            placement="right"
            overlay={
              <Tooltip id="teamRegex-tooltip">
                Only teams whose names match this regular expression will have
                repositories created. The default, {DEFAULT_TEAM_REGEX}, matches
                every team.
              </Tooltip>
            }
          >
            <BsInfoCircle />
          </OverlayTrigger>
        </Form.Label>
        <Form.Control
          id="teamRegex"
          type="text"
          isInvalid={Boolean(errors.teamRegex)}
          data-testid={`${testIdPrefix}-teamRegex`}
          {...register("teamRegex", {
            validate: (value) =>
              value.trim().length > 0 || "Team Regex is required.",
          })}
        />
        <Form.Control.Feedback type="invalid">
          {errors.teamRegex?.message}
        </Form.Control.Feedback>
      </Form.Group>
      <Button type="submit" data-testid={`${testIdPrefix}-submit`}>
        {buttonLabel}
      </Button>
    </Form>
  );
}

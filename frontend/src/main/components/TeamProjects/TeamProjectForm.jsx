import React, { useEffect, useState } from "react";
import { Button, Form } from "react-bootstrap";
import { Controller, useForm } from "react-hook-form";
import { Typeahead } from "react-bootstrap-typeahead";
import "react-bootstrap-typeahead/css/Typeahead.css";
import { keepPreviousData } from "@tanstack/react-query";

import { useBackend, useBackendMutation } from "main/utils/useBackend";
import {
  REPO_NAME_RULES,
  isValidRepoName,
  teamProjectErrorMessage,
} from "main/utils/teamProjectsUtils";

// How long to wait after the last keystroke before searching the repo cache.
const SEARCH_DELAY_MS = 250;

const repoCacheSearchUrl = "/api/repocache/search";

// What the status under the repository field says, for screen readers, about
// the repositories the repo cache suggests.
const suggestionsStatus = (count) => {
  if (count === 0) {
    return "No repository in the repo cache matches.";
  }
  if (count === 1) {
    return "1 repository in the repo cache matches.";
  }
  return `${count} repositories in the repo cache match.`;
};

// The form of the Create Team Project modal.
//
// teams: the teams of the course, as { id, name }, for the Team dropdown.
//
// The repository field is a combobox: as the user types, it suggests the
// repositories of the course's organization whose names match, from the repo
// cache (GET /api/repocache/search). Any name can still be typed, since the
// cache may be out of date.
//
// The repository name is checked here against GitHub's rules for names. As
// soon as a team is chosen and a valid name has been typed or picked (when a
// suggestion is picked, the name field is left, or the team is changed), the
// form also asks the backend whether the repository exists and whether the
// team can write to it, and says what it found under the name field. The
// backend checks again when the project is created.
export default function TeamProjectForm({ teams, courseId, submitAction }) {
  const {
    register,
    control,
    formState: { errors },
    handleSubmit,
    getValues,
  } = useForm();
  const [checkResult, setCheckResult] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [query, setQuery] = useState("");

  const testIdPrefix = "TeamProjectForm";

  // Search once the user stops typing for a moment, not on every keystroke.
  useEffect(() => {
    const timer = setTimeout(
      () => setQuery(searchText.trim()),
      SEARCH_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [searchText]);

  const { data: suggestions, isFetching } = useBackend(
    [repoCacheSearchUrl, courseId, query],
    {
      url: repoCacheSearchUrl,
      // Stryker disable next-line StringLiteral : GET and "" are equivalent
      method: "GET",
      params: { courseId, query },
    },
    undefined,
    true,
    // Until the new answer comes, the suggestions of the last one stay,
    // narrowed down to what has been typed. A failed search is not retried:
    // the name can be typed anyway.
    { enabled: query !== "", placeholderData: keepPreviousData, retry: false },
  );
  const options = suggestions ?? [];
  const searching = isFetching || searchText.trim() !== query;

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
        <Controller
          name="repoName"
          control={control}
          defaultValue=""
          rules={{
            validate: (value) =>
              isValidRepoName(value.trim()) || REPO_NAME_RULES,
          }}
          render={({ field }) => (
            <Typeahead
              id="teamProjectRepoNameSuggestions"
              ref={field.ref}
              options={options}
              labelKey="repoName"
              // like the search: ignoring case and surrounding spaces
              filterBy={(option, { text }) =>
                option.repoName
                  .toLowerCase()
                  .includes(text.trim().toLowerCase())
              }
              minLength={1}
              isLoading={searching}
              isInvalid={Boolean(errors.repoName)}
              emptyLabel={
                searching
                  ? "Searching the repo cache..."
                  : "No repository in the repo cache matches. You can still type its full name."
              }
              onInputChange={(text) => {
                field.onChange(text);
                setSearchText(text);
                setCheckResult(null);
              }}
              onChange={(selected) => {
                // typing after a pick clears it; the typed text is the name
                if (selected.length > 0) {
                  field.onChange(selected[0].repoName);
                  checkOnGithub();
                }
              }}
              onBlur={checkOnGithub}
              inputProps={{
                id: "teamProjectRepoName",
                "data-testid": `${testIdPrefix}-repoName`,
                "aria-describedby":
                  "teamProjectRepoNameHelp teamProjectRepoNameCheck",
              }}
            />
          )}
        />
        <div
          role="status"
          className="visually-hidden"
          data-testid={`${testIdPrefix}-suggestions-status`}
        >
          {query !== "" && !searching && suggestionsStatus(options.length)}
        </div>
        <Form.Text id="teamProjectRepoNameHelp">
          The name of a repository in the course&apos;s GitHub organization,
          without the organization. The team needs write permission or higher on
          it. Start typing to pick one from the repo cache. If a repository is
          not coming up, type its full name, or close this window and click
          Refresh Repo Cache.
        </Form.Text>
        {errors.repoName && (
          <div
            className="invalid-feedback d-block"
            data-testid={`${testIdPrefix}-repoName-error`}
          >
            {errors.repoName.message}
          </div>
        )}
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

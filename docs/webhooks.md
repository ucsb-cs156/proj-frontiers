## Webhooks

Frontiers makes use of GitHub's Webhooks functionality:

- to detect when users have accepted the invitation to a Course's linked Github Organization (`organization` events);
- to unlink a course when the GitHub App is uninstalled from its organization (`installation` events, which GitHub always sends to an app);
- to keep each course's **repo cache**, the list of its organization's repositories, up to date when a repository is created, deleted or renamed (`repository` events).

GitHub names the event in the `X-GitHub-Event` header of each request, and its `action` in the body.

## Security

As of version 1.0.0, webhooks are secured using HMAC-SHA256 signatures. All webhook requests must include a valid `X-Hub-Signature-256` header that matches the configured webhook secret. Requests without valid signatures are rejected with a 401 Unauthorized response.

The application requires a `WEBHOOK_SECRET` environment variable that is at least 10 characters long. If this requirement is not met, the application will fail to start.

## Webhook Format

These webhooks should be of this format, with unused properties omitted for brevity:

```json
{
  "action": "member_added",
  "installation_id": "<installation id of course>",
  "membership": {
    "organization_url": "https://github.com/<organization name>",
    "role": "<member or owner>",
    "user": {
      "login": "<login of user who joined the organization>",
      "id": <unique identifying number of user who joined as a number>
    }
  }
}
```

These are used to match the user and course in question, and mark their status in the organization.

## Repository events (repo cache)

Frontiers keeps a cache of the repositories of each course's organization, so that they can be looked up by name quickly. The **Refresh Repo Cache** button, on the course's **Set up Team Projects** card, reloads the whole list from GitHub. Between refreshes, `repository` events keep it up to date. These events need the GitHub App to subscribe to **Repository** events (see [the Dokku setup](github-app-setup-dokku.md#subscribe-to-webhook-events)); they need no permission beyond Metadata, which every GitHub App has.

These are of this format, with unused properties omitted for brevity:

```json
{
  "action": "<created, deleted or renamed>",
  "repository": {
    "id": <unique identifying number of the repository, as a number>,
    "name": "<name of the repository, after the change>"
  },
  "installation": {
    "id": <installation id of course, as a number>
  }
}
```

A `renamed` event also has `changes.repository.name.from`, the old name; Frontiers does not need it, because it matches repositories by their id, which stays the same.

For each course linked to the installation:

- `created` and `renamed` add the repository to the course's repo cache, or rename it there;
- `deleted` removes it.

Other actions (e.g. `archived`, `edited` or `transferred`), and installations that no course is linked to, are ignored; a Refresh Repo Cache picks up anything they change.

Only a request whose `X-GitHub-Event` header is `repository` is treated as a repository event. A `deleted` action that is not, such as an uninstall, is never mistaken for one, and a `deleted` action with a `repository` object never unlinks a course.

However, GitHub cannot send the local testing environment webhooks. As a result, when creating the app, only the [directions for Dokku](github-app-setup-dokku.md) include setting up the webhook functionality.

Additionally, GitHub doesn't allow manually sending simulated events to test your webhook. As a result, for an actual webhook to be sent, a user will have to be invited and accept the invitation.

However, they can be simulated. They can be tested with cURL, but you must include a valid signature:

```bash
# For testing, you need to generate a valid HMAC-SHA256 signature
# This example assumes WEBHOOK_SECRET="localhost_dev_secret_123"

PAYLOAD='{
  "action": "member_added",
  "installation": {
    "id": "<installation id of course>"
  },
  "membership": {
    "organization_url": "https://github.com/<organization name>",
    "role": "<member or owner>",
    "user": {
      "login": "<login of user who joined the organization>",
      "id": <unique identifying number of user who joined as a number>
    }
  }
}'

SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "localhost_dev_secret_123" | sed 's/^.* //')

curl "http://localhost:8080/api/webhooks/github" \
-X POST \
-H "Content-Type: application/json" \
-H "X-Hub-Signature-256: sha256=$SIGNATURE" \
-d "$PAYLOAD"
```

To simulate a repository event, send its name in the `X-GitHub-Event` header:

```bash
PAYLOAD='{
  "action": "created",
  "repository": {
    "id": 123456789,
    "name": "proj-example"
  },
  "installation": {
    "id": <installation id of course>
  }
}'

SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "localhost_dev_secret_123" | sed 's/^.* //')

curl "http://localhost:8080/api/webhooks/github" \
-X POST \
-H "Content-Type: application/json" \
-H "X-GitHub-Event: repository" \
-H "X-Hub-Signature-256: sha256=$SIGNATURE" \
-d "$PAYLOAD"
```

Real repository events are easy to cause: create, rename or delete a repository in the course's organization. The GitHub App's **Advanced** settings page lists the recent deliveries, with their payloads and responses.

For production environments, replace `localhost_dev_secret_123` with your actual webhook secret.

This will also function for Dokku, if the url is swapped for the appropriate Dokku app.

/**
 * What happened when a teams CSV was uploaded and some of its rows were
 * skipped: the skipped emails are listed by the reason they were skipped,
 * followed by the counts for the other rows.
 */
export default function TeamsCSVUploadResult({ result }) {
  return (
    <>
      <SkippedEmails
        reason="The following emails did not have a team:"
        emails={result.noTeam}
        testId="TeamsCSVUploadResult-noTeam"
      />
      <SkippedEmails
        reason="The following emails were rejected. They are not on the course roster, or their team is a staff team:"
        emails={result.rejected}
        testId="TeamsCSVUploadResult-rejected"
      />
      <p className="mb-0" data-testid="TeamsCSVUploadResult-counts">
        New members: {result.created}, Existing members: {result.existing}
      </p>
    </>
  );
}

function SkippedEmails({ reason, emails, testId }) {
  if (!emails?.length) {
    return null;
  }
  return (
    <div data-testid={testId}>
      <p className="mb-1">{reason}</p>
      <ul>
        {emails.map((email, index) => (
          // the same email can be skipped more than once
          <li key={index}>{email}</li>
        ))}
      </ul>
    </div>
  );
}

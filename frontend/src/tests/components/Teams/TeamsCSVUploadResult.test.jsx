import { render, screen, within } from "@testing-library/react";
import TeamsCSVUploadResult from "main/components/Teams/TeamsCSVUploadResult";

const emailsIn = (testId) =>
  within(screen.getByTestId(testId))
    .getAllByRole("listitem")
    .map((item) => item.textContent);

describe("TeamsCSVUploadResult tests", () => {
  test("lists the skipped emails by reason, one per line, and the counts", () => {
    render(
      <TeamsCSVUploadResult
        result={{
          created: 3,
          existing: 1,
          rejected: ["user@ucsb.edu", "user2@ucsb.edu"],
          noTeam: ["noteam@ucsb.edu", "other@ucsb.edu", "noteam@ucsb.edu"],
        }}
      />,
    );

    expect(
      screen.getByText("The following emails did not have a team:"),
    ).toBeInTheDocument();
    expect(emailsIn("TeamsCSVUploadResult-noTeam")).toEqual([
      "noteam@ucsb.edu",
      "other@ucsb.edu",
      "noteam@ucsb.edu",
    ]);
    expect(
      screen.getByText(
        "The following emails were rejected. They are not on the course roster, or their team is a staff team:",
      ),
    ).toBeInTheDocument();
    expect(emailsIn("TeamsCSVUploadResult-rejected")).toEqual([
      "user@ucsb.edu",
      "user2@ucsb.edu",
    ]);
    expect(screen.getByTestId("TeamsCSVUploadResult-counts")).toHaveTextContent(
      /^New members: 3, Existing members: 1$/,
    );
  });

  test.each([[[]], [undefined]])(
    "leaves out a reason that no row was skipped for (%j)",
    (emails) => {
      const { rerender } = render(
        <TeamsCSVUploadResult
          result={{
            created: 3,
            existing: 1,
            rejected: ["user@ucsb.edu"],
            noTeam: emails,
          }}
        />,
      );
      expect(
        screen.queryByTestId("TeamsCSVUploadResult-noTeam"),
      ).not.toBeInTheDocument();
      expect(
        screen.getByTestId("TeamsCSVUploadResult-rejected"),
      ).toBeInTheDocument();

      rerender(
        <TeamsCSVUploadResult
          result={{
            created: 3,
            existing: 1,
            rejected: emails,
            noTeam: ["noteam@ucsb.edu"],
          }}
        />,
      );
      expect(
        screen.getByTestId("TeamsCSVUploadResult-noTeam"),
      ).toBeInTheDocument();
      expect(
        screen.queryByTestId("TeamsCSVUploadResult-rejected"),
      ).not.toBeInTheDocument();
    },
  );
});

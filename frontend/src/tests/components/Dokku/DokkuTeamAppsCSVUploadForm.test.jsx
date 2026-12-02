import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import DokkuTeamAppsCSVUploadForm from "main/components/Dokku/DokkuTeamAppsCSVUploadForm";

const testId = "DokkuTeamAppsCSVUploadForm";
const requiredMessage = "Dokku team apps CSV is required.";

describe("DokkuTeamAppsCSVUploadForm tests", () => {
  const file = new File(
    ["team,app,admin_emails\ns26-01,proj-courses,All\n"],
    "dokku_team_apps.csv",
    { type: "text/csv" },
  );

  test("renders the file field and the upload button", () => {
    render(<DokkuTeamAppsCSVUploadForm submitAction={vi.fn()} />);

    const upload = screen.getByLabelText("Please select a CSV file to upload.");
    expect(upload).toBe(screen.getByTestId(`${testId}-upload`));
    expect(upload).toHaveAttribute("type", "file");
    expect(upload).toHaveAttribute("accept", ".csv");
    expect(upload).not.toHaveClass("is-invalid");
    expect(screen.getByTestId(`${testId}-submit`)).toHaveTextContent("Upload");
    expect(screen.queryByText(requiredMessage)).not.toBeInTheDocument();
  });

  test("a file is required", async () => {
    const submitAction = vi.fn();
    render(<DokkuTeamAppsCSVUploadForm submitAction={submitAction} />);

    fireEvent.click(screen.getByTestId(`${testId}-submit`));

    await screen.findByText(requiredMessage);
    expect(screen.getByTestId(`${testId}-upload`)).toHaveClass("is-invalid");
    expect(submitAction).not.toHaveBeenCalled();
  });

  test("submits the chosen file", async () => {
    const user = userEvent.setup();
    const submitAction = vi.fn();
    render(<DokkuTeamAppsCSVUploadForm submitAction={submitAction} />);

    await user.upload(screen.getByTestId(`${testId}-upload`), file);
    fireEvent.click(screen.getByTestId(`${testId}-submit`));

    await waitFor(() => expect(submitAction).toHaveBeenCalledTimes(1));
    expect(submitAction.mock.calls[0][0].upload).toHaveLength(1);
    expect(submitAction.mock.calls[0][0].upload[0]).toStrictEqual(file);
    expect(screen.queryByText(requiredMessage)).not.toBeInTheDocument();
    expect(screen.getByTestId(`${testId}-upload`)).not.toHaveClass(
      "is-invalid",
    );
  });
});

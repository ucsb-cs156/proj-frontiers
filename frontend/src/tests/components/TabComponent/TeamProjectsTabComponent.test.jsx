import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { describe, expect, test } from "vitest";

import TeamProjectsTabComponent from "main/components/TabComponent/TeamProjectsTabComponent";

const axiosMock = new AxiosMockAdapter(axios);

describe("TeamProjectsTabComponent tests", () => {
  test("shows the Set up Team Projects card", () => {
    axiosMock.onGet("/api/teamprojects").reply(200, []);
    axiosMock.onGet("/api/teams/all?courseId=7").reply(200, []);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TeamProjectsTabComponent courseId={7} testIdPrefix="TestPrefix" />
      </QueryClientProvider>,
    );

    const tab = screen.getByTestId("TestPrefix-team-projects-tab-component");
    expect(tab).toContainElement(
      screen.getByTestId("TestPrefix-set-up-team-projects-card"),
    );
    expect(
      screen.getByRole("button", { name: "Set up Team Projects" }),
    ).toBeInTheDocument();
  });
});

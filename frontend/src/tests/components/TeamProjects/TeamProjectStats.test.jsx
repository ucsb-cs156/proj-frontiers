import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "axios";
import AxiosMockAdapter from "axios-mock-adapter";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, test } from "vitest";

import TeamProjectStats from "main/components/TeamProjects/TeamProjectStats";
import teamProjectsFixtures from "fixtures/teamProjectsFixtures";

const axiosMock = new AxiosMockAdapter(axios);

// Most of what TeamProjectStats does is tested through the cards that use it:
// TeamProjectDashboardCard and StudentTeamProjectsCard.
describe("TeamProjectStats tests", () => {
  beforeEach(() => {
    axiosMock.reset();
    axiosMock.resetHistory();
  });

  test("has a default test id prefix, and no Team column and no members unless asked", async () => {
    axiosMock
      .onGet("/api/stats")
      .reply(200, teamProjectsFixtures.dashboardRows);

    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <TeamProjectStats
            queryKey={["stats"]}
            url="/api/stats"
            params={{ courseId: 7 }}
            enabled={true}
            emptyText="None"
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(
      await screen.findByTestId("TeamProjectStats-table"),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("TeamProjectStats-table-header-teamName"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByTestId("TeamProjectStats-table-header-repoName"),
    ).toBeInTheDocument();
    expect(axiosMock.history.get[0].params).toEqual({ courseId: 7 });
    // the rows have members, but they are not shown
    expect(
      screen.queryByTestId("TeamProjectStats-table-header-members"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Members of/ }),
    ).not.toBeInTheDocument();
  });
});

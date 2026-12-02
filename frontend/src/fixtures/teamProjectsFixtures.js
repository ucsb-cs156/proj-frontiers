const teamProjectsFixtures = {
  threeProjects: [
    {
      id: 1,
      teamId: 11,
      teamName: "s26-01",
      repoName: "proj-courses-s26-01",
      repoUrl: "https://github.com/ucsb-cs156-s26/proj-courses-s26-01",
    },
    {
      id: 2,
      teamId: 11,
      teamName: "s26-01",
      repoName: "proj-organic-s26-01",
      repoUrl: "https://github.com/ucsb-cs156-s26/proj-organic-s26-01",
    },
    {
      id: 3,
      teamId: 12,
      teamName: "s26-02",
      repoName: "proj-dining-s26-02",
      repoUrl: "https://github.com/ucsb-cs156-s26/proj-dining-s26-02",
    },
  ],
  // as GET /api/teams/all gives them, which the Teams tab also reads
  teams: [
    { id: 11, name: "s26-01", teamMembers: [] },
    { id: 12, name: "s26-02", teamMembers: [] },
  ],
  checkOk: {
    ok: true,
    repoName: "proj-courses-s26-01",
    message:
      "Team s26-01 has write permission or higher on ucsb-cs156-s26/proj-courses-s26-01.",
  },
  checkReadOnly: {
    ok: false,
    repoName: "proj-courses-s26-01",
    message:
      "Team s26-01 can only read ucsb-cs156-s26/proj-courses-s26-01; it needs write permission or higher.",
  },
  created: {
    id: 4,
    teamId: 12,
    teamName: "s26-02",
    repoName: "proj-happycows-s26-02",
    repoUrl: "https://github.com/ucsb-cs156-s26/proj-happycows-s26-02",
  },
  // as GET /api/teamprojects/student gives them: the current user's teams,
  // sorted by name, each with its projects
  studentTeams: [
    {
      teamId: 11,
      teamName: "s26-01",
      projects: [
        {
          id: 1,
          teamId: 11,
          teamName: "s26-01",
          repoName: "proj-courses-s26-01",
          repoUrl: "https://github.com/ucsb-cs156-s26/proj-courses-s26-01",
        },
        {
          id: 2,
          teamId: 11,
          teamName: "s26-01",
          repoName: "proj-organic-s26-01",
          repoUrl: "https://github.com/ucsb-cs156-s26/proj-organic-s26-01",
        },
      ],
    },
    { teamId: 14, teamName: "s26-pair-07", projects: [] },
  ],
  uploadResult: {
    created: 2,
    unchanged: 1,
    rejected: [
      "Row 5: team s26-99 not found",
      "Row 6: Repository ucsb-cs156-s26/proj-gone was not found on GitHub.",
    ],
  },
};

export default teamProjectsFixtures;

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
  // as GET /api/teamprojects/dashboard gives them: each team project with
  // statistics from GitHub, or with an error instead
  dashboardRows: [
    {
      id: 1,
      teamId: 11,
      teamName: "s26-01",
      repoName: "proj-courses-s26-01",
      repoUrl: "https://github.com/ucsb-cs156-s26/proj-courses-s26-01",
      ciStatus: "SUCCESS",
      openPullRequests: 2,
      mergedPullRequests: 14,
      teamCodeReviews: 9,
      points: 21,
      error: null,
      members: [
        {
          githubLogin: "alicegaucho",
          firstName: "Alice",
          lastName: "Gaucho",
          currentUser: false,
          openPullRequests: 1,
          mergedPullRequests: 8,
          codeReviews: 5,
          points: 13,
        },
        {
          githubLogin: null,
          firstName: "Bob",
          lastName: "Storke",
          currentUser: false,
          openPullRequests: null,
          mergedPullRequests: null,
          codeReviews: null,
          points: null,
        },
        {
          githubLogin: "chrisdelplaya",
          firstName: "Chris",
          lastName: "Del Playa",
          currentUser: false,
          openPullRequests: 1,
          mergedPullRequests: 6,
          codeReviews: 4,
          points: 8,
        },
      ],
    },
    {
      id: 2,
      teamId: 11,
      teamName: "s26-01",
      repoName: "proj-organic-s26-01",
      repoUrl: "https://github.com/ucsb-cs156-s26/proj-organic-s26-01",
      ciStatus: "PENDING",
      openPullRequests: 1,
      mergedPullRequests: 3,
      teamCodeReviews: 2,
      points: 5,
      error: null,
      members: [
        {
          githubLogin: "alicegaucho",
          firstName: "Alice",
          lastName: "Gaucho",
          currentUser: false,
          openPullRequests: 0,
          mergedPullRequests: 2,
          codeReviews: 1,
          points: 3,
        },
        {
          githubLogin: null,
          firstName: "Bob",
          lastName: "Storke",
          currentUser: false,
          openPullRequests: null,
          mergedPullRequests: null,
          codeReviews: null,
          points: null,
        },
        {
          githubLogin: "chrisdelplaya",
          firstName: "Chris",
          lastName: "Del Playa",
          currentUser: false,
          openPullRequests: 1,
          mergedPullRequests: 1,
          codeReviews: 1,
          points: 2,
        },
      ],
    },
    {
      id: 3,
      teamId: 12,
      teamName: "s26-02",
      repoName: "proj-dining-s26-02",
      repoUrl: "https://github.com/ucsb-cs156-s26/proj-dining-s26-02",
      ciStatus: "FAILURE",
      openPullRequests: 4,
      mergedPullRequests: 7,
      teamCodeReviews: 6,
      points: 8,
      error: null,
      members: [
        {
          githubLogin: "dana-ucsb",
          firstName: "Dana",
          lastName: "Anacapa",
          currentUser: false,
          openPullRequests: 2,
          mergedPullRequests: 4,
          codeReviews: 3,
          points: 5,
        },
        {
          githubLogin: "eli-ucsb",
          firstName: "Eli",
          lastName: "Sabado",
          currentUser: false,
          openPullRequests: 2,
          mergedPullRequests: 3,
          codeReviews: 3,
          points: 3,
        },
      ],
    },
    {
      id: 4,
      teamId: 12,
      teamName: "s26-02",
      repoName: "proj-happycows-s26-02",
      repoUrl: "https://github.com/ucsb-cs156-s26/proj-happycows-s26-02",
      ciStatus: "NONE",
      openPullRequests: 0,
      mergedPullRequests: 0,
      teamCodeReviews: 0,
      points: 0,
      error: null,
      members: [
        {
          githubLogin: "dana-ucsb",
          firstName: "Dana",
          lastName: "Anacapa",
          currentUser: false,
          openPullRequests: 0,
          mergedPullRequests: 0,
          codeReviews: 0,
          points: 0,
        },
        {
          githubLogin: "eli-ucsb",
          firstName: "Eli",
          lastName: "Sabado",
          currentUser: false,
          openPullRequests: 0,
          mergedPullRequests: 0,
          codeReviews: 0,
          points: 0,
        },
      ],
    },
    {
      id: 5,
      teamId: 13,
      teamName: "s26-03",
      repoName: "proj-gone-s26-03",
      repoUrl: "https://github.com/ucsb-cs156-s26/proj-gone-s26-03",
      ciStatus: null,
      openPullRequests: 0,
      mergedPullRequests: 0,
      teamCodeReviews: 0,
      points: 0,
      error:
        "Repository ucsb-cs156-s26/proj-gone-s26-03 was not found on GitHub, or the GitHub app cannot read it.",
      members: [
        {
          githubLogin: "fran-ucsb",
          firstName: "Fran",
          lastName: "Trigo",
          currentUser: false,
          openPullRequests: null,
          mergedPullRequests: null,
          codeReviews: null,
          points: null,
        },
        {
          githubLogin: "gus-ucsb",
          firstName: "Gus",
          lastName: "Pardall",
          currentUser: false,
          openPullRequests: null,
          mergedPullRequests: null,
          codeReviews: null,
          points: null,
        },
      ],
    },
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

// The statistics of team s26-01's projects, as Alice, one of its members, gets
// them.
teamProjectsFixtures.studentDashboardRows = teamProjectsFixtures.dashboardRows
  .slice(0, 2)
  .map((row) => ({
    ...row,
    members: row.members.map((member) => ({
      ...member,
      currentUser: member.githubLogin === "alicegaucho",
    })),
  }));

// The repo cache of the course's organization, as GET /api/repocache/search
// gives its rows.
teamProjectsFixtures.repoCache = [
  { githubRepoId: 101, repoName: "jpa00-alice" },
  { githubRepoId: 102, repoName: "proj-courses-s26-01" },
  { githubRepoId: 103, repoName: "proj-courses-s26-02" },
  { githubRepoId: 104, repoName: "proj-dining-s26-02" },
  { githubRepoId: 105, repoName: "proj-happycows-s26-02" },
  { githubRepoId: 106, repoName: "proj-organic-s26-01" },
  { githubRepoId: 107, repoName: "team-s26-01-notes" },
];

// What GET /api/repocache/search answers for a query, for the stories: the
// names that start with it come first, then those that contain it elsewhere,
// ignoring case, at most 20 of them.
teamProjectsFixtures.searchRepoCache = (query) => {
  const text = (query ?? "").trim().toLowerCase();
  if (text === "") {
    return [];
  }
  const startsWith = teamProjectsFixtures.repoCache.filter((repo) =>
    repo.repoName.toLowerCase().startsWith(text),
  );
  const containsElsewhere = teamProjectsFixtures.repoCache.filter(
    (repo) =>
      !repo.repoName.toLowerCase().startsWith(text) &&
      repo.repoName.toLowerCase().includes(text),
  );
  return [...startsWith, ...containsElsewhere].slice(0, 20);
};

export default teamProjectsFixtures;

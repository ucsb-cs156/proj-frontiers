const dokkuTeamAppsFixtures = {
  oneTeamApp: [
    {
      id: 1,
      teamId: 3,
      teamName: "s26-01",
      appName: "proj-courses",
      adminEmails: "TEAM_AND_STAFF",
    },
  ],
  threeTeamApps: [
    {
      id: 1,
      teamId: 3,
      teamName: "s26-01",
      appName: "proj-courses",
      adminEmails: "TEAM_AND_STAFF",
    },
    {
      id: 2,
      teamId: 3,
      teamName: "s26-01",
      appName: "proj-courses-qa",
      adminEmails: "ALL",
    },
    {
      id: 3,
      teamId: 4,
      teamName: "s26-02",
      appName: "proj-dining",
      adminEmails: "NONE",
    },
  ],
  // Responses of the CSV upload endpoint
  uploadAllAccepted: { created: 2, updated: 1, unchanged: 3, rejected: [] },
  uploadSomeRejected: {
    created: 1,
    updated: 0,
    unchanged: 0,
    rejected: [
      "Row 3: team s26-99 not found",
      'Row 4: admin_emails "Everyone" is not one of None, Staff, Team+Staff, All',
    ],
  },
};

export { dokkuTeamAppsFixtures };

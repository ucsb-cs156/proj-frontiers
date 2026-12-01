// One row per dokku team app, as GET /api/dokku/adminemails returns them:
// the dokku host of the team, the full app host (the app name, a dot and the
// dokku host; both are null for a team with no dokku host) and the emails
// that the app's ADMIN_EMAILS choice stands for.
const staff = ["staff1@ucsb.edu", "staff2@ucsb.edu"];

const dokkuAdminEmailsFixtures = {
  fourApps: [
    {
      id: 1,
      teamName: "s26-01",
      appName: "proj-courses",
      dokkuHost: "dokku-01.cs.ucsb.edu",
      fullAppHost: "proj-courses.dokku-01.cs.ucsb.edu",
      adminEmails: "TEAM_AND_STAFF",
      emails: [...staff, "student1@ucsb.edu", "student2@ucsb.edu"],
    },
    {
      id: 2,
      teamName: "s26-01",
      appName: "proj-courses-qa",
      dokkuHost: "dokku-01.cs.ucsb.edu",
      fullAppHost: "proj-courses-qa.dokku-01.cs.ucsb.edu",
      adminEmails: "ALL",
      emails: [
        ...staff,
        "student1@ucsb.edu",
        "student2@ucsb.edu",
        "student3@ucsb.edu",
      ],
    },
    {
      id: 3,
      teamName: "s26-02",
      appName: "proj-dining",
      dokkuHost: "dokku-02.cs.ucsb.edu",
      fullAppHost: "proj-dining.dokku-02.cs.ucsb.edu",
      adminEmails: "NONE",
      emails: [],
    },
    {
      id: 4,
      teamName: "s26-03",
      appName: "proj-happycows",
      dokkuHost: null,
      fullAppHost: null,
      adminEmails: "STAFF",
      emails: staff,
    },
  ],
  // Two of the three emails have a character that is not safe in a command
  oneAppWithUnsafeEmails: [
    {
      id: 5,
      teamName: "s26-04",
      appName: "proj-frontiers",
      dokkuHost: "dokku-04.cs.ucsb.edu",
      fullAppHost: "proj-frontiers.dokku-04.cs.ucsb.edu",
      adminEmails: "STAFF",
      emails: ["staff1@ucsb.edu", "o'brien@ucsb.edu", "two words@ucsb.edu"],
    },
  ],
};

export { dokkuAdminEmailsFixtures };

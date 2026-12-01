// One row per team of the course; host is "" for a team with no dokku host.
const dokkuTeamHostsFixtures = {
  threeTeams: [
    { teamId: 3, teamName: "s26-01", host: "dokku-01.cs.ucsb.edu" },
    { teamId: 4, teamName: "s26-02", host: "dokku-02.cs.ucsb.edu" },
    { teamId: 5, teamName: "s26-03", host: "" },
  ],
};

export { dokkuTeamHostsFixtures };

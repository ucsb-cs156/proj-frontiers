import TeamsCSVUploadResult from "main/components/Teams/TeamsCSVUploadResult";

export default {
  title: "components/Teams/TeamsCSVUploadResult",
  component: TeamsCSVUploadResult,
};

export const MissingTeams = {
  args: {
    result: {
      created: 3,
      existing: 1,
      rejected: [],
      noTeam: ["noteam@ucsb.edu", "other@ucsb.edu"],
    },
  },
};

export const MissingTeamsAndRejectedStudents = {
  args: {
    result: {
      ...MissingTeams.args.result,
      rejected: ["not-on-roster@ucsb.edu"],
    },
  },
};

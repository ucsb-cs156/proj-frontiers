import React from "react";
import DokkuAdminEmailsCard from "main/components/Dokku/DokkuAdminEmailsCard";
import { dokkuAdminEmailsFixtures } from "fixtures/dokkuAdminEmailsFixtures";
import { http, HttpResponse } from "msw";

export default {
  title: "components/Dokku/DokkuAdminEmailsCard",
  component: DokkuAdminEmailsCard,
};

const Template = (args) => {
  return <DokkuAdminEmailsCard {...args} />;
};

export const NoApps = Template.bind({});
NoApps.args = {
  courseId: 7,
};
NoApps.parameters = {
  msw: [
    http.get("/api/dokku/adminemails", () => {
      return HttpResponse.json([], { status: 200 });
    }),
  ],
};

// Three apps that can be matched, and one whose team has no dokku host
export const FourApps = Template.bind({});
FourApps.args = {
  courseId: 7,
};
FourApps.parameters = {
  msw: [
    http.get("/api/dokku/adminemails", () => {
      return HttpResponse.json(dokkuAdminEmailsFixtures.fourApps, {
        status: 200,
      });
    }),
  ],
};

// Generate Script lists the two emails that are left out of the script
export const UnsafeEmails = Template.bind({});
UnsafeEmails.args = {
  courseId: 7,
};
UnsafeEmails.parameters = {
  msw: [
    http.get("/api/dokku/adminemails", () => {
      return HttpResponse.json(
        dokkuAdminEmailsFixtures.oneAppWithUnsafeEmails,
        { status: 200 },
      );
    }),
  ],
};

import React from "react";
import CollapsibleCard from "main/components/Common/CollapsibleCard";

export default {
  title: "components/Common/CollapsibleCard",
  component: CollapsibleCard,
};

const Template = (args) => {
  return (
    <CollapsibleCard {...args}>
      <p>
        Click the header line, or move to it with the Tab key and press Enter or
        Space, to close this card and to open it again.
      </p>
      <label htmlFor="collapsible-card-story-input" className="form-label">
        What is typed here is kept while the card is closed
      </label>
      <input
        id="collapsible-card-story-input"
        className="form-control"
        type="text"
      />
    </CollapsibleCard>
  );
};

export const Open = Template.bind({});
Open.args = {
  title: "Set Dokku Hosts",
};

export const Closed = Template.bind({});
Closed.args = {
  title: "Set Dokku Hosts",
  defaultOpen: false,
};

export const RemembersWhetherOpen = Template.bind({});
RemembersWhetherOpen.args = {
  title: "Opens or closes as it was left, after a reload",
  defaultOpen: false,
  storageKey: "storybook.CollapsibleCard.RemembersWhetherOpen",
};

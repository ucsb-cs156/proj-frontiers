import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{t}from"./jsx-runtime-DeHZSEgm.js";import{c as n,t as r}from"./hooks-DbiMXMg5.js";import{d as i,i as a}from"./iframe-D9jCYVMn.js";import{n as o,t as s}from"./TeamsForm-B2OcxF2M.js";import{n as c,t as l}from"./TeamsFixtures-GrCRSmCf.js";var u,d,f,p,m,h,g,_,v,y,b,x,S,C,w;function T(){return(T=e((()=>{i(),r(),o(),l(),u=t(),{expect:d,fn:f,userEvent:p,within:m}=__STORYBOOK_MODULE_TEST__,h={title:`components/Teams/TeamsForm`,component:s,argTypes:{initialContents:{control:`object`,description:`Values to prefill: name and isStaffTeam.`},buttonLabel:{control:`text`,description:`The label of the submit button.`},cancelDisabled:{control:`boolean`,description:`Whether to hide the Cancel button.`},submitAction:{table:{disable:!0}},suppressMemoryRouter:{table:{disable:!0}}},args:{buttonLabel:`Create`,cancelDisabled:!1,submitAction:f(),suppressMemoryRouter:!0}},g=()=>{let e=n();return(0,u.jsxs)(`p`,{className:`mt-3 mb-0 text-muted`,"data-testid":`TeamsForm-story-path`,children:[`Current path: `,e.pathname,e.search]})},_=({initialContents:e,submitAction:t,buttonLabel:n,cancelDisabled:r})=>(0,u.jsx)(a,{initialEntries:[`/instructor/courses/7?tab=teams`,`/story/teams-form`],initialIndex:1,children:(0,u.jsxs)(`div`,{style:{maxWidth:`32rem`},children:[(0,u.jsx)(s,{initialContents:e,submitAction:t,buttonLabel:n,cancelDisabled:r}),(0,u.jsx)(g,{})]})}),v=_.bind({}),y=_.bind({}),y.args={initialContents:{name:c.teams[0].name,isStaffTeam:!1},buttonLabel:`Update`},b=_.bind({}),b.args={initialContents:{name:c.staffTeam.name,isStaffTeam:c.staffTeam.isStaffTeam},buttonLabel:`Update`},x=_.bind({}),x.args={cancelDisabled:!0},S=_.bind({}),S.play=async({args:e,canvasElement:t})=>{let n=m(t);await p.click(n.getByTestId(`TeamsForm-submit`)),await d(await n.findByText(`Team Name is required.`)).toBeInTheDocument(),await d(e.submitAction).not.toHaveBeenCalled()},C=_.bind({}),C.play=async({args:e,canvasElement:t})=>{let n=m(t);await p.type(n.getByTestId(`TeamsForm-name`),`team-c`),await p.click(n.getByTestId(`TeamsForm-isStaffTeam`)),await p.click(n.getByTestId(`TeamsForm-submit`)),await d(e.submitAction).toHaveBeenCalledTimes(1),await d(e.submitAction.mock.calls[0][0]).toEqual({name:`team-c`,isStaffTeam:!0})},w=[`Create`,`Edit`,`EditStaffTeam`,`CancelDisabled`,`NameRequired`,`SubmitStaffTeam`],v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`({
  initialContents,
  submitAction,
  buttonLabel,
  cancelDisabled
}) => <MemoryRouter initialEntries={["/instructor/courses/7?tab=teams", "/story/teams-form"]} initialIndex={1}>
    <div style={{
    maxWidth: "32rem"
  }}>
      <TeamsForm initialContents={initialContents} submitAction={submitAction} buttonLabel={buttonLabel} cancelDisabled={cancelDisabled} />
      <CurrentPath />
    </div>
  </MemoryRouter>`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`({
  initialContents,
  submitAction,
  buttonLabel,
  cancelDisabled
}) => <MemoryRouter initialEntries={["/instructor/courses/7?tab=teams", "/story/teams-form"]} initialIndex={1}>
    <div style={{
    maxWidth: "32rem"
  }}>
      <TeamsForm initialContents={initialContents} submitAction={submitAction} buttonLabel={buttonLabel} cancelDisabled={cancelDisabled} />
      <CurrentPath />
    </div>
  </MemoryRouter>`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`({
  initialContents,
  submitAction,
  buttonLabel,
  cancelDisabled
}) => <MemoryRouter initialEntries={["/instructor/courses/7?tab=teams", "/story/teams-form"]} initialIndex={1}>
    <div style={{
    maxWidth: "32rem"
  }}>
      <TeamsForm initialContents={initialContents} submitAction={submitAction} buttonLabel={buttonLabel} cancelDisabled={cancelDisabled} />
      <CurrentPath />
    </div>
  </MemoryRouter>`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`({
  initialContents,
  submitAction,
  buttonLabel,
  cancelDisabled
}) => <MemoryRouter initialEntries={["/instructor/courses/7?tab=teams", "/story/teams-form"]} initialIndex={1}>
    <div style={{
    maxWidth: "32rem"
  }}>
      <TeamsForm initialContents={initialContents} submitAction={submitAction} buttonLabel={buttonLabel} cancelDisabled={cancelDisabled} />
      <CurrentPath />
    </div>
  </MemoryRouter>`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`({
  initialContents,
  submitAction,
  buttonLabel,
  cancelDisabled
}) => <MemoryRouter initialEntries={["/instructor/courses/7?tab=teams", "/story/teams-form"]} initialIndex={1}>
    <div style={{
    maxWidth: "32rem"
  }}>
      <TeamsForm initialContents={initialContents} submitAction={submitAction} buttonLabel={buttonLabel} cancelDisabled={cancelDisabled} />
      <CurrentPath />
    </div>
  </MemoryRouter>`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`({
  initialContents,
  submitAction,
  buttonLabel,
  cancelDisabled
}) => <MemoryRouter initialEntries={["/instructor/courses/7?tab=teams", "/story/teams-form"]} initialIndex={1}>
    <div style={{
    maxWidth: "32rem"
  }}>
      <TeamsForm initialContents={initialContents} submitAction={submitAction} buttonLabel={buttonLabel} cancelDisabled={cancelDisabled} />
      <CurrentPath />
    </div>
  </MemoryRouter>`,...C.parameters?.docs?.source}}}})))()}T();export{x as CancelDisabled,v as Create,y as Edit,b as EditStaffTeam,S as NameRequired,C as SubmitStaffTeam,w as __namedExportsOrder,h as default};
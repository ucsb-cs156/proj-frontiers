import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{t}from"./jsx-runtime-DeHZSEgm.js";import{c as n,t as r}from"./hooks-DbiMXMg5.js";import{d as i,i as a}from"./iframe-8LWyKx3g.js";import{n as o,t as s}from"./rosterStudentFixtures-BGiYVUm5.js";import{n as c,t as l}from"./TeamMemberForm-BJOBig0p.js";var u,d,f,p,m,h,g,_,v,y,b,x,S,C;function w(){return(w=e((()=>{i(),r(),c(),s(),u=t(),{expect:d,fn:f,userEvent:p,within:m}=__STORYBOOK_MODULE_TEST__,h={title:`components/Teams/TeamMemberForm`,component:l,argTypes:{rosterStudents:{control:`object`,description:`The roster students offered in the dropdown.`},initialContents:{control:`object`,description:`Values to prefill, e.g. { rosterStudentId: 4 }.`},buttonLabel:{control:`text`,description:`The label of the submit button.`},cancelDisabled:{control:`boolean`,description:`Whether to hide the Cancel button.`},submitAction:{table:{disable:!0}},suppressMemoryRouter:{table:{disable:!0}}},args:{rosterStudents:o.threeStudents,buttonLabel:`Add Member`,cancelDisabled:!1,submitAction:f(),suppressMemoryRouter:!0}},g=()=>{let e=n();return(0,u.jsxs)(`p`,{className:`mt-3 mb-0 text-muted`,"data-testid":`TeamMemberForm-story-path`,children:[`Current path: `,e.pathname,e.search]})},_=({initialContents:e,rosterStudents:t,submitAction:n,buttonLabel:r,cancelDisabled:i})=>(0,u.jsx)(a,{initialEntries:[`/instructor/courses/7?tab=teams`,`/story/team-member-form`],initialIndex:1,children:(0,u.jsxs)(`div`,{style:{maxWidth:`32rem`},children:[(0,u.jsx)(l,{initialContents:e,rosterStudents:t,submitAction:n,buttonLabel:r,cancelDisabled:i}),(0,u.jsx)(g,{})]})}),v=_.bind({}),y=_.bind({}),y.args={initialContents:{rosterStudentId:o.threeStudents[1].id}},b=_.bind({}),b.args={cancelDisabled:!0},x=_.bind({}),x.play=async({args:e,canvasElement:t})=>{let n=m(t);await p.click(n.getByTestId(`TeamMemberForm-submit`)),await d(n.getByTestId(`RosterStudentDropdown`)).toHaveClass(`is-invalid`),await d(e.submitAction).not.toHaveBeenCalled()},S=_.bind({}),S.play=async({args:e,canvasElement:t})=>{let n=m(t);await p.type(n.getByTestId(`RosterStudentDropdown`),`Emma`),await p.click(await n.findByRole(`option`,{name:/Emma Watson/})),await p.click(n.getByTestId(`TeamMemberForm-submit`)),await d(e.submitAction).toHaveBeenCalledTimes(1),await d(e.submitAction.mock.calls[0][0]).toEqual({rosterStudentId:o.threeStudents[2].id})},C=[`SelectStudent`,`PrefilledStudent`,`CancelDisabled`,`SelectionRequired`,`SubmitSelectedStudent`],v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`({
  initialContents,
  rosterStudents,
  submitAction,
  buttonLabel,
  cancelDisabled
}) => <MemoryRouter initialEntries={["/instructor/courses/7?tab=teams", "/story/team-member-form"]} initialIndex={1}>
    <div style={{
    maxWidth: "32rem"
  }}>
      <TeamMemberForm initialContents={initialContents} rosterStudents={rosterStudents} submitAction={submitAction} buttonLabel={buttonLabel} cancelDisabled={cancelDisabled} />
      <CurrentPath />
    </div>
  </MemoryRouter>`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`({
  initialContents,
  rosterStudents,
  submitAction,
  buttonLabel,
  cancelDisabled
}) => <MemoryRouter initialEntries={["/instructor/courses/7?tab=teams", "/story/team-member-form"]} initialIndex={1}>
    <div style={{
    maxWidth: "32rem"
  }}>
      <TeamMemberForm initialContents={initialContents} rosterStudents={rosterStudents} submitAction={submitAction} buttonLabel={buttonLabel} cancelDisabled={cancelDisabled} />
      <CurrentPath />
    </div>
  </MemoryRouter>`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`({
  initialContents,
  rosterStudents,
  submitAction,
  buttonLabel,
  cancelDisabled
}) => <MemoryRouter initialEntries={["/instructor/courses/7?tab=teams", "/story/team-member-form"]} initialIndex={1}>
    <div style={{
    maxWidth: "32rem"
  }}>
      <TeamMemberForm initialContents={initialContents} rosterStudents={rosterStudents} submitAction={submitAction} buttonLabel={buttonLabel} cancelDisabled={cancelDisabled} />
      <CurrentPath />
    </div>
  </MemoryRouter>`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`({
  initialContents,
  rosterStudents,
  submitAction,
  buttonLabel,
  cancelDisabled
}) => <MemoryRouter initialEntries={["/instructor/courses/7?tab=teams", "/story/team-member-form"]} initialIndex={1}>
    <div style={{
    maxWidth: "32rem"
  }}>
      <TeamMemberForm initialContents={initialContents} rosterStudents={rosterStudents} submitAction={submitAction} buttonLabel={buttonLabel} cancelDisabled={cancelDisabled} />
      <CurrentPath />
    </div>
  </MemoryRouter>`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`({
  initialContents,
  rosterStudents,
  submitAction,
  buttonLabel,
  cancelDisabled
}) => <MemoryRouter initialEntries={["/instructor/courses/7?tab=teams", "/story/team-member-form"]} initialIndex={1}>
    <div style={{
    maxWidth: "32rem"
  }}>
      <TeamMemberForm initialContents={initialContents} rosterStudents={rosterStudents} submitAction={submitAction} buttonLabel={buttonLabel} cancelDisabled={cancelDisabled} />
      <CurrentPath />
    </div>
  </MemoryRouter>`,...S.parameters?.docs?.source}}}})))()}w();export{b as CancelDisabled,y as PrefilledStudent,v as SelectStudent,x as SelectionRequired,S as SubmitSelectedStudent,C as __namedExportsOrder,h as default};
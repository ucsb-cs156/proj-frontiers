import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{t}from"./jsx-runtime-DeHZSEgm.js";import{n,t as r}from"./DokkuUsersListHeaderForm-B79awphH.js";var i,a,o,s,c,l,u,d,f,p,m;function h(){return(h=e((()=>{n(),i=t(),{expect:a,fn:o,userEvent:s,within:c}=__STORYBOOK_MODULE_TEST__,l={title:`components/Dokku/DokkuUsersListHeaderForm`,component:r,argTypes:{initialContents:{control:`text`,description:`The current header: lines placed at the start of dokku_users_list.csv.`},buttonLabel:{control:`text`,description:`The label of the submit button.`},submitAction:{table:{disable:!0}}},args:{initialContents:``,buttonLabel:`Save Header`,submitAction:o()}},u=e=>(0,i.jsx)(`div`,{style:{maxWidth:`40rem`},children:(0,i.jsx)(r,{...e})}),d=u.bind({}),f=u.bind({}),f.args={initialContents:`eci-staff,dokku-00
guest-project,dokku-01`},p=u.bind({}),p.args={initialContents:`eci-staff,dokku-00`},p.play=async({args:e,canvasElement:t})=>{let n=c(t),r=n.getByTestId(`DokkuUsersListHeaderForm-dokkuUsersListHeader`);await s.type(r,`{enter}guest-project,dokku-01`),await s.click(n.getByTestId(`DokkuUsersListHeaderForm-submit`)),await a(e.submitAction).toHaveBeenCalledTimes(1),await a(e.submitAction.mock.calls[0][0]).toEqual({dokkuUsersListHeader:`eci-staff,dokku-00
guest-project,dokku-01`})},m=[`Empty`,`Prefilled`,`SubmitEditedHeader`],d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`args => <div style={{
  maxWidth: "40rem"
}}>
    <DokkuUsersListHeaderForm {...args} />
  </div>`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`args => <div style={{
  maxWidth: "40rem"
}}>
    <DokkuUsersListHeaderForm {...args} />
  </div>`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`args => <div style={{
  maxWidth: "40rem"
}}>
    <DokkuUsersListHeaderForm {...args} />
  </div>`,...p.parameters?.docs?.source}}}})))()}h();export{d as Empty,f as Prefilled,p as SubmitEditedHeader,m as __namedExportsOrder,l as default};
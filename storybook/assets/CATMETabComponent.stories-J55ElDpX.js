import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{c as t,s as n}from"./cookieStore-DbJA6w0O.js";import{n as r,t as i}from"./http-Zwpwawt5.js";import{n as a,t as o}from"./catmeAuditFixtures-CoipMDgw.js";import{n as s,t as c}from"./CATMETabComponent-DO9G-MDf.js";var l,u,d,f,p,m,h,g;function _(){return(_=e((()=>{s(),a(),r(),t(),l={title:`components/TabComponent/CATMETabComponent`,component:c},u={args:{courseId:7,testIdPrefix:`InstructorCourseShowPage`},parameters:{msw:[i.post(`/api/catme/audit`,()=>n.json(o.differences)),i.post(`/api/catme/createteams`,()=>n.json({message:`Job Launched: 42`}))]}},d={...u,args:{...u.args,courseViewPath:`staff`}},f={...u,parameters:{msw:[i.post(`/api/catme/createteams`,()=>n.json(o.differences))]}},p={...u,parameters:{msw:[i.post(`/api/catme/createteams`,()=>n.json({message:`The CATME file has missing or ambiguous team assignments. Export a fresh TeamMaker file with a Team Name column or a Rater Practice section.`},{status:422}))]}},m={...u,parameters:{msw:[i.post(`/api/catme/audit`,()=>n.json(o.clean))]}},h={...u,parameters:{msw:[i.post(`/api/catme/audit`,()=>n.json({message:`The uploaded file was not in a recognized CATME TeamMaker CSV format.`},{status:422}))]}},g=[`Default`,`StaffJobsLink`,`TeamUploadAuditDifferences`,`TeamUploadInvalidFile`,`NoDifferences`,`InvalidFile`],u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  args: {
    courseId: 7,
    testIdPrefix: "InstructorCourseShowPage"
  },
  parameters: {
    msw: [http.post("/api/catme/audit", () => HttpResponse.json(catmeAuditFixtures.differences)), http.post("/api/catme/createteams", () => HttpResponse.json({
      message: "Job Launched: 42"
    }))]
  }
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  ...Default,
  args: {
    ...Default.args,
    courseViewPath: "staff"
  }
}`,...d.parameters?.docs?.source}}},f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  ...Default,
  parameters: {
    msw: [http.post("/api/catme/createteams", () => HttpResponse.json(catmeAuditFixtures.differences))]
  }
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  ...Default,
  parameters: {
    msw: [http.post("/api/catme/createteams", () => HttpResponse.json({
      message: "The CATME file has missing or ambiguous team assignments. Export a fresh TeamMaker file with a Team Name column or a Rater Practice section."
    }, {
      status: 422
    }))]
  }
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  ...Default,
  parameters: {
    msw: [http.post("/api/catme/audit", () => HttpResponse.json(catmeAuditFixtures.clean))]
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  ...Default,
  parameters: {
    msw: [http.post("/api/catme/audit", () => HttpResponse.json({
      message: "The uploaded file was not in a recognized CATME TeamMaker CSV format."
    }, {
      status: 422
    }))]
  }
}`,...h.parameters?.docs?.source}}}})))()}_();export{u as Default,h as InvalidFile,m as NoDifferences,d as StaffJobsLink,f as TeamUploadAuditDifferences,p as TeamUploadInvalidFile,g as __namedExportsOrder,l as default};
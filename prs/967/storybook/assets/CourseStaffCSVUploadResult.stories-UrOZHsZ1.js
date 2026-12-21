import{n as e,r as t}from"./rolldown-runtime-DkW27tQK.js";import{n,t as r}from"./CourseStaffCSVUploadResult-DsqNoeNz.js";var i=t({AllRejected:()=>c,AllValid:()=>o,MixedResults:()=>s,__namedExportsOrder:()=>l,default:()=>a}),a,o,s,c,l;function u(){return(u=e((()=>{n(),a={title:`components/CourseStaff/CourseStaffCSVUploadResult`,component:r},o={args:{result:{count:2,errors:[]}}},s={args:{result:{count:2,errors:[{row:3,email:`existing@example.com`,message:`Email is already on this course's staff.`},{row:4,email:`new@example.com`,message:`Email is repeated in this CSV file.`},{row:5,email:``,message:`Email is required.`}]}}},c={args:{result:{...s.args.result,count:0}}},l=[`AllValid`,`MixedResults`,`AllRejected`],o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    result: {
      count: 2,
      errors: []
    }
  }
}`,...o.parameters?.docs?.source}}},s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    result: {
      count: 2,
      errors: [{
        row: 3,
        email: "existing@example.com",
        message: "Email is already on this course's staff."
      }, {
        row: 4,
        email: "new@example.com",
        message: "Email is repeated in this CSV file."
      }, {
        row: 5,
        email: "",
        message: "Email is required."
      }]
    }
  }
}`,...s.parameters?.docs?.source}}},c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    result: {
      ...MixedResults.args.result,
      count: 0
    }
  }
}`,...c.parameters?.docs?.source}}}})))()}export{s as n,u as r,i as t};
import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{n as t,t as n}from"./CATMEAuditResults-Cg8YMJlq.js";import{n as r,t as i}from"./catmeAuditFixtures-CoipMDgw.js";var a,o,s,c,l;function u(){return(u=e((()=>{t(),r(),a={title:`components/CATME/CATMEAuditResults`,component:n},o={args:{result:i.differences}},s={args:{result:i.clean}},c={args:{result:{...i.clean,studentsToAdd:i.differences.studentsToAdd}}},l=[`Differences`,`NoDifferences`,`AdditionsOnly`],o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    result: catmeAuditFixtures.differences
  }
}`,...o.parameters?.docs?.source}}},s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    result: catmeAuditFixtures.clean
  }
}`,...s.parameters?.docs?.source}}},c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{
  args: {
    result: {
      ...catmeAuditFixtures.clean,
      studentsToAdd: catmeAuditFixtures.differences.studentsToAdd
    }
  }
}`,...c.parameters?.docs?.source}}}})))()}u();export{c as AdditionsOnly,o as Differences,s as NoDifferences,l as __namedExportsOrder,a as default};
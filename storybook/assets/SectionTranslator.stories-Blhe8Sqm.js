import{a as e,n as t}from"./rolldown-runtime-DkW27tQK.js";import{t as n}from"./react-Q1GcV6wX.js";import{c as r,s as i}from"./cookieStore-DbJA6w0O.js";import{n as a,t as o}from"./http-Zwpwawt5.js";import{t as s}from"./jsx-runtime-DeHZSEgm.js";import{n as c,t as l}from"./SectionTranslator-y1fGYw8r.js";import{n as u,t as d}from"./sectionsFixtures-BI1mnQ3p.js";var f,p,m,h,g,_,v;function y(){return(y=t((()=>{f=e(n()),c(),d(),a(),r(),p=s(),m={title:`components/Sections/SectionTranslator`,component:l},h=e=>{let[t,n]=(0,f.useState)(e.section);return(0,p.jsx)(l,{...e,section:t,onChange:e=>{n(e),console.log(`Section changed to: `,e)}})},g=h.bind({}),g.args={courseId:7,section:``},g.parameters={msw:[o.get(`/api/courses/7/sections`,()=>i.json(u.threeSections,{status:200}))]},_=h.bind({}),_.args={courseId:7,section:`0200`},_.parameters={msw:[o.get(`/api/courses/7/sections`,()=>i.json(u.threeSections,{status:200}))]},v=[`NoTranslationYet`,`WithTranslation`],g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`args => {
  const [section, setSection] = useState(args.section);
  return <SectionTranslator {...args} section={section} onChange={value => {
    setSection(value);
    console.log("Section changed to: ", value);
  }} />;
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`args => {
  const [section, setSection] = useState(args.section);
  return <SectionTranslator {...args} section={section} onChange={value => {
    setSection(value);
    console.log("Section changed to: ", value);
  }} />;
}`,..._.parameters?.docs?.source}}}})))()}y();export{g as NoTranslationYet,_ as WithTranslation,v as __namedExportsOrder,m as default};
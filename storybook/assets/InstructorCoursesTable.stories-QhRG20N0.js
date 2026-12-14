import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{t}from"./react-Q1GcV6wX.js";import{c as n,s as r}from"./cookieStore-DbJA6w0O.js";import{n as i,t as a}from"./http-Zwpwawt5.js";import{t as o}from"./jsx-runtime-DeHZSEgm.js";import{I as s,L as c}from"./query-3DVxnQPj.js";import{f as l,p as u}from"./iframe-DoD3djLM.js";import{i as d,r as f}from"./currentUserFixtures-CwZ841cI.js";import{r as p,t as m}from"./schoolFixtures-DA5vLC0r.js";import{n as h,t as g}from"./coursesFixtures-DvxoBbYq.js";import{n as _,t as v}from"./InstructorCoursesTable-BCO7rI1m.js";var y,b,x,S,C,w,T,E,D;function O(){return(O=e((()=>{t(),_(),h(),d(),i(),n(),u(),c(),m(),y=o(),b={title:`components/Courses/InstructorCoursesTable`,component:v},x=({children:e})=>{let t=new l({defaultOptions:{queries:{retry:!1}}});return(0,y.jsx)(s,{client:t,children:e})},S=e=>(0,y.jsx)(x,{children:(0,y.jsx)(v,{...e})}),C=S.bind({}),w=S.bind({}),T=S.bind({}),E=S.bind({}),C.args={courses:g.severalCourses,currentUser:f.adminUser,storybook:!0,enableInstructorUpdate:!0},w.args={courses:g.severalCourses,currentUser:f.instructorUser,storybook:!0},w.parameters={msw:[a.get(`/api/systemInfo/schools`,()=>r.json(p,{status:200}))]},T.args={courses:[],currentUser:f.adminUser,storybook:!0,enableInstructorUpdate:!0},T.parameters={},C.args={courses:g.severalCourses,currentUser:f.adminUser,storybook:!0,enableInstructorUpdate:!0},C.parameters={msw:[a.put(`/api/courses/updateInstructor`,({request:e})=>(window.alert(`Would have made HTTP request: ${e.method} ${e.url}`),r.text(`Mocked response for storybook`,{status:200}))),a.get(`/api/systemInfo/schools`,()=>r.json(p,{status:200}))]},E.args={courses:g.severalCourses,currentUser:f.adminUser,storybook:!0,enableInstructorUpdate:!0},E.parameters={msw:[a.put(`/api/courses/updateInstructor`,({request:e})=>(window.alert(`Would have made HTTP request: ${e.method} ${e.url}`),r.json({message:`Email must belong to either an instructor or admin`,type:`IllegalArgumentException`},{status:400}))),a.get(`/api/systemInfo/schools`,()=>r.json(p,{status:200}))]},D=[`AdminUser`,`InstructorUser`,`EmptyTable`,`AdminUserWithBadEmailError`],C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`args => {
  return <QueryWrapper>
      <InstructorCoursesTable {...args} />
    </QueryWrapper>;
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`args => {
  return <QueryWrapper>
      <InstructorCoursesTable {...args} />
    </QueryWrapper>;
}`,...w.parameters?.docs?.source}}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`args => {
  return <QueryWrapper>
      <InstructorCoursesTable {...args} />
    </QueryWrapper>;
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`args => {
  return <QueryWrapper>
      <InstructorCoursesTable {...args} />
    </QueryWrapper>;
}`,...E.parameters?.docs?.source}}}})))()}O();export{C as AdminUser,E as AdminUserWithBadEmailError,T as EmptyTable,w as InstructorUser,D as __namedExportsOrder,b as default};
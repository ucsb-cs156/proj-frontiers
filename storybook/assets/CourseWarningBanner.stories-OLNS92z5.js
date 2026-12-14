import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{t}from"./react-Q1GcV6wX.js";import{c as n,s as r}from"./cookieStore-DbJA6w0O.js";import{n as i,t as a}from"./http-Zwpwawt5.js";import{t as o}from"./jsx-runtime-DeHZSEgm.js";import{I as s,L as c}from"./query-3DVxnQPj.js";import{f as l,p as u}from"./iframe-DoD3djLM.js";import{n as d,t as f}from"./CourseWarningBanner-kQ1MTpQr.js";import{a as p,i as m,n as h,r as g,t as _}from"./courseWarningFixtures-BhNSAu1k.js";var v,y,b,x,S,C,w,T;function E(){return(E=e((()=>{t(),i(),n(),d(),h(),u(),c(),v=o(),y={title:`components/Courses/CourseWarningBanner`,component:f},b=e=>{let t=new l;return(0,v.jsx)(s,{client:t,children:(0,v.jsx)(f,{...e})})},x=b.bind({}),S=b.bind({}),C=b.bind({}),w=b.bind({}),x.args={courseId:1},x.parameters={msw:{handlers:[a.get(`/api/courses/warnings/1`,()=>r.json(p))]}},S.args={courseId:1},S.parameters={msw:{handlers:[a.get(`/api/courses/warnings/1`,()=>r.json(_))]}},C.args={courseId:1,orgName:`ucsb-cs156-s26`},C.parameters={msw:{handlers:[a.get(`/api/courses/warnings/1`,()=>r.json(g)),a.post(`/api/courses/warnings/hideBasePermissionWarning/1`,()=>r.json({message:`hideBasePermissionWarning set to true for course with id 1`}))]}},w.args={courseId:1,orgName:`ucsb-cs156-s26`},w.parameters={msw:{handlers:[a.get(`/api/courses/warnings/1`,()=>r.json(m)),a.post(`/api/courses/warnings/hideFreePlanWarning/1`,({request:e})=>(window.alert(`Would have made HTTP request: ${e.method} ${e.url}`),r.json({message:`hideFreePlanWarning set to true for course with id 1`},{status:200})))]}},T=[`Default`,`Empty`,`DefaultBasePermissionWarning`,`FreePlanWarning`],x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`args => {
  const queryClient = new QueryClient();
  return <QueryClientProvider client={queryClient}>
      <CourseWarningBanner {...args} />
    </QueryClientProvider>;
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`args => {
  const queryClient = new QueryClient();
  return <QueryClientProvider client={queryClient}>
      <CourseWarningBanner {...args} />
    </QueryClientProvider>;
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`args => {
  const queryClient = new QueryClient();
  return <QueryClientProvider client={queryClient}>
      <CourseWarningBanner {...args} />
    </QueryClientProvider>;
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`args => {
  const queryClient = new QueryClient();
  return <QueryClientProvider client={queryClient}>
      <CourseWarningBanner {...args} />
    </QueryClientProvider>;
}`,...w.parameters?.docs?.source}}}})))()}E();export{x as Default,C as DefaultBasePermissionWarning,S as Empty,w as FreePlanWarning,T as __namedExportsOrder,y as default};
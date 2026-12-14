import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{c as t,s as n}from"./cookieStore-DbJA6w0O.js";import{n as r,t as i}from"./http-Zwpwawt5.js";import{t as a}from"./jsx-runtime-DeHZSEgm.js";import{I as o,L as s}from"./query-3DVxnQPj.js";import{f as c,p as l}from"./iframe-DoD3djLM.js";import{n as u,t as d}from"./Container-BNJuMtut.js";import{n as f,t as p}from"./systemInfoFixtures-CqcXGIiM.js";import{i as m,n as h}from"./currentUserFixtures-CwZ841cI.js";import{n as g,t as _}from"./coursesFixtures-DvxoBbYq.js";import{n as v,t as y}from"./OnboardingSelectCoursesComponent-Bn-5aUYF.js";var b,x,S,C,w,T,E,D,O,k;function A(){return(A=e((()=>{l(),s(),u(),r(),t(),p(),v(),g(),m(),b=a(),{fn:x}=__STORYBOOK_MODULE_TEST__,S={title:`components/Onboarding/OnboardingSelectCoursesComponent`,component:y},C=({children:e})=>{let t=new c({defaultOptions:{queries:{retry:!1,cacheTime:0}}});return(0,b.jsx)(o,{client:t,children:e})},w=e=>(0,b.jsx)(C,{children:(0,b.jsx)(d,{children:(0,b.jsx)(y,{...e})})}),T=w.bind({}),T.parameters={msw:{handlers:[i.get(`/api/currentUser`,()=>n.json(h.userOnly)),i.get(`/api/systemInfo`,()=>n.json(f.showingNeither)),i.get(`/api/courses/list`,()=>n.json(_.oneRosterStudentWithEachStatus)),i.put(`/api/rosterstudents/joinCourse`,()=>n.json(`Joining course successful`,{status:202}))]}},E=w.bind({}),E.parameters={msw:{handlers:[i.get(`/api/currentUser`,()=>n.json(h.userOnly)),i.get(`/api/systemInfo`,()=>n.json(f.showingNeither)),i.get(`/api/courses/list`,()=>n.json([]))]}},D=w.bind({}),D.args={courses:_.oneRosterStudentWithEachStatus,onJoinCourse:x(),onViewInvite:x(),onContinue:x()},O=w.bind({}),O.args={courses:[],onContinue:x()},k=[`Default`,`NoCourses`,`PreviewWithCourses`,`PreviewNoCourses`],T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`args => <QueryWrapper>
    <Container>
      <OnboardingSelectCoursesComponent {...args} />
    </Container>
  </QueryWrapper>`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`args => <QueryWrapper>
    <Container>
      <OnboardingSelectCoursesComponent {...args} />
    </Container>
  </QueryWrapper>`,...E.parameters?.docs?.source}}},D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`args => <QueryWrapper>
    <Container>
      <OnboardingSelectCoursesComponent {...args} />
    </Container>
  </QueryWrapper>`,...D.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`args => <QueryWrapper>
    <Container>
      <OnboardingSelectCoursesComponent {...args} />
    </Container>
  </QueryWrapper>`,...O.parameters?.docs?.source}}}})))()}A();export{T as Default,E as NoCourses,O as PreviewNoCourses,D as PreviewWithCourses,k as __namedExportsOrder,S as default};
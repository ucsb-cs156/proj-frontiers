import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{c as t,s as n}from"./cookieStore-Dm3dKRj7.js";import{n as r,t as i}from"./http-qU44F79g.js";import{t as a}from"./jsx-runtime-DeHZSEgm.js";import{I as o,L as s}from"./query-3DVxnQPj.js";import{l as c,u as l}from"./iframe-ypSI1zmb.js";import{n as u,t as d}from"./Container-BNJuMtut.js";import{n as f,t as p}from"./systemInfoFixtures-CqcXGIiM.js";import{n as m,t as h}from"./OnboardingSelectSchoolComponent-DNYDUy23.js";var g,_,v,y,b,x,S,C;function w(){return(w=e((()=>{m(),l(),s(),u(),r(),t(),p(),g=a(),_={title:`components/Onboarding/OnboardingSelectSchoolComponent`,component:h},v=({children:e})=>{let t=new c({defaultOptions:{queries:{retry:!1,cacheTime:0}}});return(0,g.jsx)(o,{client:t,children:e})},y=()=>(0,g.jsx)(v,{children:(0,g.jsx)(d,{children:(0,g.jsx)(h,{})})}),b=y.bind({}),b.parameters={msw:{handlers:[i.get(`/api/systemInfo`,()=>n.json(f.withActiveDirectoryAndGoogle))]}},x=y.bind({}),x.parameters={msw:{handlers:[i.get(`/api/systemInfo`,()=>n.json(f.showingNeither))]}},S=y.bind({}),S.parameters={msw:{handlers:[i.get(`/api/systemInfo`,()=>n.json(f.withActiveDirectory))]}},C=[`Default`,`NoActiveDirectory`,`NoGoogle`],b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`() => <QueryWrapper>
    <Container>
      <OnboardingSelectSchoolComponent />
    </Container>
  </QueryWrapper>`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`() => <QueryWrapper>
    <Container>
      <OnboardingSelectSchoolComponent />
    </Container>
  </QueryWrapper>`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`() => <QueryWrapper>
    <Container>
      <OnboardingSelectSchoolComponent />
    </Container>
  </QueryWrapper>`,...S.parameters?.docs?.source}}}})))()}w();export{b as Default,x as NoActiveDirectory,S as NoGoogle,C as __namedExportsOrder,_ as default};
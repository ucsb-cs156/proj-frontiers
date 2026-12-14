import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{c as t,s as n}from"./cookieStore-DbJA6w0O.js";import{n as r,t as i}from"./http-Zwpwawt5.js";import{t as a}from"./jsx-runtime-DeHZSEgm.js";import{I as o,L as s}from"./query-3DVxnQPj.js";import{f as c,p as l}from"./iframe-BXK7ENyz.js";import{n as u,t as d}from"./Container-BNJuMtut.js";import{n as f,t as p}from"./systemInfoFixtures-CqcXGIiM.js";import{n as m,t as h}from"./OnboardingSelectSchoolComponent-BndkRy44.js";var g,_,v,y,b,x,S,C,w,T;function E(){return(E=e((()=>{m(),l(),s(),u(),r(),t(),p(),g=a(),{fn:_}=__STORYBOOK_MODULE_TEST__,v={title:`components/Onboarding/OnboardingSelectSchoolComponent`,component:h},y=({children:e})=>{let t=new c({defaultOptions:{queries:{retry:!1,cacheTime:0}}});return(0,g.jsx)(o,{client:t,children:e})},b=e=>(0,g.jsx)(y,{children:(0,g.jsx)(d,{children:(0,g.jsx)(h,{...e})})}),x=b.bind({}),x.parameters={msw:{handlers:[i.get(`/api/systemInfo`,()=>n.json(f.withActiveDirectoryAndGoogle))]}},S=b.bind({}),S.parameters={msw:{handlers:[i.get(`/api/systemInfo`,()=>n.json(f.showingNeither))]}},C=b.bind({}),C.parameters={msw:{handlers:[i.get(`/api/systemInfo`,()=>n.json(f.withActiveDirectory))]}},w=b.bind({}),w.args={onSignIn:_()},w.parameters=x.parameters,T=[`Default`,`NoActiveDirectory`,`NoGoogle`,`Preview`],x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`args => <QueryWrapper>
    <Container>
      <OnboardingSelectSchoolComponent {...args} />
    </Container>
  </QueryWrapper>`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`args => <QueryWrapper>
    <Container>
      <OnboardingSelectSchoolComponent {...args} />
    </Container>
  </QueryWrapper>`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`args => <QueryWrapper>
    <Container>
      <OnboardingSelectSchoolComponent {...args} />
    </Container>
  </QueryWrapper>`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`args => <QueryWrapper>
    <Container>
      <OnboardingSelectSchoolComponent {...args} />
    </Container>
  </QueryWrapper>`,...w.parameters?.docs?.source}}}})))()}E();export{x as Default,S as NoActiveDirectory,C as NoGoogle,w as Preview,T as __namedExportsOrder,v as default};
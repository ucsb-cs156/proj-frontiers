import{a as e,n as t}from"./rolldown-runtime-DkW27tQK.js";import{t as n}from"./react-Q1GcV6wX.js";import{t as r}from"./jsx-runtime-DeHZSEgm.js";import{n as i,t as a}from"./CoursesTable-D4txBLw_.js";import{n as o,t as s}from"./coursesFixtures-DvxoBbYq.js";var c,l,u,d,f,p,m;function h(){return(h=t((()=>{c=e(n()),i(),o(),l=r(),u={title:`components/Courses/CoursesTable`,component:a},d=e=>{let[t,n]=c.useState(!1);return(0,l.jsx)(a,{isLoading:()=>t,joinCallback:()=>{window.alert(`Join button pressed!`),n(!0),setTimeout(()=>{n(!1)},5e3)},...e})},f=d.bind({}),p=d.bind({}),f.args={courses:[]},f.parameters={},p.args={courses:s.oneCourseWithEachStatus},p.parameters={},m=[`Empty`,`ManyCourses`],f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`args => {
  let [loading, setLoading] = React.useState(false);
  let joinCallback = () => {
    window.alert("Join button pressed!");
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
    }, 5000);
  };
  const isLoading = () => loading;
  return <CoursesTable isLoading={isLoading} joinCallback={joinCallback} {...args} />;
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`args => {
  let [loading, setLoading] = React.useState(false);
  let joinCallback = () => {
    window.alert("Join button pressed!");
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
    }, 5000);
  };
  const isLoading = () => loading;
  return <CoursesTable isLoading={isLoading} joinCallback={joinCallback} {...args} />;
}`,...p.parameters?.docs?.source}}}})))()}h();export{f as Empty,p as ManyCourses,m as __namedExportsOrder,u as default};
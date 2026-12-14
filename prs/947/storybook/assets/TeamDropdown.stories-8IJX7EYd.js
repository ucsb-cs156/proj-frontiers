import{a as e,n as t}from"./rolldown-runtime-DkW27tQK.js";import{t as n}from"./react-Q1GcV6wX.js";import{t as r}from"./jsx-runtime-DeHZSEgm.js";import{n as i,t as a}from"./TeamDropdown-CjEeEWfG.js";import{n as o,t as s}from"./TeamsFixtures-GrCRSmCf.js";var c,l,u,d,f,p;function m(){return(m=t((()=>{c=e(n()),i(),s(),l=r(),u={title:`components/Teams/TeamDropdown`,component:a},d=e=>{let[t,n]=(0,c.useState)(e.value);return(0,c.useEffect)(()=>{n(e.value)},[e.value]),(0,l.jsx)(a,{...e,value:t,onChange:t=>{n(t),e.onChange(t)}})},f=d.bind({}),f.args={teams:o.teams,value:o.teams[0].name,onChange:e=>{console.log(`Selected team: `,e)},isInvalid:!1},p=[`Default`],f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`args => {
  const [value, setValue] = useState(args.value);
  useEffect(() => {
    setValue(args.value);
  }, [args.value]);
  return <TeamDropdown {...args} value={value} onChange={newValue => {
    setValue(newValue);
    args.onChange(newValue);
  }} />;
}`,...f.parameters?.docs?.source}}}})))()}m();export{f as Default,p as __namedExportsOrder,u as default};
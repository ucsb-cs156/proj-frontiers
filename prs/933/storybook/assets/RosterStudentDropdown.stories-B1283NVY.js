import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{t}from"./react-Q1GcV6wX.js";import{t as n}from"./jsx-runtime-DeHZSEgm.js";import{n as r,t as i}from"./rosterStudentFixtures-BGiYVUm5.js";import{n as a,t as o}from"./RosterStudentDropdown-CxU3Gjhu.js";var s,c,l,u,d,f,p,m,h,g;function _(){return(_=e((()=>{s=t(),a(),i(),c=n(),{fn:l}=__STORYBOOK_MODULE_TEST__,u={title:`components/RosterStudent/RosterStudentDropdown`,component:o,argTypes:{rosterStudents:{control:`object`,description:`The roster students offered as options.`},value:{control:!1,description:`The starting value: a roster student id, typed text, or an empty string.`},isInvalid:{control:`boolean`,description:`Whether to show the input with invalid styling.`},onChange:{table:{disable:!0}}},args:{rosterStudents:r.threeStudents,value:``,isInvalid:!1,onChange:l()}},d=({value:e,onChange:t,isInvalid:n,...r})=>{let[i,a]=(0,s.useState)(e),l=e=>{a(e),t(e)};return(0,c.jsxs)(`div`,{style:{maxWidth:`24rem`},children:[(0,c.jsx)(o,{...r,value:i,onChange:l,isInvalid:n}),n&&(0,c.jsx)(`div`,{className:`invalid-feedback d-block`,children:`Select a student.`}),(0,c.jsxs)(`p`,{className:`mt-3 mb-0`,"data-testid":`RosterStudentDropdown-story-value`,children:[`Current value: `,i===``?`(none)`:JSON.stringify(i)]})]})},f=d.bind({}),f.args={rosterStudents:[]},p=d.bind({}),m=d.bind({}),m.args={value:r.threeStudents[1].id},h=d.bind({}),h.args={isInvalid:!0},g=[`EmptyRoster`,`PopulatedRoster`,`PreselectedStudent`,`InvalidInput`],f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`({
  value: initialValue,
  onChange,
  isInvalid,
  ...args
}) => {
  const [value, setValue] = useState(initialValue);
  const handleChange = newValue => {
    setValue(newValue);
    onChange(newValue);
  };
  return <div style={{
    maxWidth: "24rem"
  }}>
      <RosterStudentDropdown {...args} value={value} onChange={handleChange} isInvalid={isInvalid} />
      {isInvalid && <div className="invalid-feedback d-block">Select a student.</div>}
      <p className="mt-3 mb-0" data-testid="RosterStudentDropdown-story-value">
        Current value: {value === "" ? "(none)" : JSON.stringify(value)}
      </p>
    </div>;
}`,...f.parameters?.docs?.source}}},p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`({
  value: initialValue,
  onChange,
  isInvalid,
  ...args
}) => {
  const [value, setValue] = useState(initialValue);
  const handleChange = newValue => {
    setValue(newValue);
    onChange(newValue);
  };
  return <div style={{
    maxWidth: "24rem"
  }}>
      <RosterStudentDropdown {...args} value={value} onChange={handleChange} isInvalid={isInvalid} />
      {isInvalid && <div className="invalid-feedback d-block">Select a student.</div>}
      <p className="mt-3 mb-0" data-testid="RosterStudentDropdown-story-value">
        Current value: {value === "" ? "(none)" : JSON.stringify(value)}
      </p>
    </div>;
}`,...p.parameters?.docs?.source}}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`({
  value: initialValue,
  onChange,
  isInvalid,
  ...args
}) => {
  const [value, setValue] = useState(initialValue);
  const handleChange = newValue => {
    setValue(newValue);
    onChange(newValue);
  };
  return <div style={{
    maxWidth: "24rem"
  }}>
      <RosterStudentDropdown {...args} value={value} onChange={handleChange} isInvalid={isInvalid} />
      {isInvalid && <div className="invalid-feedback d-block">Select a student.</div>}
      <p className="mt-3 mb-0" data-testid="RosterStudentDropdown-story-value">
        Current value: {value === "" ? "(none)" : JSON.stringify(value)}
      </p>
    </div>;
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`({
  value: initialValue,
  onChange,
  isInvalid,
  ...args
}) => {
  const [value, setValue] = useState(initialValue);
  const handleChange = newValue => {
    setValue(newValue);
    onChange(newValue);
  };
  return <div style={{
    maxWidth: "24rem"
  }}>
      <RosterStudentDropdown {...args} value={value} onChange={handleChange} isInvalid={isInvalid} />
      {isInvalid && <div className="invalid-feedback d-block">Select a student.</div>}
      <p className="mt-3 mb-0" data-testid="RosterStudentDropdown-story-value">
        Current value: {value === "" ? "(none)" : JSON.stringify(value)}
      </p>
    </div>;
}`,...h.parameters?.docs?.source}}}})))()}_();export{f as EmptyRoster,h as InvalidInput,p as PopulatedRoster,m as PreselectedStudent,g as __namedExportsOrder,u as default};
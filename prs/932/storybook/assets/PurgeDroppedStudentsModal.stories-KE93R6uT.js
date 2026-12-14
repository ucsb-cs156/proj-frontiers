import{a as e,n as t}from"./rolldown-runtime-DkW27tQK.js";import{t as n}from"./react-Q1GcV6wX.js";import{t as r}from"./jsx-runtime-DeHZSEgm.js";import{n as i,t as a}from"./Button-BIrVpqVJ.js";import{n as o,t as s}from"./PurgeDroppedStudentsModal-C8q3XgTV.js";var c,l,u,d,f,p;function m(){return(m=t((()=>{c=e(n()),i(),o(),l=r(),u={title:`components/RosterStudent/PurgeDroppedStudentsModal`,component:s},d=e=>{let[t,n]=(0,c.useState)(!1);return(0,l.jsxs)(`div`,{children:[(0,l.jsx)(a,{variant:`danger`,onClick:()=>n(!0),children:`Open Modal`}),(0,l.jsx)(s,{showModal:t,toggleShowModal:n,...e})]})},f=d.bind({}),f.args={droppedCount:3,onSubmitAction:e=>{console.log(`Submit was clicked with data: `,e),window.alert(`Submit was clicked with data: `+JSON.stringify(e))}},p=[`Default`],f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`args => {
  const [modal, setModalState] = useState(false);
  return <div>
      <Button variant="danger" onClick={() => setModalState(true)}>
        Open Modal
      </Button>
      <PurgeDroppedStudentsModal showModal={modal} toggleShowModal={setModalState} {...args} />
    </div>;
}`,...f.parameters?.docs?.source}}}})))()}m();export{f as Default,p as __namedExportsOrder,u as default};
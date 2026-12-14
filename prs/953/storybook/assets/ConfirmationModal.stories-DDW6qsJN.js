import{a as e,n as t}from"./rolldown-runtime-DkW27tQK.js";import{t as n}from"./react-Q1GcV6wX.js";import{t as r}from"./jsx-runtime-DeHZSEgm.js";import{n as i,t as a}from"./Button-BIrVpqVJ.js";import{n as o,t as s}from"./ConfirmationModal-Bol29aBJ.js";var c,l,u,d,f,p;function m(){return(m=t((()=>{c=e(n()),i(),o(),l=r(),u={title:`components/Common/ConfirmationModal`,component:s},d=e=>{let[t,n]=(0,c.useState)(!1);return(0,l.jsxs)(`div`,{children:[(0,l.jsx)(a,{onClick:()=>n(!0),children:`Open Modal`}),(0,l.jsx)(s,{showModal:t,setShowModal:n,...e,children:(0,l.jsx)(`p`,{children:`Any child will be placed in the body of the modal.`})})]})},f=d.bind({}),f.args={onYes:()=>{window.alert(`Clicked yes!`)}},p=[`Default`],f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`args => {
  const [modal, setModalState] = useState(false);
  return <div>
      <Button onClick={() => setModalState(true)}>Open Modal</Button>
      <ConfirmationModal showModal={modal} setShowModal={setModalState} {...args}>
        <p>Any child will be placed in the body of the modal.</p>
      </ConfirmationModal>
    </div>;
}`,...f.parameters?.docs?.source}}}})))()}m();export{f as Default,p as __namedExportsOrder,u as default};
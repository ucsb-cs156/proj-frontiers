import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{t}from"./jsx-runtime-DeHZSEgm.js";import{n,t as r}from"./coursesFixtures-DvxoBbYq.js";import{n as i,t as a}from"./UpdateInstructorForm-7s3Nc1uT.js";var o,s,c,l,u,d,f,p,m,h,g,_,v;function y(){return(y=e((()=>{i(),n(),o=t(),{expect:s,fn:c,userEvent:l,within:u}=__STORYBOOK_MODULE_TEST__,d=r.severalCourses[0],f={title:`components/Courses/UpdateInstructorForm`,component:a,argTypes:{initialContents:{control:`object`,description:`The course name and current instructor email to prefill.`},handleUpdateInstructor:{table:{disable:!0}}},args:{initialContents:{courseName:d.courseName,instructorEmail:d.instructorEmail},handleUpdateInstructor:c()}},p=e=>(0,o.jsx)(`div`,{style:{maxWidth:`32rem`},children:(0,o.jsx)(a,{...e})}),m=p.bind({}),h=p.bind({}),h.play=async({args:e,canvasElement:t})=>{let n=u(t),r=n.getByTestId(`update-instructor-email-input`);await l.clear(r),await l.type(r,`newinstructor@ucsb.edu`),await l.click(n.getByTestId(`update-instructor-submit-button`)),await s(e.handleUpdateInstructor).toHaveBeenCalledTimes(1),await s(e.handleUpdateInstructor.mock.calls[0][0]).toEqual({courseName:d.courseName,instructorEmail:`newinstructor@ucsb.edu`})},g=p.bind({}),g.play=async({args:e,canvasElement:t})=>{let n=u(t);await l.clear(n.getByTestId(`update-instructor-email-input`)),await l.click(n.getByTestId(`update-instructor-submit-button`)),await s(await n.findByText(`Instructor email is required.`)).toBeInTheDocument(),await s(e.handleUpdateInstructor).not.toHaveBeenCalled()},_=p.bind({}),_.play=async({args:e,canvasElement:t})=>{let n=u(t),r=n.getByTestId(`update-instructor-email-input`);await l.clear(r),await l.type(r,`not-an-email`),await l.click(n.getByTestId(`update-instructor-submit-button`)),await s(r.validity.typeMismatch).toBe(!0),await s(e.handleUpdateInstructor).not.toHaveBeenCalled()},v=[`Default`,`SubmitNewInstructor`,`EmailRequired`,`InvalidEmail`],m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`args => <div style={{
  maxWidth: "32rem"
}}>
    <UpdateInstructorForm {...args} />
  </div>`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`args => <div style={{
  maxWidth: "32rem"
}}>
    <UpdateInstructorForm {...args} />
  </div>`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`args => <div style={{
  maxWidth: "32rem"
}}>
    <UpdateInstructorForm {...args} />
  </div>`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`args => <div style={{
  maxWidth: "32rem"
}}>
    <UpdateInstructorForm {...args} />
  </div>`,..._.parameters?.docs?.source}}}})))()}y();export{m as Default,g as EmailRequired,_ as InvalidEmail,h as SubmitNewInstructor,v as __namedExportsOrder,f as default};
import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{c as t,s as n}from"./cookieStore-DbJA6w0O.js";import{n as r,t as i}from"./http-Zwpwawt5.js";import{n as a,r as o}from"./iframe-C7ZUWQjR.js";import{n as s,r as c}from"./CourseStaffCSVUploadResult.stories-UrOZHsZ1.js";import{n as l,t as u}from"./courseStaffFixtures-BmD9PArq.js";import{i as d,r as f}from"./currentUserFixtures-CwZ841cI.js";import{n as p,t as m}from"./coursesFixtures-DvxoBbYq.js";import{n as h,t as g}from"./StaffTabComponent-DoctMFcN.js";function _(e,t={}){let r=structuredClone(e),a=100;return{args:t,beforeEach:()=>{r=structuredClone(e),a=100;let t=window.open;return window.open=e=>(o(`Storybook preview: would open ${e}`),null),()=>{window.open=t}},parameters:{msw:{handlers:[i.get(`/api/coursestaff/course`,()=>n.json(r)),i.get(`/api/courses/emails`,({request:e})=>{let t=new URL(e.url).searchParams.get(`format`);return n.text(r.map(e=>e.email).join(t===`COMMA_SEPARATED`?`,`:`\r
`))}),i.post(`/api/coursestaff/post`,({request:e})=>{let t={...C,...Object.fromEntries(new URL(e.url).searchParams),id:a++};return r=[...r,t],n.json(t)}),i.post(`/api/coursestaff/upload/csv`,()=>{let e=+!r.some(e=>e.id===C.id);return e&&(r=[...r,structuredClone(C)]),n.json({count:e,errors:[]})}),i.put(`/api/coursestaff`,({request:e})=>{let t=new URL(e.url).searchParams;return r=r.map(e=>e.id===Number(t.get(`id`))?{...e,...Object.fromEntries(t),id:e.id}:e),n.json({})}),i.delete(`/api/coursestaff/delete`,({request:e})=>{let t=Number(new URL(e.url).searchParams.get(`id`));return r=r.filter(e=>e.id!==t),n.json({})})]}}}}var v,y,b,x,S,C,w,T,E,D,O,k,A,j,M,N,P,F,I;function L(){return(L=e((()=>{h(),d(),l(),p(),c(),r(),t(),a(),{expect:v,userEvent:y,within:b}=__STORYBOOK_MODULE_TEST__,x={...m.oneCourseWithEachStatus[0],id:7},S=u.threeStaff.map((e,t)=>({...e,course:x,githubLogin:[`johnprof`,`janeinstr`,null][t],orgStatus:[`OWNER`,`MEMBER`,`INVITED`][t]})),C={id:90,course:x,firstName:`Casey`,lastName:`Gaucho`,email:`caseygaucho@ucsb.edu`,githubLogin:null,orgStatus:`JOINCOURSE`},w={title:`components/TabComponent/StaffTabComponent`,component:g,args:{courseId:x.id,testIdPrefix:`StaffTabComponent`,currentUser:f.instructorUser,isInstructor:!0},argTypes:{courseId:{control:!1},currentUser:{control:!1},testIdPrefix:{control:!1}},parameters:{docs:{description:{component:`Standalone staff roster with instructor and non-instructor views. Search Mark, janeinstr, or an email; inspect status tooltips and switch the Emails format. Add, edit, and delete update the local roster and email list. Uploading any CSV adds the deterministic Casey Gaucho example (the file is not parsed). CSV help displays a preview toast. Reopening a story resets its data.`}}}},T=_(S),E={id:1,firstName:`Casey`,lastName:`Reviewer`,email:`staff.review@example.com`,orgStatus:`PENDING`},O={args:{testIdPrefix:`StaffTab`},loaders:[()=>(D=[E],{})],parameters:{msw:{handlers:[i.get(`/api/coursestaff/course`,()=>n.json(D)),i.get(`/api/courses/emails`,()=>n.text(D.map(e=>e.email).join(`,`))),i.post(`/api/coursestaff/post`,({request:e})=>{let t=new URL(e.url).searchParams,r=t.get(`email`).trim();if(D.some(e=>e.email===r))return n.json({message:`${r} is already on this course's staff. Enter a different email address to add another staff member.`},{status:409});let i={id:D.length+1,firstName:t.get(`firstName`),lastName:t.get(`lastName`),email:r,orgStatus:`PENDING`};return D=[...D,i],n.json(i)})]}},play:async({canvasElement:e})=>{let t=b(e.ownerDocument.body);await y.click(t.getByRole(`button`,{name:`Add Staff Member`})),await y.type(t.getByLabelText(`First Name`),`Casey`),await y.type(t.getByLabelText(`Last Name`),`Reviewer`),await y.type(t.getByLabelText(`Email`),E.email),await y.click(t.getByRole(`button`,{name:`Create`})),await v(t.findByRole(`alert`)).resolves.toHaveTextContent(`staff.review@example.com is already on this course's staff.`)}},k=_([]),A=_(S,{currentUser:f.userOnly,isInstructor:!1}),j=(e,t=200)=>[i.get(`/api/coursestaff/course`,()=>n.json(u.threeStaff)),i.get(`/api/courses/emails`,()=>n.text(`staff@example.com`)),i.post(`/api/coursestaff/upload/csv`,()=>n.json(e,{status:t}))],M={parameters:{msw:j(s.args.result)}},N={parameters:{msw:j({count:2,errors:[]})}},P={parameters:{msw:j({...s.args.result,count:0})}},F={parameters:{msw:j({message:`CSV headers do not match expected format. Expected: firstName,lastName,email`},400)}},I=[`InstructorStaff`,`DuplicateEmail`,`EmptyStaff`,`NonInstructor`,`CsvMixedResults`,`CsvAllValid`,`CsvAllRejected`,`CsvInvalidFile`],T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`staffStory(staff)`,...T.parameters?.docs?.source}}},O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  args: {
    testIdPrefix: "StaffTab"
  },
  loaders: [() => {
    duplicateStoryStaff = [existingStaff];
    return {};
  }],
  parameters: {
    msw: {
      handlers: [http.get("/api/coursestaff/course", () => HttpResponse.json(duplicateStoryStaff)), http.get("/api/courses/emails", () => HttpResponse.text(duplicateStoryStaff.map(member => member.email).join(","))), http.post("/api/coursestaff/post", ({
        request
      }) => {
        const params = new URL(request.url).searchParams;
        const email = params.get("email").trim();
        if (duplicateStoryStaff.some(member => member.email === email)) {
          return HttpResponse.json({
            message: \`\${email} is already on this course's staff. Enter a different email address to add another staff member.\`
          }, {
            status: 409
          });
        }
        const added = {
          id: duplicateStoryStaff.length + 1,
          firstName: params.get("firstName"),
          lastName: params.get("lastName"),
          email,
          orgStatus: "PENDING"
        };
        duplicateStoryStaff = [...duplicateStoryStaff, added];
        return HttpResponse.json(added);
      })]
    }
  },
  play: async ({
    canvasElement
  }) => {
    // The modal is rendered in a portal outside the story's canvas.
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(page.getByRole("button", {
      name: "Add Staff Member"
    }));
    await userEvent.type(page.getByLabelText("First Name"), "Casey");
    await userEvent.type(page.getByLabelText("Last Name"), "Reviewer");
    await userEvent.type(page.getByLabelText("Email"), existingStaff.email);
    await userEvent.click(page.getByRole("button", {
      name: "Create"
    }));
    await expect(page.findByRole("alert")).resolves.toHaveTextContent("staff.review@example.com is already on this course's staff.");
  }
}`,...O.parameters?.docs?.source}}},k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`staffStory([])`,...k.parameters?.docs?.source}}},A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`staffStory(staff, {
  currentUser: currentUserFixtures.userOnly,
  isInstructor: false
})`,...A.parameters?.docs?.source}}},M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: csvHandlers(MixedResults.args.result)
  }
}`,...M.parameters?.docs?.source}}},N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: csvHandlers({
      count: 2,
      errors: []
    })
  }
}`,...N.parameters?.docs?.source}}},P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: csvHandlers({
      ...MixedResults.args.result,
      count: 0
    })
  }
}`,...P.parameters?.docs?.source}}},F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: csvHandlers({
      message: "CSV headers do not match expected format. Expected: firstName,lastName,email"
    }, 400)
  }
}`,...F.parameters?.docs?.source}}}})))()}L();export{P as CsvAllRejected,N as CsvAllValid,F as CsvInvalidFile,M as CsvMixedResults,O as DuplicateEmail,k as EmptyStaff,T as InstructorStaff,A as NonInstructor,I as __namedExportsOrder,w as default};
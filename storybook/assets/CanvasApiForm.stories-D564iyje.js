import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{c as t,s as n}from"./cookieStore-DbJA6w0O.js";import{n as r,t as i}from"./http-Zwpwawt5.js";import{n as a,t as o}from"./CanvasApiForm-CCFBwAF3.js";var s,c,l,u,d;function f(){return(f=e((()=>{r(),t(),a(),{fn:s}=__STORYBOOK_MODULE_TEST__,c={title:`components/Settings/CanvasApiForm`,component:o,args:{courseId:1,submitAction:s().mockName(`submitAction`)},argTypes:{courseId:{control:!1},submitAction:{control:!1}}},l={parameters:{msw:{handlers:[i.get(`/api/courses/getCanvasInfo`,()=>n.json({canvasApiToken:``,canvasCourseId:``}))]}}},u={parameters:{msw:{handlers:[i.get(`/api/courses/getCanvasInfo`,()=>n.json({canvasApiToken:`********storybook-demo`,canvasCourseId:`1234567`}))]}}},d=[`Unconfigured`,`Configured`],l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: {
      handlers: [http.get("/api/courses/getCanvasInfo", () => HttpResponse.json({
        canvasApiToken: "",
        canvasCourseId: ""
      }))]
    }
  }
}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: {
      handlers: [http.get("/api/courses/getCanvasInfo", () => HttpResponse.json({
        canvasApiToken: "********storybook-demo",
        canvasCourseId: "1234567"
      }))]
    }
  }
}`,...u.parameters?.docs?.source}}}})))()}f();export{u as Configured,l as Unconfigured,d as __namedExportsOrder,c as default};
import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{c as t,s as n}from"./cookieStore-DbJA6w0O.js";import{n as r,t as i}from"./http-Zwpwawt5.js";import{n as a,t as o}from"./SlackTokenForm-CMA_Ym75.js";var s,c,l,u,d,f;function p(){return(p=e((()=>{r(),t(),a(),{fn:s}=__STORYBOOK_MODULE_TEST__,c={title:`components/Settings/SlackTokenForm`,component:o,args:{courseId:1,submitAction:s().mockName(`submitAction`)},argTypes:{courseId:{control:!1},submitAction:{control:!1}}},l={parameters:{msw:{handlers:[i.get(`/api/courses/slack/info`,()=>n.json({courseId:`1`,slackBotToken:``,slackTeamId:``,slackTeamName:``}))]}}},u={parameters:{msw:{handlers:[i.get(`/api/courses/slack/info`,()=>n.json({courseId:`1`,slackBotToken:`xoxb-********-demo`,slackTeamId:`TDEMO1234`,slackTeamName:`Storybook Demo Workspace`}))]}}},d={args:{errorMessage:`Slack rejected this token as invalid. Copy the Bot User OAuth Token (xoxb-...) from your Slack app's OAuth & Permissions page and try again. The token was not saved.`},parameters:l.parameters},f=[`Unconfigured`,`Configured`,`VerificationError`],l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: {
      handlers: [http.get("/api/courses/slack/info", () => HttpResponse.json({
        courseId: "1",
        slackBotToken: "",
        slackTeamId: "",
        slackTeamName: ""
      }))]
    }
  }
}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  parameters: {
    msw: {
      handlers: [http.get("/api/courses/slack/info", () => HttpResponse.json({
        courseId: "1",
        slackBotToken: "xoxb-********-demo",
        slackTeamId: "TDEMO1234",
        slackTeamName: "Storybook Demo Workspace"
      }))]
    }
  }
}`,...u.parameters?.docs?.source}}},d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  args: {
    errorMessage: "Slack rejected this token as invalid. Copy the Bot User OAuth Token (xoxb-...) from your Slack app's OAuth & Permissions page and try again. The token was not saved."
  },
  parameters: Unconfigured.parameters
}`,...d.parameters?.docs?.source}}}})))()}p();export{u as Configured,l as Unconfigured,d as VerificationError,f as __namedExportsOrder,c as default};
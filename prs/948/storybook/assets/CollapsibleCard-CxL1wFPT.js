import{a as e,n as t}from"./rolldown-runtime-DkW27tQK.js";import{t as n}from"./react-Q1GcV6wX.js";import{t as r}from"./jsx-runtime-DeHZSEgm.js";import{n as i,t as a}from"./Card-S4lsE0ya.js";import{a as o,n as s,t as c}from"./bs-BzyYaKng.js";function l(e,t){if(e)try{let t=window.localStorage.getItem(e);if(t===`true`||t===`false`)return t===`true`}catch{}return t}function u(e,t){try{window.localStorage.setItem(e,String(t))}catch{}}function d(){return(d=t((()=>{})))()}function f({title:e,children:t,defaultOpen:n=!0,className:r,testId:i=`CollapsibleCard`,storageKey:o,onOpenChange:d}){let[f,h]=(0,p.useState)(()=>l(o,n)),g=()=>{let e=!f;h(e),o&&u(o,e),d&&d(e)},_=(0,p.useId)(),v=`${_}-toggle`,y=`${_}-body`;return(0,m.jsxs)(a,{className:r,"data-testid":i,children:[(0,m.jsx)(a.Header,{as:`h5`,className:f?`p-0`:`p-0 border-bottom-0`,children:(0,m.jsxs)(`button`,{type:`button`,id:v,className:`d-flex w-100 align-items-center justify-content-between border-0 bg-transparent text-start text-reset fw-medium px-3 py-2`,"aria-expanded":f,"aria-controls":y,onClick:g,"data-testid":`${i}-toggle`,children:[(0,m.jsx)(`span`,{children:e}),f?(0,m.jsx)(c,{"aria-hidden":`true`,"data-testid":`${i}-open-icon`}):(0,m.jsx)(s,{"aria-hidden":`true`,"data-testid":`${i}-closed-icon`})]})}),(0,m.jsx)(`div`,{id:y,role:`region`,"aria-labelledby":v,hidden:!f,"data-testid":`${i}-body`,children:(0,m.jsx)(a.Body,{children:t})})]})}var p,m;function h(){return(h=t((()=>{p=e(n()),i(),o(),m=r(),f.__docgenInfo={description:`A card whose body can be closed, and opened again, by clicking anywhere on
its header line.

Accessibility (the WAI-ARIA "disclosure" pattern):
- The header is still a heading, so the card can be found by its heading.
  Inside the heading is a real button, so it can be reached with Tab and
  operated with Enter or Space, and it shows the browser's focus outline.
- The button says whether the card is open (aria-expanded) and which part
  of the page it opens and closes (aria-controls).
- A closed body has the hidden attribute, which takes it, and every control
  in it, out of the tab order and out of what a screen reader reads. It is
  not removed from the page, so what was typed in it is kept.
- The body is a region named after the button, so a screen reader can jump
  to it and announces which card it belongs to.
- The arrow that shows open or closed is decoration (aria-hidden); the state
  is in aria-expanded, and does not depend on colour.
- Opening and closing is not animated, so there is no motion to turn off.

title: the text of the header line.
defaultOpen: whether the card starts out open.
className: passed on to the card, e.g. "mt-3".
testId: the data-testid of the card; its button is \`\${testId}-toggle\` and
its body is \`\${testId}-body\`.
storageKey: if given, the key under which whether the card is open is kept
in the browser's local storage, so that the card is opened or closed as it
was left the next time the page is shown. Until the card has been opened or
closed, defaultOpen applies.
onOpenChange: if given, called with true or false each time the card is
opened or closed, e.g. to load what the card shows only once it is open.
A card that needs to know whether it starts out open can find out with
getStoredOpen(storageKey, defaultOpen), as the card itself does.`,methods:[],displayName:`CollapsibleCard`,props:{defaultOpen:{defaultValue:{value:`true`,computed:!1},required:!1},testId:{defaultValue:{value:`"CollapsibleCard"`,computed:!1},required:!1}}}})))()}export{d as i,h as n,l as r,f as t};
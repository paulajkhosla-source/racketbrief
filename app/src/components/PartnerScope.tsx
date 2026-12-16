"use client";

import { useEffect } from "react";

import { PARTNER_PREFIX } from "./partnerHref";

/**
 * Runs before hydration on /7op pages only. It keeps in-site navigation under /7op:
 * - prefixes same-origin root-relative links and form actions;
 * - router.push/replace navigations are prefixed by usePartnerHref in the components that call them.
 * Links to files (with an extension), /_next and /7op itself are left alone.
 */
const PREFIX_SCRIPT = `(function(){
  var P=${JSON.stringify(PARTNER_PREFIX)};
  function fix(u){
    if(typeof u!=="string"||u.charAt(0)!=="/"||u.charAt(1)==="/")return u;
    if(u===P||u.indexOf(P+"/")===0||u.indexOf(P+"?")===0||u.indexOf(P+"#")===0)return u;
    if(u.indexOf("/_next/")===0)return u;
    var path=u.split(/[?#]/)[0];
    if(/\\.[a-z0-9]+$/i.test(path))return u;
    return u==="/"?P:P+u;
  }
  function scan(root){
    if(!root||!root.querySelectorAll)return;
    var els=root.querySelectorAll("a[href^='/'],form[action^='/']");
    for(var i=0;i<els.length;i++){
      var el=els[i];
      if(el.tagName==="A"){var h=el.getAttribute("href"),n=fix(h);if(n!==h)el.setAttribute("href",n);}
      else{var a=el.getAttribute("action"),m=fix(a);if(m!==a)el.setAttribute("action",m);}
    }
    if(root.tagName==="A"&&root.getAttribute("href")){var h2=root.getAttribute("href"),n2=fix(h2);if(n2!==h2)root.setAttribute("href",n2);}
  }
  document.addEventListener("click",function(e){
    var a=e.target&&e.target.closest?e.target.closest("a[href]"):null;if(!a)return;
    var h=a.getAttribute("href"),n=fix(h);if(n!==h)a.setAttribute("href",n);
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    var t=a.getAttribute("target");if((t&&t!=="_self")||a.hasAttribute("download"))return;
    var cur=a.getAttribute("href");
    if(!cur||!(cur===P||cur.indexOf(P+"/")===0||cur.indexOf(P+"?")===0||cur.indexOf(P+"#")===0))return;
    var url=new URL(cur,location.href);
    if(url.pathname===location.pathname&&url.search===location.search&&url.hash)return;
    e.preventDefault();e.stopPropagation();
    location.assign(url.href);
  },true);
  document.addEventListener("submit",function(e){var f=e.target;if(f&&f.getAttribute){var a=f.getAttribute("action");if(a){var m=fix(a);if(m!==a)f.setAttribute("action",m);}}},true);
  function start(){
    scan(document);
    new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var m=ms[i];
      if(m.type==="attributes"){scan(m.target);}
      else{for(var j=0;j<m.addedNodes.length;j++){scan(m.addedNodes[j]);}}
    }}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["href","action"]});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();`;

/** Inline script in the /7op <head>: prefixes links and form actions, and keeps link clicks under /7op. */
export function PartnerPrefix() {
  return (
    <script id="rb-7op-prefix" dangerouslySetInnerHTML={{ __html: PREFIX_SCRIPT }} />
  );
}

/** Re-applies prefixes after hydration in case React restored server-rendered hrefs. */
export function PartnerScope() {
  useEffect(() => {
    const P = PARTNER_PREFIX;
    const fix = (u: string | null) => {
      if (!u || !u.startsWith("/") || u.startsWith("//")) return u;
      if (u === P || u.startsWith(`${P}/`) || u.startsWith(`${P}?`) || u.startsWith(`${P}#`)) return u;
      if (u.startsWith("/_next/")) return u;
      if (/\.[a-z0-9]+$/i.test(u.split(/[?#]/)[0])) return u;
      return u === "/" ? P : P + u;
    };
    document.querySelectorAll<HTMLAnchorElement>("a[href^='/']").forEach((a) => {
      const h = a.getAttribute("href");
      const n = fix(h);
      if (n !== h && n) a.setAttribute("href", n);
    });
    document.querySelectorAll<HTMLFormElement>("form[action^='/']").forEach((f) => {
      const a = f.getAttribute("action");
      const n = fix(a);
      if (n !== a && n) f.setAttribute("action", n);
    });
  }, []);
  return null;
}


"use strict";
window.WorkbenchConnection=Object.freeze({
  create(config={}){
    const key="image-workbench-connection",cookieName="iwb_connection";
    const file=location.protocol==="file:",configured=config.api;
    const base=configured||(file?"http://127.0.0.1:8765":location.origin);
    function origin(value){
      try{const url=new URL(value);return ["https:","http:"].includes(url.protocol)&&!url.username&&!url.password?url.origin:null;}catch{return null;}
    }
    let saved;
    try{saved=JSON.parse(localStorage.getItem(key)||"null");}catch{}
    if(!saved){
      try{const value=document.cookie.split("; ").find(item=>item.startsWith(cookieName+"="));
        if(value)saved=JSON.parse(decodeURIComponent(value.slice(cookieName.length+1)));}catch{}
    }
    let legacy;
    try{legacy=localStorage.getItem("image-api");}catch{}
    const temporary=value=>{try{return new URL(value).hostname.endsWith(".app.lhr.life");}catch{return false;}};
    const hasDiscovery=!!config.discoveryUrl;
    let mode=saved?.version===1&&["auto","manual"].includes(saved.mode)?saved.mode:
      (origin(legacy)&&(file||configured)&&!(hasDiscovery&&temporary(legacy))?"manual":"auto");
    let automatic=origin(saved?.autoApi)||base;
    let api=mode==="manual"?(origin(saved?.api)||origin(legacy)||base):automatic;
    let updated=Number(saved?.updatedAt)||0,callback=()=>{},pending=null,interval=null;
    const cookiePath=config.cookiePath||new URL(".",location.href).pathname;
    function persist(){
      const data={version:1,mode,api,autoApi:automatic,updatedAt:updated};
      try{localStorage.setItem(key,JSON.stringify(data));}catch{}
      if(!file)try{document.cookie=cookieName+"="+encodeURIComponent(JSON.stringify(data))+
        "; Max-Age=31536000; Path="+cookiePath+"; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");}catch{}
    }
    async function load(address){
      const url=new URL(address,location.href);url.searchParams.set("v",String(Date.now()));
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
      try{
        const response=await fetch(url,{cache:"no-store",credentials:"omit",signal:controller.signal});
        if(!response.ok)throw Error("服务地址配置暂时不可用");
        const data=await response.json(),next=origin(data.api),time=Date.parse(data.updated_at);
        if(data.version!==1||!next||!next.startsWith("https://")||!Number.isFinite(time))throw Error("服务地址配置无效");
        return {api:next,time};
      }finally{clearTimeout(timer);}
    }
    async function refresh(){
      if(mode!=="auto"||!hasDiscovery)return api;
      if(pending)return pending;
      pending=(async()=>{
        const addresses=[config.discoveryUrl,...(config.discoveryFallback?[config.discoveryFallback]:[])];
        const results=await Promise.allSettled(addresses.map(load));
        const available=results.filter(result=>result.status==="fulfilled").map(result=>result.value);
        if(mode==="auto"&&available.length){
          const latest=available.reduce((a,b)=>a.time>=b.time?a:b);
          if(latest.time>=updated){
            updated=latest.time;automatic=latest.api;
            const changed=api!==automatic;api=automatic;persist();
            if(changed)callback(api);
          }
        }
        return api;
      })().finally(()=>{pending=null;});
      return pending;
    }
    persist();
    return {
      get api(){return api;},get mode(){return mode;},
      refresh,
      setManual(value){const next=origin(value);if(!next)throw Error("服务地址无效");mode="manual";api=next;persist();return api;},
      async useAutomatic(){
        mode="auto";const changed=api!==automatic;api=automatic;persist();
        if(changed)callback(api);await refresh();return api;
      },
      start(listener){
        callback=listener;refresh();
        if(hasDiscovery&&!interval)interval=setInterval(refresh,60000);
        document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();});
      }
    };
  }
});

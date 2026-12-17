"use strict";
const iconPaths={
  import:'<rect x="3" y="4" width="15" height="16" rx="3"/><circle cx="8" cy="9" r="1.4"/><path d="m3 17 5-5 4 4 2-3M17 7h5m-2.5-2.5v5"/>',
  settings:'<path d="m9 3 1-1h4l1 1 .6 2.1 2 .9 2.1-.6 2 3.4-1.5 1.5v2.4l1.5 1.5-2 3.4-2.1-.6-2 .9L14 22h-4l-1-2.1-2-.9-2.1.6-2-3.4L4.4 15v-2.4L2.9 11.1l2-3.4 2.1.6 2-.9L9 3Z"/><circle cx="12" cy="12" r="3"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 6"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  split:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 4v16"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  before:'<path d="M3 10a9 9 0 1 1 2 9M3 3v7h7"/><path d="M12 7v5l3 2"/>',
  fit:'<path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
  expand:'<path d="M14 3h7v7M21 3l-7 7M10 21H3v-7M3 21l7-7"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
  contrast:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none"/>',
  undo:'<path d="m7 4-4 4 4 4M3 8h10a7 7 0 0 1 0 14"/>',
  redo:'<path d="m17 4 4 4-4 4M21 8H11a7 7 0 0 0 0 14"/>',
  reset:'<path d="M4 10a8 8 0 1 1 2 8M4 3v7h7"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
  file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6ZM14 2v6h6M8 13h8M8 17h5"/>',
  check:'<path d="m5 12 4 4L19 6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
  "arrow-right":'<path d="M4 12h16m-6-6 6 6-6 6"/>'
};
Object.assign(iconPaths,{
  "triangle-left":'<path d="m16 5-10 7 10 7Z" fill="currentColor" stroke="none"/>',
  "triangle-right":'<path d="m8 5 10 7-10 7Z" fill="currentColor" stroke="none"/>',
  tree:'<path d="M5 3v15h5M5 7h5M5 12h5"/><rect x="11" y="4" width="9" height="5" rx="1"/><rect x="11" y="15" width="9" height="5" rx="1"/>',
  folder:'<path d="M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/><path d="M3 8h18"/>',
  "arrow-left":'<path d="M20 12H4m6-6-6 6 6 6"/>',
  layers:'<path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  merge:'<path d="M6 3v5c0 4 6 4 6 8m6-13v5c0 4-6 4-6 8m-4 1 4 4 4-4M12 16v5"/>',
  save:'<path d="M4 3h13l4 4v14H3V3h1ZM7 3v6h10V3M7 21v-8h10v8"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
  screen:'<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  normal:'<rect x="4" y="4" width="11" height="11" rx="2"/><rect x="9" y="9" width="11" height="11" rx="2"/>',
  swap:'<path d="M7 3v18m-4-4 4 4 4-4M17 21V3m-4 4 4-4 4 4"/>'
});
const buttonCaptions={
  "open-file":"导入图片","open-layers":"图层","server-settings-toggle":"服务设置","connect-server":"连接","auto-server":"自动连接",
  "open-folder":"打开文件夹","folder-previous":"上一张","folder-next":"下一张",
  "choose-output-folder":"保存位置","use-downloads":"下载模式",
  "toggle-folder-tree":"图片树","folder-tree-edge":"收起","expand-folder-tree":"展开","collapse-folder-tree":"收起",
  "dismiss-error":"关闭","empty-upload":"导入图片","choose-original":"使用原图","back-to-gallery":"选合图",
  "compare-toggle":"单双图","peek-original":"看原图","peek-base":"微调前","direct-adjust":"图上调亮",
  "zoom-out":"缩小","zoom-level":"缩放","zoom-in":"放大","fit":"适合窗口","native":"原像素",
  "brightness-minus":"降低","brightness-plus":"提高","contrast-minus":"降低","contrast-plus":"提高",
  "undo":"撤销","redo":"重做","reset":"恢复预测","download":"下载 PNG","download-tif":"下载 TIF","recipe":"保存参数",
  "layer-preview-1":"查看图层 1","layer-preview-2":"查看图层 2",
  "layer-save-1":"暂存","layer-save-2":"暂存","layer-clear-1":"清除","layer-clear-2":"清除",
  "layer-undo":"撤销","layer-compose":"合成两层",
  "inspect-fit":"适合窗口","inspect-native":"原像素","inspect-choose":"选定","inspect-close":"关闭",
  "layer-view-1":"图层 1","layer-view-2":"图层 2","layer-view-merge":"合成",
  "layer-fit":"适合窗口","layer-native":"原像素","layer-close":"关闭",
  "blend-screen":"滤色","blend-normal":"正常","blend-add":"相加","layer-swap":"交换顺序",
  "layer-recipe":"保存参数","layer-download":"下载 PNG","layer-download-tif":"下载 TIF","layer-edit":"继续微调"
};
function addButtonCaption(element,caption=element.dataset.caption){
  if(!caption)return;
  element.dataset.caption=caption;element.classList.add("has-caption");
  let label=element.querySelector(":scope > .button-caption");
  if(!label){label=document.createElement("span");label.className="button-caption";element.append(label);}
  label.textContent=caption;
}
function paintIcon(element,name){
  element.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]||iconPaths.image}</svg>`;
  addButtonCaption(element);
}
const ui={
  viewer:{ids:["original-viewport","result-viewport"],mode:"fit",scale:1,x:0,y:0},
  inspector:{ids:["inspector-viewport"],mode:"fit",scale:1,x:0,y:0,id:null},
  peek:false,heldPeek:false,peekBase:false,heldBase:false,direct:false,baselineKey:null,
  tooltipTimer:null,tipTarget:null,feedbackTimer:null,
  render:{worker:null,disabled:location.protocol==="file:",inFlight:null,queued:null}
};
function geometry(context){
  const sizes=context.ids.map(id=>$(id)).filter(e=>e.clientWidth>0&&e.clientHeight>0)
    .map(e=>({width:e.clientWidth,height:e.clientHeight}));
  if(!sizes.length||!state.source)return null;
  const width=Math.min(...sizes.map(s=>s.width)),height=Math.min(...sizes.map(s=>s.height));
  const fit=Math.min((width-32)/state.source.width,(height-32)/state.source.height,1);
  return {width,height,fit:Math.max(.01,fit),iw:state.source.width,ih:state.source.height};
}
function contextVisible(context){return context===ui.viewer?!$("workspace").hidden:$("inspector").open;}
function layoutContext(context){
  if(!contextVisible(context))return;
  const g=geometry(context);if(!g)return;
  if(context.mode==="fit"){context.scale=g.fit;context.x=context.y=0;}
  const maxX=Math.max(0,(g.iw*context.scale-g.width)/2+16);
  const maxY=Math.max(0,(g.ih*context.scale-g.height)/2+16);
  context.x=Math.max(-maxX,Math.min(maxX,context.x));context.y=Math.max(-maxY,Math.min(maxY,context.y));
  for(const id of context.ids){
    const viewport=$(id),surface=viewport.querySelector(".canvas-surface");
    if(!viewport.clientWidth)continue;
    const x=(viewport.clientWidth-g.iw*context.scale)/2+context.x;
    const y=(viewport.clientHeight-g.ih*context.scale)/2+context.y;
    surface.style.transform=`translate3d(${x}px,${y}px,0) scale(${context.scale})`;
    surface.style.width=g.iw+"px";surface.style.height=g.ih+"px";
    viewport.classList.toggle("pannable",context.scale>g.fit*1.01);
    viewport.classList.toggle("tone-adjust",context===ui.viewer&&ui.direct);
  }
  if(context===ui.viewer){
    $("zoom-level").querySelector(".zoom-value").textContent=Math.round(context.scale*100)+"%";
    $("fit").classList.toggle("active",context.mode==="fit");
    $("fit").setAttribute("aria-pressed",String(context.mode==="fit"));
    const native=Math.abs(context.scale-1)<.0001;
    $("native").classList.toggle("active",native);$("native").setAttribute("aria-pressed",String(native));
  }
}
function resetViewer(native=false){
  ui.viewer.mode=native?"fixed":"fit";ui.viewer.scale=native?1:ui.viewer.scale;ui.viewer.x=ui.viewer.y=0;
  ui.peek=ui.heldPeek=ui.peekBase=ui.heldBase=false;updatePeek();layoutContext(ui.viewer);
}
function zoomContext(context,factor,point=null){
  const g=geometry(context);if(!g||!contextVisible(context))return;
  const previous=context.scale,next=Math.max(Math.max(.02,g.fit*.25),Math.min(8,previous*factor));
  const ax=point?point.x-g.width/2:0,ay=point?point.y-g.height/2:0,ratio=next/previous;
  context.x=context.x*ratio+ax*(1-ratio);context.y=context.y*ratio+ay*(1-ratio);
  context.scale=next;context.mode="fixed";layoutContext(context);
}
function updatePeek(){
  const active=ui.peek||ui.heldPeek;
  const base=!active&&(ui.peekBase||ui.heldBase);
  $("preview").classList.toggle("peek-source",active);
  $("preview").classList.toggle("peek-base",base);
  $("peek-original").classList.toggle("active",active);
  $("peek-original").setAttribute("aria-pressed",String(active));
  $("peek-base").classList.toggle("active",base);
  $("peek-base").setAttribute("aria-pressed",String(base));
}
function showAdjustedResult(){
  ui.peek=ui.peekBase=false;updatePeek();
}
function setDirectAdjust(active){
  ui.direct=active;$("direct-adjust").classList.toggle("active",active);
  $("direct-adjust").setAttribute("aria-pressed",String(active));layoutContext(ui.viewer);
}
function refreshTools(){
  for(const [id,key,lo,hi] of [["brightness","b",-150,150],["contrast","c",-50,100]]){
    const zero=(-lo)/(hi-lo)*100,value=(state[key]-lo)/(hi-lo)*100;
    $(id).style.setProperty("--start",Math.min(value,zero)+"%");
    $(id).style.setProperty("--end",Math.max(value,zero)+"%");
    $(id).parentElement.style.setProperty("--zero",zero+"%");
  }
  if(state.candidate){
    const index=state.session.candidates.findIndex(c=>c.id===state.candidate);
    if(state.candidate==="original")paintIcon($("selected-number"),"image");
    else $("selected-number").textContent=String(index+1);
    const key=state.sourceVersion+"/"+state.candidate;
    if(ui.baselineKey!==key){
      const canvas=$("baseline-canvas");canvas.width=state.source.width;canvas.height=state.source.height;
      canvas.getContext("2d").putImageData(mappedPixels(state.session.candidates[index].lut),0,0);
      ui.baselineKey=key;
    }
  }
}
function bindViewport(context,id){
  const viewport=$(id);let drag=null;
  viewport.addEventListener("wheel",event=>{
    if(!state.source||!contextVisible(context))return;
    event.preventDefault();const box=viewport.getBoundingClientRect();
    zoomContext(context,Math.exp(-Math.max(-200,Math.min(200,event.deltaY))*.002),
      {x:event.clientX-box.left,y:event.clientY-box.top});
  },{passive:false});
  viewport.addEventListener("pointerdown",event=>{
    const g=geometry(context);
    if(event.button!==0||!g||state.uploading)return;
    if(context===ui.viewer&&ui.direct){
      drag={mode:"tone",px:event.clientX,py:event.clientY,b:state.b};
      editTransaction={input:viewport,pushed:false};showAdjustedResult();
      viewport.classList.add("adjusting");
    }else{
      if(context.scale<=g.fit*1.01)return;
      drag={mode:"pan",px:event.clientX,py:event.clientY,x:context.x,y:context.y};
      viewport.classList.add("panning");
    }
    hideTooltip();viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener("pointermove",event=>{
    if(!drag)return;
    if(drag.mode==="tone"){
      const speed=event.altKey ? 0.1 : event.shiftKey ? 5 : 0.5;
      changeParameter("b",drag.b+(event.clientX-drag.px)*speed,viewport);return;
    }
    context.x=drag.x+event.clientX-drag.px;context.y=drag.y+event.clientY-drag.py;
    layoutContext(context);
  });
  const end=()=>{if(drag?.mode==="tone")editTransaction=null;drag=null;viewport.classList.remove("panning","adjusting");};
  viewport.addEventListener("pointerup",end);viewport.addEventListener("pointercancel",end);
  viewport.addEventListener("dblclick",()=>{
    if(!state.source||(context===ui.viewer&&ui.direct))return;
    context.mode=Math.abs(context.scale-1)<.001?"fit":"fixed";context.scale=1;context.x=context.y=0;
    layoutContext(context);
  });
}
function openInspector(id){
  if(!state.session||state.uploading)return;
  const candidate=state.session.candidates.find(c=>c.id===id);if(!candidate)return;
  hideTooltip();ui.inspector.id=id;
  const canvas=$("inspector-canvas");canvas.width=state.source.width;canvas.height=state.source.height;
  canvas.getContext("2d").putImageData(mappedPixels(candidate.lut),0,0);canvas.title=candidate.name;
  if(id==="original")paintIcon($("inspector-number"),"image");
  else $("inspector-number").textContent=String(state.session.candidates.filter(c=>c.id!=="original").indexOf(candidate)+1);
  if(!$("inspector").open)$("inspector").showModal();
  ui.inspector.mode="fit";ui.inspector.x=ui.inspector.y=0;layoutContext(ui.inspector);
  $("inspect-choose").focus({preventScroll:true});
}
function closeInspector(){hideTooltip();$("inspector").close();}
function chooseInspected(){const id=ui.inspector.id;closeInspector();choose(id);}
function prepareRenderer(){
  const renderer=ui.render;renderer.queued=null;
  if(renderer.disabled)return;
  if(!renderer.worker){
    try{
      const script=document.querySelector('script[src$="workspace-ui.js"]');
      renderer.worker=new Worker(new URL("./render-worker.js",script.src));
      renderer.worker.onmessage=({data})=>{
        renderer.inFlight=null;
        if(data.sourceVersion===state.sourceVersion && data.revision===state.revision){
          finishRender(new ImageData(new Uint8ClampedArray(data.pixels),data.width,data.height),data.revision);
        }
        dispatchQueuedRender();
      };
      renderer.worker.onerror=()=>{
        const job=renderer.queued||renderer.inFlight;
        renderer.worker.terminate();renderer.worker=null;renderer.disabled=true;renderer.inFlight=renderer.queued=null;
        if(job&&job.sourceVersion===state.sourceVersion&&job.revision===state.revision)finishRender(mappedPixels(job.lut),job.revision);
      };
    }catch{renderer.worker=null;renderer.disabled=true;return;}
  }
  const copy=new Uint8ClampedArray(state.source.data);
  renderer.worker.postMessage({type:"source",sourceVersion:state.sourceVersion,
    width:state.source.width,height:state.source.height,pixels:copy.buffer},[copy.buffer]);
}
function dispatchQueuedRender(){
  const renderer=ui.render,job=renderer.queued;
  if(!job||renderer.inFlight)return;
  renderer.queued=null;
  if(job.sourceVersion!==state.sourceVersion||job.revision!==state.revision)return;
  renderer.inFlight=job;renderer.worker.postMessage({type:"render",...job});
}
function renderInBackground(lut,revision){
  if(!ui.render.worker){finishRender(mappedPixels(lut),revision);return;}
  ui.render.queued={lut,revision,sourceVersion:state.sourceVersion};dispatchQueuedRender();
}
function downloadFeedback(status){
  clearTimeout(ui.feedbackTimer);$("download").dataset.state=status;
  paintIcon($("download"),status==="done"?"check":"download");
  paintIcon($("download-tif"),status==="done"?"check":"download");
  if(status==="done")ui.feedbackTimer=setTimeout(()=>downloadFeedback("idle"),1500);
}
function hideTooltip(){
  clearTimeout(ui.tooltipTimer);$("tooltip").hidden=true;
  if(ui.tipTarget)ui.tipTarget.removeAttribute("aria-describedby");ui.tipTarget=null;
}
function showTooltip(target,immediate=false){
  if(!target||target.disabled)return;
  hideTooltip();
  ui.tooltipTimer=setTimeout(()=>{
    if(!target.isConnected||target.disabled)return;
    const label=target.dataset.tip||target.getAttribute("title")||target.getAttribute("aria-label");
    if(!label)return;
    const tip=$("tooltip");tip.textContent=label+(target.dataset.keys?"  ·  "+target.dataset.keys:"");tip.hidden=false;
    const box=target.getBoundingClientRect(),rect=tip.getBoundingClientRect();
    tip.style.left=Math.max(8,Math.min(innerWidth-rect.width-8,box.left+(box.width-rect.width)/2))+"px";
    tip.style.top=(box.bottom+8+rect.height<innerHeight?box.bottom+8:Math.max(8,box.top-rect.height-8))+"px";
    target.setAttribute("aria-describedby","tooltip");ui.tipTarget=target;
  },immediate?0:260);
}
function resetParameter(key){
  const value=predictionParameters()[key];
  if(!state.candidate||state.uploading||state[key]===value)return;
  changeParameter(key,value);
}
function bindParameter(id,key){
  const input=$(id+"-number");let scrub=null;
  input.addEventListener("pointerdown",event=>{
    if(event.button!==0||event.pointerType==="touch"||!state.candidate||state.uploading)return;
    scrub={x:event.clientX,value:state[key],active:false,pointerId:event.pointerId};
  });
  input.addEventListener("pointermove",event=>{
    if(!scrub)return;
    const dx=event.clientX-scrub.x;
    if(!scrub.active && Math.abs(dx)<4)return;
    if(!scrub.active){scrub.active=true;input.setPointerCapture(event.pointerId);document.body.classList.add("scrubbing");hideTooltip();}
    event.preventDefault();const speed=event.altKey ? 0.1 : event.shiftKey ? 5 : 0.5;
    changeParameter(key,scrub.value+dx*speed,input);
  });
  const end=()=>{
    if(scrub?.active)editTransaction=null;
    scrub=null;document.body.classList.remove("scrubbing");
  };
  input.addEventListener("pointerup",end);input.addEventListener("pointercancel",end);input.addEventListener("blur",end);
  input.addEventListener("wheel",event=>{
    if(document.activeElement!==input||!state.candidate)return;
    event.preventDefault();if(!event.deltaY)return;
    changeParameter(key,state[key]+(event.deltaY<0?1:-1)*(event.shiftKey?10:1),input);
  },{passive:false});
  for(const element of [input,$(id)]){
    element.addEventListener("keydown",event=>{
      const arrows=element===input?["ArrowUp","ArrowDown"]:["ArrowUp","ArrowDown","ArrowRight","ArrowLeft"];
      if(!arrows.includes(event.key))return;
      event.preventDefault();
      const direction=["ArrowUp","ArrowRight"].includes(event.key)?1:-1;
      changeParameter(key,state[key]+direction*(event.shiftKey?10:1),element);
    });
    element.addEventListener("keyup",event=>{if(event.key.startsWith("Arrow"))editTransaction=null;});
  }
  for(const [suffix,direction] of [["minus",-1],["plus",1]]){
    $(id+"-"+suffix).addEventListener("click",event=>{
      changeParameter(key,state[key]+direction*(event.shiftKey?10:1));
    });
  }
}
function initializeWorkspaceUi(){
  for(const [id,caption] of Object.entries(buttonCaptions))$(id).dataset.caption=caption;
  for(const element of document.querySelectorAll("[data-icon]"))paintIcon(element,element.dataset.icon);
  for(const element of document.querySelectorAll("[data-caption]"))addButtonCaption(element);
  for(const element of document.querySelectorAll("button[title],summary[title],label[title]")){
    element.dataset.tip=element.title;element.removeAttribute("title");
  }
  for(const id of ui.viewer.ids)bindViewport(ui.viewer,id);
  bindViewport(ui.inspector,"inspector-viewport");
  $("zoom-in").addEventListener("click",()=>zoomContext(ui.viewer,1.25));
  $("zoom-out").addEventListener("click",()=>zoomContext(ui.viewer,.8));
  $("zoom-level").addEventListener("click",()=>resetViewer(false));
  $("compare-toggle").addEventListener("click",()=>{
    $("preview").classList.toggle("single");const split=!$("preview").classList.contains("single");
    $("compare-toggle").classList.toggle("active",split);$("compare-toggle").setAttribute("aria-pressed",String(split));
    layoutContext(ui.viewer);
  });
  $("peek-original").addEventListener("click",()=>{ui.peek=!ui.peek;ui.peekBase=false;updatePeek();});
  $("peek-base").addEventListener("click",()=>{ui.peekBase=!ui.peekBase;ui.peek=false;updatePeek();});
  $("direct-adjust").addEventListener("click",()=>setDirectAdjust(!ui.direct));
  bindParameter("brightness","b");bindParameter("contrast","c");
  $("inspect-close").addEventListener("click",closeInspector);$("inspect-choose").addEventListener("click",chooseInspected);
  $("inspect-fit").addEventListener("click",()=>{ui.inspector.mode="fit";layoutContext(ui.inspector);});
  $("inspect-native").addEventListener("click",()=>{ui.inspector.mode="fixed";ui.inspector.scale=1;ui.inspector.x=ui.inspector.y=0;layoutContext(ui.inspector);});
  $("inspector").addEventListener("click",event=>{if(event.target===$("inspector"))closeInspector();});
  $("inspector").addEventListener("close",hideTooltip);
  $("dismiss-error").addEventListener("click",()=>error());
  document.querySelector('label[for="brightness"]').addEventListener("dblclick",()=>resetParameter("b"));
  document.querySelector('label[for="contrast"]').addEventListener("dblclick",()=>resetParameter("c"));
  document.addEventListener("pointerover",event=>showTooltip(event.target.closest("button,summary,label")));
  document.addEventListener("pointerout",event=>{
    const control=event.target.closest("button,summary,label");
    if(!control?.contains(event.relatedTarget))hideTooltip();
  });
  document.addEventListener("focusin",event=>{
    const target=event.target.closest("button,summary,label");
    if(target?.matches(":focus-visible"))showTooltip(target,true);
  });
  document.addEventListener("focusout",hideTooltip);
  document.addEventListener("scroll",hideTooltip,true);
  document.addEventListener("pointerdown",event=>{
    const settings=document.querySelector(".server-settings");
    if(settings.open&&!settings.contains(event.target))settings.open=false;
  });
  window.addEventListener("resize",()=>{hideTooltip();layoutContext(ui.viewer);layoutContext(ui.inspector);});
  window.addEventListener("blur",()=>{ui.heldPeek=ui.heldBase=false;updatePeek();hideTooltip();});
  document.addEventListener("keyup",event=>{
    if(event.code==="Space")ui.heldPeek=false;
    if(event.code==="Backslash")ui.heldBase=false;
    updatePeek();
  });
  document.addEventListener("keydown",event=>{
    const typing=!!event.target.closest('input:not([type="range"]),textarea,[contenteditable=true]'),mod=event.ctrlKey||event.metaKey;
    if(mod&&event.key.toLowerCase()==="o"){
      event.preventDefault();if(!state.uploading&&!state.exporting){if($("inspector").open)closeInspector();$("file-input").click();}return;
    }
    if(mod&&event.key.toLowerCase()==="s"){
      event.preventDefault();if(!$("workspace").hidden&&!$("inspector").open&&!$("download").disabled)download("png");return;
    }
    if(event.key==="Escape"){
      hideTooltip();if($("inspector").open){closeInspector();event.preventDefault();return;}
      const settings=document.querySelector(".server-settings");if(settings.open){settings.open=false;return;}
      if(typing){event.target.blur();return;}if(!$("workspace").hidden)showGallery();return;
    }
    if(typing)return;
    if(mod&&event.key.toLowerCase()==="z"){
      event.preventDefault();if(!$("workspace").hidden&&!$("inspector").open)event.shiftKey?redoEdit():undoEdit();return;
    }
    if(mod&&event.key.toLowerCase()==="y"){
      event.preventDefault();if(!$("workspace").hidden&&!$("inspector").open)redoEdit();return;
    }
    if(state.uploading||!state.session)return;
    if(/^[1-3]$/.test(event.key)){event.preventDefault();const id=state.session.candidates.filter(c=>c.id!=="original")[Number(event.key)-1]?.id;
      if(!id)return;
      if($("inspector").open)openInspector(id);else choose(id);return;}
    if($("inspector").open)return;
    if(event.key==="0"){event.preventDefault();choose("original");return;}
    if(!$("workspace").hidden){
      if(event.code==="Space"){event.preventDefault();ui.heldPeek=true;updatePeek();}
      else if(event.code==="Backslash"){event.preventDefault();ui.heldBase=true;updatePeek();}
      else if(event.key.toLowerCase()==="b"){event.preventDefault();setDirectAdjust(!ui.direct);}
      else if(event.key.toLowerCase()==="f"){event.preventDefault();resetViewer(false);}
      else if(event.key==="+"||event.key==="="){event.preventDefault();zoomContext(ui.viewer,1.25);}
      else if(event.key==="-"||event.key==="_"){event.preventDefault();zoomContext(ui.viewer,.8);}
    }
  });
  $("large-candidates").addEventListener("keydown",event=>{
    if(!event.key.startsWith("Arrow"))return;
    const cards=[...$("large-candidates").querySelectorAll(".large-candidate")],index=cards.indexOf(document.activeElement);
    if(index<0)return;event.preventDefault();
    const columns=innerWidth<=760?1:2,delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[event.key];
    cards[Math.max(0,Math.min(cards.length-1,index+delta))].focus();
  });
  refreshTools();
}
initializeWorkspaceUi();

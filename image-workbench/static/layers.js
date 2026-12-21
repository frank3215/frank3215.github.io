"use strict";
const layersState={slots:[null,null],ready:false,busy:false,undo:null,db:null,
  view:"merge",mode:"screen",opacity:[1,1],swapped:false,pixels:[],
  revision:0,applied:-1,worker:null,inFlight:false,queued:null,
  preview:{mode:"fit",scale:1,x:0,y:0},urls:[null,null]};
function refreshLayers(){
  const ls=layersState,canSave=ls.ready&&!ls.busy&&!state.uploading&&!!state.candidate&&state.applied===state.revision;
  for(let i=0;i<2;i++){
    $("layer-save-"+(i+1)).disabled=!canSave;
    $("layer-clear-"+(i+1)).disabled=!ls.slots[i]||ls.busy||!ls.ready;
    $("layer-preview-"+(i+1)).disabled=!ls.slots[i]||ls.busy||state.uploading;
    $("layer-view-"+(i+1)).disabled=!ls.slots[i]||ls.busy;
    $("layer-opacity-"+(i+1)).disabled=ls.busy;
  }
  const both=ls.slots.every(Boolean);
  $("layer-compose").disabled=!both||ls.busy||state.uploading||!ls.ready;
  $("layer-view-merge").disabled=!both||ls.busy;
  for(const id of ["blend-screen","blend-normal","blend-add","layer-swap","layer-close"])$(id).disabled=ls.busy;
  $("layer-undo").disabled=!ls.undo||ls.busy||!ls.ready;
  const count=ls.slots.filter(Boolean).length;
  $("open-layers").classList.toggle("has-layers",!!count);
  // paintIcon replaces its children, so keep the compact count as an attribute.
  $("open-layers").dataset.count=count?String(count):"";
  $("open-layers").setAttribute("aria-label",`暂存图层与合成，已暂存 ${count} 个图层`);
}
function layerError(message=""){
  $("layer-error").textContent=message;$("layer-error").hidden=!message;
}
async function openLayerStore(){
  if(!("indexedDB" in window))throw new Error("本浏览器不支持图层持久暂存。");
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open("image-workbench-layers",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("slots",{keyPath:"slot"});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error("图层存储被其他窗口占用。"));
  });
}
function readLayerStore(db){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction("slots","readonly"),request=tx.objectStore("slots").getAll();
    tx.oncomplete=()=>resolve(request.result);tx.onerror=()=>reject(tx.error);
  });
}
function persistLayerSlots(slots){
  if(!layersState.db)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const tx=layersState.db.transaction("slots","readwrite"),store=tx.objectStore("slots");
    for(let i=0;i<2;i++)slots[i]?store.put({...slots[i],slot:i}):store.delete(i);
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
}
async function drawLayerThumbnail(i){
  const ls=layersState,slot=ls.slots[i],canvas=$("layer-thumb-"+(i+1));
  if(ls.urls[i])URL.revokeObjectURL(ls.urls[i]);ls.urls[i]=null;
  canvas.width=240;canvas.height=150;const ctx=canvas.getContext("2d");ctx.clearRect(0,0,240,150);
  canvas.parentElement.classList.toggle("empty-layer",!slot);
  if(!slot)return;
  const url=ls.urls[i]=URL.createObjectURL(slot.blob),image=new Image();image.src=url;
  await image.decode();if(ls.slots[i]!==slot)return;
  const scale=Math.min(240/image.naturalWidth,150/image.naturalHeight);
  ctx.drawImage(image,(240-image.naturalWidth*scale)/2,(150-image.naturalHeight*scale)/2,image.naturalWidth*scale,image.naturalHeight*scale);
  canvas.parentElement.dataset.tip=`图层 ${i+1} · ${slot.recipe.filename} · ${slot.width} × ${slot.height}`;
}
function toggleLayerTray(open=$("layers-tray").hidden){
  hideTooltip();$("layers-tray").hidden=!open;$("open-layers").setAttribute("aria-expanded",String(open));
  if(open){refreshLayers();$("layer-save-1").disabled?$("open-layers").focus():$("layer-save-1").focus();}
}
async function updateLayerSlot(index,clear=false){
  const ls=layersState;if(ls.busy||!ls.ready)return;
  ls.busy=true;refreshLayers();error();
  try{
    const previous=ls.slots.slice(),snapshot=clear?null:await captureCurrentResult(),next=previous.slice();
    next[index]=snapshot;await persistLayerSlots(next);
    ls.undo=previous;ls.slots=next;await drawLayerThumbnail(index);
    notice(clear?`已清除图层 ${index+1}`:`已暂存图层 ${index+1}`);
  }catch(exc){error("暂存未完成："+exc.message);}
  finally{ls.busy=false;refreshLayers();}
}
async function undoLayerChange(){
  const ls=layersState;if(ls.busy||!ls.undo)return;
  ls.busy=true;refreshLayers();
  try{
    const previous=ls.slots;await persistLayerSlots(ls.undo);
    ls.slots=ls.undo;ls.undo=previous;
    await drawLayerThumbnail(0);await drawLayerThumbnail(1);notice("已撤销图层操作");
  }catch(exc){error("图层恢复失败："+exc.message);}
  finally{ls.busy=false;refreshLayers();}
}
async function decodeLayer(slot){
  const url=URL.createObjectURL(slot.blob);
  try{
    const image=new Image();image.src=url;await image.decode();
    const canvas=document.createElement("canvas");canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    canvas.getContext("2d").drawImage(image,0,0);
    const result=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height);
    canvas.width=canvas.height=1;return result;
  }finally{URL.revokeObjectURL(url);}
}
function closeLayerPreview(){
  $("layer-dialog").close();hideTooltip();
}
function releaseLayerRenderer(){
  const ls=layersState;ls.revision++;ls.applied=-1;
  ls.worker?.terminate();ls.worker=null;ls.pixels=[];ls.inFlight=false;ls.queued=null;
  $("layer-canvas").width=$("layer-canvas").height=1;
}
async function openLayerPreview(view="merge"){
  const ls=layersState;if(ls.busy||state.uploading || (view==="merge"&&!ls.slots.every(Boolean)) || (view!=="merge"&&!ls.slots[Number(view)]))return;
  ls.busy=true;refreshLayers();toggleLayerTray(false);hideTooltip();layerError();
  if($("inspector").open)closeInspector();
  releaseLayerRenderer();ls.view=view;ls.preview={mode:"fit",scale:1,x:0,y:0};
  $("layer-dialog").showModal();setLayerExportEnabled(false);
  const generation=ls.revision;
  $("layer-status").textContent="正在读取暂存图层";
  try{
    // Decode all existing layers once. Modal prevents replacement during rendering.
    for(let i=0;i<2;i++){
      const pixels=ls.slots[i]?await decodeLayer(ls.slots[i]):null;
      if(generation!==ls.revision||!$("layer-dialog").open)return;
      ls.pixels[i]=pixels;
    }
    if(location.protocol!=="file:" && ls.pixels.every(Boolean)){
      try{
        const script=document.querySelector('script[src$="layers.js"]');
        ls.worker=new Worker(new URL("./layers-worker.js",script.src));
        ls.worker.onmessage=({data})=>{
          ls.inFlight=false;
          if(data.revision===ls.revision){
            if(data.error){layerError(data.error);$("layer-status").textContent="合成失败";}
            else finishLayerRender(new ImageData(new Uint8ClampedArray(data.pixels),data.width,data.height),data.revision);
          }
          dispatchLayerRender();
        };
        ls.worker.onerror=()=>{
          ls.worker?.terminate();ls.worker=null;ls.inFlight=false;
          const job=ls.queued;ls.queued=null;
          if($("layer-dialog").open)renderLayerFallback(job || {revision:ls.revision,options:layerOptions()});
        };
        const sources=ls.pixels.map(pixels=>{
          const copy=new Uint8ClampedArray(pixels.data);return {width:pixels.width,height:pixels.height,pixels:copy.buffer};
        });
        ls.worker.postMessage({type:"source",layers:sources},sources.map(source=>source.pixels));
      }catch{ls.worker=null;}
    }
    requestLayerRender();
  }catch(exc){layerError(exc.message);}
  finally{ls.busy=false;refreshLayers();}
}
function layerOptions(){return {mode:layersState.mode,opacity:layersState.opacity.slice(),swapped:layersState.swapped};}
function setLayerExportEnabled(enabled){
  for(const id of ["layer-edit","layer-download","layer-download-tif","layer-recipe"])$(id).disabled=!enabled;
}
function finishLayerRender(pixels,revision){
  const ls=layersState;if(revision!==ls.revision||!$("layer-dialog").open)return;
  const canvas=$("layer-canvas"),changed=canvas.width!==pixels.width||canvas.height!==pixels.height;
  if(changed){canvas.width=pixels.width;canvas.height=pixels.height;ls.preview.mode="fit";}
  canvas.getContext("2d").putImageData(pixels,0,0);ls.applied=revision;
  $("layer-status").textContent=`已更新，${pixels.width} × ${pixels.height}`;
  layoutLayerPreview();setLayerExportEnabled(true);
  if(ls.view==="merge"&&ls.pixels.every(Boolean)&&typeof markFolderMerged==="function")
    markFolderMerged(ls.slots,ls.opacity);
}
function renderLayerFallback(job){
  const ls=layersState;if(job.revision!==ls.revision||!$("layer-dialog").open)return;
  try{
    const pixels=LayerCompositor.compose(ls.pixels,job.options);
    finishLayerRender(new ImageData(pixels.data,pixels.width,pixels.height),job.revision);
  }catch(exc){layerError(exc.message);}
}
function dispatchLayerRender(){
  const ls=layersState;if(!ls.queued||ls.inFlight||!ls.worker)return;
  const job=ls.queued;ls.queued=null;if(job.revision!==ls.revision)return;
  ls.inFlight=true;ls.worker.postMessage({type:"render",...job});
}
function requestLayerRender(){
  const ls=layersState;if(!ls.pixels.length||!$("layer-dialog").open)return;
  const revision=++ls.revision;ls.applied=-1;layerError();setLayerExportEnabled(false);
  const merged=ls.view==="merge";
  $("layer-blending").hidden=!merged;
  for(const key of ["0","1","merge"]){
    const button=$(key==="merge"?"layer-view-merge":"layer-view-"+(Number(key)+1));
    button.classList.toggle("active",key===ls.view);button.setAttribute("aria-pressed",String(key===ls.view));
  }
  if(!merged){
    if(ls.pixels[Number(ls.view)])finishLayerRender(ls.pixels[Number(ls.view)],revision);
    return;
  }
  if(!ls.pixels.every(Boolean)){layerError("请先暂存两个图层。");return;}
  $("layer-status").textContent="合成中";
  const job={revision,options:layerOptions()};
  if(ls.worker){ls.queued=job;dispatchLayerRender();}
  else requestAnimationFrame(()=>renderLayerFallback(job));
}
function layerPreviewGeometry(){
  const viewport=$("layer-viewport"),canvas=$("layer-canvas");
  return {w:viewport.clientWidth,h:viewport.clientHeight,iw:canvas.width,ih:canvas.height,
    fit:Math.max(.01,Math.min((viewport.clientWidth-32)/canvas.width,(viewport.clientHeight-32)/canvas.height,1))};
}
function layoutLayerPreview(){
  if(!$("layer-dialog").open)return;
  const g=layerPreviewGeometry(),v=layersState.preview;
  if(v.mode==="fit"){v.scale=g.fit;v.x=v.y=0;}
  const maxX=Math.max(0,(g.iw*v.scale-g.w)/2+16),maxY=Math.max(0,(g.ih*v.scale-g.h)/2+16);
  v.x=Math.max(-maxX,Math.min(maxX,v.x));v.y=Math.max(-maxY,Math.min(maxY,v.y));
  $("layer-surface").style.transform=`translate3d(${(g.w-g.iw*v.scale)/2+v.x}px,${(g.h-g.ih*v.scale)/2+v.y}px,0) scale(${v.scale})`;
  $("layer-viewport").classList.toggle("pannable",v.scale>g.fit*1.01);
  for(const [id,active] of [["layer-fit",v.mode==="fit"],["layer-native",Math.abs(v.scale-1)<.001]]){
    $(id).classList.toggle("active",active);$(id).setAttribute("aria-pressed",String(active));
  }
}
function layerPreviewSnapshot(){
  const ls=layersState;
  if(ls.applied!==ls.revision)throw new Error("请等待合成预览更新完成。");
  const canvas=document.createElement("canvas"),source=$("layer-canvas");
  canvas.width=source.width;canvas.height=source.height;canvas.getContext("2d").drawImage(source,0,0);
  const recipe=ls.view==="merge"?{
    version:1,type:"two_layer_composition",filename:"composite.png",width:source.width,height:source.height,
    alignment:"top_left",background:[0,0,0],mode:ls.mode,opacity:ls.opacity.slice(),swapped:ls.swapped,
    layers:ls.slots.map((slot,index)=>({slot:index+1,width:slot.width,height:slot.height,recipe:slot.recipe}))
  }:ls.slots[Number(ls.view)].recipe;
  return {canvas,recipe:JSON.parse(JSON.stringify(recipe))};
}
async function exportLayerPreview(action){
  const ls=layersState;if(ls.busy||ls.applied!==ls.revision)return;
  ls.busy=true;setLayerExportEnabled(false);refreshLayers();layerError();
  try{
    const {canvas,recipe}=layerPreviewSnapshot();
    if(action==="recipe")await saveWorkspaceBlob(new Blob([JSON.stringify(recipe,null,2)],{type:"application/json"}),"composite.recipe.json");
    else{
      const blob=await canvasBlob(canvas);
      if(action==="edit"){await installLocalResult({blob,recipe});closeLayerPreview();}
      else{
        const merged=ls.view==="merge",filename=merged?"composite.png":`layer_${Number(ls.view)+1}.png`;
        const response=await exportDerivedSource(blob,filename,0,0,recipe,merged?"composite":"derived",action);
        await saveWorkspaceBlob(await response.blob(),filename.replace(/\.png$/,"."+action));
        notice("已下载 · 已记录");
      }
    }
    if(action!=="edit")markSavedLayer(recipe);
    canvas.width=canvas.height=1;
  }catch(exc){layerError(exc.message);}
  finally{ls.busy=false;refreshLayers();if($("layer-dialog").open)setLayerExportEnabled(ls.applied===ls.revision);}
}
async function initializeLayers(){
  const ls=layersState;
  try{
    ls.db=await openLayerStore();ls.db.onversionchange=()=>{ls.db?.close();ls.db=null;};
    const records=await readLayerStore(ls.db);
    for(const record of records)if([0,1].includes(record.slot)&&record.blob instanceof Blob&&record.recipe)ls.slots[record.slot]=record;
    await drawLayerThumbnail(0);await drawLayerThumbnail(1);
  }catch(exc){
    ls.db?.close();ls.db=null;
    error("浏览器无法持久保存图层，本次可暂存，刷新后会丢失。请通过服务首页打开："+exc.message);
  }
  ls.ready=true;refreshLayers();
}
$("open-layers").addEventListener("click",()=>toggleLayerTray());
for(let i=0;i<2;i++){
  $("layer-save-"+(i+1)).addEventListener("click",()=>updateLayerSlot(i));
  $("layer-clear-"+(i+1)).addEventListener("click",()=>updateLayerSlot(i,true));
  $("layer-preview-"+(i+1)).addEventListener("click",()=>openLayerPreview(String(i)));
  $("layer-view-"+(i+1)).addEventListener("click",()=>{layersState.view=String(i);requestLayerRender();});
  $("layer-opacity-"+(i+1)).addEventListener("input",event=>{
    layersState.opacity[i]=Number(event.target.value)/100;
    $("layer-opacity-value-"+(i+1)).textContent=event.target.value+"%";requestLayerRender();
  });
}
$("layer-compose").addEventListener("click",()=>openLayerPreview());
$("layer-undo").addEventListener("click",undoLayerChange);
$("layer-close").addEventListener("click",closeLayerPreview);
$("layer-dialog").addEventListener("close",()=>{releaseLayerRenderer();layerError();});
$("layer-dialog").addEventListener("cancel",event=>{
  if(layersState.busy){event.preventDefault();return;}hideTooltip();
});
$("layer-dialog").addEventListener("click",event=>{if(event.target===$("layer-dialog")&&!layersState.busy)closeLayerPreview();});
$("layer-view-merge").addEventListener("click",()=>{layersState.view="merge";requestLayerRender();});
for(const mode of ["screen","normal","add"])$("blend-"+mode).addEventListener("click",()=>{
  layersState.mode=mode;
  for(const key of ["screen","normal","add"]){
    $("blend-"+key).classList.toggle("active",key===mode);$("blend-"+key).setAttribute("aria-pressed",String(key===mode));
  }
  requestLayerRender();
});
$("layer-swap").addEventListener("click",()=>{
  layersState.swapped=!layersState.swapped;
  $("layer-swap").classList.toggle("active",layersState.swapped);$("layer-swap").setAttribute("aria-pressed",String(layersState.swapped));
  requestLayerRender();
});
$("layer-fit").addEventListener("click",()=>{layersState.preview.mode="fit";layoutLayerPreview();});
$("layer-native").addEventListener("click",()=>{layersState.preview={mode:"fixed",scale:1,x:0,y:0};layoutLayerPreview();});
for(const [id,action] of [["layer-download","png"],["layer-download-tif","tif"],["layer-recipe","recipe"],["layer-edit","edit"]])
  $(id).addEventListener("click",()=>exportLayerPreview(action));
let layerDrag=null;
$("layer-viewport").addEventListener("wheel",event=>{
  event.preventDefault();const v=layersState.preview,g=layerPreviewGeometry(),box=event.currentTarget.getBoundingClientRect();
  const scale=Math.max(Math.max(.02,g.fit*.25),Math.min(8,v.scale*Math.exp(-Math.max(-200,Math.min(200,event.deltaY))*.002)));
  const ratio=scale/v.scale,ax=event.clientX-box.left-g.w/2,ay=event.clientY-box.top-g.h/2;
  v.x=v.x*ratio+ax*(1-ratio);v.y=v.y*ratio+ay*(1-ratio);v.scale=scale;v.mode="fixed";layoutLayerPreview();
},{passive:false});
$("layer-viewport").addEventListener("pointerdown",event=>{
  if(event.button!==0||layersState.preview.scale<=layerPreviewGeometry().fit*1.01)return;
  layerDrag={px:event.clientX,py:event.clientY,x:layersState.preview.x,y:layersState.preview.y};
  event.currentTarget.setPointerCapture(event.pointerId);event.currentTarget.classList.add("panning");
});
$("layer-viewport").addEventListener("pointermove",event=>{
  if(!layerDrag)return;layersState.preview.x=layerDrag.x+event.clientX-layerDrag.px;
  layersState.preview.y=layerDrag.y+event.clientY-layerDrag.py;layoutLayerPreview();
});
for(const type of ["pointerup","pointercancel"])$("layer-viewport").addEventListener(type,()=>{
  layerDrag=null;$("layer-viewport").classList.remove("panning");
});
document.addEventListener("pointerdown",event=>{
  if(!$("layers-tray").hidden&&!event.target.closest("#layers-tray,#open-layers"))toggleLayerTray(false);
});
// Capture before existing editor hotkeys, so modal and layer shortcuts cannot alter the source document.
document.addEventListener("keydown",event=>{
  const mod=event.ctrlKey||event.metaKey,typing=event.target.closest('input:not([type="range"]),textarea,[contenteditable=true]');
  if($("layer-dialog").open){
    event.stopImmediatePropagation();
    if(event.key==="Escape"){event.preventDefault();if(!layersState.busy)closeLayerPreview();}
    else if(mod&&event.key.toLowerCase()==="s"){event.preventDefault();exportLayerPreview("png");}
    else if(!typing&&event.key.toLowerCase()==="f"){event.preventDefault();$("layer-fit").click();}
    return;
  }
  if(typing)return;
  if(!mod&&!event.altKey&&event.key.toLowerCase()==="l"){
    event.preventDefault();event.stopImmediatePropagation();toggleLayerTray();return;
  }
  if(event.shiftKey&&!mod&&!event.altKey&&["Digit1","Digit2"].includes(event.code)){
    event.preventDefault();event.stopImmediatePropagation();toggleLayerTray(true);updateLayerSlot(event.code==="Digit1"?0:1);return;
  }
  if(event.key==="Escape"&&!$("layers-tray").hidden){
    event.preventDefault();event.stopImmediatePropagation();toggleLayerTray(false);$("open-layers").focus();
  }
},true);
window.addEventListener("resize",layoutLayerPreview);
initializeLayers();

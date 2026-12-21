"use strict";
const $ = id => document.getElementById(id);
const identity = Array.from({length:256},(_,i)=>i);
const configuredApi=window.IMAGE_WORKBENCH_CONFIG?.api;
const connection=WorkbenchConnection.create(window.IMAGE_WORKBENCH_CONFIG||{});
const state = {api:connection.api,
  session:null, source:null, candidate:null, b:0, c:0, revision:0, applied:-1,
  history:[], future:[], sourceVersion:0, manualCache:new Map([["0,0", identity]]), timer:null, uploading:false, exporting:false};
let importRevision = 0;
let editTransaction=null;
let pendingAutomaticApi=null;
let activeImport=null;
function automaticApiChanged(api){
  if(state.uploading||state.exporting){pendingAutomaticApi=api;return;}
  if(state.api===api)return;
  state.api=api;$("server-url").value=api;connect();
  if(state.session)notice("服务地址已自动更新");
  if(state.candidate&&state.applied!==state.revision)queueMicrotask(scheduleRender);
}
function error(message=""){ $("error-message").textContent=message; $("error").hidden=!message; }
function notice(message=""){ $("notice").textContent=message; $("notice").hidden=!message; }
async function request(path, options={}, api=state.api){
  let response;
  try { response=await fetch(api+path,options); }
  catch { connection.refresh();throw new Error("无法连接模型服务，正在检查服务地址，请稍后重试。"); }
  if(!response.ok){ let detail; try{detail=(await response.json()).detail;}catch{}
    throw new Error(typeof detail==="string"?detail:`请求失败（${response.status}）`); }
  return response;
}
function setExports(){
  if(!state.uploading&&!state.exporting&&pendingAutomaticApi){
    const api=pendingAutomaticApi;pendingAutomaticApi=null;automaticApiChanged(api);
  }
  $("auto-server").setAttribute("aria-pressed",String(connection.mode==="auto"));
  const disabled=!state.session || !state.candidate || state.uploading || state.exporting || state.applied!==state.revision;
  $("download").disabled=$("download-tif").disabled=disabled; $("recipe").disabled=disabled;
  $("open-file").disabled=$("file-input").disabled=$("empty-upload").disabled=state.uploading||state.exporting;
  $("undo").disabled=!state.history.length || state.uploading;
  $("redo").disabled=!state.future.length || state.uploading;
  const predicted=predictionParameters();
  $("reset").disabled=(state.b===predicted.b && state.c===predicted.c) || state.uploading;
  $("back-to-gallery").disabled=state.uploading || !!state.session?.local;
  if(typeof refreshTools==="function")refreshTools();
  if(typeof refreshLayers==="function")refreshLayers();
  if(typeof refreshFolder==="function")refreshFolder();
}
async function connect(){
  const api=state.api;
  $("connection").setAttribute("aria-label","连接中");$("connection").title="连接中";$("connection").classList.remove("online");
  try{
    const health=await (await request("/api/health",{},api)).json();
    if(api!==state.api) return;
    const label=health.device.startsWith("cuda")?"GPU 服务已连接":"CPU 服务已连接";
    $("connection").setAttribute("aria-label",label);$("connection").title=label;
    $("connection").classList.add("online");
    error();
  }catch(exc){if(api!==state.api)return;$("connection").setAttribute("aria-label","服务未连接");$("connection").title="服务未连接";error(exc.message);}
}
function currentEdit(){return {candidate:state.candidate,b:state.b,c:state.c};}
function predictionParameters(){
  const candidate=state.session?.candidates.find(item=>item.id===state.candidate);
  return {b:candidate?.brightness??0,c:candidate?.contrast??0};
}
function changeParameter(key,value,group=null){
  if(!state.candidate || state.uploading)return false;
  const [lo,hi]=key==="b"?[-150,150]:[-50,100];
  const next=Math.max(lo,Math.min(hi,Math.round(Number(value))));
  if(!Number.isFinite(next) || next===state[key])return false;
  if(!group){editTransaction=null;remember();}
  else{
    if(!editTransaction || editTransaction.input!==group)editTransaction={input:group,pushed:false};
    if(!editTransaction.pushed){remember();editTransaction.pushed=true;}
  }
  state.future=[];state[key]=next;showAdjustedResult();error();scheduleRender();
  if(!state.exporting)downloadFeedback("idle");
  return true;
}
function remember(){
  if(!state.candidate)return;
  const edit=currentEdit(),last=state.history[state.history.length-1];
  if(!last || last.candidate!==edit.candidate || last.b!==edit.b || last.c!==edit.c)state.history.push(edit);
  if(state.history.length>60)state.history.shift();
  state.future=[];
}
function undoEdit(){
  if(state.uploading || !state.history.length)return;
  editTransaction=null;const last=state.history.pop();state.future.push(currentEdit());
  state.candidate=last.candidate;state.b=last.b;state.c=last.c;showAdjustedResult();error();scheduleRender();
}
function redoEdit(){
  if(state.uploading || !state.future.length)return;
  editTransaction=null;const next=state.future.pop();state.history.push(currentEdit());
  state.candidate=next.candidate;state.b=next.b;state.c=next.c;showAdjustedResult();error();scheduleRender();
}
function syncControls(){
  $("brightness").value=$("brightness-number").value=state.b;
  $("contrast").value=$("contrast-number").value=state.c;
  const chosen=state.session.candidates.find(c=>c.id===state.candidate);
  if(!chosen){setExports();return;}
  $("result-canvas").title=chosen.name;
  for(const button of $("candidates").children)button.setAttribute("aria-pressed",button.dataset.id===state.candidate?"true":"false");
  for(const button of $("large-candidates").querySelectorAll(".large-candidate"))button.setAttribute("aria-pressed",button.dataset.id===state.candidate?"true":"false");
  setExports();
}
function mappedPixels(lut){
  const source=state.source.data, output=new ImageData(state.source.width,state.source.height);
  for(let i=0;i<source.length;i+=4){output.data[i]=lut[source[i]];output.data[i+1]=lut[source[i+1]];
    output.data[i+2]=lut[source[i+2]];output.data[i+3]=255;}
  return output;
}
function applyManual(manual,revision){
  if(revision!==state.revision || !state.source)return;
  renderInBackground(manual,revision);
}
function finishRender(pixels,revision){
  if(revision!==state.revision || !state.source)return;
  $("result-canvas").getContext("2d").putImageData(pixels,0,0);
  state.applied=revision;
  $("preview-status").textContent="已更新";
  setExports();
}
function scheduleRender(){
  if(!state.candidate)return;
  clearTimeout(state.timer);const revision=++state.revision;
  syncControls();
  const key=state.b+","+state.c;
  if(state.manualCache.has(key)){applyManual(state.manualCache.get(key),revision);return;}
  $("preview-status").textContent="更新中";
  state.timer=setTimeout(async()=>{
    try{
      const result=await (await request(`/api/lut?brightness=${state.b}&contrast=${state.c}`)).json();
      if(state.manualCache.size>512)state.manualCache.clear();
      state.manualCache.set(key,result.lut);applyManual(result.lut,revision);
    }catch(exc){if(revision===state.revision){error(exc.message);$("preview-status").textContent="更新失败";}}
  },24);
}
function choose(id){
  if(!state.session || state.uploading || (state.candidate===id && $("gallery").hidden))return;
  const predicted=state.session.candidates.find(candidate=>candidate.id===id);
  if(!predicted)return;
  if(state.candidate)remember();
  editTransaction=null;
  state.candidate=id;state.b=predicted.brightness??0;state.c=predicted.contrast??0;
  state.manualCache.set(state.b+","+state.c,predicted.lut);error();scheduleRender();
  if(!state.exporting)downloadFeedback("idle");
  if(!$("gallery").hidden){
    $("gallery").hidden=true;$("workspace").hidden=false;setView(false);
    $("workspace").scrollIntoView({block:"start",behavior:"instant"});
    $("back-to-gallery").focus({preventScroll:true});
    notice();
  }
}
function showGallery(){
  if(!state.session || state.session.local || state.uploading)return;
  $("workspace").hidden=true;$("gallery").hidden=false;
  $("gallery").focus({preventScroll:true});
  $("gallery").scrollIntoView({block:"start",behavior:"instant"});
  notice();
}
function scaledCanvas(source,maxWidth,maxHeight){
  const canvas=document.createElement("canvas");
  const scale=Math.min(maxWidth/source.width,maxHeight/source.height,1);
  canvas.width=Math.max(1,Math.round(source.width*scale));
  canvas.height=Math.max(1,Math.round(source.height*scale));
  canvas.getContext("2d").drawImage(source,0,0,canvas.width,canvas.height);
  return canvas;
}
function buildCandidates(){
  $("candidates").replaceChildren();
  $("large-candidates").replaceChildren();
  const scratch=document.createElement("canvas");scratch.width=state.source.width;scratch.height=state.source.height;
  const ctx=scratch.getContext("2d");
  let order=0;
  const candidates=state.session.candidates.slice().sort((a,b)=>Number(b.id==="original")-Number(a.id==="original"));
  for(const candidate of candidates){
    const button=document.createElement("button");button.className="candidate";button.dataset.id=candidate.id;
    button.setAttribute("aria-label",`选择${candidate.name}`);button.setAttribute("aria-pressed","false");
    ctx.putImageData(mappedPixels(candidate.lut),0,0);
    const thumbnail=scaledCanvas(scratch,320,240);
    const number=document.createElement("span");number.className="candidate-number";
    if(candidate.id==="original")paintIcon(number,"image");else number.textContent=String(++order);
    number.setAttribute("aria-hidden","true");
    const check=document.createElement("span");check.className="selection-check";paintIcon(check,"check");check.setAttribute("aria-hidden","true");
    button.dataset.tip=candidate.name;
    button.append(thumbnail,number,check);addButtonCaption(button,candidate.name);
    button.addEventListener("click",()=>choose(candidate.id));$("candidates").append(button);
    if(!state.session.local){
      const card=document.createElement("button");card.className="large-candidate";card.dataset.id=candidate.id;
      card.setAttribute("aria-label",`选择${candidate.name}`);card.setAttribute("aria-pressed","false");
      const image=scaledCanvas(scratch,1400,1000);image.setAttribute("aria-label",candidate.id==="original"?"原图":`${candidate.name}合图结果`);
      const badge=document.createElement("span");badge.className="candidate-number";
      if(candidate.id==="original")paintIcon(badge,"image");else badge.textContent=String(order);
      const selected=document.createElement("span");selected.className="selection-check";paintIcon(selected,"check");selected.setAttribute("aria-hidden","true");
      badge.setAttribute("aria-hidden","true");card.dataset.tip=candidate.name;card.append(image,badge,selected);
      addButtonCaption(card,candidate.name);
      card.addEventListener("click",()=>choose(candidate.id));
      const tile=document.createElement("div");tile.className="gallery-tile";
      const inspect=document.createElement("button");inspect.className="inspect-candidate icon-button";
      inspect.dataset.id=candidate.id;inspect.dataset.caption="放大查看";
      inspect.setAttribute("aria-label",`放大查看${candidate.name}`);paintIcon(inspect,"expand");
      inspect.addEventListener("click",()=>openInspector(candidate.id));tile.append(card,inspect);$("large-candidates").append(tile);
    }
  }
  scratch.width=scratch.height=1;
}
async function upload(file,{entry=null}={}){
  if(!file || state.uploading || state.exporting)return false;
  if(file.size>40*1024*1024){error("请选择不超过 40 MB 的图片。");return false;}
  saveFolderEdit();
  if($("inspector").open)closeInspector();
  const revision=++importRevision,controller=new AbortController();
  let api=state.api;
  activeImport=controller;
  const started=Date.now(),deadline=setTimeout(()=>controller.abort(new Error("导入已超过 2 分钟，请稍后重试，或改用内网服务。")),120000);
  let phase="检查服务地址",transferred="",percent=null;
  function progress(stage,loaded=0,total=0){
    phase=({upload:"上传原图",waiting:"模型处理中",download:"接收图像"})[stage]||stage;
    percent=total?Math.min(100,Math.round(loaded/total*100)):null;
    const size=bytes=>bytes<1024*1024?`${(bytes/1024).toFixed(1)} KB`:`${(bytes/1024/1024).toFixed(2)} MB`;
    transferred=loaded?`${size(loaded)}${total?" / "+size(total):""}`:"";
    paintProgress();
  }
  function paintProgress(){
    $("import-status").textContent=phase+(percent===null?"":` ${percent}%`);
    const bar=$("import-progress");
    if(percent===null)bar.removeAttribute("value");else bar.value=percent;
    $("import-detail").textContent=[transferred,`${Math.floor((Date.now()-started)/1000)} 秒`].filter(Boolean).join(" · ");
  }
  const clock=setInterval(paintProgress,1000);
  state.uploading=true;clearTimeout(state.timer);state.revision++;setExports();
  hideTooltip();
  $("file-input").disabled=$("open-file").disabled=$("empty-upload").disabled=true;
  $("loading").hidden=false;$("edit-controls").disabled=true;
  paintProgress();$("cancel-import").focus({preventScroll:true});
  for(const btn of [...$("candidates").children,...$("large-candidates").querySelectorAll("button")])btn.disabled=true;
  $("choose-original").disabled=$("back-to-gallery").disabled=true;
  $("gallery").setAttribute("aria-busy","true");
  error();notice();
  let uploaded=null, sourceURL=null, success=false;
  try{
    api=await WorkbenchTransfer.abortable(connection.refresh(),controller.signal);
    state.api=api;pendingAutomaticApi=null;$("server-url").value=api;
    progress("无损压缩");
    const prepared=await WorkbenchTransfer.prepare(file,controller.signal);
    const form=new FormData();form.append("file",prepared.blob,file.name);
    form.append("transport_encoding",prepared.encoding);
    if(entry)form.append("relative_path",entry.path);
    progress("upload");
    try{
      uploaded=await WorkbenchTransfer.request(api+"/api/images",{method:"POST",body:form,signal:controller.signal,progress});
    }catch(exc){
      if(controller.signal.aborted)throw exc;
      progress("检查服务地址");
      const latest=await WorkbenchTransfer.abortable(connection.refresh(),controller.signal);
      if(latest===api)throw exc;
      api=latest;state.api=api;pendingAutomaticApi=null;$("server-url").value=api;
      progress("upload");
      uploaded=await WorkbenchTransfer.request(api+"/api/images",{method:"POST",body:form,signal:controller.signal,progress});
    }
    progress("download");
    const blob=await WorkbenchTransfer.request(api+uploaded.original_url,{type:"blob",signal:controller.signal,progress});
    sourceURL=URL.createObjectURL(blob);
    progress("显示候选");
    const image=new Image();image.src=sourceURL;await WorkbenchTransfer.abortable(image.decode(),controller.signal);
    if(revision!==importRevision)return false;
    const oldSession=state.session;
    const original=$("original-canvas");original.width=image.naturalWidth;original.height=image.naturalHeight;
    original.getContext("2d",{willReadFrequently:true}).drawImage(image,0,0);
    state.source=original.getContext("2d").getImageData(0,0,original.width,original.height);
    const result=$("result-canvas");result.width=original.width;result.height=original.height;
    state.session={...uploaded,folderEntry:entry};state.candidate=null;state.b=state.c=0;state.history=[];state.future=[];editTransaction=null;state.applied=-1;
    reconcileFolderSource(entry,uploaded.source_sha256);
    state.sourceVersion=revision;
    const peek=$("peek-canvas");peek.width=original.width;peek.height=original.height;
    peek.getContext("2d").putImageData(state.source,0,0);prepareRenderer();
    buildCandidates();
    $("empty").hidden=true;$("workspace").hidden=true;$("gallery").hidden=false;setView(false);
    $("gallery").focus({preventScroll:true});$("gallery").scrollIntoView({block:"start",behavior:"instant"});
    notice();
    success=true;
    if(oldSession?.session_id)request(`/api/images/${oldSession.session_id}`,{method:"DELETE"},api).catch(()=>{});
  }catch(exc){
    error(exc.message);notice();
    if(uploaded)request(`/api/images/${uploaded.session_id}`,{method:"DELETE"},api).catch(()=>{});
    if(state.source && state.candidate)scheduleRender();
  }finally{
    clearTimeout(deadline);clearInterval(clock);if(activeImport===controller)activeImport=null;
    if(sourceURL)URL.revokeObjectURL(sourceURL);
    state.uploading=false;$("loading").hidden=true;
    $("file-input").disabled=$("open-file").disabled=$("empty-upload").disabled=false;$("file-input").value="";
    $("edit-controls").disabled=false;
    for(const btn of [...$("candidates").children,...$("large-candidates").querySelectorAll("button")])btn.disabled=false;
    $("choose-original").disabled=$("back-to-gallery").disabled=false;
    $("gallery").setAttribute("aria-busy","false");setExports();
  }
  return success;
}
function setView(native){
  resetViewer(native);
}
function saveBlob(blob,name){
  const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=name;
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function canvasBlob(canvas){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("图片导出失败，请重试。")),"image/png"));
}
async function captureCurrentResult(){
  if(!state.session || !state.candidate || state.uploading || state.applied!==state.revision)
    throw new Error("请先选定合图，等待微调完成后再暂存。");
  // Copy pixels and parameters together before encoding; subsequent edits cannot change the snapshot.
  const canvas=document.createElement("canvas"),current=$("result-canvas");
  canvas.width=current.width;canvas.height=current.height;canvas.getContext("2d").drawImage(current,0,0);
  const session=state.session, candidate=session.candidates.find(item=>item.id===state.candidate);
  const manual=state.manualCache.get(state.b+","+state.c);
  const recipe=JSON.parse(JSON.stringify({
    version:2,filename:session.filename,width:canvas.width,height:canvas.height,
    source_sha256:session.source_sha256 || null,relative_path:session.relative_path||null,candidate,brightness:state.b,contrast:state.c,
    folder_file_key:session.folderEntry?.key||null,
    prediction:candidate,
    parameters:{brightness:state.b,contrast:state.c,basis:"source",curve_version:"photoshop_modern_bilinear_v1"},
    final_lut:manual,
    ...(session.local?{composition:session.composition}:{}),
    saved_at:new Date().toISOString()
  }));
  const blob=await canvasBlob(canvas);canvas.width=canvas.height=1;
  return {blob,recipe,width:recipe.width,height:recipe.height};
}
async function installLocalResult(snapshot){
  if(state.uploading)throw new Error("请等待当前图片处理完成。");
  saveFolderEdit();
  const api=state.api,oldSession=state.session,revision=++importRevision;
  state.uploading=true;clearTimeout(state.timer);state.revision++;setExports();
  $("edit-controls").disabled=true;$("open-file").disabled=$("file-input").disabled=true;
  let url;
  try{
    url=URL.createObjectURL(snapshot.blob);
    const image=new Image();image.src=url;await image.decode();
    const canvas=$("original-canvas");canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    canvas.getContext("2d").drawImage(image,0,0);
    state.source=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height);
    state.session={local:true,filename:"composite.png",width:canvas.width,height:canvas.height,
      composition:snapshot.recipe,candidates:[{id:"original",name:"合成结果",brightness:0,contrast:0,lut:identity}]};
    state.candidate=null;state.b=state.c=0;state.history=[];state.future=[];editTransaction=null;
    state.applied=-1;state.sourceVersion=revision;
    for(const id of ["result-canvas","peek-canvas"]){$(id).width=canvas.width;$(id).height=canvas.height;}
    $("peek-canvas").getContext("2d").putImageData(state.source,0,0);
    prepareRenderer();buildCandidates();
    $("empty").hidden=$("gallery").hidden=true;$("workspace").hidden=false;
    state.uploading=false;choose("original");setView(false);
    $("workspace").scrollIntoView({block:"start",behavior:"instant"});
    $("brightness-plus").focus({preventScroll:true});
    if(oldSession?.session_id)request(`/api/images/${oldSession.session_id}`,{method:"DELETE"},api).catch(()=>{});
    notice("合成已载入，可继续微调。");
  }finally{
    if(url)URL.revokeObjectURL(url);
    state.uploading=false;$("edit-controls").disabled=false;$("open-file").disabled=$("file-input").disabled=false;setExports();
  }
}
async function download(format){
  if(!state.session || state.applied!==state.revision || state.exporting)return;
  const session=state.session, chosen=state.candidate, b=state.b,c=state.c;
  state.exporting=true;setExports();error();
  downloadFeedback("working");
  try{
    if(session.local){
      const source=await canvasBlob($("original-canvas"));
      const response=await exportDerivedSource(source,session.filename,b,c,session.composition,"composite",format);
      if(format==="recipe")await saveWorkspaceBlob(new Blob([JSON.stringify(await response.json(),null,2)],{type:"application/json"}),"composite.recipe.json");
      else await saveWorkspaceBlob(await response.blob(),"composite_adjusted."+format);
      notice(format!=="recipe"?"已下载 · 已记录":"已保存参数");downloadFeedback("done");return;
    }
    const response=await request(`/api/images/${session.session_id}/export`,{method:"POST",
      headers:{"Content-Type":"application/json"},body:JSON.stringify({candidate_id:chosen,brightness:b,contrast:c,format})});
    const stem=session.filename.replace(/\.[^.]+$/,"");
    if(format==="recipe"){const recipe=await response.json();await saveWorkspaceBlob(new Blob([JSON.stringify(recipe,null,2)],{type:"application/json"}),stem+".recipe.json",session.relative_path);}
    else await saveWorkspaceBlob(await response.blob(),stem+"_adjusted."+format,session.relative_path);
    markFolderProcessed(session);
    notice(format!=="recipe"?"已下载 · 已记录":"已保存参数");
    downloadFeedback("done");
  }catch(exc){error(exc.message);downloadFeedback("idle");}
  finally{state.exporting=false;setExports();}
}
async function exportDerivedSource(blob,filename,b,c,provenance,kind="derived",format="png"){
  const form=new FormData();form.append("file",blob,filename);
  form.append("recipe",JSON.stringify({brightness:b,contrast:c,source_kind:kind,provenance,format}));
  return request("/api/training/export",{method:"POST",body:form});
}
$("server-url").value=state.api;
$("server-form").addEventListener("submit",event=>{
  event.preventDefault();if(state.uploading || state.exporting){error("请等待当前操作完成后再切换服务。");return;}
  let url;try{url=new URL($("server-url").value);}catch{error("请输入完整的 HTTP 服务地址。");return;}
  if(!["http:","https:"].includes(url.protocol)){error("服务地址必须以 http:// 或 https:// 开头。");return;}
  state.api=connection.setManual(url.origin);pendingAutomaticApi=null;
  saveFolderEdit();
  state.session=null;state.source=null;state.candidate=null;state.history=[];state.future=[];state.manualCache=new Map([["0,0",identity]]);
  state.revision++;clearTimeout(state.timer);$("workspace").hidden=true;$("gallery").hidden=true;$("empty").hidden=false;notice();setExports();connect();
});
$("auto-server").addEventListener("click",async()=>{
  await connection.useAutomatic();setExports();
  if(!state.uploading&&!state.exporting){$("server-url").value=state.api;connect();}
});
$("file-input").addEventListener("change",event=>upload(event.target.files[0]));
$("open-file").addEventListener("click",()=>$("file-input").click());
let dragDepth=0;
function isFileDrag(event){return Array.from(event.dataTransfer?.types || []).includes("Files");}
function clearDrop(){dragDepth=0;$("empty").classList.remove("dragging");$("drop-overlay").hidden=true;}
document.addEventListener("dragenter",event=>{
  if(!isFileDrag(event))return;event.preventDefault();dragDepth++;
  $("empty").classList.add("dragging");$("drop-overlay").hidden=false;
  $("drop-overlay").setAttribute("aria-label",state.uploading?"处理中":"松开图片，自动作为原图处理");
});
document.addEventListener("dragover",event=>{
  if(!isFileDrag(event))return;event.preventDefault();
  event.dataTransfer.dropEffect=state.uploading?"none":"copy";
});
document.addEventListener("dragleave",event=>{
  if(!isFileDrag(event))return;dragDepth=Math.max(0,dragDepth-1);
  if(!dragDepth || !event.relatedTarget)clearDrop();
});
document.addEventListener("drop",event=>{
  if(!isFileDrag(event))return;event.preventDefault();clearDrop();
  if(state.uploading){error("正在处理当前原图，请处理完成后再拖入新图片。");return;}
  const files=event.dataTransfer.files;
  if(files.length!==1){error("一次处理一张原图，请拖入一张图片文件。");return;}
  upload(files[0]);
});
window.addEventListener("blur",clearDrop);
$("choose-original").addEventListener("click",()=>choose("original"));
$("cancel-import").addEventListener("click",()=>activeImport?.abort(new Error("已取消导入")));
$("back-to-gallery").addEventListener("click",showGallery);
for(const [id,key] of [["brightness","b"],["contrast","c"]]){
  for(const input of [$(id),$(id+"-number")]){
    input.addEventListener("pointerdown",()=>{editTransaction={input,pushed:false};});
    input.addEventListener("focus",()=>{editTransaction={input,pushed:false};});
    input.addEventListener("blur",()=>{if(editTransaction?.input===input)editTransaction=null;});
    input.addEventListener("change",()=>{editTransaction=null;});
    input.addEventListener("input",()=>{
      if(!state.candidate || input.value==="")return;
      changeParameter(key,input.value,input);
    });
  }
  $(id+"-number").addEventListener("blur",()=>{if(state.session)syncControls();});
}
$("reset").addEventListener("click",()=>{if(!state.candidate)return;editTransaction=null;remember();
  const predicted=predictionParameters();state.b=predicted.b;state.c=predicted.c;showAdjustedResult();error();scheduleRender();});
$("undo").addEventListener("click",undoEdit);$("redo").addEventListener("click",redoEdit);
$("fit").addEventListener("click",()=>setView(false));$("native").addEventListener("click",()=>setView(true));
$("download").addEventListener("click",()=>download("png"));$("recipe").addEventListener("click",()=>download("recipe"));
$("download-tif").addEventListener("click",()=>download("tif"));
connect();
connection.start(automaticApiChanged);

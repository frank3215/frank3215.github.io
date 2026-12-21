"use strict";
const folderState={entries:[],index:-1,busy:false,output:null,treeOpen:readTreeOpen(),hideMerged:readHideMerged(),treeRows:new Map(),
  treeActive:null,statuses:readFolderStatuses()};
const folderImagePattern=/\.(png|jpe?g|webp|tiff?)$/i;
const folderCollator=new Intl.Collator("zh-CN",{numeric:true,sensitivity:"base"});
const folderStatusLabels={pending:"未处理",processed:"仅处理",merged:"已合图"};
const folderStatusDetails={pending:"尚未显式保存图片或参数",processed:"已保存图片或参数，未参与合图",merged:"已处理，已参与合图"};

function readTreeOpen(){
  try{return localStorage.getItem("image-workbench-tree-open")!=="false";}catch{return true;}
}
function readHideMerged(){
  try{return localStorage.getItem("image-workbench-hide-merged")==="true";}catch{return false;}
}
function toggleHideMerged(){
  folderState.hideMerged=!folderState.hideMerged;
  try{localStorage.setItem("image-workbench-hide-merged",String(folderState.hideMerged));}catch{}
  refreshFolder();
}
function toggleFolderTree(){
  folderState.treeOpen=!folderState.treeOpen;
  try{localStorage.setItem("image-workbench-tree-open",String(folderState.treeOpen));}catch{}
  refreshFolder();requestAnimationFrame(()=>{
    layoutContext(ui.viewer);
    if(folderState.treeOpen&&innerWidth<=760&&$("folder-tree-dock").getBoundingClientRect().top<152)
      $("folder-tree-dock").scrollIntoView({block:"start",behavior:"instant"});
  });
}
function readFolderStatuses(){
  try{
    const saved=JSON.parse(localStorage.getItem("image-workbench-file-status")||"null");
    if(![1,2].includes(saved?.version)||!saved.items||typeof saved.items!=="object")return new Map();
    return new Map(Object.entries(saved.items).filter(([key,value])=>typeof key==="string"&&
      value&&typeof value.merged==="boolean"&&typeof value.source_sha256==="string")
      .map(([key,value])=>[key,{...value,processed:saved.version===2&&value.processed===true}])
      .filter(([,value])=>value.processed||value.merged));
  }catch{return new Map();}
}
function persistFolderStatuses(){
  const recent=[...folderState.statuses.entries()].sort((a,b)=>(b[1].updated_at||0)-(a[1].updated_at||0)).slice(0,2000);
  folderState.statuses=new Map(recent);
  try{localStorage.setItem("image-workbench-file-status",JSON.stringify({version:2,items:Object.fromEntries(recent)}));}catch{}
}
function folderEntryStatus(entry){
  const saved=folderState.statuses.get(entry.key);
  return saved?.merged?"merged":saved?.processed?"processed":"pending";
}
function reconcileFolderSource(entry,sourceSha){
  if(!entry)return;
  entry.source_sha256=sourceSha;
  const saved=folderState.statuses.get(entry.key);
  if(saved&&saved.source_sha256!==sourceSha){
    folderState.statuses.delete(entry.key);persistFolderStatuses();
  }
}
function setFolderFileStatus(key,sourceSha,merged=false){
  if(!key||!sourceSha)return;
  const entry=folderState.entries.find(entry=>entry.key===key),previous=folderState.statuses.get(key);
  if((entry?.source_sha256&&entry.source_sha256!==sourceSha)||
    (previous&&previous.source_sha256!==sourceSha))return;
  const nextMerged=merged||!!previous?.merged;
  const nextProcessed=!merged||!!previous?.processed;
  if(previous&&previous.processed===nextProcessed&&previous.merged===nextMerged)return;
  folderState.statuses.set(key,{processed:nextProcessed,merged:nextMerged,source_sha256:sourceSha,updated_at:Date.now()});
  persistFolderStatuses();refreshFolder();
}
function markFolderProcessed(session){
  const entry=session?.folderEntry;
  if(entry&&!session.local)setFolderFileStatus(entry.key,session.source_sha256);
}
function markSavedLayer(recipe){
  if(!recipe)return;
  const key=recipe.folder_file_key||folderState.entries.find(entry=>entry.path===recipe.relative_path&&
    entry.source_sha256===recipe.source_sha256)?.key;
  if(key)setFolderFileStatus(key,recipe.source_sha256);
}
function markFolderMerged(slots,opacity){
  const seen=new Set();
  function visit(recipe){
    if(!recipe||typeof recipe!=="object"||seen.has(recipe))return;
    seen.add(recipe);
    let key=recipe.folder_file_key;
    if(!key&&recipe.relative_path&&recipe.source_sha256)
      key=folderState.entries.find(entry=>entry.path===recipe.relative_path&&
        entry.source_sha256===recipe.source_sha256)?.key;
    if(key)setFolderFileStatus(key,recipe.source_sha256,true);
    if(recipe.composition)visit(recipe.composition);
    if(recipe.provenance)visit(recipe.provenance);
    if(Array.isArray(recipe.layers))recipe.layers.forEach((layer,index)=>{
      if(!Array.isArray(recipe.opacity)||recipe.opacity[index]>0)visit(layer.recipe);
    });
  }
  slots.forEach((slot,index)=>{if(opacity[index]>0)visit(slot?.recipe);});
}
function setTreeExpanded(item,expanded){
  const children=item.querySelector(":scope > [role=group]");
  if(!children)return;
  children.hidden=!expanded;item.setAttribute("aria-expanded",String(expanded));
}
function buildFolderTree(){
  const root={children:new Map()};
  folderState.entries.forEach((entry,index)=>{
    const parts=entry.path.replaceAll("\\","/").split("/");let node=root;
    parts.forEach((name,depth)=>{
      const path=parts.slice(0,depth+1).join("/");
      if(!node.children.has(name))node.children.set(name,depth===parts.length-1?
        {name,path,index}:{name,path,children:new Map()});
      node=node.children.get(name);
    });
  });
  folderState.treeRows.clear();folderState.treeActive=null;
  function appendNodes(parent,node,depth){
    const nodes=[...node.children.values()].sort((a,b)=>Number(!!b.children)-Number(!!a.children)||folderCollator.compare(a.name,b.name));
    for(const child of nodes){
      const item=document.createElement("li");item.className="folder-tree-item";item.setAttribute("role","treeitem");
      item.setAttribute("aria-level",String(depth));item.tabIndex=-1;
      const row=document.createElement("button");row.className="folder-tree-row";row.type="button";row.tabIndex=-1;
      const icon=document.createElement("span");icon.className="folder-tree-icon";paintIcon(icon,child.children?"folder":"image");
      const name=document.createElement("span");name.className="folder-tree-name";name.textContent=child.name;
      row.append(icon,name);item.append(row);parent.append(item);
      if(child.children){
        item.dataset.treeFolder=child.path;item.setAttribute("aria-label",child.name);item.setAttribute("aria-expanded","true");
        const children=document.createElement("ul");children.setAttribute("role","group");item.append(children);
        row.title=child.path;row.addEventListener("click",()=>{
          item.focus({preventScroll:true});setTreeExpanded(item,item.getAttribute("aria-expanded")!=="true");
        });
        appendNodes(children,child,depth+1);
      }else{
        item.dataset.entryIndex=String(child.index);item.setAttribute("aria-selected","false");
        const badge=document.createElement("span");badge.className="folder-file-status";row.append(badge);
        folderState.treeRows.set(child.index,{item,row,badge});
        row.addEventListener("click",async()=>{
          await selectFolderImage(child.index);
          if(item.isConnected&&folderState.index===child.index)item.focus({preventScroll:true});
        });
      }
    }
  }
  $("folder-tree").replaceChildren();appendNodes($("folder-tree"),root,1);
  $("folder-tree").querySelector("[role=treeitem]")?.setAttribute("tabindex","0");
}
function refreshFolderTree(busy){
  const available=!!folderState.entries.length,opened=available&&folderState.treeOpen;
  $("folder-tree-dock").hidden=!available;
  $("folder-tree-edge").hidden=!available;
  $("folder-tree-dock").classList.toggle("is-minimized",!opened);
  $("folder-tree-pane").hidden=!opened;
  $("folder-body").classList.toggle("has-tree",available);
  $("folder-body").classList.toggle("tree-open",opened);
  $("toggle-folder-tree").setAttribute("aria-expanded",String(opened));
  $("folder-tree-edge").setAttribute("aria-expanded",String(opened));
  const edgeLabel=opened?"收起":"展开";
  $("folder-tree-edge").removeAttribute("data-caption");
  $("folder-tree-edge").classList.remove("has-caption");
  $("folder-tree-edge").title=edgeLabel+"图片树";
  $("folder-tree-edge").setAttribute("aria-label",edgeLabel+"图片树");
  paintIcon($("folder-tree-edge"),opened?"triangle-left":"triangle-right");
  $("folder-tree").setAttribute("aria-busy",String(busy));
  $("hide-merged-files").setAttribute("aria-pressed",String(folderState.hideMerged));
  for(const [index,{item,row,badge}] of folderState.treeRows){
    const entry=folderState.entries[index],status=folderEntryStatus(entry),selected=index===folderState.index;
    if(badge.dataset.status!==status){
      badge.dataset.status=status;badge.textContent=folderStatusLabels[status];badge.title=folderStatusDetails[status];
      item.setAttribute("aria-label",`${entry.file.name}，${folderStatusDetails[status]}`);
      row.title=`${entry.path} · ${folderStatusDetails[status]}`;
    }
    item.hidden=folderState.hideMerged&&status==="merged";
    item.setAttribute("aria-selected",String(selected));item.setAttribute("aria-disabled",String(busy));row.disabled=busy;
    if(selected&&!item.hidden&&folderState.treeActive!==entry.key){
      for(let parent=item.parentElement?.closest("[role=treeitem]");parent;parent=parent.parentElement?.closest("[role=treeitem]"))
        setTreeExpanded(parent,true);
      folderState.treeActive=entry.key;
    }
  }
  if(folderState.index<0){
    folderState.treeActive=null;
  }
  const tree=$("folder-tree"),items=[...tree.querySelectorAll("[role=treeitem]")];
  for(const branch of [...tree.querySelectorAll("[data-tree-folder]")].reverse())
    branch.hidden=![...branch.querySelectorAll("[data-entry-index]")].some(item=>!item.hidden);
  $("folder-tree-empty").hidden=!available||[...folderState.treeRows.values()].some(({item})=>!item.hidden);
  const focused=document.activeElement;
  if(opened&&tree.contains(focused)&&focused.closest("[hidden]"))
    $("hide-merged-files").focus({preventScroll:true});
  const visible=items.filter(item=>!item.closest("[hidden]"));
  const active=visible.find(item=>item===document.activeElement)||
    visible.find(item=>item.getAttribute("aria-selected")==="true")||
    visible.find(item=>item.tabIndex===0)||visible[0];
  for(const item of items)item.tabIndex=item===active?0:-1;
}

function refreshFolder(){
  const folder=folderState,busy=folder.busy||state.uploading||state.exporting;
  folder.index=folder.entries.indexOf(state.session?.folderEntry);
  $("open-folder").disabled=$("folder-input").disabled=$("empty-upload").disabled=busy;
  $("folder-toolbar").hidden=!folder.entries.length;
  $("folder-select").disabled=busy;
  $("folder-previous").disabled=busy||folder.index<=0;
  $("folder-next").disabled=busy||folder.index>=folder.entries.length-1||!folder.entries.length;
  $("folder-progress").textContent=`${folder.index+1} / ${folder.entries.length}`;
  $("folder-select").value=String(folder.index);
  $("folder-select").title=folder.entries[folder.index]?.path||"选择图片";
  const canWrite=window.isSecureContext&&typeof window.showDirectoryPicker==="function";
  $("choose-output-folder").disabled=busy||!canWrite;
  $("choose-output-folder").title=canWrite?"选择结果保存文件夹":"当前浏览器通过下载保存文件";
  $("folder-output-name").textContent=folder.output?`保存到：${folder.output.name}`:"浏览器下载";
  $("folder-output-name").title=$("folder-output-name").textContent;
  $("use-downloads").hidden=!folder.output;
  $("use-downloads").disabled=busy;
  refreshFolderTree(busy);
}
function saveFolderEdit(){
  const entry=state.session?.folderEntry;
  if(!entry||state.session.local)return;
  entry.edit=state.candidate?{
    candidate:state.candidate,b:state.b,c:state.c,
    history:state.history.map(edit=>({...edit})),future:state.future.map(edit=>({...edit}))
  }:null;
}
async function selectFolderImage(index){
  const folder=folderState;
  if(folder.busy||state.uploading||state.exporting||!Number.isInteger(index)||!folder.entries[index])return;
  const entry=folder.entries[index];
  if(state.session?.folderEntry===entry&&!state.session.local){folder.index=index;refreshFolder();return;}
  folder.busy=true;refreshFolder();
  try{
    if(!await upload(entry.file,{entry}))return;
    folder.index=index;
    const edit=entry.edit;
    if(edit&&state.session.candidates.some(candidate=>candidate.id===edit.candidate)){
      choose(edit.candidate);state.b=edit.b;state.c=edit.c;
      state.history=edit.history.map(item=>({...item}));state.future=edit.future.map(item=>({...item}));
      showAdjustedResult();scheduleRender();
    }
  }finally{folder.busy=false;refreshFolder();}
}
async function openFolderFiles(files){
  if(folderState.busy||state.uploading||state.exporting||!files.length)return;
  const entries=Array.from(files).filter(file=>folderImagePattern.test(file.name))
    .map(file=>{
      const path=file.webkitRelativePath||file.name;
      return {file,path,key:JSON.stringify([path,file.size,file.lastModified]),edit:null};
    })
    .sort((a,b)=>folderCollator.compare(a.path,b.path));
  if(!entries.length){error("这个文件夹中没有 PNG、JPEG、WebP 或 TIFF 图片。");return;}
  saveFolderEdit();
  folderState.entries=entries;folderState.index=-1;
  const placeholder=document.createElement("option");placeholder.value="-1";placeholder.textContent="选择图片";placeholder.disabled=true;
  $("folder-select").replaceChildren(placeholder);
  entries.forEach((entry,index)=>{
    const option=document.createElement("option");option.value=String(index);option.textContent=entry.path;
    $("folder-select").append(option);
  });
  buildFolderTree();
  refreshFolder();await selectFolderImage(0);
}
async function chooseOutputFolder(){
  if(folderState.busy||state.uploading||state.exporting)return;
  // Call the picker during the click gesture, before awaiting any other operation.
  try{
    const selection=window.showDirectoryPicker({id:"image-workbench-output",mode:"readwrite"});
    folderState.busy=true;refreshFolder();
    folderState.output=await selection;error();
  }catch(exc){if(exc.name!=="AbortError")error("无法选择保存文件夹，请重试或使用浏览器下载。");}
  finally{folderState.busy=false;refreshFolder();}
}
async function saveWorkspaceBlob(blob,name,relativePath=null){
  let directory=folderState.output;
  if(!directory){saveBlob(blob,name);return;}
  try{
    // Keep subfolders beneath the chosen output folder, dropping the input root.
    const parents=relativePath?relativePath.replaceAll("\\","/").split("/").slice(1,-1):[];
    for(const part of parents){
      if(!part||part==="."||part==="..")throw new Error("图片路径无效。");
      directory=await directory.getDirectoryHandle(part,{create:true});
    }
    const dot=name.lastIndexOf("."),stem=dot>0?name.slice(0,dot):name,extension=dot>0?name.slice(dot):"";
    for(let suffix=0;suffix<1000;suffix++){
      const target=suffix?`${stem}_${suffix}${extension}`:name;
      try{await directory.getFileHandle(target);continue;}
      catch(exc){if(exc.name==="TypeMismatchError")continue;if(exc.name!=="NotFoundError")throw exc;}
      const handle=await directory.getFileHandle(target,{create:true}),writer=await handle.createWritable();
      try{await writer.write(blob);await writer.close();}
      catch(exc){await writer.abort().catch(()=>{});throw exc;}
      return;
    }
    throw new Error("同名结果过多，请更换保存文件夹。");
  }catch(exc){throw new Error(`保存到文件夹失败：${exc.message} 可点击「下载模式」后重试。`);}
}
$("open-folder").addEventListener("click",()=>$("folder-input").click());
$("empty-upload").addEventListener("click",()=>$("folder-input").click());
$("folder-input").addEventListener("change",async event=>{
  const files=Array.from(event.target.files);
  try{await openFolderFiles(files);}finally{event.target.value="";}
});
$("folder-select").addEventListener("change",event=>selectFolderImage(Number(event.target.value)));
$("folder-previous").addEventListener("click",()=>selectFolderImage(folderState.index-1));
$("folder-next").addEventListener("click",()=>selectFolderImage(folderState.index+1));
$("choose-output-folder").addEventListener("click",chooseOutputFolder);
$("use-downloads").addEventListener("click",()=>{folderState.output=null;refreshFolder();});
$("toggle-folder-tree").addEventListener("click",toggleFolderTree);
$("folder-tree-edge").addEventListener("click",toggleFolderTree);
$("hide-merged-files").addEventListener("click",toggleHideMerged);
for(const [id,expanded] of [["expand-folder-tree",true],["collapse-folder-tree",false]])
  $(id).addEventListener("click",()=>{
    for(const item of $("folder-tree").querySelectorAll("[data-tree-folder]"))setTreeExpanded(item,expanded);
  });
$("folder-tree").addEventListener("keydown",event=>{
  const item=event.target.closest("[role=treeitem]");
  if(!item||!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Home","End","Enter"," "].includes(event.key))return;
  event.preventDefault();event.stopPropagation();
  const visible=[...$("folder-tree").querySelectorAll("[role=treeitem]")].filter(node=>node.getClientRects().length),
    index=visible.indexOf(item);
  let target;
  if(event.key==="ArrowUp")target=visible[Math.max(0,index-1)];
  if(event.key==="ArrowDown")target=visible[Math.min(visible.length-1,index+1)];
  if(event.key==="Home")target=visible[0];
  if(event.key==="End")target=visible.at(-1);
  if(event.key==="ArrowLeft"){
    if(item.getAttribute("aria-expanded")==="true")setTreeExpanded(item,false);
    else target=item.parentElement?.closest("[role=treeitem]");
  }
  if(event.key==="ArrowRight"){
    if(item.getAttribute("aria-expanded")==="false")setTreeExpanded(item,true);
    else target=item.querySelector(":scope > [role=group] > [role=treeitem]:not([hidden])");
  }
  if(event.key==="Enter"||event.key===" ")item.querySelector(":scope > button").click();
  if(target){
    for(const node of visible)node.tabIndex=-1;
    target.tabIndex=0;target.focus({preventScroll:true});
  }
});
document.addEventListener("keydown",event=>{
  if(!event.altKey||event.ctrlKey||event.metaKey||!["ArrowLeft","ArrowRight"].includes(event.key)||
    !folderState.entries.length||event.target.closest("input,select,textarea,[contenteditable=true]")||
    $("inspector").open||$("layer-dialog").open)return;
  event.preventDefault();event.stopPropagation();
  selectFolderImage(folderState.index+(event.key==="ArrowLeft"?-1:1));
},true);
refreshFolder();

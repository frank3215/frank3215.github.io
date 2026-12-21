"use strict";
window.WorkbenchTransfer=Object.freeze({
  abortable(task,signal){
    return new Promise((resolve,reject)=>{
      const aborted=()=>reject(signal.reason||new Error("已取消导入"));
      if(signal.aborted){aborted();return;}
      signal.addEventListener("abort",aborted,{once:true});
      Promise.resolve(task).then(resolve,reject).finally(()=>signal.removeEventListener("abort",aborted));
    });
  },
  async prepare(file,signal){
    if(!window.CompressionStream || file.size<64*1024)return {blob:file,encoding:"identity"};
    try{
      const stream=file.stream().pipeThrough(new CompressionStream("gzip"));
      const blob=await this.abortable(new Response(stream).blob(),signal);
      return blob.size<file.size*.9?{blob,encoding:"gzip"}:{blob:file,encoding:"identity"};
    }catch(exc){
      if(signal.aborted)throw exc;
      return {blob:file,encoding:"identity"};
    }
  },
  request(url,{method="GET",body=null,type="json",signal,progress=()=>{},timeout=90000}={}){
    return new Promise((resolve,reject)=>{
      const xhr=new XMLHttpRequest();
      let settled=false;
      const finish=(exc,value)=>{
        if(settled)return;settled=true;
        signal?.removeEventListener("abort",aborted);
        exc?reject(exc):resolve(value);
      };
      const aborted=()=>{xhr.abort();finish(signal.reason||new Error("已取消导入"));};
      if(signal?.aborted){finish(signal.reason||new Error("已取消导入"));return;}
      xhr.open(method,url);xhr.responseType=type;xhr.timeout=timeout;
      signal?.addEventListener("abort",aborted,{once:true});
      if(body){
        xhr.upload.onprogress=event=>progress("upload",event.loaded,event.lengthComputable?event.total:0);
        xhr.upload.onload=()=>progress("waiting",0,0);
      }
      xhr.onprogress=event=>progress(type==="blob"?"download":"waiting",event.loaded,event.lengthComputable?event.total:0);
      xhr.onload=()=>{
        if(xhr.status<200 || xhr.status>=300){
          const detail=type==="json"?xhr.response?.detail:null;
          finish(new Error(typeof detail==="string"?detail:
            [502,504].includes(xhr.status)?"公网通道失效或响应超时，请稍后重新导入。":`请求失败（${xhr.status}）`));
        }else if(xhr.response===null){
          finish(new Error("服务响应不完整，请重新导入。"));
        }else finish(null,xhr.response);
      };
      xhr.onerror=()=>finish(new Error("无法连接公网服务，请稍后重新导入。"));
      xhr.ontimeout=()=>finish(new Error("公网传输超时，请稍后重新导入，或改用内网服务。"));
      xhr.onabort=()=>finish(signal?.reason||new Error("已取消导入"));
      try{xhr.send(body);}catch(exc){finish(exc);}
    });
  }
});

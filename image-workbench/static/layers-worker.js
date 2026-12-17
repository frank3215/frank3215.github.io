"use strict";
importScripts("./compositor.js");
let layers=[];
self.onmessage=({data})=>{
  if(data.type==="source"){
    layers=data.layers.map(layer=>({...layer,data:new Uint8ClampedArray(layer.pixels)}));return;
  }
  try{
    const result=LayerCompositor.compose(layers,data.options);
    self.postMessage({revision:data.revision,width:result.width,height:result.height,pixels:result.data.buffer},[result.data.buffer]);
  }catch(error){self.postMessage({revision:data.revision,error:error.message});}
};

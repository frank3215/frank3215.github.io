"use strict";
let source=null,width=0,height=0,sourceVersion=0;
self.onmessage=({data})=>{
  if(data.type==="source"){
    source=new Uint8ClampedArray(data.pixels);width=data.width;height=data.height;sourceVersion=data.sourceVersion;return;
  }
  if(!source || data.sourceVersion!==sourceVersion)return;
  const output=new Uint8ClampedArray(source.length),lut=data.lut;
  for(let i=0;i<source.length;i+=4){
    output[i]=lut[source[i]];output[i+1]=lut[source[i+1]];output[i+2]=lut[source[i+2]];output[i+3]=255;
  }
  self.postMessage({width,height,sourceVersion,revision:data.revision,pixels:output.buffer},[output.buffer]);
};

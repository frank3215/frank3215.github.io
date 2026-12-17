"use strict";
// Shared by the browser and Worker. All calculations use original pixels, over black.
(function(root){
  function dimensions(layers){
    const width=Math.max(...layers.map(layer=>layer.width)),height=Math.max(...layers.map(layer=>layer.height));
    if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>12000000)
      throw new Error("合成画布不能超过 1200 万像素；请使用尺寸相近的图层。");
    return {width,height};
  }
  function compose(layers,{mode="screen",opacity=[1,1],swapped=false}={}){
    if(layers.length!==2 || !["screen","normal","add"].includes(mode))throw new Error("合成需要两个图层及有效的混合方式。");
    const {width,height}=dimensions(layers);
    const lower=swapped?1:0,upper=1-lower,a=layers[lower],b=layers[upper];
    const oa=Math.max(0,Math.min(1,Number(opacity[lower]))),ob=Math.max(0,Math.min(1,Number(opacity[upper])));
    if(!Number.isFinite(oa)||!Number.isFinite(ob))throw new Error("图层不透明度无效。");
    const output=new Uint8ClampedArray(width*height*4);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=(y*width+x)*4,ia=x<a.width&&y<a.height?(y*a.width+x)*4:-1,ib=x<b.width&&y<b.height?(y*b.width+x)*4:-1;
      const aa=ia<0?0:oa*a.data[ia+3]/255,ab=ib<0?0:ob*b.data[ib+3]/255;
      for(let c=0;c<3;c++){
        const base=ia<0?0:a.data[ia+c]*aa,top=ib<0?0:b.data[ib+c];
        let value;
        if(mode==="normal")value=base*(1-ab)+top*ab;
        else if(mode==="add")value=Math.min(255,base+top*ab);
        else value=base+(255-base)*top*ab/255;
        output[i+c]=Math.round(value);
      }
      output[i+3]=255;
    }
    return {width,height,data:output};
  }
  root.LayerCompositor={dimensions,compose};
})(typeof self!=="undefined"?self:globalThis);

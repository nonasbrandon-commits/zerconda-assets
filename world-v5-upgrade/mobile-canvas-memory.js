import {Texture} from 'three';
const marker=Symbol.for('zerconda.mobileCanvasMemory');
// Budget completed canvas textures before the world retains/uploads them. The
// weak original permits live signs to redraw without retaining every static
// high-resolution authoring canvas for the lifetime of the town.
export function installMobileCanvasMemory({limit=512}={}){
 if(!globalThis.matchMedia?.('(pointer:coarse)').matches||typeof WeakRef!=='function')return()=>({enabled:false});
 const proto=Texture.prototype;if(proto[marker])return proto[marker];
 const descriptor=Object.getOwnPropertyDescriptor(proto,'needsUpdate'),records=new WeakMap();
 const stats={enabled:true,limit,resized:0,refreshes:0,pixelsAvoided:0};
 function budget(texture){
  if(texture.isRenderTargetTexture||texture.isVideoTexture||texture.isDataTexture)return;
  const source=texture.source;if(!source)return;
  let record=records.get(source),image=source.data;
  if(record&&image===record.small){const original=record.original.deref();if(!original)return;image=original;}
  else record=null;
  if(!(image instanceof HTMLCanvasElement)||Math.max(image.width,image.height)<=limit)return;
  const scale=limit/Math.max(image.width,image.height),width=Math.max(1,Math.round(image.width*scale)),height=Math.max(1,Math.round(image.height*scale));
  const small=record?.small||document.createElement('canvas');
  if(small.width!==width)small.width=width;if(small.height!==height)small.height=height;
  const context=small.getContext('2d');if(!context)return;
  context.clearRect(0,0,width,height);context.drawImage(image,0,0,width,height);
  source.data=small;
  if(record)stats.refreshes++;else{records.set(source,{original:new WeakRef(image),small});stats.resized++;stats.pixelsAvoided+=image.width*image.height-width*height;}
 }
 Object.defineProperty(proto,'needsUpdate',{...descriptor,set(value){if(value===true)budget(this);descriptor.set.call(this,value);}});
 const report=()=>({...stats,textureBytesAvoided:stats.pixelsAvoided*4});Object.defineProperty(proto,marker,{value:report});return report;
}

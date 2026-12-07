import {createFrame,clearFrame,createFx,composite,PAL} from '../vendor/pixelfx/src/core/index.js';
import {names} from './names.js';
export {PAL};
const modules=new Map();
export function loadEffect(id){
 if(!Object.hasOwn(names,id)) throw Error('Magia desconhecida');
 if(!modules.has(id)) modules.set(id,import('../vendor/pixelfx/src/fx/'+id+'.js').catch(e=>{modules.delete(id);throw e}));
 return modules.get(id);
}
const swatches=new Map();
function paletteMap(name){
 if(!swatches.has(name))swatches.set(name,PAL[name].map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))));
 return swatches.get(name);
}
// Use the artist's ramp options where available. Post-coloring also covers fixed-color effects.
export class Visual {
 constructor(mod,palette='original',parameters={}){
  this.mod=mod;this.palette=palette;this.parameters=parameters;const m=mod.meta;
  this.frame=createFrame(...m.size);this.canvas=document.createElement('canvas');
  [this.canvas.width,this.canvas.height]=m.size;this.ctx=this.canvas.getContext('2d');
  this.img=this.ctx.createImageData(...m.size);
  this.reset();
 }
 reset(){
  const m=this.mod.meta;this.fx=createFx(this.mod,{x:m.origin[0],y:m.origin[1],...this.parameters,...(PAL[this.palette]?{palette:PAL[this.palette]}:{})});
  this.last=-1;
 }
 render(t){
  const m=this.mod.meta;
  t=Math.max(0,m.loop?t%m.duration:Math.min(t,m.duration-.001));
  if(t+.001<this.fx.t)this.reset();
  if(this.last>=0&&Math.abs(t-this.last)<1/24)return;
  this.fx.update(Math.max(0,t-this.fx.t));this.last=t;clearFrame(this.frame);this.fx.draw(this.frame);
  const bytes=this.img.data;composite(this.frame,bytes);
  const recolor=this.palette!=='original'&&!this.mod.meta.options?.palette?paletteMap(this.palette):null;
  const w=this.canvas.width,h=this.canvas.height;let loX=w,hiX=-1,loY=h,hiY=-1;
  for(let k=0;k<w*h;k++){
   const i=k*4;if(bytes[i+3]<12)continue;
   if(recolor){const v=(bytes[i]*.30+bytes[i+1]*.59+bytes[i+2]*.11)/255;const c=recolor[Math.round(v*(recolor.length-1))];bytes[i]=c[0];bytes[i+1]=c[1];bytes[i+2]=c[2]}
   const x=k%w,y=Math.floor(k/w);loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y);
  }
  this.bounds=hiX<0?null:[loX,loY,hiX-loX+1,hiY-loY+1];this.ctx.putImageData(this.img,0,0);
 }
 paint(ctx,x,y,w,h,angle=0){
  if(!this.bounds)return;
  const [sx,sy,sw,sh]=this.bounds, k=Math.min(w/sw,h/sh);
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(this.canvas,sx,sy,sw,sh,-sw*k/2,-sh*k/2,sw*k,sh*k);ctx.restore();
 }
}
const thumbs=new Map();
export async function thumbnail(id,palette='original'){
 const key=id+':'+palette;if(thumbs.has(key))return thumbs.get(key);
 const mod=await loadEffect(id);const v=new Visual(mod,palette),m=mod.meta;
 // Pick the most visible of several moments, including short-lived impact flashes.
 let score=-1;const out=document.createElement('canvas');out.width=134;out.height=78;const ctx=out.getContext('2d');
 for(const fraction of [.09,.22,.38,.55,.7]){
  v.render(m.duration*fraction);if(!v.bounds)continue;
  let mass=0;for(let i=3;i<v.img.data.length;i+=16)mass+=v.img.data[i];
  if(mass<=score)continue;score=mass;ctx.clearRect(0,0,134,78);v.paint(ctx,67,39,110,65);
 }
 thumbs.set(key,out);return out;
}
export async function stamp(canvas,id,palette='original'){
 const token=canvas.dataset.key=id+':'+palette;const img=await thumbnail(id,palette);
 if(canvas.dataset.key!==token)return;
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;
 const k=Math.min(canvas.width/img.width,canvas.height/img.height);
 ctx.drawImage(img,(canvas.width-img.width*k)/2,(canvas.height-img.height*k)/2,img.width*k,img.height*k);
}

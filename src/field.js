import {Visual} from './effects.js';
import {schools} from './spells.js';
const getImage=src=>{const im=new Image();im.src=src;return im};
const arena=getImage('./assets/arena.png'),mages=getImage('./assets/duelists.png');
export const artReady=Promise.all([arena.decode(),mages.decode()]);
const ring=(ctx,x,y,rx,ry,color)=>{ctx.strokeStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.stroke()};
export class Field{
 constructor(canvas){this.ctx=canvas.getContext('2d');this.modules={};this.visuals=new WeakMap();this.bursts=[];this.idleVisuals=[]}
 prepare(modules){this.modules=modules;this.visuals=new WeakMap();this.bursts=[];this.idleVisuals=[]}
 impact(e){this.bursts.push({...e,age:0})}
 render(game,time,dt,phase){
  const ctx=this.ctx;ctx.imageSmoothingEnabled=false;
  if(!arena.naturalWidth)return;
  // Frame the two duelists and the space where their spells meet.
  ctx.save();
  const zoom=1.8;
  ctx.translate(320,162);
  ctx.scale(zoom,zoom);
  ctx.translate(-320,-210);
  ctx.drawImage(arena,0,0);
  // Small embers in the floor braziers and fireflies in the ruins.
  for(let i=0;i<25;i++){
   const x=i%2?34:605,y=i%4<2?182:275,k=(time*.57+i*.173)%1;
   ctx.fillStyle=k<.5?'#ffd080':'#be835c';ctx.fillRect(x+Math.sin(k*6+i)*3,y-20-18*k,1,2);
   ctx.fillStyle='rgba(217,210,171,'+(.25+.18*Math.sin(i+time))+')';ctx.fillRect((i*211+Math.sin(time*.5+i)*4)%640,123+Math.sin(i*1.4+time*.3)*22,1,1);
  }
  const waiting=phase==='ready';
  if(waiting){
   const p=game.fighters[0],m=this.modules[p.spell.id];
   if(m){this.idleVisuals[0]??=new Visual(m,p.build.palette);
    const fx=this.idleVisuals[0];fx.render((time*.7)%m.meta.duration);const k=(time*.37)%1;
    const start=p.x+15,end=game.fighters[1].x-22;
    if(k>.08&&k<.94)fx.paint(ctx,start+(end-start)*k,222-Math.sin(k*Math.PI)*14,51,35);
   }
  }
  for(let i=0;i<2;i++){
   const p=game.fighters[i],accent=i?'#e29d9a':'#8bdcd5';
   ctx.fillStyle='#1717258c';ctx.beginPath();ctx.ellipse(p.x,p.y,17,4,0,0,Math.PI*2);ctx.fill();
   ring(ctx,p.x,p.y,18,4.5,accent+'a8');
   const row=p.swing>0?2:p.walk?1:0;
   const f=Math.floor(time*(p.walk||p.swing?10:4))%8;
   ctx.save();const punch=game.spells.find(e=>e.i===i&&e.form==='punch');
   ctx.translate(Math.round(punch?punch.x-p.face*15:p.x),Math.round(p.y));ctx.scale(-p.face,1);
   if(p.flash>.02)ctx.filter='brightness(2.0)';
   if(mages.naturalWidth)ctx.drawImage(mages,f*32,(p.mage*3+row)*32,32,32,-29,-46,58,58);ctx.restore();
   ctx.font='bold 8px monospace';ctx.textAlign='center';ctx.fillStyle='#161923';ctx.fillRect(p.x-10,p.y-52,20,11);ctx.fillStyle=accent;
   ctx.fillText(i?(game.bot?'BOT':'J2'):'J1',p.x,p.y-44);
  }
  for(const e of game.spells){
   const mod=this.modules[e.id];if(!mod)continue;
   let fx=this.visuals.get(e);if(!fx){fx=new Visual(mod,e.palette,e.parameters);this.visuals.set(e,fx)}
   fx.render(mod.meta.loop?e.age+.13:mod.meta.duration*(.12+.73*Math.min(1,e.travel/e.s.range)));
   const width=Math.max(90,e.s.radius*(e.form==='bolt'?7:8));
   fx.paint(ctx,e.x,e.y,width,Math.max(75,e.s.radius*6),e.form==='bolt'&&e.dir<0?Math.PI:0);
   ring(ctx,e.x,e.y,e.s.radius,e.s.radius,schools[game.fighters[e.i].spell.school][1]+'50');
  }
  for(const b of this.bursts){
   b.age+=dt;
   if(b.type==='fade'){if(b.radius)ring(ctx,b.x,b.y,Math.max(1,b.radius*Math.min(1,b.age*5)),Math.max(1,b.radius*Math.min(1,b.age*5)),'#d6bf947a');continue}
   if(b.type==='clash'){
    const k=Math.min(1,b.age/.40);ring(ctx,b.x,b.y,3+k*32,3+k*32,'rgba(255,225,155,'+(1-k)+')');
    for(let j=0;j<12;j++){const a=j*Math.PI/6;ctx.fillStyle=j%2?'#ffdf88':'#ffefdc';ctx.fillRect(b.x+Math.cos(a)*k*35,b.y+Math.sin(a)*k*31,3,2)}
    continue;
   }
   const m=this.modules['impacts/hit-spark'];
   if(m){b.fx??=new Visual(m,b.palette);b.fx.render(m.meta.duration*Math.min(.99,b.age/.39));b.fx.paint(ctx,b.x,b.y-19,46,40)}
   ctx.font='bold 13px monospace';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#28212a';ctx.fillStyle='#ffe3a6';
   ctx.strokeText('−'+b.damage,b.x,b.y-43-b.age*20);ctx.fillText('−'+b.damage,b.x,b.y-43-b.age*20);ctx.lineWidth=1;
  }
  this.bursts=this.bursts.filter(b=>b.age<.42);ctx.restore();
 }
}

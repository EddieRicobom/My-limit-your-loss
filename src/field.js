import {Visual,PAL} from './effects.js';
import {schools} from './spells.js';
const getImage=src=>{const im=new Image();im.src=src;return im};
const arena=getImage('./assets/arena.png'),mages=getImage('./assets/duelists.png');
export const artReady=Promise.all([arena.decode(),mages.decode()]);
const ring=(ctx,x,y,rx,ry,color)=>{ctx.strokeStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.stroke()};
const tau=Math.PI*2;

function caption(ctx,text,x,y,color){
 ctx.font='bold 8px monospace';ctx.textAlign='center';
 ctx.lineWidth=2.5;ctx.strokeStyle='#201a26';ctx.strokeText(text,x,y);
 ctx.fillStyle=color;ctx.fillText(text,x,y);ctx.lineWidth=1;
}

function charge(ctx,e,color,name){
 const progress=1-e.delay/e.initialDelay;
 const radius=15-progress*10;
 ctx.strokeStyle=color;ctx.lineWidth=1.4;
 for(let i=0;i<3;i++){
  const angle=progress*5+i*tau/3;
  ctx.beginPath();ctx.arc(e.start,e.y,radius,angle,angle+1.35);ctx.stroke();
  const distance=radius+7*(1-progress);
  ctx.fillStyle=color;ctx.fillRect(e.start+Math.cos(angle)*distance-1,e.y+Math.sin(angle)*distance-1,2,2);
 }
 ctx.fillStyle='#fff4d2';ctx.fillRect(e.start-2,e.y-2,4,4);
 ctx.font='bold 7px monospace';ctx.textAlign='center';
 const width=Math.min(116,ctx.measureText(name).width+8);
 ctx.fillStyle='#151521df';ctx.fillRect(e.start-width/2,e.y-51,width,11);
 ctx.fillStyle=color;ctx.fillRect(e.start-width/2,e.y-41,width*progress,1);
 ctx.fillStyle='#fff4e4';ctx.fillText(name,e.start,e.y-43,width-4);
}

function drawSpell(ctx,game,e,fx,color){
 const progress=Math.min(1,e.travel/e.s.range),size=e.s.radius;
 const duration=fx.mod.meta.duration;
 fx.render(fx.mod.meta.loop?e.age+.13:duration*(.12+.78*progress));
 if(e.form==='wave'){
  const reach=Math.max(3,e.travel*(e.s.waveWidth??1));
  ctx.lineWidth=2;ring(ctx,e.start,e.y+10,reach,Math.max(2,Math.min(23,reach*.26)),color);
  ctx.globalAlpha=.45;ring(ctx,e.start,e.y+10,reach*.91,Math.max(2,Math.min(20,reach*.22)),color);ctx.globalAlpha=1;
  fx.paint(ctx,e.start,e.y,reach*2,Math.min(reach*1.7,74+size*2));
 }else if(e.form==='seal'){
  const radius=size*1.6;
  ctx.globalAlpha=.55;ring(ctx,e.x,e.y+12,radius,5,color);ctx.globalAlpha=1;
  ctx.lineWidth=2;ctx.strokeStyle=color;ctx.beginPath();
  ctx.ellipse(e.x,e.y+12,radius+3,7,0,-Math.PI/2,-Math.PI/2+tau*progress);ctx.stroke();
  const span=(48+size*4)*(.55+.45*progress);
  fx.paint(ctx,e.x,e.y-3,span,span);
 }else{
  const length=Math.min(e.travel,e.form==='punch'?27:43);
  for(let i=6;i>0;i--){
   const from=game.point(e,e.travel-length*i/6),to=game.point(e,e.travel-length*(i-1)/6);
   ctx.globalAlpha=(7-i)*.1;ctx.lineWidth=(7-i)*.9;
   ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();
  }
  ctx.globalAlpha=1;ctx.translate(e.x,e.y);ctx.scale(e.dir,1);
  const ahead=game.point(e,e.travel+1);
  ctx.rotate(Math.atan2(ahead.y-e.y,Math.abs(ahead.x-e.x)));
  const span=(e.form==='punch'?35:50)+size*3;
  fx.paint(ctx,0,0,span,span*.87);
  if(e.form==='punch')gauntlet(ctx,span);
 }
}

function gauntlet(ctx,size){
 const k=size/68;
 ctx.save();ctx.scale(k,k);
 const plate=(points,fill)=>{
  ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);
  ctx.closePath();ctx.strokeStyle='#482955';ctx.lineWidth=2.2;ctx.fillStyle=fill;ctx.fill();ctx.stroke();
 };
 plate([[-40,-9],[-13,-13],[-6,-18],[13,-18],[24,-8],[22,9],[8,16],[-16,10],[-36,12]],'#9568a5');
 plate([[-37,-8],[-18,-11],[-15,9],[-36,11]],'#5e4b7c');
 for(let i=0;i<4;i++){
  const x=5+Math.sin((i+.3)*.85)*7,y=-19+i*8;
  plate([[x,y],[x+13,y],[x+17,y+3],[x+15,y+8],[x+1,y+8],[x-3,y+5]],'#efd292');
  ctx.fillStyle='#fff1c6';ctx.fillRect(x+2,y+1,9,2);
 }
 plate([[-6,0],[0,-7],[14,-4],[16,1],[10,5],[4,3],[-1,8]],'#c7a0b8');
 ctx.restore();
}

function snappedChain(ctx,b){
 const t=Math.min(1,b.age/.60),dx=b.x-b.anchor,dy=b.y-b.baseY;
 const length=Math.hypot(dx,dy),links=Math.max(4,Math.round(length/8));
 ctx.save();ctx.translate(b.anchor,b.baseY);ctx.rotate(Math.atan2(dy,dx));ctx.globalAlpha=1-t*t;
 for(let j=0;j<links;j++){
  const p=(j+.5)/links,side=p<.5?-1:1;
  const x=length*p+side*Math.min(13,length*.18)*t*(1-Math.abs(2*p-1));
  const y=Math.sin(p*Math.PI)*(8*t*t-4*Math.sin(Math.PI*t))+(j%2?1:-1)*t;
  ctx.lineWidth=2.6;ring(ctx,x,y,4.8,j%2?1.5:3.2,'#46273a');
  ctx.lineWidth=1.3;ring(ctx,x,y-1,4.6,j%2?1.4:2.8,j%2?'#e7bb99':'#fae2bd');
 }
 ctx.restore();
 caption(ctx,'Vínculo rompido · −6 PV',b.anchor,b.baseY-30-t*6,'#ffc8a2');
}

function bloodPrice(ctx,b){
 const t=Math.min(1,b.age/.56);
 for(let j=0;j<5;j++){
  const p=Math.min(1,t*1.45-j*.1);if(p<=0)continue;
  const x=b.x+b.face*(3+p*18),y=b.y-17-15*Math.sin(p*Math.PI)-p*4+(j-2)*2;
  ctx.fillStyle='#771e37';ctx.fillRect(x-2,y-3,4,5);ctx.fillStyle='#ff8496';ctx.fillRect(x-1,y-2,2,3);
 }
 caption(ctx,'−8 PV',b.x,b.y-57-t*8,'#ffabb5');
}

function forecast(ctx,plan){
 const {x,from,target,face,range,form,radius,lane}=plan,start=x+14*face;
 const y=223,span=Math.abs(target-start),end=Math.min(range,span);
 ctx.save();ctx.lineWidth=1;ctx.strokeStyle='#ffe6a8a8';ctx.setLineDash([3,4]);
 if(form==='bolt'||form==='punch'){
  ctx.beginPath();
  for(let d=0;d<=range;d+=3){
   const lift=form==='bolt'&&lane==='arc'?Math.sin(Math.PI*Math.min(1,d/span))*61:0;
   if(d===0)ctx.moveTo(start,y-lift);else ctx.lineTo(start+d*face,y-lift);
  }
  ctx.stroke();
 }else if(form==='seal'){
  ring(ctx,start+face*end,y+12,radius*1.6,6,'#ffe6a8');
 }else{
  ctx.beginPath();ctx.moveTo(start,y+12);ctx.lineTo(start+face*range,y+12);ctx.stroke();
  ring(ctx,start+face*range,y+12,3,3,'#ffe6a8');
 }
 ctx.setLineDash([]);
 if(x!==from){
  ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(from,249);ctx.lineTo(x,249);ctx.stroke();
  ring(ctx,x,243,15,3,'#ffe6a8');
 }
 ctx.restore();
}

export class Field{
 constructor(canvas){this.ctx=canvas.getContext('2d');this.modules={};this.visuals=new WeakMap();this.bursts=[]}
 prepare(modules){this.modules=modules;this.visuals=new WeakMap();this.bursts=[]}
 impact(e){this.bursts.push({...e,age:0})}
 render(game,time,dt,tossing=false){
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
  if(game.round>=7){
   ctx.fillStyle='rgba(107,22,42,.18)';ctx.fillRect(0,0,640,324);
  }
  if(this.forecast)forecast(ctx,this.forecast);
  for(let i=0;i<2;i++){
   const p=game.fighters[i],accent=i?'#e29d9a':'#8bdcd5';
   const moving=p.stepTime>0,progress=moving?1-p.stepTime/.26:1;
   const drawX=moving?p.fromX+(p.x-p.fromX)*Math.sin(progress*Math.PI/2):p.x;
   ctx.fillStyle='#1717258c';ctx.beginPath();ctx.ellipse(drawX,p.y,17,4,0,0,Math.PI*2);ctx.fill();
   ring(ctx,drawX,p.y,18,4.5,accent+'a8');
   const row=moving?1:!tossing&&p.swing>0?2:0;
   const cast=game.spells.find(e=>e.i===i);
   const f=moving?Math.min(7,Math.floor(8*progress)):!tossing&&p.swing>0?(cast?.delay>0?Math.min(4,Math.floor(5*(1-cast.delay/cast.initialDelay))):Math.min(7,5+Math.floor(3*(1-Math.min(1,p.swing/.24))))):Math.floor(time*(p.walk?10:4))%8;
   ctx.save();const punch=cast?.form==='punch'&&!cast.delay?cast:null;
   ctx.translate(Math.round(punch?punch.x-p.face*15:drawX),Math.round(p.y));ctx.scale(-p.face,1);
   if(p.flash>.02)ctx.filter='brightness(2.0)';
   if(mages.naturalWidth)ctx.drawImage(mages,f*32,(p.mage*3+row)*32,32,32,-29,-46,58,58);ctx.restore();
   ctx.font='bold 8px monospace';ctx.textAlign='center';ctx.fillStyle='#161923';ctx.fillRect(drawX-10,p.y-52,20,11);ctx.fillStyle=accent;
   ctx.fillText(i?(game.bot?'BOT':'J2'):'J1',drawX,p.y-44);
  }
  if(!tossing)for(const e of game.spells){
   const mod=this.modules[e.id];if(!mod)continue;
   const spell=game.fighters[e.i].spell;
   const ramp=PAL[e.palette],color=ramp?ramp[Math.floor(ramp.length*.65)]:schools[spell.school][1];
   ctx.save();
   if(e.delay>0&&game.fighters[e.i].stepTime>0){ctx.restore();continue}
   if(e.delay>0)charge(ctx,e,color,e.form==='punch'?'Soco':spell.name);
   else{
    let fx=this.visuals.get(e);if(!fx){fx=new Visual(mod,e.palette,e.parameters);this.visuals.set(e,fx)}
    if(e.age<.22){
     const k=e.age/.22;ctx.globalAlpha=1-k;ring(ctx,e.start,e.y,3+k*9,3+k*17,color);ctx.globalAlpha=1;
    }
    drawSpell(ctx,game,e,fx,color);
   }
   ctx.restore();
  }
  if(!game.finished&&!tossing)for(const [owner,c] of game.contexts.entries()){
   if(c.potato==null)continue;
   const holder=game.fighters[c.potato],source=game.fighters[owner],t=(c.flight||0)/.28;
   const x=holder.x+(source.x-holder.x)*t+(owner?10:-10);
   const y=holder.y-33-Math.sin(Math.PI*t)*31+Math.sin(time*7)*1.6;
   ctx.fillStyle='#512f25';ctx.fillRect(x-8,y-5,16,10);
   ctx.fillStyle='#ce9954';ctx.fillRect(x-6,y-7,11,12);ctx.fillRect(x-8,y-3,15,7);
   ctx.fillStyle='#8b522a';ctx.fillRect(x-4,y,2,2);ctx.fillRect(x+2,y-4,2,2);
   ctx.fillStyle='#e6c790';ctx.fillRect(x+3,y-10,2,5);
   ctx.fillStyle=Math.sin(time*22)>0?'#ff8139':'#ffed9c';ctx.fillRect(x+2,y-13,4,4);
  }
  for(const b of this.bursts){
   b.age+=dt;
   if(b.type==='fizzle'){
    if(b.id==='noEncore'){
     ctx.save();ctx.translate(b.x+(b.i?-1:1)*b.age*24,b.y+8-b.age*14);ctx.scale(b.i?-1:1,1);
     ctx.fillStyle='#bb453b';ctx.fillRect(-8,2,6,3);ctx.fillRect(-11,5,5,2);
     ctx.fillStyle='#69bb70';ctx.fillRect(-5,-5,11,9);ctx.fillRect(0,-9,7,7);
     ctx.fillStyle='#258686';ctx.fillRect(-7,Math.sin(b.age*30)>0?-6:-1,8,4);
     ctx.fillStyle='#ffd578';ctx.fillRect(7,-6,3,3);ctx.fillStyle='#26212c';ctx.fillRect(4,-7,1,1);ctx.restore();
    }
    caption(ctx,b.id==='noEncore'?'CURRUPACO!':b.reason,b.x,b.y-b.age*12,'#ffda9e');continue;
   }
   if(b.type==='shatter'||b.type==='potato'){
    const k=Math.min(1,b.age/.48);ctx.save();ctx.globalAlpha=1-k;
    for(let n=0;n<14;n++){
     const a=n*tau/14;ctx.fillStyle=b.type==='potato'?(n%2?'#ffaf40':'#ffe680'):(n%2?'#a3eaff':'#edfaff');
     ctx.save();ctx.translate(b.x+Math.cos(a)*k*29,b.y+Math.sin(a)*k*22);ctx.rotate(a+k*2);
     ctx.fillRect(-1,-2,3,6);ctx.restore();
    }
    ctx.restore();if(b.type==='potato')caption(ctx,'BATATA! −10 PV',b.x,b.y-25-k*8,'#ffdd99');continue;
   }
   if(b.type==='fracture'){snappedChain(ctx,b);continue}
   if(b.type==='blood'){bloodPrice(ctx,b);continue}
   if(b.type==='interrupted'){
    caption(ctx,'Interrompida',b.x,b.y-62-b.age*9,'#ffc1a8');continue;
   }
   if(b.type==='fade'){if(b.radius)ring(ctx,b.x,b.y,Math.max(1,b.radius*Math.min(1,b.age*5)),Math.max(1,b.radius*Math.min(1,b.age*5)),'#d6bf947a');continue}
   if(b.type==='clash'){
    const k=Math.min(1,b.age/.40);ring(ctx,b.x,b.y,3+k*32,3+k*32,'rgba(255,225,155,'+(1-k)+')');
    for(let j=0;j<12;j++){const a=j*Math.PI/6;ctx.fillStyle=j%2?'#ffdf88':'#ffefdc';ctx.fillRect(b.x+Math.cos(a)*k*35,b.y+Math.sin(a)*k*31,3,2)}
    const result=b.winner===null?'Anulação':(b.winner===0?'J1':game.bot?'Bot':'J2')+' atravessou';
    caption(ctx,result,b.x,b.y-18-k*10,'#ffe8a9');
    continue;
   }
   const m=this.modules['impacts/hit-spark'];
   if(m){b.fx??=new Visual(m,b.palette);b.fx.render(m.meta.duration*Math.min(.99,b.age/.40));b.fx.paint(ctx,b.x,b.y-19,64,56)}
   ctx.font='bold 13px monospace';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#28212a';ctx.fillStyle='#ffe3a6';
   ctx.strokeText('−'+b.damage,b.x,b.y-43-b.age*20);ctx.fillText('−'+b.damage,b.x,b.y-43-b.age*20);ctx.lineWidth=1;
  }
  this.bursts=this.bursts.filter(b=>b.age<(['hit','interrupted','fracture','blood','fizzle','potato','shatter'].includes(b.type)?.63:.40));ctx.restore();
 }
}

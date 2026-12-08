import {catalog,buildStats} from './spells.js';
export const positions=[230,410], floor=243;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// Earliest contact of two moving circles over the current simulation interval.
export function contact(a,b,c,d,r){
 const x=a.x-c.x,y=a.y-c.y,dx=b.x-a.x-d.x+c.x,dy=b.y-a.y-d.y+c.y;
 const k=x*x+y*y-r*r;if(k<=0)return 0;
 const speed=dx*dx+dy*dy,projection=x*dx+y*dy,disc=projection*projection-speed*k;
 if(!speed||disc<0)return Infinity;
 const t=(-projection-Math.sqrt(disc))/speed;return t>=0&&t<=1?t:Infinity;
}
export function fighter(load,i){
 const spell=catalog[load.id];return {spell,build:load.build,mage:load.mage,x:positions[i],y:floor,
  face:i?-1:1,hp:100,flash:0,swing:0,stats:buildStats(spell,load.build),blocked:null,vows:[]};
}
export class Duel{
 constructor(loads,bot){this.fighters=loads.map(fighter);this.bot=bot;this.spells=[];this.events=[];this.round=0;this.winner=null;this.finished=true}
 startRound(loads){
  if(this.winner!==null||!this.finished)return false;
  const picks=loads.map((load,i)=>{
   const vows=[...new Set([...this.fighters[i].vows,...(load.build.vows||[])])];
   const build={...load.build,vows,limits:[...new Set([...vows,...load.build.limits])]};
   return {...fighter({...load,build},i),lane:load.lane,pass:!!load.pass};
  });
  if(picks.some((p,i)=>{
   if(p.pass)return false;
   const ids=p.build.limits, punch=ids.includes('fist');
   return this.fighters[i].hp<=p.stats.blood || this.fighters[i].blocked===(punch?'fist':p.spell.id)
    || (ids.includes('boltOnly')&&(punch||p.spell.form!=='bolt'));
  }))return false;
  this.round++;this.finished=false;this.spells=[];this.events=[];this.tail=0;
  picks.forEach((p,i)=>{
   const f=this.fighters[i];Object.assign(f,{spell:p.spell,build:p.build,mage:p.mage,stats:p.stats});
   if(p.pass){f.hp=Math.max(0,f.hp-4);f.blocked=null;f.hitEnemy=true;f.stats={};this.events.push({type:'pass',i});return}
   f.vows=p.build.vows;
   const punch=p.build.limits.includes('fist');
   f.hp-=p.stats.blood;f.hitEnemy=false;f.swing=0;f.blocked=p.stats.recovery?(punch?'fist':p.spell.id):null;
   if(p.build.limits.includes('coin')){
    const failed=Math.random()<.5;this.events.push({type:'coin',i,failed});if(failed)return;
   }
   f.swing=p.stats.castTime+.24;
   const x=f.x+f.face*14;this.spells.push({i,id:punch?'impacts/blunt-hit':p.spell.id,form:punch?'punch':p.spell.form,palette:p.build.palette,parameters:p.build.parameters||{},s:p.stats,
    x:!punch&&p.spell.form==='seal'?x+f.face*Math.min(p.stats.range,152):x,y:floor-20,start:x,dir:f.face,lane:p.lane,delay:p.stats.castTime,initialDelay:p.stats.castTime,wonClash:false,travel:0,age:0,power:p.stats.damage,dead:false});
  });this.events.push({type:'cast'});return true;
 }
 point(e,d){
  const span=Math.abs(positions[1]-positions[0])-28;
  if(e.form==='punch')return {x:e.start+e.dir*d,y:floor-20};
  if(e.form==='wave') return {x:e.start,y:floor-20};
  if(e.form==='seal') return {x:e.start+e.dir*Math.min(e.s.range,span),y:floor-20};
  const lift=e.lane==='arc'?Math.sin(Math.PI*clamp(d/span,0,1))*61:0;
  return {x:e.start+e.dir*d,y:floor-20-lift};
 }
 hit(e,target){
  e.dead=true;const victim=this.fighters[target];
  const unchallenged=this.fighters[e.i].build.limits.includes('duelist')&&!e.wonClash;
  const damage=Math.max(1,Math.round(e.power*(unchallenged?.5:1)*(victim.stats.exposed?1.5:1)));
  const channel=this.spells.find(sp=>sp.i===target&&!sp.dead&&sp.delay>0);
  if(channel&&victim.build.limits.includes('channel')){
   channel.dead=true;victim.swing=0;this.events.push({type:'interrupted',i:target,x:victim.x,y:victim.y});
  }
  victim.hp=Math.max(0,victim.hp-damage);victim.flash=.23;this.fighters[e.i].hitEnemy=true;
  this.events.push({type:'hit',i:e.i,x:victim.x,y:floor,damage,palette:e.palette});
 }
 tick(dt){
  if(this.finished)return;
  this.fighters.forEach(f=>{f.swing=Math.max(0,f.swing-dt);f.flash=Math.max(0,f.flash-dt)});
  for(const e of this.spells)e.delay=Math.max(0,e.delay-dt);
  const active=this.spells.filter(e=>!e.dead&&e.delay===0);
  const next=active.map(e=>this.point(e,Math.min(e.s.range,e.travel+e.s.speed*dt)));
  const impacts=[];
  active.forEach((e,j)=>{
   const enemy=this.fighters[1-e.i],center={x:enemy.x,y:enemy.y-20};
   const time=(e.form==='bolt'||e.form==='punch')?contact(e,next[j],center,center,8+e.s.radius):Infinity;if(Number.isFinite(time))impacts.push({time,e});
  });
  if(active.length===2){
   const [a,b]=active;const ra=a.form==='wave'?Math.min(a.s.range,a.travel):a.s.radius;const rb=b.form==='wave'?Math.min(b.s.range,b.travel):b.s.radius;const time=contact(a,next[0],b,next[1],ra+rb);
   if(Number.isFinite(time))impacts.push({time,a,b});
  }
  impacts.sort((a,b)=>a.time-b.time||Number(!!b.a)-Number(!!a.a));
  for(const hit of impacts){
   if(hit.e){if(!hit.e.dead)this.hit(hit.e,1-hit.e.i);continue}
   const {a,b,time}=hit;if(a.dead||b.dead)continue;
   const radius=e=>e.form==='wave'?e.travel:e.s.radius;
   const share=radius(a)/Math.max(1,radius(a)+radius(b));
   const ax=a.x+(next[0].x-a.x)*time,ay=a.y+(next[0].y-a.y)*time;
   const bx=b.x+(next[1].x-b.x)*time,by=b.y+(next[1].y-b.y)*time;
   const x=ax+(bx-ax)*share,y=ay+(by-ay)*share;
   const powerA=a.power*(a.s.fragile?.5:1),powerB=b.power*(b.s.fragile?.5:1);
   const delta=powerA-powerB,draw=Math.abs(delta)<=Math.max(powerA,powerB)*.10;
   for(const spell of [a,b]){
    const owner=this.fighters[spell.i];
    if(owner.build.limits.includes('fracture')){
     owner.hp=Math.max(0,owner.hp-6);
     this.events.push({type:'fracture',i:spell.i,damage:6});
    }
   }
   this.events.push({type:'clash',x,y,winner:draw?null:delta>0?0:1});
   if(draw){a.dead=b.dead=true}else{const strong=delta>0?a:b,weak=delta>0?b:a;weak.dead=true;strong.wonClash=true;strong.power=Math.max(1,Math.round(Math.abs(delta)))}
  }
  active.forEach((e,j)=>{
   if(e.dead)return;Object.assign(e,next[j]);e.age+=dt;e.travel=Math.min(e.s.range,e.travel+e.s.speed*dt);
   if(e.travel>=e.s.range){
    const target=this.fighters[1-e.i],radius=['bolt','punch'].includes(e.form)?0:e.form==='wave'?e.s.range:e.s.radius*1.6;
    if(radius&&Math.hypot(e.x-target.x,e.y-target.y+20)<=radius+8)this.hit(e,1-e.i);
    this.events.push({type:'fade',x:e.x,y:e.y,radius});e.dead=true;
   }
  });
  this.spells=this.spells.filter(e=>!e.dead);
  if(!this.spells.length){this.tail+=dt;if(this.tail>.65){this.finished=true;this.fighters.forEach((f,i)=>{if(!f.hitEnemy&&f.build.limits.includes('half')){const damage=Math.ceil(f.hp/2);f.hp-=damage;this.events.push({type:'half',i,damage});}if(f.stats.backlash&&!f.hitEnemy){f.hp=Math.max(0,f.hp-12);this.events.push({type:'backlash',i,damage:12});}});const [a,b]=this.fighters;
   if(!a.hp||!b.hp)this.winner=!a.hp&&!b.hp?'draw':!b.hp?0:1;
  }}
 }
}

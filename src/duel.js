import {stances,destination,planStats,eclipseCost} from './tactics.js';
import {catalog,buildStats} from './spells.js';
import {pactRules} from './pacts.js';
export const positions=[230,410], floor=243;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// Earliest contact of two moving circles over the current simulation interval.
export function contact(a,b,c,d,r,growth=0){
 const x=a.x-c.x,y=a.y-c.y,dx=b.x-a.x-d.x+c.x,dy=b.y-a.y-d.y+c.y;
 const outside=x*x+y*y-r*r;if(outside<=0)return 0;
 const quadratic=dx*dx+dy*dy-growth*growth,linear=x*dx+y*dy-r*growth;
 const discriminant=linear*linear-quadratic*outside;
 if(discriminant<0)return Infinity;
 const denominator=Math.sqrt(discriminant)-linear;
 if(denominator<=0)return Infinity;
 const t=outside/denominator;return t<=1?t:Infinity;
}
export function fighter(load,i){
 const spell=catalog[load.id];return {spell,build:load.build,mage:load.mage,x:positions[i],y:floor,
  face:i?-1:1,hp:100,flash:0,swing:0,stats:buildStats(spell,load.build),blocked:null,vows:[],pending:[],previous:null,impetus:0,stance:'hold',stepTime:0};
}
export class Duel{
 constructor(loads,bot){this.fighters=loads.map(fighter);this.bot=bot;this.spells=[];this.events=[];this.round=0;this.history=[];this.winner=null;this.finished=true}
 applyPacts(i,phase){
  const f=this.fighters[i], context=this.contexts[i];
  const result={factor:1,cap:Infinity,cancel:false};
  for(const rule of f.rules){
   if(rule.phase!==phase||!rule.test(context))continue;
   const {action,amount}=rule;
   if(action==='clash'||action==='strike')result.factor*=amount;
   else if(action==='cap')result.cap=Math.min(result.cap,amount);
   else if(action==='cancel')result.cancel=true;
   else if(action==='hp'||action==='tithe'||action==='perPact'){
    const cost=action==='tithe'?Math.ceil(context.own.hp*amount):action==='perPact'?context.own.count*amount:amount;
    f.hp=Math.max(0,f.hp-cost);if(cost>0)context.paid=true;
   }else if(action.startsWith('next'))f.pending.push(rule);
   else if(action==='delay')f.stats.castTime+=amount;
   else{
    f.stats[action]=Math.max(1,Math.round(f.stats[action]*amount));
    if(action==='radius')f.stats.waveWidth=(f.stats.waveWidth??1)*amount;
   }
   if(action==='cancel'){context.paid=true;context.reason=rule.name;}
   this.events.push({type:'pact',i,id:rule.id});
  }
  return result;
 }
 startRound(loads){
  if(this.winner!==null||!this.finished)return false;
  const picks=loads.map((load,i)=>{
   const vows=[...new Set([...this.fighters[i].vows,...(load.build.vows||[])])];
   const build={...load.build,vows,limits:[...new Set([...vows,...load.build.limits])]};
   const f=this.fighters[i],pass=!!load.pass;
   const stance=!pass&&Object.hasOwn(stances,load.stance)?load.stance:'hold';
   const boost=!pass&&!!load.boost;
   const p=fighter({...load,build},i);
   return {...p,stats:planStats(p.spell,build,stance,boost,f.pending),stance,boost,aim:Object.hasOwn(stances,load.aim)?load.aim:'hold',lane:load.lane,pass};

  });
  if(picks.some((p,i)=>{
   if(p.pass)return false;
   const ids=p.build.limits, punch=ids.includes('fist');
   return (p.boost&&this.fighters[i].impetus<1)||this.fighters[i].hp<=p.stats.blood || this.fighters[i].blocked===(punch?'fist':p.spell.id)
    || (ids.includes('boltOnly')&&(punch||p.spell.form!=='bolt'));
  }))return false;
  this.round++;this.finished=false;this.spells=[];this.events=[];this.tail=0;
  // Both secret choices and both opening health totals are frozen before paying any risk.
  const choices=picks.map((p,i)=>({
   hp:this.fighters[i].hp,x:this.fighters[i].x,stance:p.stance,aim:p.aim,pass:p.pass,id:p.pass?null:p.spell.id,school:p.spell.school,
   form:p.pass?'pass':p.build.limits.includes('fist')?'punch':p.spell.form,lane:p.lane,
   count:p.pass?0:p.build.limits.length,vows:p.pass?0:p.build.vows.length,power:p.pass?0:p.stats.damage
  }));
  this.contexts=choices.map((own,i)=>({round:this.round,own,rival:choices[1-i],
   past:this.fighters[i].previous,rivalPast:this.fighters[1-i].previous,clash:null,hit:false,hurt:false,paid:false,dealt:0}));
  picks.forEach((p,i)=>{
   const f=this.fighters[i];Object.assign(f,{spell:p.spell,build:p.build,mage:p.mage,stats:p.stats});
   f.rules=p.pass?[]:p.build.limits.map(id=>pactRules.get(id)).filter(Boolean);
   f.fromX=f.x;f.x=destination(f,p.stance);f.stepTime=f.x===f.fromX?0:.26;f.stance=p.stance;
   if(p.boost)f.impetus--;
   f.pending=[];
   if(p.pass){f.hp=Math.max(0,f.hp-4);f.blocked=null;f.hitEnemy=true;f.stats={};this.events.push({type:'pass',i});return}
   f.vows=p.build.vows;
   const punch=p.build.limits.includes('fist');
   f.hp-=p.stats.blood;f.hitEnemy=false;f.swing=0;f.blocked=p.stats.recovery?(punch?'fist':p.spell.id):null;
   if(p.stats.blood)this.contexts[i].paid=true;
   if(p.stats.blood)this.events.push({type:'blood',i,x:f.x,y:f.y,face:f.face,damage:p.stats.blood});
   if(this.applyPacts(i,'reveal').cancel)return;
   if(p.build.limits.includes('coin')){
    const failed=Math.random()<.5;this.events.push({type:'coin',i,failed});if(failed){this.contexts[i].paid=true;this.contexts[i].reason='Coroa';return}
   }
   f.swing=p.stats.castTime+.24;
   const x=f.x+f.face*14;
   const targetPos={x:choices[1-i].x,face:-f.face};
   const aim=p.spell.form==='seal'&&!punch?destination(targetPos,p.aim):targetPos.x;
   const span=Math.abs(aim-x);this.spells.push({i,id:punch?'impacts/blunt-hit':p.spell.id,form:punch?'punch':p.spell.form,palette:p.build.palette,parameters:p.build.parameters||{},s:p.stats,
    x:!punch&&p.spell.form==='seal'?x+f.face*Math.min(p.stats.range,span):x,y:floor-20,start:x,span,dir:f.face,lane:p.lane,delay:p.stats.castTime,initialDelay:p.stats.castTime,wonClash:false,travel:0,age:0,power:p.stats.damage,dead:false});
  });this.events.push({type:'cast'});return true;
 }
 point(e,d){
  const span=e.span;
  if(e.form==='punch')return {x:e.start+e.dir*d,y:floor-20};
  if(e.form==='wave') return {x:e.start,y:floor-20};
  if(e.form==='seal') return {x:e.start+e.dir*Math.min(e.s.range,span),y:floor-20};
  const lift=e.lane==='arc'?Math.sin(Math.PI*clamp(d/span,0,1))*61:0;
  return {x:e.start+e.dir*d,y:floor-20-lift};
 }
 hit(e,target){
  e.dead=true;const victim=this.fighters[target];
  const unchallenged=this.fighters[e.i].build.limits.includes('duelist')&&!e.wonClash;
  const strike=this.applyPacts(e.i,'strike');
  const damage=Math.min(strike.cap,Math.max(1,Math.round(e.power*strike.factor*(unchallenged?.5:1)*(victim.stats.exposed?1.5:1)*(victim.stance==='advance'?1.2:1))));
  this.contexts[e.i].dealt+=damage;this.contexts[e.i].hit=true;this.contexts[target].hurt=true;
  const channel=this.spells.find(sp=>sp.i===target&&!sp.dead&&sp.delay>0);
  if(channel&&victim.build.limits.includes('channel')){
   channel.dead=true;victim.swing=0;this.contexts[target].paid=true;this.contexts[target].reason='Conjuração interrompida';this.events.push({type:'interrupted',i:target,x:victim.x,y:victim.y});
  }
  victim.hp=Math.max(0,victim.hp-damage);victim.flash=.23;this.fighters[e.i].hitEnemy=true;
  this.events.push({type:'hit',i:e.i,x:victim.x,y:floor,damage,palette:e.palette});
 }
 tick(dt){
  if(this.finished)return;
  this.fighters.forEach(f=>{f.stepTime=Math.max(0,f.stepTime-dt);f.swing=Math.max(0,f.swing-dt);f.flash=Math.max(0,f.flash-dt)});
  for(const e of this.spells)e.delay=Math.max(0,e.delay-dt);
  const active=this.spells.filter(e=>!e.dead&&e.delay===0);
  const next=active.map(e=>this.point(e,Math.min(e.s.range,e.travel+e.s.speed*dt)));
  const radii=active.map(e=>e.form==='wave'?e.travel*(e.s.waveWidth??1):e.s.radius);
  const growth=active.map(e=>e.form==='wave'?Math.min(e.s.range-e.travel,e.s.speed*dt)*(e.s.waveWidth??1):0);
  const impacts=[];
  active.forEach((e,j)=>{
   const enemy=this.fighters[1-e.i],center={x:enemy.x,y:enemy.y-20};
   const time=e.form==='seal'?Infinity:contact(e,next[j],center,center,8+radii[j],growth[j]);if(Number.isFinite(time))impacts.push({time,e});
  });
  if(active.length===2){
   const [a,b]=active;
   const time=contact(a,next[0],b,next[1],radii[0]+radii[1],growth[0]+growth[1]);
   if(Number.isFinite(time))impacts.push({time,a,b});
  }
  impacts.sort((a,b)=>a.time-b.time||Number(!!b.a)-Number(!!a.a));
  for(const hit of impacts){
   if(hit.e){if(!hit.e.dead)this.hit(hit.e,1-hit.e.i);continue}
   const {a,b,time}=hit;if(a.dead||b.dead)continue;
   const radiusA=radii[0]+growth[0]*time,radiusB=radii[1]+growth[1]*time;
   const share=radiusA/Math.max(1,radiusA+radiusB);
   const ax=a.x+(next[0].x-a.x)*time,ay=a.y+(next[0].y-a.y)*time;
   const bx=b.x+(next[1].x-b.x)*time,by=b.y+(next[1].y-b.y)*time;
   const x=ax+(bx-ax)*share,y=ay+(by-ay)*share;
   const powerA=a.power*(a.s.fragile?.5:1)*this.applyPacts(a.i,'clash').factor,powerB=b.power*(b.s.fragile?.5:1)*this.applyPacts(b.i,'clash').factor;
   const delta=powerA-powerB,draw=Math.abs(delta)<=Math.max(powerA,powerB)*.10;
   for(const spell of [a,b]){
    this.contexts[spell.i].clash=draw?'tie':spell===(delta>0?a:b)?'win':'loss';
    const owner=this.fighters[spell.i];
    if(owner.build.limits.includes('fracture')){
     owner.hp=Math.max(0,owner.hp-6);this.contexts[spell.i].paid=true;
     this.events.push({type:'fracture',i:spell.i,x,y,anchor:owner.x,baseY:owner.y-18,damage:6});
    }
   }
   this.events.push({type:'clash',x,y,winner:draw?null:delta>0?0:1});
   if(draw){a.dead=b.dead=true}else{const strong=delta>0?a:b,weak=delta>0?b:a;weak.dead=true;strong.wonClash=true;strong.power=Math.max(1,Math.round(Math.abs(delta)))}
  }
  active.forEach((e,j)=>{
   if(e.dead)return;Object.assign(e,next[j]);e.age+=dt;e.travel=Math.min(e.s.range,e.travel+e.s.speed*dt);
   if(e.travel>=e.s.range){
    const target=this.fighters[1-e.i],radius=['bolt','punch'].includes(e.form)?0:e.form==='wave'?e.s.range*(e.s.waveWidth??1):e.s.radius*1.6;
    if(radius&&Math.hypot(e.x-target.x,e.y-target.y+20)<=radius+8)this.hit(e,1-e.i);
    if(!this.contexts[e.i].hit)this.events.push({type:'miss',i:e.i,form:e.form});
    this.events.push({type:'fade',x:e.x,y:e.y,radius});e.dead=true;
   }
  });
  this.spells=this.spells.filter(e=>!e.dead);
  if(!this.spells.length){
   this.tail+=dt;
   if(this.tail>.65)this.finishRound();
  }
 }
 finishRound(){
  this.finished=true;
  const eclipse=eclipseCost(this.round);
  this.fighters.forEach((f,i)=>{
   this.applyPacts(i,'settle');
   const c=this.contexts[i];
   if(!f.hitEnemy&&f.build.limits.includes('half')){
    const damage=Math.ceil(f.hp/2);f.hp-=damage;c.paid=true;this.events.push({type:'half',i,damage});
   }
   if(f.stats.backlash&&!f.hitEnemy){
    f.hp=Math.max(0,f.hp-12);c.paid=true;this.events.push({type:'backlash',i,damage:12});
   }
   if(eclipse)f.hp=Math.max(0,f.hp-eclipse);
   if(c.paid&&f.hp>0&&f.impetus<2){
    f.impetus++;this.events.push({type:'impetus',i});
   }
   f.previous={...c.own,hit:c.hit,hurt:c.hurt};
  });
  if(eclipse)this.events.push({type:'eclipse',damage:eclipse});
  this.history.push(this.fighters.map((f,i)=>({
   ...f.previous,hpAfter:f.hp,dealt:this.contexts[i].dealt,clash:this.contexts[i].clash,
   reason:this.contexts[i].reason,impetus:f.impetus
  })));
  const [a,b]=this.fighters;
  if(!a.hp||!b.hp)this.winner=!a.hp&&!b.hp?'draw':!b.hp?0:1;
 }
}

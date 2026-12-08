import {conflict} from './pacts.js';
import {buildStats,catalog,emptyBuild} from './spells.js';

export const stances={
 hold:{name:'Firmar',step:0,hint:'Mantenha a posição e o tempo normal da magia.'},
 advance:{name:'Avançar',step:30,hint:'Aproxime-se até 30 px. Acertos inimigos causam 20% mais dano.'},
 retreat:{name:'Recuar',step:-30,hint:'Afaste-se até 30 px. Sua conjuração leva mais 0,35 s.'}
};
export const eclipseCost=round=>Math.min(12,Math.max(0,2*(round-6)));
export function destination(fighter,stance){
 const left=fighter.face===1;
 return Math.max(left?195:365,Math.min(left?275:445,fighter.x+fighter.face*stances[stance].step));
}
export function planStats(spell,build,stance,boost){
 const s=buildStats(spell,build);
 if(boost)s.damage+=8;
 if(stance==='retreat')s.castTime+=.35;
 return s;
}

// Evaluate only the bot's hand, public health, positions and the last revealed plan.
export function botPlan(hand,self,rival,round,random=Math.random){
 const choices=[];
 const last=rival.previous;
 const estimate=last&&!last.pass?destination(rival,last.stance||'hold'):rival.x;
 for(const id of hand.spells){
  const sp=catalog[id];
  if(conflict(self.vows,sp.form))continue;
  if(self.vows.includes('noEncore')&&!self.previous?.pass&&self.previous?.school===sp.school)continue;
  const possible=hand.conditions.filter(c=>!self.vows.includes(c)&&!conflict([...self.vows,c],sp.form));
  const riskScore=c=>{
   if(c==='coin')return self.hp+20<rival.hp?.7:-.25;
   if(c==='half')return self.hp<20?.65:-.4;
   if(c==='fist')return Math.abs(self.x-rival.x)<155?.75:-.4;
   if(c==='blood')return self.hp>32?.8:-4;
   if(c==='noEncore'&&self.previous?.school===sp.school&&!self.previous.pass)return -4;
   if(c==='potato')return self.hp>10?.9:-2;
   if(c==='mime')return last&&!last.pass?.24:-1;
   if(c==='duelist'&&last?.form!=='bolt')return -.5;
   if(c==='channel'&&rival.x*self.face-self.x*self.face<150)return -1;
   return .4;
  };
  const viable=possible.map(key=>({key,score:riskScore(key)+random()*.7})).filter(o=>o.score>.2).sort((a,b)=>b.score-a.score);
  const limits=[];
  for(const {key} of viable){
   if(!conflict([...self.vows,...limits,key],sp.form))limits.push(key);
   if(limits.length===(round>2?2:1))break;
  }
  const vows=limits.filter(c=>self.vows.length<2&&c!=='blood'&&riskScore(c)>=.4&&random()<.14).slice(0,1);
  const boost=self.impetus>0;
  const build={...emptyBuild(),limits:[...self.vows,...limits],vows:[...self.vows,...vows]};
  if(self.hp<=buildStats(sp,build).blood)continue;
  for(const stance of Object.keys(stances)){
   if(build.limits.includes('mime')&&last&&!last.pass&&stance!==last.stance)continue;
   const x=destination(self,stance);
   if(stance!=='hold'&&x===self.x)continue;
   const distance=Math.abs(estimate-x)-14;
   const s=planStats(sp,build,stance,boost);
   const form=build.limits.includes('fist')?'punch':sp.form;
   const reach=s.range+(form==='seal'?s.radius*1.6:form==='wave'?0:s.radius)+8;
   const aim=form==='seal'&&last&&!last.pass?last.stance||'hold':'hold';
   const danger=last&&!last.pass?buildStats(catalog[last.id],emptyBuild()).range:175;
   const evasion=stance==='retreat'&&(last?.form==='seal'||distance>danger)?5:0;
   const outOfReach=reach<distance;
   const score=s.damage*(outOfReach ? .22 : 1)-s.castTime*4+
    evasion-(stance==='advance'?2:0)+Math.min(3,(reach-distance)*.05)+random()*4;
   const lane=form==='bolt'&&last?.form==='bolt'&&last.power>=s.damage?(last.lane==='arc'?'direct':'arc'):random()<.26?'arc':'direct';
   choices.push({id,limits,vows,stance,boost,aim,lane,score});
  }
 }
 return choices.sort((a,b)=>b.score-a.score)[0]||null;
}

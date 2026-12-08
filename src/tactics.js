import {buildStats,catalog,emptyBuild} from './spells.js';
import {pactRules} from './pacts.js';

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
export function planStats(spell,build,stance,boost,pending=[]){
 const s=buildStats(spell,build);
 if(boost)s.damage+=8;
 if(stance==='retreat')s.castTime+=.35;
 for(const {action,amount} of pending){
  if(action==='nextDelay')s.castTime+=amount;
  else if(action==='nextPower')s.damage=Math.max(1,Math.round(s.damage*amount));
  else if(action==='nextRange')s.range=Math.max(1,Math.round(s.range*amount));
 }
 return s;
}

// Evaluate only the bot's hand, public health, positions and the last revealed plan.
export function botPlan(hand,self,rival,round,random=Math.random){
 const choices=[];
 const last=rival.previous;
 const estimate=last&&!last.pass?destination(rival,last.stance||'hold'):rival.x;
 for(const id of hand.spells){
  const sp=catalog[id],fist=self.vows.includes('fist');
  if(self.blocked===(fist?'fist':id)||self.vows.includes('boltOnly')&&(fist||sp.form!=='bolt'))continue;
  const possible=hand.conditions.filter(c=>!self.vows.includes(c)&&!['boltOnly','fist','coin','half'].includes(c));
  const riskScore=c=>{
   const rule=pactRules.get(c);
   if(c==='blood')return self.hp>32?.8:-4;
   if(c==='short'||c==='channel'||rule?.action==='cancel')return -1;
   if(rule?.action==='hp'||rule?.action==='tithe'||c==='exposed')return self.hp<32?-2:.1;
   return .4;
  };
  const viable=possible.map(key=>({key,score:riskScore(key)+random()*.7})).filter(o=>o.score>.2).sort((a,b)=>b.score-a.score);
  const limits=viable.slice(0,round>2?2:1).map(o=>o.key);
  const vows=limits.filter(c=>self.vows.length<2&&c!=='blood'&&riskScore(c)>=.4&&random()<.14).slice(0,1);
  const boost=self.impetus>0;
  const build={...emptyBuild(),limits:[...self.vows,...limits],vows:[...self.vows,...vows]};
  if(self.hp<=buildStats(sp,build).blood)continue;
  for(const stance of Object.keys(stances)){
   const x=destination(self,stance);
   if(stance!=='hold'&&x===self.x)continue;
   const distance=Math.abs(estimate-x)-14;
   const s=planStats(sp,build,stance,boost,self.pending);
   const form=fist?'punch':sp.form;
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

import test from 'node:test';
import assert from 'node:assert/strict';
import {Duel} from '../src/duel.js';
import {pactRules} from '../src/pacts.js';
import {catalog,emptyBuild,limits} from '../src/spells.js';
import {makeDeck,deal} from '../src/deck.js';

const fire='fire/fireball';
const wave='ice/frost-nova';
const seal=Object.values(catalog).find(s=>s.form==='seal').id;
const pick=(id,limits=[],vows=[],lane='direct')=>({id,mage:0,lane,build:{...emptyBuild(),limits,vows}});
function finish(d){
 for(let n=0;n<1300&&!d.finished;n++)d.tick(1/120);
 assert.ok(d.finished);
}
test('all 114 distinct conditions occur once per deck cycle',()=>{
 const deck=makeDeck(['fire','ice','arcane']),draws=[];
 for(let i=0;i<19;i++)draws.push(...deal(deck).conditions);
 assert.equal(new Set(limits.map(l=>l[1])).size,114);
 assert.equal(pactRules.size,100);
 assert.deepEqual(draws.sort(),limits.map(l=>l[0]).sort());
});

function witness(rule,vow){
 // Vary secret choices, previous-round state and power independently to reach every trigger.
 const last={id:fire,school:'ice',hit:rule.trigger==='lastHit',hurt:true,pass:rule.trigger==='lastPass'};
 const hp=rule.trigger==='behind'||rule.trigger==='wounded'?30:100;
 const enemyHp=rule.trigger==='ahead'||rule.trigger==='prey'?30:100;
 const extras=rule.trigger==='crowded'?['exposed','backlash']:[];
 const mine=pick(fire,[rule.id,...extras],vow?[rule.id]:[],rule.trigger==='arc'?'arc':'direct');
 const preferred={wave,seal,fist:fire};
 for(const id of new Set([preferred[rule.trigger]||fire,fire,wave,seal])){
  for(const lane of ['direct','arc']){
   for(const enemyLimits of [[rule.id],[],['recovery'],['recovery','backlash'],['exposed','recovery','backlash','slow'],['fragile'],['channel'],['channel','fist'],['fist']]){
    for(const pass of [false,true]){
     const foe={...pick(id,enemyLimits,rule.trigger==='sworn'?enemyLimits:[],lane),pass};
     const d=new Duel([mine,foe],false);
     d.fighters[0].hp=hp;d.fighters[1].hp=enemyHp;
     d.fighters[0].previous=last;d.fighters[1].previous={...last,id};
     d.round=rule.trigger==='late'?3:rule.trigger==='even'?1:0;
     assert.ok(d.startRound([mine,foe]));finish(d);
     if(d.events.some(e=>e.type==='pact'&&e.id===rule.id&&e.i===0))return;
    }
   }
  }
 }
 assert.fail('Unreachable card: '+rule.name+(vow?' (vow)':' (cast)'));
}
test('each expansion card triggers in resolved combat as a cast and a vow',()=>{
 for(const r of pactRules.values())for(const vow of [false,true])witness(r,vow);
});
test('identical secret choices can cancel both spells; casting vows stay active and reset on a new duel',()=>{
 const p=pick(fire,['stolenWord'],['stolenWord']),q=pick(fire,['stolenWord']);
 const d=new Duel([p,q],false);assert.ok(d.startRound([p,q]));assert.equal(d.spells.length,0);finish(d);
 const plain=pick(fire);assert.ok(d.startRound([plain,plain]));assert.deepEqual(d.spells.map(e=>e.i),[1]);
 const fresh=new Duel([plain,plain],false);fresh.startRound([plain,plain]);assert.equal(fresh.spells.length,2);
});
test('a next-round debt applies once, even when its card leaves the hand',()=>{
 const a=pick(fire,['wasteHeat']),b=pick(fire,['wasteHeat']);
 const d=new Duel([a,b],false);d.startRound([a,b]);finish(d);
 assert.equal(d.fighters[0].pending[0].id,'wasteHeat');
 const plain=pick(fire);d.startRound([plain,plain]);
 assert.equal(d.spells[0].s.castTime,1.1);finish(d);d.startRound([plain,plain]);assert.equal(d.spells[0].s.castTime,.4);
});
test('mercy against a pass caps the hit after power bonuses; a wrong prediction has no effect',()=>{
 const a=pick(fire,['velvetGlove','emptyShield']),b={...pick(wave),pass:true};
 const d=new Duel([a,b],false);d.startRound([a,b]);finish(d);
 assert.equal(d.events.find(e=>e.type==='hit').damage,1);
 assert.equal(d.fighters[1].hp,95);
 assert.ok(!d.events.some(e=>e.id==='emptyShield'));
});

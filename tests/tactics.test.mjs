import test from 'node:test';
import assert from 'node:assert/strict';
import {Duel,contact} from '../src/duel.js';
import {catalog,emptyBuild} from '../src/spells.js';
import {botPlan,eclipseCost} from '../src/tactics.js';
import {makeDeck,deal} from '../src/deck.js';

const pick=(opts={})=>({id:'fire/fireball',mage:0,lane:'direct',build:emptyBuild(),...opts});
const pass=pick({pass:true});
function finish(d){
 for(let i=0;i<4000&&!d.finished;i++)d.tick(1/120);
 assert.ok(d.finished);
}
function duel(a,b){
 const d=new Duel([a,b],false);assert.ok(d.startRound([a,b]));finish(d);return d;
}
test('closing distance changes a short spell from a miss to a hit and persists',()=>{
 const wave=pick({id:'ice/frost-nova'});
 function atDistance(stance){
  const a={...wave,stance},d=new Duel([a,pass],false);d.fighters[1].x=435;
  d.startRound([a,pass]);finish(d);return d;
 }
 assert.equal(atDistance('hold').contexts[0].hit,false);
 const d=atDistance('advance');assert.equal(d.contexts[0].hit,true);
 assert.equal(d.fighters[0].x,260);d.startRound([pick(),pass]);assert.equal(d.fighters[0].x,260);
});
test('seal locks to the former enemy position and retreat delays the rival cast',()=>{
 const id=Object.values(catalog).find(s=>s.form==='seal').id;
 const a=pick({id}),b=pick({stance:'retreat',build:{...emptyBuild(),limits:['channel']}});
 const d=new Duel([a,b],false);d.startRound([a,b]);
 assert.equal(d.spells[0].x,410);assert.equal(d.fighters[1].x,440);
 assert.equal(d.spells[1].initialDelay,1.9);
 finish(d);assert.equal(d.contexts[0].hit,false);
 const aimed=duel({...a,aim:'retreat',build:{...emptyBuild(),focus:'range',limits:['blood','potato']}},b);
 assert.equal(aimed.contexts[0].hit,true);
});
test('an expanding wave has continuous contact even when both centers stay still',()=>{
 const a={x:0,y:0},b={x:18,y:0};
 assert.equal(contact(a,a,b,b,12,12),.5);
});
test('paying multiple pact prices banks one impetus, and an invalid spend is atomic',()=>{
 const a=pick({build:{...emptyBuild(),limits:['blood','mime','potato']}});
 const d=new Duel([a,pass],false);
 assert.equal(d.startRound([{...a,boost:true},pass]),false);assert.equal(d.fighters[0].hp,100);
 d.startRound([a,pass]);finish(d);assert.equal(d.fighters[0].impetus,1);
 d.startRound([pick({boost:true}),pass]);assert.equal(d.fighters[0].impetus,0);
 assert.equal(d.spells[0].power,new Duel([pick(),pass],false).fighters[0].stats.damage+8);
});
test('eclipse allows a simultaneous knockout; passing never banks impetus',()=>{
 const d=new Duel([pass,pass],false);d.round=6;d.fighters.forEach(f=>f.hp=6);
 d.startRound([pass,pass]);finish(d);assert.equal(d.winner,'draw');
 assert.equal(d.history[0][0].hpAfter,0);assert.equal(d.fighters[0].impetus,0);
 assert.equal(eclipseCost(20),12);
});
test('bot duels finish using legal hands, spells, movement and affordable impetus',t=>{
 let seed=42;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 t.mock.method(Math,'random',random);
 for(let match=0;match<12;match++){
  const decks=[makeDeck(['fire','ice','arcane']),makeDeck(['shadow','nature','lightning'])];
  const d=new Duel([pick(),pick()],true);
  while(d.winner===null&&d.round<24){
   const loads=decks.map((deck,i)=>{
    const hand=deal(deck),f=d.fighters[i],p=botPlan(hand,f,d.fighters[1-i],d.round+1,random);
    if(!p)return pass;
    assert.ok(hand.spells.includes(p.id));assert.ok(p.limits.every(id=>hand.conditions.includes(id)));
    return pick({...p,build:{...emptyBuild(),limits:p.limits,vows:p.vows}});
   });
   assert.ok(d.startRound(loads));finish(d);
   assert.ok(d.fighters.every(f=>f.impetus>=0&&f.impetus<=2));
  }
  assert.notEqual(d.winner,null);
 }
});

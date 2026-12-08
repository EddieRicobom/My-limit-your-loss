import test from 'node:test';
import assert from 'node:assert/strict';
import {Duel} from '../src/duel.js';

import {emptyBuild,limits} from '../src/spells.js';
import {makeDeck,deal} from '../src/deck.js';

const fire='fire/fireball';
const wave='ice/frost-nova';

const pick=(id,limits=[],vows=[],lane='direct')=>({id,mage:0,lane,build:{...emptyBuild(),limits,vows}});
function finish(d){
 for(let n=0;n<1300&&!d.finished;n++)d.tick(1/120);
 assert.ok(d.finished);
}

test('all twelve pacts are dealt in two distinct hands; retired ids give no bonus or vow',()=>{
 const deck=makeDeck(['fire','ice','arcane']),ids=[...deal(deck).conditions,...deal(deck).conditions];
 assert.equal(ids.length,12);assert.deepEqual(ids.sort(),limits.map(l=>l[0]).sort());
 const a=pick(fire,['oddMoon','short'],['short']),b=pick(fire);
 const d=new Duel([a,b],false);d.startRound([a,b]);
 assert.deepEqual(d.fighters[0].vows,[]);assert.equal(d.spells[0].power,d.spells[1].power);
});
test('mime reads the two sealed choices and a rival pass always breaks the promise',()=>{
 for(const [stance,pass,works] of [['advance',false,true],['hold',false,false],['advance',true,false]]){
  const a={...pick(fire,['mime']),stance:'advance'},b={...pick(wave),stance,pass};
  const d=new Duel([a,b],false);d.startRound([a,b]);assert.equal(d.spells.some(s=>s.i===0),works);
 }
});
test('a parrot vow follows the school; a pass clears the repetition',()=>{
 const a=pick(fire,['noEncore'],['noEncore']),b={...pick(fire),pass:true};
 const d=new Duel([a,b],false);
 for(const [choice,casts] of [[a,true],[pick(fire),false],[b,false],[pick(fire),true],[pick(wave),true]]){
  assert.ok(d.startRound([choice,b]));assert.equal(d.spells.some(s=>s.i===0),casts);finish(d);
 }
});
test('hot potatoes travel only on a real hit, including two simultaneous potatoes',()=>{
 const a=pick(fire,['potato']),b=pick(fire,['potato'],[],'arc');
 for(const [foe,holders] of [[a,[0,1]],[b,[1,0]],[{...b,pass:true},[1]]]){
  const d=new Duel([a,foe],false);d.startRound([a,foe]);finish(d);
  assert.deepEqual(d.events.filter(e=>e.type==='potato').map(e=>e.i),holders);
 }
 const bad=pick(fire,['potato','mime']),pass={...b,pass:true};
 const d=new Duel([bad,pass],false);d.startRound([bad,pass]);finish(d);
 assert.equal(d.fighters[0].hp,90);assert.equal(d.fighters[0].impetus,1);
});

test('glass and a mandatory clash victory cannot be locked together, even through a vow',()=>{
 const a=pick(fire,['fragile'],['fragile']),b={...pick(wave),pass:true};
 const d=new Duel([a,b],false);d.startRound([a,b]);finish(d);
 assert.equal(d.startRound([pick(fire,['duelist']),b]),false);assert.equal(d.round,1);
});

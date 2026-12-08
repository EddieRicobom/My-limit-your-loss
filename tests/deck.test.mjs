import test from 'node:test';
import assert from 'node:assert/strict';
import {deal,makeDeck} from '../src/deck.js';
import {Duel} from '../src/duel.js';
import {emptyBuild,buildStats,catalog} from '../src/spells.js';

const load=(id,limits=[],vows=[])=>({id,mage:0,lane:'arc',build:{...emptyBuild(),limits,vows}});
const fire=()=>load('fire/fireball');
function finish(game){
 for(let i=0;i<1800&&!game.finished;i++)game.tick(1/120);
 assert.ok(game.finished);
}
test('hands stay distinct across reshuffles and respect the three chosen schools',()=>{
 const schools=['fire','holy','ice'],deck=makeDeck(schools);
 for(let i=0;i<80;i++){
  const h=deal(deck);
  assert.equal(new Set(h.spells).size,5);assert.equal(new Set(h.conditions).size,6);
  assert.ok(h.spells.every(id=>schools.includes(catalog[id].school)));
 }
});
test('projectile vow persists, justifies a larger bonus, rejects an illegal card and allows a pass',()=>{
 const a=load('fire/fireball',['boltOnly'],['boltOnly']), b=fire();
 assert.ok(buildStats(catalog[a.id],a.build).damage>buildStats(catalog[a.id],load(a.id,['boltOnly']).build).damage);
 const game=new Duel([a,b],false);assert.ok(game.startRound([a,b]));finish(game);
 const ice=load('ice/frost-nova');assert.equal(game.startRound([ice,b]),false);
 assert.ok(game.startRound([{...ice,pass:true},b]));finish(game);
 assert.deepEqual(game.fighters[0].vows,['boltOnly']);
});
test('fist vow replaces subsequent spell choices and expires with the duel',()=>{
 const a=load('ice/frost-nova',['fist'],['fist']),b=fire(),g=new Duel([a,b],false);
 assert.ok(g.startRound([a,b]));assert.equal(g.spells[0].form,'punch');finish(g);
 assert.ok(g.startRound([fire(),b]));assert.equal(g.spells[0].form,'punch');
 assert.deepEqual(new Duel([fire(),b],false).fighters[0].vows,[]);
});
test('failed coin counts as a miss and halves remaining health',t=>{
 t.mock.method(Math,'random',()=>0.1);
 const a=load('fire/fireball',['coin','half']),b={...fire(),pass:true},g=new Duel([a,b],false);
 assert.ok(g.startRound([a,b]));assert.equal(g.spells.length,0);finish(g);
 assert.equal(g.fighters[0].hp,50);
});

test('two coin reveals use the actual rolls and leave the combat clock untouched',async t=>{
 const {CoinToss}=await import('../src/coin.js');
 const a=load('fire/fireball',['coin']),b=load('fire/fireball',['coin']);
 let rolls=0;t.mock.method(Math,'random',()=>rolls++===0?.9:.1);
 const g=new Duel([a,b],false);assert.ok(g.startRound([a,b]));
 const events=g.events.filter(e=>e.type==='coin');
 assert.deepEqual(events.map(e=>[e.i,e.failed]),[[0,false],[1,true]]);
 for(const reduced of [true,false]){
  const toss=new CoinToss(events,reduced);assert.ok(toss.landing<toss.duration);
  assert.equal(toss.advance(toss.landing),false);assert.equal(toss.advance(2),true);
 }
 assert.equal(rolls,2);assert.deepEqual(g.spells.map(e=>[e.i,e.travel,e.age]),[[0,0,0]]);
});

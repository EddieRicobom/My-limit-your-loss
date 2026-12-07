import test from 'node:test';
import assert from 'node:assert/strict';
import {Duel,contact} from '../src/duel.js';
import {catalog,emptyBuild,buildStats} from '../src/spells.js';
import {effects} from '../vendor/pixelfx/src/fx/index.js';
import {createFx,createFrame,composite} from '../vendor/pixelfx/src/core/index.js';

const pick=(options={})=>({id:'fire/fireball',mage:0,lane:'direct',build:emptyBuild(),...options});
function play(a,b,init=()=>{}){
 const game=new Duel([a,b],false);init(game);assert.ok(game.startRound([a,b]));
 assert.equal(game.spells.length,2);assert.ok(game.spells.every(s=>s.age===0));
 for(let i=0;i<1000&&!game.finished;i++)game.tick(1/120);
 assert.ok(game.finished);return game;
}
test('equal spells collide and cancel, independent of the casting side',()=>{
 const d=play(pick(),pick());assert.deepEqual(d.fighters.map(f=>f.hp),[100,100]);assert.equal(d.events.filter(e=>e.type==='clash').length,1);
});
test('stronger spell continues with exactly the residual damage',()=>{
 const weak=pick(),strong=pick({build:{...emptyBuild(),limits:['recovery','slow']}});
 for(const [a,b] of [[strong,weak],[weak,strong]]){
  const d=play(a,b),power=p=>buildStats(catalog[p.id],p.build).damage;
  const hits=d.events.filter(e=>e.type==='hit');assert.equal(hits.length,1);assert.equal(hits[0].damage,Math.abs(power(a)-power(b)));
 }
});
test('different trajectories can hit both mages, including a double knockout',()=>{
 const d=play(pick(),pick({lane:'arc'}),g=>g.fighters.forEach(f=>f.hp=10));assert.equal(d.winner,'draw');
});
test('blood and exhaustion constraints apply before either player pays',()=>{
 const a=pick({build:{...emptyBuild(),limits:['blood','recovery']}}),b=pick();let d=new Duel([a,b],false);
 d.fighters[0].hp=8;assert.equal(d.startRound([a,b]),false);assert.equal(d.round,0);
 d=play(a,b);const hp=d.fighters[0].hp;assert.equal(d.startRound([a,b]),false);assert.equal(d.fighters[0].hp,hp);
 assert.ok(d.startRound([pick({id:'ice/frost-nova'}),b]));assert.equal(d.fighters[0].blocked,null);
});
test('continuous contact catches a crossing even with no overlapping endpoints',()=>{
 assert.equal(contact({x:0,y:0},{x:20,y:0},{x:20,y:0},{x:0,y:0},4),.4);
});
test('every spell has a working renderer and can resolve a battle',()=>{
 assert.deepEqual(Object.keys(effects).sort(),Object.keys(catalog).sort());assert.equal(Object.keys(effects).length,244);
 for(const [id,m] of Object.entries(effects)){
  const fx=createFx(m,{x:m.meta.origin[0],y:m.meta.origin[1]});fx.update(m.meta.duration*.35);
  const frame=createFrame(...m.meta.size);fx.draw(frame);composite(frame,new Uint8ClampedArray(frame.w*frame.h*4));
  play(pick({id}),pick({lane:'arc'}));
 }
});

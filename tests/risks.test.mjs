import test from 'node:test';
import assert from 'node:assert/strict';
import {Duel} from '../src/duel.js';
import {emptyBuild} from '../src/spells.js';
const pick=(limits=[],lane='direct')=>({id:'fire/fireball',mage:0,lane,build:{...emptyBuild(),limits}});
function resolve(a,b){const d=new Duel([a,b],false);assert.ok(d.startRound([a,b]));for(let n=0;n<1400&&!d.finished;n++)d.tick(1/120);assert.ok(d.finished);return d}
test('glass shatters on contact and leaves the other spell at full power',()=>{
 const d=resolve(pick(['fragile']),pick());
 assert.ok(d.events.some(e=>e.type==='shatter'));
 assert.equal(d.events.find(e=>e.type==='hit').damage,d.fighters[1].stats.damage);
 const tie=resolve(pick(['fragile','potato']),pick(['fragile']));
 assert.equal(tie.events.find(e=>e.type==='clash').winner,null);
});

test('channel starts alongside the opponent and can be interrupted before release',()=>{
 const a=pick(['channel','half']),b=pick();
 const d=resolve(a,b);
 assert.equal(d.events.filter(e=>e.type==='interrupted'&&e.i===0).length,1);
 assert.ok(d.events.some(e=>e.type==='half'&&e.i===0));
 assert.ok(!d.events.some(e=>e.type==='hit'&&e.i===0));
 const free=resolve(a,{...b,pass:true});
 assert.ok(free.events.some(e=>e.type==='hit'&&e.i===0));
});
test('duelist forfeits an uncontested hit and keeps residual damage after winning a clash',()=>{
 const a=pick(['duelist']),b=pick();
 const clear=resolve(a,{...b,pass:true}),duel=resolve(a,b);
 assert.ok(!clear.events.some(e=>e.type==='hit'));
 assert.equal(duel.events.find(e=>e.type==='hit').damage,duel.fighters[0].stats.damage-duel.fighters[1].stats.damage);
});
test('fracture charges each bound mage once on contact, including a tie',()=>{
 const a=pick(['fracture']),tie=resolve(a,a),win=resolve(a,pick()),miss=resolve(a,{...pick(),pass:true});
 assert.deepEqual(tie.fighters.map(f=>f.hp),[94,94]);
 assert.equal(win.fighters[0].hp,94);assert.equal(miss.fighters[0].hp,100);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {Duel} from '../src/duel.js';
import {emptyBuild} from '../src/spells.js';
const pick=(limits=[],lane='direct')=>({id:'fire/fireball',mage:0,lane,build:{...emptyBuild(),limits}});
function resolve(a,b){const d=new Duel([a,b],false);assert.ok(d.startRound([a,b]));for(let n=0;n<1400&&!d.finished;n++)d.tick(1/120);assert.ok(d.finished);return d}
test('exposed pact raises damage taken',()=>{const d=resolve(pick(['exposed']),pick([],'arc'));const hit=d.events.find(e=>e.type==='hit'&&e.i===1);assert.equal(hit.damage,23)});
test('backlash applies only when the spell does not hit',()=>{const miss=resolve(pick(['backlash','short']),pick([],'arc'));assert.ok(miss.events.some(e=>e.type==='backlash'&&e.i===0));const hit=resolve(pick(['backlash']),pick([],'arc'));assert.ok(!hit.events.some(e=>e.type==='backlash'&&e.i===0))});
test('fragile pact weakens a spell during collision',()=>{const d=resolve(pick(['fragile']),pick());const clash=d.events.find(e=>e.type==='clash');assert.equal(clash.winner,1)});

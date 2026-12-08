import {pactCards,pactRules} from './pacts.js';
import {names} from './names.js';
import {metadata} from './metadata.js';

export const schools = {
 fire:['Fogo','#ee9c68'],ice:['Gelo','#8acbf7'],lightning:['Relâmpago','#c8a7fa'],
 shadow:['Sombra','#bb93f0'],nature:['Natureza','#a2ca76'],holy:['Luz','#edca79'],
 arcane:['Arcano','#bf99ec'],water:['Água','#85cde5'],explosions:['Explosão','#edaa75'],
 scifi:['Tecnologia','#70d3c8'],melee:['Corpo a corpo','#dcaa91'],impacts:['Impacto','#e0c3a0'],
 projectiles:['Projéteis','#9ebde1'],spawn:['Invocação','#a8c9b8'],moves:['Técnicas','#ecc493'],
 status:['Condições','#b6c291'],weather:['Clima','#94bbcf'],ui:['Ilusão','#e8afbc'],
 pickups:['Relíquias','#eace7a'],transitions:['Transição','#bbc1d1'],critters:['Familiares','#a2c4a7']
};
export const forms={bolt:'Projétil',seal:'Selo',wave:'Onda'};
export const featured=['fire/fireball','ice/frost-nova','lightning/chain-lightning','shadow/void-orb','nature/poison-cloud','holy/smite'];
export const limits=[
 ['slow','Magia lenta','Projéteis e socos viajam 40% mais devagar. Ondas e selos levam mais tempo para detonar.'],
 ['short','Alcance selado','Sacrifique 38% da distância máxima.'],
 ['blood','Preço de sangue','Gaste 8 de vida ao lançar. Exige pelo menos 9 de vida.'],
 ['recovery','Magia exaurida','Esta magia fica indisponível na rodada seguinte.'],
 ['exposed','Guarda aberta','Receba 50% a mais de dano nesta rodada.'],
 ['backlash','Recuo arcano','Se a magia não acertar o rival, sofra 12 de dano.'],
 ['fragile','Feitiço frágil','Seu poder conta pela metade no choque entre magias.'],
 ['coin','Cara ou silêncio','Cara libera a ação. Coroa cancela o lançamento e conta como erro.'],
 ['half','Tudo ou nada','Ao errar, perca metade dos PV restantes, arredondada para cima.'],
 ['boltOnly','Disciplina do projétil','Só permite cartas de projétil. Como voto, só projéteis da sua mão podem ser lançados.'],
 ['fist','Punho solitário','Abandone a magia escolhida e avance com um soco de poder base 32. Como voto, só poderá socar.'],
 ['channel','Concentração quebradiça','Canalize por mais 1,15 s. Um acerto inimigo durante essa espera interrompe a magia e conta como erro.'],
 ['duelist','Desafio ao rival','Se atingir o mago sem antes vencer um choque, cause apenas metade do dano.'],
 ['fracture','Ruptura do vínculo','Cada choque da sua magia custa 6 PV, mesmo se você vencer.'],
 ...pactCards
];
export const emptyBuild=()=>({palette:'original',focus:'power',limits:[]});
export const catalog=Object.fromEntries(Object.entries(names).map(([id,name])=>{
 const school=id.split('/')[0], m=metadata[id], tags=m.tags;
 const form=school==='melee'||['nova','melee','ring','stomp'].some(t=>tags.includes(t))?'wave':
  ['fire/fireball','shadow/void-orb'].includes(id)||['critters','projectiles'].includes(school)||['projectile','orb','missile','directional'].some(t=>tags.includes(t))?'bolt':'seal';
 return [id,{id,name,school,form,meta:m}];
}));
export function pactWeight(id){
 if(id==='half'||id==='coin')return 1.65;
 if(['channel','blood','fist'].includes(id))return 1.35;
 const rule=pactRules.get(id);
 if(!rule)return 1;
 const narrow=['mirror','fist','trade','rivalRepeat','tie','lastPass','opening'].includes(rule.trigger);
 if(rule.trigger==='always')return 1.15;
 if(rule.action==='cancel'||rule.action==='perPact'||rule.action==='tithe')return narrow?.8:1.2;
 return narrow?.55:.8;
}
export function buildStats(spell,build){
 const m=spell.meta, picks=build.limits, n=picks.reduce((sum,id)=>sum+pactWeight(id)*(build.vows?.includes(id)?2:1),0), form=spell.form;
 const bonus=key=>1+n*(build.focus===key?.26:.085);
 const punch=picks.includes('fist');
 const size=punch?96:m.size[0], dur=punch?1:m.duration;
 const baseRadius=punch?10:form==='wave'?13:form==='seal'?10:6;
 const reach=punch?178:form==='wave'?142:form==='seal'?165:184;
 return {
  castTime:picks.includes('channel')?1.55:.4,
  damage:Math.round((picks.includes('fist')?32:13+Math.min(8,dur*1.7)+(form==='wave'?3:0))*bonus('power')),
  radius:Math.round((baseRadius+Math.min(7,size/52))*bonus('size')),
  range:Math.round((reach+Math.min(46,size*.13))*bonus('range')*(picks.includes('short')?.62:1)),
  speed:Math.round((114+Math.min(58,67/Math.max(.5,dur)))*(picks.includes('slow')?.60:1)),
  recovery:picks.includes('recovery'),blood:picks.includes('blood')?8:0,
  exposed:picks.includes('exposed'),backlash:picks.includes('backlash'),fragile:picks.includes('fragile')
 };
}
export const bodies=['Aprendiz','Arcanista'];

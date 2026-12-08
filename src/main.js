import {stances,destination,planStats,eclipseCost,botPlan} from './tactics.js';
import {CoinToss} from './coin.js';
import {pactRules} from './pacts.js';
import {makeDeck,deal,shuffled} from './deck.js';
import {catalog,schools,forms,limits,bodies,pactWeight,buildStats,emptyBuild} from './spells.js';
import {PAL,loadEffect,Visual,stamp} from './effects.js';
import {Field,artReady} from './field.js';
import {Duel} from './duel.js';

const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const defaults=['fire/fireball','ice/frost-nova'], key='limit-loss.duels.v1';
const cleanBuild=b=>({palette:b?.palette in PAL?b.palette:'original',focus:['power','size','range'].includes(b?.focus)?b.focus:'power',
 limits:limits.map(x=>x[0]).filter(id=>Array.isArray(b?.limits)&&b.limits.includes(id)),parameters: b?.parameters && typeof b.parameters==='object' ? b.parameters : {}});
let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
const profiles=defaults.map((fallback,i)=>{
 const p=saved.profiles?.[i]||{};return {id:catalog[p.id]?p.id:fallback,mage:p.mage===0||p.mage===1?p.mage:i,
 lane:p.lane==='arc'?'arc':'direct',book:Object.fromEntries(Object.entries(p.book||{}).filter(([id])=>catalog[id]).map(([id,b])=>[id,cleanBuild(b)]))};
});
let mode=saved.mode==='local'?'local':'bot',sound=saved.sound===true;
function save(){try{localStorage.setItem(key,JSON.stringify({profiles,mode,sound}))}catch{}}
const chosenSchools=[['fire','ice','arcane'],['lightning','nature','shadow']];
let decks=[],hands=[],plans=[{},{}];
function selection(i){
 const p=profiles[i], plan=plans[i], vows=[...new Set([...(gameVows(i)),...(plan.vows||[])])];
 const cosmetics=cleanBuild(p.book[p.id]);
 return {id:p.id,mage:p.mage,lane:p.lane,stance:plan.stance||'hold',boost:!!plan.boost,aim:plan.aim||'hold',build:{...cosmetics,vows,limits:[...new Set([...vows,...(plan.limits||[])])]}};
}
function gameVows(i){return decks.length?game.fighters[i].vows:[]}
function drawRound(){
 hands=decks.map(deal);plans=[{},{}];
 profiles.forEach((p,i)=>{
  const f=game.fighters[i],fist=f.vows.includes('fist');
  p.id=hands[i].spells.find(id=>(!f.vows.includes('boltOnly')||catalog[id].form==='bolt')&&f.blocked!==(fist?'fist':id))||hands[i].spells[0];
 });
}
const ui={phase:'schools',turn:0,roundNotes:[],locked:[null,null],edit:null};
let game=new Duel([selection(0),selection(1)],mode==='bot'), ready=false,busy=false,wall=0,last=0,lag=0,preview=null;
let toss=null,practice=null;
const reducedMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const field=new Field($('#field'));
const own=()=>profiles[ui.turn];
const prep=()=>ui.phase==='ready';
const editable=()=>prep()&&ready&&!busy;
const player=i=>i===0?'J1':mode==='bot'?'Bot':'J2';
function chooseBot(){
 const plan=botPlan(hands[1],game.fighters[1],game.fighters[0],game.round+1);
 if(!plan)return {...selection(1),pass:true};
 plans[1]=plan;profiles[1].id=plan.id;profiles[1].lane=plan.lane;
 return selection(1);
}
function inspectPlan(i,id,build){
 const f=game.fighters[i],plan=plans[i],stance=plan.stance||'hold';
 return planStats(catalog[id],build,stance,plan.boost,f.pending);
}
function showHistory(){
 const box=$('#ledger');box.replaceChildren();
 $('#chronicle').hidden=!game.history.length;
 game.history.forEach((round,index)=>{
  const row=document.createElement('section'),heading=document.createElement('b');heading.textContent='Rodada '+(index+1);
  row.append(heading);
  round.forEach((p,i)=>{
   const line=document.createElement('p');
   const action=p.pass?'Passou':(p.form==='punch'?'Soco':catalog[p.id].name)+' · '+stances[p.stance].name;
   const result=p.reason||({win:'Venceu o choque',loss:'Perdeu o choque',tie:'Anulação mútua'}[p.clash])||(!p.pass&&!p.hit?'Fora do alvo':'');
   line.textContent=player(i)+' · '+action+(result?' · '+result:'')+' · '+p.dealt+' de dano · '+p.hp+' → '+p.hpAfter+' PV';
   row.append(line);
  });
  box.prepend(row);
 });
}
function note(s){$('#battlelog').textContent=s}
function status(s){$('#status').textContent=s}
function overlay(s){$('#result').textContent=s;$('#result').hidden=!s}
function soundLabel(){$('#sound').setAttribute('aria-pressed',sound);$('#sound span').textContent=sound?'Som ligado':'Som desligado'}
let audio=null;
function tone(f,len=.13){
 if(!sound)return;try{audio??=new AudioContext();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(f,audio.currentTime);o.frequency.exponentialRampToValueAtTime(f*.58,audio.currentTime+len);g.gain.setValueAtTime(.045,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+len);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+len)}catch{}
}
$('#tryCoin').onclick=()=>{
 practice=new CoinToss([{i:0,failed:Math.random()<.5}],reducedMotion());
 $('#practiceCoin').hidden=false;$('#practiceResult').textContent='Moeda no ar';
};
$('#guide').addEventListener('close',()=>{practice=null;$('#practiceCoin').hidden=true;$('#practiceResult').textContent=''});
$('#sound').onclick=()=>{sound=!sound;save();soundLabel();tone(480)};soundLabel();
function checked(q,data,value){all(q).forEach(el=>el.setAttribute('aria-pressed',String(el.dataset[data]===String(value))))}
function sync(){
 document.body.dataset.phase=ui.phase;
 const p=own(),sp=catalog[p.id];const configuring=ui.phase==='schools';$('#setup').disabled=!configuring&&!editable();
 $('#schoolSetup').hidden=!configuring;$('#turnSetup').hidden=configuring;
 $('#grimorio').hidden=!prep();$('#pass').hidden=!editable();
 $('#modes').hidden=!configuring;$('#modes').previousElementSibling.hidden=!configuring;
 $('.mages').hidden=!configuring;$('.mages').previousElementSibling.hidden=!configuring;
 if(configuring)renderSchools();
 checked('[data-mode]','mode',mode);checked('[data-mage]','mage',p.mage);checked('[data-lane]','lane',p.lane);
 all('[data-mode]').forEach(b=>b.disabled=game.round>0||ui.turn!==0);
 all('[data-mage]').forEach(b=>b.disabled=game.round>0);
 $('#panelTitle').textContent=ui.phase==='handoff'?'Troca de jogador':ui.phase==='schools'?'Deck de '+player(ui.turn):ui.phase==='battle'?'Batalha':ui.phase==='over'?'Fim do duelo':ui.phase==='between'?'Magias da rodada':'Preparação · '+player(ui.turn);
 $('#equipped b').textContent=sp.name;$('#equipped small').textContent=schools[sp.school][0]+' · '+forms[sp.form];
 stamp($('#equipped canvas'),sp.id,p.book[sp.id]?.palette??'original').catch(loadError);
 const load=selection(ui.turn),build=load.build,stats=inspectPlan(ui.turn,sp.id,build);
 const me=game.fighters[ui.turn],rival=game.fighters[1-ui.turn],stance=load.stance;
 checked('[data-stance]','stance',stance);
 for(const b of all('[data-stance]'))b.disabled=b.dataset.stance!=='hold'&&destination(me,b.dataset.stance)===me.x;
 $('#stanceHint').textContent=stances[stance].hint;
 $('#boost').disabled=!me.impetus;$('#boost').setAttribute('aria-pressed',String(load.boost));
 $('#boost').textContent='Ímpeto '+me.impetus+'/2 · '+(load.boost?'Usando +8 de poder':'Gastar 1 por +8 de poder');
 const x=destination(me,stance),gap=Math.abs(rival.x-x)-14,form=build.limits.includes('fist')?'punch':sp.form;
 const reach=stats.range+8+(form==='seal'?stats.radius*1.6:form==='wave'?0:stats.radius);
 const prev=rival.previous;
 const target=form==='seal'?destination(rival,load.aim):rival.x;
 const sealCenter=x+me.face*(14+Math.min(stats.range,Math.abs(target-x)-14));
 const covers=form==='seal'?Math.abs(sealCenter-rival.x)<=stats.radius*1.6+8:reach>=gap;
 $('#sealAim').hidden=form!=='seal';checked('[data-aim]','aim',load.aim);
 $('#distanceRead').textContent=gap+' px até o alvo · '+(covers?'Alcança se o rival ficar':'Fora de alcance se o rival ficar');
 field.forecast=prep()?{x,from:me.x,face:me.face,target,range:stats.range,radius:stats.radius,form,lane:load.lane}:null;
 const read=$('#arenaRead'),round=game.round+(prep()?1:0),eclipse=eclipseCost(round);
 read.hidden=!(prep()||ui.phase==='between'||ui.phase==='battle'||ui.phase==='over');
 read.textContent=(prep()?(prev?'Última ação de '+player(1-ui.turn)+' · '+(prev.pass?'Passou':stances[prev.stance].name+' com '+(prev.form==='punch'?'soco':catalog[prev.id].name)):'Primeiro encontro · posições iniciais'):'Distância entre magos · '+Math.abs(me.x-rival.x)+' px')+
  (eclipse?'  |  Eclipse −'+eclipse+' PV':'  |  Eclipse na rodada 7');
 $('#chronicle').hidden=!game.history.length||ui.phase==='handoff';
 $('#lanes').hidden=sp.form!=='bolt'||build.limits.includes('fist');$('#lanes').previousElementSibling.hidden=$('#lanes').hidden;
 $('#equipped b').textContent=build.limits.includes('fist')?'Soco · '+sp.name:sp.name;
 $('#pactSummary').textContent=(build.limits.includes('fist')?'Soco · ':'')+'Poder '+stats.damage+'  ·  Raio '+stats.radius+' px  ·  Alcance '+stats.range+' px';
 const revealed=['battle','between','over'].includes(ui.phase);
 $('#setup').hidden=revealed;$('#revealed').hidden=!revealed;
 if(revealed){
  const nodes=ui.locked.map((l,i)=>{
   const row=document.createElement('div'),title=document.createElement('small'),name=document.createElement('b'),info=document.createElement('span'),pacts=document.createElement('span');
   title.textContent=player(i)+' · '+bodies[l.mage];name.textContent=l.pass?'Passou a rodada':l.build.limits.includes('fist')?'Soco':catalog[l.id].name;
   const form=l.build.limits.includes('fist')?'punch':catalog[l.id].form;
   info.textContent=l.pass?'Custo de 4 PV':(form==='bolt'?(l.lane==='arc'?'Em arco':'Direta'):form==='punch'?'Corpo a corpo':forms[form])+' · '+stances[l.stance||'hold'].name+' · Poder '+game.contexts[i].own.power;
   if(!l.pass&&form==='seal')info.textContent+=' · Mira: '+stances[l.aim||'hold'].name;
   pacts.textContent=limits.filter(([id])=>l.build.limits.includes(id)).map(v=>v[1]).join(' · ')||'Sem limites';
   row.append(title,name,info,pacts);return row;
  });$('#revealed').replaceChildren(...nodes);
 }
 const start=$('#start');start.disabled=busy||!ready||ui.phase==='battle';
 start.textContent={schools:'Confirmar deck de '+player(ui.turn),ready:'⚔  Confirmar magia',handoff:'Iniciar turno de '+player(ui.turn),battle:'Magias em combate',between:'Preparar próxima rodada',over:'Novo duelo'}[ui.phase];
 if(configuring)start.disabled=!ready||chosenSchools[ui.turn].length!==3;
 const vows=gameVows(ui.turn);
 const applied=limits.filter(([id])=>build.limits.includes(id)).map(([id,name])=>name+' ('+(vows.includes(id)?'voto ativo':build.vows.includes(id)?'novo voto':'só agora')+')');
 const debt=game.fighters[ui.turn].pending.map(r=>r.name+' — '+r.cost.replace('na próxima rodada, ',''));
 $('#oaths').textContent=(applied.join(' · ')||'Sem limitações nesta rodada')+(prep()&&debt.length?' | Efeitos desta rodada: '+debt.join(' · '):'');
 if(prep()&&build.limits.includes('boltOnly')&&(sp.form!=='bolt'||build.limits.includes('fist'))){start.disabled=true;start.textContent='Escolha um projétil ou passe'}
 else if(prep()&&game.fighters[ui.turn].blocked===(build.limits.includes('fist')?'fist':p.id)){start.disabled=true;start.textContent='Magia exaurida · escolha outra'}
 else if(prep()&&game.fighters[ui.turn].hp<=buildStats(sp,selection(ui.turn).build).blood){start.disabled=true;start.textContent='Vida insuficiente para o pacto'}
 $('#reset').hidden=!(ui.phase==='between'||(prep()&&game.round>0));
 $('#round').textContent=configuring?'Antes do duelo':'Rodada '+(game.round+(prep()||ui.phase==='handoff'?1:0));
 for(let i=0;i<2;i++){const f=game.fighters[i];$('#hp'+i).style.width=f.hp+'%';
  const mage=game.round?f.mage:prep()&&ui.turn===i?profiles[i].mage:i;
  $('#name'+i).textContent=player(i)+' · '+bodies[mage]+' · '+f.hp+' PV';}
 document.body.classList.toggle('conceal',ui.phase==='handoff');
}
function renderSchools(){
 const chosen=chosenSchools[ui.turn], box=$('#schoolChoices');box.replaceChildren();
 for(const [id,[name]] of Object.entries(schools)){
  const button=document.createElement('button');button.textContent=name;button.setAttribute('aria-pressed',chosen.includes(id));
  button.disabled=!chosen.includes(id)&&chosen.length===3;
  button.onclick=()=>{chosenSchools[ui.turn]=chosen.includes(id)?chosen.filter(k=>k!==id):[...chosen,id];sync()};
  box.append(button);
 }
}
function renderBook(){
 const pool=(hands[ui.turn]?.spells||[]).map(id=>catalog[id]);
 $('#cards').replaceChildren();
 pool.forEach(sp=>{
  const p=own(),b=document.createElement('button');b.className='card'+(p.id===sp.id?' selected':'');b.disabled=!editable();b.dataset.spell=sp.id;
  const [group,color]=schools[sp.school];b.style.setProperty('--tint',color+'36');b.style.setProperty('--accent',color);
  b.innerHTML='<span class="card-art"><canvas width="134" height="78"></canvas></span><span class="card-info"><small></small><b></b></span>';
  b.querySelector('small').textContent=group+' · '+forms[sp.form];b.querySelector('b').textContent=sp.name;
  const cardStats=inspectPlan(ui.turn,sp.id,{...cleanBuild(p.book[sp.id]),limits:selection(ui.turn).build.limits,vows:selection(ui.turn).build.vows});
  const numbers=document.createElement('span');numbers.className='card-values';numbers.textContent=cardStats.damage+' poder · '+cardStats.range+' px';b.querySelector('.card-info').append(numbers);
  if(p.id===sp.id){const check=document.createElement('span');check.className='check';check.textContent='✓';b.append(check)}
  if(game.fighters[ui.turn].blocked===sp.id)b.title='Exaurida nesta rodada';
  b.onclick=()=>edit(sp.id);$('#cards').append(b);stamp(b.querySelector('canvas'),sp.id,p.book[sp.id]?.palette??'original').catch(loadError);
 });
 $('#count').textContent='5 magias · 6 de '+limits.length+' limitações';
 const cards=hands[ui.turn]?.conditions||[],holder=$('#drawnConditions');holder.replaceChildren();
 for(const id of cards){
  const [,title,description]=limits.find(row=>row[0]===id);
  const button=document.createElement('button');button.type='button';button.textContent=title;button.title=description;
  button.onclick=()=>{edit(own().id);$('#limits select[data-id="'+id+'"]')?.focus()};
  holder.append(button);
 }

}
all('nav a').forEach(a=>a.onclick=()=>{all('nav a').forEach(x=>x.classList.toggle('active',a===x))});
const palette=$('#palette');palette.add(new Option('Original','original'));
const pn='Fogo,Brasa,Lava,Fumaça,Poeira,Gelo,Água,Elétrica,Voltaica,Veneno,Sagrada,Cura,Arcana,Sombra,Sangue,Terra,Pedra,Ouro,Folha,Madeira,Metal,Osso,Neon,Cibernética,Matrix,Doce,Noite'.split(',');
Object.keys(PAL).forEach((p,i)=>palette.add(new Option(pn[i],p)));
function renderConditions(plan){
 const holder=$('#limits');holder.replaceChildren();
 const vows=gameVows(ui.turn);
 for(const id of new Set([...vows,...hands[ui.turn].conditions])){
  const [,title,desc]=limits.find(l=>l[0]===id);
  const label=document.createElement('label'),text=document.createElement('span'),name=document.createElement('b'),hint=document.createElement('small'),select=document.createElement('select');
  name.textContent=title;hint.textContent=desc+' Peso '+pactWeight(id).toLocaleString('pt-BR')+'× no bônus.';text.append(name,hint);select.dataset.id=id;select.setAttribute('aria-label',title);
  for(const [key,title] of [['off','Não usar'],['cast','Só agora'],['vow','Voto no duelo']])select.add(new Option(title,key));
  select.value=vows.includes(id)||plan.vows?.includes(id)?'vow':plan.limits?.includes(id)?'cast':'off';
  select.disabled=vows.includes(id);label.append(text,select);holder.append(label);
 }
}
function draft(){
 const choices=all('#limits select');
 return {palette:palette.value,focus:$('#focus').value,limits:choices.filter(x=>x.value!=='off').map(x=>x.dataset.id),vows:choices.filter(x=>x.value==='vow').map(x=>x.dataset.id),parameters:Object.fromEntries(all('#parameters input').map(input=>[input.name,Number(input.value)]))};
}
function stats(){
 const b=draft(),s=inspectPlan(ui.turn,ui.edit,b);$('#stats').replaceChildren();
 for(const [k,v] of [['Poder',s.damage],['Raio',s.radius+' px'],['Alcance',s.range+' px'],['Conjuração',s.castTime.toLocaleString('pt-BR')+' s'],['Velocidade',s.speed+' px/s']]){
 const el=document.createElement('span'),val=document.createElement('b');el.textContent=k;val.textContent=v;el.append(val);$('#stats').append(el)}
 const blocked=game.fighters[ui.turn].blocked===(b.limits.includes('fist')?'fist':ui.edit),illegal=b.limits.includes('boltOnly')&&(catalog[ui.edit].form!=='bolt'||b.limits.includes('fist')),unsafe=game.fighters[ui.turn].hp<=s.blood;
 const base=inspectPlan(ui.turn,ui.edit,emptyBuild());
 const focus={power:['Poder','damage',''],size:['Raio','radius',' px'],range:['Alcance','range',' px']}[b.focus];
 $('#riskSummary').textContent=b.limits.length?focus[0]+' '+base[focus[1]]+' → '+s[focus[1]]+focus[2]+' · '+b.limits.length+' condições · '+b.vows.length+' votos no duelo':'Sem pactos ativos. Escolha uma condição para ver o ganho no atributo.';

 $('#equip').disabled=illegal||blocked||unsafe;$('#equip').textContent=illegal?'Disciplina exige um projétil':blocked?'Exaurida nesta rodada':unsafe?'Vida insuficiente':'Salvar magia e limitações';
}
async function setPreview(){
 const id=ui.edit,pal=palette.value,parameters=draft().parameters;preview=null;const mod=await loadEffect(id);
 if(ui.edit===id&&palette.value===pal)preview={v:new Visual(mod,pal,parameters),start:wall};
}
function edit(id,plan=plans[ui.turn]){
 if(!editable()||!hands[ui.turn].spells.includes(id))return;ui.edit=id;const sp=catalog[id],b=own().book[id]??emptyBuild();palette.value=b.palette;$('#focus').value=b.focus;
 const hand=$('#handSpell');
 hand.replaceChildren(...hands[ui.turn].spells.map(key=>new Option(catalog[key].name,key)));
 hand.value=id;
 renderConditions(plan);$('#spell-title').textContent=sp.name;$('#kind').textContent=schools[sp.school][0]+' · '+forms[sp.form];
 $('#parameters').replaceChildren();stats();if(!$('#editor').open)$('#editor').showModal();loadEffect(id).then(mod=>{if(ui.edit!==id)return;const container=$('#parameters');container.replaceChildren();for(const [key,value] of Object.entries(mod.meta.options||{})){if(typeof value!=='number'||key==='seed'||!Number.isFinite(value)||value<=0)continue;const label=document.createElement('label'),input=document.createElement('input'),output=document.createElement('output');label.textContent=key+' ';input.type='range';input.name=key;input.min=String(value*.5);input.max=String(value*1.5);input.step=String(Math.max(value/20,.01));input.value=String(Math.max(value*.5,Math.min(value*1.5,Number(b.parameters?.[key]??value))));output.textContent=Number(input.value).toFixed(2);input.oninput=()=>{output.textContent=Number(input.value).toFixed(2);setPreview().catch(loadError)};label.append(input,output);container.append(label)}setPreview().catch(loadError)}).catch(loadError);
}
$('#handSpell').onchange=()=>edit($('#handSpell').value,draft());
$('#editor').onclose=()=>{if(!$('#editor').open){ui.edit=null;preview=null}};$('#editor').onchange=e=>{stats();if(e.target===palette)setPreview().catch(loadError)};
$('#equip').onclick=()=>{const p=own();p.id=ui.edit;const b=draft();plans[ui.turn]={...plans[ui.turn],limits:b.limits,vows:b.vows};p.book[ui.edit]={...b,limits:[],vows:[]};save();$('#editor').close();sync();renderBook();
 const names=limits.filter(([id])=>b.limits.includes(id)).map(([id,name])=>name+(b.vows.includes(id)?' (voto)':' (só agora)'));
 note('Escolha salva · '+catalog[p.id].name+(names.length?' · '+names.join(', '):' · Sem limitações'));
};
$('#equipped').onclick=()=>edit(own().id);$('#help').onclick=()=>$('#guide').showModal();
all('[data-mage]').forEach(b=>b.onclick=()=>{own().mage=Number(b.dataset.mage);save();if(!game.round)game.fighters[ui.turn].mage=own().mage;sync()});
all('[data-aim]').forEach(b=>b.onclick=()=>{plans[ui.turn].aim=b.dataset.aim;sync()});
all('[data-stance]').forEach(b=>b.onclick=()=>{plans[ui.turn].stance=b.dataset.stance;sync();renderBook()});
$('#boost').onclick=()=>{plans[ui.turn].boost=!plans[ui.turn].boost;sync();renderBook()};
all('[data-lane]').forEach(b=>b.onclick=()=>{own().lane=b.dataset.lane;save();sync()});
all('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;game.bot=mode==='bot';save();sync()});
function loadError(){note('Falha ao carregar uma animação. Atualize a página para tentar novamente.')}
async function modulesFor(ids){const list=[...new Set([...ids,'impacts/hit-spark','impacts/blunt-hit'])];return Object.fromEntries(await Promise.all(list.map(async id=>[id,await loadEffect(id)])))}
async function launch(){
 busy=true;sync();
 try{
  const mods=await modulesFor(ui.locked.map(l=>l.id));
  if(!game.startRound(ui.locked))throw Error('Escolha indisponível');
  field.prepare(mods);ui.phase='battle';ui.roundNotes=[];lag=0;overlay('');status('Em batalha');
  const coins=game.events.filter(e=>e.type==='coin');
  toss=coins.length?new CoinToss(coins,reducedMotion()):null;
  if(toss)status('Cara ou silêncio');
  const text=game.fighters.map((f,i)=>player(i)+' · '+(ui.locked[i].pass?'Passar':f.build.limits.includes('fist')?'Soco':f.spell.name)).join('  ×  ');note(toss?'Moeda no ar · '+coins.map(e=>player(e.i)).join(' e '):text);tone(toss?720:420);
 }catch{ui.phase='ready';ui.turn=0;ui.locked=[null,null];overlay('');note('Não foi possível lançar as magias. Confirme a seleção para tentar novamente.')}
 finally{busy=false;sync();renderBook()}
}
function handoff(i){
 ui.turn=i;ui.phase='handoff';overlay('Vez do '+player(i));status('Escolha secreta');
 note('Passe a tela ao '+player(i)+'. A escolha anterior está oculta.');sync();renderBook();window.scrollTo(0,0);
}
function prepare(){
 ui.phase='ready';overlay('');status('Turno de '+player(ui.turn));note('Escolha sua magia, ajuste os pactos e marque onde seu mago vai lutar.');
 sync();renderBook();window.scrollTo(0,0);
}
function reset(){decks=[];hands=[];plans=[{},{}];ui.locked=[null,null];ui.turn=0;game=new Duel([selection(0),selection(1)],mode==='bot');field.bursts=[];showHistory();schoolPhase()}
function schoolPhase(){ui.phase='schools';overlay('');status('Montagem do deck');note('Escolha três escolas para '+player(ui.turn)+'.');sync();renderBook()}
$('#reset').onclick=reset;
$('#pass').onclick=()=>confirmChoice(true);
async function confirmChoice(pass=false){
 if(!editable())return;ui.locked[ui.turn]={...selection(ui.turn),pass};
 if(mode==='local'&&ui.turn===0){handoff(1);return}
 if(mode==='bot')ui.locked[1]=chooseBot();
 await launch();
}
$('#start').onclick=async()=>{
 if(busy||!ready)return;
 if(ui.phase==='schools'){
  if(chosenSchools[ui.turn].length!==3)return;
  if(mode==='local'&&ui.turn===0){ui.turn=1;schoolPhase();return}
  if(mode==='bot')chosenSchools[1]=shuffled(Object.keys(schools)).slice(0,3);
  decks=chosenSchools.map(makeDeck);drawRound();ui.turn=0;if(mode==='local')handoff(0);else prepare();return
 }
 if(ui.phase==='over'){reset();return}
 if(ui.phase==='handoff'){prepare();return}
 if(ui.phase==='between'){drawRound();ui.locked=[null,null];ui.turn=0;if(mode==='local')handoff(0);else prepare();return}
 await confirmChoice();
};
function battleTick(dt){
 game.tick(dt);
 const events=game.events.splice(0);
 for(const e of events){
  if(e.type==='eclipse')ui.roundNotes.push('Eclipse: ambos perderam '+e.damage+' PV.');
  if(e.type==='impetus')ui.roundNotes.push(player(e.i)+' ganhou 1 ímpeto.');
  if(e.type==='miss')ui.roundNotes.push((e.form==='seal'?'O selo de ':'A magia de ')+player(e.i)+' terminou fora do alvo.');
  if(e.type==='clash'){tone(160,.24);ui.roundNotes.push(e.winner===null?'Choque! As duas magias se anularam.':'Choque! A magia de '+player(e.winner)+' atravessou.');field.impact(e)}
  if(e.type==='hit'){tone(94,.17);ui.roundNotes.push(player(1-e.i)+' sofreu '+e.damage+' de dano.');field.impact(e)}
  if(e.type==='pact'){const r=pactRules.get(e.id);ui.roundNotes.push(player(e.i)+' · '+r.name+' — '+r.cost+'.')}
  if(e.type==='coin')ui.roundNotes.push(player(e.i)+(e.failed?' tirou coroa e falhou.':' tirou cara e lançou.'));
  if(e.type==='interrupted'){field.impact(e);ui.roundNotes.push('A concentração de '+player(e.i)+' foi quebrada.')}
  if(e.type==='fracture'){field.impact(e);ui.roundNotes.push(player(e.i)+' perdeu 6 PV no choque.')}
  if(e.type==='blood'){field.impact(e);ui.roundNotes.push(player(e.i)+' pagou 8 PV pela magia.')}
  if(e.type==='half')ui.roundNotes.push(player(e.i)+' perdeu '+e.damage+' PV por errar.');
  if(e.type==='pass')ui.roundNotes.push(player(e.i)+' passou e gastou 4 PV.');
  if(e.type==='backlash'){tone(75,.22);ui.roundNotes.push(player(e.i)+' sofreu '+e.damage+' de recuo arcano.')}
  if(e.type==='fade')field.impact(e);
 }
 if(events.length||game.finished)game.fighters.forEach((f,i)=>{$('#hp'+i).style.width=f.hp+'%';$('#name'+i).textContent=player(i)+' · '+bodies[f.mage]+' · '+f.hp+' PV'});
 if(events.length&&ui.roundNotes.length)note(ui.roundNotes.join(' '));
 if(game.finished){
  const over=game.winner!==null;ui.phase=over?'over':'between';
  const result=game.history[game.history.length-1];
  const title=over?(game.winner==='draw'?'Empate!':player(game.winner)+' venceu!'):
   'Rodada '+game.round+' · '+result.map((p,i)=>player(i)+' −'+(p.hp-p.hpAfter)+' PV').join('  /  ');
  overlay(title);status(over?'Duelo encerrado':'Rodada resolvida');if(!ui.roundNotes.length)note('As magias se dissiparam antes de alcançar o alvo.');
  showHistory();sync();renderBook();
 }
}
function frame(ms){
 const dt=Math.max(0,Math.min(.08,(ms-last)/1000));last=ms;wall+=dt;
 if(toss){
  const wasAirborne=toss.elapsed<toss.landing;
  const done=toss.advance(dt);
  if((wasAirborne&&toss.elapsed>=toss.landing)||(toss.reduced&&toss.elapsed===dt)){
   if(!toss.reduced)tone(920,.1);
   note(toss.events.map(e=>player(e.i)+(e.failed?' · Coroa · silêncio':' · Cara · magia liberada')).join(' | '));
  }
  if(done){toss=null;status('Em batalha')}
 }else if(ui.phase==='battle'){lag+=dt;while(lag>=1/120&&ui.phase==='battle'){battleTick(1/120);lag-=1/120}}
 if(ready)field.render(game,wall,dt,!!toss);
 if(toss)toss.draw(field.ctx,player);
 if(practice&&$('#guide').open){
  const ctx=$('#practiceCoin').getContext('2d');ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
  const done=practice.advance(dt);practice.draw(ctx,()=>'TREINO');
  if(done){
   $('#practiceResult').textContent=practice.events[0].failed?'Coroa · silêncio':'Cara · magia liberada';
   practice=null;
  }
 }
 if(preview&&$('#editor').open){const {v,start}=preview;v.render(((wall-start+.12)%v.mod.meta.duration));const ctx=$('#preview').getContext('2d');ctx.clearRect(0,0,90,70);v.paint(ctx,45,35,84,62)}
 requestAnimationFrame(frame);
}
async function boot(){sync();renderBook();const [mods]=await Promise.all([modulesFor([game.fighters[0].spell.id]),artReady]);field.prepare(mods);ready=true;schoolPhase();requestAnimationFrame(frame)}
boot().catch(loadError);


import {catalog,schools,featured,forms,limits,bodies,buildStats,emptyBuild} from './spells.js';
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
function selection(i){const p=profiles[i];return {id:p.id,mage:p.mage,lane:p.lane,build:cleanBuild(p.book[p.id])}}
const ui={phase:'ready',turn:0,roundNotes:[],locked:[null,null],filter:'Destaques',page:0,edit:null};
let game=new Duel([selection(0),selection(1)],mode==='bot'), ready=false,busy=false,wall=0,last=0,lag=0,preview=null;
const field=new Field($('#field'));const entries=Object.values(catalog);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const own=()=>profiles[ui.turn];
const prep=()=>ui.phase==='ready';
const editable=()=>prep()&&ready&&!busy;
const player=i=>i===0?'J1':mode==='bot'?'Bot':'J2';
function randomBot(){
 const f=game.fighters[1],pool=entries.filter(sp=>sp.id!==f.blocked&&(!['ui','transitions'].includes(sp.school)||Math.random()<.1));
 const id=pick(pool).id,build=emptyBuild();
 build.focus=pick(['power','range','size']);build.limits=limits.filter(l=>l[0]!=='blood'||f.hp>32).filter(()=>Math.random()<.36).map(l=>l[0]);
 return {id,build,mage:1,lane:pick(['direct','arc'])};
}
function note(s){$('#battlelog').textContent=s}
function status(s){$('#status').textContent=s}
function overlay(s){$('#result').textContent=s;$('#result').hidden=!s}
function soundLabel(){$('#sound').setAttribute('aria-pressed',sound);$('#sound span').textContent=sound?'Som ligado':'Som desligado'}
let audio=null;
function tone(f,len=.13){
 if(!sound)return;try{audio??=new AudioContext();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(f,audio.currentTime);o.frequency.exponentialRampToValueAtTime(f*.58,audio.currentTime+len);g.gain.setValueAtTime(.045,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+len);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+len)}catch{}
}
$('#sound').onclick=()=>{sound=!sound;save();soundLabel();tone(480)};soundLabel();
function checked(q,data,value){all(q).forEach(el=>el.setAttribute('aria-pressed',String(el.dataset[data]===String(value))))}
function sync(){
 const p=own(),sp=catalog[p.id];$('#setup').disabled=!editable();
 checked('[data-mode]','mode',mode);checked('[data-mage]','mage',p.mage);checked('[data-lane]','lane',p.lane);
 all('[data-mode]').forEach(b=>b.disabled=game.round>0||ui.turn!==0);
 all('[data-mage]').forEach(b=>b.disabled=game.round>0);
 $('#panelTitle').textContent=ui.phase==='handoff'?'Troca de jogador':ui.phase==='battle'?'Batalha':ui.phase==='over'?'Fim do duelo':ui.phase==='between'?'Magias da rodada':'Preparação · '+player(ui.turn);
 $('#equipped b').textContent=sp.name;$('#equipped small').textContent=schools[sp.school][0]+' · '+forms[sp.form];
 stamp($('#equipped canvas'),sp.id,p.book[sp.id]?.palette??'original').catch(loadError);
 const build=selection(ui.turn).build, stats=buildStats(sp,build);
 $('#pactSummary').textContent='Poder '+stats.damage+'  ·  Raio '+stats.radius+' px  ·  Alcance '+stats.range+' px';
 const revealed=['battle','between','over'].includes(ui.phase);
 $('#setup').hidden=revealed;$('#revealed').hidden=!revealed;
 if(revealed){
  const nodes=ui.locked.map((l,i)=>{
   const row=document.createElement('div'),title=document.createElement('small'),name=document.createElement('b'),info=document.createElement('span'),pacts=document.createElement('span');
   title.textContent=player(i)+' · '+bodies[l.mage];name.textContent=catalog[l.id].name;
   info.textContent=(l.lane==='arc'?'Em arco':'Direta')+' · Poder '+buildStats(catalog[l.id],l.build).damage;
   pacts.textContent=limits.filter(([id])=>l.build.limits.includes(id)).map(v=>v[1]).join(' · ')||'Sem limites';
   row.append(title,name,info,pacts);return row;
  });$('#revealed').replaceChildren(...nodes);
 }
 const start=$('#start');start.disabled=busy||!ready||ui.phase==='battle';
 start.textContent={ready:'⚔  Confirmar magia',handoff:'Iniciar turno de '+player(ui.turn),battle:'Magias em combate',between:'Preparar próxima rodada',over:'Novo duelo'}[ui.phase];
 if(prep()&&game.fighters[ui.turn].blocked===p.id){start.disabled=true;start.textContent='Magia exaurida · escolha outra'}
 else if(prep()&&game.fighters[ui.turn].hp<=buildStats(sp,selection(ui.turn).build).blood){start.disabled=true;start.textContent='Vida insuficiente para o pacto'}
 $('#reset').hidden=!(ui.phase==='between'||(prep()&&game.round>0));
 $('#round').textContent='Rodada '+(game.round+(prep()||ui.phase==='handoff'?1:0));
 for(let i=0;i<2;i++){const f=game.fighters[i];$('#hp'+i).style.width=f.hp+'%';
  const mage=game.round?f.mage:prep()&&ui.turn===i?profiles[i].mage:i;
  $('#name'+i).textContent=player(i)+' · '+bodies[mage]+' · '+f.hp+' PV';}
 document.body.classList.toggle('conceal',ui.phase==='handoff');
}
const school=$('#school');school.add(new Option('Todas as escolas',''));Object.entries(schools).sort((a,b)=>a[1][0].localeCompare(b[1][0])).forEach(([id,[name]])=>school.add(new Option(name,id)));
const simplify=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const filters=['Destaques','Todas','Projéteis','Selos','Ondas'];
for(const title of filters){const b=document.createElement('button');b.textContent=title;b.dataset.filter=title;$('#tabs').append(b);b.onclick=()=>{ui.filter=title;ui.page=0;renderBook()}}
function renderBook(){
 const search=simplify($('#query').value.trim()),sc=school.value, type={Projéteis:'bolt',Selos:'seal',Ondas:'wave'}[ui.filter];
 const pool=ui.filter==='Destaques'&&!sc&&!search?featured.map(id=>catalog[id]):entries;
 const matches=pool.filter(s=>(!sc||s.school===sc)&&(!type||s.form===type)&&simplify([s.name,s.id,schools[s.school][0]].join(' ')).includes(search));
 const pages=Math.max(1,Math.ceil(matches.length/6));ui.page=Math.min(ui.page,pages-1);
 checked('[data-filter]','filter',ui.filter);$('#cards').replaceChildren();
 matches.slice(ui.page*6,ui.page*6+6).forEach(sp=>{
  const p=own(),b=document.createElement('button');b.className='card'+(p.id===sp.id?' selected':'');b.disabled=!editable();b.dataset.spell=sp.id;
  const [group,color]=schools[sp.school];b.style.setProperty('--tint',color+'36');b.style.setProperty('--accent',color);
  b.innerHTML='<span class="card-art"><canvas width="134" height="78"></canvas></span><span class="card-info"><small></small><b></b></span>';
  b.querySelector('small').textContent=group+' · '+forms[sp.form];b.querySelector('b').textContent=sp.name;
  if(p.id===sp.id){const check=document.createElement('span');check.className='check';check.textContent='✓';b.append(check)}
  if(game.fighters[ui.turn].blocked===sp.id)b.title='Exaurida nesta rodada';
  b.onclick=()=>edit(sp.id);$('#cards').append(b);stamp(b.querySelector('canvas'),sp.id,p.book[sp.id]?.palette??'original').catch(loadError);
 });
 if(!matches.length){const p=document.createElement('p');p.className='empty';p.textContent='Nenhuma magia encontrada.';$('#cards').append(p)}
 $('#count').textContent=entries.length+' magias · '+Object.keys(schools).length+' escolas';$('#page').textContent=(ui.page+1)+' / '+pages;
 $('#prev').disabled=!ui.page;$('#next').disabled=ui.page+1>=pages;
}
function resetFilter(){ui.filter='Destaques';ui.page=0;$('#query').value='';school.value=''}
function changedSearch(){ui.page=0;if(ui.filter==='Destaques')ui.filter='Todas';renderBook()}
$('#query').oninput=changedSearch;school.onchange=changedSearch;$('#prev').onclick=()=>{ui.page--;renderBook()};$('#next').onclick=()=>{ui.page++;renderBook()};
all('nav a').forEach(a=>a.onclick=()=>{all('nav a').forEach(x=>x.classList.toggle('active',a===x))});
const palette=$('#palette');palette.add(new Option('Original','original'));
const pn='Fogo,Brasa,Lava,Fumaça,Poeira,Gelo,Água,Elétrica,Voltaica,Veneno,Sagrada,Cura,Arcana,Sombra,Sangue,Terra,Pedra,Ouro,Folha,Madeira,Metal,Osso,Neon,Cibernética,Matrix,Doce,Noite'.split(',');
Object.keys(PAL).forEach((p,i)=>palette.add(new Option(pn[i],p)));
limits.forEach(([id,title,desc])=>{const label=document.createElement('label');label.innerHTML='<input type="checkbox"><span><b></b><small></small></span>';
 label.querySelector('input').value=id;label.querySelector('b').textContent=title;label.querySelector('small').textContent=desc;$('#limits').append(label)});
function draft(){return {palette:palette.value,focus:$('#focus').value,limits:all('#limits input:checked').map(v=>v.value),parameters:Object.fromEntries(all('#parameters input').map(input=>[input.name,Number(input.value)]))}}
function stats(){
 const b=draft(),s=buildStats(catalog[ui.edit],b);$('#stats').replaceChildren();
 for(const [k,v] of [['Poder',s.damage],['Raio',s.radius+' px'],['Alcance',s.range+' px'],['Voo',s.speed+' px/s']]){
 const el=document.createElement('span'),val=document.createElement('b');el.textContent=k;val.textContent=v;el.append(val);$('#stats').append(el)}
 const blocked=game.fighters[ui.turn].blocked===ui.edit,unsafe=game.fighters[ui.turn].hp<=s.blood;
 const base=buildStats(catalog[ui.edit],emptyBuild());$('#riskSummary').textContent=b.limits.length ? 'Poder base '+base.damage+' → '+s.damage+' · '+b.limits.length+' pacto(s) ativo(s)' : 'Sem pactos ativos. Adicione riscos para fortalecer a magia.';
 $('#equip').disabled=blocked||unsafe;$('#equip').textContent=blocked?'Exaurida nesta rodada':unsafe?'Vida insuficiente':'Equipar magia';
}
async function setPreview(){
 const id=ui.edit,pal=palette.value,parameters=draft().parameters;preview=null;const mod=await loadEffect(id);
 if(ui.edit===id&&palette.value===pal)preview={v:new Visual(mod,pal,parameters),start:wall};
}
function edit(id){
 if(!editable())return;ui.edit=id;const sp=catalog[id],b=own().book[id]??emptyBuild();palette.value=b.palette;$('#focus').value=b.focus;
 all('#limits input').forEach(x=>{x.checked=b.limits.includes(x.value);if(x.value==='slow')x.closest('label').querySelector('small').textContent=sp.form==='bolt'?'Reduza em 40% a velocidade de voo.':'Aumente em 67% o tempo de preparação.';if(x.value==='short')x.closest('label').querySelector('small').textContent=sp.form==='wave'?'Reduza o alcance da onda em 38%.':'Sacrifique 38% da distância máxima.'});$('#spell-title').textContent=sp.name;$('#kind').textContent=schools[sp.school][0]+' · '+forms[sp.form];
 $('#parameters').replaceChildren();stats();$('#editor').showModal();loadEffect(id).then(mod=>{if(ui.edit!==id)return;const container=$('#parameters');container.replaceChildren();for(const [key,value] of Object.entries(mod.meta.options||{})){if(typeof value!=='number'||key==='seed'||!Number.isFinite(value)||value<=0)continue;const label=document.createElement('label'),input=document.createElement('input'),output=document.createElement('output');label.textContent=key+' ';input.type='range';input.name=key;input.min=String(value*.5);input.max=String(value*1.5);input.step=String(Math.max(value/20,.01));input.value=String(Math.max(value*.5,Math.min(value*1.5,Number(b.parameters?.[key]??value))));output.textContent=Number(input.value).toFixed(2);input.oninput=()=>{output.textContent=Number(input.value).toFixed(2);setPreview().catch(loadError)};label.append(input,output);container.append(label)}setPreview().catch(loadError)}).catch(loadError);
}
$('#editor').onclose=()=>{ui.edit=null;preview=null};$('#editor').onchange=e=>{stats();if(e.target===palette)setPreview().catch(loadError)};
$('#equip').onclick=()=>{const p=own();p.id=ui.edit;p.book[ui.edit]=draft();save();$('#editor').close();sync();renderBook()};
$('#equipped').onclick=()=>edit(own().id);$('#help').onclick=()=>$('#guide').showModal();
all('[data-mage]').forEach(b=>b.onclick=()=>{own().mage=Number(b.dataset.mage);save();if(!game.round)game.fighters[ui.turn].mage=own().mage;sync()});
all('[data-lane]').forEach(b=>b.onclick=()=>{own().lane=b.dataset.lane;save();sync()});
all('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;game.bot=mode==='bot';save();sync()});
function loadError(){note('Falha ao carregar uma animação. Atualize a página para tentar novamente.')}
async function modulesFor(ids){const list=[...new Set([...ids,'impacts/hit-spark'])];return Object.fromEntries(await Promise.all(list.map(async id=>[id,await loadEffect(id)])))}
async function launch(){
 busy=true;sync();
 try{
  const mods=await modulesFor(ui.locked.map(l=>l.id));
  if(!game.startRound(ui.locked))throw Error('Escolha indisponível');
  field.prepare(mods);ui.phase='battle';ui.roundNotes=[];lag=0;overlay('');status('Em batalha');
  const text=game.fighters.map((f,i)=>player(i)+' · '+f.spell.name).join('  ×  ');note(text);tone(420);
 }catch{ui.phase='ready';ui.turn=0;ui.locked=[null,null];overlay('');note('Não foi possível lançar as magias. Confirme a seleção para tentar novamente.')}
 finally{busy=false;sync();renderBook()}
}
function handoff(i){
 ui.turn=i;ui.phase='handoff';resetFilter();overlay('Vez do '+player(i));status('Escolha secreta');
 note('Passe a tela ao '+player(i)+'. A escolha anterior está oculta.');sync();renderBook();window.scrollTo(0,0);
}
function prepare(){
 ui.phase='ready';overlay('');status('Turno de '+player(ui.turn));note('Escolha uma magia, defina seus limites e confirme a trajetória.');
 sync();renderBook();window.scrollTo(0,0);
}
function reset(){ui.locked=[null,null];ui.turn=0;game=new Duel([selection(0),selection(1)],mode==='bot');resetFilter();field.bursts=[];field.idleVisuals=[];prepare()}
$('#reset').onclick=reset;
$('#start').onclick=async()=>{
 if(busy||!ready)return;
 if(ui.phase==='over'){reset();return}
 if(ui.phase==='handoff'){prepare();return}
 if(ui.phase==='between'){ui.locked=[null,null];ui.turn=0;resetFilter();if(mode==='local')handoff(0);else prepare();return}
 if(!editable())return;
 ui.locked[ui.turn]=selection(ui.turn);
 if(mode==='local'&&ui.turn===0){handoff(1);return}
 if(mode==='bot')ui.locked[1]=randomBot();
 await launch();
};
function battleTick(dt){
 game.tick(dt);
 for(const e of game.events.splice(0)){
  if(e.type==='clash'){tone(160,.24);ui.roundNotes.push(e.winner===null?'Choque! As duas magias se anularam.':'Choque! A magia de '+player(e.winner)+' atravessou.');field.impact(e)}
  if(e.type==='hit'){tone(94,.17);ui.roundNotes.push(player(1-e.i)+' sofreu '+e.damage+' de dano.');field.impact(e)}
  if(e.type==='backlash'){tone(75,.22);ui.roundNotes.push(player(e.i)+' sofreu '+e.damage+' de recuo arcano.')}
  if(e.type==='fade')field.impact(e);
 }
 game.fighters.forEach((f,i)=>{$('#hp'+i).style.width=f.hp+'%';$('#name'+i).textContent=player(i)+' · '+bodies[f.mage]+' · '+f.hp+' PV'});
 if(ui.roundNotes.length)note(ui.roundNotes.join(' '));
 if(game.finished){
  const over=game.winner!==null;ui.phase=over?'over':'between';
  const title=over?(game.winner==='draw'?'Empate!':player(game.winner)+' venceu!'):'Fim da rodada '+game.round;
  overlay(title);status(over?'Duelo encerrado':'Rodada resolvida');if(!ui.roundNotes.length)note('As magias se dissiparam antes de alcançar o alvo.');
  sync();renderBook();
 }
}
function frame(ms){
 const dt=Math.max(0,Math.min(.08,(ms-last)/1000));last=ms;wall+=dt;
 if(ui.phase==='battle'){lag+=dt;while(lag>=1/120&&ui.phase==='battle'){battleTick(1/120);lag-=1/120}}
 if(ready)field.render(game,wall,dt,ui.phase==='ready'&&!game.round&&ui.turn===0?'ready':ui.phase==='ready'?'planning':ui.phase);
 if(preview&&$('#editor').open){const {v,start}=preview;v.render(((wall-start+.12)%v.mod.meta.duration));const ctx=$('#preview').getContext('2d');ctx.clearRect(0,0,90,70);v.paint(ctx,45,35,84,62)}
 requestAnimationFrame(frame);
}
async function boot(){sync();renderBook();const [mods]=await Promise.all([modulesFor([game.fighters[0].spell.id]),artReady]);field.prepare(mods);ready=true;prepare();requestAnimationFrame(frame)}
boot().catch(loadError);


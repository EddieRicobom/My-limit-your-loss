// A card is one trigger and one consequence. The same definitions drive the rules and card text.
const triggers = {
 opening:['na primeira rodada', c=>c.round===1],
 late:['da quarta rodada em diante', c=>c.round>=4],
 odd:['em rodadas ímpares', c=>c.round%2===1],
 even:['em rodadas pares', c=>c.round%2===0],
 ahead:['se começar com mais PV que o rival', c=>c.own.hp>c.rival.hp],
 behind:['se começar com menos PV que o rival', c=>c.own.hp<c.rival.hp],
 level:['se ambos começarem com os mesmos PV', c=>c.own.hp===c.rival.hp],
 full:['se começar com todos os PV', c=>c.own.hp===100],
 wounded:['se começar com até 35 PV', c=>c.own.hp<=35],
 prey:['se o rival começar com até 35 PV', c=>c.rival.hp<=35],
 guard:['se o rival começar com todos os PV', c=>c.rival.hp===100],
 pass:['se o rival passar', c=>c.rival.pass],
 sameForm:['se o rival escolher a mesma forma', c=>c.own.form===c.rival.form],
 sameSchool:['se ambos escolherem cartas da mesma escola', c=>!c.rival.pass&&c.own.school===c.rival.school],
 mirror:['se ambos escolherem a mesma carta de magia', c=>c.own.id===c.rival.id],
 bolt:['contra um projétil', c=>c.rival.form==='bolt'],
 wave:['contra uma onda', c=>c.rival.form==='wave'],
 seal:['contra um selo', c=>c.rival.form==='seal'],
 fist:['contra um soco', c=>c.rival.form==='punch'],
 arc:['contra um projétil em arco', c=>c.rival.form==='bolt'&&c.rival.lane==='arc'],
 straight:['contra um projétil direto', c=>c.rival.form==='bolt'&&c.rival.lane==='direct'],
 heavy:['se o poder anunciado do rival superar o seu', c=>c.rival.power>c.own.power],
 light:['se seu poder anunciado superar o do rival', c=>!c.rival.pass&&c.own.power>c.rival.power],
 crowded:['com três ou mais limitações suas ativas', c=>c.own.count>=3],
 lone:['se esta for sua única limitação', c=>c.own.count===1],
 sworn:['se o rival lançar com algum voto', c=>c.rival.vows>0],
 free:['se o rival lançar sem limitações', c=>!c.rival.pass&&c.rival.count===0],
 repeat:['se repetir a carta da rodada anterior', c=>c.own.id===c.past?.id],
 switchSchool:['se trocar a escola da rodada anterior', c=>!!c.past?.id&&c.own.school!==c.past.school],
 lastPass:['depois de passar a rodada anterior', c=>c.past?.pass],
 lastHit:['depois de acertar o rival na rodada anterior', c=>c.past?.hit],
 lastMiss:['depois de lançar e errar na rodada anterior', c=>c.past&&!c.past.pass&&!c.past.hit],
 lastWound:['depois de sofrer um acerto na rodada anterior', c=>c.past?.hurt],
 rivalRepeat:['se o rival repetir a carta da rodada anterior', c=>!!c.rival.id&&c.rival.id===c.rivalPast?.id],
 always:['sempre', ()=>true],
 win:['se vencer um choque', c=>c.clash==='win'],
 loss:['se perder um choque', c=>c.clash==='loss'],
 tie:['se houver anulação mútua', c=>c.clash==='tie'],
 noClash:['se sua magia não disputar um choque', c=>!c.clash],
 anyClash:['se sua magia disputar um choque', c=>!!c.clash],
 hit:['se acertar o rival', c=>c.hit],
 miss:['se não acertar o rival', c=>!c.hit],
 hurt:['se sofrer um acerto', c=>c.hurt],
 safe:['se terminar sem sofrer acerto', c=>!c.hurt],
 trade:['se os dois magos se acertarem', c=>c.hit&&c.hurt],
 clean:['se acertar sem sofrer acerto', c=>c.hit&&!c.hurt],
 whiff:['se nenhum mago acertar', c=>!c.hit&&!c.hurt],
 outplayed:['se sofrer um acerto sem acertar o rival', c=>c.hurt&&!c.hit]
};

const effects = {
 delay:['some 0,8 s à conjuração','delay',.8],
 reach:['reduza seu alcance em 28%','range',.72],
 narrow:['reduza seu raio em 40%','radius',.6],
 drag:['reduza a velocidade da sua magia em 32%','speed',.68],
 blunt:['reduza seu poder de lançamento em 30%','damage',.7],
 break:['sua força neste choque cai 45%','clash',.55],
 graze:['cause metade do dano neste acerto','strike',.5],
 capped:['limite este acerto a 12 de dano','cap',12],
 scratch:['este acerto causa apenas 1 de dano','cap',1],
 silence:['seu lançamento falha e conta como erro','cancel',1],
 toll:['perca 7 PV','hp',7],
 tithe:['perca um décimo dos seus PV iniciais da rodada, arredondado para cima','tithe',.1],
 drain:['perca 1 PV por limitação sua ativa','perPact',1],
 debt:['na próxima rodada, sua conjuração leva mais 0,7 s','nextDelay',.7],
 limp:['na próxima rodada, o alcance da sua magia cai 25%','nextRange',.75],
 dazed:['na próxima rodada, sua magia perde 25% do poder de lançamento','nextPower',.75]
};

const cards = {
 reveal:[
 ['firstBell','Primeiro sino','opening','delay'],['lateAsh','Cinzas tardias','late','reach'],
 ['oddMoon','Lua ímpar','odd','narrow'],['evenTide','Maré par','even','drag'],
 ['highThrone','Peso da coroa','ahead','tithe'],['coldHands','Mãos frias','behind','delay'],
 ['levelScales','Balança imóvel','level','blunt'],['wholeVessel','Vaso intacto','full','toll'],
 ['crackedLens','Lente trincada','wounded','narrow'],['mercyGate','Portão da clemência','prey','silence'],
 ['stoneGate','Portão de pedra','guard','reach'],['emptyStage','Plateia vazia','pass','silence'],
 ['falseTwin','Gêmeo impostor','sameForm','drag'],['schoolSchism','Cisma da escola','sameSchool','delay'],
 ['stolenWord','Palavra roubada','mirror','silence'],['arrowTax','Pedágio da flecha','bolt','toll'],
 ['undertow','Contracorrente','wave','reach'],['boundAnkles','Tornozelos selados','seal','drag'],
 ['bareSteel','Aço desarmado','fist','blunt'],['highGaze','Olhos no alto','arc','delay'],
 ['needleEye','Olho da agulha','straight','narrow'],['giantsShadow','Sombra do gigante','heavy','drag'],
 ['forfeitLead','Vantagem cedida','light','blunt'],['crowdedAltar','Altar lotado','crowded','drain'],
 ['onlyWitness','Testemunha única','lone','toll'],['swornEnemy','Inimigo jurado','sworn','tithe'],
 ['untiedHands','Mãos desatadas','free','delay'],['brokenRecord','Verso repetido','repeat','silence'],
 ['foreignTongue','Língua estrangeira','switchSchool','delay'],['stiffWrist','Pulso dormente','lastPass','narrow'],
 ['victorsWeight','Peso da vitória','lastHit','drag'],['lostNerve','Fio de coragem','lastMiss','reach'],
 ['freshBruise','Ferida recente','lastWound','blunt'],['readEnemy','Leitura proibida','rivalRepeat','silence'],
 ['longPrayer','Prece longa','always','delay'],['thinWire','Fio de prata','always','narrow'],
 ['buriedReach','Raízes do trono','ahead','reach'],['finalEmber','Última brasa','wounded','tithe'],
 ['twoAltars','Dízimo dos espelhos','sameSchool','drain'],['spentVoice','Voz gasta','repeat','debt']
 ],
 clash:[
 ['glassArrow','Vidro contra flecha','bolt','break'],['sandWall','Muralha de areia','wave','break'],
 ['waxMark','Lacre de cera','seal','break'],['paperFist','Manopla de papel','fist','break'],
 ['oldRival','Velho rival','sameSchool','toll'],['twinCut','Corte gêmeo','sameForm','tithe'],
 ['skyScar','Cicatriz do céu','arc','debt'],['lineScar','Cicatriz da estrada','straight','limp'],
 ['lowShield','Escudo baixo','behind','break'],['royalRansom','Resgate do rei','ahead','drain'],
 ['evenSteel','Aço temperado','even','debt'],['oddSteel','Ferro lunar','odd','toll'],
 ['lastStand','Bastião rachado','wounded','break'],['firstBlade','Lâmina cerimonial','opening','tithe'],
 ['chainLinks','Elos partidos','crowded','break'],['loanedShield','Broquel emprestado','lone','dazed'],
 ['silentRival','Juramento alheio','sworn','debt'],['emptyShield','Escudo sem brasão','free','limp'],
 ['deepDent','Amassado profundo','heavy','toll'],['brittleCrown','Coroa quebradiça','light','break']
 ],
 strike:[
 ['mercyBlade','Lâmina misericordiosa','prey','scratch'],['velvetGlove','Luva de veludo','pass','scratch'],
 ['openingSalute','Saudação de honra','opening','capped'],['oldEdge','Gume gasto','late','graze'],
 ['twinMercy','Sangue da escola','sameSchool','capped'],['mirrorMercy','Reflexo pálido','mirror','graze'],
 ['cleanHands','Mãos limpas','guard','graze'],['arrowsOath','Tributo ao arqueiro','bolt','debt'],
 ['foamEdge','Gume de espuma','wave','capped'],['markedSkin','Pele marcada','seal','toll'],
 ['duelCourtesy','Cortesia ao pugilista','fist','scratch'],['overreach','Passo comprido','noClash','limp'],
 ['borrowedEdge','Gume emprestado','win','dazed'],['hollowPride','Orgulho oco','ahead','capped'],
 ['lowPulse','Pulso fraco','wounded','graze'],['paidVictory','Vitória comprada','heavy','tithe'],
 ['spellInterest','Juros arcanos','crowded','drain'],['mercyDebt','Dívida de misericórdia','free','dazed'],
 ['echoCut','Corte ecoante','repeat','capped'],['pilgrimsCut','Golpe do peregrino','switchSchool','graze']
 ],
 settle:[
 ['victorsWound','Ferida do vencedor','win','toll'],['vanquished','Arma despedaçada','loss','dazed'],
 ['deadlock','Nó cego','tie','debt'],['missedDuel','Desafio ignorado','noClash','toll'],
 ['batteredFocus','Foco amassado','anyClash','limp'],['stainedPalm','Palma manchada','hit','tithe'],
 ['missedStep','Passo em falso','miss','limp'],['stagger','Cambalear','hurt','debt'],
 ['untouched','Pele de porcelana','safe','drain'],['doubleCut','Dois gumes','trade','tithe'],
 ['stolenGlory','Glória furtada','clean','dazed'],['stillAir','Ar parado','whiff','toll'],
 ['emptyGuard','Guarda vencida','outplayed','drain'],['hollowWin','Triunfo vazio','win','limp'],
 ['fallenBanner','Estandarte caído','loss','tithe'],['sharedGrave','Sepultura comum','tie','toll'],
 ['wasteHeat','Calor desperdiçado','miss','debt'],['redAfterglow','Rastro rubro','hit','limp'],
 ['recoilEcho','Eco da derrota','outplayed','dazed'],['victorsFast','Jejum do caçador','clean','drain']
 ]
};
const labels={reveal:'Na revelação',clash:'No choque',strike:'Ao atingir o rival',settle:'No fim da rodada'};
export const pactRules=new Map();
for(const [phase,rows] of Object.entries(cards)){
 for(const [id,name,trigger,effect] of rows){
  const [when,test]=triggers[trigger], [cost,action,amount]=effects[effect];
  const description=labels[phase]+(trigger==='always'?'':', '+when)+', '+cost+'.';
  pactRules.set(id,{id,name,phase,trigger,test,action,amount,cost,description});
 }
}
export const pactCards=Array.from(pactRules.values(),r=>[r.id,r.name,r.description]);

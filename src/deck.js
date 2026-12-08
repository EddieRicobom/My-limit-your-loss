import {catalog,limits} from './spells.js';

export function shuffled(cards){
 const pile=[...cards];
 for(let i=pile.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [pile[i],pile[j]]=[pile[j],pile[i]];
 }
 return pile;
}

function draw(deck,count){
 const hand=[];
 while(hand.length<count){
  if(!deck.pile.length){
   const next=shuffled(deck.cards);
   // Finish the current hand with distinct cards even across a reshuffle.
   deck.pile=next.filter(id=>hand.includes(id)).concat(next.filter(id=>!hand.includes(id)));
  }
  hand.push(deck.pile.pop());
 }
 return hand;
}

export function makeDeck(schools){
 if(new Set(schools).size!==3)throw Error('Escolha três escolas diferentes.');
 const cards=Object.values(catalog).filter(sp=>schools.includes(sp.school)).map(sp=>sp.id);
 if(cards.length<5)throw Error('Deck incompleto.');
 return {spells:{cards,pile:[]},conditions:{cards:limits.map(l=>l[0]),pile:[]}};
}
export function deal(deck){
 return {spells:draw(deck.spells,5),conditions:draw(deck.conditions,6)};
}

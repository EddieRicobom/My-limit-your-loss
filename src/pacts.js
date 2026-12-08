// The last field is the internal strength allowance. Players choose the promise in words.
export const pactCards=[
 ['coin','Cara ou silêncio','Jogue a moeda gigante por uma magia turbinada. Cara libera a magia. Coroa engole o lançamento.',1.8],
 ['half','Tudo ou nada','Acerte o mago rival. Se errar, entregue metade da vida que ainda tiver.',1.9],
 ['fist','Punho solitário','Guarde o cajado e avance com uma manopla gigante. Como voto, você só poderá dar socos.',1.5],
 ['boltOnly','Disciplina do projétil','Abra mão de ondas, selos e socos. Só cartas de projétil podem ser lançadas.',1],
 ['blood','Preço de sangue','Alimente a magia com 8 PV antes do lançamento, mesmo se ela falhar.',1.3],
 ['channel','Não me desconcentra!','Prepare a magia por mais tempo. Se o rival acertar você durante a preparação, ela se desfaz.',1.5],
 ['fracture','Ruptura do vínculo','Uma corrente prende a magia ao seu pulso. Em um choque, a corrente arrebenta e arranca 6 PV.',1.2],
 ['duelist','Briga comprada','Sua magia só pode ferir o rival depois de vencer um choque. Sem duelo, ela passa em branco.',1.8],
 ['fragile','Canhão de vidro','Seu feitiço chega turbinado, mas qualquer choque o estilhaça. A magia rival segue com força total se também não for de vidro.',1.5],
 ['mime','Mestre mandou','Imite o passo secreto do rival. Se ele escolher outra posição ou passar a vez, sua magia falha.',1.9],
 ['noEncore','Não sou papagaio','Mude a escola da magia a cada rodada. Repetir a escola da rodada anterior faz sua magia engasgar. Passar quebra a sequência.',1.1],
 ['potato','Batata quente','Você acende o pavio. Acerte o rival para passar a batata. Quando a rodada acabar, quem estiver segurando perde 10 PV.',1.2]
];
const weights=new Map(pactCards.map(([id,,,weight])=>[id,weight]));
export const pactWeight=id=>weights.get(id)??0;
export const activePacts=ids=>[...new Set(ids??[])].filter(id=>weights.has(id));

export function conflict(ids,form){
 if(ids.includes('boltOnly')&&(ids.includes('fist')||form!=='bolt'))return 'Disciplina exige um projétil';
 if(ids.includes('duelist')&&ids.includes('fragile'))return 'Canhão de vidro não pode vencer o choque de Briga comprada';
 return '';
}

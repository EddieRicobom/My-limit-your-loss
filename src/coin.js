const TAU=Math.PI*2;
const rim=Array.from({length:64},(_,i)=>[Math.cos(TAU*i/64),Math.sin(TAU*i/64)]);

function polygon(ctx,points,fill){
 ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);
 ctx.closePath();ctx.fillStyle=fill;ctx.fill();
}

function stamp(ctx,heads){
 // Draw the minting in the plane of the visible face, in hundredths of the radius.
 const metal=ctx.createLinearGradient(-72,-85,65,90);
 metal.addColorStop(0,'#fff3af');metal.addColorStop(.26,'#eabb5a');
 metal.addColorStop(.56,'#a9672b');metal.addColorStop(.77,'#ebbb62');metal.addColorStop(1,'#80451e');
 ctx.fillStyle=metal;ctx.beginPath();ctx.arc(0,0,100,0,TAU);ctx.fill();
 for(const [r,color,width] of [[96,'#5b341b',2],[92,'#ffdf89',3],[79,'#885322',2]]){
  ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 ctx.fillStyle='#724422';
 for(let i=0;i<40;i++){
  ctx.save();ctx.rotate(i*TAU/40);ctx.fillRect(-1.5,-89,3,5);ctx.restore();
 }
 const relief=points=>{
  polygon(ctx,points,'#643818');
  ctx.save();ctx.translate(-2,-3);polygon(ctx,points,'#ffdb82');ctx.restore();
 };
 if(heads){
  // A right-facing duelist in a winged helmet.
  relief([[-42,29],[-22,17],[-21,4],[-31,-7],[-33,-29],[-22,-47],[0,-51],[18,-42],[25,-23],[25,-14],[34,-2],[25,1],[25,13],[17,19],[7,18],[8,27],[31,36],[-42,36]]);
  polygon(ctx,[[-34,-16],[-49,-44],[-28,-33],[-39,-52],[-12,-40],[2,-39],[21,-26],[24,-19],[-6,-22],[-24,-9]],'#865024');
  polygon(ctx,[[-30,-21],[-44,-40],[-17,-29],[2,-34],[19,-24],[-4,-26]],'#ffe79b');
  ctx.fillStyle='#694020';ctx.fillRect(16,-13,6,3);
 }else{
  relief([[-48,-27],[-27,-13],[-21,-41],[-7,-18],[0,-47],[12,-17],[28,-39],[29,-12],[48,-28],[35,20],[-34,20]]);
  relief([[-35,25],[35,25],[31,35],[-31,35]]);
  for(const x of [-22,0,22])polygon(ctx,[[x,-5],[x+4,2],[x,10],[x-4,2]],'#80511f');
 }
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1);
  for(let i=0;i<5;i++){ctx.save();ctx.rotate((i-2)*.19);polygon(ctx,[[51,20],[58,15],[63,4],[56,9]],'#ffdb85');ctx.restore()}
  ctx.restore();
 }
 ctx.font='bold 15px Georgia';ctx.textAlign='center';ctx.fillStyle='#66401e';ctx.fillText(heads?'CARA':'COROA',0,61);
}

function coin(ctx,x,y,r,angle,yaw,tilt){
 ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
 const ax=Math.cos(angle),bx=Math.sin(angle),ay=Math.cos(yaw),by=Math.sin(yaw);
 // Orthographic projection of an extruded disc rotated on two axes. z orders the milled edge.
 function project(u,v,w){
  const depth=v*bx+w*ax;
  return [(u*ay+depth*by)*r,(v*ax-w*bx)*r,depth*ay-u*by];
 }
 const front=rim.map(([u,v])=>project(u,v,.105));
 const back=rim.map(([u,v])=>project(u,v,-.105));
 const edges=rim.map((_,i)=>{const j=(i+1)%rim.length;return {i,points:[front[i],back[i],back[j],front[j]],z:front[i][2]+back[j][2]}});
 for(const {i,points} of edges.sort((a,b)=>a.z-b.z)){
  polygon(ctx,points,['#834b23','#d5a954','#f6d07b','#9b642e'][i%4]);
 }
 const heads=ax>=0,side=heads?1:-1,origin=project(0,0,.105*side);
 const px=project(1,0,.105*side),py=project(0,side,.105*side);
 if(Math.abs(ax)>.009){
  ctx.transform((px[0]-origin[0])/100,(px[1]-origin[1])/100,(py[0]-origin[0])/100,(py[1]-origin[1])/100,origin[0],origin[1]);
  stamp(ctx,heads);
 }
 ctx.restore();
}

export class CoinToss{
 constructor(events,reduced=false){this.events=events;this.reduced=reduced;this.elapsed=0;this.landing=reduced?0:1.14;this.duration=this.landing+(reduced?.7:.83)}
 advance(dt){this.elapsed=Math.min(this.duration,this.elapsed+dt);return this.elapsed>=this.duration}
 draw(ctx,player){
  const {width:w,height:h}=ctx.canvas;
  const p=this.reduced?1:Math.min(1,this.elapsed/this.landing), landed=p===1;
  ctx.save();
  ctx.fillStyle='rgba(13,12,21,.55)';ctx.fillRect(0,0,w,h);
  for(const {i,failed} of this.events){
   const solo=this.events.length===1, dest=w*(solo?.5:i===0?.29:.71);
   const radius=Math.min(h*.225,w*(solo?.22:.145));
   const eased=1-(1-p)**2,arc=4*p*(1-p);
   const x=dest+(w*(i===0?.28:.72)-dest)*(1-eased);
   const y=h*(.48+.18*(1-eased)-.18*arc);
   ctx.fillStyle='rgba(5,8,14,.45)';ctx.beginPath();ctx.ellipse(x,h*.71,radius*(.75-.32*arc),radius*.10,0,0,TAU);ctx.fill();
   const rotation=(failed?5:6)*Math.PI*eased;
   coin(ctx,x,y,radius*(.56+.44*eased),rotation,.20+.22*Math.sin(p*TAU),-.10+.28*(1-eased));
   ctx.textAlign='center';ctx.lineJoin='round';
   const text=(label,font,y,color)=>{
    ctx.font=font;ctx.strokeStyle='#1b1520';ctx.lineWidth=5;ctx.strokeText(label,dest,y);
    ctx.fillStyle=color;ctx.fillText(label,dest,y);
   };
   text(player(i),'bold '+Math.round(h*.049)+'px monospace',h*.79,'#fff0c9');
   text(landed?(failed?'COROA · SILÊNCIO':'CARA · MAGIA LIBERADA'):'Cara ou silêncio','bold '+Math.round(h*(solo?.062:.050))+'px Georgia',h*.88,landed&&failed?'#ffb5ab':'#ffe28e');
  }
  ctx.restore();
 }
}

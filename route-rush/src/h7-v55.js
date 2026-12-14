/* ===================== v5.5: diversions ===================== */
// A road on the route can be closed (an accident or emergency works) just past a junction.
// The GPS then sends the bus down a side street at that junction, and the route carries on from there.
function boardTex(lines,bg,fg){const[c,g]=canvas(512,256);g.fillStyle=bg;g.fillRect(0,0,512,256);g.strokeStyle=fg;g.lineWidth=14;g.strokeRect(10,10,492,236);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
  lines.forEach((l,i)=>{const y=128+(i-(lines.length-1)/2)*92;if(l==='←'||l==='→'){const d=l==='→'?1:-1;g.beginPath();g.moveTo(256+d*120,y);g.lineTo(256+d*50,y-40);g.lineTo(256+d*50,y-16);g.lineTo(256-d*120,y-16);g.lineTo(256-d*120,y+16);g.lineTo(256+d*50,y+16);g.lineTo(256+d*50,y+40);g.closePath();g.fill();return}g.font='900 '+(l.length>9?62:84)+'px '+FONT;g.fillText(l,256,128+(i-(lines.length-1)/2)*92)});const t=new T.CanvasTexture(c);t.anisotropy=4;return t}
const DIVTEX={};
function divBlock(L,b){
  const I=b.inter;
  if(MODE!=='drive'||LV.cycle||LV.lesson||L.kind!=='route'||!I||I.turn||L.closedAt||b.stops.length||Math.random()>.05)return;
  if(L===BUS.leg&&I.c<BUS.s+150)return;
  const dirs=[-1,1].filter(d=>I.side[d]);if(!dirs.length)return;const dir=pick(dirs),why=Math.random()<.5?'accident':'works';
  // the closure: barriers across every lane, a sign, and what is behind it
  const cs=I.c+CROSSW/2+22;L.closedAt=cs;I.div=why;
  const g=new T.Group();g.position.set(0,0,-cs);
  for(let x=-6.2;x<=6.3;x+=1.55){for(let k=0;k<3;k++)mk(G.box,k%2?v52m.stripeW:v52m.stripeR,.5,.3,.06,x-.5+k*.5,.85,0,g,1);for(const dx of [-.7,.7])mk(G.box,M.dark,.06,.9,.06,x+dx,.45,0,g);mk(CONE,M.orange,.2,.7,.2,x,.35,-1.2,g,1)}
  const key=why;if(!DIVTEX[key])DIVTEX[key]=std({map:boardTex(why==='accident'?['ROAD CLOSED','ACCIDENT']:['ROAD CLOSED','WORKS'],'#ffffff','#c1121f'),roughness:.6});
  const sp=mk(G.vplane,DIVTEX[key],2.6,1.3,1,0,1.9,.05,g);for(const dx of [-1.1,1.1])mk(G.cyl8,M.pole,.05,2.6,.05,dx,1.3,-.02,g);
  const lamp=std({color:'#5a3a00',emissive:'#ffb000',emissiveIntensity:2});for(const x of [-5.4,0,5.4])mk(G.sph,lamp,.12,.12,.12,x,1.12,0,g);
  L.g.add(g);b.objs.push(g);
  for(let lane=0;lane<4;lane++){const gg=lane?new T.Group():g;if(lane)L.g.add(gg);L.agents.push({L,kind:'works',lane,tl:lane,x:LANES[lane],s:cs,v:0,v0:0,dir:1,len:1.4,w:3.5,stat:true,m:{g:gg,inner:gg,tails:[],hz:[]},flash:lane?{emissiveIntensity:0}:lamp,closure:true})}
  if(why==='accident'){const a=addAgent(L,'sedan',2,cs+9,{stat:true,acc:true}),c2=addAgent(L,'hatch',3,cs+13,{stat:true,acc:true});if(a)a.m.inner.rotation.y=.6;if(c2)c2.m.inner.rotation.y=-.4;
    const am=addAgent(L,'van',1,cs+11,{stat:true,acc:true});if(am){am.m.inner.traverse(m=>{if(m.userData.slot==='paint')m.material=paint('#f4f4f4')});for(const x of [-.5,.5])mk(G.box,x<0?v52m.blue:v52m.red,.35,.12,.25,x,am.m.h||2.3,0,am.m.inner)}}
  else addWorks(L,2,cs+12);
  // clear traffic that was already past the junction
  L.agents=L.agents.filter(A=>{if(!A.stat&&A.s>I.c+CROSSW/2){removeAgent(A);return false}return true});
  // yellow diversion signs before the junction
  const dkey='div'+dir;if(!DIVTEX[dkey])DIVTEX[dkey]=std({map:boardTex(['DIVERSION',dir>0?'→':'←'],'#ffd23f','#111111'),roughness:.6});
  for(const back of [45,110]){const s=I.c-CROSSW/2-back,sg=new T.Group();sg.position.set(7.4,0,-s);mk(G.cyl8,M.pole,.05,2.4,.05,0,1.2,0,sg,1);mk(G.vplane,DIVTEX[dkey],1.5,.75,1,0,2.3,.04,sg);L.g.add(sg);b.objs.push(sg)}
  // the GPS: turn here, and the road ahead ends at the closure
  I.turn=dir;L.turnInter=I;L.kind='filler';promote(I.side[dir]);
}
{const mb=moreBlock;moreBlock=function(L,b){mb(L,b);divBlock(L,b)}}
// no new traffic in the closed part of the road
{const aa=addAgent;addAgent=function(L,kind,lane,s,o){if(!o&&L.closedAt&&s>divGuard(L))return null;return aa(L,kind,lane,s,o)}}
function divGuard(L){const I=L.inters.find(I=>I.div);return I?I.c+CROSSW/2-2:Infinity}
// missing the diversion: the road is shut, so the GPS keeps asking you to go back
{const cm=checkMissedTurn;checkMissedTurn=function(){const L=BUS.leg,I=L.turnInter;
  if(L.closedAt&&I&&I.div&&I.turn&&BUS.s>I.c+CURB+1.5&&Math.abs(BUS.x)<CURB){if(RUN.t>(RUN.divSaid||0)){RUN.divSaid=RUN.t+7;say('The road is closed! Reverse back to the junction and follow the diversion','bad');SFX.buzz()}return}
  cm()}}
function divStep(dt){
  const ch=routeChain(4);for(const c of ch)if(c.I&&c.I.div&&!c.I.divSaid){const d=(c.L===BUS.leg?c.I.c-BUS.s:Infinity);if(d<260){c.I.divSaid=1;say('Road closed ahead ('+(c.I.div==='accident'?'accident':'emergency works')+'): follow the diversion '+(c.I.turn>0?'right':'left'),'warn');SFX.chime();tlAdd('ev','Diversion: road closed')}}
  // cars stuck at a closure give up and turn round
  for(const L of W.legs)if(L.closedAt)for(const A of L.agents){if(A.stat||A.kind==='works')continue;if(A.dir>0&&A.s>L.closedAt-45&&A.s<L.closedAt&&A.v<.3){A.cw=(A.cw||0)+dt;if(A.cw>5)A.kill=true}else if(A.s>L.closedAt+2&&!A.acc)A.kill=true}
}
{const ms=moreStep;moreStep=function(dt){ms(dt);if(MODE==='drive')divStep(dt)}}

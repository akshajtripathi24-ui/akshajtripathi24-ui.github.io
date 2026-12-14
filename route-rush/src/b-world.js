/* ===== world: a street network made of legs (straight roads), junctions and side streets =====
   Each leg has its own frame: x to the right, s forward (local z = -s). Legs meet at junctions;
   every junction has a real side street to the left and right, which stays a short dead end
   until the bus turns into it. */
let LV=LEVELS[0];
const W={legs:[],stops:[],stopN:0,ended:false,names:[],since:0,legN:0};
const world=new T.Group();scene.add(world);
const groundMat=std({color:'#4d5155',roughness:.95});
const groundPlane=mk(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),groundMat,2400,1,2400,0,-.03,0,scene,0,1);
const zebraTex=(()=>{const[c,g]=canvas(512,64);g.clearRect(0,0,512,64);g.fillStyle='#efede4';for(let i=0;i<11;i++)g.fillRect(14+i*45,0,26,64);return tex(c,1)})();
const zebraMat=new T.MeshStandardMaterial({map:zebraTex,transparent:true,roughness:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});zebraMat.userData.ro=1;
const tactileMat=std({color:'#d9b44a',roughness:.8});
function signTex(name){const[c,g]=canvas(256,160);g.fillStyle='#ffffff';g.fillRect(0,0,256,160);g.fillStyle='#1f5fa8';g.fillRect(0,0,256,56);
  g.fillStyle='#fff';g.font='900 34px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('BUS STOP',128,30);
  g.fillStyle='#12202a';let fs=36;g.font='800 '+fs+'px '+FONT;while(g.measureText(name).width>236&&fs>18){fs-=2;g.font='800 '+fs+'px '+FONT}g.fillText(name,128,108);return tex(c,1)}
const limitMats={};
function limitMat(l){if(!limitMats[l]){const[c,g]=canvas(128,128);g.fillStyle='#fff';g.beginPath();g.arc(64,64,62,0,7);g.fill();g.strokeStyle='#d62828';g.lineWidth=14;g.beginPath();g.arc(64,64,54,0,7);g.stroke();
  g.fillStyle='#111';g.font='900 50px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(String(l),64,68);limitMats[l]=new T.MeshStandardMaterial({map:tex(c,1),transparent:true,roughness:.5})}return limitMats[l]}
const STREETW=['Oak','Elm','Mill','Church','King','Queen','Bridge','Station','Park','High','Victoria','Albert','Market','Castle','Hill','North','South','West','Garden','Chapel','Water','Rose','Cedar','Pine','Union','Grove','Dock','Abbey','Forge','Willow','Ash','Lime','Copper','Silver','Orchard','Meadow','Harbour','College','Granary','Tannery'];
const STREETS=['Street','Road','Avenue','Lane','Way','Row','Boulevard','Terrace','Walk','Parade'];
function streetName(){return pick(STREETW)+' '+pick(STREETS)}

/* ---- leg frames ---- */
function newLeg(ox,oz,h,kind,parent,pI,side){
  const g=new T.Group();g.position.set(ox,0,oz);g.rotation.y=h;world.add(g);
  const L={id:W.legN++,ox,oz,h,co:Math.cos(h),si:Math.sin(h),g,blocks:[],inters:[],agents:[],cursor:0,blockN:0,jN:0,kind,parent,pI,side,cap:[],capped:false,capS:Infinity,minS:-Infinity,turnAt:Infinity,turnDir:0,turnInter:null,name:streetName()};
  W.legs.push(L);return L}
function toW(L,x,s,out){const wx=L.ox+x*L.co-s*L.si,wz=L.oz-x*L.si-s*L.co;if(out){out.x=wx;out.z=wz;return out}return [wx,wz]}
function toL(L,wx,wz,out){const dx=wx-L.ox,dz=wz-L.oz,x=dx*L.co-dz*L.si,s=-(dx*L.si+dz*L.co);if(out){out.x=x;out.s=s;return out}return [x,s]}
function angN(a){while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a}

/* ---- tree prototypes ---- */
function lumpy(seed){const g=new T.SphereGeometry(1,12,9),p=g.attributes.position,o=[seed*1.3,seed*2.1,seed*.7];
  for(let i=0;i<p.count;i++){_p3.fromBufferAttribute(p,i);const n=Math.sin(_p3.x*3.1+o[0])*Math.sin(_p3.y*2.7+o[1])*Math.sin(_p3.z*3.3+o[2])+.5*Math.sin(_p3.x*7+_p3.z*5+o[1]);_p3.multiplyScalar(1+.14*n);p.setXYZ(i,_p3.x,_p3.y,_p3.z)}
  g.computeVertexNormals();return g}
function makeTree(i,bare){const r=seeded(100+i+(bare?50:0)),tp=[],lp=[],h=2.7+r()*1;
  tp.push([G.taper,mx(0,h/2,0,.16,h,.16)]);
  const nb=bare?7:3;for(let b=0;b<nb;b++){const a=r()*6.28,l=(bare?1.4:.9)+r()*.7;tp.push([G.taper,mx(Math.sin(a)*l*.3,h-.3+l*.38+(bare?r()*1.4:0),Math.cos(a)*l*.3,.05,l,.05,a,.7)])}
  if(!bare){const n=5+(r()*3|0);for(let k=0;k<n;k++){const a=k/n*6.28+r(),rad=k?.85+r()*.5:0,s=1.05+r()*.55;lp.push([lumpy(i*7+k),mx(Math.cos(a)*rad,h+.9+r()*1.1+(k?0:.6),Math.sin(a)*rad,s,s*.85,s)])}}
  const trunk=mergeParts(tp.map(p=>[p[0],p[1],null])),out={trunk,leaf:null,h};
  if(lp.length){const leaf=mergeParts(lp.map(p=>[p[0],p[1],null])),P=leaf.attributes.position,C=new Float32Array(P.count*3);let y0=1e9,y1=-1e9;
    for(let j=0;j<P.count;j++){const y=P.getY(j);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    for(let j=0;j<P.count;j++){const v=.5+.55*(P.getY(j)-y0)/(y1-y0);C[j*3]=C[j*3+1]=C[j*3+2]=v}
    leaf.setAttribute('color',new T.BufferAttribute(C,3));out.leaf=leaf}
  return out}
const TREES=[0,1,2,3].map(i=>makeTree(i)),BARE=[0,1].map(i=>makeTree(i,true));

function clearWorld(startStop=0){
  for(const L of W.legs.slice())killLeg(L);
  Object.assign(W,{legs:[],stops:[],stopN:startStop,ended:false,since:LV.cycle?1:(RUN.every||2)-1});
  W.names=STOPNAMES.slice().sort(()=>Math.random()-.5);
  groundMat.color.set(LV.snow?'#dfe4e8':'#4d5155');
  const root=newLeg(0,0,0,'route',null,null,0);root.cursor=-60;root.minS=-58;root.routeOff=0;
  const p=nextPlan();root.turnAt=p.n;root.turnDir=p.t;return root;
}
function killObjs(list,parent){for(const o of list){parent.remove(o);disposeMesh(o)}list.length=0}
function killBlock(b){killObjs(b.objs,b.L.g);if(b.inter)b.L.inters=b.L.inters.filter(I=>I!==b.inter);
  if(b.stops.length){W.stops=W.stops.filter(s=>!b.stops.includes(s));const gone=b.stops.filter(s=>s.state==='ahead');
    if(gone.length){for(const s of gone){if(s.terminus)W.ended=false;s.state='gone'}const rem=W.stops.filter(s=>s.state==='ahead'||s.state==='serving'),top=rem.length?Math.max(...rem.map(s=>s.idx)):-1,g=Math.min(...gone.map(s=>s.idx));if(g>top)W.stopN=Math.min(W.stopN,g)}}}
function killLeg(L){for(const b of L.blocks)killBlock(b);L.blocks=[];killObjs(L.cap,L.g);removeLegAgents(L);world.remove(L.g);W.legs=W.legs.filter(x=>x!==L)}
function add(L,b,o){L.g.add(o);b.objs.push(o);return o}

/* ---- the route plan: how many junctions to pass on each road before turning ---- */
function nextPlan(){
  if(LV.cycle)return {n:2+(Math.random()*3|0),t:Math.random()<.5?1:-1};
  const p=RUN.plan&&RUN.plan[RUN.planK];if(p){RUN.planK++;return p}
  return {n:Infinity,t:0};
}
function promote(L){ // a side street becomes part of the route
  if(L.capped){killObjs(L.cap,L.g);L.capped=false;L.capS=Infinity}
  L.kind='route';L.routeOff=L.parent?(L.parent.routeOff||0)+L.pI.c:0;const p=nextPlan();L.turnAt=L.jN+p.n;L.turnDir=p.t;L.turnInter=null;
}
function demote(L){ // a road the bus is not taking any more: its unreached stops go, and it gets a dead end
  if(L.kind==='route'||L.kind==='filler'){L.kind='side';
    const gone=W.stops.filter(s=>s.L===L&&s.state==='ahead');
    if(gone.length){W.stops=W.stops.filter(s=>!gone.includes(s));for(const s of gone){if(s.terminus)W.ended=false;s.state='gone'}W.stopN=W.stops.length?Math.max(...W.stops.map(s=>s.idx))+1:RUN.stopBase||0}
    if(!L.capped)capLeg(L,L.cursor-CROSSW/2);
    for(const I of L.inters)if(I.turn){const o=I.side[I.turn];if(o&&o!==BUS.leg)demote(o)}
  }
}

/* ---- generation ---- */
function genAll(maxN=99){
  let n=0;
  for(const L of W.legs.slice()){
    if(L.capped||!(L.kind==='route'||L===BUS.leg))continue;
    const base=L===BUS.leg?BUS.s:-Math.hypot(BUS.wx-L.ox,BUS.wz-L.oz);
    while(!L.capped&&L.cursor<base+330&&n<maxN){genBlock(L);n++}
  }
  return n;
}
function trimWorld(){
  for(const L of W.legs.slice()){
    L.blocks=L.blocks.filter(b=>{const d=Math.hypot(b.cx-BUS.wx,b.cz-BUS.wz),behind=L===BUS.leg&&b.s1<BUS.s-150;
      if(d>(L.kind==='route'||L.kind==='filler'?720:400)||(behind&&d>160)){killBlock(b);return false}return true});
    if(!L.blocks.length&&L!==BUS.leg)killLeg(L);
  }
}
function overlapKill(L,box){
  for(const O of W.legs){if(O===L||O===L.parent)continue;
    O.blocks=O.blocks.filter(b=>{if(b.box[0]>box[1]||b.box[1]<box[0]||b.box[2]>box[3]||b.box[3]<box[2])return true;
      if(Math.hypot(b.cx-BUS.wx,b.cz-BUS.wz)<80||b.inter&&b.inter.div&&O===BUS.leg)return true;killBlock(b);return false});
    if(O.capped&&O.cap.length){const [cx,cz]=toW(O,0,O.capS+8);if(cx>box[0]-10&&cx<box[1]+10&&cz>box[2]-10&&cz<box[3]+10)killObjs(O.cap,O.g)}
  }
}
function genBlock(L){
  const B=new Batch(),b={L,s0:0,s1:0,objs:[],inter:null,stops:[],cx:0,cz:0,box:null};
  const sideFirst=!!L.parent&&L.blockN===0,rootFirst=!L.parent&&L.blockN===0;
  let s0,len;
  if(rootFirst){s0=L.cursor;len=rnd(170,200)}
  else if(sideFirst){s0=CROSSW/2;len=L.kind==='side'?rnd(95,135):rnd(125,185)}
  else{b.inter=makeInter(B,L,b,L.cursor);s0=L.cursor+CROSSW/2;len=rnd(125,190)}
  const s1=s0+len,walk0=sideFirst?BFRONT:s0,bld0=sideFirst?34:s0+(rootFirst?1.2:5.6),zc=-(s0+s1)/2;
  b.s0=s0;b.s1=s1;SOLB=b.solids=[];[b.cx,b.cz]=toW(L,0,(s0+s1)/2);
  {const c=[[-24,bld0],[24,bld0],[-24,s1],[24,s1]].map(p=>toW(L,p[0],p[1]));b.box=[Math.min(...c.map(p=>p[0])),Math.max(...c.map(p=>p[0])),Math.min(...c.map(p=>p[1])),Math.max(...c.map(p=>p[1]))]}
  overlapKill(L,b.box);
  // road, sidewalks, kerbs, drains, manholes, lane arrows
  const rg=B.temp(new T.PlaneGeometry(13.6,len));{const uv=rg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*len/24)}rg.rotateX(-Math.PI/2);
  B.add(rg,M.road,mx(0,0,zc),false);
  const wl=s1-walk0,wz=-(walk0+s1)/2;
  for(const sd of [-1,1]){
    B.add(B.temp(boxUV2(BFRONT-CURB,.16,wl,4,4)),M.walk,mx(sd*(CURB+BFRONT)/2,.08,wz),false);
    B.box(M.curb,.24,.18,wl,sd*(CURB+.12),.085,wz,0,false);
    for(let s=walk0+10;s<s1-6;s+=rnd(26,40))B.box(M.trim,.32,.02,.62,sd*6.52,.012,-s,0,false);
  }
  for(let i=0;i<3;i++)if(Math.random()<.5)B.add(G.cyl,M.metal,mx(LANES[Math.random()*4|0]+rnd(-.5,.5),.008,-rnd(s0+8,s1-8),.36,.02,.36),false);
  if(!rootFirst&&len>60){for(const l of [2,3])B.add(G.plane,M.arrow,mx(LANES[l],.022,-(s1-16),.7,1,2.8),false);
    for(const l of [0,1])B.add(G.plane,M.arrow,mx(LANES[l],.022,-(s0+16),.7,1,2.8,Math.PI),false)}
  // stop on the route
  let stop=null;
  if(L.kind==='route'&&!sideFirst&&!rootFirst&&!W.ended&&W.stopN<LV.stops){
    W.since++;const every=LV.cycle?(Math.random()<.6?1:2):RUN.every||2;
    if(W.since>=every){W.since=0;stop=makeStop(B,L,b,s0)}}
  const rx=b.rx=railPick(L,b,s0,s1,stop);
  // buildings
  for(const sd of [-1,1]){
    let s=bld0;const end=s1-5.6;
    while(s<end-6){let w=rnd(11,24);if(s+w>end)w=end-s;if(rx!=null&&s<rx+7&&s+w>rx-7){if(rx-7-s>=6)w=rx-7-s;else{s=rx+7;continue}}if(w<6)break;
      const d=rnd(12,20);buildingAt(B,sd*(BFRONT+d/2),-(s+w/2),w,d,sd>0?0:Math.PI);
      s+=w+(Math.random()<.22?rnd(1.6,4):.12)}
  }
  // trees, lamps, furniture
  const bare=LV.snow>0;
  for(const sd of [-1,1]){
    for(let s=walk0+6+rnd(0,6);s<s1-8;s+=rnd(13,21)){
      if(stop&&sd>0&&s>stop.s-2&&s<stop.s+26)continue;
      if(rx!=null&&Math.abs(s-rx)<6)continue;
      if(Math.random()<.85*LV.tree)tree(B,sd*9.6,s,bare);
    }
    for(let s=walk0+(sd>0?6:20);s<s1-4;s+=32)if(rx==null||Math.abs(s-rx)>5)lamp(B,L,b,sd,s);
    furniture(B,sd,walk0,s1,stop);
  }
  if(!rootFirst&&!sideFirst){const ls=limitMat(limNum(LV.limit)),s=s0+9;sol(7.3,s,.1,'sign');B.add(G.cyl8,M.pole,mx(7.3,1.3,-s,.04,2.6,.04));B.add(G.disc,ls,mx(7.3,2.45,-s+.03,.36,.36,1),false);B.add(G.disc,M.dark,mx(7.3,2.45,-s-.01,.36,.36,1,Math.PI),false)}
  if((BUSES.find(x=>x.id===PROG.bus)||{}).roof==='trolley')wires(B,s0,s1);
  // parked cars and roadworks (kept clear of stops and junction mouths)
  const avoid=(s,l)=>(rx!=null&&Math.abs(s-rx)<25)||s<s0+(sideFirst?30:28)||s>s1-26||(stop&&s>stop.s-28&&s<stop.s+stop.len+14&&l===3);
  if(!rootFirst){
    const parkS=[];
    for(let s=s0+20;s<s1-26;s+=rnd(24,60))if(Math.random()<LV.parked*.55&&!avoid(s,3)){addParked(L,s);parkS.push(s)}
    // roadworks in the inside lane must not face a parked car in the kerb lane: traffic in both lanes would have to merge into the other and gridlock
    if(L.kind==='route'&&Math.random()<LV.works){const l=Math.random()<.5?2:3,s=rnd(s0+30,s1-40);if(!avoid(s,l)&&!avoid(s+12,l)&&!(l===2&&parkS.some(q=>q>s-50&&q<s+65)))addWorks(L,l,s)}
  }
  B.flush(L.g,b.objs);
  L.blocks.push(b);L.blockN++;L.cursor=s1+CROSSW/2;
  if(L.kind==='side'||(L.kind==='filler'&&L.turnInter&&L.turnInter!==b.inter))capLeg(L,s1);
  moreBlock(L,b);
  if(b.inter&&b.inter.side)for(const sd of [-1,1]){const S=b.inter.side[sd];if(S&&S.blockN===0)genBlock(S)}
  return b;
}
function capLeg(L,s1){ // a row of buildings closing the end of a road the bus is not taking
  L.capped=true;L.capS=s1;const B=new Batch();
  for(const x of [-17,17])buildingAt(B,x,-(s1+1+8),34,16,Math.PI/2,1,true);
  B.box(M.walk,30,.16,2,0,.08,-(s1+1),0,false);B.box(M.curb,13.6,.18,.24,0,.085,-(s1+.1),0,false);
  for(let x=-5;x<=5;x+=2.5){B.box(M.white,.5,.9,.5,x,.45,-(s1-.6));B.box(M.red,.52,.12,.52,x,.7,-(s1-.6))}
  B.flush(L.g,L.cap);
}

function buildingAt(B,cx,cz,w,d,ry,tallMul=1,plain=false){
  const [lo,hi]=LV.tall,style=pick(LV.styles),fm=pick(FBY[style]);
  let h=lo+Math.random()**1.6*(hi-lo)*tallMul;if(style===2)h=Math.max(h,26);
  const pl=4.4,fl=Math.max(2,Math.round((h-pl)/3.5));h=pl+fl*3.5;
  const P=mx(cx,0,cz,1,1,1,ry),L=(geo,mat,m,cast=true,uvr=null)=>B.add(geo,mat,P.clone().multiply(m),cast,null,uvr);
  const Lb=(mat,sx,sy,sz,x,y,z,cast=true,rz=0)=>L(G.box,mat,mx(x,y,z,sx,sy,sz,0,0,rz),cast);
  const g=B.temp(boxUV2(d,h-pl,w,16,14)),du=(Math.random()*4|0)*.25;{const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)+du)}
  L(g,fm,mx(0,pl+(h-pl)/2,0));
  Lb(M.roof,d-.04,.3,w-.04,0,h+.15,0);
  const pc=style===2?M.dark:M.cornice;
  Lb(pc,.3,.9,w,-d/2+.15,h+.45,0);Lb(pc,.3,.9,w,d/2-.15,h+.45,0);Lb(pc,d-.6,.9,.3,0,h+.45,-w/2+.15);Lb(pc,d-.6,.9,.3,0,h+.45,w/2-.15);
  if(style!==2&&style!==3){Lb(M.cornice,.55,.4,w+.2,-d/2-.22,h-.2,0);Lb(M.cornice,.32,.25,w+.1,-d/2-.13,pl+.1,0)}
  const pm=pick(M.plinth);
  Lb(pm,d,pl,w,0,pl/2,0);
  if(style===2){
    L(G.vplane,M.lobby,mx(-d/2-.03,2.1,0,w-1,3.8,1,-Math.PI/2),false);
    const n=Math.max(2,Math.round(w/5));for(let i=0;i<=n;i++)Lb(M.dark,.5,pl,.4,-d/2-.12,pl/2,clamp(-w/2+w*i/n,-w/2+.2,w/2-.2));
  }else{
    const n=Math.max(1,Math.round(w/6.5)),sw=w/n;
    for(let i=0;i<n;i++){const z=-w/2+sw*(i+.5);
      L(G.vplane,M.shop,mx(-d/2-.04,1.85,z,sw-.6,2.95,1,-Math.PI/2),false,shopUV(Math.random()*8|0));
      Lb(pm,.12,.32,sw-.5,-d/2-.06,.16,z,false);
      L(G.vplane,M.sign,mx(-d/2-.07,3.8,z,sw-.7,.62,1,-Math.PI/2),false,signUV(Math.random()*SHOPS.length|0));
      if(Math.random()<.5)Lb(pick(AWN),1.7,.05,sw-.5,-d/2-.85,3.25,z,true,.3);
    }
    for(let i=0;i<=n;i++)Lb(pm,.3,pl-.2,.34,-d/2-.1,(pl-.2)/2,clamp(-w/2+sw*i,-w/2+.17,w/2-.17));
  }
  if(plain)return;
  if((style===3||style===0)&&Math.random()<.35){for(let f=1;f<fl;f++)for(let z=-w/2+2;z<w/2-1.5;z+=4)if(Math.random()<.6){const y=pl+f*3.5;Lb(M.cornice,1.1,.14,2.6,-d/2-.55,y+.05,z);L(G.box,M.shGlass,mx(-d/2-1.08,y+.55,z,.03,.9,2.6),false)}}
  const rn=2+(Math.random()*3|0);for(let i=0;i<rn;i++){const sx=rnd(.9,1.6),sz=rnd(.9,1.6);Lb(M.grey,sx,rnd(.7,1.1),sz,rnd(-d/2+1.5,d/2-1.5),h+.75,rnd(-w/2+1.5,w/2-1.5))}
  if(Math.random()<.5)Lb(pm,rnd(2.4,3.5),2.6,rnd(2.4,3.5),rnd(-d/4,d/4),h+1.6,rnd(-w/4,w/4));
  if((style===1||style===4||style===5)&&Math.random()<.35){const x=rnd(-d/4,d/4),z=rnd(-w/4,w/4);L(G.cyl,M.water,mx(x,h+2.6,z,.95,1.9,.95));L(G.cone,M.water,mx(x,h+3.85,z,1.05,.6,1.05));for(const a of [-1,1])for(const bb of [-1,1])Lb(M.dark,.1,1.6,.1,x+a*.6,h+1.1,z+bb*.6)}
  if(Math.random()<.25)L(G.cyl8,M.pole,mx(rnd(-d/3,d/3),h+3,rnd(-w/3,w/3),.04,5,.04));
  if(Math.random()<.2)for(let i=0;i<3;i++)Lb(M.solar,1.6,.06,2.4,rnd(-d/3,d/3),h+.9,-w/4+i*1.3,true,.35);
}
let SOLB=null; // solid things on the pavement the bus can hit: [x,s,radius,name]
function sol(x,s,r,n){if(SOLB)SOLB.push([x,s,r,n])}
function tree(B,x,s,bare){sol(x,s,.35,'tree');
  const t=bare?pick(BARE):pick(TREES),k=rnd(.85,1.2),m=mx(x,.16,-s,k,k,k,rnd(6.28));
  B.add(t.trunk,M.trunk,m);if(t.leaf)B.add(t.leaf,pick(M.leaf),m);
  B.box(M.trim,1,.02,1,x,.17,-s,0,false);
}
function lamp(B,L,b,sd,s){
  const x=sd*7.45,z=-s;sol(x,s,.22,'lamp post');
  B.add(G.taper,M.pole,mx(x,3.9,z,.09,7.8,.09));B.box(M.pole,.28,.45,.28,x,.38,z);
  B.box(M.pole,1.9,.08,.1,x-sd*.95,7.72,z);
  B.add(rbox(.95,.14,.4,.06),M.dark,mx(x-sd*1.9,7.66,z));
  B.box(M.lampHead,.72,.03,.28,x-sd*1.9,7.58,z,0,false);
  B.add(G.plane,M.pool,mx(sd*5.3,.045,z,15,1,15),false);
  const sp=new T.Sprite(M.glow);sp.position.set(x-sd*1.9,7.45,z);sp.scale.set(2.4,2.4,1);add(L,b,sp);
}
function furniture(B,sd,s0,s1,stop){
  const near=(s)=>stop&&sd>0&&s>stop.s-3&&s<stop.s+stop.len+3;
  for(let s=s0+12+rnd(10);s<s1-10;s+=rnd(30,55)){if(near(s))continue;const x=sd*7.85;sol(x,s,.3,'bin');B.add(G.cyl,M.green,mx(x,.6,-s,.26,.9,.26));B.add(G.cyl,M.dark,mx(x,1.07,-s,.28,.06,.28))}
  for(let s=s0+20+rnd(15);s<s1-15;s+=rnd(45,80)){if(near(s))continue;sol(sd*11.55,s-.6,.45,'bench');sol(sd*11.55,s+.6,.45,'bench');const x=sd*11.55,ry=sd>0?0:Math.PI,P=mx(x,0,-s,1,1,1,ry),Lx=(sx,sy,sz,lx,ly,lz,mat)=>B.add(G.box,mat,P.clone().multiply(mx(lx,ly,lz,sx,sy,sz)));
    Lx(.45,.05,1.8,0,.62,0,M.wood);Lx(.06,.4,1.8,.2,.85,0,M.wood);for(const e of [-.75,.75])Lx(.42,.6,.05,0,.31,e,M.metal)}
  if(Math.random()<.6){const s=rnd(s0+15,s1-15);if(!near(s)){const x=sd*7.3;sol(x,s,.18,'fire hydrant');B.add(G.cyl,M.red,mx(x,.4,-s,.11,.6,.11));B.add(G.sph8,M.red,mx(x,.72,-s,.12,.1,.12));B.add(G.cyl8,M.red,mx(x,.5,-s,.05,.08,.24))}}
  for(const s of [s0+1.5,s0+3,s1-1.5,s1-3])B.add(G.cyl8,M.dark,mx(sd*7.2,.5,-s,.09,.7,.09));
  if(Math.random()<.45){const s=rnd(s0+20,s1-25);if(!near(s)){const x=sd*11.3;sol(x,s+.8,.75,'bike rack');for(let i=0;i<3;i++){const zz=-(s+i*.8);B.add(G.torus,M.dark,mx(x-sd*.6,.55,zz,.33,.33,.33,Math.PI/2));B.add(G.torus,M.dark,mx(x+sd*.6,.55,zz,.33,.33,.33,Math.PI/2));B.box(pick([M.red,M.green,M.dark,M.metal]),1.1,.05,.05,x,.75,zz,0,true,0,0)}}}
  if(Math.random()<.5){const s=rnd(s0+25,s1-25);if(!near(s)){sol(sd*11.6,s,.45,'cabinet');B.box(M.grey,.5,1.2,.8,sd*11.6,.76,-s)}}
  if(Math.random()<.5){const s=rnd(s0+25,s1-25);if(!near(s)){sol(sd*11.4,s,.7,'planter');B.box(M.plinth[2],1.2,.55,1.2,sd*11.4,.43,-s);B.add(G.sph8,M.leaf[1],mx(sd*11.4,.95,-s,.6,.45,.6))}}
}
function wires(B,s0,s1){
  const len=s1-s0+CROSSW,zc=-(s0+s1)/2;
  for(const o of [-.32,.32])B.box(M.wire,.025,.025,len,LANES[3]+o,5.9,zc,0,false);
  for(let s=s0+6;s<s1-4;s+=32)B.box(M.wire,7.45-LANES[3]+.6,.02,.02,(7.45+LANES[3]-.6)/2,6.15,-s,0,false);
}

/* ---- junctions, traffic lights and crossings ---- */
function lightHead(B,x,y,z,face,mats){
  const P=mx(x,y,z,1,1,1,face),Lh=(geo,mat,m)=>B.add(geo,mat,P.clone().multiply(m));
  Lh(rbox(.42,1.2,.3,.06),M.trim,mx(0,0,0));Lh(G.box,M.trim,mx(0,0,-.17,.7,1.45,.03));
  for(let i=0;i<3;i++){Lh(G.cyl,mats[i],mx(0,.37-i*.37,.15,.13,.05,.13,0,Math.PI/2));Lh(G.box,M.trim,mx(0,.5-i*.37,.24,.34,.03,.2))}
}
const lampMats=()=>['#ff2a1a','#ffb000','#2adf6a'].map(col=>std({color:'#1a1a1a',emissive:col,emissiveIntensity:0,roughness:.3}));
function makeInter(B,L,b,c){
  const z=-c,h=CROSSW/2;
  const g=B.temp(new T.PlaneGeometry(13.6,CROSSW));{const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*13.6/8,uv.getY(i)*CROSSW/8)}g.rotateX(-Math.PI/2);
  B.add(g,M.asph,mx(0,0,z),false);
  for(const off of [-1,1])B.add(G.plane,zebraMat,mx(0,.02,-(c+off*(h+1.8)),13.4,1,3.2),false);
  for(const sd of [-1,1])B.add(G.plane,zebraMat,mx(sd*(h+1.8),.02,z,13.4,1,3.2,Math.PI/2),false);
  B.box(M.line,6.4,.01,.45,3.4,.012,-(c-h-4.1),0,false);
  B.box(M.line,6.4,.01,.45,-3.4,.012,-(c+h+4.1),0,false);
  for(const sd of [-1,1])B.box(M.line,.45,.01,6.4,sd*(h+4.1),.012,-(c+sd*3.4),0,false);
  const mats=lampMats(),cm=lampMats();
  const ped=['#ff3b2a','#d9fff0'].map(col=>std({color:'#1a1a1a',emissive:col,emissiveIntensity:0,roughness:.3}));
  for(const sd of [1,-1]){
    // our direction: pole on the near right corner with an overhead arm
    const px=sd*7.7,pz=-(c-sd*(h+3.2)),face=sd>0?0:Math.PI;
    B.add(G.taper,M.pole,mx(px,3.25,pz,.13,6.5,.13));B.box(M.pole,5.6,.14,.14,px-sd*2.8,6.25,pz);
    lightHead(B,sd*3.4,5.5,pz,face,mats);lightHead(B,px,3.1,pz+(sd>0?.16:-.16),face,mats);
    const pf=sd>0?-Math.PI/2:Math.PI/2,P=mx(px-sd*.2,2.45,pz,1,1,1,pf);
    B.add(rbox(.3,.62,.22,.04),M.trim,P.clone().multiply(mx(0,0,0)));
    B.add(G.box,ped[0],P.clone().multiply(mx(0,.14,.115,.2,.2,.02)),false);B.add(G.box,ped[1],P.clone().multiply(mx(0,-.14,.115,.2,.2,.02)),false);
    B.box(M.yellow,.14,.22,.1,px,1.15,pz+(sd>0?.12:-.12));
    // cross direction: a pole on the corner facing traffic coming out of each side street
    const qx=sd*(h+3.2),qz=-(c+sd*7.7),qf=sd>0?-Math.PI/2:Math.PI/2;
    B.add(G.taper,M.pole,mx(qx,1.9,qz,.11,3.8,.11));lightHead(B,qx,3.1,qz,qf,cm);
  }
  const I={L,c,b,mats,cm,ped,off:rnd(0,29),state:'g',cstate:'r',ran:false,turn:0,side:{}};
  L.inters.push(I);L.jN++;
  if(L.kind==='route'&&L.jN===L.turnAt){I.turn=L.turnDir;L.turnInter=I;L.kind='filler'}
  // side streets (generated after this block is flushed)
  for(const sd of [-1,1]){const [ox,oz]=toW(L,0,c),S=newLeg(ox,oz,L.h-sd*Math.PI/2,'side',L,I,sd);I.side[sd]=S}
  if(I.turn)promote(I.side[I.turn]);
  return I;
}
const CYC={g:14,y:3.5,r:11.5};
function lightState(I,t){const p=(t+I.off)%(CYC.g+CYC.y+CYC.r);return p<CYC.g?'g':p<CYC.g+CYC.y?'y':'r'}
function redTime(I,t){return (t+I.off)%(CYC.g+CYC.y+CYC.r)-CYC.g-CYC.y}
function updateLights(t){
  for(const L of W.legs)for(const I of L.inters){const st=lightState(I,t),rt=redTime(I,t);I.state=st;
    I.cstate=st!=='r'?'r':rt<1.5?'r':rt<CYC.r-3.5?'g':rt<CYC.r-1?'y':'r';
    I.mats[0].emissiveIntensity=st==='r'?3:0;I.mats[1].emissiveIntensity=st==='y'?3:0;I.mats[2].emissiveIntensity=st==='g'?3:0;
    I.cm[0].emissiveIntensity=I.cstate==='r'?3:0;I.cm[1].emissiveIntensity=I.cstate==='y'?3:0;I.cm[2].emissiveIntensity=I.cstate==='g'?3:0;
    const walk=st==='r'&&rt<CYC.r-2.5;I.ped[0].emissiveIntensity=walk?0:2.4;I.ped[1].emissiveIntensity=walk?2.4:0;}
}

/* ---- bus stops ---- */
function makeStop(B,L,b,s0){
  const idx=W.stopN++,terminus=!LV.cycle&&idx===LV.stops-1,name=terminus?'Depot terminus':LV.cycle&&idx>0&&idx%8===0?'Depot (refuel)':W.names[idx%W.names.length];
  const st={idx,L,s:s0+12,rpos:(L.routeOff||0)+s0+12,len:21,name,terminus,waiting:[],state:'ahead',due:0,arr:null,req:false,doneMsg:false};
  if(terminus)W.ended=true;
  B.add(G.plane,M.bay,mx(LANES[3],.025,-(st.s+st.len/2),3.1,1,st.len),false);
  B.box(tactileMat,.6,.012,st.len-2,7.3,.166,-(st.s+st.len/2),0,false);
  const zc=-(st.s+8);for(let e=-2.2;e<=2.3;e+=1.1)sol(10.25,st.s+8+e,.8,'bus shelter');sol(9.2,st.s+11,.3,'bin');sol(7.45,st.s+st.len-1,.12,'bus stop sign');
  B.add(G.box,M.shGlass,mx(11.05,1.3,zc,.04,2.2,4.4),false);
  for(const e of [-1,1])B.add(G.box,M.shGlass,mx(10.25,1.3,zc+e*2.2,1.55,2.2,.04),false);
  for(const e of [-1,1]){B.box(M.pole,.08,2.5,.08,11.05,1.25,zc+e*2.25);B.box(M.pole,.08,2.5,.08,9.45,1.25,zc+e*2.25)}
  B.add(rbox(2.3,.1,5,.04),M.dark,mx(10.2,2.55,zc,1,1,1,0,0,.06));
  B.box(M.wood,.45,.05,3.2,10.7,.5,zc);B.box(M.wood,.06,.35,3.2,10.92,.72,zc);for(const e of [-1.4,1.4])B.box(M.metal,.4,.48,.05,10.72,.25,zc+e);
  B.box(M.dark,1.35,1.95,.1,10.25,1.3,zc+2.28);B.add(G.vplane,M.adLit,mx(10.25,1.3,zc+2.34,1.2,1.75,1),false,null,adUV(Math.random()*4|0));
  B.box(M.dark,.06,.5,.36,9.5,1.4,zc-1);
  B.add(G.cyl,M.green,mx(9.2,.55,zc-3,.24,.8,.24));
  const sg=new T.Group();sg.position.set(7.45,0,-(st.s+st.len-1));add(L,b,sg);
  mk(G.cyl8,M.pole,.05,3,.05,0,1.5,0,sg,1);
  const sp=new T.Mesh(new T.PlaneGeometry(1.25,.78),std({map:signTex(name),roughness:.6,side:T.DoubleSide}));sp.geometry.userData.own=1;sp.material.userData.own=1;sp.position.set(0,2.6,0);sg.add(sp);
  if(!terminus){
    const n=1+(Math.random()*(3.4+LV.traffic*2.2)*(isRush(ENV.hour)?1.6:1)|0);let benchN=0;
    for(let i=0;i<n;i++){
      const last=LV.cycle?idx+5:LV.stops-1;
      const dest=Math.min(last,idx+1+(Math.random()**1.4*(last-idx)|0));
      const rr=Math.random(),type=rr<.05?'wheelchair':rr<.09?'pram':rr<.12?'bike':rr<.14?'guide':wpick(LV.mix),Lk=makeLook(type);
      const sit=benchN<2&&!['child','wheelchair','pram','bike','guide'].includes(type)&&Math.random()<.45;
      const m=personMesh(Lk,sit?'sit':'stand');
      if(sit){m.position.set(10.62,.16,zc-.7+benchN*1.2);m.rotation.y=Math.PI/2;benchN++}
      else{m.position.set(rnd(8.1,9.3),.16,-(st.s+3+i*1.05+rnd(0,.4)));m.rotation.y=Math.PI/2+rnd(-.5,.5)}
      add(L,b,m);st.waiting.push({dest,type,look:Lk,fig:m});
    }
  }
  schoolGroup(L,b,st,zc);
  W.stops.push(st);b.stops.push(st);
  return st;
}

/* ===== world: blocks, buildings, intersections, stops ===== */
const LEVELS=[
 {id:1,name:'Old Town Loop',desc:'A gentle morning run through the old town. Light traffic and wide gaps.',hour:8.2,rain:0,traffic:.45,parked:.3,works:0,stops:5,limit:50,sched:6.6,tall:[9,26]},
 {id:2,name:'Riverside Rain',desc:'Midday showers. Wet roads mean longer braking and less grip.',hour:13,rain:1,traffic:.6,parked:.4,works:.15,stops:6,limit:50,sched:6.3,tall:[10,32]},
 {id:3,name:'Downtown Rush Hour',desc:'Heavy traffic, busy junctions and delivery vans parked in your lane.',hour:17.3,rain:0,traffic:1.1,parked:.8,works:.25,stops:7,limit:50,sched:5.6,tall:[18,62]},
 {id:4,name:'Sunset Express',desc:'Express timing at golden hour. A faster limit and a tighter timetable.',hour:18.9,rain:0,traffic:.75,parked:.4,works:.2,stops:7,limit:60,sched:7.6,tall:[12,40]},
 {id:5,name:'Night Owl',desc:'The last bus of the night, in drizzle, with roadworks on the route.',hour:23.2,rain:.6,traffic:.55,parked:.5,works:.45,stops:8,limit:50,sched:6.5,tall:[12,46]}];
const ENDLESS={id:0,name:'Endless shift',desc:'Drive until the bus is wrecked or five stops are missed. Day turns to night as you go.',hour:9,rain:0,traffic:.8,parked:.5,works:.25,stops:Infinity,limit:50,sched:6.5,tall:[10,48],cycle:true};
const STOPNAMES=['Maple Avenue','Harbour Street','Library','Market Square','Elm Road','Riverside','City Hall','Station Road','Park Lane','Museum','General Hospital','Oak Street','Victoria Bridge','Cathedral','College','Mill Lane','Bakers Row','Old Town Gate','Clock Tower','Fish Market','Theatre','Kings Parade','Canal Walk','Rose Gardens','Union Square','Hill Street','Sports Centre','Ferry Terminal'];
const SHIRTS=['#3d5a80','#c8553d','#2a9d8f','#e9c46a','#6d597a','#264653','#b56576','#8d99ae','#f4a261','#5e6472','#9c6644','#1d3557'];
const SKINS=['#f1c7a5','#d9a27c','#a86f4c','#7a4a2f','#f5d6bf','#c68f6a'];
let LV=LEVELS[0];
const W={blocks:[],inters:[],stops:[],cursor:0,blockN:0,stopN:0,names:[],ended:false};
const world=new T.Group();scene.add(world);
const groundPlane=mk(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),std({color:'#55595d',roughness:.95}),900,1,900,0,-.02,0,scene,0,1);
const zebraTex=(()=>{const[c,g]=canvas(512,64);g.clearRect(0,0,512,64);g.fillStyle='#efede4';for(let i=0;i<11;i++)g.fillRect(14+i*45,0,26,64);return tex(c,1)})();
const zebraMat=new T.MeshStandardMaterial({map:zebraTex,transparent:true,roughness:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});

function person(shirt,skin,parent){
  const g=new T.Group();
  mk(G.box,M.dark,.34,.86,.22,0,.43,0,g,1);
  mk(G.box,new T.MeshStandardMaterial({color:shirt,roughness:.9}),.46,.62,.26,0,1.16,0,g,1);
  mk(G.sph,new T.MeshStandardMaterial({color:skin,roughness:.8}),.13,.15,.13,0,1.62,0,g,1);
  mk(G.sph,M.plastic,.135,.08,.135,0,1.71,0,g);
  if(parent)parent.add(g);return g;
}
function signTex(name){const[c,g]=canvas(256,160);g.fillStyle='#ffffff';g.fillRect(0,0,256,160);g.fillStyle='#1f5fa8';g.fillRect(0,0,256,56);
  g.fillStyle='#fff';g.font='900 34px Overpass,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('BUS STOP',128,30);
  g.fillStyle='#12202a';let fs=36;g.font='800 '+fs+'px Overpass,sans-serif';while(g.measureText(name).width>236&&fs>18){fs-=2;g.font='800 '+fs+'px Overpass,sans-serif'}g.fillText(name,128,108);return tex(c,1)}

function clearWorld(startStop=0){
  for(const b of W.blocks)killBlock(b);
  W.blocks=[];W.inters=[];W.stops=[];W.blockN=0;W.stopN=startStop;W.ended=false;W.cursor=-60;
  W.names=STOPNAMES.slice().sort(()=>Math.random()-.5);
}
function killBlock(b){for(const o of b.objs){world.remove(o);o.traverse(m=>{if(m.isMesh&&m.geometry.userData.own)m.geometry.dispose()})}b.objs.length=0}
function add(b,o){world.add(o);b.objs.push(o);return o}

function genAhead(s){while(W.cursor<s)genBlock();
  while(W.blocks.length&&W.blocks[0].s1<s-450-120){const b=W.blocks.shift();killBlock(b)}
}
function trimBehind(s){while(W.blocks.length>1&&W.blocks[0].s1<s-110){killBlock(W.blocks.shift())}
  W.inters=W.inters.filter(i=>i.c>s-120);}

function genBlock(){
  const first=W.blockN===0,c=W.cursor;
  const b={s0:0,s1:0,objs:[]};
  if(!first)makeInter(b,c);
  const s0=first?c:c+CROSSW/2,len=first?rnd(170,200):rnd(125,195),s1=s0+len;
  b.s0=s0;b.s1=s1;
  // road + sidewalks
  const rg=new T.PlaneGeometry(13.6,len);rg.userData.own=1;{const uv=rg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*len/12)}rg.rotateX(-Math.PI/2);
  add(b,mk(rg,M.road,1,1,1,0,0,-(s0+s1)/2,null,0,1));
  for(const sd of [-1,1]){
    const wg=boxUV(BFRONT-CURB,.16,len,4);wg.userData.own=1;
    add(b,mk(wg,M.walk,1,1,1,sd*(CURB+BFRONT)/2,.08,-(s0+s1)/2,null,0,1));
    add(b,mk(G.box,M.curb,.22,.17,len,sd*(CURB+.11),.085,-(s0+s1)/2,null,0,1));
  }
  // stop?
  let stop=null;
  if(!first&&!W.ended&&W.stopN<LV.stops&&(LV.stops===Infinity?(W.blockN%2===1||Math.random()<.3):W.blockN%2===1))stop=makeStop(b,s0);
  // buildings
  for(const sd of [-1,1]){
    let s=s0+1.2;
    while(s<s1-6){
      let w=rnd(11,24);if(s+w>s1-1.2)w=s1-1.2-s;if(w<6)break;
      building(b,sd,s,w);
      s+=w+(Math.random()<.25?rnd(1.5,4):.15);
    }
  }
  // trees and lamps
  for(const sd of [-1,1]){
    for(let s=s0+8+rnd(0,6);s<s1-8;s+=rnd(13,21)){
      if(stop&&sd>0&&s>stop.s-2&&s<stop.s+26)continue;
      if(Math.random()<.78)tree(b,sd*9.6,s);
    }
    for(let s=s0+(sd>0?6:20);s<s1-4;s+=32)lamp(b,sd,s);
  }
  // parked cars and roadworks (kept clear of stops and junction mouths)
  const avoid=(s,l)=>s<s0+16||s>s1-26||(stop&&s>stop.s-28&&s<stop.s+stop.len+14&&l===3);
  if(!first){
    for(let s=s0+20;s<s1-26;s+=rnd(24,60))if(Math.random()<LV.parked*.55&&!avoid(s,3))addParked(s);
    if(Math.random()<LV.works){const l=Math.random()<.5?2:3,s=rnd(s0+30,s1-40);if(!avoid(s,l)&&!avoid(s+12,l))addWorks(l,s)}
  }
  W.blocks.push(b);W.blockN++;W.cursor=s1+CROSSW/2;
}

function building(b,sd,s,w){
  const [lo,hi]=LV.tall,h=lo+Math.random()**1.6*(hi-lo),d=rnd(12,20);
  const f=pick(facadeMats),hh=f.s===2?Math.max(h,24):h;
  const g=boxUV(d,hh,w,28);g.userData.own=1;
  const m=new T.Mesh(g,[f.m,f.m,M.roof,M.roof,f.m,f.m]);
  m.position.set(sd*(BFRONT+d/2),hh/2,-(s+w/2));m.castShadow=true;m.receiveShadow=true;add(b,m);
  if(f.s!==2&&Math.random()<.75){
    add(b,mk(G.box,M.store,.25,3.3,w-1.4,sd*(BFRONT-.1),1.75,-(s+w/2)));
    const aw=mk(G.box,pick(AWN),1.7,.1,w-1.2,sd*(BFRONT-.85),3.75,-(s+w/2),null,1);aw.rotation.z=sd*.28;add(b,aw);
  }
  if(hh>20&&Math.random()<.6)add(b,mk(G.box,M.dark,d*.3,1.6,w*.3,sd*(BFRONT+d/2),hh+.8,-(s+w/2),null,1));
}
function tree(b,x,s){
  const g=new T.Group();g.position.set(x,0,-s);const k=rnd(.85,1.25);
  mk(G.cyl,M.trunk,.16*k,3*k,.16*k,0,1.5*k,0,g,1);
  const lm=pick(M.leaf);
  mk(G.sph,lm,1.7*k,1.5*k,1.7*k,0,3.9*k,0,g,1);mk(G.sph,lm,1.2*k,1.1*k,1.2*k,.7*k,3.3*k,.4*k,g,1);mk(G.sph,lm,1.1*k,1*k,1.1*k,-.6*k,4.6*k,-.3*k,g,1);
  add(b,g);
}
function lamp(b,sd,s){
  const g=new T.Group();g.position.set(sd*7.5,0,-s);
  mk(G.cyl,M.pole,.09,7.6,.09,0,3.8,0,g,1);
  mk(G.box,M.pole,1.9,.12,.14,-sd*.9,7.5,0,g,1);
  mk(G.box,M.lampHead,.75,.16,.38,-sd*1.8,7.4,0,g);
  add(b,g);
  add(b,mk(G.plane,M.pool,15,1,15,sd*5.2,.04,-s)).renderOrder=2;
}

/* ---- intersections & traffic lights ---- */
function lightHead(parent,x,y,z,face,mats){
  const h=new T.Group();h.position.set(x,y,z);h.rotation.y=face;parent.add(h);
  mk(G.box,M.plastic,.42,1.18,.3,0,0,0,h,1);
  [0,1,2].forEach(i=>{const l=mk(G.cyl,mats[i],.13,.06,.13,0,.36-i*.36,.16,h);l.rotation.x=Math.PI/2;mk(G.box,M.plastic,.34,.04,.18,0,.5-i*.36,.24,h)});
  return h;
}
function makeInter(b,c){
  const g=new T.PlaneGeometry(220,CROSSW);g.userData.own=1;{const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*220/7,uv.getY(i)*CROSSW/7)}g.rotateX(-Math.PI/2);
  add(b,mk(g,M.asph,1,1,1,0,0,-c,null,0,1));
  for(const off of [-1,1]){add(b,mk(G.plane,zebraMat,13.4,1,3.2,0,.02,-(c+off*(CROSSW/2+1.8)))).renderOrder=1}
  add(b,mk(G.box,M.line,6.4,.01,.45,3.4,.012,-(c-CROSSW/2-4.1)));
  add(b,mk(G.box,M.line,6.4,.01,.45,-3.4,.012,-(c+CROSSW/2+4.1)));
  for(let x=10;x<110;x+=7)for(const sd of [-1,1])add(b,mk(G.box,M.line,3.2,.01,.16,sd*x,.012,-c));
  const mats=['#ff2a1a','#ffb000','#2adf6a'].map(col=>std({color:'#1a1a1a',emissive:col,emissiveIntensity:0,roughness:.3}));
  const pole=new T.Group();add(b,pole);
  for(const sd of [1,-1]){
    const px=sd*7.7,pz=-(c-sd*(CROSSW/2+3.2)),face=sd>0?0:Math.PI;
    mk(G.cyl,M.pole,.13,6.4,.13,px,3.2,pz,pole,1);
    mk(G.box,M.pole,5.6,.16,.16,px-sd*2.8,6.2,pz,pole,1);
    lightHead(pole,sd*3.4,5.45,pz,face,mats);lightHead(pole,px,3.1,pz+(sd>0?.15:-.15),face,mats);
  }
  const I={c,mats,off:rnd(0,29),state:'g',crossSpawn:0,ran:false};
  W.inters.push(I);return I;
}
const CYC={g:14,y:3.5,r:11.5};
function lightState(I,t){const p=(t+I.off)%(CYC.g+CYC.y+CYC.r);return p<CYC.g?'g':p<CYC.g+CYC.y?'y':'r'}
function updateLights(t){
  for(const I of W.inters){const st=lightState(I,t);if(st!==I.state){I.state=st}
    I.mats[0].emissiveIntensity=st==='r'?3:0;I.mats[1].emissiveIntensity=st==='y'?3:0;I.mats[2].emissiveIntensity=st==='g'?3:0;}
}

/* ---- bus stops ---- */
function makeStop(b,s0){
  const idx=W.stopN++,terminus=idx===LV.stops-1,name=terminus?'Depot terminus':W.names[idx%W.names.length];
  const st={idx,s:s0+12,len:21,name,terminus,waiting:[],peds:[],state:'ahead',due:0,arr:null,req:false};
  if(terminus)W.ended=true;
  const bay=mk(G.plane,M.bay,3.1,1,st.len,LANES[3],.025,-(st.s+st.len/2));bay.renderOrder=1;add(b,bay);
  const g=new T.Group();g.position.set(0,0,-(st.s+8));add(b,g);
  mk(G.box,M.shGlass,.06,2.3,4.6,10.9,1.3,0,g);
  mk(G.box,M.dark,2.1,.12,5,10.1,2.5,0,g,1);
  for(const z of [-2.3,2.3]){mk(G.box,M.pole,.08,2.45,.08,10.9,1.23,z,g,1);mk(G.box,M.pole,.08,2.45,.08,9.2,1.23,z,g,1)}
  mk(G.box,std({color:'#6f5137',roughness:.8}),.5,.08,3.2,10.5,.55,0,g,1);
  const ad=std({color:'#ffffff',map:labelTex('Ride the 99',256,128,'#1f5fa8','#ffffff','900 40px Overpass,sans-serif'),emissive:'#ffffff',emissiveIntensity:.15});
  mk(G.box,ad,.1,1.6,1,10.85,1.25,2.9,g,1);
  const sg=new T.Group();sg.position.set(7.4,0,-(st.s+st.len-1));add(b,sg);
  mk(G.cyl,M.pole,.06,2.9,.06,0,1.45,0,sg,1);
  const sp=new T.Mesh(new T.PlaneGeometry(1.25,.78),std({map:signTex(name),roughness:.6,side:T.DoubleSide}));sp.position.set(0,2.55,0);sg.add(sp);
  if(!terminus){
    const n=1+(Math.random()*(LV.id===3?6:4.6)|0);
    for(let i=0;i<n;i++){
      const last=LV.stops===Infinity?idx+5:LV.stops-1;
      const dest=Math.min(last,idx+1+(Math.random()**1.4*(last-idx)|0));
      const p=person(pick(SHIRTS),pick(SKINS));p.position.set(rnd(8.2,9.6),.16,-(st.s+4+i*1.1+rnd(0,.4)));p.rotation.y=-Math.PI/2+rnd(-.5,.5);add(b,p);
      st.waiting.push({dest,fig:p});
    }
  }
  W.stops.push(st);
  return st;
}

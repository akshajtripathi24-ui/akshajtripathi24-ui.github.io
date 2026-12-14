/* ===================== v5.2: world and traffic ===================== */
const MON=new Date().getMonth(); // 0 = January
const V52={wheel:new T.TorusGeometry(.33,.045,6,14),hiVis:'#d7ff2f'};
const v52m={blue:std({color:'#0b2a8a',emissive:'#2b6bff',emissiveIntensity:0}),red:std({color:'#5a0000',emissive:'#ff2020',emissiveIntensity:0}),
  rail:std({color:'#6b6b70',metalness:.8,roughness:.35}),sleeper:std({color:'#4a3b2c',roughness:.9}),stripeR:std({color:'#d62828',roughness:.6}),stripeW:std({color:'#f4f4f4',roughness:.6}),
  busLane:std({color:'#8e2b22',roughness:.85}),box:std({color:'#f2c200',roughness:.7}),trunk:std({color:'#5b4330',roughness:.95}),leafy:std({color:'#3f6b2f',roughness:.9}),
  puddle:std({color:'#1a1d22',roughness:.03,metalness:.9,envMapIntensity:1.4}),ice:std({color:'#dfefff',roughness:.08,metalness:.3,transparent:true,opacity:.75}),
  train:std({color:'#2f5f8f',roughness:.5,metalness:.2}),trainW:std({color:'#9fc7e8',roughness:.15,metalness:.4}),canopy:[ '#e63946','#2a9d8f','#f4a261','#457b9d','#8e44ad'].map(c=>std({color:c,roughness:.8}))};

// ---- cyclists and motorbikes: small vehicles in the kerb lane ----
function twoWheeler(kind){const g=new T.Group(),inner=new T.Group();g.add(inner);const moto=kind==='moto';
  for(const z of [-.55,.55]){const w=new T.Mesh(V52.wheel,M.dark);w.rotation.y=Math.PI/2;w.position.set(0,.33,z);inner.add(w)}
  mk(G.box,moto?paint(pick(['#c0392b','#111','#2e86de','#f1c40f'])):M.metal,.12,moto?.35:.05,moto?1.1:1,0,moto?.55:.62,0,inner);
  const rider=personMesh(makeLook(moto?'adult':pick(['adult','student'])),'sit');rider.scale.setScalar(.95);rider.position.set(0,moto?.05:.18,.25);rider.rotation.y=Math.PI;inner.add(rider);
  if(moto){const hel=mk(G.sph,paint(pick(['#fff','#111','#d00'])),.17,.17,.19,0,1.62,.18,inner)}
  const tl=mk(G.box,M.tail,.1,.06,.03,0,.7,.72,inner);
  return {g,inner,len:1.9,w:.8,h:1.6,tails:[tl],hz:[]}}
{const cm=carModel;carModel=function(kind,col){return kind==='bike'||kind==='moto'?twoWheeler(kind):cm(kind,col)}}
{const kp=kindPick;kindPick=function(){const r=Math.random();if(MODE==='drive'){if(r<.04)return 'bike';if(r<.08)return 'moto';if(r<.1)return 'bin'}return kp()}}
{const aa=addAgent;addAgent=function(L,kind,lane,s,o){
  if(!o&&lane===3&&L.busLanes&&L.busLanes.some(z=>s>z[0]-10&&s<z[1])&&kind!=='bike'&&kind!=='taxi')return null;
  if((kind==='bike'||kind==='bin')&&!o)lane=lane<2?0:3;
  const bin=kind==='bin';const A=aa(L,bin?'truck':kind,lane,s,o);
  if(bin){A.bin=true;A.v0=4;A.slow=true;A.binS=s+20*A.dir;A.m.inner.traverse(m=>{if(m.userData.slot==='paint')m.material=paint('#2e7d32')})}
  if(kind==='bike'){A.v0=rnd(4.2,6);A.v=A.v0;A.slow=true;A.x+=A.dir*.9*(lane===3?1:-1)*(A.dir>0?1:-1)}
  if(kind==='moto'){A.v0*=1.12}
  if(!o&&MODE==='drive'&&isRush(ENV.hour))A.v0*=.72;
  return A}}
{const sp=spawnTraffic;spawnTraffic=function(init){const d=LV.traffic;if(MODE==='drive'&&isRush(ENV.hour))LV.traffic=Math.min(1,d*1.35);try{sp(init)}finally{LV.traffic=d}}}

// taxis that pull over without warning, and bin lorries that stop every few houses
function trafficStep(dt){const L=BUS.leg;if(!L)return;
  for(const A of L.agents){if(A.kind==='works'||A.parked||A.crashed||A.emerg)continue;const ahead=(A.s-BUS.s)*A.dir;
    if(A.kind==='taxi'&&A.dir>0&&A.lane===3&&!A.stat&&!A.taxiDone&&A.s-BUS.s>18&&A.s-BUS.s<70&&Math.random()<dt*.15){A.taxiDone=1;A.stat=true;A.v=0;A.taxiT=rnd(5,9);if(A.s-BUS.s<45)say('A taxi has stopped suddenly ahead!','warn')}
    if(A.taxiT>0){A.taxiT-=dt;if(A.taxiT<=0){A.stat=false;A.v0=rnd(10,13)}}
    if(A.bin&&!A.stat&&(A.s-A.binS)*A.dir>0){A.stat=true;A.v=0;A.binT=rnd(3,5);A.binS=A.s+rnd(18,30)*A.dir;if(Math.abs(A.s-BUS.s)<50&&Math.random()<.3)say('Bin lorry collecting: wait or go round it')}
    if(A.binT>0){A.binT-=dt;if(A.binT<=0)A.stat=false}
    void ahead}}

// ---- world dressing placed on each new block ----
function v52Block(L,b){
  if(MODE==='load'||L.kind==='side')return;
  const clear=(s,pad)=>!b.stops.some(st=>s>st.s-(pad||20)&&s<st.s+st.len+(pad||20))&&!(L.cams||[]).some(c=>Math.abs(c.s-s)<30)&&!L.agents.some(A=>A.kind==='works'&&Math.abs(A.s-s)<40);
  const parkedNear=(s)=>L.agents.some(A=>A.parked&&A.s>s-50&&A.s<s+65);
  // bus lane: the kerb lane painted red, for buses (and bikes and taxis) only
  if(L.kind==='route'&&Math.random()<.3){const a=b.s0+12,z=b.s1-30;if(z-a>40){
    const m=new T.Mesh(G.plane,v52m.busLane);m.scale.set(3.1,1,z-a);m.position.set(LANES[3],.018,-(a+z)/2);add(L,b,m);
    const tx=new T.Mesh(G.plane,std({map:roadWord('BUS LANE'),transparent:true,roughness:.8}));tx.material.userData.own=1;tx.scale.set(2.6,1,5);tx.position.set(LANES[3],.024,-(a+6));add(L,b,tx);
    (L.busLanes||(L.busLanes=[])).push([a,z]);
    L.agents=L.agents.filter(A=>{if(A.parked&&A.s>a-6&&A.s<z+6){removeAgent(A);return false}return true})}}
  // yellow box at the junction
  if(b.inter&&Math.random()<.3){const I=b.inter,g=new T.Group();g.position.set(0,.021,-I.c);
    const w=CURB*2-.4,d=CROSSW-1.6;for(const z of [-d/2,d/2])mk(G.box,v52m.box,w,.01,.14,0,0,z,g);for(const x of [-w/2,w/2])mk(G.box,v52m.box,.14,.01,d,x,0,0,g);
    for(let k=-3;k<=3;k++)for(const r of [.8,-.8]){const q=mk(G.box,v52m.box,.12,.01,d*1.15,k*1.9,0,0,g);q.rotation.y=r}
    add(L,b,g);I.ybox=true}
  // double-parked delivery van with its hazards on
  if(Math.random()<.14){const s=rnd(b.s0+35,b.s1-40);if(clear(s,30)&&!(L.busLanes||[]).some(z=>s>z[0]-10&&s<z[1]+10)){const A=addAgent(L,'van',3,s,{stat:true});if(A)A.dbl=true}}
  // accident: two cars and an ambulance in the inner lane
  if(L.kind==='route'&&Math.random()<.05){const s=rnd(b.s0+40,b.s1-45);if(clear(s,40)&&!parkedNear(s)){
    const c1=addAgent(L,'sedan',2,s,{stat:true,acc:true}),c2=addAgent(L,'hatch',2,s+5.2,{stat:true,acc:true});if(c1)c1.m.inner.rotation.y=.35;if(c2)c2.m.inner.rotation.y=-.25;
    const am=addAgent(L,'van',2,s+13,{stat:true,acc:true,amb:true});if(am){am.m.inner.traverse(m=>{if(m.userData.slot==='paint')m.material=paint('#f4f4f4')});
      for(const x of [-.5,.5]){const l=mk(G.box,x<0?v52m.blue:v52m.red,.35,.12,.25,x,am.m.h||2.3,0,am.m.inner)}am.amb=true}
    const off=personMesh(Object.assign(makeLook('adult'),{shirt:V52.hiVis}),'stand');off.position.set(LANES[2]-1.6,.02,-(s+9));off.rotation.y=Math.PI/2;add(L,b,off);
    (L.incidents||(L.incidents=[])).push({s,said:0})}}
  // fallen tree after a storm
  if(L.kind==='route'&&ENV.rain>.6&&Math.random()<.05){const s=rnd(b.s0+40,b.s1-40);if(clear(s,40)&&!parkedNear(s)){
    const g=new T.Group();g.position.set(LANES[2]+.3,0,-s);const t=mk(G.cyl,v52m.trunk,.28,4.4,.28,0,.3,0,g,1);t.rotation.z=Math.PI/2;t.rotation.y=.25;
    for(let i=0;i<5;i++)mk(G.sph,v52m.leafy,rnd(.8,1.3),rnd(.6,.9),rnd(.8,1.3),rnd(-2,2),rnd(.4,.9),rnd(-1,1),g,1);L.g.add(g);
    L.agents.push({L,kind:'works',lane:2,tl:2,x:LANES[2],s,v:0,v0:0,dir:1,len:3,w:3.4,stat:true,m:{g,inner:g,tails:[],hz:[]},flash:{emissiveIntensity:0},tree:true})}}
  // traffic police with a speed gun
  if(Math.random()<.05){const s=rnd(b.s0+40,b.s1-30);if(clear(s,25)&&!(L.busLanes||[]).some(z=>s>z[0]-10&&s<z[1]+10)){const A=addAgent(L,'sedan',3,s,{stat:true,parked:true});
    if(A){A.x=LANES[3]+.55;place(A);A.m.inner.traverse(m=>{if(m.userData.slot==='paint')m.material=paint('#f2f2f2')});mk(G.box,v52m.blue,1,.12,.3,0,(A.m.h||1.5)+.05,0,A.m.inner);
      const off=personMesh(Object.assign(makeLook('adult'),{shirt:V52.hiVis}),'stand');off.position.set(CURB+1,.16,-(s+3.5));off.rotation.y=Math.PI*.6;add(L,b,off);(L.police||(L.police=[])).push({s,done:0})}}}
  // market stalls on the pavement
  if(Math.random()<(/Market/.test(LV.name||'')?.6:.1)){const sd=Math.random()<.5?1:-1,s0=rnd(b.s0+20,b.s1-40);if(!b.stops.some(st=>s0+24>st.s-4&&s0<st.s+st.len+4)||sd<0)
    for(let i=0;i<3+(Math.random()*2|0);i++){b.stalls=1;const s=s0+i*4.6,g=new T.Group();g.position.set(sd*9.4,.16,-s);
      mk(G.box,M.wood,1.1,.9,3.6,0,.45,0,g,1);for(let k=0;k<4;k++)mk(G.box,paint(pick(['#e63946','#f4a261','#a7c957','#ffb703','#8338ec'])),.8,.22,.7,0,1.0,-1.3+k*.85,g);
      for(const z of [-1.7,1.7])for(const x of [-.5,.5])mk(G.cyl8,M.pole,.03,2.1,.03,x,1.05,z,g);
      mk(G.box,v52m.canopy[(i+(Math.random()*2|0))%5],1.5,.06,3.9,0,2.15,0,g,1);add(L,b,g)}}
  // puddles in the rain, ice patches in the snow
  if(ENV.rain>0&&!ENV.snow)for(let i=0;i<1+(Math.random()*3|0);i++){const s=rnd(b.s0+10,b.s1-10),m=new T.Mesh(G.disc,v52m.puddle);m.rotation.x=-Math.PI/2;m.scale.set(rnd(.8,1.8),rnd(.6,1.4),1);m.position.set(LANES[Math.random()<.6?3:2]+rnd(-1,1),.016,-s);add(L,b,m)}
  if(ENV.snow>0&&Math.random()<.5){const s=rnd(b.s0+15,b.s1-15),x=LANES[Math.random()<.6?3:2]+rnd(-.6,.6),r=rnd(1.4,2.4),m=new T.Mesh(G.disc,v52m.ice);m.rotation.x=-Math.PI/2;m.scale.set(r,r*rnd(1.2,2),1);m.position.set(x,.017,-s);add(L,b,m);(L.ice||(L.ice=[])).push({s,x,r:r*1.3})}
  // pigeons at the stop
  for(const st of b.stops)if(Math.random()<.6){st.birds=[];for(let i=0;i<3+(Math.random()*4|0);i++){const p=mk(G.sph,pick([M.grey,M.dark,M.metal]),.13,.11,.2,rnd(7.4,8.6),.27,-(st.s+rnd(1,st.len-1)),L.g);p.rotation.y=rnd(6);b.objs.push(p);st.birds.push({m:p,v:null})}}
  if(b.rx!=null)railBlock(L,b,b.rx);
  // seasonal decorations
  seasonBlock(L,b);
}
{const mb=moreBlock;moreBlock=function(L,b){mb(L,b);v52Block(L,b)}}
function roadWord(t){const[c,g]=canvas(256,512);g.fillStyle='#fff';g.font='900 92px '+FONT;g.textAlign='center';g.save();g.translate(128,256);g.rotate(0);
  const w=t.split(' ');w.forEach((x,i)=>{g.save();g.scale(1,2.2);g.fillText(x,0,-50+i*90/1);g.restore()});g.restore();const tx=new T.CanvasTexture(c);tx.anisotropy=4;return tx}

// ---- seasons: lights in December, pumpkins in October, bunting in summer ----
const seasonPts=(()=>{const[c,g]=canvas(64,64);const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
  return new T.PointsMaterial({size:.16,map:new T.CanvasTexture(c),vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:true})})();
const wireMat=new T.LineBasicMaterial({color:'#1a1a1a'});
function bulbs(L,b,pos,col,step){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  const p=new T.Points(g,seasonPts);p.geometry.userData.own=1;add(L,b,p);
  for(let i=0;i<pos.length/3;i+=step){const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(pos.slice(i*3,(i+step)*3),3));const l=new T.Line(lg,wireMat);l.geometry.userData.own=1;add(L,b,l)}}
function seasonBlock(L,b){
  if(MON===11||MON===0){const pos=[],col=[],cs=[[1,.2,.2],[1,.85,.2],[.2,1,.4],[.3,.6,1]];
    for(let s=b.s0+18;s<b.s1-10;s+=32)for(let i=0;i<=24;i++){const k=i/24,x=-CURB-1+k*(2*CURB+2),y=6.2-Math.sin(k*Math.PI)*.9;pos.push(x,y,-s);col.push(...cs[i%4])}
    bulbs(L,b,pos,col,25);
    if(!b.stalls&&Math.random()<.25){const t=new T.Group();t.position.set(Math.random()<.5?9.6:-9.6,.16,-rnd(b.s0+20,b.s1-20));
      for(let i=0;i<3;i++){const c=new T.Mesh(CONE,M.green||v52m.leafy);c.scale.set(1.2-i*.3,1.3,1.2-i*.3);c.position.y=.9+i*.8;t.add(c)}
      mk(G.sph,v52m.box,.18,.18,.18,0,3.2,0,t);add(L,b,t)}}
  else if(MON===9){for(let i=0;i<3;i++){const p=mk(G.sph,paint('#e67e22'),.28,.22,.28,(Math.random()<.5?1:-1)*rnd(10.6,11.4),.38,-rnd(b.s0+8,b.s1-8),L.g);b.objs.push(p)}}
  else if(MON>=5&&MON<=7){const pos=[],col=[],cs=[[1,.25,.25],[1,1,1],[.2,.4,1],[1,.8,.1]];
    for(let s=b.s0+30;s<b.s1-10;s+=48)for(let i=0;i<=30;i++){const k=i/30;pos.push(-CURB-1+k*(2*CURB+2),5.6-Math.sin(k*Math.PI)*.7,-s);col.push(...cs[i%4])}
    bulbs(L,b,pos,col,31)}
}

// ---- level crossings: a railway across the street ----
function railPick(L,b,s0,s1,stop){if(MODE!=='drive'||L.kind!=='route'||s1-s0<120||Math.random()>.07)return null;const s=(s0+s1)/2+rnd(-15,15);if(stop&&s>stop.s-30&&s<stop.s+stop.len+30)return null;return s}
function railBlock(L,b,s){
  const g=new T.Group();g.position.set(0,0,-s);
  for(const z of [-.72,.72])mk(G.box,v52m.rail,240,.08,.08,0,.05,z,g);
  for(let x=-30;x<=30;x+=.9)mk(G.box,v52m.sleeper,.25,.04,2.3,x,.02,0,g);
  const arms=[],lamps=[];
  for(const sd of [-1,1]){const px=sd*(CURB+.6),pz=sd*4.2;
    mk(G.cyl8,M.pole,.08,2.4,.08,px,1.2,pz,g,1);const lr=mk(G.box,v52m.red,.18,.18,.06,px-.15*sd,2.25,pz-.05*sd,g),lr2=mk(G.box,v52m.red,.18,.18,.06,px+.15*sd,2.25,pz-.05*sd,g);lamps.push(lr,lr2);
    const piv=new T.Group();piv.position.set(px,1.05,pz);piv.rotation.z=Math.PI/2*(sd>0?-1:1);g.add(piv);for(let k=0;k<6;k++)mk(G.box,k%2?v52m.stripeR:v52m.stripeW,1.1,.12,.08,-sd*(k*1.1+.55),0,0,piv);arms.push(piv);
    const sign=mk(G.box,v52m.stripeW,.9,.15,.04,px,2.6,pz,g);sign.rotation.z=.6;const s2=mk(G.box,v52m.stripeW,.9,.15,.04,px,2.6,pz,g);s2.rotation.z=-.6}
  const tr=new T.Group();tr.visible=false;g.add(tr);
  for(let c=0;c<4;c++){const car=new T.Group();car.position.x=c*17;tr.add(car);mk(G.box,v52m.train,16.4,3.2,2.9,0,1.9,0,car,1);mk(G.box,v52m.trainW,15,.8,2.95,0,2.6,0,car);mk(G.box,M.dark,16,.5,2.4,0,.4,0,car)}
  add(L,b,g);const X={L,s,arms,lamps,tr,state:'open',t:0,gates:[],pend:true};(L.rails||(L.rails=[])).push(X);return X}
function railStep(dt){
  for(const L of W.legs)for(const X of L.rails||[]){
    const d=L===BUS.leg?X.s-(BUS.s+BUS.spec.L/2):1e9;
    if(X.state==='open'&&X.pend&&d>25&&d<110&&Math.random()<dt*.9){X.pend=false;if(Math.random()<.7){X.state='warn';X.t=0;say('Level crossing ahead: lights are flashing','warn')}}
    if(X.state==='open'){for(const a of X.arms)a.rotation.z=lerp(a.rotation.z,Math.PI/2*(a.position.x>0?-1:1),.05);for(const l of X.lamps)l.material.emissiveIntensity=0;continue}
    X.t+=dt;const fl=((X.t*2.2)|0)%2;X.lamps.forEach((l,i)=>l.material.emissiveIntensity=(i%2)===fl?3:0);
    if(X.t>.2&&X.t<.3&&!X.gates.length)for(const [lane,off] of [[2,-5.5],[3,-5.5],[0,5.5],[1,5.5]])X.gates.push(addAgent(L,'sedan',lane,X.s+off,{stat:true}));
    for(const G0 of X.gates)if(G0){G0.m.g.visible=false;G0.len=1;G0.w=2.6;G0.kind='works';G0.flash={emissiveIntensity:0}}
    if(X.state==='warn'){if(((X.t*4)|0)!==((X.t*4-dt*4)|0)&&X.t<6)tone(fl?740:620,.12,'square',.03);
      if(X.t>6){X.state='train';X.t=0;X.tr.visible=true;X.tr.position.x=-150;tone(220,1.2,'sawtooth',.05)}}
    if(X.state==='train'){X.tr.position.x+=dt*34;if(X.t%1<dt)burst(.6,.08,400,'lowpass');if(X.tr.position.x>150){X.tr.visible=false;X.state='lift';X.t=0}}
    if(X.state==='lift'&&X.t>2){X.state='open';for(const G0 of X.gates)if(G0)G0.kill=true;X.gates=[]}
    // arms: down while closed
    const down=X.state==='train'||(X.state==='warn'&&X.t>3)||(X.state==='lift'&&X.t<1.5);for(const a of X.arms){const tgt=down?0:Math.PI/2*(a.position.x>0?-1:1);a.rotation.z+=(tgt-a.rotation.z)*Math.min(1,dt*2)}
    if(L===BUS.leg&&X.state!=='open'&&down){const f=BUS.s+BUS.spec.L/2;if(!X.fined&&f>X.s-1&&f<X.s+3){X.fined=1;fine(100,'You drove onto a closed level crossing')}}
  }}

// ---- rules: yellow boxes, bus priority lights, traffic police, ice ----
function ruleStep52(dt){const L=BUS.leg;if(!L)return;
  for(const I of L.inters){const inBox=I.ybox&&Math.abs(BUS.s-I.c)<CROSSW/2+2&&BUS.v<.3;
    if(inBox&&I.state!=='g'){I.yT=(I.yT||0)+dt;if(I.yT>2.5&&!I.yFined){I.yFined=1;fine(30,'Stopped in a yellow box junction')}}else if(!inBox)I.yT=0;
    // bus priority: a red light ahead turns green sooner for a bus in the kerb lane
    const dist=I.c-CROSSW/2-(BUS.s+BUS.spec.L/2);
    if(I.state==='r'&&dist>5&&dist<45&&BUS.x>LANES[3]-1.2&&!I.prio){const rt=redTime(I,RUN.t);I.prio=1;if(rt<CYC.r-4){I.off+=(CYC.r-3)-rt;say('Bus priority: the light will change for you','good')}}
    if(I.state==='g')I.prio=0}
  for(const P of L.police||[]){if(P.done)continue;if(BUS.s>P.s&&BUS.s<P.s+20){P.done=1;const kmh=BUS.v*3.6;if(kmh>limNum(LV.limit)+8){fine(40,'Traffic police: '+Math.round(spd(BUS.v))+' '+spdU()+' in a '+limTxt(LV.limit)+' zone')}else say('The traffic officer waves you on','good')}}
  RUN.iceT-=dt;for(const p of L.ice||[])if(Math.abs(BUS.s-p.s)<p.r+BUS.spec.L/2&&Math.abs(BUS.x-p.x)<p.r+1){if(RUN.iceT<=0&&!RUN.iceSaid){RUN.iceSaid=1;say('Ice! The tyres slip. Gentle on the brakes','warn')}RUN.iceT=.4}
  for(const P of L.incidents||[])if(!P.said&&P.s-BUS.s<120&&P.s>BUS.s){P.said=1;say('Accident ahead: pass in the kerb lane','warn');SFX.honk&&0}
}
{const tk=tyreK;tyreK=function(){return tk()*(RUN.iceT>0?.45:1)}}

// ---- weather and sky: thunder, glare, birds, leaves, billboards ----
const FLOCK=(()=>{const g=new T.Group(),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.5,.05,.18,0,0,.3, 0,0,0,.5,.05,.18,0,0,.3],3));geo.computeVertexNormals();
  const mat=new T.MeshBasicMaterial({color:'#20242a',side:T.DoubleSide});const birds=[];for(let i=0;i<9;i++){const m=new T.Mesh(geo,mat);m.position.set((i%3)*1.6-(i/3|0)*.8,(i/3|0)*.6,(i/3|0)*1.4);m.scale.setScalar(1.3);g.add(m);birds.push(m)}
  g.visible=false;scene.add(g);return {g,birds,t:0,dir:new T.Vector3()}})();
const LEAVES=(()=>{const n=140,pos=new Float32Array(n*3),col=new Float32Array(n*3),autumn=MON>=8&&MON<=10;
  for(let i=0;i<n;i++){pos[i*3]=rnd(-25,25);pos[i*3+1]=rnd(0,6);pos[i*3+2]=rnd(-25,25);const c=autumn?pick([[.8,.4,.1],[.7,.25,.05],[.9,.65,.15],[.5,.3,.15]]):pick([[.9,.9,.88],[.75,.75,.72],[.85,.8,.6]]);col.set(c,i*3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));
  const p=new T.Points(g,new T.PointsMaterial({size:autumn?.16:.1,vertexColors:true}));p.frustumCulled=false;scene.add(p);return {p,n,autumn}})();
function frame52(dt){
  if(MODE!=='drive'&&MODE!=='photo'){LEAVES.p.visible=false;FLOCK.g.visible=false;glareEl.style.opacity=0;return}
  // thunderstorm
  if(ENV.rain>=.85&&!ENV.snow){RUN.thT=(RUN.thT===undefined?rnd(8,20):RUN.thT)-dt;if(RUN.thT<=0){RUN.thT=rnd(14,35);RUN.ltn={t:0,base:hemi.intensity,boom:rnd(.8,2.6),done:0};if(!RUN.stormSaid){RUN.stormSaid=1;say('Thunderstorm! Take it slowly','warn')}}}
  if(RUN.ltn){const l=RUN.ltn;l.t+=dt;const k=(l.t<.12||(l.t>.22&&l.t<.3))?1:0;hemi.intensity=l.base+k*2.6;
    if(l.t>l.boom&&!l.done){l.done=1;burst(2.4,.5,140,'lowpass');burst(1.2,.3,90,'lowpass',.3);vib&&vib([60,40,120])}
    if(l.t>l.boom+.1&&l.t>.35){hemi.intensity=l.base;RUN.ltn=null}}
  // sun glare at sunrise and sunset
  {const h=ENV.hour,low=(h>6.4&&h<8.6)||(h>16.8&&h<19.4),over=Math.max(ENV.rain,ENV.snow,ENV.fog);let a=0;
    if(low&&over<.3&&sun.userData.dir){const d=sun.userData.dir,f=new T.Vector3();cam.getWorldDirection(f);const dot=f.x*d.x+f.z*d.z/Math.hypot(d.x,d.z)*Math.hypot(d.x,d.z);
      const fd=new T.Vector3(f.x,0,f.z).normalize(),sd=new T.Vector3(d.x,0,d.z).normalize();a=clamp((fd.dot(sd)-.7)/.3,0,1)*.75;void dot;
      if(a>.05){const p=cam.position.clone().addScaledVector(d,200).project(cam);glareEl.style.setProperty('--gx',((p.x+1)/2*100)+'%');glareEl.style.setProperty('--gy',((1-p.y)/2*100)+'%')}}
    RUN.glare=lerp(RUN.glare||0,a,Math.min(1,dt*2));glareEl.style.opacity=RUN.glare.toFixed(3);if(RUN.glare>.5&&!RUN.glareSaid){RUN.glareSaid=1;say('Low sun: the glare makes it hard to see')}}
  // birds
  {const F=FLOCK;F.t-=dt;if(!F.g.visible&&F.t<=0&&ENV.night<.5&&!ENV.rain){F.g.visible=true;F.life=14;const a=rnd(6);F.dir.set(Math.cos(a),0,Math.sin(a));F.g.position.set(BUS.wx-F.dir.x*90,rnd(18,30),BUS.wz-F.dir.z*90);F.g.rotation.y=Math.atan2(-F.dir.x,-F.dir.z)}
    if(F.g.visible){F.life-=dt;F.g.position.addScaledVector(F.dir,dt*13);const fl=Math.sin(RUN.t*14);for(const b of F.birds)b.scale.y=1.3*(.4+.6*Math.abs(fl));if(F.life<=0){F.g.visible=false;F.t=rnd(25,60)}}}
  // pigeons fly off when the bus arrives
  {const st=nextStop();if(st&&st.birds&&st.L===BUS.leg&&st.s-BUS.s<30)for(const b of st.birds){if(!b.v){b.v=new T.Vector3(rnd(.5,2),rnd(3,5),rnd(-2,2))}}
    for(const s of W.stops)if(s.birds)for(const b of s.birds)if(b.v&&b.m.visible){b.m.position.addScaledVector(b.v,dt);b.m.scale.y=.5+Math.abs(Math.sin(RUN.t*20))*.5;if(b.m.position.y>14)b.m.visible=false}}
  // leaves or litter blowing about
  {const P=LEAVES,a=P.p.geometry.attributes.position,arr=a.array,wind=ENV.rain?2.4:1.2;P.p.visible=!ENV.snow&&settingsGfx()!=='low';
    if(P.p.visible){for(let i=0;i<P.n;i++){let x=arr[i*3],y=arr[i*3+1],z=arr[i*3+2];x+=wind*dt*(.6+((i*37)%10)/10);y-=dt*(P.autumn?.5:.2)*((i%3)+1)*.4;z+=Math.sin(RUN.t+i)*dt*.6;
      const dx=x-BUS.wx,dz=z-BUS.wz;if(y<.05){y=.05;x-=wind*dt*.8}
      if(Math.abs(dx)>25||Math.abs(dz)>25||(y<=.05&&Math.random()<dt*.05)){x=BUS.wx+rnd(-25,25);z=BUS.wz+rnd(-25,25);y=P.autumn?rnd(2,7):rnd(.05,1.5)}
      arr[i*3]=x;arr[i*3+1]=y;arr[i*3+2]=z}a.needsUpdate=true}}
  // billboards change every few seconds
  RUN.adT=(RUN.adT||0)-dt;if(RUN.adT<=0){RUN.adT=9;const m=M.adLit.map;if(m){m.wrapS=T.RepeatWrapping;m.offset.x=(m.offset.x+.25)%1;m.needsUpdate=true}}
  seasonPts.opacity=.35+.65*ENV.night;
  // flashing lights on the ambulance at an accident
  const fl=((RUN.t*3)|0)%2;v52m.blue.emissiveIntensity=fl?3:.2;v52m.red.emissiveIntensity=fl?.2:3;
}
function settingsGfx(){return PROG.gfx||'high'}
const glareEl=(()=>{const d=document.createElement('div');d.id='glare';document.getElementById('hud')?document.getElementById('hud').before(d):document.body.appendChild(d);return d})();
{const ss=setSurface;setSurface=function(){ss();if(ENV.rain>0&&!ENV.snow){M.road.roughness=.14;M.asph.roughness=.14;M.road.envMapIntensity=1.6;M.asph.envMapIntensity=1.6}else{M.road.envMapIntensity=1;M.asph.envMapIntensity=1}M.road.needsUpdate=true}}
function step52(dt){trafficStep(dt);railStep(dt);ruleStep52(dt)}
// pedestrians: umbrellas in the rain, and dog walkers
function pedExtras(fig){
  if(ENV.rain>0&&!ENV.snow&&Math.random()<.65){const u=new T.Group();u.position.y=1.95;const c=new T.Mesh(CONE,paint(pick(['#111','#c0392b','#1f6fb2','#2a9d8f','#8e44ad','#f1c40f'])));c.scale.set(.6,.25,.6);c.position.y=.12;u.add(c);mk(G.cyl8,M.dark,.015,.5,.015,0,-.15,0,u);fig.add(u)}
}

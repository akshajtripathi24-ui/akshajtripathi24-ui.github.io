/* ===== extras: mirrors, wipers, announcements, kneeling, emergency vehicles, upgrades ===== */

/* ---- live mirrors: each frame one of the two side mirrors is drawn from a camera looking back ---- */
const MIR={rt:[0,1].map(()=>new T.WebGLRenderTarget(lowGPU?96:144,lowGPU?256:384)),cam:new T.PerspectiveCamera(32,.36,.3,2500),k:0,mats:null};
MIR.mats=MIR.rt.map(rt=>new T.MeshBasicMaterial({map:rt.texture}));
function fitMirrors(m){if(!m.mirrors)return;m.mirrors.forEach((o,i)=>o.m.material=MIR.mats[i])}
const _mp=new T.Vector3(),_mt=new T.Vector3();
function mirrorFrame(){
  const m=BUS.model;if(!m||!m.mirrors||MODE==='menu')return;
  const near=(MODE==='drive'||MODE==='pause')&&(camMode===1||camMode===2)||(MODE==='garage'&&garIn);
  MIR.f=(MIR.f||0)+1;if(!near&&MIR.f%12>1)return; // seen from outside: refresh now and then
  const i=MIR.k=(MIR.k+1)%2,o=m.mirrors[i];
  m.secs[0].g.updateWorldMatrix(true,false);_mp.copy(o.pos);m.secs[0].g.localToWorld(_mp);
  const bx=Math.sin(BUS.ry),bz=Math.cos(BUS.ry),rx=Math.cos(BUS.ry),rz=-Math.sin(BUS.ry);
  _mt.set(_mp.x+bx*30+rx*o.s*2.2,_mp.y-1.1,_mp.z+bz*30+rz*o.s*2.2);
  MIR.cam.position.copy(_mp);MIR.cam.lookAt(_mt);
  const sa=R.shadowMap.autoUpdate,dv=m.driver&&m.driver.visible;R.shadowMap.autoUpdate=false;if(m.driver)m.driver.visible=true;rain.visible=snow.visible=false;
  R.setRenderTarget(MIR.rt[i]);R.render(scene,MIR.cam);R.setRenderTarget(null);R.shadowMap.autoUpdate=sa;if(m.driver)m.driver.visible=dv;
}

/* ---- wipers: on in rain and snow, faster in heavy rain ---- */
let wipeP=0;
function wiperFrame(dt){
  const m=BUS.model;if(!m||!m.wipers)return;
  const wet=ENV.snow>0?.7:ENV.rain,wm=MODE==='drive'||MODE==='pause'?(BUS.wip===undefined?3:BUS.wip):3;let on=(wm===3?wet>.05:wm>0)&&MODE!=='menu'&&MODE!=='garage';
  if(on)wipeP+=dt*(wm===1?.85:wm===2?1.45:wet>.6?1.4:.85);else if(wipeP%1>.02)wipeP+=dt*1.2;else wipeP=Math.floor(wipeP);
  const ph=wipeP%1,sweep=ph<.6?(1-Math.cos(ph/.6*Math.PI*2))/2:0;
  for(const w of m.wipers)w.rotation.z=1.42-sweep*1.55;
}

/* ---- the next-stop screen inside the bus, and spoken announcements ---- */
function infoFrame(){
  const m=BUS.model;if(!m||!m.info)return;const st=MODE==='drive'||MODE==='pause'?nextStop():null;
  const clock=MODE==='drive'||MODE==='pause'?fmtClock(RUN.clock).slice(0,-3):'';
  const txt=(st?(st.terminus?'Terminus: ':'Next stop: ')+st.name+(st.req?'  •  STOP':''):(LV.cycle?'City Circular':'Route '+LV.route))+'|'+clock;
  if(txt===m.info.txt)return;m.info.txt=txt;
  const g=m.info.g,[a,b]=txt.split('|');g.fillStyle='#07090a';g.fillRect(0,0,512,112);
  g.fillStyle=st&&st.req?'#ff5a3c':'#ffb020';g.font='700 44px '+FONT;g.textBaseline='middle';
  let fs=44;while(fs>20&&g.measureText(a).width>370){fs-=2;g.font='700 '+fs+'px '+FONT}
  g.fillText(a,16,58);g.fillStyle='#ffb020';g.font='600 30px '+FONT;g.textAlign='right';g.fillText(b,500,58);g.textAlign='left';
  m.info.tx.needsUpdate=true;
}
const ANN={last:-1,q:null};
function speak(text){
  if(!PROG.sound||PROG.voice===false||!('speechSynthesis' in window))return;
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.rate=.95;u.pitch=1;u.volume=.9;
    const v=speechSynthesis.getVoices().find(v=>PROG.voiceName&&v.name===PROG.voiceName)||speechSynthesis.getVoices().find(v=>/en[-_]GB/i.test(v.lang))||speechSynthesis.getVoices().find(v=>/^en/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}
}
function announce(dt){
  if(MODE!=='drive')return;const st=nextStop();if(!st)return;
  const key=st.idx+(st.terminus?'T':'');
  if(key!==ANN.last&&BUS.doors<.05&&BUS.v>1){ANN.last=key;SFX.chime();ANN.q={t:.9,text:(st.terminus?'This bus terminates at ':'The next stop is ')+st.name+'.'}}
  if(ANN.q){ANN.q.t-=dt;if(ANN.q.t<=0){speak(ANN.q.text);ANN.q=null}}
}

/* ---- kneeling: lowers the door side so older riders can step on ---- */
function toggleKneel(){
  if(MODE!=='drive')return;
  if(BUS.v>.5&&!BUS.kneelOn){say('Stop the bus before kneeling','bad');return}
  BUS.kneelOn=!BUS.kneelOn;burst(.9,.2,1800,'highpass');tone(90,.6,'sine',.05,.7);
  say(BUS.kneelOn?'Kneeling: the bus is lowered':'Bus raised');
}
function kneelFrame(dt){BUS.kneel=clamp((BUS.kneel||0)+((BUS.kneelOn?1:0)-(BUS.kneel||0)>0?dt*1.2:-dt*1.2),0,1);if(!BUS.kneelOn&&BUS.kneel<.001)BUS.kneel=0}
function onBoarded(w){
  if(w.type!=='senior')return;
  if(w.noKneel){BUS.comfort=Math.max(0,BUS.comfort-3);say('“Lowering the bus would help my knees”','bad')}
  else{RUN.cash+=.3;say('“Thank you for lowering the bus” +$0.30','good')}
}

/* ---- emergency vehicles: an ambulance or police car comes up behind with its siren on ---- */
const EM={sirenO:null,sirenG:null,lfo:0};
const EMK=[{kind:'van',col:'#f6f6f2',band:'#2fa84f',band2:'#f2d21a',name:'ambulance',v:15.5},{kind:'sedan',col:'#f2f4f7',band:'#1d4fd1',band2:'#f2d21a',name:'police car',v:17},{kind:'truck',col:'#c81e1e',band:'#f2f2f2',band2:'#f2d21a',name:'fire engine',v:13.5}];
const LB=[new T.MeshBasicMaterial({color:'#1e5bff',toneMapped:false}),new T.MeshBasicMaterial({color:'#ff2020',toneMapped:false}),new T.MeshBasicMaterial({color:'#20262b'})];
function spawnEmergency(){
  const L=BUS.leg;if(!(L.kind==='route'||L.kind==='filler'))return false;
  const s=BUS.s-115,lo=L.parent?CROSSW/2+6:L.minS+6;if(s<lo)return false;
  if(!laneFree(L,2,s,20,20,null,busBoxIn(L)))return false;
  const E=pick(EMK),A=addAgent(L,E.kind,2,s,{emerg:E,v0:E.v*(LV.limit/50)**.5});A.v=A.v0;
  const m=A.m,h=m.h,len=m.len,w=m.w;
  for(const [y,c] of [[h*.42,E.band],[h*.42-.16,E.band2]])mk(G.box,paint(c),w+.03,.14,len*.92,0,y,0,m.inner);
  const bar=new T.Group();bar.position.set(0,h+.06,-len*(E.kind==='truck'?.38:.1));m.inner.add(bar);
  mk(G.box,LB[2],w*.7,.08,.28,0,0,0,bar);A.lights=[mk(G.box,LB[0],w*.32,.12,.24,-w*.18,.07,0,bar),mk(G.box,LB[E.name==='ambulance'?0:1],w*.32,.12,.24,w*.18,.07,0,bar)];
  A.warned=false;A.blockT=0;
  return true;
}
function emergencyStep(dt){
  if(MODE!=='drive')return;
  RUN.emT=(RUN.emT===undefined?rnd(60,120):RUN.emT)-dt;
  if(RUN.emT<=0){RUN.emT=spawnEmergency()?rnd(130,240):10;if(LV.traffic<.2)RUN.emT+=200}
  let near=1e9;
  for(const L of W.legs)for(const A of L.agents){if(!A.emerg)continue;
    const on=((RUN.t*7)|0)%2;A.lights[0].visible=!!on;A.lights[1].visible=!on;
    const [ax,az]=toW(L,A.x,A.s),d=Math.hypot(ax-BUS.wx,az-BUS.wz);near=Math.min(near,d);
    if(L!==BUS.leg)continue;
    const behind=BUS.s-A.s;
    if(behind>0&&behind<90&&!A.warned){A.warned=true;say('Siren behind you: keep right and let the '+A.emerg.name+' pass','bad')}
    // the bus is in its way: lane 2 (or across both), and it is held up
    const inLane=BUS.x<LANES[3]-1.2&&BUS.x>0;
    if(behind>0&&behind<26&&inLane&&A.v<6){A.blockT+=dt;if(A.blockT>6&&!A.fined){A.fined=true;fine(25,'You blocked the '+A.emerg.name)}}
    if(!A.passed&&A.s>BUS.s+BUS.spec.L/2+4){A.passed=true;if(!A.fined){RUN.cash+=2;say('You made way for the '+A.emerg.name+'  +$2','good')}}
  }
  // siren sound
  if(!AU.c)return;const c=AU.c;
  if(!EM.sirenO){const o=c.createOscillator();o.type='triangle';const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=2400;const g=c.createGain();g.gain.value=0;o.connect(f);f.connect(g);g.connect(AU.out);o.start();EM.sirenO=o;EM.sirenG=g}
  EM.lfo+=dt;const f=near<300?720+260*Math.sin(EM.lfo*2*Math.PI*.32):700;
  EM.sirenO.frequency.setTargetAtTime(f,c.currentTime,.03);EM.sirenG.gain.setTargetAtTime(near<300?.09*Math.pow(1-near/300,1.6):0,c.currentTime,.1);
}
function emergencyOff(){if(EM.sirenG&&AU.c)EM.sirenG.gain.setTargetAtTime(0,AU.c.currentTime,.05)}

/* ---- upgrades bought with career earnings ---- */
const UPGRADES=[
  {k:'brakes',n:'Better brakes',d:'Stop 15% shorter',c:60},
  {k:'engine',n:'Engine tune',d:'12% quicker off the line',c:90},
  {k:'tank',n:'Efficient drive',d:'Uses 25% less fuel or charge',c:70},
  {k:'seats',n:'Comfort suspension',d:'Riders feel bumps and jerks a third less',c:80},
  {k:'machine',n:'Smart ticket machine',d:'Automatic tickets earn the full fare',c:140}];
function renderUpgrades(){
  const up=PROG.up||(PROG.up={}),bank=PROG.bank||0;
  $('upBank').textContent='Bank: $'+bank.toFixed(0);
  $('ups').innerHTML=UPGRADES.map(u=>'<button type="button" class="upg'+(up[u.k]?' own':'')+'" data-k="'+u.k+'"'+(up[u.k]||bank<u.c?' disabled':'')+'><b>'+u.n+'</b><span>'+u.d+'</span><em>'+(up[u.k]?'Fitted ✓':'$'+u.c)+'</em></button>').join('');
  for(const b of $('ups').querySelectorAll('button'))b.onclick=()=>{const u=UPGRADES.find(x=>x.k===b.dataset.k);if(up[u.k]||(PROG.bank||0)<u.c)return;PROG.bank-=u.c;up[u.k]=1;saveProg();SFX.chime();renderUpgrades()};
}

const DET={pv:0,rev:0};
function detailStep(dt){ // air brakes sigh when the bus comes to a halt; reverse beeper
  if(DET.pv>1.5&&BUS.v<.12&&BUS.brk>0)SFX.hiss();DET.pv=BUS.v;
  if(BUS.fdir<0&&BUS.v>.03){DET.rev-=dt;if(DET.rev<=0){DET.rev=.9;SFX.revBeep()}}else DET.rev=0;
}
function extrasStep(dt){moreStep(dt);kneelFrame(dt);emergencyStep(dt);announce(dt);detailStep(dt);limpStep(dt)}
function extrasFrame(dt){if(MODE!=='drive')kneelFrame(dt);wiperFrame(dt);infoFrame();mirrorFrame();debrisFrame(dt);smokeFrame(dt)}

/* ---- crash debris: shards of glass, plastic and paint thrown out from the impact, left lying on the road ---- */
const DEB={list:[],geo:null,mats:null};
function crashDebris(x,y,z,ox,oz,sev,paintM){
  if(!DEB.geo){DEB.geo=[new T.BoxGeometry(.09,.012,.06),new T.BoxGeometry(.16,.02,.07),new T.TetrahedronGeometry(.05)];
    DEB.mats=[new T.MeshStandardMaterial({color:'#bfe3f2',roughness:.05,metalness:.2,transparent:true,opacity:.75}),new T.MeshStandardMaterial({color:'#1b1d20',roughness:.6}),new T.MeshStandardMaterial({color:'#ff7a1a',roughness:.4,emissive:'#401500'})]}
  const n=[6,16,34][sev]*(lowGPU?.5:1);
  for(let i=0;i<n;i++){
    const r=Math.random(),mat=r<.45?DEB.mats[0]:r<.8?(paintM||DEB.mats[1]):r<.9?DEB.mats[2]:DEB.mats[1];
    const m=new T.Mesh(DEB.geo[(Math.random()*3)|0],mat);m.castShadow=false;
    const sp=rnd(1.5,3.5)+sev*1.6,spread=rnd(-.9,.9);
    m.position.set(x+rnd(-.3,.3),y+rnd(-.2,.3),z+rnd(-.3,.3));scene.add(m);
    DEB.list.push({m,vx:(ox+spread*oz)*sp+(-Math.sin(BUS.ry)*BUS.v*BUS.fdir*.5),vz:(oz-spread*ox)*sp+(-Math.cos(BUS.ry)*BUS.v*BUS.fdir*.5),vy:rnd(1,3.5)+sev,
      sx:rnd(-12,12),sz:rnd(-12,12),t:0,rest:false})}
  while(DEB.list.length>260){const d=DEB.list.shift();scene.remove(d.m)}
  if(sev===2)for(let i=0;i<6;i++)puff(x,y+.3,z,.9,'#6c6c6c',.5)}
function debrisFrame(dt){
  for(const d of DEB.list){d.t+=dt;if(d.rest)continue;const m=d.m;
    d.vy-=9.8*dt;m.position.x+=d.vx*dt;m.position.y+=d.vy*dt;m.position.z+=d.vz*dt;m.rotation.x+=d.sx*dt;m.rotation.z+=d.sz*dt;
    if(m.position.y<.03){m.position.y=.03;if(Math.abs(d.vy)>1.2){d.vy=-d.vy*.3;d.vx*=.5;d.vz*=.5;d.sx*=.5;d.sz*=.5}else{d.rest=true;m.rotation.x=0;m.rotation.z=0;m.rotation.y=Math.random()*6.28}}}
  // shards stay on the road for a while, then are cleared once far behind
  DEB.list=DEB.list.filter(d=>{const far=Math.hypot(d.m.position.x-BUS.wx,d.m.position.z-BUS.wz)>160||d.t>90;if(far)scene.remove(d.m);return !far})}
function clearDebris(){for(const d of DEB.list)scene.remove(d.m);DEB.list=[];for(const s of SMK.list)scene.remove(s.m);SMK.list=[]}

/* ---- smoke: a puff on hard hits and a steady trail from a damaged engine ---- */
const SMK={list:[],geo:null,t:0};
function puff(x,y,z,size,col,life){
  if(!SMK.geo)SMK.geo=new T.IcosahedronGeometry(1,1);
  const m=new T.Mesh(SMK.geo,new T.MeshBasicMaterial({color:col,transparent:true,opacity:.5,depthWrite:false,fog:true}));
  m.position.set(x+rnd(-.2,.2),y,z+rnd(-.2,.2));m.scale.setScalar(size*.3);scene.add(m);
  SMK.list.push({m,life:life*rnd(2.5,4),t:0,size,vx:rnd(-.3,.3),vz:rnd(-.3,.3)});
  if(SMK.list.length>(lowGPU?30:60)){const s=SMK.list.shift();scene.remove(s.m);s.m.material.dispose()}}
function smokeFrame(dt){
  if(MODE==='drive'&&BUS.cond<30&&BUS.model){SMK.t-=dt;if(SMK.t<=0){SMK.t=BUS.cond<15?.12:.3;
    // most city buses carry the engine at the back
    const S=BUS.spec,eng=S.nose?-S.L/2+.6:S.L/2-.4,x=BUS.wx+Math.sin(BUS.ry)*eng,z=BUS.wz+Math.cos(BUS.ry)*eng;
    puff(x,S.H*.55,z,BUS.cond<15?1.2:.8,BUS.cond<15?'#2e2e2e':'#8a8a8a',.9)}}
  SMK.list=SMK.list.filter(s=>{s.t+=dt;const k=s.t/s.life;if(k>=1){scene.remove(s.m);s.m.material.dispose();return false}
    s.m.position.y+=dt*(.9+k);s.m.position.x+=s.vx*dt;s.m.position.z+=s.vz*dt;s.m.scale.setScalar(s.size*(.3+k*1.4));s.m.material.opacity=.5*(1-k);return true})}

/* ---- limp mode: a badly damaged bus protects its engine ---- */
function limpStep(dt){
  if(RUN.suspendT>0){RUN.suspendT-=dt;if(RUN.suspendT<=0){endRun(false,'Three people were hit on this shift. The depot has suspended you, and the bus was taken off the road.');return}}
  if(BUS.cond<35&&!RUN.limp){RUN.limp=true;say('Engine warning: limp mode, top speed 30 km/h','bad');SFX.buzz()}
  if(BUS.fuel<15&&!RUN.lowFuel&&MODE==='drive'){RUN.lowFuel=true;const f=BUS.spec.fuel;say((f==='Battery'||f==='Overhead wire'?'Battery':f==='Hydrogen'?'Hydrogen':'Fuel')+' low: '+Math.round(BUS.fuel)+'% left','bad');SFX.buzz()}
}

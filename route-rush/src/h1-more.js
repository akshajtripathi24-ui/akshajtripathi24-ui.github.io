/* ===== v4: engine start, wheelchair ramp, saloon lights, speed cameras, passenger reviews ===== */
const ELEC=()=>['Battery','Overhead wire','Hydrogen'].includes(BUS.spec.fuel);
const kh=(key,tap)=>isTouch?tap:key; // name the key on a keyboard, the button on a touch screen
function driveGate(gas,dt){
  gas=cruiseGas(gas);
  RUN.engHint=(RUN.engHint||0)-dt;
  const hint=t=>{if(gas>0&&RUN.engHint<=0){say(t,'bad');RUN.engHint=3}};
  if(BUS.engOn===false){hint(BUS.crank?'The engine is starting…':'Start the engine first: '+kh('press I','tap Start engine'));return 0}
  if(BUS.rampOn||BUS.ramp>.05){hint(BUS.rampOn?'Fold the ramp away before driving ('+kh('B','Ramp')+')':'The ramp is folding away…');return 0}
  return gas}

/* ---- engine ---- */
function startEngine(){
  if(MODE!=='drive'||BUS.crank)return;au();
  if(BUS.engOn){if(BUS.v>.2){say('Stop the bus before switching the engine off');return}BUS.engOn=false;say('Engine off');if(!ELEC())burst(.6,.18,160,'lowpass');return}
  if(BUS.fuel<=0){say('The tank is empty','bad');return}
  BUS.crank=ELEC()?.7:1.35;
  if(ELEC()){tone(523,.16,'sine',.07);tone(659,.16,'sine',.07,1,.2);tone(784,.35,'sine',.07,1,.4)}
  else{for(let i=0;i<5;i++)burst(.2,.13,360,'bandpass',i*.23);tone(48,1.2,'sawtooth',.05,1.5);burst(.5,.22,170,'lowpass',1.2)}
}
function engineStep(dt){
  if(!BUS.crank)return;BUS.crank-=dt;BUS.rpm=ELEC()?0:300+Math.random()*150;
  if(BUS.crank>0)return;BUS.crank=0;BUS.engOn=true;RUN.sweep=1.2;
  say(ELEC()?'Power on: ready to drive':'Engine running','good');
  if(needLight())setTimeout(()=>{if(MODE==='drive'&&!BUS.intOn)say('It is dark: switch on the saloon lights ('+kh('L','More → Lights')+')')},1200);
}

/* ---- wheelchair ramp at the front door ---- */
function toggleRamp(){
  if(MODE!=='drive')return;
  if(!BUS.rampOn){
    if(BUS.v>.1){say('Stop the bus first','bad');return}
    if(!BUS.doorOpen||BUS.doors<.9){say('Open the doors first, then fold out the ramp','bad');return}
    BUS.rampOn=true;say('Ramp folding out')}
  else{if(RUN.boarding&&RUN.boarding.type==='wheelchair'){say('Wait until the wheelchair user is aboard','bad');return}BUS.rampOn=false;say('Ramp folding away')}
  for(let i=0;i<4;i++)tone(1750,.12,'square',.02,1,i*.42);burst(1.5,.05,900,'bandpass');
}
function nextBoarder(c){if(BUS.rearOnly)return null;return c.waiting.find(w=>w.type!=='wheelchair'||BUS.ramp>.97)||null}
function rampWait(c){
  if(BUS.rearOnly&&c.waiting.length){if(!c.frontHint){c.frontHint=1;say('Riders are waiting: open the front door ('+kh('Space','Doors')+')','warn')}return true}
  if(!c.waiting.some(w=>w.type==='wheelchair'))return false;
  if(!c.rampHint&&!BUS.rampOn){c.rampHint=1;say('A wheelchair user is waiting: fold out the ramp ('+kh('B','Ramp')+')','warn');SFX.chime()}
  return true}
function leftWheelchair(c){if(!c.waiting.some(w=>w.type==='wheelchair'))return;RUN.wcFail++;BUS.comfort=Math.max(0,BUS.comfort-8);say('The wheelchair user could not get on. Use the ramp next time.','bad')}
const rampMat=std({color:'#8d969b',roughness:.5,metalness:.6}),rampEdge=std({color:'#f2c230',roughness:.6});
function rampFrame(dt){
  const m=BUS.model;if(!m)return;const S=BUS.spec;
  if(!m.ramp){if(BUS.ramp<.01)return;
    const g=new T.Group(),len=Math.max(.95,(S.fl+.1)*2.4);g.position.set(S.Wd/2+.03,S.fl+.02,-S.L/2+S.doors[0][0]);
    const p=new T.Group();g.add(p);mk(G.box,rampMat,len,.04,.9,len/2,0,0,p);for(const e of [-1,1])mk(G.box,rampEdge,len,.05,.05,len/2,.02,e*.45,p);
    m.g.add(g);m.ramp={g,p,len}}
  const r=m.ramp,k=BUS.ramp;r.g.visible=k>.01;r.p.scale.x=Math.max(.01,k);r.p.rotation.z=-Math.atan2(BUS.spec.fl+.1-(BUS.kneel||0)*.05,r.len)*Math.min(1,k*1.4);
}

/* ---- saloon lights ---- */
function needLight(){return ENV.night>.35||ENV.rain>.6||ENV.fog>.5}
function toggleSaloon(){if(MODE!=='drive')return;BUS.intOn=!BUS.intOn;SFX.tick();tone(2400,.04,'square',.015);say(BUS.intOn?'Saloon lights on':'Saloon lights off')}
function saloonFrame(){
  const k=clamp((ENV.night-.25)/.6,0,1),on=BUS.intOn!==false;
  M.intLight.emissiveIntensity=on?.7+k*1.6:.03;
  for(const m of [M.intWall,M.ceil,M.floor])m.emissiveIntensity=on?k*.32:0;
  M.personIn.emissiveIntensity=on?k*.45:0;
}
function darkStep(dt){
  if(needLight()&&!BUS.intOn&&BUS.riders.length&&BUS.engOn){RUN.darkT+=dt;
    if(RUN.darkT>10){BUS.comfort=Math.max(0,BUS.comfort-.7*dt);if(!RUN.darkSaid){RUN.darkSaid=1;say('Riders: "It\'s so dark in here! Lights, please." ('+kh('L','More → Lights')+')','bad')}}}
  else{RUN.darkSaid=0;if(BUS.intOn)RUN.darkT=Math.max(0,RUN.darkT-dt)}
}

/* ---- speed cameras: a warning sign, then a yellow camera on a pole ---- */
const camSignTex=(()=>{const[c,g]=canvas(128,192);g.fillStyle='#fff';g.fillRect(0,0,128,192);g.strokeStyle='#111';g.lineWidth=5;g.strokeRect(5,5,118,182);
  g.fillStyle='#111';g.fillRect(30,40,52,32);g.beginPath();g.arc(56,56,9,0,7);g.fillStyle='#fff';g.fill();g.fillStyle='#111';g.fillRect(82,48,16,16);g.fillRect(48,72,10,40);
  g.font='900 21px '+FONT;g.textAlign='center';g.fillText('SPEED',64,140);g.fillText('CAMERAS',64,166);return tex(c,1)})();
const camSignMat=std({map:camSignTex,roughness:.6}),camBoxMat=std({color:'#f2c230',roughness:.45}),camLensMat=std({color:'#0d0f10',roughness:.1,metalness:.5});
function moreBlock(L,b){
  if(MODE!=='load')bumpBlock(L,b);
  if(!b.inter||L.kind==='side'||MODE==='load')return;
  if(Math.random()>.16)return;
  const s=rnd(b.s0+60,b.s1-28);if(s<b.s0+50)return;
  if(b.stops.some(st=>s>st.s-25&&s<st.s+st.len+25))return;
  const g=new T.Group();g.position.set(CURB+1.05,0,-s);
  mk(G.cyl8,M.pole,.07,3.3,.07,0,1.65,0,g,1);mk(G.box,camBoxMat,.42,.62,.75,0,3.05,0,g,1);mk(G.box,camLensMat,.3,.24,.06,0,3.1,.39,g);
  for(const y of [3.4,2.7])mk(G.box,M.pole,.46,.04,.79,0,y,0,g);
  add(L,b,g);b.solids&&b.solids.push([CURB+1.05,s,.15,'speed camera']);
  const sg=new T.Group();sg.position.set(7.3,0,-(s-48));mk(G.cyl8,M.pole,.04,2.6,.04,0,1.3,0,sg,1);mk(G.box,camSignMat,.6,.9,.02,0,2.25,.02,sg);add(L,b,sg);b.solids&&b.solids.push([7.3,s-48,.1,'sign']);
  (L.cams||(L.cams=[])).push({s,b});
}
function cameraStep(){
  const L=BUS.leg;if(!L)return;const front=BUS.s+BUS.spec.L/2*Math.cos(BUS.yaw),p=RUN.camPrev;
  if(L.cams&&BUS.fdir>0){
    for(const c of L.cams){
      if(!c.warned&&c.s-front<130&&c.s-front>20){c.warned=1;say('Speed camera ahead: limit '+spd(LV.limit/3.6)+' '+spdU())}
      if(p&&p.L===L&&p.f<c.s&&front>=c.s){const kmh=BUS.v*3.6;
        if(kmh>LV.limit+4){flash();RUN.camFines++;fine(30,'Speed camera: '+spd(BUS.v)+' '+spdU()+' in a '+spd(LV.limit/3.6)+' zone')}}}}
  RUN.camPrev={L,f:front};
}
function flash(){const f=$('flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go');tone(3200,.05,'square',.02)}
// speed units (km/h now, mph from the settings in 4.1)
function spdU(){return PROG.mph?'mph':'km/h'}
function spd(ms){return Math.round(ms*(PROG.mph?2.23694:3.6))}

/* ---- the More panel on touch screens ---- */
function toggleMore(force){const p=$('moreP');p.hidden=force===undefined?!p.hidden:!force;$('tMore').classList.toggle('on',!p.hidden)}

/* ---- per-run reset, frame and step hooks ---- */
function moreReset(lv,menu){RUN.camPrev=null;toggleMore(false);if(BUS.model)BUS.model.ramp=null}
function moreStep(dt){step41(dt);step5(dt);step51(dt);step52(dt);step53(dt);step54(dt);BUS.ramp=clamp((BUS.ramp||0)+clamp((BUS.rampOn?1:0)-(BUS.ramp||0),-dt*.8,dt*.8),0,1);engineStep(dt);darkStep(dt);cameraStep()}
function moreFrame(dt){rampFrame(dt);saloonFrame();frame41(dt);frame5(dt);frame52(dt);frame54(dt)}
const mhc={};
function mput(k,v,fn){if(mhc[k]!==v){mhc[k]=v;fn(v)}}
function moreHud(dt){
  if(RUN.sweep>0){RUN.sweep-=dt;const f=Math.sin(Math.PI*clamp(1-RUN.sweep/1.2,0,1));
    $('nSpd').setAttribute('transform','rotate('+(-135+270*f).toFixed(1)+' 180 72)');$('nTach').setAttribute('transform','rotate('+(-135+225*f).toFixed(1)+' 66 74)')}
  mput('eng',BUS.engOn===false?(BUS.crank?'crank':'off'):BUS.pbrake&&!RUN.pbDone?'park':'on',v=>{const b=$('engBtn');b.hidden=v==='on';b.disabled=v==='crank';$('engT').textContent=v==='crank'?'Starting…':v==='park'?'Release parking brake':ELEC()?'Power on':'Start engine';$('engK').textContent=v==='park'?'Z':'I';$('mEng').textContent=v==='off'||v==='crank'?'Start engine':'Engine off'});
  mput('int',!!BUS.intOn,v=>$('mInt').classList.toggle('on',v));
  mput('ramp',!!BUS.rampOn,v=>$('tRamp').classList.toggle('on',v));
  moreHud41();hud5();
}
$('engBtn').onclick=()=>{if(BUS.engOn&&BUS.pbrake)togglePark();else startEngine();cv.focus({preventScroll:true})};
$('mEng').onclick=()=>startEngine();$('mInt').onclick=()=>toggleSaloon();

/* ---- passenger reviews at the end of a route ---- */
const RNAMES=['Priya','Tom','Mrs Okafor','Leo','Sam','Grace','Mr Novak','Aisha','Ben','Yuki','Rosa','Dev','Hannah','Omar','Ivy','Jack','Mr Haddad','Chloe','Arjun','Nell'];
const RLINES={
  smooth:['I spilled my coffee twice. Hold on tight on this route!','A very jerky ride. My stomach is not happy.','A bit bumpy, but it was fine.','Nice smooth ride, thank you.','So smooth I nearly fell asleep. Lovely driving!'],
  time:['Late for everything today. I had to text my boss.','We were well behind the timetable.','A few minutes late here and there.','Pretty much on time.','Bang on time at every stop. Brilliant.'],
  safe:['I was genuinely scared. We hit things!','A few bumps and scrapes on the way. Not great.','One or two close calls.','Felt safe all the way.','Calm, careful driving. I felt completely safe.'],
  service:['The driver got my ticket wrong and left people behind.','Some mix-ups with tickets and stops.','Service was OK.','Friendly and helpful driver.','The best driver on the network. Ramp, lights, everything just right.']};
function showReviews(ok,comf,ont){
  const g=(v,a)=>v>=a[0]?5:v>=a[1]?4:v>=a[2]?3:v>=a[3]?2:1;
  const sc={smooth:g(comf,[90,80,65,50]),time:RUN.timed?g(ont,[.9,.75,.5,.3]):4,
    safe:clamp(Math.round(5-RUN.dents.length*.8-RUN.pedHits*3-(RUN.fineLog||[]).filter(t=>/red light|pavement/i.test(t)).length*.6),1,5),
    service:clamp(Math.round(5-RUN.mistakes*.7-RUN.missed*.8-RUN.wcFail*2-(RUN.darkT>10?1:0)),1,5)};
  const keys=Object.keys(sc).sort((a,b)=>sc[a]-sc[b]),pickK=[keys[0],keys[3],keys[1+(Math.random()*2|0)]];
  const names=RNAMES.slice().sort(()=>Math.random()-.5);
  const rev=pickK.map((k,i)=>({n:names[i],s:sc[k],t:RLINES[k][sc[k]-1]}));
  if(!ok)rev[0]={n:names[0],s:1,t:'We never even made it to the end of the route.'};
  const avg=rev.reduce((a,r)=>a+r.s,0)/3;RUN.rating=avg;
  $('rRev').innerHTML='<h3>Passenger reviews <span>'+avg.toFixed(1)+' ★</span></h3>'+rev.map(r=>'<div class="rv"><b>'+r.n+'</b><span class="rs">'+[1,2,3,4,5].map(i=>i<=r.s?'★':'<i>★</i>').join('')+'</span><p>“'+r.t+'”</p></div>').join('');
}

/* ===================== v4.1 ===================== */
const escH=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function drv(){if(!PROG.driver||typeof PROG.driver!=='object')PROG.driver={name:'',badge:1000+(Math.random()*9000|0)};return PROG.driver}
function drvName(){return (drv().name||'').trim()||'Driver'}
function drvBadge(){return drv().badge}
function vib(ms){if(PROG.vib!==false&&navigator.vibrate&&MODE==='drive')try{navigator.vibrate(ms)}catch(e){}}
{const c0=SFX.crash,t0=SFX.thump;SFX.crash=v=>{c0(v);vib(Math.min(400,60+v*25))};SFX.thump=k=>{t0(k);vib(30+k*60)}}
// speed units
function limNum(kmh){return PROG.mph?Math.round(kmh*.621371/5)*5:kmh}
function limTxt(kmh){return limNum(kmh)+' '+spdU()}
function isRush(h){h=((h%24)+24)%24;return (h>=7&&h<9.3)||(h>=16&&h<19)}

/* ---- lights, hazards, parking brake, limiter ---- */
function cycleHead(){if(MODE!=='drive')return;BUS.head=((BUS.head|0)+1)%3;SFX.tick();say(['Headlights off','Headlights on (dipped)','Main beam'][BUS.head])}
function toggleHaz(){if(MODE!=='drive')return;BUS.haz=!BUS.haz;BUS.indT=0;SFX.tick();say(BUS.haz?'Hazard lights on':'Hazard lights off')}
function togglePark(){if(MODE!=='drive')return;BUS.pbrake=!BUS.pbrake;burst(.35,.16,2600,'highpass');tone(140,.12,'square',.03);
  if(!BUS.pbrake)RUN.pbDone=1;say(BUS.pbrake?(BUS.v>2?'Parking brake on at speed!':'Parking brake on'):'Parking brake released');RUN.pbT=0}
function toggleLim(){if(MODE!=='drive')return;BUS.lim=!BUS.lim;SFX.tick();say(BUS.lim?'Speed limiter on: '+limTxt(LV.limit):'Speed limiter off')}
function needHead(){return ENV.night>.3||ENV.fog>.4||ENV.rain>.55}
function lightsStep(dt){
  if(!BUS.engOn)return;
  // headlights in the dark
  if(needHead()&&!BUS.head&&BUS.v>1){RUN.headT+=dt;
    if(RUN.headT>6&&!RUN.headSaid){RUN.headSaid=1;say('It is dark: switch on your headlights ('+kh('N','More → Headlights')+')','warn')}
    if(RUN.headT>30&&RUN.headCd<=0){fine(20,'Driving without headlights');RUN.headCd=45}}
  else if(BUS.head)RUN.headT=0;
  RUN.headCd-=dt;
  // main beam dazzles oncoming drivers
  if(BUS.head===2&&BUS.leg){const on=(BUS.leg.agents||[]).some(A=>A.lane<2&&A.s>BUS.s&&A.s-BUS.s<90&&!A.parked);
    RUN.dazT=on?(RUN.dazT||0)+dt:0;if(RUN.dazT>2.5&&!(RUN.dazCd>0)){SFX.honk();say('Oncoming drivers flash you: dip your headlights ('+kh('N','More → Headlights')+')','bad');RUN.dazCd=12}}
  RUN.dazCd=(RUN.dazCd||0)-dt;
  // trying to drive with the parking brake on
  if(BUS.pbrake&&Math.max(INP.gas,INP.tGas)>0){RUN.pbT+=dt;
    if(RUN.pbT>.4&&!RUN.pbSaid){RUN.pbSaid=1;say('Release the parking brake ('+kh('Z','tap Release parking brake')+')','bad')}
    if(RUN.pbT>3){BUS.cond=Math.max(0,BUS.cond-.3*dt);if(!RUN.hotSaid){RUN.hotSaid=1;say('You can smell hot brakes!','bad')}}}
  else{RUN.pbT=Math.max(0,RUN.pbT-dt);if(!BUS.pbrake)RUN.pbSaid=0}
}

/* ---- speed bumps and potholes ---- */
const bumpTex=(()=>{const[c,g]=canvas(256,32);g.fillStyle='#b5362e';g.fillRect(0,0,256,32);g.fillStyle='#f1eee6';for(let x=0;x<256;x+=32){g.beginPath();g.moveTo(x,32);g.lineTo(x+16,6);g.lineTo(x+32,32);g.lineTo(x+24,32);g.lineTo(x+16,18);g.lineTo(x+8,32);g.fill()}return tex(c,1)})();
bumpTex.wrapS=T.RepeatWrapping;bumpTex.repeat.set(6,1);
const bumpGeo=new T.CylinderGeometry(.55,.55,CURB*2-.2,14,1,false,0,Math.PI),bumpMat=std({map:bumpTex,roughness:.8}),potMat=std({color:'#1a1c1e',roughness:.35}),potGeo=new T.CircleGeometry(1,12).rotateX(-Math.PI/2);
function bumpBlock(L,b){
  if(L.kind==='side')return;
  if(Math.random()<.22){const s=rnd(b.s0+35,b.s1-35);
    if(!b.stops.some(st=>s>st.s-12&&s<st.s+st.len+12)){const bm=new T.Mesh(bumpGeo,bumpMat);bm.rotation.set(0,0,Math.PI/2);
      bm.position.set(0,-.47,-s);bm.scale.set(1,1,.9);add(L,b,bm);(L.bumps||(L.bumps=[])).push({s,kind:'bump',x:0,w:CURB})}}
  const n=Math.random()<.3?1+(Math.random()*3|0):0;
  for(let i=0;i<n;i++){const s=rnd(b.s0+20,b.s1-20),x=LANES[Math.random()<.65?3:2]+rnd(-1.2,1.2),r=rnd(.3,.55);
    const pm=new T.Mesh(potGeo,potMat);pm.position.set(x,.012,-s);pm.scale.set(r,1,r*rnd(.7,1));pm.rotation.y=rnd(3);add(L,b,pm);(L.bumps||(L.bumps=[])).push({s,kind:'pot',x,w:r+.15})}
}
function axleS(){const S=BUS.spec,c=Math.cos(BUS.yaw),f=BUS.s+(S.L/2-S.fo)*c;return [f,f-S.wb*c]}
function bumpStep(dt){
  const L=BUS.leg;RUN.bumpCd-=dt;if(!L||!L.bumps){RUN.axPrev=null;return}
  const ax=axleS(),p=RUN.axPrev;RUN.axPrev={L,ax};if(!p||p.L!==L)return;
  const kmh=BUS.v*3.6,hw=BUS.spec.Wd/2-.25;
  for(const B of L.bumps)for(let a=0;a<2;a++){const s0=Math.min(p.ax[a],ax[a]),s1=Math.max(p.ax[a],ax[a]);if(!(B.s>s0&&B.s<=s1))continue;
    if(B.kind==='bump'){if(Math.abs(BUS.x)>B.w)continue;const sev=clamp((kmh-15)/25,0,1);
      SFX.thump(.25+sev*.75);RUN.bumpA=Math.max(RUN.bumpA||0,.05+sev*.12);RUN.shake=Math.max(RUN.shake,.1+sev*.5);
      if(kmh>18){BUS.comfort=Math.max(0,BUS.comfort-(2+sev*10));if(a===0&&kmh>28&&RUN.bumpCd<=0){RUN.bumpCd=8;say(BUS.riders.length?'Riders: "Ouch! Slow down for the speed bumps!"':'Too fast over the speed bump','bad')}}}
    else{const wl=BUS.x-hw,wr=BUS.x+hw;if(Math.abs(wl-B.x)>B.w&&Math.abs(wr-B.x)>B.w)continue;const sev=clamp(kmh/45,0,1);
      SFX.thump(.15+sev*.5);RUN.bumpA=Math.max(RUN.bumpA||0,.03+sev*.06);RUN.shake=Math.max(RUN.shake,.05+sev*.3);BUS.comfort=Math.max(0,BUS.comfort-(1+sev*5));
      if(kmh>30){BUS.cond=Math.max(0,BUS.cond-.6);if(a===0&&RUN.bumpCd<=0){RUN.bumpCd=6;say('Pothole! Watch the road surface','bad')}}}}
}
function bumpFrame(dt){const m=BUS.model;if(!m)return;RUN.bumpT=(RUN.bumpT||0)+dt;const A=RUN.bumpA||0;
  m.body.position.y=A?Math.sin(RUN.bumpT*28)*A:0;if(A)RUN.bumpA=A<.004?0:A*Math.exp(-dt*7)}

/* ---- late runners: someone sprints for the bus just as everyone is aboard ---- */
function maybeRunner(c){
  if(c.runnerDone)return false;
  if(!RUN.runner){if(c.runnerTried||Math.random()>.2){c.runnerTried=1;c.runnerDone=1;return false}
    c.runnerTried=1;const S=BUS.spec,dp=doorPos(),fx=-Math.sin(BUS.ry),fz=-Math.cos(BUS.ry),rx=Math.cos(BUS.ry),rz=-Math.sin(BUS.ry);
    const type=wpick(LV.mix),look=makeLook(type),f=personMesh(look,'stand');const back=S.L*.8+rnd(10,16);
    const a=new T.Vector3(dp.x+rx*2.3-fx*back,.16,dp.z+rz*2.3-fz*back),b=new T.Vector3(dp.x+rx*.9,.16,dp.z+rz*.9);
    f.position.copy(a);f.rotation.y=Math.atan2(-(b.x-a.x),-(b.z-a.z));scene.add(f);
    const last=LV.cycle?c.idx+5:LV.stops-1;
    RUN.runner={c,f,a,b,t:0,dur:a.distanceTo(b)/4.4,w:{dest:Math.min(last,c.idx+1+(Math.random()*3|0)),type,look,fig:f,runner:true}};
    say('Someone is running for the bus! Keep the doors open','warn');return true}
  return true}
function runnerStep(dt){
  const R=RUN.runner;if(!R)return;
  if(!BUS.doorOpen||RUN.cur!==R.c){scene.remove(R.f);disposeMesh(R.f);RUN.runner=null;R.c.runnerDone=1;if(BUS.v>.5||!BUS.doorOpen){BUS.comfort=Math.max(0,BUS.comfort-2);say('You drove off as someone ran for the bus','bad')}return}
  R.t+=dt;const k=Math.min(1,R.t/R.dur);R.f.position.lerpVectors(R.a,R.b,k);R.f.position.y=.16+Math.abs(Math.sin(R.t*13))*.08;
  if(k>=1){RUN.runner=null;R.c.runnerDone=1;R.c.waiting.push(R.w)}}
{const ob=onBoarded;onBoarded=function(w){ob(w);if(w&&w.runner){RUN.cash+=2;BUS.comfort=Math.min(100,BUS.comfort+5);say('"Thanks for waiting!"  +$2','good')}}}

/* ---- wheel spray on wet roads ---- */
function sprayFrame(dt){
  if(MODE!=='drive'||!ENV.wet||ENV.snow||BUS.v<7||!BUS.model)return;RUN.sprT=(RUN.sprT||0)-dt;if(RUN.sprT>0)return;RUN.sprT=lowGPU?.14:.07;
  const S=BUS.spec,c=Math.cos(BUS.ry),sn=Math.sin(BUS.ry),z=-S.L/2+S.fo+S.wb+.5;
  for(const sd of [-1,1]){const x=sd*(S.Wd/2-.15);puff(BUS.wx+x*c+z*sn,.25,BUS.wz-x*sn+z*c,.45+BUS.v*.02,'#c9d1d7',.18)}}

/* ---- moon and stars ---- */
const NIGHTSKY=(()=>{const n=700,p=new Float32Array(n*3);for(let i=0;i<n;i++){const u=Math.random()*Math.PI*2,y=.08+Math.random()*.92,r=Math.sqrt(1-y*y);p[i*3]=Math.cos(u)*r*850;p[i*3+1]=y*850;p[i*3+2]=Math.sin(u)*r*850}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  const stars=new T.Points(g,new T.PointsMaterial({color:'#ffffff',size:1.7,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));stars.renderOrder=1;stars.frustumCulled=false;sky.add(stars);
  const[c,cg]=canvas(128,128);const gr=cg.createRadialGradient(64,64,20,64,64,64);gr.addColorStop(0,'rgba(255,250,230,.55)');gr.addColorStop(1,'rgba(255,250,230,0)');cg.fillStyle=gr;cg.fillRect(0,0,128,128);
  cg.fillStyle='#f4efdc';cg.beginPath();cg.arc(64,64,24,0,7);cg.fill();cg.fillStyle='rgba(150,150,140,.35)';for(const [x,y,r] of [[56,58,6],[72,70,5],[66,52,3],[58,74,3]]){cg.beginPath();cg.arc(x,y,r,0,7);cg.fill()}
  const moon=new T.Sprite(new T.SpriteMaterial({map:tex(c,1),transparent:true,opacity:0,fog:false,depthWrite:false}));moon.scale.set(90,90,1);moon.position.set(-.45,.55,-.7).normalize().multiplyScalar(800);moon.renderOrder=1;sky.add(moon);
  return {stars,moon}})();
function nightSkyFrame(){const over=Math.max(ENV.rain,ENV.snow*.9,ENV.fog*.85),k=clamp((ENV.night-.45)/.4,0,1)*(1-over);
  NIGHTSKY.stars.material.opacity=k*.9;NIGHTSKY.moon.material.opacity=k;NIGHTSKY.stars.visible=NIGHTSKY.moon.visible=k>.01}

/* ---- radio from control, and what riders say ---- */
const RADIO=['Control to all buses: heavy traffic reported in the town centre.','Control: a reminder to check your mirrors at every stop.','Control: there is a football match tonight, expect crowds.',
  'Control: roadworks reported on the ring road. Take care.','Control to all drivers: please keep to the timetable where it is safe.','Control: a lost umbrella has been handed in at the depot.',
  'Control: good work today, everyone.','Control: the next bus on your route is running twelve minutes behind.','Control: please mind cyclists near the schools.','Control: a reminder that tea is in the depot canteen from four.'];
function radioStep(dt){RUN.radioT-=dt;if(RUN.radioT>0)return;RUN.radioT=rnd(90,160);
  let t=pick(RADIO);const st=nextStop();if(st&&stopDue(st)-RUN.clock<-90)t='Control: you are running behind. No rush, drive safely.';else if(ENV.rain>.5&&Math.random()<.5)t='Control: wet roads today, leave more room to brake.';
  for(let i=0;i<4;i++)burst(.08,.05,1800,'bandpass',i*.09);say('Radio: '+t);
  if(!ANN.q&&PROG.sound&&PROG.voice!==false&&'speechSynthesis' in window)setTimeout(()=>{try{if(speechSynthesis.speaking)return;const u=new SpeechSynthesisUtterance(t);u.rate=1.08;u.pitch=.8;u.volume=.75;speechSynthesis.speak(u)}catch(e){}},500)}
const TALK={bumpy:['Riders: "Whoa! Easy on the brakes!"','Riders: "I nearly fell over back here."','Riders: "Is this a bus or a roller coaster?"'],
  late:['Riders: "We\'re going to be so late."','Riders: "I\'ll miss my train at this rate."'],
  fast:['Riders: "Bit fast, driver!"','Riders: "Slow down, please!"'],
  good:['Riders: "Lovely smooth ride today."','Riders: "Thanks, driver!"','Riders: "Best bus in town."','Riders: "So comfy I could sleep."']};
function talkStep(dt){RUN.talkT-=dt;if(RUN.talkT>0||!BUS.riders.length||BUS.doorOpen)return;RUN.talkT=rnd(30,55);
  const st=nextStop();let k=null;if(BUS.comfort<55)k='bumpy';else if(BUS.v*3.6>LV.limit+8)k='fast';else if(st&&stopDue(st)-RUN.clock<-60)k='late';else if(BUS.comfort>92&&Math.random()<.5)k='good';
  if(k)say(pick(TALK[k]),k==='good'?'good':'')}

/* ---- lost property ---- */
const LOST=['an umbrella','a phone','a scarf','a backpack','a teddy bear','a pair of gloves','a library book','a lunch box','a hat','some keys'];
function lostItem(){if(Math.random()<.04&&RUN.lost.length<5){const it=pick(LOST);RUN.lost.push(it);setTimeout(()=>{if(MODE==='drive')say('Someone left '+it+' on the bus. Hand it in at the depot for $5')},900)}}
function endExtras(ok){if(ok&&RUN.lost.length){RUN.cash+=5*RUN.lost.length}else if(!ok)RUN.lost=[];if(RUN.runner){scene.remove(RUN.runner.f);RUN.runner=null}}

/* ---- pause summary ---- */
function pauseSum(){const st=nextStop(),comf=RUN.comfN?RUN.comfSum/RUN.comfN:100;
  $('pSum').innerHTML=[['Stop',st?(st.idx+1)+(LV.cycle?'':' of '+LV.stops):'–'],['Aboard',BUS.riders.length],['Money',(RUN.cash<0?'−$':'$')+Math.abs(RUN.cash).toFixed(2)],['Comfort',Math.round(comf)+'%'],['Fines','$'+RUN.fines],['Driving',fmtDur(RUN.t)]].map(c=>'<div><b>'+c[0]+'</b><span>'+c[1]+'</span></div>').join('')}

/* ---- photo mode ---- */
const PHOTO={on:false};
function enterPhoto(){if(MODE!=='drive')return;PHOTO.on=true;MODE='pause';emergencyOff();for(const k in INP)if(k!=='tSteer')INP[k]=0;document.body.classList.add('photo');$('photoBar').hidden=false;toggleMore(false)}
function exitPhoto(){if(!PHOTO.on)return;PHOTO.on=false;document.body.classList.remove('photo');$('photoBar').hidden=true;MODE='drive';cv.focus({preventScroll:true})}
function savePhoto(){try{R.render(scene,cam);const url=cv.toDataURL('image/jpeg',.92),a=document.createElement('a');a.href=url;a.download='route-rush-'+new Date().toISOString().slice(0,19).replace(/[T:]/g,'-')+'.jpg';document.body.appendChild(a);a.click();a.remove();
  const f=$('flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go');tone(2600,.06,'square',.03);tone(1300,.09,'square',.02,1,.08)}catch(e){say('Could not save the picture','bad')}}
$('phSave').onclick=savePhoto;$('phBack').onclick=exitPhoto;$('bPhoto').onclick=enterPhoto;

/* ---- daily route ---- */
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
let DAILY=null;
function dailyLevel(){const k=today();if(DAILY&&DAILY.day===k)return DAILY;
  const [y,m,d]=k.split('-').map(Number),r=seeded(y*1000+m*40+d),base=LEVELS[(r()*LEVELS.length)|0];
  const wx={rain:0,snow:0,fog:0},w=r();if(w<.18)wx.snow=.8;else if(w<.45)wx.rain=.7;else if(w<.55)wx.fog=.5;
  DAILY=Object.assign({},base,wx,{id:1000,daily:true,day:k,fin:false,name:'Daily route',route:'D'+(10+(r()*89|0)),hour:6+r()*17,stops:7+(r()*4|0),traffic:.6+r()*.5});return DAILY}
function renderDaily(){const l=dailyLevel(),dl=PROG.daily&&PROG.daily.day===l.day?PROG.daily:null,b=$('mDaily');
  b.innerHTML='<b>Daily route</b><span>'+DISTRICTS[l.d].name+' • '+timeWord(l.hour)+' • '+weatherWord(l)+' • '+l.stops+' stops'+(dl&&dl.done?' • done today, best $'+dl.best.toFixed(0):' • $25 bonus')+'</span>';
  b.onclick=()=>startLevel(dailyLevel(),null,1)}

/* ---- driver, version line ---- */
function renderVer(){$('mVer').textContent='Version '+VERSION+' • '+drvName()+', badge '+drvBadge()}

/* ---- settings ---- */
function applySettings(){
  const q=PROG.gfx||'auto',dpr=window.devicePixelRatio||1;
  R.setPixelRatio(q==='low'?Math.min(dpr,1)*.8:q==='medium'?Math.min(dpr,1.5):q==='high'?Math.min(dpr,2):Math.min(dpr,lowGPU?1.5:2));
  sun.castShadow=q!=='low';resize();
  if(MODE==='drive'||MODE==='pause')buildCluster()}
function renderSettings(){
  const D=drv();$('sName').value=D.name||'';$('sBadge').textContent='Badge '+D.badge;
  $('sSteer').value=PROG.steer||1;$('sSteerV').textContent=Math.round((PROG.steer||1)*100)+'%';
  const seg=(id,val,cur)=>{for(const b of $(id).querySelectorAll('button'))b.classList.toggle('sel',b.dataset.v===cur)};
  seg('sGear',0,PROG.manual?'manual':'auto');$('sSeat').value=PROG.seatH||0;$('sSeatV').textContent=((PROG.seatH||0)>=0?'+':'')+Math.round((PROG.seatH||0)*100)+' cm';
  seg('sGfx',0,PROG.gfx||'auto');seg('sUnits',0,PROG.mph?'mph':'kmh');seg('sVib',0,PROG.vib===false?'off':'on');seg('sVoice',0,PROG.voice===false?'off':'on');
  $('sVibRow').hidden=!navigator.vibrate;$('sFull').hidden=!document.documentElement.requestFullscreen;
  $('sFull').textContent=document.fullscreenElement?'Leave fullscreen':'Fullscreen';
}
function openSettings(){renderSettings();renderVoices();show('sSet')}
$('mSet').onclick=openSettings;$('sBack').onclick=()=>{renderVer();renderMenu();show('sMenu')};
$('sName').oninput=e=>{drv().name=e.target.value.slice(0,16);saveProg()};
$('sSteer').oninput=e=>{PROG.steer=+e.target.value;$('sSteerV').textContent=Math.round(PROG.steer*100)+'%';saveProg()};
$('sSeat').oninput=e=>{PROG.seatH=+e.target.value;$('sSeatV').textContent=(PROG.seatH>=0?'+':'')+Math.round(PROG.seatH*100)+' cm';saveProg()};
for(const [id,fn] of [['sGear',v=>{PROG.manual=v==='manual'}],['sGfx',v=>{PROG.gfx=v;applySettings()}],['sUnits',v=>{PROG.mph=v==='mph'}],['sVib',v=>{PROG.vib=v==='on';if(v==='on'&&navigator.vibrate)navigator.vibrate(40)}],['sVoice',v=>{PROG.voice=v==='on'}]])
  for(const b of $(id).querySelectorAll('button'))b.onclick=()=>{au();fn(b.dataset.v);saveProg();renderSettings()};
function toggleFull(){const d=document;try{if(d.fullscreenElement)d.exitFullscreen();else d.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{})}catch(e){}}
$('sFull').onclick=()=>{toggleFull();setTimeout(renderSettings,400)};
document.addEventListener('fullscreenchange',()=>setTimeout(()=>{resize();layHUD()},100));

/* ---- lifetime stats and achievements ---- */
const ACH=[
  {k:'first',n:'First shift',d:'Finish a route'},{k:'perfect',n:'Perfect run',d:'Earn 3 stars on a route'},{k:'ontime',n:'On the dot',d:'Be on time at every stop of a route with 5 or more stops'},
  {k:'smooth',n:'Smooth operator',d:'Finish a route with 95% comfort'},{k:'tix100',n:'Ticket master',d:'Sell 100 tickets'},{k:'riders500',n:'People mover',d:'Deliver 500 riders'},
  {k:'km100',n:'Long hauler',d:'Drive 100 km'},{k:'night',n:'Night owl',d:'Finish a route that starts after 9 pm'},{k:'snow',n:'Snow driver',d:'Finish a route in the snow'},
  {k:'clean',n:'Not a scratch',d:'Finish a route without a dent'},{k:'nofine',n:'By the book',d:'Finish a route of 8 or more stops without a fine'},{k:'access',n:'Everyone aboard',d:'Help 10 wheelchair users aboard'},
  {k:'fleet',n:'Fleet manager',d:'Unlock 5 buses'},{k:'rich',n:'Money in the bank',d:'Earn $1,000 in your career'},{k:'daily',n:'Daily driver',d:'Finish a daily route'}];
function stats(){if(!PROG.st||typeof PROG.st!=='object')PROG.st={};return PROG.st}
function afterRun(ok,stars,score,comf,ont){
  const S=stats(),add=(k,v)=>S[k]=(S[k]||0)+(+v||0);
  add('shifts',1);add('done',ok?1:0);add('km',RUN.km);add('riders',RUN.delivered);add('tickets',RUN.tickets);add('money',Math.max(0,score));add('fines',RUN.fines);
  add('dents',RUN.dents.length);add('peds',RUN.pedHits);add('time',RUN.t);add('stops',RUN.served);add('stars3',stars===3?1:0);add('wc',RUN.wcBoard);add('cams',RUN.camFines);add('lost',ok?RUN.lost.length:0);
  if(RUN.rating)S.best=Math.max(S.best||0,RUN.rating);
  // daily bonus
  let extra='';
  if(LV.daily){const d=PROG.daily&&PROG.daily.day===LV.day?PROG.daily:(PROG.daily={day:LV.day,best:0,done:false});
    if(ok&&!d.done){d.done=true;PROG.bank=(PROG.bank||0)+25;extra='Daily route bonus: +$25 to your bank. '}d.best=Math.max(d.best,score)}
  // achievements
  const A=PROG.ach&&typeof PROG.ach==='object'?PROG.ach:(PROG.ach={}),got=[];
  const h=((LV.hour%24)+24)%24,test={first:ok,perfect:stars===3,ontime:ok&&RUN.timed>=5&&RUN.onTime===RUN.timed,smooth:ok&&comf>=95,tix100:S.tickets>=100,riders500:S.riders>=500,km100:S.km>=100,
    night:ok&&(h>=21||h<5),snow:ok&&!!LV.snow,clean:ok&&!RUN.dents.length,nofine:ok&&RUN.fines===0&&(LV.cycle?RUN.served:LV.stops)>=8,access:S.wc>=10,fleet:BUSES.filter(busUnlocked).length>=5,rich:(PROG.bank||0)>=1000,daily:ok&&!!LV.daily};
  for(const a of ACH)if(!A[a.k]&&test[a.k]){A[a.k]=today();got.push(a.n)}
  saveProg();
  const nb=score>0&&score>RUN.prevBest&&!LV.daily;
  $('rBest').hidden=!(nb||extra||got.length);
  $('rBest').innerHTML=(nb?'<b>New best! $'+score.toFixed(2)+'</b>'+(RUN.prevBest>0?' (was $'+RUN.prevBest.toFixed(2)+')':'')+'<br>':'')+(extra?extra+'<br>':'')+(got.length?'Achievement'+(got.length>1?'s':'')+' unlocked: <b>'+got.join(', ')+'</b>':'');
}
function renderStats(){const S=stats(),A=PROG.ach||{};
  const cells=[['Shifts driven',S.shifts||0],['Routes finished',S.done||0],['Distance',(S.km||0).toFixed(1)+' km'],['Riders delivered',S.riders||0],['Tickets sold',S.tickets||0],['Money earned','$'+(S.money||0).toFixed(0)],
    ['Time at the wheel',Math.round((S.time||0)/60)+' min'],['Stops served',S.stops||0],['Three-star routes',S.stars3||0],['Wheelchair users helped',S.wc||0],['Fines paid','$'+(S.fines||0)],['Dents',S.dents||0],['Speed camera flashes',S.cams||0],['Lost items handed in',S.lost||0],['Best review',S.best?S.best.toFixed(1)+' ★':'–']];
  $('stGrid').innerHTML=cells.map(c=>'<div><b>'+c[0]+'</b><span>'+c[1]+'</span></div>').join('');
  const n=ACH.filter(a=>A[a.k]).length;$('achN').textContent=n+' of '+ACH.length;
  $('achList').innerHTML=ACH.map(a=>'<div class="ach'+(A[a.k]?' got':'')+'"><i>'+(A[a.k]?'★':'☆')+'</i><b>'+a.n+'</b><span>'+a.d+'</span></div>').join('')}
$('mStats').onclick=()=>{renderStats();show('sStats')};$('stBack').onclick=()=>show('sMenu');

/* ---- v4.1 touch controls and HUD ---- */
$('mHead').onclick=cycleHead;$('mHaz').onclick=toggleHaz;$('mPark').onclick=togglePark;$('mLim').onclick=toggleLim;$('mPhoto').onclick=enterPhoto;
function moreHud41(){
  mput('lim',!!BUS.lim,v=>{$('iLim').setAttribute('opacity',v?1:.13);$('mLim').classList.toggle('on',v)});
  mput('head',BUS.head|0,v=>{$('mHead').classList.toggle('on',v>0);$('mHead').textContent=['Headlights','Dipped','Main beam'][v]});
  mput('haz',!!BUS.haz,v=>$('mHaz').classList.toggle('on',v));mput('pb',!!BUS.pbrake,v=>$('mPark').classList.toggle('on',v));
}
function step41(dt){lightsStep(dt);bumpStep(dt);runnerStep(dt);radioStep(dt);talkStep(dt)}
function frame41(dt){bumpFrame(dt);sprayFrame(dt);nightSkyFrame()}

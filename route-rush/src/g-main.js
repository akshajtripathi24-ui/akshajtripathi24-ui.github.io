/* ===== cameras, rain, flow, loop ===== */
let MODE='load',last=0,camMode=PROG.cam||0,orbit=0;
const camPos=new T.Vector3(),camLook=new T.Vector3(),_a=new T.Vector3(),_b=new T.Vector3();
function nextCam(){camMode=(camMode+1)%3;PROG.cam=camMode;saveProg();say(['Chase camera','Driver cab','High camera'][camMode]);snapCam=true}
let snapCam=true;
function cameraFrame(dt){
  const S=BUS.spec,fx=Math.sin(BUS.yaw),fs=Math.cos(BUS.yaw),cab=MODE!=='menu'&&camMode===1;
  BUS.model.ext.visible=!cab;BUS.model.cab.visible=cab;
  let fov=60;
  if(MODE==='menu'){orbit+=dt*(reduce?0:.12);const r=15.5;_a.set(BUS.x+Math.sin(orbit)*r,3.6+S.H*.3,-(BUS.s+Math.cos(orbit)*r));_b.set(BUS.x,1.6,-BUS.s);camPos.copy(_a);camLook.copy(_b);fov=50}
  else if(cab){const lz=-S.L/2+1.75,lx=-S.Wd/2+.8;
    camPos.set(BUS.x+fx*(-lz)+Math.cos(BUS.yaw)*lx,(S.id==='dd'?2.3:2.2),-(BUS.s+fs*(-lz)-Math.sin(BUS.yaw)*lx));
    const look=BUS.yaw+BUS.steer*.25;camLook.set(camPos.x+Math.sin(look)*20,1.6,camPos.z-Math.cos(look)*20);fov=isTouch&&innerHeight>innerWidth?78:68;snapCam=true}
  else{const far=camMode===2,back=far?26:13.5+S.L*.15,up=far?12:4.6+S.H*.35;
    _a.set(BUS.x-fx*back,up,-(BUS.s-fs*back));_b.set(BUS.x+fx*12,1.8,-(BUS.s+fs*12));
    const k=snapCam?1:1-Math.exp(-dt*4.5);camPos.lerp(_a,k);camLook.lerp(_b,snapCam?1:1-Math.exp(-dt*6));snapCam=false;
    fov=(innerHeight>innerWidth?72:58)+Math.min(8,BUS.v*.35)}
  cam.position.copy(camPos);
  if(RUN.shake>0&&!reduce){cam.position.x+=(Math.random()-.5)*RUN.shake*.6;cam.position.y+=(Math.random()-.5)*RUN.shake*.4;RUN.shake=Math.max(0,RUN.shake-dt*1.5)}
  cam.lookAt(camLook);if(Math.abs(cam.fov-fov)>.1){cam.fov+=(fov-cam.fov)*Math.min(1,dt*3);cam.updateProjectionMatrix()}
  sky.position.copy(cam.position);
  const d=sun.userData.dir||_a.set(.4,.8,-.4);
  sun.target.position.set(BUS.x,0,-(BUS.s+15));sun.position.copy(sun.target.position).addScaledVector(d,140);
  groundPlane.position.set(0,-.02,-BUS.s);
}
function busFrame(dt){
  const m=BUS.model,S=BUS.spec;
  m.g.position.set(BUS.x,0,-BUS.s);m.g.rotation.y=-BUS.yaw;
  const roll=clamp(-BUS.lat*.008*(S.id==='dd'?1.6:1),-.06,.06),pitch=clamp(BUS.lon*.004,-.03,.03);
  m.ext.rotation.z+=(roll-m.ext.rotation.z)*Math.min(1,dt*5);m.ext.rotation.x+=(pitch-m.ext.rotation.x)*Math.min(1,dt*5);
  for(const w of m.wheels){w.t.rotation.x-=BUS.v*BUS.fdir*dt/.52;if(w.front)w.wg.rotation.y=-BUS.steer}
  m.sw.rotation.z=-BUS.steer*14*.55;
  const braking=BUS.brk>0||BUS.v<.1;for(const tl of m.tails)tl.material=braking?brakeMat:M.tail;
  m.rev.emissiveIntensity=BUS.fdir<0?2:0;
  BUS.indT+=dt;const side=BUS.steer>.08?1:BUS.steer<-.08?-1:0,on=((BUS.indT*2.6)|0)%2===0;
  m.im[0].emissiveIntensity=side<0&&on?3:0;m.im[1].emissiveIntensity=side>0&&on?3:0;
  if(side&&on!==BUS.lastOn&&MODE==='drive')SFX.tick();BUS.lastOn=on;
  m.glass.emissiveIntensity=clamp((ENV.night-.3)*.9,0,.55);
  const beam=ENV.night>.3||ENV.rain>.3?2.2:0;for(const b of m.beams)b.intensity=beam;
}
/* rain */
const RAIN_N=lowGPU?700:1500,rainPos=new Float32Array(RAIN_N*6),rainGeo=new T.BufferGeometry();
rainGeo.setAttribute('position',new T.BufferAttribute(rainPos,3));
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:'#b9c6d3',transparent:true,opacity:.45,fog:false}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
const drops=[];for(let i=0;i<RAIN_N;i++)drops.push([rnd(-22,22),rnd(0,20),rnd(-30,14)]);
function rainFrame(dt){
  rain.visible=ENV.rain>0&&MODE!=='load';if(!rain.visible)return;
  const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z,sv=BUS.v*.04;
  for(let i=0;i<RAIN_N;i++){const p=drops[i];p[1]-=24*dt;if(p[1]<-cy){p[1]=rnd(12,20);p[0]=rnd(-22,22);p[2]=rnd(-34,12)}
    const o=i*6;rainPos[o]=cx+p[0];rainPos[o+1]=cy+p[1];rainPos[o+2]=cz+p[2];rainPos[o+3]=cx+p[0]+.04;rainPos[o+4]=cy+p[1]+.75;rainPos[o+5]=cz+p[2]-sv}
  rainGeo.attributes.position.needsUpdate=true;
}
/* flow */
function show(id){for(const s of ['sMenu','sGarage','sHow','sPause','sRes'])$(s).hidden=s!==id;$('hud').hidden=!(MODE==='drive'||MODE==='pause')}
function setupRun(lv,menu,ck){
  LV=lv;if(ck){const b=BUSES.find(x=>x.id===ck.bus);if(b&&busUnlocked(b))PROG.bus=ck.bus}setTime(lv.hour,lv.rain);setWet(lv.rain>0?1:0);
  clearTraffic();for(const w of RUN.walkers)world.remove(w.f);
  Object.assign(RUN,{on:!menu,cash:0,fines:0,t:0,clock:lv.hour*3600,startClock:lv.hour*3600,served:0,missed:0,onTime:0,timed:0,comfSum:0,comfN:0,delivered:0,boarded:0,speedT:0,speedCd:0,walkers:[],cur:null,shake:0,nextWeather:200,dist0:0,saveT:10});
  if(ck){Object.assign(RUN,{cash:ck.cash,fines:ck.fines,served:ck.served,missed:ck.missed,onTime:ck.onTime,timed:ck.timed,delivered:ck.delivered,boarded:ck.boarded,comfSum:ck.comfSum,comfN:ck.comfN,clock:ck.clock,startClock:ck.clock-18*ck.next,t:ck.t||0,dist0:ck.dist||0})}
  clearWorld(ck?ck.next:0);genAhead(480);buildBus();
  Object.assign(BUS,{s:menu?W.stops[0]?W.stops[0].s+12:20:0,x:LANES[3],yaw:0,v:0,fdir:1,steer:0,doorOpen:false,doors:0,fuel:100,cond:100,comfort:100,riders:[],lat:0,lon:0,hitCd:0});
  if(menu){BUS.s=26}
  if(ck){Object.assign(BUS,{cond:ck.cond,fuel:Math.max(ck.fuel,8),comfort:ck.comfort,riders:ck.riders.map(r=>({dest:r.dest}))})}
  const n=menu||ck?0:2+(Math.random()*3|0);for(let i=0;i<n;i++)BUS.riders.push({dest:Math.random()*Math.min(3,lv.stops-1)|0});
  spawnTraffic(BUS.s,true);setLimitArc(lv.limit);$('hLvl').textContent=lv.name;hc.rl=null;$('msg').innerHTML='';snapCam=true;
}
function goMenu(){if(MODE==='drive'||MODE==='pause')saveCk();MODE='menu';setupRun(LEVELS[0],true);renderLevels();renderCont();show('sMenu')}
function startLevel(lv,ck){au();if(!ck)clearCk();MODE='drive';setupRun(lv,false,ck);show(null);cv.focus({preventScroll:true});
  if(ck)say('Welcome back: '+lv.name+', stop '+(ck.next+1)+(lv.stops===Infinity?'':' of '+lv.stops),'good');else say(lv.name+': drive safely',null);saveCk()}
function lvById(id){return id===0?ENDLESS:LEVELS.find(l=>l.id===id)}
function renderCont(){const c=loadCk(),b=$('mCont');if(!c){b.hidden=true;return}const lv=lvById(c.lv);
  b.hidden=false;b.textContent='Continue '+lv.name+' • stop '+(c.next+1)+(lv.stops===Infinity?'':' of '+lv.stops)+' • $'+Math.round(c.cash);b.onclick=()=>startLevel(lv,c)}
function pause(){if(MODE!=='drive')return;MODE='pause';for(const k in INP)if(k!=='tSteer')INP[k]=0;show('sPause')}
function resume(){if(MODE!=='pause')return;MODE='drive';show(null);cv.focus({preventScroll:true})}
function endRun(ok,why){
  if(MODE!=='drive')return;MODE='result';RUN.on=false;clearCk();
  const comf=RUN.comfN?RUN.comfSum/RUN.comfN:100,ont=RUN.timed?RUN.onTime/RUN.timed:1;
  let stars=0;if(ok){stars=1;if(RUN.missed===0&&BUS.cond>=60){stars=2;if(ont>=.75&&comf>=70&&RUN.fines===0)stars=3}}
  const id=LV.id;
  if(ok){PROG.stars[id]=Math.max(PROG.stars[id]||0,stars)}
  const score=Math.round(RUN.cash);const best=PROG.best[id]||0;if(score>best)PROG.best[id]=score;saveProg();
  $('rTitle').textContent=ok?'Route complete':LV.cycle?'Shift over':'Route abandoned';
  $('rWhy').textContent=why||(ok?'Every rider is off at the depot.':'');
  $('rStars').innerHTML=LV.cycle?'':[1,2,3].map(i=>i<=stars?'★':'<i>★</i>').join('');
  const cells=[['big','Fares earned','$'+score],['','Riders delivered',RUN.delivered],['','Riders boarded',RUN.boarded],['','On time',RUN.timed?RUN.onTime+' of '+RUN.timed:'–'],['','Missed stops',RUN.missed],['','Ride comfort',Math.round(comf)+'%'],['','Bus condition',Math.round(BUS.cond)+'%'],['','Fines','$'+RUN.fines],['','Distance',((RUN.dist0+Math.max(0,BUS.s))/1000).toFixed(2)+' km'],['','Best on this route','$'+Math.max(best,score)]];
  $('rGrid').innerHTML=cells.map(c=>'<div class="'+c[0]+'"><b>'+c[1]+'</b><span>'+c[2]+'</span></div>').join('');
  const nx=LEVELS.find(l=>l.id===id+1);$('rNext').hidden=!(ok&&nx);$('rNext').onclick=()=>nx&&startLevel(nx);
  if(ok&&stars)SFX.chime();show('sRes');
}
function renderLevels(){
  const card=(l,i)=>{const lock=l.id>1&&!(PROG.stars[l.id-1]>0),st=PROG.stars[l.id]||0;
    const tags=[l.rain?'Rain':'Dry',l.hour>=21||l.hour<6?'Night':l.hour>=18.5?'Sunset':'Day','Limit '+l.limit,l.cycle?'Endless':l.stops+' stops'];
    return '<button class="lc'+(lock?' lock':'')+'" type="button" data-i="'+i+'"'+(lock?' disabled':'')+'><span class="n">'+(l.cycle?'Free drive':'Level '+l.id)+'</span><span class="t">'+l.name+'</span><span class="d">'+(lock?'Finish level '+(l.id-1)+' to unlock.':l.desc)+'</span><span>'+tags.map(t=>'<span class="tag">'+t+'</span>').join('')+'</span>'+(l.cycle?'<span class="d">Best: $'+(PROG.best[0]||0)+'</span>':'<span class="s">'+[1,2,3].map(k=>k<=st?'★':'<i>★</i>').join('')+'</span>')+'</button>'};
  const all=LEVELS.concat([ENDLESS]);$('levels').innerHTML=all.map(card).join('');
  for(const b of $('levels').querySelectorAll('button'))b.onclick=()=>startLevel(all[+b.dataset.i]);
}
function renderGarage(){
  $('buses').innerHTML=BUSES.map(b=>{const ok=busUnlocked(b),bar=(n,v)=>'<span>'+n+'</span><div class="bar"><i style="width:'+Math.round(v*100)+'%"></i></div>';
    return '<button class="bc'+(PROG.bus===b.id?' sel':'')+'" type="button" data-id="'+b.id+'"'+(ok?'':' disabled')+'><span class="t">'+b.name+'</span><span class="d">'+(ok?b.desc:'Finish level '+b.unlock+' to unlock.')+'</span><div class="st5">'+bar('Seats',b.cap/34)+bar('Top speed',b.top/19)+bar('Acceleration',b.acc/2.3)+bar('Brakes',b.brk/6.6)+bar('Handling',b.agil/1.1)+'</div></button>'}).join('');
  for(const el of $('buses').querySelectorAll('button'))el.onclick=()=>{PROG.bus=el.dataset.id;saveProg();buildBus();renderGarage()};
  $('paints').innerHTML=PAINTS.map(c=>'<button type="button" aria-label="Paint '+c+'" class="'+(PROG.paint===c?'sel':'')+'" style="background:'+c+'" data-c="'+c+'"></button>').join('');
  for(const el of $('paints').querySelectorAll('button'))el.onclick=()=>{PROG.paint=el.dataset.c;saveProg();buildBus();renderGarage()};
}
function setSound(){const on=PROG.sound;$('mSnd2').textContent=on?'Sound on':'Sound off';$('bSnd').setAttribute('aria-label',on?'Sound on':'Sound off');$('bSnd').style.opacity=on?1:.5;if(AU.out)AU.out.gain.value=on?1:0}
$('mGarage').onclick=()=>{renderGarage();show('sGarage')};$('gBack').onclick=()=>{renderLevels();show('sMenu')};
$('mHow').onclick=()=>show('sHow');$('hBack').onclick=()=>show('sMenu');
$('mSnd2').onclick=$('bSnd').onclick=()=>{au();PROG.sound=!PROG.sound;saveProg();setSound()};
$('bPause').onclick=pause;$('bCam').onclick=nextCam;
$('pRes').onclick=resume;$('pRetry').onclick=()=>{clearCk();startLevel(LV)};$('pMenu').onclick=goMenu;
$('rRetry').onclick=()=>startLevel(LV);$('rMenu').onclick=goMenu;

function step(dt){
  RUN.t+=dt;RUN.clock+=dt;
  const pf=BUS.s+BUS.spec.L/2;
  physics(dt);rules(dt,pf);updateLights(RUN.t);updateTraffic(dt,RUN.t);stops(dt);
  if(MODE!=='drive')return;
  genAhead(BUS.s+480);trimBehind(BUS.s);spawnTraffic(BUS.s);
  if(LV.cycle){const h=(LV.hour+RUN.t/60)%24;if(Math.abs(h-ENV.hour)>.02)setTime(h,ENV.rain);
    if(RUN.t>RUN.nextWeather){RUN.nextWeather=RUN.t+rnd(150,260);const r=ENV.rain?0:rnd(.5,1);setTime(ENV.hour,r);setWet(r?1:0);say(r?'Rain is coming down':'The rain has stopped')}}
  RUN.saveT-=dt;if(RUN.saveT<=0){RUN.saveT=10;saveCk()}
  if(BUS.cond<=0)endRun(false,'The bus is too damaged to drive and was towed back to the depot.');
  else if(BUS.fuel<=0&&BUS.v<.2)endRun(LV.cycle?false:false,'Out of '+(BUS.spec.fuel==='Battery'?'charge':'fuel')+'.');
}
function frame(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  if(MODE==='drive')step(dt);
  else if(MODE==='menu'){RUN.t+=dt;updateLights(RUN.t);updateTraffic(dt,RUN.t);genAhead(BUS.s+480);spawnTraffic(BUS.s)}
  if(BUS.model){busFrame(dt);cameraFrame(dt)}
  rainFrame(dt);audioFrame();if(MODE==='drive')hud(dt);
  R.render(scene,cam);
  requestAnimationFrame(frame);
}
/* save on the way out */
addEventListener('pagehide',()=>{saveCk();saveProg()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){saveCk();saveProg()}});
/* update check: compares this page's build stamp with the one on the server */
const BUILD=document.querySelector('meta[name=rr-build]')?.content||'';
async function checkUpdate(){
  if(!BUILD||!/^https?:/.test(location.protocol))return;
  try{const r=await fetch(location.href.split('#')[0],{cache:'no-store'});if(!r.ok)return;
    const m=(await r.text()).match(/<meta name="rr-build" content="([^"]+)"/);
    if(m&&m[1]!==BUILD){$('upd').hidden=false}}catch(e){}
}
$('upd').onclick=()=>{$('upd').firstChild.textContent='Updating…';saveCk();saveProg();location.reload()};
setInterval(checkUpdate,60000);setTimeout(checkUpdate,4000);
addEventListener('focus',checkUpdate);
window.RR={RUN,saveCk,checkUpdate,get BUILD(){return BUILD}};
function boot(data){
  if(data&&data.prog)Object.assign(PROG,data.prog);
  setSound();goMenu();
  requestAnimationFrame(t=>{last=t;frame(t);$('load').hidden=true});
}
window.claude?.hot?.snapshot?.(()=>({prog:PROG}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});

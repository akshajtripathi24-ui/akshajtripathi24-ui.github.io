/* ===== cameras, weather particles, menus, flow and the main loop ===== */
let garKind='All',MODE='load',last=0,camMode=PROG.cam||0,orbit=0,garIn=false,garSel=null;
const CAMS=['Chase camera','Driver cab','Passenger view','High camera'];
const camPos=new T.Vector3(),camLook=new T.Vector3(),_a=new T.Vector3(),_b=new T.Vector3();
let snapCam=true;
function nextCam(){camMode=(camMode+1)%4;PROG.cam=camMode;saveProg();say(CAMS[camMode]+(camMode===2&&BUS.spec.decks===2?' (top deck)':'')+' • drag to look around');snapCam=true;resetView()}
function cameraFrame(dt){
  const S=BUS.spec,m=BUS.model,inside=(MODE==='garage'&&garIn)||(MODE!=='menu'&&MODE!=='garage'&&(camMode===1||camMode===2));
  if(m.driver)m.driver.visible=!(MODE!=='menu'&&MODE!=='garage'&&camMode===1);
  let fov=60;
  const fy=BUS.ry+CAMI.yaw;
  if(MODE==='menu'||(MODE==='garage'&&!garIn)){
    orbit+=dt*(reduce||CAMI.pts.size?0:.1);const a=orbit+CAMI.yaw,r=(MODE==='garage'?S.L*.9+6:15.5)*CAMI.zoom,h=3+S.H*.4+CAMI.pitch*8;
    const ab=S.artic?(S.artic+.9)/2:0,cx=BUS.wx+Math.sin(BUS.ry)*ab,cz=BUS.wz+Math.cos(BUS.ry)*ab,r2=r+ab*.8;
    _a.set(cx+Math.sin(a)*r2,Math.max(.6,h),cz+Math.cos(a)*r2);_b.set(cx,S.H*.45,cz);
    // keep the orbiting camera out of the buildings: pull it back to the street side of the building line
    if(BUS.leg){const lp={x:0,s:0};toL(BUS.leg,_a.x,_a.z,lp);const lim=BFRONT-1.2;if(Math.abs(lp.x)>lim){const over=Math.abs(lp.x)-lim;lp.x=Math.sign(lp.x)*lim;const w=toW(BUS.leg,lp.x,lp.s);_a.x=w[0];_a.z=w[1];_a.y+=Math.min(6,over*.6)}}
    camPos.copy(_a);camLook.copy(_b);fov=50}
  else if(inside){
    const eye=MODE==='garage'||camMode===2?m.pEye:m.eye;m.g.updateMatrixWorld();camPos.copy(eye);(eye===m.eye?m.secs[0].g:m.secs[0].g).localToWorld(camPos);if(eye===m.eye&&MODE!=='garage')camPos.y+=PROG.seatH||0;
    if(MODE==='drive'){const tt=RUN.t,dsl=BUS.spec.fuel==='Diesel'?1:0;camPos.y+=Math.sin(tt*17)*.005*Math.min(1,BUS.v/8)+Math.sin(tt*29)*.0018*dsl+clamp(-BUS.lon*.006,-.03,.03);const rx=Math.cos(BUS.ry),rz=-Math.sin(BUS.ry),sw=clamp(BUS.lat*.006,-.04,.04);camPos.x+=rx*sw;camPos.z+=rz*sw}
    const look=fy+(camMode===1?BUS.steer*.3:0),pit=CAMI.pitch*.7-(camMode===1?.06:.02);
    camLook.set(camPos.x-Math.sin(look)*Math.cos(pit)*20,camPos.y-Math.sin(pit)*20,camPos.z-Math.cos(look)*Math.cos(pit)*20);
    fov=clamp((isTouch&&innerHeight>innerWidth?80:68)*CAMI.zoom,30,100);snapCam=true}
  else{const far=camMode===3,back=(far?26:12+S.L*.25+(S.artic?5:0))*CAMI.zoom,up=(far?12:3.6+S.H*.45)*Math.sqrt(CAMI.zoom)+CAMI.pitch*back*.55;
    const fx=-Math.sin(BUS.ry),fz=-Math.cos(BUS.ry);
    _a.set(BUS.wx+Math.sin(fy)*back,Math.max(.8,up),BUS.wz+Math.cos(fy)*back);_b.set(BUS.wx+fx*8,1.6+(far?0:S.H*.2),BUS.wz+fz*8);
    const k=snapCam?1:1-Math.exp(-dt*(CAMI.pts.size?14:4.5));camPos.lerp(_a,k);camLook.lerp(_b,snapCam?1:1-Math.exp(-dt*6));snapCam=false;
    fov=(innerHeight>innerWidth?72:58)+Math.min(8,BUS.v*.35)}
  cam.position.copy(camPos);
  if(RUN.shake>0&&!reduce){cam.position.x+=(Math.random()-.5)*RUN.shake*.6;cam.position.y+=(Math.random()-.5)*RUN.shake*.4;RUN.shake=Math.max(0,RUN.shake-dt*1.5)}
  cam.lookAt(camLook);if(Math.abs(cam.fov-fov)>.1){cam.fov+=(fov-cam.fov)*Math.min(1,dt*4);cam.updateProjectionMatrix()}
  sky.position.copy(cam.position);
  const d=sun.userData.dir||_a.set(.4,.8,-.4);
  sun.target.position.set(BUS.wx-Math.sin(BUS.ry)*15,0,BUS.wz-Math.cos(BUS.ry)*15);sun.position.copy(sun.target.position).addScaledVector(d,140);
  groundPlane.position.set(BUS.wx,-.02,BUS.wz);
}
function busFrame(dt){
  const m=BUS.model,S=BUS.spec;
  BUS.ky=(BUS.ky||0)+((BUS.kerbY||0)-(BUS.ky||0))*Math.min(1,dt*9);BUS.kr=(BUS.kr||0)+((BUS.kerbRoll||0)-(BUS.kr||0))*Math.min(1,dt*9);
  m.g.position.set(BUS.wx,-(BUS.kneel||0)*.05+BUS.ky,BUS.wz);m.g.rotation.y=BUS.ry;
  const roll=clamp(-BUS.lat*.008*(S.decks===2?1.6:1),-.06,.06)-(BUS.kneel||0)*.03+BUS.kr,pitch=clamp(BUS.lon*.004,-.03,.03);
  m.body.rotation.z+=(roll-m.body.rotation.z)*Math.min(1,dt*5);m.body.rotation.x+=(pitch-m.body.rotation.x)*Math.min(1,dt*5);
  if(m.rear)m.rear.rotation.y=angN(BUS.rry-BUS.ry);
  for(const w of m.wheels){w.t.rotation.x-=BUS.v*BUS.fdir*dt/.5;if(w.front)w.wg.rotation.y=-BUS.steer}
  if(m.sw)m.sw.rotation.z=-BUS.steer*14*.55;
  const braking=BUS.brk>0||BUS.v<.1;m.tailM.emissiveIntensity=braking?3:.35+ENV.night*1.2;
  m.rev.emissiveIntensity=BUS.fdir<0?2:0;
  BUS.indT+=dt;const on=((BUS.indT*2.6)|0)%2===0;
  m.im[0].emissiveIntensity=(BUS.ind<0||BUS.haz)&&on?3:0;m.im[1].emissiveIntensity=(BUS.ind>0||BUS.haz)&&on?3:0;
  if((BUS.ind||BUS.haz)&&on!==BUS.lastOn&&MODE==='drive')(on?SFX.tick:SFX.tock)();BUS.lastOn=on;
  const drv=MODE==='drive'||MODE==='pause',beam=drv?[0,2.2,4.2][BUS.head|0]:ENV.night>.3||ENV.rain>.3||ENV.fog>.3?2.2:0;for(const b of m.beams){b.intensity=beam;b.distance=drv&&BUS.head===2?130:70}
}
/* rain and snow */
const RAIN_N=lowGPU?700:1500,rainPos=new Float32Array(RAIN_N*6),rainGeo=new T.BufferGeometry();
rainGeo.setAttribute('position',new T.BufferAttribute(rainPos,3));
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:'#b9c6d3',transparent:true,opacity:.45,fog:false}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
const drops=[];for(let i=0;i<RAIN_N;i++)drops.push([rnd(-22,22),rnd(0,20),rnd(-22,22)]);
const SNOW_N=lowGPU?900:1800,snowPos=new Float32Array(SNOW_N*3),snowGeo=new T.BufferGeometry();snowGeo.setAttribute('position',new T.BufferAttribute(snowPos,3));
const flakeTex=(()=>{const[c,g]=canvas(32,32),gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.6)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32);return tex(c,1)})();
const snow=new T.Points(snowGeo,new T.PointsMaterial({map:flakeTex,size:.16,transparent:true,depthWrite:false,opacity:.95}));snow.frustumCulled=false;snow.visible=false;scene.add(snow);
const flakes=[];for(let i=0;i<SNOW_N;i++)flakes.push([rnd(-25,25),rnd(-2,18),rnd(-25,25),rnd(6.28),rnd(.6,1.3)]);
function weatherFrame(dt,t){
  rain.visible=ENV.rain>0&&!ENV.snow&&MODE!=='load';snow.visible=ENV.snow>0&&MODE!=='load';
  const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z;
  if(rain.visible){const vx=Math.sin(BUS.ry)*BUS.v*.04,vz=Math.cos(BUS.ry)*BUS.v*.04;
    for(let i=0;i<RAIN_N;i++){const p=drops[i];p[1]-=24*dt;if(p[1]<-cy){p[1]=rnd(12,20);p[0]=rnd(-22,22);p[2]=rnd(-22,22)}
      const o=i*6;rainPos[o]=cx+p[0];rainPos[o+1]=cy+p[1];rainPos[o+2]=cz+p[2];rainPos[o+3]=cx+p[0]+.04+vx;rainPos[o+4]=cy+p[1]+.75;rainPos[o+5]=cz+p[2]+vz}
    rainGeo.attributes.position.needsUpdate=true}
  if(snow.visible){for(let i=0;i<SNOW_N;i++){const p=flakes[i];p[1]-=p[4]*1.3*dt;p[3]+=dt*p[4];
      if(p[1]<-cy){p[1]=rnd(10,18);p[0]=rnd(-25,25);p[2]=rnd(-25,25)}
      const o=i*3;snowPos[o]=cx+p[0]+Math.sin(p[3])*.5;snowPos[o+1]=cy+p[1];snowPos[o+2]=cz+p[2]+Math.cos(p[3]*.8)*.5}
    snowGeo.attributes.position.needsUpdate=true}
}

/* ===== route choices for a level ===== */
function variants(lv){
  if(lv.cycle)return [{k:'F',name:'Free roam',desc:'Turn wherever you like. Pay by distance, forever.',every:2,turns:0,rate:6,slack:1,plan:[],km:0}];
  const r=seeded(lv.id*131+7),mk2=(k,name,desc,every,turns,rate,slack)=>{const plan=genPlan(turns,lv.id*977+k.charCodeAt(0)),blocks=lv.stops*every+2+turns*.4,km=blocks*.168;return {k,name,desc,every,turns,rate,slack,plan,km}};
  return [mk2('A','Direct','Stops close together and few turns. Short and quick.',1,1+(r()*2|0),5,1),
    mk2('B','Standard','The usual timetable, with a few turns across town.',2,2+(r()*2|0),6,1.04),
    mk2('C','Scenic','The long way round with lots of turns. More distance, more pay.',3,4+(r()*2|0),7,1.1)]}

/* ===== flow ===== */
function show(id){document.body.classList.toggle('drv',MODE==='drive'||MODE==='pause');document.body.classList.toggle('onNews',id==='sNews');for(const s of ['sMenu','sGarage','sHow','sPause','sRes','sNews','sSet','sStats'])$(s).hidden=s!==id;$('hud').hidden=!(MODE==='drive'||MODE==='pause');layHUD()}
function setupRun(lv,menu,ck,vi){
  LV=lv;setTime(lv.hour,lv);setSurface();
  clearPeds();for(const w of RUN.walkers){scene.remove(w.f);disposeMesh(w.f)}hideTix();
  const vs=variants(lv);vi=clamp(vi===undefined?PROG.variant:vi,0,vs.length-1);const V=vs[vi];
  Object.assign(RUN,{on:!menu,cash:0,fines:0,t:0,clock:lv.hour*3600,startClock:lv.hour*3600,served:0,missed:0,onTime:0,timed:0,comfSum:0,comfN:0,delivered:0,boarded:0,speedT:0,speedCd:0,walkers:[],cur:null,tix:null,boarding:null,shake:0,nextWeather:200,
    tickets:0,tixRev:0,mistakes:0,km:0,kmPay:0,rate:V.rate,every:V.every,slack:V.slack,plan:V.plan.slice(),planK:0,variant:vi,vname:V.name,dents:[],fineLog:[],turnsOk:0,offRoute:0,pedHits:0,limp:false,lowFuel:false,suspendT:0,walkT:0,walkCd:0,curbCd:0,doorWarn:0,sweep:0,engHint:0,darkT:0,wcFail:0,wcBoard:0,camFines:0,headT:0,headCd:0,pbT:0,tixBy:{},tips:0,tl:[],tlS:0,tlM:0,changeOk:0,iceT:0,iceSaid:0,thT:undefined,ltn:null,stormSaid:0,glare:0,glareSaid:0,adT:0,thumbs:[0,0],mayor:null,evDone:{},evT:rnd(40,70),stumbleCd:0,driveT:0,breakDue:false,breakT:0,breakCd:0,signSaid:{},idleT:0,lost:[],runner:null,radioT:rnd(50,90),talkT:rnd(25,40),bumpCd:0,prevBest:0,wrongT:0,wrongCd:0,wwCd:0,saveT:10,stopBase:ck?ck.next:0,prevLeg:null,genT:0,trimT:0,spawnT:0});
  if(ck){Object.assign(RUN,{cash:ck.cash,fines:ck.fines,served:ck.served,missed:ck.missed,onTime:ck.onTime,timed:ck.timed,delivered:ck.delivered,boarded:ck.boarded,tickets:ck.tickets||0,tixRev:ck.tixRev||0,mistakes:ck.mistakes||0,km:ck.km||0,kmPay:ck.kmPay||0,
    comfSum:ck.comfSum,comfN:ck.comfN,clock:ck.clock,startClock:ck.clock-18*ck.next,t:ck.t||0,plan:genPlan(ck.turnsLeft||0),planK:0})}
  if(ck){const b=BUSES.find(x=>x.id===ck.bus);if(b&&busUnlocked(b))PROG.bus=ck.bus}
  BUS.leg=null;BUS.wx=BUS.wz=0;BUS.s=0;
  const root=clearWorld(ck?ck.next:0);buildBus();
  Object.assign(BUS,{v:0,fdir:1,steer:0,doorOpen:false,doors:0,fuel:100,cond:100,comfort:100,riders:[],lat:0,lon:0,hitCd:0,ind:0,indT:0,rpm:700,thr:0,brk:0,kneel:0,kneelOn:false,pull:0,pv:null,kerbY:0,kerbRoll:0,walkN:0,ky:0,kr:0,engOn:!!menu,crank:0,ramp:0,rampOn:false,intOn:!!menu,pbrake:!menu,haz:false,head:0,lim:false,mg:1,cruise:0,ret:0,idleOff:false,rearOnly:false,wip:3,mist:0,demist:false,temp:.35,sign:!!menu,horn:false});setSignTex();moreReset(lv,menu);ANN.last=-1;ANN.q=null;emergencyOff();clearDebris();RUN.emT=undefined;
  placeBus(root,LANES[3],menu?26:0,0);
  genAll();
  if(ck){Object.assign(BUS,{cond:ck.cond,fuel:Math.max(ck.fuel,8),comfort:ck.comfort});for(const r of ck.riders)addRider(r.dest,r.type||'adult')}
  else if(!menu){const n=2+(Math.random()*3|0);for(let i=0;i<n;i++)addRider(Math.random()*Math.min(3,(lv.cycle?4:lv.stops)-1)|0,wpick(lv.mix))}
  spawnTraffic(true);
  for(const k in hc)delete hc[k];buildCluster();buildDamage();$('hLvl').textContent=(lv.cycle?'Endless':'Route '+lv.route)+' • '+lv.name;$('msg').innerHTML='';snapCam=true;resetView();
}
function lvById(id){return id===0?ENDLESS:id===1000?dailyLevel():LEVELS.find(l=>l.id===id)}
function goMenu(){emergencyOff();if(MODE==='drive'||MODE==='pause')saveCk();MODE='menu';setupRun(LEVELS[0],true);renderMenu();renderCont();show('sMenu')}
function startLevel(lv,ck,vi){au();if(!ck)clearCk();MODE='drive';setupRun(lv,false,ck,vi);show(null);cv.focus({preventScroll:true});
  if(ck)say('Welcome back: stop '+(ck.next+1)+(lv.cycle?'':' of '+lv.stops),'good');else{say(lv.name+' ('+RUN.vname+'): drive safely');managerStart()}saveCk()}
function pause(){if(MODE!=='drive')return;emergencyOff();pauseSum();$('pEnd').hidden=!LV.cycle;MODE='pause';for(const k in INP)if(k!=='tSteer')INP[k]=0;show('sPause')}
function resume(){if(MODE!=='pause')return;MODE='drive';show(null);cv.focus({preventScroll:true})}
function endRun(ok,why){
  if(MODE!=='drive')return;emergencyOff();MODE='result';RUN.on=false;clearCk();hideTix();
  endExtras(ok);
  const comf=RUN.comfN?RUN.comfSum/RUN.comfN:100,ont=RUN.timed?RUN.onTime/RUN.timed:1;
  let stars=0;if(ok){stars=1;if(RUN.missed===0&&BUS.cond>=60){stars=2;if(ont>=.75&&comf>=70&&RUN.fines-3*RUN.offRoute<=0&&RUN.mistakes<=1)stars=3}}
  const id=LV.id;
  if(ok&&!LV.cycle&&!LV.daily&&!LV.lesson)PROG.stars[id]=Math.max(PROG.stars[id]||0,stars);
  const score=Math.round(RUN.cash*100)/100,best=PROG.best[id]||0;RUN.prevBest=best;if(score>best)PROG.best[id]=score;PROG.bank=(PROG.bank||0)+Math.max(0,score);saveProg();
  $('rTitle').textContent=LV.cycle?'Shift over':ok?'Route complete':'Route abandoned';
  $('rWhy').textContent=why||(ok?'Every rider is off at the depot.':'');
  $('rStars').innerHTML=LV.cycle?'':[1,2,3].map(i=>i<=stars?'★':'<i>★</i>').join('');
  const dn=[0,1,2].map(s=>RUN.dents.filter(d=>d.sev===s).length);
  const fm=v=>(v<0?'−$':'$')+Math.abs(v).toFixed(2);
  const cells=[['big','Money earned',fm(score)],['','Tickets sold',RUN.tickets],['','Ticket money','$'+RUN.tixRev.toFixed(2)],['','Ticket mistakes',RUN.mistakes],['','Distance',RUN.km.toFixed(2)+' km'],['','Distance pay','$'+RUN.kmPay.toFixed(2)],
    ['','Riders delivered',RUN.delivered],['','On time',RUN.timed?RUN.onTime+' of '+RUN.timed:'–'],['','Missed stops',RUN.missed],['','Turns made',RUN.turnsOk+(RUN.offRoute?' ('+RUN.offRoute+' off route)':'')],['','Ride comfort',Math.round(comf)+'%'],['','Bus condition',Math.round(BUS.cond)+'%'],
    ['','Lost property',RUN.lost.length?RUN.lost.length+' handed in (+$'+RUN.lost.length*5+')':'None'],['','Tips',(RUN.tips||0)?'$'+RUN.tips.toFixed(2):'–'],['','Thumbs',RUN.thumbs[0]+' up, '+RUN.thumbs[1]+' down'],['','Dents',dn[0]+dn[1]+dn[2]?dn[0]+' small, '+dn[1]+' medium, '+dn[2]+' big':'None'],['','Fines','$'+RUN.fines]];
  $('rGrid').innerHTML=cells.map(c=>'<div class="'+c[0]+'"><b>'+c[1]+'</b><span>'+c[2]+'</span></div>').join('');
  const nx=LEVELS.find(l=>l.id===id+1);$('rNext').hidden=!(ok&&nx&&lvOpen(nx));$('rNext').onclick=()=>nx&&startLevel(nx);
  showReviews(ok,comf,ont);afterRun(ok,stars,score,comf,ont);afterRun5(ok);afterRun51(ok);afterRun53(ok,stars,score,comf,ont);
  if(ok&&stars)SFX.chime();show('sRes');
}
/* menu: districts, levels and route choices */
let menuD=-2,menuR=0;const REGIONS=['The city','Beyond the city','Far and wide'];
function lvOpen(l){if(l.cycle||l.id===1)return true;if((PROG.stars[l.id-1]||0)>0)return true;if(l.n===0&&totalStars()>=l.d*10)return true;return false}
function distOpen(d){return d===0||lvOpen(LEVELS[d*10])||LEVELS.slice(d*10,d*10+10).some(l=>(PROG.stars[l.id]||0)>0)}
function renderMenu(){
  if(menuD===-2){const sel=lvById(PROG.sel)||LEVELS[0];menuD=sel.cycle?-1:sel.d}
  put('career','Career: '+totalStars()+' of '+LEVELS.length*3+' stars • $'+Math.round(PROG.bank||0)+' earned • '+BUSES.filter(busUnlocked).length+' of '+BUSES.length+' buses');
  const reg=menuD<0?(menuR||0):Math.floor(menuD/10);menuR=reg;
  $('regs').innerHTML=REGIONS.map((R,i)=>'<button type="button" class="rg'+(i===reg?' sel':'')+'" data-r="'+i+'"><b>'+R+'</b><span>Levels '+(i*100+1)+' to '+(i*100+100)+'</span></button>').join('');
  for(const b of $('regs').querySelectorAll('button'))b.onclick=()=>{const r=+b.dataset.r;let d=r*10;for(let k=r*10+9;k>=r*10;k--)if(distOpen(k)){d=k;break}menuD=d;const l=LEVELS.slice(d*10,d*10+10).filter(lvOpen).pop()||LEVELS[d*10];PROG.sel=l.id;saveProg();renderMenu()};
  $('dtabs').innerHTML=DISTRICTS.map((D,d)=>[D,d]).filter(([D,d])=>Math.floor(d/10)===reg).map(([D,d])=>{const st=LEVELS.slice(d*10,d*10+10).reduce((a,l)=>a+(PROG.stars[l.id]||0),0),open=distOpen(d);
    return '<button type="button" class="dt'+(menuD===d?' sel':'')+'" data-d="'+d+'" style="--c:'+D.col+'"'+(open?'':' disabled title="Earn '+d*10+' stars to open"')+'><b>'+D.name+'</b><span>'+(open?st+'/30 ★':'🔒 '+d*10+' ★')+'</span></button>'}).join('')+
    '<button type="button" class="dt'+(menuD===-1?' sel':'')+'" data-d="-1" style="--c:#ffc53d"><b>Endless</b><span>Free roam</span></button>';
  for(const b of $('dtabs').querySelectorAll('button'))b.onclick=()=>{menuD=+b.dataset.d;const l=menuD<0?ENDLESS:LEVELS.slice(menuD*10,menuD*10+10).filter(lvOpen).pop()||LEVELS[menuD*10];PROG.sel=l.id;saveProg();renderMenu()};
  const list=menuD<0?[ENDLESS]:LEVELS.slice(menuD*10,menuD*10+10);
  $('levels').innerHTML=list.map(l=>{const open=lvOpen(l),st=PROG.stars[l.id]||0;
    return '<button type="button" class="lt'+(PROG.sel===l.id?' sel':'')+'" data-id="'+l.id+'"'+(open?'':' disabled')+'><span class="n">'+(l.cycle?'∞':l.fin?'★ '+(l.n+1):l.n+1)+'</span><span class="t">'+(open?l.name:'Locked')+'</span><span class="s">'+(l.cycle?'Best $'+Math.round(PROG.best[0]||0):[1,2,3].map(k=>k<=st?'★':'<i>★</i>').join(''))+'</span></button>'}).join('');
  for(const b of $('levels').querySelectorAll('button'))b.onclick=()=>{PROG.sel=+b.dataset.id;saveProg();renderMenu()};
  const l=lvById(PROG.sel);
  if(!l||!lvOpen(l)){$('lvInfo').hidden=true;return}
  $('lvInfo').hidden=false;
  $('lvName').textContent=(l.cycle?'Endless shift':'Level '+l.id+': '+l.name);
  $('lvDesc').textContent=lvDesc(l);
  const tags=l.cycle?['Day to night','Changing weather','Limit '+limTxt(l.limit)]:[timeWord(l.hour),weatherWord(l),trafficWord(l.traffic)].concat(isRush(l.hour)?['Rush hour']:[],['Limit '+limTxt(l.limit),l.stops+' stops','Route '+l.route]);
  $('lvTags').innerHTML=tags.map(t=>'<span class="tag">'+t+'</span>').join('');
  const vs=variants(l);if(PROG.variant>=vs.length)PROG.variant=0;
  $('variants').innerHTML=vs.map((v,i)=>'<button type="button" class="vr'+(i===PROG.variant?' sel':'')+'" data-i="'+i+'"><b>'+v.name+'</b><span>'+v.desc+'</span><em>'+(l.cycle?'$'+v.rate+' per km':v.km.toFixed(1)+' km • '+v.turns+' turn'+(v.turns>1?'s':'')+' • about $'+Math.round(v.km*v.rate)+' distance pay')+'</em></button>').join('');
  for(const b of $('variants').querySelectorAll('button'))b.onclick=()=>{PROG.variant=+b.dataset.i;saveProg();renderMenu()};
  $('lvGo').onclick=()=>startLevel(l,null,PROG.variant);
}
function renderCont(){renderDaily();renderVer();renderCareer53();const c=loadCk(),b=$('mCont');if(!c){b.hidden=true;return}const lv=lvById(c.lv);if(!lv){b.hidden=true;return}
  b.hidden=false;b.textContent='Continue '+lv.name+' • stop '+(c.next+1)+(lv.cycle?'':' of '+lv.stops)+' • $'+Math.round(c.cash);b.onclick=()=>startLevel(lv,c,c.variant)}
/* garage with a live 3D preview */
function openGarage(){MODE='garage';garSel=BUS.spec.id;garIn=false;setupRunGarage();renderGarage();renderUpgrades();show('sGarage');resetView()}
function setupRunGarage(){const spec=BUSES.find(b=>b.id===garSel)||BUSES[0];previewBus(spec);placeBus(BUS.leg,LANES[3],26,0)}
function renderGarage(){
  const spec=BUSES.find(b=>b.id===garSel),ok=busUnlocked(spec),ts=totalStars();
  const KINDS=['All','Single deck','Double deck','Articulated','Zero emission','Coach and special'];
  $('gKinds').innerHTML=KINDS.map(k=>'<button type="button" class="'+(garKind===k?'sel':'')+'" data-k="'+k+'">'+k+' <span>'+(k==='All'?BUSES.length:BUSES.filter(b=>busKind(b)===k).length)+'</span></button>').join('');
  for(const el of $('gKinds').querySelectorAll('button'))el.onclick=()=>{garKind=el.dataset.k;renderGarage()};
  $('buses').innerHTML=BUSES.filter(b=>garKind==='All'||busKind(b)===garKind||b.id===garSel).map(b=>{const o=busUnlocked(b);return '<button class="bc'+(garSel===b.id?' sel':'')+(PROG.bus===b.id?' use':'')+'" type="button" data-id="'+b.id+'"><span class="sw" style="background:'+busPaint(b)+'"></span><span class="t">'+b.name+'</span><span class="d">'+(o?(PROG.bus===b.id?'Driving now':b.fuel):'🔒 '+b.unlock+' ★')+'</span></button>'}).join('');
  for(const el of $('buses').querySelectorAll('button'))el.onclick=()=>{garSel=el.dataset.id;setupRunGarage();renderGarage()};
  const bar=(n,v)=>'<span>'+n+'</span><div class="bar"><i style="width:'+Math.round(clamp(v,0,1)*100)+'%"></i></div>';
  $('gName').textContent=spec.name;$('gDesc').textContent=spec.desc;
  $('gStats').innerHTML=bar('Seats',BUS.model.seats.length/60)+bar('Top speed',spec.top/21)+bar('Acceleration',spec.acc/2.3)+bar('Brakes',spec.brk/6.8)+bar('Handling',spec.agil/1.28);
  $('gMeta').textContent=BUS.model.seats.length+' seats • '+(spec.artic?(spec.L+spec.artic+.9).toFixed(1):spec.L.toFixed(1))+' m long • '+spec.fuel+(spec.decks===2?' • two decks':'');
  $('paints').innerHTML=PAINTS.concat([spec.paint].filter(c=>!PAINTS.includes(c))).map(c=>'<button type="button" aria-label="Paint '+c+'" class="'+(busPaint(spec)===c?'sel':'')+'" style="background:'+c+'" data-c="'+c+'"></button>').join('');
  for(const el of $('paints').querySelectorAll('button'))el.onclick=()=>{PROG.paints[spec.id]=el.dataset.c;saveProg();setupRunGarage();renderGarage()};
  $('gSel').disabled=!ok||PROG.bus===spec.id;$('gSel').textContent=!ok?'Earn '+spec.unlock+' stars to unlock ('+ts+' now)':PROG.bus===spec.id?'Selected':'Drive this bus';
  $('gIn').textContent=garIn?'Outside view':'Inside view';
  renderCare(spec);
}
$('gSel').onclick=()=>{PROG.bus=garSel;saveProg();renderGarage()};
$('gIn').onclick=()=>{garIn=!garIn;resetView();renderGarage()};
function setSound(){const on=PROG.sound;$('mSnd2').textContent=on?'Sound on':'Sound off';$('bSnd').setAttribute('aria-label',on?'Sound on':'Sound off');$('bSnd').style.opacity=on?1:.5;if(AU.out)AU.out.gain.value=on?1:0}
$('mGarage').onclick=openGarage;$('gBack').onclick=()=>{MODE='menu';setupRun(LEVELS[0],true);renderMenu();renderCont();show('sMenu')};
$('mHow').onclick=()=>show('sHow');$('hBack').onclick=()=>show('sMenu');
$('mSnd2').onclick=$('bSnd').onclick=()=>{au();PROG.sound=!PROG.sound;saveProg();setSound()};
$('bPause').onclick=pause;$('bCam').onclick=nextCam;$('bView').onclick=resetView;
$('pRes').onclick=resume;$('pEnd').onclick=()=>{MODE='drive';endRun(true,'Shift over: '+RUN.km.toFixed(1)+' km driven and '+RUN.delivered+' riders delivered.')};$('pRetry').onclick=()=>{clearCk();startLevel(LV,null,RUN.variant)};$('pMenu').onclick=goMenu;
$('rRetry').onclick=()=>startLevel(LV,null,RUN.variant);$('rMenu').onclick=goMenu;

function step(dt){
  RUN.t+=dt;RUN.clock+=dt;
  const pf=BUS.s+BUS.spec.L/2*Math.cos(BUS.yaw);
  physics(dt);rules(dt,pf);updateLights(RUN.t);updateTraffic(dt,RUN.t);pedFrame(dt,RUN.t);stops(dt);extrasStep(dt);
  if(MODE!=='drive')return;
  RUN.genT-=dt;if(RUN.genT<=0){RUN.genT=.2;genAll(1)}
  RUN.trimT-=dt;if(RUN.trimT<=0){RUN.trimT=1;trimWorld()}
  RUN.spawnT-=dt;if(RUN.spawnT<=0){RUN.spawnT=.4;spawnTraffic(false)}
  if(LV.cycle){const h=(LV.hour+RUN.t/60)%24;if(Math.abs(h-ENV.hour)>.02)setTime(h);
    if(RUN.t>RUN.nextWeather){RUN.nextWeather=RUN.t+rnd(150,260);const r=ENV.rain?0:rnd(.5,1);setTime(ENV.hour,{rain:r,fog:r&&Math.random()<.3?.4:0,snow:0});setSurface();say(r?'Rain is coming down':'The rain has stopped')}}
  RUN.saveT-=dt;if(RUN.saveT<=0){RUN.saveT=10;saveCk()}
  if(BUS.cond<=0)endRun(false,'The bus is too damaged to drive and was towed back to the depot.');
  else if(BUS.fuel<=0&&BUS.v<.2)endRun(false,'Out of '+(BUS.spec.fuel==='Battery'?'charge':BUS.spec.fuel==='Hydrogen'?'hydrogen':BUS.spec.fuel==='Overhead wire'?'battery':'fuel')+'.');
}
function frame(now){
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  if(MODE==='drive')step(dt);
  else if(MODE==='menu'||MODE==='garage'){RUN.t+=dt;updateLights(RUN.t);updateTraffic(dt,RUN.t);RUN.genT=(RUN.genT||0)-dt;if(RUN.genT<=0){RUN.genT=.5;genAll(1);spawnTraffic(false)}}
  if(BUS.model){busFrame(dt);cameraFrame(dt)}
  extrasFrame(dt);moreFrame(dt);weatherFrame(dt,now/1000);audioFrame();if(MODE==='drive'){hud(dt);moreHud(dt)}
  R.render(scene,cam);rearCamRender();
  requestAnimationFrame(frame);
}
/* save on the way out */
addEventListener('pagehide',()=>{saveCk();saveProg()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){saveCk();saveProg()}});
/* update check: compares this page's build stamp with the one on the server */
const BUILD=document.querySelector('meta[name=rr-build]')?.content||'';
async function checkUpdate(){
  if(!BUILD||!/^https?:/.test(location.protocol)||UPD.checking)return;
  UPD.checking=true;renderUpdState();
  try{const r=await fetch(location.href.split('#')[0],{cache:'no-store'});if(r.ok){const html=await r.text();
    const m=html.match(/<meta name="rr-build" content="([^"]+)"/),v=html.match(/<meta name="rr-version" content="([^"]+)"/);
    const newer=!!(m&&m[1]!==BUILD&&!m[1].includes('BUILD'));
    UPD.latest={build:m&&m[1],v:v?v[1]:null,newer};
    if(newer){$('upd').hidden=false;$('updV').textContent=v&&v[1]!==VERSION?' to version '+v[1]:''}}}catch(e){}
  UPD.checking=false;renderUpdState();
}
$('upd').onclick=doUpdate;
$('nUpd').onclick=()=>{au();if(UPD.latest&&UPD.latest.newer)doUpdate();else checkUpdate()};
$('mNews').onclick=openNews;$('nBack').onclick=()=>show('sMenu');
setInterval(checkUpdate,60000);setTimeout(checkUpdate,4000);addEventListener('focus',checkUpdate);
window.RR={RUN,BUS,W,saveCk,checkUpdate,endRun,startLevel,LEVELS,ENDLESS,BUSES,PROG,get MODE(){return MODE},get LV(){return LV},dbg:{CAMI,PEDS,knock,R,step,busFrame,toggleKneel,spawnEmergency,UPGRADES,INP,routeChain,toL,toW,nextStop,inBay,needsStop,toggleDoors,wantTicket,TICKETS,LANES,CURB,dentAt,lvById,startEngine,toggleRamp,toggleSaloon,moreBlock,shiftM,toggleCruise,cycleRet,setSign,wear,dailyLevel,ACH,variants,setupRun,goMenu,openGarage,EV,evPick,routeEvent,cashStep,changePick,stumbleStep,cycleWip,toggleDemist,flashHead,hornDown,hornUp,rearCam:()=>RCAM,divBlock,divStep,bigMap,gpsZoom,radioToggle,lessonLevel,padStep,CABR,CIN,rankOf,chal,afterRun53,renderCareer53,medalFor,railBlock,railStep,v52Block,ruleStep52,trafficStep,addAgent,seasonBlock},get BUILD(){return BUILD},sellTicket,nextCam,setInd};
function boot(data){
  if(data&&data.prog)Object.assign(PROG,data.prog);
  setSound();applySettings();goMenu();
  // after an update, show what changed once
  if(PROG.seenVer&&PROG.seenVer!==VERSION)openNews();
  if(PROG.seenVer!==VERSION){PROG.seenVer=VERSION;saveProg()}
  requestAnimationFrame(t=>{last=t;frame(t);$('load').hidden=true;window.RRready=1});
}
window.claude?.hot?.snapshot?.(()=>({prog:PROG}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});

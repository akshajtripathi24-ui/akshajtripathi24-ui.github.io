/* ===== the player's bus, stops, rules ===== */
const BUS={spec:BUSES[0],model:null,s:0,x:LANES[3],yaw:0,v:0,fdir:1,steer:0,thr:0,brk:0,doors:0,doorOpen:false,fuel:100,cond:100,comfort:100,riders:[],lat:0,lon:0,skid:false,hitCd:0,curbT:0,indT:0,ind:0};
const INP={left:0,right:0,gas:0,brake:0,tSteer:null,tGas:0,tBrake:0};
const RUN={on:false,cash:0,fines:0,t:0,clock:0,startClock:0,served:0,missed:0,onTime:0,timed:0,comfSum:0,comfN:0,delivered:0,boarded:0,speedT:0,speedCd:0,queue:[],qT:0,walkers:[],res:null,nextWeather:0};
let PROG={stars:{},best:{},bus:'city',paint:PAINTS[0],sound:true,cam:0};
try{Object.assign(PROG,JSON.parse(localStorage.getItem('routerush3')||'{}'))}catch(e){}
function saveProg(){try{localStorage.setItem('routerush3',JSON.stringify(PROG))}catch(e){}}
/* mid-route checkpoint: saved at every stop and whenever the page is hidden, closed or updated */
const CK_KEY='routerush3run';
function loadCk(){try{const c=JSON.parse(localStorage.getItem(CK_KEY)||'null');if(c&&(c.lv===0||LEVELS.some(l=>l.id===c.lv)))return c}catch(e){}return null}
function saveCk(){
  if(!RUN.on||(MODE!=='drive'&&MODE!=='pause'))return;
  const nx=nextStop(),next=RUN.cur?RUN.cur.idx+1:nx?nx.idx:W.stopN;
  if(LV.stops!==Infinity&&next>=LV.stops)return;
  const c={lv:LV.id,next,cash:RUN.cash,fines:RUN.fines,served:RUN.served,missed:RUN.missed,onTime:RUN.onTime,timed:RUN.timed,delivered:RUN.delivered,boarded:RUN.boarded,
    comfSum:RUN.comfSum,comfN:RUN.comfN,clock:RUN.clock,t:RUN.t,dist:RUN.dist0+Math.max(0,BUS.s),cond:BUS.cond,fuel:BUS.fuel,comfort:BUS.comfort,riders:BUS.riders.map(r=>({dest:Math.max(r.dest,next)})),bus:BUS.spec.id,when:Date.now()};
  try{localStorage.setItem(CK_KEY,JSON.stringify(c))}catch(e){}
}
function clearCk(){try{localStorage.removeItem(CK_KEY)}catch(e){}}
function busUnlocked(b){return !b.unlock||(PROG.stars[b.unlock]||0)>0}

function buildBus(){
  if(BUS.model)scene.remove(BUS.model.g);
  let spec=BUSES.find(b=>b.id===PROG.bus)||BUSES[0];if(!busUnlocked(spec))spec=BUSES[0];
  BUS.spec=spec;BUS.model=busModel(spec,PROG.paint);scene.add(BUS.model.g);
}
function busCorners(x,s,yaw,hl,hw){const fx=Math.sin(yaw),fs=Math.cos(yaw),rx=Math.cos(yaw),rs=-Math.sin(yaw),o=[];
  for(const a of [-1,1])for(const b of [-1,1])o.push([x+fx*a*hl+rx*b*hw,s+fs*a*hl+rs*b*hw]);return o}
function obbHit(ax,as,ayaw,ahl,ahw,bx,bs,byaw,bhl,bhw){
  const axes=[[Math.sin(ayaw),Math.cos(ayaw)],[Math.cos(ayaw),-Math.sin(ayaw)],[Math.sin(byaw),Math.cos(byaw)],[Math.cos(byaw),-Math.sin(byaw)]];
  const ca=busCorners(ax,as,ayaw,ahl,ahw),cb=busCorners(bx,bs,byaw,bhl,bhw);let best=1e9,bn=null;
  for(const n of axes){let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
    for(const p of ca){const d=p[0]*n[0]+p[1]*n[1];a0=Math.min(a0,d);a1=Math.max(a1,d)}
    for(const p of cb){const d=p[0]*n[0]+p[1]*n[1];b0=Math.min(b0,d);b1=Math.max(b1,d)}
    const o=Math.min(a1,b1)-Math.max(a0,b0);if(o<=0)return null;
    if(o<best){best=o;const ac=(a0+a1)/2,bc=(b0+b1)/2;bn=ac<bc?[-n[0],-n[1]]:[n[0],n[1]]}}
  return {d:best,n:bn};
}
function nextStop(){for(const st of W.stops)if(st.state==='ahead'||st.state==='serving')return st;return null}
function inBay(st){const hl=BUS.spec.L/2;return BUS.s+hl<=st.s+st.len+2&&BUS.s-hl>=st.s-2&&BUS.x>LANES[3]-1&&Math.abs(BUS.yaw)<.14}
function needsStop(st){return st.terminus||st.waiting.length>0||BUS.riders.some(r=>r.dest===st.idx)}
function fmtClock(sec){sec=Math.floor(sec);const h=Math.floor(sec/3600)%24,m=Math.floor(sec/60)%60,s=sec%60;return h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')}
function fmtDur(sec){sec=Math.round(Math.abs(sec));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
function stopDue(st){if(!st.due)st.due=RUN.startClock+35+(st.s+20)/LV.sched+18*st.idx;return st.due}

function fine(amount,text){RUN.fines+=amount;RUN.cash-=amount;say(text+'  −$'+amount,'bad');SFX.buzz()}

function physics(dt){
  const S=BUS.spec,v=BUS.v,grip=ENV.wet?.58:.88;
  // steering wheel
  const lim=clamp(.62/(1+v/4.5),.06,.62);
  const steerIn=INP.tSteer!==null?INP.tSteer:(INP.right-INP.left);
  const rate=steerIn!==0?(INP.tSteer!==null?2.5:.95*S.agil/(1+v/12)):1.5/(1+v/16);
  BUS.steer+=clamp(steerIn*lim-BUS.steer,-rate*dt,rate*dt);
  // pedals
  let gas=Math.max(INP.gas,INP.tGas),brk=Math.max(INP.brake,INP.tBrake);
  if(BUS.doorOpen||BUS.doors>.05){if(gas>0&&!RUN.doorWarn){say('Close the doors to drive','bad');RUN.doorWarn=2.5}gas=0;brk=Math.max(brk,.6)}
  RUN.doorWarn=Math.max(0,(RUN.doorWarn||0)-dt);
  if(BUS.fuel<=0)gas=0;
  BUS.thr=gas;BUS.brk=brk;
  const top=BUS.fdir>0?S.top:4.2,acc=BUS.fdir>0?S.acc:1.2;
  let a=gas*acc*Math.max(0,1-(v/top)**2);
  a-=brk*S.brk*(grip/.88);
  a-=(gas?0:.32)+.0035*v*v;
  if(v<.05&&gas===0)a=Math.min(a,0);
  BUS.v=Math.max(0,v+a*dt);
  BUS.lon=(BUS.v-v)/Math.max(dt,1e-3);
  // yaw from bicycle model, limited by tyre grip
  let r=BUS.v*BUS.fdir/S.wb*Math.tan(BUS.steer);
  const latMax=grip*9.8*.62,lat=Math.abs(BUS.v*r);
  BUS.skid=lat>latMax&&BUS.v>4;
  if(BUS.skid)r*=latMax/lat;
  BUS.lat=BUS.v*r;
  BUS.yaw+=r*dt;BUS.yaw*=1-Math.min(.03,dt*.02*(BUS.v>1?0:1));
  BUS.yaw=clamp(BUS.yaw,-1.2,1.2);
  BUS.s+=BUS.v*BUS.fdir*Math.cos(BUS.yaw)*dt;
  BUS.x+=BUS.v*BUS.fdir*Math.sin(BUS.yaw)*dt;
  // fuel
  const ev=S.fuel==='Battery';
  BUS.fuel-=(.05+gas*.16+BUS.v*.006)*dt*(LV.cycle?.5:1);
  if(ev&&brk&&BUS.v>1)BUS.fuel=Math.min(100,BUS.fuel+brk*BUS.v*.012*dt);
  // curbs
  const hl=S.L/2,hw=S.Wd/2,cs=busCorners(BUS.x,BUS.s,BUS.yaw,hl,hw);
  let mx=-1e9,mn=1e9;for(const p of cs){mx=Math.max(mx,p[0]);mn=Math.min(mn,p[0])}
  const lim2=CURB-.08;
  if(mx>lim2||mn<-lim2){
    const pen=mx>lim2?mx-lim2:mn+lim2;BUS.x-=pen;BUS.yaw*=.85;
    if(BUS.v>1.5){BUS.v*=1-dt*1.2;BUS.cond-=dt*1.8;BUS.comfort-=dt*12;BUS.curbT+=dt;if(!(RUN.curbCd>0)){say('Scraping the kerb','bad');SFX.scrape();RUN.curbCd=3}}
  }
  RUN.curbCd=(RUN.curbCd||0)-dt;
  // collisions with traffic
  BUS.hitCd-=dt;
  for(const A of TR.a){
    if(Math.abs(A.s-BUS.s)>hl+A.len/2+3)continue;
    const ay=A.cross?Math.PI/2:0;
    const h=obbHit(BUS.x,BUS.s,BUS.yaw,hl,hw,A.x,A.s,ay,A.len/2,A.w/2);
    if(!h)continue;
    BUS.x+=h.n[0]*h.d;BUS.s+=h.n[1]*h.d;
    const bvx=BUS.v*BUS.fdir*Math.sin(BUS.yaw),bvs=BUS.v*BUS.fdir*Math.cos(BUS.yaw);
    const avx=A.cross?A.v*Math.sign(A.vx):0,avs=A.cross||A.stat?0:A.v*A.dir;
    const dv=Math.abs((bvx-avx)*h.n[0]+(bvs-avs)*h.n[1]);
    if(BUS.hitCd<=0&&dv>.6){
      const big=dv>=2.5,dmg=big?Math.round(clamp(dv*3.2,4,40)):1;BUS.cond-=dmg;BUS.comfort-=Math.min(40,dmg*1.5);BUS.hitCd=big?.8:1.6;
      BUS.v*=.3;RUN.shake=big?.5:.15;SFX.crash(dv);
      if(big){RUN.cash-=15;RUN.fines+=15;say('Crash! −'+dmg+'% condition, −$15','bad')}else say('Bump! Keep your distance','bad');
      if(A.kind!=='works'){A.stat=true;A.v=0;A.crashed=true;if(A.cross){A.vx=0}}
    }
  }
  // comfort
  const jl=Math.max(0,Math.abs(BUS.lat)-2.4),jo=Math.max(0,-BUS.lon-3.2)+Math.max(0,BUS.lon-2.4);
  BUS.comfort=clamp(BUS.comfort-(jl*7+jo*5)*dt+(jl+jo===0?1.2*dt:0),0,100);
  RUN.comfSum+=BUS.comfort*dt;RUN.comfN+=dt;
  BUS.cond=Math.max(0,BUS.cond);
}

function rules(dt,prevFront){
  const front=BUS.s+BUS.spec.L/2;
  for(const I of W.inters){const line=I.c-CROSSW/2-4.1;
    if(prevFront<line&&front>=line&&BUS.fdir>0&&BUS.x>-1){if(I.state==='r'&&!I.ran){I.ran=true;fine(20,'Ran a red light')}}}
  const kmh=BUS.v*3.6;
  if(kmh>LV.limit+6){RUN.speedT+=dt}else RUN.speedT=Math.max(0,RUN.speedT-dt*2);
  RUN.speedCd-=dt;
  if(RUN.speedT>2.5&&RUN.speedCd<=0){fine(10,'Speeding');RUN.speedCd=10;RUN.speedT=0}
}

function stops(dt){
  const st=nextStop();
  if(st){
    stopDue(st);
    const dist=st.s-(BUS.s+BUS.spec.L/2);
    if(!st.req&&dist<240&&BUS.riders.some(r=>r.dest===st.idx)){st.req=true;SFX.bell();say('Stop requested: '+st.name)}
    if(st.state==='ahead'&&BUS.s-BUS.spec.L/2>st.s+st.len+2){
      if(needsStop(st)){st.state='missed';RUN.missed++;BUS.comfort=Math.max(0,BUS.comfort-10);say('Missed '+st.name+' — riders complained','bad');SFX.buzz();
        const nx=W.stops.find(o=>o.idx===st.idx+1);for(const r of BUS.riders)if(r.dest===st.idx)r.dest=nx?nx.idx:r.dest;}
      else{st.state='skipped';say('No one at '+st.name+' — passed')}
      if(LV.cycle&&RUN.missed>=5)return endRun(false,'Five missed stops, and the depot took you off the route.');
    }
  }
  // doors animation
  const target=BUS.doorOpen?1:0;BUS.doors+=clamp(target-BUS.doors,-dt*1.6,dt*1.6);
  for(const d of BUS.model.doors)d.m.position.z=d.z0+d.k*BUS.doors*.5,d.m.position.x=BUS.spec.Wd/2+.03+BUS.doors*.12;
  // boarding / alighting queue
  if(BUS.doorOpen&&BUS.doors>.9&&RUN.cur){
    const c=RUN.cur;RUN.qT-=dt;
    if(RUN.qT<=0){
      RUN.qT=.55;
      const i=BUS.riders.findIndex(r=>r.dest===c.idx||c.terminus);
      if(i>=0){BUS.riders.splice(i,1);RUN.delivered++;const tip=Math.round(BUS.comfort/100*2*10)/10;RUN.cash+=tip;walker(true);SFX.step()}
      else if(c.waiting.length&&BUS.riders.length<BUS.spec.cap){const w=c.waiting.shift();BUS.riders.push({dest:w.dest});RUN.cash+=2;RUN.boarded++;walker(false,w.fig);SFX.step()}
      else if(!c.doneMsg){c.doneMsg=true;if(c.terminus){return endRun(true)}say(c.waiting.length?'Bus full — close the doors':'All aboard — close the doors','good');SFX.chime()}
    }
  }
  // walkers
  for(const w of RUN.walkers){
    w.t+=dt;const k=Math.min(1,w.t/w.dur);w.f.position.lerpVectors(w.a,w.b,k);w.f.position.y=.16+Math.abs(Math.sin(w.t*9))*.05;
    if(k>=1){w.done=true;world.remove(w.f)}
  }
  RUN.walkers=RUN.walkers.filter(w=>!w.done);
}
function doorPos(){const hl=BUS.spec.L/2,dz=-hl+1.55;return new T.Vector3(BUS.x+Math.cos(BUS.yaw)*(BUS.spec.Wd/2+.4)+Math.sin(BUS.yaw)*(-dz),.16,-(BUS.s+Math.cos(BUS.yaw)*(-dz)))}
function walker(off,fig){
  const f=fig||person(pick(SHIRTS),pick(SKINS));if(!fig)world.add(f);
  const dp=doorPos(),a=off?dp:f.position.clone(),b=off?new T.Vector3(rnd(8.4,10.2),.16,dp.z+rnd(-3,3)):dp;
  f.position.copy(a);f.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
  RUN.walkers.push({f,a,b,t:0,dur:Math.max(.4,a.distanceTo(b)/2.6)});
}
function toggleDoors(){
  if(!RUN.on)return;
  if(!BUS.doorOpen){
    if(BUS.v>.25){say('Stop the bus before opening the doors','bad');return}
    BUS.doorOpen=true;SFX.door();
    const st=nextStop();
    if(st&&inBay(st)){
      if(!st.arr){st.arr=RUN.clock;st.state='serving';RUN.served++;RUN.timed++;const late=st.arr-stopDue(st);
        if(late<=10){RUN.onTime++;RUN.cash+=5;say(late<-20?'Early at '+st.name+' (+$5)':'On time at '+st.name+'  +$5','good')}else say('Late at '+st.name+' by '+fmtDur(late))}
      RUN.cur=st;RUN.qT=.8;
    }else{RUN.cur=null;say('Open the doors at a bus stop')}
  }else{
    BUS.doorOpen=false;SFX.door();
    const c=RUN.cur;
    if(c){if(c.waiting.length&&BUS.riders.length<BUS.spec.cap){RUN.missed++;say('Left '+c.waiting.length+' riders behind','bad')}c.state='served';RUN.cur=null;saveCk()}
  }
}

/* ===== the player's bus: driving, turning, collisions and dents, stops, riders and tickets ===== */
const BUS={spec:BUSES[0],model:null,leg:null,wx:0,wz:0,ry:0,x:LANES[3],s:0,yaw:0,v:0,fdir:1,steer:0,thr:0,brk:0,doors:0,doorOpen:false,fuel:100,cond:100,comfort:100,riders:[],lat:0,lon:0,skid:false,hitCd:0,ind:0,indT:0,rry:0,rwx:0,rwz:0,rpm:700,gear:1};
const INP={left:0,right:0,gas:0,brake:0,tSteer:null,tGas:0,tBrake:0};
const RUN={on:false,cash:0,fines:0,t:0,clock:0,startClock:0,served:0,missed:0,onTime:0,timed:0,comfSum:0,comfN:0,delivered:0,boarded:0,speedT:0,speedCd:0,qT:0,walkers:[],cur:null,tix:null,boarding:null,tickets:0,tixRev:0,mistakes:0,km:0,kmPay:0,rate:6,every:2,plan:[],planK:0,dents:[],turnsOk:0,offRoute:0,pedHits:0};
let PROG={stars:{},best:{},bus:'city',paints:{},sound:true,cam:0,autoTix:false,bank:0,up:{},voice:true,sel:1,variant:1};
try{const old=JSON.parse(localStorage.getItem('routerush3')||'null'),cur=JSON.parse(localStorage.getItem('routerush4')||'null');
  if(cur)Object.assign(PROG,cur);else if(old){PROG.stars=old.stars||{};PROG.best=old.best||{};PROG.sound=old.sound!==false;if(old.bus)PROG.bus=old.bus;if(old.paint)PROG.paints[PROG.bus]=old.paint}}catch(e){}
// a damaged or very old save must never stop the game from starting
for(const k of ['stars','best','paints','up'])if(!PROG[k]||typeof PROG[k]!=='object')PROG[k]={};
for(const k of ['bank','cam','sel','variant'])if(typeof PROG[k]!=='number'||!isFinite(PROG[k]))PROG[k]=k==='sel'||k==='variant'?1:0;
if(typeof PROG.bus!=='string')PROG.bus='city';
function saveProg(){try{localStorage.setItem('routerush4',JSON.stringify(PROG))}catch(e){}}
function totalStars(){let n=0;for(const k in PROG.stars)if(+k>0)n+=PROG.stars[k]||0;return n}
function busUnlocked(b){return totalStars()>=(b.unlock||0)}
function busPaint(b){return PROG.paints[b.id]||b.paint}

/* mid-route checkpoint: saved at every stop, every 10 s and whenever the page is hidden, closed or updated */
const CK_KEY='routerush4run';
function loadCk(){try{const c=JSON.parse(localStorage.getItem(CK_KEY)||'null');if(c&&(c.lv===0||LEVELS.some(l=>l.id===c.lv)))return c}catch(e){}return null}
function saveCk(){
  if(!RUN.on||(MODE!=='drive'&&MODE!=='pause'))return;
  const nx=nextStop(),next=RUN.cur?RUN.cur.idx+1:nx?nx.idx:W.stopN;
  if(!LV.cycle&&next>=LV.stops)return;
  const c={lv:LV.id,next,variant:RUN.variant,turnsLeft:Math.max(0,RUN.plan.length-RUN.planK),cash:RUN.cash,fines:RUN.fines,served:RUN.served,missed:RUN.missed,onTime:RUN.onTime,timed:RUN.timed,delivered:RUN.delivered,boarded:RUN.boarded,
    tickets:RUN.tickets,tixRev:RUN.tixRev,mistakes:RUN.mistakes,km:RUN.km,kmPay:RUN.kmPay,comfSum:RUN.comfSum,comfN:RUN.comfN,clock:RUN.clock,t:RUN.t,cond:BUS.cond,fuel:BUS.fuel,comfort:BUS.comfort,
    riders:BUS.riders.map(r=>({dest:Math.max(r.dest,next),type:r.type})),bus:BUS.spec.id,when:Date.now()};
  try{localStorage.setItem(CK_KEY,JSON.stringify(c))}catch(e){}
}
function clearCk(){try{localStorage.removeItem(CK_KEY)}catch(e){}}

function routeText(){return LV.cycle?'99  CITY CIRCULAR':(LV.route+'  '+LV.name.toUpperCase())}
function buildBus(){
  if(BUS.model){scene.remove(BUS.model.g);disposeMesh(BUS.model.g)}
  let spec=BUSES.find(b=>b.id===PROG.bus)||BUSES[0];if(!busUnlocked(spec))spec=BUSES[0];
  BUS.spec=spec;BUS.model=busModel(spec,busPaint(spec),LV.cycle?'99':LV.route,LV.cycle?'CITY CIRCULAR':LV.name.toUpperCase());scene.add(BUS.model.g);fitMirrors(BUS.model);
  for(const s of BUS.model.seats)s.used=null;for(const s of BUS.model.stand)s.used=null;
}
function previewBus(spec){ // garage: show a bus, even a locked one
  if(BUS.model){scene.remove(BUS.model.g);disposeMesh(BUS.model.g)}
  BUS.spec=spec;BUS.model=busModel(spec,busPaint(spec),'00','DEPOT');scene.add(BUS.model.g);fitMirrors(BUS.model);
}

/* ---- geometry of the bus in the world ---- */
function secPoses(){const S=BUS.spec,out=[[BUS.wx,BUS.wz,BUS.ry,S.L/2]];if(S.artic)out.push([BUS.rwx,BUS.rwz,BUS.rry,S.artic/2]);return out}
function cornersOf(x,z,ry,hl,hw){const fx=-Math.sin(ry),fz=-Math.cos(ry),rx=Math.cos(ry),rz=-Math.sin(ry),o=[];
  for(const a of [-1,1])for(const b of [-1,1])o.push([x+fx*a*hl+rx*b*hw,z+fz*a*hl+rz*b*hw]);return o}
function busCornersW(){const hw=BUS.spec.Wd/2;let o=[];for(const p of secPoses())o=o.concat(cornersOf(p[0],p[1],p[2],p[3],hw));return o}
function busHit(wx,wz,m){const hw=BUS.spec.Wd/2;for(const [x,z,ry,hl] of secPoses()){const dx=wx-x,dz=wz-z,f=-dx*Math.sin(ry)-dz*Math.cos(ry),r=dx*Math.cos(ry)-dz*Math.sin(ry);if(Math.abs(f)<hl+m&&Math.abs(r)<hw+m)return true}return false}
function obbHit(a,b){ // a,b: [x,z,ry,hl,hw]
  const ax=(ry)=>[[-Math.sin(ry),-Math.cos(ry)],[Math.cos(ry),-Math.sin(ry)]];
  const ca=cornersOf(a[0],a[1],a[2],a[3],a[4]),cb=cornersOf(b[0],b[1],b[2],b[3],b[4]);let best=1e9,bn=null;
  for(const n of ax(a[2]).concat(ax(b[2]))){let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
    for(const p of ca){const d=p[0]*n[0]+p[1]*n[1];a0=Math.min(a0,d);a1=Math.max(a1,d)}
    for(const p of cb){const d=p[0]*n[0]+p[1]*n[1];b0=Math.min(b0,d);b1=Math.max(b1,d)}
    const o=Math.min(a1,b1)-Math.max(a0,b0);if(o<=0)return null;
    if(o<best){best=o;bn=(a0+a1)/2<(b0+b1)/2?[-n[0],-n[1]]:[n[0],n[1]]}}
  return {d:best,n:bn};
}
const _lp={x:0,s:0};
function localize(){const L=BUS.leg;toL(L,BUS.wx,BUS.wz,_lp);BUS.x=_lp.x;BUS.s=_lp.s;BUS.yaw=angN(L.h-BUS.ry)}
function placeBus(L,x,s,yaw){BUS.leg=L;BUS.pv=null;[BUS.wx,BUS.wz]=toW(L,x,s);BUS.ry=L.h-yaw;BUS.rry=BUS.ry;updateRear(0);localize()}
function updateRear(dt){const S=BUS.spec;if(!S.artic)return;
  const fx=-Math.sin(BUS.ry),fz=-Math.cos(BUS.ry),jx=BUS.wx-fx*(S.L/2+.45),jz=BUS.wz-fz*(S.L/2+.45);
  BUS.rry+=dt*BUS.v*BUS.fdir/(.45+S.artic-2.3)*Math.sin(angN(BUS.ry-BUS.rry));
  const d=angN(BUS.rry-BUS.ry);if(Math.abs(d)>.95)BUS.rry=BUS.ry+Math.sign(d)*.95;
  const rx=-Math.sin(BUS.rry),rz=-Math.cos(BUS.rry);BUS.rwx=jx-rx*(.45+S.artic/2);BUS.rwz=jz-rz*(.45+S.artic/2)}
function jcs(L){const o=L.inters.map(I=>I.c);if(L.parent)o.push(0);return o}

/* ---- turning between roads and keeping to the route ---- */
function genPlan(n,seed){const r=seed?seeded(seed):Math.random,o=[];for(let i=0;i<n;i++)o.push({n:1+(r()*3|0),t:r()<.5?1:-1});return o}
function legSwitch(){
  const L=BUS.leg;
  if(L.parent&&BUS.s<CURB-.4&&W.legs.includes(L.parent)){const P=L.parent;BUS.leg=P;localize();if(P.kind==='side'&&MODE==='drive')reroute(L,P);return}
  if(Math.abs(BUS.x)>CURB+.4)for(const I of L.inters){if(Math.abs(BUS.s-I.c)>CURB)continue;
    const sd=BUS.x>0?1:-1,S=I.side[sd];if(!S||!W.legs.includes(S))return;
    BUS.leg=S;localize();if(MODE!=='drive')return;
    if(BUS.ind!==sd&&BUS.fdir>0)fine(2,'Signal before turning');
    BUS.ind=0;
    if(S.kind==='route'||(S.kind==='filler'&&I.turn===sd)){RUN.turnsOk++;say('Turned onto '+S.name,'good');SFX.chime()}
    else reroute(L,S);
    return}
}
function reroute(from,to){
  RUN.offRoute++;const left=Math.max(0,RUN.plan.length-RUN.planK);
  demote(from);for(const I of from.inters)if(I.turn&&I.side[I.turn]!==to)demote(I.side[I.turn]);
  RUN.plan=LV.cycle?[]:genPlan(left);RUN.planK=0;promote(to);
  RUN.cash-=3;RUN.fines+=3;say('Off route: GPS is recalculating  −$3','bad');SFX.buzz();BUS.comfort=Math.max(0,BUS.comfort-4);
}
function checkMissedTurn(){
  const L=BUS.leg,I=L.turnInter;
  if(L.kind==='filler'&&I&&I.turn&&BUS.s>I.c+CURB+1.5&&Math.abs(BUS.x)<CURB){
    const S=I.side[I.turn];I.turn=0;L.turnInter=null;if(S)demote(S);
    RUN.offRoute++;const left=Math.max(0,RUN.plan.length-RUN.planK);RUN.plan=LV.cycle?[]:genPlan(left);RUN.planK=0;promote(L);
    RUN.cash-=3;RUN.fines+=3;say('Missed the turn: GPS is recalculating  −$3','bad');SFX.buzz()}
}
function routeChain(max=6){ // the roads ahead on the route: [{L,from,to,turn}]
  const out=[];let L=BUS.leg,from=BUS.s;
  for(let i=0;i<max&&L;i++){const I=L.turnInter&&L.turnInter.turn?L.turnInter:null;out.push({L,from,to:I?I.c:L.capped?L.capS:L.cursor,I});if(!I)break;L=I.side[I.turn];from=0}
  return out}
function pathTo(st){let d=0;for(const c of routeChain(8)){if(c.L===st.L)return d+st.s-c.from;d+=c.to-c.from}return null}

function fine(amount,text){(RUN.fineLog||(RUN.fineLog=[])).push(text);RUN.fines+=amount;RUN.cash-=amount;say(text+'  −$'+amount,'bad');SFX.buzz()}

/* ---- driving physics ---- */
function physics(dt){
  const S=BUS.spec,v=BUS.v,grip=(ENV.snow?.45:ENV.wet?.58:.88)*tyreK();
  const lim=clamp(.62/(1+(v/10.5)**2),.08,.62);
  const steerIn=INP.tSteer!==null?INP.tSteer:(INP.right-INP.left);
  const sens=PROG.steer||1,rate=steerIn!==0?(INP.tSteer!==null?4.2*sens:.95*S.agil*sens/(1+v/12)):(INP.touchUsed?3.2:1.5)/(1+v/16);
  BUS.steer+=clamp(steerIn*lim+(BUS.pull||0)*Math.min(1,v/6)-BUS.steer,-rate*dt,rate*dt);
  let gas=Math.max(INP.gas,INP.tGas),brk=Math.max(INP.brake,INP.tBrake);
  if(RUN.tix||BUS.doorOpen||BUS.doors>.05){if(gas>0&&!RUN.doorWarn){say('Close the doors to drive','bad');RUN.doorWarn=2.5}gas=0;brk=Math.max(brk,.6)}
  RUN.doorWarn=Math.max(0,(RUN.doorWarn||0)-dt);
  if(BUS.fuel<=0)gas=0;
  gas=driveGate(gas,dt);if(BUS.pbrake)brk=Math.max(brk,.9);
  BUS.thr=gas;BUS.brk=brk;
  const UP=PROG.up||{},top=Math.min(BUS.fdir>0?(BUS.cond<35?Math.min(S.top,8.4):S.top):4.2,BUS.lim&&BUS.fdir>0?LV.limit/3.6-.25:99),acc=(BUS.fdir>0?S.acc*(1+.12*(UP.engine|0)):1.2)*(ENV.snow?.7:1);
  if(BUS.kneel>.05&&gas>0)BUS.kneelOn=false;
  let a=gas*acc*gearK()*heatK()*Math.max(0,1-(v/top)**2);
  a-=brk*S.brk*(1+.15*(UP.brakes|0))*(grip/.88)*brakeK();
  if(BUS.kneel>.3&&BUS.fdir>0)a=Math.min(a,(1.2-v)*2);
  a-=(gas?0:.32)+.0035*v*v+(gas||v<1?0:.32*(BUS.ret|0));
  if(v<.05&&gas===0)a=Math.min(a,0);
  BUS.v=Math.max(0,v+a*dt);
  BUS.lon=(BUS.v-v)/Math.max(dt,1e-3);
  BUS.skidB=brk>.5&&v>6&&ENV.wet&&Math.random()<.3;
  // yaw from the bicycle model, limited by tyre grip
  let r=BUS.v*BUS.fdir/S.wb*Math.tan(BUS.steer);
  const latMax=grip*9.8*.62,lat=Math.abs(BUS.v*r);
  BUS.skid=lat>latMax&&BUS.v>4;
  if(BUS.skid)r*=latMax/lat;
  BUS.lat=BUS.v*r;
  BUS.ry-=r*dt;
  const d=BUS.v*BUS.fdir*dt;BUS.wx+=-Math.sin(BUS.ry)*d;BUS.wz+=-Math.cos(BUS.ry)*d;
  updateRear(dt);
  // automatic gearbox and engine speed for the rev counter
  const gb=[0,3.2,6.5,10,14,99];let gr=1;while(gr<5&&BUS.v>gb[gr])gr++;BUS.gear=BUS.fdir<0?-1:gr;
  const lo=gb[gr-1],hi=Math.min(gb[gr],S.top);BUS.rpm=BUS.engOn===false?lerp(BUS.rpm,0,Math.min(1,dt*3)):lerp(BUS.rpm,700+clamp((BUS.v-lo)/Math.max(1,hi-lo),0,1)*1500*(gas?1:.7)+gas*260,Math.min(1,dt*6));
  // energy
  const f=S.fuel,use=(BUS.engOn===false||BUS.idleOff?0:1)*(.05+gas*.16+BUS.v*.006)*dt*.55*(LV.cycle?.6:1)*(f==='Hydrogen'?.8:1);
  BUS.fuel-=(f==='Overhead wire'?use*.25:use)*(1-.25*(UP.tank|0));
  if((f==='Battery'||f==='Overhead wire')&&brk&&BUS.v>1)BUS.fuel=Math.min(100,BUS.fuel+brk*BUS.v*.012*dt);
  // distance pay while on the route
  if(BUS.fdir>0&&(BUS.leg.kind==='route'||BUS.leg.kind==='filler')){const km=BUS.v*dt/1000;RUN.km+=km;RUN.kmPay+=km*RUN.rate;RUN.cash+=km*RUN.rate}
  localize();legSwitch();
  kerbs(dt);
  collide(dt);
  const jl=Math.max(0,Math.abs(BUS.lat)-2.4),jo=Math.max(0,-BUS.lon-3.2)+Math.max(0,BUS.lon-2.4);
  BUS.comfort=clamp(BUS.comfort-(jl*7+jo*5)*dt*(1-.35*((PROG.up||{}).seats|0))+(jl+jo===0?1.2*dt:0),0,100);
  RUN.comfSum+=BUS.comfort*dt;RUN.comfN+=dt;
  BUS.cond=Math.max(0,BUS.cond);
}
function kerbs(dt){ // the bus can mount the pavement; the building line is the hard edge
  const L=BUS.leg,lim=BFRONT-.45,J=jcs(L),R=1.2;let px=0,ps=0,hit=false,onL=0,onR=0,n=0;
  for(const c of busCornersW()){toL(L,c[0],c[1],_lp);const x=_lp.x,s=_lp.s;n++;
    let j=null;for(const q of J)if(j===null||Math.abs(s-q)<Math.abs(s-j))j=q;
    const kx=Math.abs(x)-CURB,ks=j===null?1e9:Math.abs(s-j)-CURB;
    if(kx>0&&ks>0&&!(kx<4&&ks<4&&Math.hypot(kx-4,ks-4)>=4)&&s>L.minS&&!(L.capped&&s>L.capS)){if(x-BUS.x>0)onR++;else onL++}
    if(Math.abs(x)<lim){if(L.capped&&s>L.capS-.4){ps=Math.max(ps,s-(L.capS-.4));hit=true}else if(s<L.minS){ps=Math.min(ps,s-L.minS);hit=true}continue}
    const ax=Math.abs(x)-lim,sx=Math.sign(x),as=j===null?1e9:Math.abs(s-j)-lim,ss=j===null?1:Math.sign(s-j)||1;
    if(as<=0)continue; // in the mouth of a side street
    let mx2=0,ms=0;
    if(ax<R&&as<R){const cx=ax-R,cs=as-R,d=Math.hypot(cx,cs);if(d>=R)continue;const pen=R-d;mx2=-sx*(cx/d)*pen;ms=-ss*(cs/d)*pen}
    else if(as<ax)ms=ss*as;else mx2=sx*ax;
    if(Math.abs(mx2)>Math.abs(px))px=mx2;if(Math.abs(ms)>Math.abs(ps))ps=ms;hit=true}
  let on=onL+onR;
  // the kerb itself: brushed at a shallow angle it steers the tyres back onto the road; only a deliberate angle climbs it
  if(!on)BUS.climb=false;
  if(!BUS.climb){const kl=CURB-.08,KR=4;let kx=0,ks=0,kh=false,side=0;
    for(const c of busCornersW()){toL(L,c[0],c[1],_lp);const x=_lp.x,s2=_lp.s;if(Math.abs(x)<kl)continue;
      let j=null;for(const q of J)if(j===null||Math.abs(s2-q)<Math.abs(s2-j))j=q;
      const ax=Math.abs(x)-kl,sx=Math.sign(x),as=j===null?1e9:Math.abs(s2-j)-kl,ss=j===null?1:Math.sign(s2-j)||1;if(as<=0)continue;
      let m1=0,m2=0;if(ax<KR&&as<KR){const cx=ax-KR,cs=as-KR,d=Math.hypot(cx,cs);if(d>=KR)continue;const pen=KR-d;m1=-sx*(cx/d)*pen;m2=-ss*(cs/d)*pen}else if(as<ax)m2=ss*as;else m1=sx*ax;
      if(Math.abs(m1)>Math.abs(kx)){kx=m1;side=sx}if(Math.abs(m2)>Math.abs(ks))ks=m2;kh=true}
    if(kh){const approach=side*Math.sin(BUS.yaw)*BUS.fdir;
      const nearJ=J.some(c=>Math.abs(BUS.s-c)<CURB+(BUS.spec.L+(BUS.spec.artic||0))/2+3);
      if(approach>.13&&BUS.v>.8&&Math.abs(ks)<.01&&!nearJ)BUS.climb=true;
      else{BUS.wx-=kx*L.co-ks*L.si;BUS.wz-=-kx*L.si-ks*L.co;localize();updateRear(0);on=0;onL=onR=0;
        if(BUS.v>1.5){BUS.v*=1-dt*.8;BUS.cond-=dt*.3;BUS.comfort-=dt*6;if(!(RUN.curbCd>0)){say('Scraping the kerb','bad');SFX.scrape();RUN.curbCd=3}}}}}
  // wheels going up the kerb: a jolt, a lean and a fine for driving on the pavement
  const was=BUS.walkN||0;BUS.walkN=on;
  BUS.kerbY=.16*on/n;BUS.kerbRoll=.05*(onR-onL)/(n/2);
  RUN.curbCd=(RUN.curbCd||0)-dt;RUN.walkCd=(RUN.walkCd||0)-dt;
  if(on!==was&&BUS.v>.6&&MODE==='drive'){SFX.thump(Math.min(1,BUS.v/8));RUN.shake=Math.max(RUN.shake||0,.05+Math.min(.15,BUS.v*.015));BUS.comfort-=2+BUS.v*.5;if(BUS.v>6)BUS.cond-=.3}
  RUN.walkT=on>=2&&BUS.v>1?(RUN.walkT||0)+dt:0;
  if(on>0&&BUS.v>1)BUS.comfort-=dt*3;
  if(RUN.walkT>1.2&&RUN.walkCd<=0&&MODE==='drive'){RUN.walkCd=12;fine(15,'Driving on the pavement')}
  if(hit){
    BUS.wx-=px*L.co-ps*L.si;BUS.wz-=-px*L.si-ps*L.co;localize();updateRear(0);
    if(BUS.v>1.5){BUS.v*=1-dt*1.2;BUS.cond-=dt*.7;BUS.comfort-=dt*12;if(!(RUN.curbCd>0)){say('Scraping the wall','bad');SFX.scrape();RUN.curbCd=3}}}
  // lamp posts, trees, benches, shelters: solid
  let o=null;
  if(on>0||Math.abs(BUS.x)>CURB-3)for(const b of L.blocks){if(!b.solids||BUS.s<b.s0-30||BUS.s>b.s1+30)continue;
    for(const q of b.solids){if(Math.abs(q[1]-BUS.s)>BUS.spec.L+(BUS.spec.artic||0)+2)continue;if(BUS.walkN<2&&(q[1]<b.s0+8||q[1]>b.s1-8))continue; // a turning bus's tail swinging over a corner
      const w=toW(L,q[0],q[1]);if(busHit(w[0],w[1],q[2])){o=[q,w];break}}if(o)break}
  if(!o){BUS.pv=[BUS.wx,BUS.wz,BUS.ry,BUS.rwx,BUS.rwz,BUS.rry];return}
  if(BUS.pv){[BUS.wx,BUS.wz,BUS.ry,BUS.rwx,BUS.rwz,BUS.rry]=BUS.pv;localize()}
  const dv=BUS.v;BUS.v=0;BUS.hitCd=BUS.hitCd||0;
  if(dv>1.1&&BUS.hitCd<=0&&MODE==='drive'){
    const sev=dv<3.5?0:dv<7?1:2,dmg=[2,6,15][sev]+Math.round(dv*[.3,.7,1.4][sev]),secs=secPoses();
    let k=0;for(let i=0;i<secs.length;i++){const p=secs[i],dx=o[1][0]-p[0],dz=o[1][1]-p[1],f=-dx*Math.sin(p[2])-dz*Math.cos(p[2]);if(Math.abs(f)<p[3]+o[0][2]+.3){k=i;break}}
    BUS.cond-=dmg;BUS.comfort-=Math.min(40,dmg*1.5);BUS.hitCd=.9;RUN.shake=[.12,.3,.6][sev];SFX.crash(dv);dentAt(k,o[1][0],o[1][1],sev);
    const f=[0,15,40][sev];if(f){RUN.cash-=f;RUN.fines+=f}say('Hit a '+o[0][3]+'! '+DENTW[sev]+' −'+dmg+'% condition'+(f?', −$'+f:''),'bad')}
}
const DENTW=['Small dent','Dent','Big dent!'];
function collide(dt){
  const S=BUS.spec,hw=S.Wd/2,secs=secPoses();BUS.hitCd-=dt;
  for(const L of W.legs){if(!L.agents.length)continue;
    for(const A of L.agents){const [ax,az,ary]=agentWorld(A);if(Math.abs(ax-BUS.wx)>30||Math.abs(az-BUS.wz)>30)continue;
      for(let k=0;k<secs.length;k++){const p=secs[k],h=obbHit([p[0],p[1],p[2],p[3],hw],[ax,az,ary,A.len/2,A.w/2]);if(!h)continue;
        BUS.wx+=h.n[0]*h.d;BUS.wz+=h.n[1]*h.d;updateRear(0);
        const bvx=-Math.sin(BUS.ry)*BUS.v*BUS.fdir,bvz=-Math.cos(BUS.ry)*BUS.v*BUS.fdir,av=A.stat?0:A.v*A.dir,avx=-Math.sin(L.h)*av,avz=-Math.cos(L.h)*av;
        const dv=Math.max(0,-((bvx-avx)*h.n[0]+(bvz-avz)*h.n[1]));
        if(dv>0&&!(BUS.hitCd<=0&&dv>1.1))BUS.v*=.3; // leaning on it: no new dent
        // a car wedged against the bus that cannot move either would block both for ever: after a while it gives up and leaves
        if(!A.parked&&A.kind!=='works'){A.touch=RUN.t-(A.lastTouch||-9)<.3?(A.touch||0)+dt:0;A.lastTouch=RUN.t;if(A.touch>4&&(BUS.thr>0||BUS.fdir<0))A.kill=true}
        if(BUS.hitCd<=0&&dv>1.1){
          const sev=dv<3.5?0:dv<7?1:2,dmg=[2,7,18][sev]+Math.round(dv*[.3,.8,1.6][sev]);
          BUS.cond-=dmg;BUS.comfort-=Math.min(45,dmg*1.6);BUS.hitCd=.9;BUS.v*=sev?.25:.5;RUN.shake=[.12,.3,.6][sev];SFX.crash(dv);
          dentAt(k,ax,az,sev);
          if(sev){const f=sev===2?40:15;RUN.cash-=f;RUN.fines+=f;say(DENTW[sev]+' −'+dmg+'% condition, −$'+f,'bad')}else say(DENTW[0]+'. Keep your distance','bad');
          if(A.kind!=='works'&&!A.parked){A.stat=true;A.v=0;A.crashed=true;A.crashT=7}
        }
      }}}
}
function dentAt(k,ax,az,sev){ // impact point on the body section nearest the other vehicle
  const S=BUS.spec,p=secPoses()[k],hw=S.Wd/2,hl=p[3],dx=ax-p[0],dz=az-p[1];
  let rx=dx*Math.cos(p[2])-dz*Math.sin(p[2]),fz=-(-dx*Math.sin(p[2])-dz*Math.cos(p[2]));
  rx=clamp(rx,-hw,hw);fz=clamp(fz,-hl,hl);
  if(hw-Math.abs(rx)<hl-Math.abs(fz))rx=Math.sign(rx||1)*hw;else fz=Math.sign(fz||1)*hl;
  const y=rnd(.65,1.25),sec=BUS.model.secs[k],zOff=k?(.45+S.artic/2):0;
  dentBus(sec,new T.Vector3(rx,y,fz+zOff),sev);
  {const f=-fz,c=Math.cos(p[2]),s=Math.sin(p[2]),dx2=rx*c-f*s,dz2=-rx*s-f*c,ox=Math.abs(fz)>=hl-.01?-s*Math.sign(-fz):c*Math.sign(rx),oz=Math.abs(fz)>=hl-.01?-c*Math.sign(-fz):-s*Math.sign(rx);
    crashDebris(p[0]+dx2,y,p[1]+dz2,ox,oz,sev,BUS.model.pm||null)}
  if(!k&&fz<-hl*.45&&sev){const was=BUS.pull||0;BUS.pull=clamp(was+Math.sign(rx||1)*(sev===2?.022:.01),-.05,.05);if(Math.abs(BUS.pull)>.015&&Math.abs(was)<=.015)say('The steering pulls to the '+(BUS.pull>0?'right':'left')+' after that hit','bad')}
  const zone=Math.abs(fz)>=hl-.01?(fz<0?'front':'rear'):(rx>0?'right':'left')+(k?'Rear':fz<0?'Front':'Rear');
  RUN.dents.push({sev,zone});
}

/* ---- rules of the road ---- */
function rules(dt,prevFront){
  const L=BUS.leg,front=BUS.s+BUS.spec.L/2*Math.cos(BUS.yaw);
  if(BUS.fdir>0&&Math.abs(BUS.yaw)<.7)for(const I of L.inters){const line=I.c-CROSSW/2+.3; // entering the junction itself on red
    if(prevFront<line&&front>=line&&BUS.x>-1&&RUN.prevLeg===L){if(I.state==='r'&&!I.ran){I.ran=true;fine(20,'Ran a red light')}}}
  RUN.prevLeg=L;
  const kmh=BUS.v*3.6;
  if(kmh>LV.limit+6){RUN.speedT+=dt}else RUN.speedT=Math.max(0,RUN.speedT-dt*2);
  RUN.speedCd-=dt;
  if(RUN.speedT>2.5&&RUN.speedCd<=0){fine(10,'Speeding');RUN.speedCd=10;RUN.speedT=0}
  const inBox=jcs(L).some(c=>Math.abs(BUS.s-c)<CURB+3);
  if(!inBox&&BUS.x<-1.2&&Math.abs(BUS.yaw)<.5&&BUS.v>2)RUN.wrongT=(RUN.wrongT||0)+dt;else RUN.wrongT=0;
  RUN.wrongCd=(RUN.wrongCd||0)-dt;
  if(RUN.wrongT>3&&RUN.wrongCd<=0){fine(15,'Driving on the wrong side');RUN.wrongCd=10;RUN.wrongT=0}
  if(Math.abs(BUS.yaw)>2.3&&BUS.v>2&&BUS.fdir>0&&!(RUN.wwCd>0)){say('Wrong way: your route is behind you','bad');RUN.wwCd=6}
  RUN.wwCd=(RUN.wwCd||0)-dt;
  checkMissedTurn();
}

/* ---- stops, riders and tickets ---- */
function nextStop(){ // the first stop still on the route; stops left on roads the route no longer uses are dropped
  let legs=null,stale=null;
  for(const st of W.stops){if(st.state==='serving')return st;if(st.state!=='ahead')continue;
    if(st.L===BUS.leg||(legs||(legs=routeChain(8).map(c=>c.L))).includes(st.L)){
      if(stale){W.stops=W.stops.filter(o=>!stale.includes(o));for(const o of stale){o.state='gone';for(const r of BUS.riders)if(r.dest===o.idx)r.dest=st.idx}}
      return st}
    (stale||(stale=[])).push(st)}
  return stale?stale[0]:null}
function inBay(st){if(st.L!==BUS.leg)return false;const hl=BUS.spec.L/2,tl=BUS.spec.artic?BUS.spec.artic+.9:0;return BUS.s+hl<=st.s+st.len+2&&BUS.s-hl-tl>=st.s-6&&BUS.x>LANES[3]-1&&Math.abs(BUS.yaw)<.14}
function needsStop(st){return st.terminus||st.waiting.length>0||BUS.riders.some(r=>r.dest===st.idx)}
function fmtClock(sec){sec=Math.floor(sec);const h=Math.floor(sec/3600)%24,m=Math.floor(sec/60)%60,s=sec%60;return h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')}
function fmtDur(sec){sec=Math.round(Math.abs(sec));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
function stopDue(st){if(!st.due)st.due=RUN.startClock+35+(st.rpos+20)/(LV.sched*(RUN.slack||1))+18*st.idx;return st.due}
function destName(i){return !LV.cycle&&i===LV.stops-1?'Depot terminus':W.names.length?W.names[i%W.names.length]:'the next stop'}
function seatRider(r){
  const m=BUS.model,wc=r.type==='wheelchair',fs=wc?m.stand.find(s=>!s.used):null,free=fs?[]:m.seats.filter(s=>!s.used),slot=fs||(free.length?free[Math.random()*Math.min(free.length,6)|0]:m.stand.find(s=>!s.used));
  if(!slot)return;slot.used=r;r.slot=slot;
  const f=personMesh(r.look,free.length?'sit':'stand',true);f.position.copy(slot.p);f.rotation.y=slot.ry;slot.g.add(f);r.fig=f;
}
function unseatRider(r){if(r.slot){r.slot.used=null;r.slot=null}if(r.fig){r.fig.parent&&r.fig.parent.remove(r.fig);disposeMesh(r.fig);r.fig=null}}
function addRider(dest,type,look){const r={dest,type,look:look||makeLook(type)};BUS.riders.push(r);seatRider(r);return r}
function stops(dt){
  const st=nextStop();
  if(st){
    stopDue(st);
    const dist=st.L===BUS.leg?st.s-(BUS.s+BUS.spec.L/2):pathTo(st);
    if(!st.req&&dist!==null&&dist<240&&BUS.riders.some(r=>r.dest===st.idx)){st.req=true;SFX.bell();say('Stop requested: '+st.name)}
    const tail=BUS.spec.L/2+(BUS.spec.artic?BUS.spec.artic+.9:0);
    if(st.state==='ahead'&&st.L===BUS.leg&&BUS.s-tail>st.s+st.len+2){
      if(needsStop(st)){st.state='missed';RUN.missed++;BUS.comfort=Math.max(0,BUS.comfort-10);say('Missed '+st.name+': riders complained','bad');SFX.buzz();
        const nx=W.stops.find(o=>o.idx===st.idx+1);for(const r of BUS.riders)if(r.dest===st.idx)r.dest=nx?nx.idx:r.dest+1;}
      else{st.state='skipped';say('No one at '+st.name+', passed')}
      if(LV.cycle&&RUN.missed>=5)return endRun(false,'Five missed stops, and the depot took you off the route.');
    }
  }
  // doors
  const target=BUS.doorOpen?1:0;BUS.doors+=clamp(target-BUS.doors,-dt*1.6,dt*1.6);
  for(const d of BUS.model.doors){const dk=BUS.rearOnly&&isFrontDoor(d)?0:BUS.doors;d.m.position.z=d.z0+d.k*dk*(d.w/2-.06);d.m.position.x=BUS.spec.Wd/2+.02+Math.min(1,dk*3)*.1}
  // one rider at a time: off first, then on (each new rider buys a ticket at the front door)
  if(BUS.doorOpen&&BUS.doors>.9&&RUN.cur&&!RUN.tix&&!RUN.boarding){
    const c=RUN.cur;RUN.qT-=dt;
    if(RUN.qT<=0){
      RUN.qT=.5;
      const i=BUS.riders.findIndex(r=>r.dest===c.idx||c.terminus);
      if(i>=0){const r=BUS.riders.splice(i,1)[0];RUN.delivered++;lostItem();const tip=Math.round(BUS.comfort/100*1.5*10)/10;RUN.cash+=tip;RUN.tips=(RUN.tips||0)+tip;alighted(r,tip);unseatRider(r);walker(true,r.look);SFX.step()}
      else if(c.waiting.length&&BUS.riders.length<busCap()&&nextBoarder(c)){const w=nextBoarder(c);if(w.type==='wheelchair')RUN.wcBoard++;c.waiting.splice(c.waiting.indexOf(w),1);RUN.boarding=w;walker(false,null,w)}
      else if(c.waiting.length&&BUS.riders.length<busCap()&&rampWait(c)){}
      else if(!c.doneMsg&&!c.terminus&&maybeRunner(c)){}
      else if(!c.doneMsg){c.doneMsg=true;if(c.terminus){if(sleeperCheck(c))return;return endRun(true)}say(c.waiting.length?'Bus full: close the doors':'All aboard: close the doors','good');SFX.chime();saveCk()}
    }
  }
  if(RUN.tix&&PROG.autoTix){RUN.tixT-=dt;if(RUN.tixT<=0)sellTicket(RUN.tix.want,true)}
  // walkers between the stop and the door
  for(const w of RUN.walkers){
    w.t+=dt;const k=Math.min(1,w.t/w.dur);w.f.position.lerpVectors(w.a,w.b,k);w.f.position.y=.16+Math.abs(Math.sin(w.t*9))*.04;
    if(k>=1){w.done=true;scene.remove(w.f);disposeMesh(w.f);if(w.cb)w.cb()}
  }
  RUN.walkers=RUN.walkers.filter(w=>!w.done);
}
function busCap(){const m=BUS.model;return Math.min(m.seats.length+m.stand.length,Math.max(14,m.seats.length+Math.round(m.stand.length*.8)))}
function doorPos(){BUS.model.g.updateMatrixWorld();const S=BUS.spec,v=new T.Vector3(S.Wd/2+.55,.16,-S.L/2+S.doors[0][0]);return BUS.model.g.localToWorld(v)}
function walker(off,look,w){
  const dp=doorPos();let f,a,b;
  if(off){f=personMesh(look,'stand');scene.add(f);a=dp;const rx=Math.cos(BUS.ry),rz=-Math.sin(BUS.ry);b=new T.Vector3(dp.x+rx*rnd(2.6,3.6)+rnd(-1,1),.16,dp.z+rz*rnd(2.6,3.6)+rnd(-1,1))}
  else{f=w.fig;if(f.parent)f.parent.updateWorldMatrix(true,false);scene.attach(f);a=f.position.clone();b=dp;if(f.geometry){const nf=personMesh(w.look,'stand');nf.position.copy(a);scene.remove(f);disposeMesh(f);scene.add(nf);f=nf}}
  f.position.copy(a);f.rotation.set(0,Math.atan2(-(b.x-a.x),-(b.z-a.z)),0);
  const slow=!off&&w&&w.type==='senior'&&!(BUS.kneel>.6);if(slow)w.noKneel=true;
  RUN.walkers.push({f,a,b,t:0,dur:Math.max(.4,a.distanceTo(b)/(off?2.6:2.2))*(slow?1.9:1),cb:off?null:()=>{RUN.boarding=null;askTicket(w)}});
}
function askTicket(w){
  RUN.tix={w,want:wantTicket(w.type)};RUN.tixT=.9;
  showTix(whoText(w.look),pick(SAYS[w.type]||SAYS.adult).replace('{d}',destName(w.dest)));
}
function sellTicket(k,auto){
  const t=RUN.tix;if(!t)return;
  if(t.change){changePick(t,TICKETS.findIndex(x=>x.k===k));return}
  if(k!==t.want){RUN.mistakes++;RUN.cash-=.5;say('"'+COMPLAIN[t.want]+'"','bad');SFX.buzz();tixWrong(k);return}
  const T0=TICKETS.find(x=>x.k===k),fare=auto&&!(PROG.up||{}).machine?T0.f/2:T0.f;
  if(!auto&&!t.paidOk&&cashStep(t,k,fare))return;RUN.cash+=fare;RUN.tixRev+=fare;RUN.tickets++;{const tb=RUN.tixBy||(RUN.tixBy={});tb[k]=tb[k]||[0,0];tb[k][0]++;tb[k][1]+=fare}RUN.boarded++;
  addRider(t.w.dest,t.w.type,t.w.look);RUN.tix=null;RUN.qT=.35;hideTix();showTicketCard(k,fare,t.w);onBoarded(t.w);SFX.print();if(k==='pass'||t.card)tapBeep();
}
function toggleDoors(rear){
  if(!RUN.on)return;
  if(BUS.doorOpen&&BUS.rearOnly&&!rear){BUS.rearOnly=false;SFX.door();say('Front door open: riders can board');return}
  if(!BUS.doorOpen&&BUS.v<=.25)BUS.rearOnly=!!rear;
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
    if(RUN.tix||RUN.boarding){say('Finish selling the ticket first','bad');return}
    BUS.doorOpen=false;BUS.rearOnly=false;SFX.door();SFX.doorBeep();if(BUS.kneelOn)BUS.kneelOn=false;BUS.rampOn=false;
    const c=RUN.cur;
    if(c){if(c.waiting.length&&BUS.riders.length<busCap()){RUN.missed++;say('Left '+c.waiting.length+' riders behind','bad');leftWheelchair(c)}c.state='served';RUN.cur=null;saveCk()}
  }
}

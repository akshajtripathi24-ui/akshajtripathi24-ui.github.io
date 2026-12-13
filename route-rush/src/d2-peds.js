/* ===== pedestrians: people on the pavements and on the zebra crossings ===== */
const PEDS={walk:[],cross:[]};
function pedRemove(p){const o=p.piv||p.fig;p.L.g.remove(o);if(p.stars)p.L.g.remove(p.stars);disposeMesh(o)}
/* ---- knocked down: thrown, tumbling, a bounce and a slide, dazed with stars, then back up and off ---- */
const KO={ground:.36,stand:1.06,starG:null};
function knock(p,soft){
  const sp=Math.max(1.5,BUS.v),fs=Math.cos(BUS.yaw)*BUS.fdir,fx=Math.sin(BUS.yaw)*BUS.fdir;
  const ax=p.x-BUS.x>=0?1:-1; // thrown ahead of the bus, faster than it, and out to the side clear of the wheels
  const vx=fx*sp*1.1+ax*(soft?3+sp*.5:1.4+sp*.3),vs=fs*sp*(soft?1.1:1.25);
  if(!p.piv){const piv=new T.Group();piv.rotation.order='YXZ';piv.position.set(p.x,KO.stand,-p.s);p.L.g.add(piv);
    p.L.g.remove(p.fig);p.fig.position.set(0,-(KO.stand-.16),0);p.fig.rotation.set(0,0,0);piv.add(p.fig);p.piv=piv;p.y=KO.stand;p.a=0}
  p.piv.rotation.y=Math.atan2(-vx,vs);
  p.ko={ph:'air',vx,vs,vy:soft?1.4:Math.min(6.5,1.8+sp*.3),spin:soft?4:5+sp*.55,b:0,t:0};
  if(p.stars){p.L.g.remove(p.stars);p.stars=null}
  if(soft)return;
  RUN.pedHits=(RUN.pedHits||0)+1;fine(100,'You hit a pedestrian!');SFX.thump(1);SFX.scream();
  BUS.comfort=Math.max(0,BUS.comfort-20);BUS.cond-=1;BUS.v*=.9;RUN.shake=Math.max(RUN.shake||0,.18);
  if(RUN.pedHits>=3)setTimeout(()=>{if(MODE==='drive')endRun(false,'Three people were hit on this shift. The depot has suspended you, and the bus was taken off the road.')},1800);
  else if(RUN.pedHits===2)say('One more and the depot will suspend you','bad');
}
function dizzy(p){
  if(!KO.starG){KO.starG=new T.OctahedronGeometry(.07,0);KO.starM=new T.MeshBasicMaterial({color:'#ffd84a'})}
  const g=new T.Group();for(let i=0;i<4;i++){const m=new T.Mesh(KO.starG,KO.starM);const a=i*Math.PI/2;m.position.set(Math.cos(a)*.28,0,Math.sin(a)*.28);g.add(m)}
  p.stars=g;p.L.g.add(g)}
function koFrame(p,dt){
  const k=p.ko,P=p.piv;k.t+=dt;
  const settleTo=(to,r)=>{let d=((to-p.a)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;p.a+=d*Math.min(1,dt*r)};
  if(k.ph==='air'||k.ph==='slide'){
    p.x+=k.vx*dt;p.s+=k.vs*dt;
    if(Math.abs(p.x)>BFRONT-.5){p.x=Math.sign(p.x)*(BFRONT-.5);k.vx*=-.3}
    if(k.ph==='air'){k.vy-=9.8*dt;p.y+=k.vy*dt;p.a+=k.spin*dt;
      const floor=KO.ground+.12;
      if(p.y<floor&&k.vy<0){p.y=floor;k.b++;SFX.thump(.25);
        if(k.b<2&&Math.abs(k.vy)>2.2){k.vy=-k.vy*.32;k.vx*=.55;k.vs*=.55;k.spin*=.45}else k.ph='slide'}}
    else{const v=Math.hypot(k.vx,k.vs),nv=Math.max(0,v-7*dt),f=v>0?nv/v:0;k.vx*=f;k.vs*=f;
      p.y+=(KO.ground-p.y)*Math.min(1,dt*10);settleTo(Math.PI/2,6);
      if(nv<.05){k.ph='lie';k.t=0;dizzy(p)}}}
  else if(k.ph==='lie'){p.y=KO.ground;settleTo(Math.PI/2,8);
    if(Math.random()<dt*.8)P.rotation.z=(Math.random()-.5)*.15; // a groggy twitch
    if(k.t>3){k.ph='up';k.t=0;if(p.stars){p.L.g.remove(p.stars);p.stars=null}}}
  else if(k.ph==='up'){P.rotation.z*=.9;settleTo(0,4.5);p.y+=(KO.stand-p.y)*Math.min(1,dt*4.5);
    if(k.t>1.1){k.ph='off';k.t=0;p.a=0;p.y=KO.stand;k.dir=Math.random()<.5?1:-1;P.rotation.y=k.dir>0?0:Math.PI}}
  else{ // staggering off, holding their head
    const tx=Math.sign(p.x||1)*10.4;p.x+=clamp(tx-p.x,-1,1)*dt*1.2;p.s+=k.dir*.75*dt;k.w=(k.w||0)+dt*6;
    P.rotation.z=Math.sin(k.w*.6)*.13;p.y=KO.stand+Math.abs(Math.sin(k.w))*.03;
    if(k.t>9)p.gone=true}
  P.rotation.x=p.a;P.position.set(p.x,p.y,-p.s);
  if(p.stars){const h=new T.Vector3(0,.95,0).applyEuler(P.rotation);p.stars.position.set(p.x+h.x,p.y+h.y+.15,-p.s+h.z);p.stars.rotation.y+=dt*5}
  // the bus pushes someone lying in its way clear rather than over them
  if((k.ph==='lie'||k.ph==='slide')&&BUS.v>.8){const w=toW(p.L,p.x,p.s);if(busHit(w[0],w[1],.1))knock(p,true)}
}
function pedHitTest(p){
  if(p.ko||MODE!=='drive'||BUS.v<1.2)return false;
  const w=toW(p.L,p.x,p.s);if(!busHit(w[0],w[1],.12))return false;knock(p);return true}
function fleeBus(p,dt){ // people on the pavement get out of the way of a bus coming up onto it
  if(p.flee>0){p.flee-=dt;p.x=clamp(p.x+p.fx*dt,-(BFRONT-.5),BFRONT-.5);p.s+=p.fs*dt;p.ph+=dt*15;return true}
  if(BUS.v<1.5||!(BUS.walkN>0||Math.abs(BUS.x)>CURB-2.5))return false;
  const f=(p.s-BUS.s)*Math.sign(Math.cos(BUS.yaw)*BUS.fdir),lat=p.x-(BUS.x+Math.sin(BUS.yaw)*(p.s-BUS.s)),hl=(BUS.spec.L+(BUS.spec.artic||0))/2,hw=BUS.spec.Wd/2;
  if(f>-hl&&f<hl+3+BUS.v*1.3&&Math.abs(lat)<hw+1.4&&Math.random()<dt*6){
    let sx=lat>=0?1:-1;if(Math.abs(p.x+sx*2)>BFRONT-.5)sx=-sx; // pinned against a wall: run the other way, past the bus
    p.flee=rnd(.7,1.1);p.fx=sx*rnd(3,4.6);p.fs=Math.sign(f||1)*rnd(0,1.5);p.dir=Math.sign(p.fs||p.dir);
    if(Math.random()<.4)SFX.scream();return true}
  return false}
function clearPeds(){for(const p of PEDS.walk.concat(PEDS.cross))pedRemove(p);PEDS.walk=[];PEDS.cross=[]}
function onWalk(L,s){for(const b of L.blocks){const a=b.L.parent&&b===b.L.blocks[0]?BFRONT+1:b.s0+1.5;if(s>a&&s<b.s1-1.5)return b}return null}
function pedFrame(dt,t){
  const L=BUS.leg;if(!L)return;
  // pavement walkers around the bus
  PEDS.walk=PEDS.walk.filter(p=>{const ok=W.legs.includes(p.L)&&p.L===L&&Math.abs(p.s-BUS.s)<170;if(!ok)pedRemove(p);return ok});
  const want=lowGPU?10:18;let tries=3;
  while(PEDS.walk.length<want&&tries-->0){
    const s=BUS.s+rnd(-50,160),sd=Math.random()<.5?1:-1,x=sd*rnd(8.3,11);
    if(!onWalk(L,s))continue;{const q=toW(L,x,s);if(busHit(q[0],q[1],3))continue}
    const type=wpick(LV.mix),fig=personMesh(makeLook(type),'stand');L.g.add(fig);
    PEDS.walk.push({L,s,x,dir:Math.random()<.5?1:-1,v:type==='senior'?rnd(.7,1):type==='child'?rnd(1.1,1.5):rnd(1.1,1.6),fig,ph:rnd(6)});
  }
  for(const p of PEDS.walk){
    if(p.ko){koFrame(p,dt);continue}
    if(pedHitTest(p))continue;
    if(!fleeBus(p,dt)){const ns=p.s+p.dir*p.v*dt;if(!onWalk(p.L,ns+p.dir*.6))p.dir*=-1;else p.s=ns;p.ph+=dt*p.v*5.5}
    p.fig.position.set(p.x+Math.sin(p.ph*.5)*.02,.16+Math.abs(Math.sin(p.ph))*(p.flee>0?.07:.035),-p.s);p.fig.rotation.set(0,p.flee>0?(p.fx>0?-Math.PI/2:Math.PI/2):p.dir>0?0:Math.PI,Math.sin(p.ph)*.03);
  }
  PEDS.walk=PEDS.walk.filter(p=>{if(p.gone)pedRemove(p);return !p.gone});
  // people waiting at a stop the bus drives into
  if(BUS.walkN>0&&BUS.v>1.2&&MODE==='drive')for(const st of W.stops){if(st.L!==L||Math.abs(st.s-BUS.s)>40)continue;
    st.waiting=st.waiting.filter(w=>{const f=w.fig;if(!f.parent||f.position.x>10)return true;const x=f.position.x,s=-f.position.z,q=toW(L,x,s);
      if(!busHit(q[0],q[1],.12))return true;
      const p={L,s,x,dir:1,v:1,fig:f,ph:0};f.parent.remove(f);L.g.add(f);PEDS.walk.push(p);knock(p);return false})}
  // people crossing the main road on red
  for(const I of L.inters){
    const ahead=I.c-BUS.s;if(ahead<-40||ahead>150)continue;
    const cyc=Math.floor((t+I.off)/(CYC.g+CYC.y+CYC.r));
    if(I.state==='r'&&redTime(I,t)<CYC.r-5&&I.pedCyc!==cyc&&!(Math.abs(BUS.s-I.c)<CROSSW/2+BUS.spec.L/2+6&&BUS.v>.5)){I.pedCyc=cyc;
      const n=Math.random()<.25?0:1+(Math.random()*Math.min(4,1+LV.traffic*3)|0);
      for(let i=0;i<n;i++){const off=Math.random()<.5?-1:1,s=I.c+off*(CROSSW/2+1.8)+rnd(-1,1),sd=Math.random()<.5?1:-1;
        const fig=personMesh(makeLook(wpick(LV.mix)),'stand');L.g.add(fig);
        PEDS.cross.push({L,I,s,x:sd*rnd(8,9.6)+(i*.5*sd),vx:-sd*rnd(1.15,1.6),fig,ph:rnd(6),delay:i*rnd(.3,.9),hit:false,jump:0})}}
  }
  PEDS.cross=PEDS.cross.filter(p=>{
    if(!W.legs.includes(p.L)){pedRemove(p);return false}
    if(p.ko){koFrame(p,dt);if(p.gone||Math.abs(p.s-BUS.s)>220){pedRemove(p);return false}return true}
    if(p.delay>0){p.delay-=dt}
    else if(p.jump>0){p.jump-=dt;p.x-=p.vx*2.2*dt}
    else{const nx=p.x+p.vx*dt,w=toW(p.L,nx+Math.sign(p.vx)*.5,p.s);
      if(busHit(w[0],w[1],.35)&&BUS.v<.6){/* wait for the bus */}
      else{p.x=nx;p.ph+=dt*7}
      const here=toW(p.L,p.x,p.s);
      if(!p.hit&&BUS.v>4&&pedHitTest(p))return true;
      if(!p.hit&&busHit(here[0],here[1],.05)&&BUS.v>.8&&MODE==='drive'){p.hit=true;p.jump=.5;RUN.pedHits=(RUN.pedHits||0)+1;fine(50,'You forced a pedestrian to jump clear');SFX.scream();BUS.comfort=Math.max(0,BUS.comfort-15)}}
    p.fig.position.set(p.x,.16+Math.abs(Math.sin(p.ph))*.035,-p.s);p.fig.rotation.y=p.vx>0?-Math.PI/2:Math.PI/2;
    const done=Math.abs(p.x)>9.8&&Math.sign(p.x)===Math.sign(p.vx);
    if(done||Math.abs(p.s-BUS.s)>220){pedRemove(p);return false}return true});
}

/* ===== pedestrians: people on the pavements and on the zebra crossings ===== */
const PEDS={walk:[],cross:[]};
function pedRemove(p){p.L.g.remove(p.fig);disposeMesh(p.fig)}
function clearPeds(){for(const p of PEDS.walk.concat(PEDS.cross))pedRemove(p);PEDS.walk=[];PEDS.cross=[]}
function onWalk(L,s){for(const b of L.blocks){const a=b.L.parent&&b===b.L.blocks[0]?BFRONT+1:b.s0+1.5;if(s>a&&s<b.s1-1.5)return b}return null}
function pedFrame(dt,t){
  const L=BUS.leg;if(!L)return;
  // pavement walkers around the bus
  PEDS.walk=PEDS.walk.filter(p=>{const ok=W.legs.includes(p.L)&&p.L===L&&Math.abs(p.s-BUS.s)<170;if(!ok)pedRemove(p);return ok});
  const want=lowGPU?10:18;let tries=3;
  while(PEDS.walk.length<want&&tries-->0){
    const s=BUS.s+rnd(-50,160),sd=Math.random()<.5?1:-1,x=sd*rnd(8.3,11);
    if(!onWalk(L,s))continue;
    const type=wpick(LV.mix),fig=personMesh(makeLook(type),'stand');L.g.add(fig);
    PEDS.walk.push({L,s,x,dir:Math.random()<.5?1:-1,v:type==='senior'?rnd(.7,1):type==='child'?rnd(1.1,1.5):rnd(1.1,1.6),fig,ph:rnd(6)});
  }
  for(const p of PEDS.walk){
    const ns=p.s+p.dir*p.v*dt;if(!onWalk(p.L,ns+p.dir*.6))p.dir*=-1;else p.s=ns;
    p.ph+=dt*p.v*5.5;p.fig.position.set(p.x+Math.sin(p.ph*.5)*.02,.16+Math.abs(Math.sin(p.ph))*.035,-p.s);p.fig.rotation.set(0,p.dir>0?0:Math.PI,Math.sin(p.ph)*.03);
  }
  // people crossing the main road on red
  for(const I of L.inters){
    const ahead=I.c-BUS.s;if(ahead<-40||ahead>150)continue;
    const cyc=Math.floor((t+I.off)/(CYC.g+CYC.y+CYC.r));
    if(I.state==='r'&&redTime(I,t)<CYC.r-5&&I.pedCyc!==cyc){I.pedCyc=cyc;
      const n=Math.random()<.25?0:1+(Math.random()*Math.min(4,1+LV.traffic*3)|0);
      for(let i=0;i<n;i++){const off=Math.random()<.5?-1:1,s=I.c+off*(CROSSW/2+1.8)+rnd(-1,1),sd=Math.random()<.5?1:-1;
        const fig=personMesh(makeLook(wpick(LV.mix)),'stand');L.g.add(fig);
        PEDS.cross.push({L,I,s,x:sd*rnd(8,9.6)+(i*.5*sd),vx:-sd*rnd(1.15,1.6),fig,ph:rnd(6),delay:i*rnd(.3,.9),hit:false,jump:0})}}
  }
  PEDS.cross=PEDS.cross.filter(p=>{
    if(!W.legs.includes(p.L)){pedRemove(p);return false}
    if(p.delay>0){p.delay-=dt}
    else if(p.jump>0){p.jump-=dt;p.x-=p.vx*2.2*dt}
    else{const nx=p.x+p.vx*dt,w=toW(p.L,nx+Math.sign(p.vx)*.5,p.s);
      if(busHit(w[0],w[1],.35)&&BUS.v<.6){/* wait for the bus */}
      else{p.x=nx;p.ph+=dt*7}
      const here=toW(p.L,p.x,p.s);
      if(!p.hit&&busHit(here[0],here[1],.05)&&BUS.v>.8&&MODE==='drive'){p.hit=true;p.jump=.5;RUN.pedHits=(RUN.pedHits||0)+1;fine(50,'You forced a pedestrian to jump clear');SFX.scream();BUS.comfort=Math.max(0,BUS.comfort-15)}}
    p.fig.position.set(p.x,.16+Math.abs(Math.sin(p.ph))*.035,-p.s);p.fig.rotation.y=p.vx>0?-Math.PI/2:Math.PI/2;
    const done=Math.abs(p.x)>9.8&&Math.sign(p.x)===Math.sign(p.vx);
    if(done||Math.abs(p.s-BUS.s)>220){pedRemove(p);return false}return true});
}

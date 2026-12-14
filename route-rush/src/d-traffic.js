/* ===== traffic: cars live on a leg (road) in its local frame and cross junctions onto the next ===== */
const CONE=new T.ConeGeometry(1,1,12);
function kindPick(){const r=Math.random(),tr=LV.trucks?.12:0;return r<.34?'sedan':r<.5?'hatch':r<.64?'suv':r<.74?'taxi':r<.84+tr*.3?'van':r<.9+tr*.6?'pickup':'truck'}
function addAgent(L,kind,lane,s,o){
  const col=kind==='taxi'?'#f2b705':kind==='truck'?pick(['#c0392b','#2c3e50','#e6e6e6','#1f6fb2']):kind==='van'?pick(['#f1f1f1','#d9dde0','#c94f3d','#2b2f36']):pick(CARCOL);
  const m=carModel(kind,col);L.g.add(m.g);
  const dir=lane<2?-1:1;
  const A=Object.assign({L,kind,lane,tl:lane,x:LANES[lane],s,v:0,v0:rnd(10.5,13.5)*(LV.limit/50),dir,len:m.len,w:m.w,m,stat:false,brk:false,wait:0},o||{});
  if(A.stat){A.v=0;A.v0=0}else A.v=A.v0*rnd(.7,1);
  L.agents.push(A);place(A);return A;
}
function place(A){A.m.g.position.set(A.x,0,-A.s);A.m.g.rotation.y=A.dir>0?0:Math.PI}
function addParked(L,s){const k=Math.random()<.45?'van':Math.random()<.15?'truck':kindPick();const A=addAgent(L,k,3,s,{stat:true,parked:true});A.x=LANES[3]+.55;place(A);return A}
function addWorks(L,lane,s){
  const g=new T.Group();g.position.set(LANES[lane],0,-s);L.g.add(g);
  const org=M.orange,wh=M.white,red=M.red;
  for(let i=0;i<5;i++){const c=new T.Group();c.position.set(-1.3+i*.65,0,6-i*2.6);g.add(c);mk(CONE,org,.2,.72,.2,0,.36,0,c,1);mk(G.box,wh,.3,.12,.3,0,.45,0,c)}
  for(let k=0;k<6;k++)mk(G.box,k%2?wh:red,.5,.45,.08,-1.25+k*.5,.85,-5,g,1);
  mk(G.box,M.dark,.08,.9,.08,-1.4,.45,-5,g);mk(G.box,M.dark,.08,.9,.08,1.4,.45,-5,g);
  const sign=mk(G.box,org,.9,.9,.05,0,1.6,7.5,g,1);sign.rotation.z=Math.PI/4;
  mk(G.box,M.dark,2.4,.9,1.2,0,.45,-1,g,1);mk(G.box,M.grey,2.2,.05,1.1,0,.92,-1,g);
  const flash=std({color:'#5a3a00',emissive:'#ffb000',emissiveIntensity:2});mk(G.sph,flash,.12,.12,.12,1.3,1.15,-5,g);
  const A={L,kind:'works',lane,tl:lane,x:LANES[lane],s,v:0,v0:0,dir:1,len:14,w:3,stat:true,m:{g,inner:g,tails:[],hz:[]},flash};
  L.agents.push(A);return A;
}
function removeAgent(A){A.L.g.remove(A.m.g)}
function removeLegAgents(L){for(const A of L.agents)removeAgent(A);L.agents=[]}
function clearTraffic(){for(const L of W.legs)removeLegAgents(L)}
function agentWorld(A){const p=toW(A.L,A.x,A.s);return [p[0],p[1],A.L.h+(A.dir>0?0:Math.PI)]}

function spawnTraffic(init){
  const dens=LV.traffic;let total=0;for(const L of W.legs)total+=L.agents.length;if(total>(lowGPU?100:160))return;
  for(const L of W.legs){
    const od=Math.hypot(BUS.wx-L.ox,BUS.wz-L.oz),cur=L===BUS.leg;
    if(!cur&&od>300)continue;
    const end=Math.min(L.capS-16,L.cursor-CROSSW);
    if(L.kind==='side'&&!cur){ // short side street: a few cars coming out of it and a few going in
      const want=Math.round(2+dens*2.5);let have=0;for(const A of L.agents)if(!A.stat)have++;
      if(have<want&&Math.random()<(init||!L.tInit?1:.02)){const lane=Math.random()<.65?(Math.random()<.5?0:1):(Math.random()<.5?2:3);
        const s=lane<2?rnd(Math.max(30,end-45),end):rnd(26,Math.max(30,end-20));
        if(end>40&&!L.agents.some(B=>(B.lane===lane||B.tl===lane)&&Math.abs(B.s-s)<14))addAgent(L,kindPick(),lane,s)}
      L.tInit=true;continue;
    }
    const lo=cur?Math.max(L.minS+10,BUS.s-40):L.parent?CROSSW/2+10:L.minS+10,hi=Math.min(end,lo+470);
    if(hi-lo<30)continue;
    const first=init||!L.tInit;L.tInit=true;
    for(let lane=0;lane<4;lane++){
      const want=Math.round((lane<2?17:14)*dens*(lane===3?.8:1)*.46*(hi-lo)/470);
      let have=0;for(const A of L.agents)if(!A.stat&&A.lane===lane&&A.s>lo-10&&A.s<hi+10)have++;
      let tries=first?want:1;
      while(have<want&&tries-->0){
        const s=first?rnd(cur?lo+(lane<2?60:45):lo,hi):rnd(Math.max(lo,hi-50),hi);
        if(cur&&lane>=2&&Math.abs(s-BUS.s)<30)continue;
        if(L.agents.some(B=>(B.lane===lane||B.tl===lane)&&Math.abs(B.s-s)<(first?22:30)))continue;
        if(L.inters.some(I=>Math.abs(I.c-s)<CROSSW))continue;
        addAgent(L,kindPick(),lane,s);have++;
      }
    }
  }
}
const IDM={a:1.5,b:3,s0:2.4,T:1.25};
function idm(v,v0,gap,dv){const ss=IDM.s0+Math.max(0,v*IDM.T+v*dv/(2*Math.sqrt(IDM.a*IDM.b)));return IDM.a*(1-Math.pow(v/Math.max(v0,.1),4)-Math.pow(ss/Math.max(gap,.1),2))}
const _bc={x:0,s:0};
function busBoxIn(L){ // the bus footprint in a leg's frame: x range and s range (all body sections)
  let x0=1e9,x1=-1e9,s0=1e9,s1=-1e9;
  for(const c of busCornersW()){toL(L,c[0],c[1],_bc);x0=Math.min(x0,_bc.x);x1=Math.max(x1,_bc.x);s0=Math.min(s0,_bc.s);s1=Math.max(s1,_bc.s)}
  return {x0,x1,s0,s1};
}
function laneFree(L,lane,s,back,front,self,bb){
  for(const B of L.agents){if(B===self)continue;if(B.lane!==lane&&B.tl!==lane&&Math.abs(B.x-LANES[lane])>1.8)continue;if(B.s+B.len/2>s-back&&B.s-B.len/2<s+front)return false}
  if(bb.x1>LANES[lane]-1.4&&bb.x0<LANES[lane]+1.4&&bb.s1>s-back-4&&bb.s0<s+front)return false;
  return true;
}
function updateTraffic(dt,t){
  for(const L of W.legs){
    if(!L.agents.length)continue;
    const bb=busBoxIn(L),bv=BUS.v*BUS.fdir,byawL=angN(L.h-BUS.ry);
    const pI=L.pI&&L.parent&&W.legs.includes(L.parent)&&L.parent.inters.includes(L.pI)?L.pI:null;
    for(const A of L.agents.slice()){
      if(A.kind==='works'){A.flash.emissiveIntensity=((t*2.5)|0)%2?2.5:.2;continue}
      for(const h of A.m.hz)h.material=(A.stat&&!A.parked&&((t*1.6)|0)%2)?brakeMat:M.amber;
      if(A.crashed){A.crashT-=dt;if(A.crashT<=0){A.crashed=false;A.stat=false;A.v0=A.v0||rnd(8,12)}}
      if(A.stat)continue;
      const d=A.dir,front=A.s+d*A.len/2;
      let gap=1e9,lv=0,lead=null,busLead=false;
      for(const B of L.agents){
        if(B===A)continue;
        if(Math.abs(B.x-A.x)>2.2&&B.lane!==A.lane&&B.tl!==A.lane)continue;
        const ahead=(B.s-A.s)*d;if(ahead<=0)continue;
        const g=ahead-B.len/2-A.len/2;
        if(g<gap){gap=g;lv=B.stat?0:B.v*(B.dir===d?1:-1);lead=B}
      }
      if(bb.x1>A.x-1.25&&bb.x0<A.x+1.25){const near=d>0?bb.s0:bb.s1,ahead=(near-front)*d;
        if(ahead>-1.5&&ahead<gap){gap=Math.max(ahead,.01);lv=Math.abs(Math.cos(byawL))>.7?bv*Math.cos(byawL)*d:0;lead=null;busLead=true}}
      for(const I of L.inters){
        if(A.emerg)continue; // sirens go through red lights, slowly (below)
        if(I.state==='g')continue;
        const line=d>0?I.c-CROSSW/2-4.1:I.c+CROSSW/2+4.1,dist=(line-front)*d;
        if(dist<-.5||dist>90)continue;
        if(I.state==='y'&&dist<A.v*A.v/(2*3.5))continue;
        if(dist<gap){gap=Math.max(dist,.01);lv=0;lead=null}
      }
      if(pI&&d<0&&pI.cstate!=='g'){const dist=front-(CROSSW/2+4.1);
        if(dist>-.5&&dist<90&&!(pI.cstate==='y'&&dist<A.v*A.v/7)&&dist<gap){gap=Math.max(dist,.01);lv=0;lead=null}}
      if(d>0&&L.capped){const dist=L.capS-2-front;if(dist<gap){gap=Math.max(dist,.01);lv=0}}
      let acc=idm(A.v,A.v0*(A.yieldT>0?.45:1),gap,A.v-lv);
      if(A.emerg)for(const I of L.inters){const line=I.c-CROSSW/2-4.1,dist=line-front;if(I.state!=='g'&&dist>-14&&dist<35&&A.v>7)acc=Math.min(acc,-3)}
      // a siren behind: move over to the right lane, or slow down
      if(!A.emerg&&d>0){const E=L.agents.find(o=>o.emerg&&o.s<A.s&&A.s-o.s<70&&Math.abs(o.x-A.x)<2);if(E){if(A.lane===2&&A.tl===2&&laneFree(L,3,A.s,10,14,A,bb)){A.tl=3;A.cool=6}else if(A.lane===2)A.yieldT=1.5}}
      A.yieldT=(A.yieldT||0)-dt;
      if(d>0&&lead!==undefined&&(lead?(lead.stat||lead.v<3||(lead.slow&&!A.slow)||(A.emerg&&lead.v<A.v0*.8)):(A.emerg&&busLead))&&gap<(A.emerg?40:32)&&A.tl===A.lane&&!(A.cool>0)){
        const tl=A.lane===3?2:3;
        if(laneFree(L,tl,A.s,14,20,A,bb)){A.tl=tl;A.cool=4}else A.cool=.6;
      }
      A.cool=(A.cool||0)-dt;
      acc=clamp(acc,-9,IDM.a);
      A.brk=acc<-1||A.v<.3;
      A.v=Math.max(0,A.v+acc*dt);A.s+=A.v*d*dt;
      // stuck behind the bus for a while: a short honk
      if(busLead&&A.v<.3&&gap<8){A.wait+=dt;if(A.wait>6&&!A.honked&&MODE==='drive'){A.honked=true;SFX.honk()}}else A.wait=0;
      if(A.tl!==A.lane||Math.abs(A.x-LANES[A.tl])>.02){
        const tx=LANES[A.tl],dx=tx-A.x,st=1.3*dt;A.x+=Math.abs(dx)<st?dx:Math.sign(dx)*st;
        A.m.inner.rotation.y=-Math.sign(dx)*.07*d;if(Math.abs(A.x-tx)<.3)A.lane=A.tl;
      }else A.m.inner.rotation.y=0;
      for(const tl of A.m.tails)tl.material=A.brk?brakeMat:M.tail;
      // leaving this road
      if(d<0&&L.parent&&A.s<-(CURB+1)){const S=L.pI.side[-L.side];
        if(S&&W.legs.includes(S)){L.agents=L.agents.filter(o=>o!==A);L.g.remove(A.m.g);S.g.add(A.m.g);
          Object.assign(A,{L:S,lane:3-A.lane,tl:3-A.tl,x:-A.x,s:-A.s,dir:1});S.agents.push(A)}
        else{removeAgent(A);L.agents=L.agents.filter(o=>o!==A);continue}}
      place(A);
    }
    // despawn
    const cur=L===BUS.leg;
    L.agents=L.agents.filter(A=>{
      if(A.stat&&A.kind!=='works'&&!A.parked&&!A.crashed)return true;
      const far=Math.hypot(...(([x,z])=>[x-BUS.wx,z-BUS.wz])(toW(L,A.x,A.s)))>460;
      const gone=far||A.kill||(!A.stat&&(A.dir>0?(A.s>Math.min(L.capS-14,L.cursor-4)||(cur&&A.s<BUS.s-(A.emerg?160:90))):(!L.parent&&(A.s<L.minS+2||(cur&&A.s<BUS.s-70)))));
      if(gone)removeAgent(A);return !gone;
    });
  }
}

/* ===== traffic ===== */
const TR={a:[]};
const CONE=new T.ConeGeometry(1,1,12);
function kindPick(){const r=Math.random();return r<.52?'car':r<.67?'suv':r<.78?'taxi':r<.91?'van':'truck'}
function addAgent(kind,lane,s,o){
  const col=kind==='taxi'?'#f2b705':kind==='truck'?pick(['#c0392b','#2c3e50','#e6e6e6','#1f6fb2']):kind==='van'?pick(['#f1f1f1','#d9dde0','#c94f3d','#2b2f36']):pick(CARCOL);
  const m=carModel(kind,col);world.add(m.g);
  const dir=lane<2?-1:1;
  const A=Object.assign({kind,lane,tl:lane,x:LANES[lane],s,v:0,v0:rnd(10.5,13.5)*(LV.limit/50),dir,len:m.len,w:m.w,m,stat:false,cross:false,brk:false},o||{});
  if(A.stat){A.v=0;A.v0=0}else A.v=A.v0*rnd(.7,1);
  m.g.rotation.y=dir>0?0:Math.PI;
  TR.a.push(A);place(A);return A;
}
function place(A){A.m.g.position.set(A.x,0,-A.s)}
function addParked(s){const k=Math.random()<.45?'van':Math.random()<.2?'truck':kindPick();const A=addAgent(k,3,s,{stat:true,parked:true});A.x=LANES[3]+.55;place(A);return A}
function addWorks(lane,s){
  const g=new T.Group();g.position.set(LANES[lane],0,-s);world.add(g);
  const org=std({color:'#ff6a00',roughness:.6}),wh=M.white;
  for(let i=0;i<5;i++){const c=new T.Group();c.position.set(-1.3+i*.65*(lane===3?1:1),0,6-i*2.6);g.add(c);mk(CONE,org,.2,.72,.2,0,.36,0,c,1);mk(G.box,wh,.3,.12,.3,0,.45,0,c)}
  for(let k=0;k<6;k++)mk(G.box,k%2?wh:std({color:'#d62828',roughness:.6}),.5,.45,.08,-1.25+k*.5,.85,-5,g,1);
  mk(G.box,M.dark,.08,.9,.08,-1.4,.45,-5,g);mk(G.box,M.dark,.08,.9,.08,1.4,.45,-5,g);
  const sign=mk(G.box,org,.9,.9,.05,0,1.6,7.5,g,1);sign.rotation.z=Math.PI/4;
  const flash=std({color:'#5a3a00',emissive:'#ffb000',emissiveIntensity:2});mk(G.sph,flash,.12,.12,.12,1.3,1.15,-5,g);
  const A={kind:'works',lane,tl:lane,x:LANES[lane],s,v:0,v0:0,dir:1,len:14,w:3,stat:true,m:{g,inner:g,tails:[],hz:[]},flash};
  TR.a.push(A);return A;
}
function removeAgent(A){world.remove(A.m.g)}
function clearTraffic(){for(const A of TR.a)removeAgent(A);TR.a=[]}

function densityTarget(lane){return (lane<2?17:14)*LV.traffic*(lane===3?.8:1)}
function spawnTraffic(bs,init){
  for(let lane=0;lane<4;lane++){
    const want=Math.round(densityTarget(lane)*.46);
    let have=0;for(const A of TR.a)if(!A.stat&&!A.cross&&A.lane===lane&&A.s>bs-40&&A.s<bs+460)have++;
    let tries=init?want:1;
    while(have<want&&tries-->0){
      const s=init?bs+rnd(lane<2?60:45,440):bs+rnd(400,450);
      if(lane>=2&&Math.abs(s-bs)<30)continue;
      if(TR.a.some(B=>!B.cross&&(B.lane===lane||B.tl===lane)&&Math.abs(B.s-s)<(init?22:30)))continue;
      if(W.inters.some(I=>Math.abs(I.c-s)<CROSSW))continue;
      addAgent(kindPick(),lane,s);have++;
    }
  }
}
const IDM={a:1.5,b:3,s0:2.4,T:1.25};
function idm(v,v0,gap,dv){const ss=IDM.s0+Math.max(0,v*IDM.T+v*dv/(2*Math.sqrt(IDM.a*IDM.b)));return IDM.a*(1-Math.pow(v/Math.max(v0,.1),4)-Math.pow(ss/Math.max(gap,.1),2))}
function laneFree(lane,s,back,front,self){
  for(const B of TR.a){if(B===self||B.cross)continue;if(B.lane!==lane&&B.tl!==lane&&Math.abs(B.x-LANES[lane])>1.8)continue;if(B.s+B.len/2>s-back&&B.s-B.len/2<s+front)return false}
  if(Math.abs(BUS.x-LANES[lane])<2.8&&BUS.s+BUS.spec.L/2>s-back-4&&BUS.s-BUS.spec.L/2<s+front)return false;
  return true;
}
function updateTraffic(dt,t){
  const bs=BUS.s,bh=BUS.spec.L/2;
  for(const A of TR.a){
    if(A.kind==='works'){A.flash.emissiveIntensity=((t*2.5)|0)%2?2.5:.2;continue}
    for(const h of A.m.hz)h.material=(A.stat&&!A.cross&&((t*1.6)|0)%2)?brakeMat:M.amber;
    if(A.stat)continue;
    if(A.cross){updateCross(A,dt);continue}
    const d=A.dir,front=A.s+d*A.len/2;
    let gap=1e9,lv=0,lead=null;
    for(const B of TR.a){
      if(B===A||B.cross)continue;
      if(Math.abs(B.x-A.x)>2.2&&B.lane!==A.lane&&B.tl!==A.lane)continue;
      const ahead=(B.s-A.s)*d;if(ahead<=0)continue;
      const g=ahead-B.len/2-A.len/2;
      if(g<gap){gap=g;lv=B.stat?0:B.v*(B.dir===d?1:-1);lead=B}
    }
    if(Math.abs(BUS.x-A.x)<2.7){const ahead=(bs-A.s)*d;if(ahead>0){const g=ahead-bh-A.len/2;if(g<gap){gap=g;lv=BUS.v*d*BUS.fdir;lead=null}}}
    for(const I of W.inters){
      if(I.state==='g')continue;
      const line=d>0?I.c-CROSSW/2-4.1:I.c+CROSSW/2+4.1,dist=(line-front)*d;
      if(dist<-.5||dist>90)continue;
      if(I.state==='y'&&dist<A.v*A.v/(2*3.5))continue;
      if(dist<gap){gap=Math.max(dist,.01);lv=0;lead=null}
    }
    let acc=idm(A.v,A.v0,gap,A.v-lv);
    if(d>0&&lead&&(lead.stat||lead.v<3)&&gap<32&&A.tl===A.lane&&!(A.cool>0)){
      const tl=A.lane===3?2:3;
      if(laneFree(tl,A.s,14,20,A)){A.tl=tl;A.cool=4}else A.cool=.6;
    }
    A.cool=(A.cool||0)-dt;
    acc=clamp(acc,-9,IDM.a);
    A.brk=acc<-1||A.v<.3;
    A.v=Math.max(0,A.v+acc*dt);A.s+=A.v*d*dt;
    if(A.tl!==A.lane||Math.abs(A.x-LANES[A.tl])>.02){
      const tx=LANES[A.tl],dx=tx-A.x,st=1.3*dt;A.x+=Math.abs(dx)<st?dx:Math.sign(dx)*st;
      A.m.inner.rotation.y=-Math.sign(dx)*.07*d;if(Math.abs(A.x-tx)<.3)A.lane=A.tl;
    }else A.m.inner.rotation.y=0;
    for(const tl of A.m.tails)tl.material=A.brk?brakeMat:M.tail;
    place(A);
  }
  // cross traffic at red lights
  for(const I of W.inters){
    if(I.c<bs-30||I.c>bs+300)continue;
    if(I.state==='r'){
      I.crossT=(I.crossT||0)-dt;
      const p=(t+I.off)%(CYC.g+CYC.y+CYC.r)-CYC.g-CYC.y;
      if(I.crossT<=0&&p>1.2&&p<CYC.r-3&&Math.random()<.5*LV.traffic+.2){
        const sd=Math.random()<.5?1:-1;
        const A=addAgent(kindPick()==='truck'?'van':kindPick(),2,I.c+sd*3.2,{cross:true});
        A.x=-sd*95;A.vx=sd*rnd(10,13);A.v=Math.abs(A.vx);A.m.g.rotation.y=sd>0?-Math.PI/2:Math.PI/2;A.I=I;place(A);
        I.crossT=rnd(1.4,3);
      }
    }
  }
  // despawn
  TR.a=TR.a.filter(A=>{
    const gone=A.cross?Math.abs(A.x)>100:(A.dir>0?A.s<bs-70||A.s>bs+560:A.s<bs-60);
    if(gone)removeAgent(A);return !gone;
  });
}
function updateCross(A,dt){
  const sd=Math.sign(A.vx),fr=A.x+sd*A.len/2;
  let want=Math.abs(A.vx);
  const bx0=BUS.x-BUS.spec.Wd/2-1.5,bx1=BUS.x+BUS.spec.Wd/2+1.5;
  const busOn=Math.abs(BUS.s-A.s)<BUS.spec.L/2+2.5;
  if(busOn){const dist=sd>0?bx0-fr:fr-bx1;if(dist>-1&&dist<16)want=0}
  for(const B of TR.a)if(B!==A&&B.cross&&Math.abs(B.s-A.s)<1&&Math.sign(B.vx)===sd){const g=(B.x-A.x)*sd-B.len/2-A.len/2;if(g>0&&g<4)want=Math.min(want,B.v)}
  A.v+=clamp(want-A.v,-8*dt,3*dt);A.x+=sd*A.v*dt;A.brk=A.v<want-.5||want===0;
  for(const tl of A.m.tails)tl.material=A.brk?brakeMat:M.tail;
  place(A);
}

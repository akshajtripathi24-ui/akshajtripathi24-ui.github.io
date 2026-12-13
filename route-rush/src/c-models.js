/* ===== vehicles: traffic cars and the 13 buses (with interiors and dentable panels) ===== */
const BUSES=[
 {id:'city',name:'City Classic',desc:'A dependable diesel single-decker with two doors. Balanced in every way.',L:12,Wd:2.55,H:3.2,fl:.36,belt:1.12,wt:2.72,wb:5.9,fo:2.7,doors:[[1.3,1.2],[6.3,1.3]],seats:'city',top:17.5,acc:1.7,brk:6.2,agil:1,fuel:'Diesel',unlock:0,roof:'ac',paint:'#f2b705',seatCol:'#2d4b8e'},
 {id:'midi',name:'Midi Hopper',desc:'Shorter and nimbler, made for tight old streets.',L:10.2,Wd:2.45,H:3.1,fl:.36,belt:1.12,wt:2.65,wb:5,fo:2.4,doors:[[1.25,1.1],[5.3,1.2]],seats:'city',top:17,acc:1.85,brk:6.3,agil:1.12,fuel:'Diesel',unlock:0,roof:'ac',paint:'#1f6fb2',seatCol:'#7d2a3c'},
 {id:'mini',name:'Mini Shuttle',desc:'A small shuttle that turns on a coin and darts through traffic.',L:7.6,Wd:2.25,H:2.85,fl:.45,belt:1.18,wt:2.42,wb:4.1,fo:1.4,doors:[[1.25,1]],seats:'city',top:16.5,acc:2.05,brk:6.8,agil:1.28,fuel:'Diesel',unlock:2,roof:null,paint:'#2a9d8f',seatCol:'#3a3f47'},
 {id:'dd',name:'Double Decker',desc:'Two decks with stairs and a top-front seat view. Tall, heavy and slower to turn.',L:11.2,Wd:2.55,H:4.38,fl:.36,belt:1.12,wt1:2.12,fl2:2.42,belt2:2.98,decks:2,wb:5.8,fo:2.55,doors:[[1.3,1.2],[5.9,1.2]],seats:'city',top:15.5,acc:1.35,brk:5.6,agil:.85,fuel:'Diesel',unlock:4,roof:null,paint:'#d62828',seatCol:'#6b2737'},
 {id:'ev',name:'Electric Glider',desc:'Quick off the line and nearly silent. Braking charges the battery.',L:12,Wd:2.55,H:3.3,fl:.36,belt:1.12,wt:2.78,wb:6.1,fo:2.7,doors:[[1.3,1.2],[6.3,1.3]],seats:'city',top:19,acc:2.3,brk:6.6,agil:1.08,fuel:'Battery',unlock:6,roof:'battery',paint:'#e9eef2',stripe:'#2adf6a',seatCol:'#1d6f63'},
 {id:'school',name:'School Bus',desc:'The classic yellow bus with a long bonnet, bench seats and a stop arm.',L:11.4,Wd:2.45,H:3.2,fl:.95,belt:1.75,wt:2.68,nose:1.7,wb:6,fo:1.15,doors:[[2.15,.95]],seats:'bench',top:16,acc:1.55,brk:5.8,agil:.95,fuel:'Diesel',unlock:9,front:'school',roof:null,paint:'#f2b705',stripe:'#111111',seatCol:'#3e6b48'},
 {id:'artic',name:'Articulated',desc:'Eighteen metres with a bendy middle. Swing wide on turns: the back follows its own line.',L:11,artic:7,Wd:2.55,H:3.2,fl:.36,belt:1.12,wt:2.72,wb:5.6,fo:2.7,doors:[[1.3,1.2],[6.1,1.3]],rdoors:[[3.3,1.3]],seats:'city',top:16.5,acc:1.45,brk:5.9,agil:.92,fuel:'Diesel',unlock:12,roof:'ac',paint:'#c94f3d',seatCol:'#2d4b8e'},
 {id:'trolley',name:'Trolleybus',desc:'Electric from the overhead wires, with poles on the roof. Its battery tops up as it drives.',L:12,Wd:2.55,H:3.25,fl:.36,belt:1.12,wt:2.75,wb:6,fo:2.7,doors:[[1.3,1.2],[6.3,1.3]],seats:'city',top:17.5,acc:2,brk:6.5,agil:1,fuel:'Overhead wire',unlock:15,roof:'trolley',paint:'#3c6e47',stripe:'#f1eee6',seatCol:'#5a4a3f'},
 {id:'coach',name:'Intercity Coach',desc:'High floor, reclining seats and luggage racks. The fastest bus in the depot.',L:12.6,Wd:2.55,H:3.65,fl:1.2,belt:1.85,wt:3.3,wb:6.4,fo:2.6,doors:[[1.4,1]],seats:'coach',top:21,acc:1.5,brk:6,agil:.9,fuel:'Diesel',unlock:18,front:'coach',roof:null,paint:'#f1eee6',stripe:'#1f6fb2',seatCol:'#22223b'},
 {id:'hydrogen',name:'Hydrogen Hopper',desc:'Fuel-cell power with hydrogen tanks on the roof. Smooth, strong and clean.',L:12,Wd:2.55,H:3.4,fl:.36,belt:1.12,wt:2.75,wb:6.1,fo:2.7,doors:[[1.3,1.2],[6.3,1.3]],seats:'city',top:18.5,acc:2.1,brk:6.4,agil:1.04,fuel:'Hydrogen',unlock:22,roof:'h2',paint:'#118ab2',stripe:'#e9eef2',seatCol:'#264653'},
 {id:'heritage',name:'Heritage Liner',desc:'A lovingly kept 1960s-style bus with chrome, round lamps and a split windscreen.',L:9.8,Wd:2.45,H:3.1,fl:.55,belt:1.3,wt:2.62,wb:5.2,fo:2.2,doors:[[1.3,1]],seats:'city',top:15,acc:1.3,brk:5.2,agil:.95,fuel:'Diesel',unlock:26,front:'classic',roof:null,paint:'#8b1e1e',stripe:'#f1e3c6',seatCol:'#7a3b2e'},
 {id:'airport',name:'Airport Shuttle',desc:'Extra-wide with three big doors, luggage racks and room to stand.',L:13.5,Wd:2.75,H:3.05,fl:.33,belt:1.1,wt:2.62,wb:6.6,fo:2.8,doors:[[1.35,1.5],[5.6,1.5],[10,1.5]],seats:'airport',top:16,acc:1.6,brk:6.2,agil:.9,fuel:'Diesel',unlock:30,roof:'ac',paint:'#f1f1f1',stripe:'#118ab2',seatCol:'#3a3f47'},
 {id:'opentop',name:'Open-Top Tour',desc:'A double-decker with no roof upstairs. Tourists love it, rain or shine.',L:11.2,Wd:2.55,H:4.15,fl:.36,belt:1.12,wt1:2.12,fl2:2.42,belt2:3.12,decks:2,open:true,wb:5.8,fo:2.55,doors:[[1.3,1.2],[5.9,1.2]],seats:'city',top:15,acc:1.3,brk:5.5,agil:.84,fuel:'Diesel',unlock:35,roof:null,paint:'#2b2f36',stripe:'#ffc53d',seatCol:'#c8553d'}];
const PAINTS=['#f2b705','#d62828','#1f6fb2','#2a9d8f','#f1eee6','#3a3f47','#6d597a','#e07a1a','#3c6e47','#8b1e1e'];
const CARCOL=['#e9edf0','#b8c2c9','#a4161a','#1d4e89','#2b2f36','#6b2737','#4f7cac','#d9d9d9','#3c6e47','#8d6a3f','#5a5f66','#f4f4f4','#14213d','#7b8a8f'];
const brakeMat=std({color:'#ff2a1a',emissive:'#ff2a1a',emissiveIntensity:3,roughness:.3});
const paintMats=new Map();
function paint(c){let m=paintMats.get(c);if(!m){m=phys({color:c,roughness:.32,metalness:.25,clearcoat:.9,clearcoatRoughness:.08});paintMats.set(c,m)}return m}
const seatMats={};function seatMat(c){return seatMats[c]||(seatMats[c]=std({map:seatTex,color:c,roughness:.9}))}
const SEGC={};
function segBox(sx,sy,sz){const nx=Math.max(1,Math.min(20,Math.round(sx*3))),ny=Math.max(1,Math.min(30,Math.round(sy*3.2))),nz=Math.max(1,Math.min(60,Math.round(sz*3.2)));const k=nx+'_'+ny+'_'+nz;return SEGC[k]||(SEGC[k]=new T.BoxGeometry(1,1,1,nx,ny,nz))}
const WHITE=new T.Color(1,1,1);
const TORUS=new T.TorusGeometry(.23,.024,8,28);

/* ---------- traffic cars ---------- */
const PH={paint:std({color:'#fff'}),tail:std({color:'#f00'}),amber:std({color:'#fa0'})};
function carProfile(L,y0,belt,hood,arch,zf,zr){ // side profile in (z,y), front at -L/2
  const s=new T.Shape(),r=arch;
  s.moveTo(-L/2+.18,y0);s.lineTo(-L/2,y0+.16);s.lineTo(-L/2,hood-.14);s.quadraticCurveTo(-L/2+.04,hood,-L/2+.4,hood+.02);
  s.lineTo(-L/2+1.15,belt);s.lineTo(L/2-.22,belt+.02);s.quadraticCurveTo(L/2,belt,L/2,belt-.2);s.lineTo(L/2,y0+.14);s.lineTo(L/2-.15,y0);
  s.lineTo(zr+r,y0);s.absarc(zr,y0+.04,r,0,Math.PI,false);s.lineTo(zf+r,y0);s.absarc(zf,y0+.04,r,0,Math.PI,false);s.lineTo(-L/2+.18,y0);
  return s}
function cabinProfile(a,b,c,d,y0,y1){const s=new T.Shape();s.moveTo(a,y0);s.lineTo(b,y1);s.lineTo(c,y1);s.lineTo(d,y0);s.lineTo(a,y0);return s}
const CAR_T={};
function carTemplate(kind){
  if(CAR_T[kind])return CAR_T[kind];
  const B=new Batch(),P=PH.paint;let len,w,h;
  const wheel=(z,r,x)=>{for(const sd of [-1,1]){B.add(G.wheel,M.tire,mx(sd*x,r,z,.24,r,r));B.add(G.wheel,M.rim,mx(sd*(x+.02),r,z,.22,r*.62,r*.62))}};
  const lights=(zf,zr,y,hw,wd)=>{for(const s of [-1,1]){B.add(rbox(wd||.34,.14,.08,.03),M.head,mx(s*(hw-.3),y,zf+.02),false);B.add(rbox(.32,.15,.06,.03),PH.tail,mx(s*(hw-.26),y+.04,zr-.01),false);
    B.box(PH.amber,.12,.08,.05,s*(hw-.08),y,zf+.02,0,false);B.box(PH.amber,.12,.08,.05,s*(hw-.08),y-.1,zr-.01,0,false)}};
  if(kind==='van'){
    len=5.3;w=2;h=2.3;
    const s=new T.Shape();s.moveTo(-len/2+.1,.32);s.lineTo(-len/2,.5);s.lineTo(-len/2,1.05);s.lineTo(-len/2+.55,1.3);s.lineTo(-len/2+1.25,2.15);s.lineTo(len/2-.05,2.2);s.lineTo(len/2,.42);s.lineTo(-len/2+.1,.32);
    B.add(B.temp(extrudeSide(s,w,.05)),P,mx(0,0,0));
    B.add(B.temp(extrudeSide(cabinProfile(-len/2+.6,-len/2+1.25,-len/2+1.95,-len/2+1.95,1.32,2.05),w+.02,0)),M.cglass,mx(0,0,0));
    B.box(M.trim,w+.04,.22,len-.2,0,.42,0);B.box(M.white,.5,.12,.02,0,.62,len/2+.01,0,false);
    wheel(-len/2+1.05,.36,w/2-.12);wheel(len/2-1.1,.36,w/2-.12);lights(-len/2,len/2,.88,w/2);
  }else if(kind==='truck'){
    len=7.6;w=2.35;h=3.2;
    B.add(rbox(w,2.1,1.9,.12),P,mx(0,1.5,-len/2+.95));
    B.box(M.cglass,w-.15,.8,.04,0,2.02,-len/2-.01,0,false);for(const sd of [-1,1])B.box(M.cglass,.04,.6,.8,sd*(w/2+.005),2,-len/2+.7,0,false);
    B.add(rbox(w+.1,2.75,5.4,.06),M.white,mx(0,1.95,len/2-2.7));B.box(M.trim,w,.16,6.4,0,.6,.4);
    B.box(M.trim,w-.4,.5,.06,0,.95,-len/2-.01,0,false);
    wheel(-len/2+1.15,.48,w/2-.16);wheel(len/2-1.5,.48,w/2-.16);wheel(len/2-2.6,.48,w/2-.16);lights(-len/2,len/2,.8,w/2,.4);
  }else{
    const D={sedan:[4.55,1.82,.26,.98,.82,.36,1.44],hatch:[4.05,1.78,.26,.98,.84,.35,1.48],suv:[4.75,1.92,.38,1.18,1.02,.42,1.78],taxi:[4.6,1.82,.26,.98,.82,.36,1.44],pickup:[5.3,1.95,.42,1.18,1.06,.44,1.85]}[kind];
    let y0,belt,hood,ar,roof;[len,w,y0,belt,hood,ar,roof]=D;h=roof;
    const zf=-len/2+(kind==='pickup'?1.05:.95),zr=len/2-(kind==='pickup'?1.05:.92);
    B.add(B.temp(extrudeSide(carProfile(len,y0,belt,hood,ar,zf,zr),w,.07)),P,mx(0,0,0));
    const a=-len/2+1.15,b=-len/2+1.95,c=kind==='hatch'?len/2-.42:kind==='suv'?len/2-.3:kind==='pickup'?.35:len/2-1.25,d=kind==='hatch'?len/2-.2:kind==='suv'?len/2-.18:kind==='pickup'?.42:len/2-.55;
    B.add(B.temp(extrudeSide(cabinProfile(a,b,c,d,belt-.01,roof-.05),w-.14,.04)),M.cglass,mx(0,0,0));
    B.add(rbox(w-.2,.07,c-b+.05,.03),P,mx(0,roof-.04,(b+c)/2));
    for(const sd of [-1,1])B.box(P,.06,roof-belt-.06,.12,sd*(w/2-.1),(belt+roof)/2,(a+d)/2+.1);
    if(kind==='pickup'){B.box(P,w-.04,.5,len/2-.5,0,belt-.2,len/4+.22);B.box(M.trim,w-.2,.06,len/2-.7,0,belt+.02,len/4+.25)}
    B.box(M.trim,w+.02,.18,.12,0,y0+.16,-len/2-.01,0,false);B.box(M.trim,w+.02,.18,.12,0,y0+.16,len/2+.01,0,false);
    B.box(M.trim,w*.5,.16,.03,0,hood-.32,-len/2-.01,0,false);B.box(M.white,.5,.11,.02,0,y0+.34,len/2+.03,0,false);
    for(const sd of [-1,1])B.box(M.trim,.1,.08,.16,sd*(w/2+.04),belt+.06,a+.15);
    wheel(zf,.34,w/2-.12);wheel(zr,.34,w/2-.12);lights(-len/2,len/2,hood-.18,w/2);
    if(kind==='taxi'){B.add(rbox(.7,.2,.3,.05),M.white,mx(0,roof+.08,.1));B.box(M.trim,.72,.04,.32,0,roof-.01,.1)}
  }
  const g=new T.Group(),inner=new T.Group();g.add(inner);
  const map=B.flush(inner,null,false);
  inner.traverse(m=>{if(m.isMesh){m.geometry.userData.own=0;m.castShadow=true}});
  for(const k of ['paint','tail','amber']){const m=map.get(PH[k]);if(m)m.userData.slot=k}
  return CAR_T[kind]={g,len,w,h};
}
function carModel(kind,color){
  const t=carTemplate(kind),g=t.g.clone(true),inner=g.children[0],out={g,inner,len:t.len,w:t.w,h:t.h,tails:[],hz:[]};
  inner.traverse(m=>{const s=m.userData.slot;if(s==='paint')m.material=paint(color);else if(s==='tail'){m.material=M.tail;out.tails.push(m)}else if(s==='amber'){m.material=M.amber;out.hz.push(m)}});
  return out;
}

/* ---------- buses ---------- */
function busModel(S,color,routeNo,routeText){
  const g=new T.Group(),body=new T.Group();g.add(body);
  const pm=phys({color,roughness:.34,metalness:.14,clearcoat:.75,clearcoatRoughness:.1,vertexColors:true});
  const ws=phys({color:'#0e171c',roughness:.02,transparent:true,opacity:.2,depthWrite:false});ws.userData.ro=2;
  const tailM=M.tail.clone(),im=[0,1].map(()=>std({color:'#5a3a00',emissive:'#ffaa00',emissiveIntensity:0,roughness:.3})),rev=std({color:'#ddd',emissive:'#ffffff',emissiveIntensity:0});
  const led=new T.MeshBasicMaterial({map:ledTex(routeText||'NOT IN SERVICE',routeNo||''),toneMapped:false});led.userData.own=1;
  const model={g,body,spec:S,pm,ws,tailM,im,rev,led,acc:S.stripe?paint(S.stripe):M.trim,seatM:seatMat(S.seatCol||'#2f4f8f'),doors:[],wheels:[],seats:[],stand:[],secs:[],rear:null,sw:null,driver:null,beams:[]};
  if(S.artic){
    sec(model,body,-S.L/2,S.L/2,true,false,S.doors.map(d=>[-S.L/2+d[0],d[1]]),[-S.L/2+S.fo,-S.L/2+S.fo+S.wb]);
    const rear=new T.Group();rear.position.z=S.L/2+.45;body.add(rear);model.rear=rear;
    sec(model,rear,.45,.45+S.artic,false,true,S.rdoors.map(d=>[.45+d[0],d[1]]),[.45+S.artic-2.3]);
    const BB=new Batch();for(let i=0;i<7;i++){const z=S.L/2+.08+i*.13;BB.add(rbox(S.Wd-.1,S.H-.5,.1,.04),M.trim,mx(0,S.H/2+.05,z))}BB.flush(body);
    const RB=new Batch();RB.box(M.trim,S.Wd-.1,S.H-.5,.4,0,S.H/2+.05,.2);RB.flush(rear);
  }else sec(model,body,-S.L/2,S.L/2,true,true,S.doors.map(d=>[-S.L/2+d[0],d[1]]),[-S.L/2+S.fo,-S.L/2+S.fo+S.wb]);
  for(const s of [-1,1]){const sl=new T.SpotLight('#fff3dc',0,70,.42,.55,1.2);sl.position.set(s*(S.Wd/2-.4),1,-S.L/2-(S.nose||0)-.2);sl.target.position.set(s*1.2,0,-S.L/2-30);body.add(sl,sl.target);model.beams.push(sl)}
  if(S.roof==='trolley'){const B=new Batch();
    B.add(rbox(1.2,.25,1.4,.08),M.dark,mx(0,S.H+.12,1.2));
    for(const o of [-.32,.32]){const by=S.H+.3,bz=1.6,dy=5.9-by,l=6.2,dz=-Math.sqrt(Math.max(1,l*l-dy*dy)),a=Math.atan2(dz,dy);
      B.add(G.cyl8,M.dark,mx(o,by+dy/2,bz+dz/2,.035,l,.035,0,a));B.box(M.dark,.12,.1,.3,o,5.92,bz+dz)}
    B.flush(body)}
  // doors: two sliding glass leaves each
  for(const D of model.doorDefs){const [z,w,parent]=D,S2=model.spec,ht=D[3];
    for(const k of [-1,1]){const leaf=new T.Group();leaf.position.set(S2.Wd/2+.02,D[4]+ht/2,z+k*w/4);parent.add(leaf);
      mk(G.box,M.bglass,.03,ht-.08,w/2-.08,0,0,0,leaf);for(const e of [-1,1]){mk(G.box,M.trim,.05,ht,.06,0,0,e*(w/4-.03),leaf);mk(G.box,M.trim,.05,.06,w/2,0,e*(ht/2-.03),0,leaf)}
      mk(G.box,M.ypole,.03,ht*.6,.03,-.04,0,-k*(w/4-.12),leaf);
      model.doors.push({m:leaf,z0:z+k*w/4,k,w})}}
  g.traverse(o=>{if(o.isMesh&&o.geometry.userData.own!==1)o.geometry.userData.own=0});
  return model;
}
// one body section (a rigid bus, or one half of the articulated bus)
function sec(model,parent,z0,z1,isFront,isRear,doors,axles){
  const S=model.spec,{Wd,H,fl,belt}=S,hw=Wd/2,sk=.3,two=S.decks===2,len=z1-z0,zc=(z0+z1)/2;
  const wt1=two?S.wt1:S.wt,fl2=S.fl2,belt2=S.belt2,wt2=H-.42,roofB=H-.2;
  const EB=new Batch(),IB=new Batch(),pm=model.pm,acc=model.acc;
  const P=(sx,sy,sz,x,y,z)=>EB.add(segBox(sx,sy,sz),pm,mx(x,y,z,sx,sy,sz),true,WHITE);
  const paintI=two?(S.open?[[sk,belt],[wt1,belt2]]:[[sk,belt],[wt1,belt2],[wt2,roofB]]):[[sk,belt],[wt1,roofB]];
  const glassI=two&&!S.open?[[belt,wt1],[belt2,wt2]]:[[belt,wt1]];
  const doorTop=Math.min(fl+2.05,(two?belt2:roofB)-.12),archTop=Math.max(1.02,fl+.35);
  const nose=isFront&&S.nose?S.nose:0;
  model.doorDefs=(model.doorDefs||[]).concat(doors.map(d=>[d[0],d[1],parent,doorTop-fl-.02,fl+.01]));
  for(const sd of [-1,1]){
    const x=sd*(hw-.03),cuts=[z0,z1];
    for(const a of axles)cuts.push(a-.62,a+.62);
    if(sd>0)for(const [dz,dw] of doors)cuts.push(dz-dw/2,dz+dw/2);
    const zs=[...new Set(cuts.map(v=>clamp(v,z0,z1)))].sort((a,b)=>a-b);
    for(let i=0;i<zs.length-1;i++){const a=zs[i],b=zs[i+1],m=(a+b)/2,l=b-a;if(l<.02)continue;
      const arch=axles.some(z=>Math.abs(z-m)<.62),door=sd>0&&doors.some(d=>Math.abs(d[0]-m)<d[1]/2);
      const low=door?doorTop:arch?archTop:sk;
      for(const [y0,y1] of paintI){const ya=Math.max(y0,low);if(y1-ya>.02)P(.06,y1-ya,l,x,(ya+y1)/2,m)}
      for(const [y0,y1] of glassI){const ya=Math.max(y0,low);if(y1-ya>.05){EB.box(M.bglass,.03,y1-ya,l,sd*(hw-.01),(ya+y1)/2,m,0,false);EB.box(M.trim,.04,.06,l,sd*(hw+.005),ya+.03,m,0,false);EB.box(M.trim,.04,.06,l,sd*(hw+.005),y1-.03,m,0,false)}}
      if(!door&&!arch)EB.box(M.trim,.04,.12,l,sd*(hw+.01),sk+.06,m,0,false);
      if(!door&&belt-low>.2)EB.box(acc,.035,.09,l,sd*(hw+.012),belt-.14,m,0,false);
      if(!door)IB.box(M.intWall,.04,belt-fl,l,sd*(hw-.09),(fl+belt)/2,m,0,false);
      if(!door){for(let z=a+.05;z<b;z+=1.32)for(const [y0,y1] of glassI)EB.box(M.trim,.05,y1-y0,.08,sd*(hw+.004),(y0+y1)/2,z,0,false)}
      if(door){for(const e of [a,b])EB.box(M.trim,.05,doorTop-fl,.07,sd*(hw+.01),(fl+doorTop)/2,e,0,false);EB.box(M.trim,.05,.07,l,sd*(hw+.01),doorTop,m,0,false);
        if(fl>.6)for(let k=1;k<4;k++){const sy=fl*k/4;IB.box(M.floor,.32*(4-k),.05,l-.1,hw-.16*(4-k),sy,m,0,false)}}
    }
  }
  // roof
  if(!(two&&S.open))EB.add(rbox(Wd,.32,len-.02,.14),pm,mx(0,H-.16,zc),true,WHITE);
  else{EB.add(rbox(Wd,.1,len-.02,.05),pm,mx(0,belt2-.05,zc),true,WHITE);for(const sd of [-1,1])EB.box(M.chrome,.05,.05,len-.2,sd*(hw-.08),belt2+.42,zc);
    for(let z=z0+.4;z<z1;z+=1.6)for(const sd of [-1,1])EB.box(M.chrome,.04,.42,.04,sd*(hw-.08),belt2+.21,z)}
  if(S.front==='classic')for(const sd of [-1,1])EB.box(M.chrome,.03,.04,len,sd*(hw+.02),belt-.03,zc,0,false);
  // wheels and arch liners
  for(const az of axles)for(const sd of [-1,1]){
    EB.box(M.trim,.3,archTop-sk+.1,1.24,sd*(hw-.2),(archTop+sk)/2,az,0,false);
    const wg=new T.Group();wg.position.set(sd*(hw-.32),.5,az);parent.add(wg);
    const t=mk(G.wheel,M.tire,.3,.5,.5,0,0,0,wg,1);mk(G.wheel,M.rim,1.03,.6,.6,sd*.01,0,0,t);
    model.wheels.push({wg,t,front:isFront&&az===axles[0]});
  }
  // front
  if(isFront){
    const zf=z0,mt=S.front==='coach'?1.12:S.front==='school'?1.48:1.02,wsTop=two?wt1:(S.front==='coach'?H-.32:wt1+.1);
    if(nose){EB.add(rbox(Wd-.3,1.18-sk,nose,.12),pm,mx(0,(sk+1.18)/2+.05,zf-nose/2),true,WHITE);EB.box(M.trim,Wd-.6,.05,nose-.2,0,1.24,zf-nose/2);
      EB.box(M.chrome,Wd-.7,.5,.06,0,.82,zf-nose-.01,0,false);for(let i=-3;i<=3;i++)EB.box(M.trim,.04,.44,.07,i*.22,.82,zf-nose-.02,0,false);
      for(const s of [-1,1]){EB.add(G.cyl,M.head,mx(s*(hw-.4),.95,zf-nose-.02,.13,.06,.13,0,Math.PI/2),false);EB.box(model.im[s<0?0:1],.16,.1,.05,s*(hw-.4),.68,zf-nose-.02,0,false)}
      EB.box(M.trim,Wd-.2,.28,.2,0,.42,zf-nose-.08)}
    P(Wd,mt-sk,.08,0,(sk+mt)/2,zf+.04);
    if(S.front==='classic'){for(const s of [-1,1])EB.box(model.ws,(Wd-.34)/2,wsTop-mt,.03,s*((Wd-.34)/4+.04),(mt+wsTop)/2,zf+.01,0,false);EB.box(pm,.1,wsTop-mt,.06,0,(mt+wsTop)/2,zf+.03,0,true);
      EB.box(M.chrome,Wd*.55,.42,.05,0,.7,zf-.01,0,false)}
    else EB.box(model.ws,Wd-.14,wsTop-mt,.03,0,(mt+wsTop)/2,zf+.01,0,false);
    EB.box(M.trim,Wd,.06,.06,0,mt,zf,0,false);EB.box(M.trim,Wd,.06,.06,0,wsTop,zf,0,false);for(const s of [-1,1])EB.box(M.trim,.07,wsTop-mt,.07,s*(hw-.03),(mt+wsTop)/2,zf,0,false);
    const ledY=two?(wt1+belt2)/2:(wsTop+roofB)/2;
    if(two){P(Wd,belt2-wt1,.08,0,(wt1+belt2)/2,zf+.04);if(!S.open){EB.box(model.ws,Wd-.14,wt2-belt2,.03,0,(belt2+wt2)/2,zf+.01,0,false);P(Wd,roofB-wt2,.08,0,(wt2+roofB)/2,zf+.04)}else EB.box(M.chrome,Wd-.1,.05,.05,0,belt2+.42,zf+.08)}
    else if(roofB-wsTop>.05)P(Wd,roofB-wsTop,.08,0,(wsTop+roofB)/2,zf+.04);
    EB.box(M.trim,Wd-.4,.32,.03,0,ledY,zf-.005,0,false);EB.add(G.vplane,model.led,mx(0,ledY,zf-.022,Wd-.5,.26,1,Math.PI),false);
    if(!nose){for(const s of [-1,1]){
        if(S.front==='classic'){EB.add(G.cyl,M.head,mx(s*(hw-.38),.75,zf-.02,.14,.06,.14,0,Math.PI/2),false);EB.add(G.torus,M.chrome,mx(s*(hw-.38),.75,zf-.03,.15,.15,.15),false)}
        else{EB.add(rbox(.46,.16,.06,.04),M.head,mx(s*(hw-.38),.78,zf-.01),false);EB.box(M.head,.5,.025,.03,s*(hw-.4),.9,zf-.015,0,false)}
        EB.box(model.im[s<0?0:1],.16,.1,.05,s*(hw-.15),.78,zf-.02,0,false)}
      EB.add(rbox(Wd+.04,.34,.24,.06),M.trim,mx(0,.46,zf-.06));EB.box(M.white,.5,.12,.03,0,.55,zf-.19,0,false);EB.box(M.trim,Wd*.5,.14,.03,0,.82,zf-.005,0,false)}
    for(const s of [-1,1])EB.box(M.trim,.03,.4,.04,s*.35,mt+.2,zf-.01,0,false,0,s*.9);
    const my=S.front==='coach'?2.5:two?2.15:Math.min(2.25,wsTop-.2);
    for(const s of [-1,1]){EB.box(M.trim,.05,.05,.5,s*(hw+.18),my+.2,zf+.05,s*.55);EB.add(rbox(.16,.44,.24,.05),M.plastic,mx(s*(hw+.4),my,zf-.18))}
    model.mirrors=[];for(const s of [-1,1]){const gm=mk(G.vplane,M.chrome,-.13,.38,1,s*(hw+.4),my,zf-.18+.125,parent);model.mirrors.push({m:gm,s,pos:new T.Vector3(s*(hw+.4),my,zf-.04)})}
    model.wipers=[];{const lb=Math.min(1.05,(wsTop-mt)*.82);for(const px of [-Wd*.3,Wd*.08]){const wg=new T.Group();wg.position.set(px,mt+.06,zf-.04);parent.add(wg);
      mk(G.box,M.dark,.022,lb,.025,0,lb/2,0,wg);mk(G.box,M.dark,.05,.05,.05,0,0,0,wg);wg.rotation.z=1.42;model.wipers.push(wg)}}
    // driver's cab
    const dx=-hw+.64,dz=zf+1.28,ds=fl+.5,sm=model.seatM;
    IB.add(rbox(.5,.12,.5,.04),sm,mx(dx,ds,dz),false);IB.add(rbox(.5,.7,.1,.04),sm,mx(dx,ds+.42,dz+.27,1,1,1,0,.12),false);IB.box(M.dark,.12,.45,.12,dx,ds-.25,dz,0,false);
    IB.add(rbox(Wd-.2,.36,.55,.08),M.dash,mx(0,mt-.1,zf+.33),false);
    IB.add(rbox(.62,.22,.28,.06),M.dash,mx(dx,mt+.06,zf+.6),false);IB.box(M.lcd,.4,.1,.02,dx,mt+.1,zf+.75,0,false,-.5);
    IB.box(M.intWall,.05,1.25,.95,dx+.48,fl+.62,dz+.05,0,false);IB.box(M.ypole,.04,.04,.9,dx+.48,fl+1.28,dz+.05,0,false);
    IB.add(rbox(.32,.36,.24,.04),M.dash,mx(dx+.5,fl+1.05,zf+.95),false);IB.box(M.lcd,.2,.12,.02,dx+.5,fl+1.12,zf+.82,0,false);
    IB.box(M.lcd,.95,.22,.04,0,(two?fl2:wt1)-.25,zf+2.25,0,false);
    {const c=document.createElement('canvas');c.width=512;c.height=112;const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;
      const im=mk(G.vplane,Object.assign(new T.MeshBasicMaterial({map:tx,toneMapped:false}),{userData:{own:1}}),.9,.19,1,0,(two?fl2:wt1)-.25,zf+2.25+.025,parent);model.info={c,g:c.getContext('2d'),tx,m:im,txt:''}}
    const swg=new T.Group();swg.position.set(dx,mt+.1,zf+.86);swg.rotation.x=-1.05;parent.add(swg);
    mk(TORUS,M.plastic,1,1,1,0,0,0,swg);const sp=new T.Group();swg.add(sp);mk(G.box,M.plastic,.42,.035,.03,0,0,0,sp);mk(G.box,M.plastic,.035,.2,.03,0,-.1,0,sp);mk(G.box,M.amber,.04,.05,.032,0,.22,0,sp);
    model.sw=sp;
    const dl=makeLook('adult');dl.shirt='#dfe7ef';dl.pants='#2b2d42';dl.acc=[];const drv=personMesh(dl,'sit',true);drv.position.set(dx,ds+.05-.365,dz-.04);parent.add(drv);model.driver=drv;
    model.eye=new T.Vector3(dx,ds+1.06,dz-.12);
    model.pEye=two?new T.Vector3(-.45,fl2+1.22,zf+1.15):new T.Vector3(.15,fl+1.62,zf+len*.55);
  }
  // rear
  if(isRear){
    const zr=z1;P(Wd,roofB-sk,.08,0,(sk+roofB)/2,zr-.04);
    const rwa=two?belt2+.1:belt+.35,rwb=two?(S.open?belt2:wt2-.1):wt1-.1;
    if(!(two&&S.open))EB.add(rbox(Wd-.5,rwb-rwa,.03,.06),M.cglass,mx(0,(rwa+rwb)/2,zr+.005),false);
    if(two)EB.add(rbox(Wd-.6,wt1-belt-.4,.03,.06),M.cglass,mx(0,(belt+wt1)/2+.1,zr+.005),false);
    for(const s of [-1,1]){EB.add(rbox(.3,.5,.06,.04),model.tailM,mx(s*(hw-.22),1.05,zr+.01),false);EB.box(model.im[s<0?0:1],.22,.12,.05,s*(hw-.22),1.42,zr+.01,0,false)}
    EB.box(model.rev,.22,.1,.05,0,.95,zr+.02,0,false);EB.box(M.white,.52,.12,.03,0,.72,zr+.02,0,false);
    for(const y of [1.18,1.26,1.34])EB.box(M.trim,Wd-1.3,.04,.03,0,y,zr+.01,0,false);
    EB.add(rbox(Wd+.04,.34,.24,.06),M.trim,mx(0,.46,zr+.06));
    EB.add(G.vplane,model.led,mx(0,rwa-.2,zr+.02,1,.2,1),false,null,[0,0,.25,1]);
  }
  // roof equipment
  const rz=isFront?zc+.6:zc;
  if(S.roof==='ac')EB.add(rbox(1.7,.34,3.2,.12),M.white,mx(0,H+.15,rz));
  if(S.roof==='battery'){EB.add(rbox(2.1,.38,4.6,.14),paint('#e9eef2'),mx(0,H+.17,rz));EB.box(M.trim,.55,.14,.55,0,H+.42,z0+1.8)}
  if(S.roof==='h2'){EB.add(rbox(2.15,.5,4.2,.18),paint('#dfe6ea'),mx(0,H+.22,rz));for(let i=-1.5;i<=1.5;i++)EB.add(G.cyl,M.metal,mx(i*.48,H+.28,rz,.2,4.3,.2,0,Math.PI/2))}
  if(S.front==='school'){for(const s of [-1,1]){EB.box(M.red,.05,.14,.14,s*(hw-.2),H-.1,z0+.05,0,false);EB.box(M.amber,.05,.14,.14,s*(hw-.5),H-.1,z0+.05,0,false)}EB.box(M.red,.03,.45,.45,-hw-.04,1.7,z0+1.2,0,false)}
  // interior shell
  IB.box(M.floor,Wd-.14,.06,len-.08,0,fl-.03,zc,0,false);
  const ceilY=two?fl2-.12:wt1+.08;IB.box(M.ceil,Wd-.14,.04,len-.1,0,ceilY,zc,0,false);
  for(const sd of [-1,1])IB.box(M.intLight,.16,.02,len-1.2,sd*(hw-.5),ceilY-.03,zc,0,false);
  if(two){IB.box(M.floor,Wd-.14,.06,len-4,0,fl2-.03,zc+2,0,false);IB.box(M.floor,Wd-1.05,.06,4-.1,.45,fl2-.03,z0+2,0,false);
    for(const sd of [-1,1])IB.box(M.intWall,.04,belt2-fl2,len-.1,sd*(hw-.09),(fl2+belt2)/2,zc,0,false);
    if(!S.open){IB.box(M.ceil,Wd-.14,.04,len-.1,0,wt2+.06,zc,0,false);for(const sd of [-1,1])IB.box(M.intLight,.16,.02,len-1.2,sd*(hw-.5),wt2+.03,zc,0,false)}
    const n=10;for(let i=0;i<n;i++){const hgt=(i+1)*(fl2-fl)/n;IB.box(M.floor,.72,hgt,.22,-hw+.48,fl+hgt/2,z0+3.75-i*.21,0,false)}
    IB.box(M.ypole,.04,2.6,.04,-hw+.86,fl+1.3,z0+2.7,0,false)}
  if(S.seats==='coach')for(const sd of [-1,1]){IB.box(M.dark,.5,.06,len-3.2,sd*(hw-.32),wt1-.18,zc+.8,0,false);IB.box(M.intLight,.08,.02,len-3.4,sd*(hw-.6),wt1-.22,zc+.8,0,false)}
  if(S.seats==='airport')for(const z of [z0+3.2,z0+7.6])IB.add(rbox(.7,1.1,1.3,.05),M.metal,mx(-hw+.45,fl+.55,z),false);
  layoutSeats(model,parent,IB,z0,z1,fl,isFront,isRear,doors,axles,0);
  if(two)layoutSeats(model,parent,IB,z0,z1,fl2,false,isRear,[],[],1);
  const em=EB.flush(parent,null),im2=IB.flush(parent,null);for(const m of im2.values())m.castShadow=false;
  model.secs.push({g:parent,paint:em.get(pm),ws:em.get(model.ws),z0,z1});
}
function layoutSeats(model,parent,IB,z0,z1,y,isFront,isRear,doors,axles,deck){
  const S=model.spec,hw=S.Wd/2,two=S.decks===2,ceil=deck?(S.open?y+1.9:S.H-.45):two?S.fl2-.14:S.wt+.06,sm=model.seatM;
  const start=isFront||deck?z0+(deck?4.1:2.35):z0+.6,end=z1-.45;
  const coach=S.seats==='coach',bench=S.seats==='bench',airport=S.seats==='airport',pitch=coach?.86:bench?.92:.8;
  const busy=(z,sd)=>(sd>0&&doors.some(d=>Math.abs(d[0]-z)<d[1]/2+.45))||(sd<0&&!deck&&doors.length>1&&Math.abs(doors[1][0]-z)<1.1)||(sd<0&&two&&!deck&&z<z0+4&&z>z0+1.6);
  const seat=(x,z,raise,face)=>{const sy=y+.44+raise;
    IB.add(rbox(.43,.1,.44,.04),sm,mx(x,sy,z,1,1,1,face),false);
    const bz=z+(face?0:.22),bx=face?x+Math.sign(x)*.22:x;
    IB.add(rbox(face?.08:.43,coach?.82:.62,face?.43:.08,.04),sm,mx(bx,sy+(coach?.44:.34),bz,1,1,1,0,face?0:.12),false);
    if(!raise)IB.box(M.metal,.05,.42,.05,x,y+.2,z,0,false);
    model.seats.push({p:new T.Vector3(x,sy+.05-.365,z-(face?0:.02)),ry:face||0,g:parent,used:null})};
  if(airport){for(let z=start+.4;z<end;z+=.62)if(!(z>z0+2.5&&z<z0+4)&&!(z>z0+6.9&&z<z0+8.3))seat(-hw+.36,z,0,-Math.PI/2)}
  else{
    for(let z=end-(isRear&&!deck?.9:.4);z>start;z-=pitch){
      const raise=axles.some(a=>Math.abs(a-z)<.75)?.16:0;
      for(const sd of [-1,1]){if(busy(z,sd))continue;
        if(bench){IB.add(rbox(.95,.1,.44,.04),sm,mx(sd*(hw-.54),y+.44,z),false);IB.add(rbox(.95,.62,.1,.04),sm,mx(sd*(hw-.54),y+.78,z+.24),false);
          for(const o of [.3,.78])model.seats.push({p:new T.Vector3(sd*(hw-o),y+.49-.365,z-.02),ry:0,g:parent,used:null})}
        else{seat(sd*(hw-.33),z,raise,0);seat(sd*(hw-.79),z,raise,0)}
      }
    }
    if(isRear&&!bench){const z=end-.35;for(let i=0;i<5;i++)seat(-hw+.35+i*(S.Wd-.7)/4,z,.2,0)}
  }
  for(let z=start+.3;z<end-.5;z+=1.6)for(const sd of [-1,1]){if(airport&&sd<0)continue;const x=sd*(hw-1.04);
    IB.box(M.ypole,.045,ceil-y,.045,x,(y+ceil)/2,z,0,false);if(((z*7)|0)%2===0)IB.box(M.stopBtn,.07,.09,.06,x,y+1.25,z-.04,0,false)}
  for(const sd of [-1,1])IB.box(M.ypole,.035,.035,end-start,sd*(hw-1.04),ceil-.12,(start+end)/2,0,false);
  for(let z=start+.6;z<end-1;z+=.75)model.stand.push({p:new T.Vector3(rnd(-.18,.18),y,z),ry:rnd(-.6,.6),g:parent,used:null});
}
/* ---- dents: push panel vertices inwards around the impact point and scuff the paint ---- */
const crackTex=(()=>{const[c,g]=canvas(512,256);g.clearRect(0,0,512,256);g.strokeStyle='rgba(235,245,250,.9)';g.lineWidth=1.6;
  for(let k=0;k<3;k++){const cx=rnd(120,400),cy=rnd(60,200);for(let i=0;i<14;i++){let x=cx,y=cy;g.beginPath();g.moveTo(x,y);const a=rnd(6.28);for(let j=0;j<6;j++){x+=Math.cos(a+rnd(-.5,.5))*rnd(12,34);y+=Math.sin(a+rnd(-.5,.5))*rnd(12,34);g.lineTo(x,y)}g.stroke()}
    for(let r=10;r<60;r+=16){g.beginPath();g.arc(cx,cy,r+rnd(-4,4),0,7);g.stroke()}}return tex(c,1)})();
const crackMat=phys({color:'#0e171c',map:crackTex,roughness:.1,transparent:true,opacity:.75,depthWrite:false});
function tessellate(g,maxE){ // split the body panels finely so a dent bends the metal instead of moving a single corner
  const src=g.index?g.toNonIndexed():g,A=src.attributes,names=Object.keys(A).filter(k=>A[k].itemSize),out={};for(const k of names)out[k]=[];
  const P=A.position,m2=maxE*maxE;
  const vert=i=>names.map(k=>{const a=A[k],r=[];for(let c=0;c<a.itemSize;c++)r.push(a.array[i*a.itemSize+c]);return r});
  const mid=(u,v)=>u.map((x,k)=>x.map((y,c)=>(y+v[k][c])/2));
  const d2=(u,v)=>{const a=u[0],b=v[0];return (a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2};
  const emit=t=>{for(const v of t)names.forEach((k,j)=>out[k].push(...v[j]))};
  const split=(a,b,c,depth)=>{const e0=d2(a,b),e1=d2(b,c),e2=d2(c,a),mx=Math.max(e0,e1,e2);
    if(mx<=m2||depth>10){emit([a,b,c]);return}
    if(mx===e0){const m=mid(a,b);split(a,m,c,depth+1);split(m,b,c,depth+1)}
    else if(mx===e1){const m=mid(b,c);split(a,b,m,depth+1);split(a,m,c,depth+1)}
    else{const m=mid(c,a);split(a,b,m,depth+1);split(m,b,c,depth+1)}};
  for(let i=0;i<P.count;i+=3)split(vert(i),vert(i+1),vert(i+2),0);
  const ng=new T.BufferGeometry();names.forEach(k=>ng.setAttribute(k,new T.Float32BufferAttribute(out[k],A[k].itemSize)));
  const ni=names.indexOf('normal');if(ni>=0){const n=ng.attributes.normal;for(let i=0;i<n.count;i++){const x=n.getX(i),y=n.getY(i),z=n.getZ(i),l=Math.hypot(x,y,z)||1;n.setXYZ(i,x/l,y/l,z/l)}}
  ng.computeBoundingSphere();return ng}
function dentBus(secRec,p,sev){ // p in the section's local frame; sev 0 small, 1 medium, 2 big
  const depth=[.06,.14,.28][sev],rad=[.45,.8,1.25][sev],mesh=secRec.paint;if(!mesh)return;
  if(!secRec.fine){secRec.fine=1;const og=mesh.geometry;mesh.geometry=tessellate(og,lowGPU?.34:.24);mesh.geometry.userData.own=1;if(og.userData.own)og.dispose()} // fine panels only once the bus is first hit
  const G2=mesh.geometry,P=G2.attributes.position,N=G2.attributes.normal,C=G2.attributes.color,n=P.count,hit=new Uint8Array(n);
  for(let i=0;i<n;i++){const dx=P.getX(i)-p.x,dy=P.getY(i)-p.y,dz=P.getZ(i)-p.z,d2=dx*dx+dy*dy+dz*dz;if(d2>rad*rad)continue;
    const f=(1-d2/(rad*rad))**2,j=.55+.45*Math.sin(P.getX(i)*31+P.getY(i)*17+P.getZ(i)*23)*Math.sin(P.getY(i)*13-P.getZ(i)*29),k=depth*f*j;
    P.setXYZ(i,P.getX(i)-N.getX(i)*k,P.getY(i)-N.getY(i)*k,P.getZ(i)-N.getZ(i)*k);
    if(C){const sc=f>.55&&j>.7?.75:0,c=1-f*(.3+.25*sev)-sc*.3,g2=sc?.62:.3;C.setXYZ(i,C.getX(i)*c+(1-c)*g2,C.getY(i)*c+(1-c)*g2,C.getZ(i)*c+(1-c)*(g2+.01))}hit[i]=1}
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<n;i+=3){if(!(hit[i]|hit[i+1]|hit[i+2]))continue;a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1);c.fromBufferAttribute(P,i+2);
    b.sub(a);c.sub(a);b.cross(c).normalize();for(let k=0;k<3;k++)N.setXYZ(i+k,b.x,b.y,b.z)}
  P.needsUpdate=N.needsUpdate=true;if(C)C.needsUpdate=true;G2.computeBoundingSphere();
  if(sev===2&&secRec.ws&&p.z<secRec.z0+.6&&p.y>.9)secRec.ws.material=crackMat;
}

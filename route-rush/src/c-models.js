/* ===== vehicle models ===== */
const BUSES=[
 {id:'city',name:'City Classic',desc:'A dependable diesel single-decker. Balanced in every way.',L:12,Wd:2.55,H:3.15,wb:6.1,cap:20,top:17.5,acc:1.7,brk:6.2,agil:1,fuel:'Diesel',unlock:0},
 {id:'dd',name:'Double Decker',desc:'Two floors and 34 seats, but taller, heavier and slower to turn.',L:11.2,Wd:2.55,H:4.4,wb:5.8,cap:34,top:15.5,acc:1.35,brk:5.6,agil:.85,fuel:'Diesel',unlock:2},
 {id:'ev',name:'Electric Glider',desc:'Quick off the line and nearly silent. Braking charges the battery.',L:12,Wd:2.55,H:3.3,wb:6.3,cap:22,top:19,acc:2.3,brk:6.6,agil:1.08,fuel:'Battery',unlock:4}];
const PAINTS=['#f2b705','#d62828','#1f6fb2','#2a9d8f','#f1eee6','#3a3f47'];
const CARCOL=['#e9edf0','#b8c2c9','#a4161a','#1d4e89','#2b2f36','#6b2737','#4f7cac','#d9d9d9','#3c6e47','#8d6a3f','#5a5f66','#f4f4f4'];
const brakeMat=std({color:'#ff2a1a',emissive:'#ff2a1a',emissiveIntensity:3,roughness:.3});
const paintMats=new Map();
function paint(c){let m=paintMats.get(c);if(!m){m=std({color:c,roughness:.36,metalness:.08});paintMats.set(c,m)}return m}

function carModel(kind,color){
  const g=new T.Group(),inner=new T.Group();g.add(inner);
  const P=paint(color),tails=[];let len,w,h;
  const axle=(z,r,wd)=>mk(G.wheel,M.tire,wd/2,r,r,0,r,z,inner,1);
  const lights=(zf,zr,y,hw)=>{for(const s of [-1,1]){mk(G.box,M.head,.36,.13,.06,s*(hw-.3),y,zf,inner);tails.push(mk(G.box,M.tail,.34,.14,.06,s*(hw-.28),y+.05,zr,inner))}};
  if(kind==='van'){
    len=5.2;w=2;h=2.2;
    mk(G.box,P,w,1.85,len-.9,0,1.25,.45,inner,1);
    mk(G.box,P,w,1.05,.95,0,.88,-len/2+.48,inner,1);
    mk(G.box,M.glass,w-.12,.75,.06,0,1.72,-len/2+.96,inner).rotation.x=-.5;
    mk(G.box,M.glass,w+.02,.55,1,0,1.7,-len/2+1.5,inner);
    mk(G.box,M.dark,w,.08,.02,0,1.2,len/2+.02,inner);
    axle(-len/2+1.1,.36,w-.1);axle(len/2-1.1,.36,w-.1);lights(-len/2-.01,len/2+.01,.95,w/2);
  }else if(kind==='truck'){
    len=7.4;w=2.3;h=3;
    mk(G.box,P,w,2.2,1.9,0,1.45,-len/2+.95,inner,1);
    mk(G.box,M.glass,w-.1,.85,.06,0,1.95,-len/2-.01,inner);
    mk(G.box,M.white,w+.1,2.7,5.3,0,1.85,len/2-2.65,inner,1);
    mk(G.box,M.dark,w,.12,6,0,.55,.3,inner,1);
    axle(-len/2+1.1,.45,w-.1);axle(len/2-1.4,.45,w-.1);lights(-len/2-.01,len/2+.01,.75,w/2);
  }else{
    const suv=kind==='suv';len=suv?4.7:4.4;w=suv?1.9:1.82;h=suv?1.75:1.45;
    const bh=suv?.82:.68,y0=suv?.34:.26;
    mk(G.box,P,w,bh,len,0,y0+bh/2,0,inner,1);
    mk(G.box,M.glass,w-.22,h-y0-bh-.06,suv?2.7:2.25,0,y0+bh+(h-y0-bh)/2-.03,suv?.35:.3,inner,1);
    mk(G.box,P,w-.26,.06,suv?2.5:2,0,h-.03,suv?.4:.35,inner,1);
    mk(G.box,M.dark,w+.02,.16,.12,0,y0+.1,-len/2,inner);mk(G.box,M.dark,w+.02,.16,.12,0,y0+.1,len/2,inner);
    axle(-len/2+1.05,.33,w-.08);axle(len/2-1.05,.33,w-.08);lights(-len/2-.01,len/2+.01,y0+bh*.62,w/2);
    if(kind==='taxi'){mk(G.box,M.white,.7,.2,.32,0,h+.1,.35,inner);}
  }
  const hz=[];for(const s of [-1,1])for(const z of [-len/2-.02,len/2+.02])hz.push(mk(G.box,M.amber,.16,.1,.04,s*(w/2-.1),h*.45,z,inner));
  return {g,inner,len,w,h,tails,hz};
}

function ledTex(text){const[c,g]=canvas(512,64);g.fillStyle='#0d0f10';g.fillRect(0,0,512,64);g.fillStyle='#ffb020';g.font='800 40px Overpass,sans-serif';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#ff9000';g.shadowBlur=8;g.fillText(text,256,35);const t=tex(c,1);return t}

function busModel(spec,color){
  const {L,Wd,H}=spec,hw=Wd/2,g=new T.Group(),ext=new T.Group();g.add(ext);
  const P=paint(color),acc=spec.id==='ev'?paint('#e9eef2'):M.dark;
  const glass=std({color:'#17242d',roughness:.06,metalness:.65,emissive:'#fff0c8',emissiveIntensity:0});
  mk(G.box,P,Wd,H-.34,L,0,.34+(H-.34)/2,0,ext,1,1);
  mk(G.box,M.dark,Wd+.02,.3,L-.2,0,.42,0,ext);
  mk(G.box,acc,Wd+.03,.16,L,0,1.38,0,ext);
  const decks=spec.id==='dd'?[[1.62,2.55],[3.05,3.95]]:[[1.62,H-.42]];
  for(const [a,b] of decks){
    mk(G.box,glass,Wd+.04,b-a,L-3.3,0,(a+b)/2,.95,ext);
    mk(G.box,glass,.04,b-a,1.1,hw+.01,(a+b)/2,-L/2+1.55,ext);
  }
  mk(G.box,glass,.05,decks[0][1]-decks[0][0],1.3,-hw-.01,(decks[0][0]+decks[0][1])/2,-L/2+1.6,ext);
  // front
  const wsTop=spec.id==='dd'?2.6:H-.55;
  mk(G.box,glass,Wd-.12,wsTop-1.05,.06,0,(wsTop+1.05)/2,-L/2-.02,ext);
  if(spec.id==='dd')mk(G.box,glass,Wd-.2,.85,.06,0,3.5,-L/2-.02,ext);
  const led=new T.MeshBasicMaterial({map:ledTex('99  CROSSTOWN'),toneMapped:false});
  const dy=spec.id==='dd'?2.86:H-.3;
  mk(new T.PlaneGeometry(1,1),led,Wd-.5,.3,1,0,dy,-L/2-.06,ext).rotation.y=Math.PI;
  mk(new T.PlaneGeometry(1,1),led,Wd-.7,.26,1,0,H-.32,L/2+.06,ext);
  mk(G.box,glass,Wd-.4,.95,.05,0,2.15,L/2+.02,ext);
  if(spec.id==='dd')mk(G.box,glass,Wd-.4,.78,.05,0,3.5,L/2+.02,ext);
  // rear detail: number plate and engine grille
  mk(G.box,M.white,.56,.13,.03,0,.8,L/2+.03,ext);
  for(const y of [1.17,1.25,1.33])mk(G.box,M.dark,Wd-1.5,.04,.03,0,y,L/2+.03,ext);
  mk(G.box,M.dark,Wd+.04,.36,.22,0,.5,-L/2-.08,ext);mk(G.box,M.dark,Wd+.04,.36,.22,0,.5,L/2+.08,ext);
  for(const s of [-1,1]){
    mk(G.box,M.head,.42,.2,.06,s*(hw-.35),.9,-L/2-.06,ext);
    mk(G.box,M.dark,.06,.06,.5,s*(hw+.2),2.55,-L/2+.15,ext);mk(G.box,M.plastic,.12,.4,.22,s*(hw+.42),2.35,-L/2+.3,ext);
  }
  const tails=[];for(const s of [-1,1])tails.push(mk(G.box,M.tail,.32,.42,.06,s*(hw-.25),1,L/2+.04,ext));
  const ind={l:[],r:[]};const im=[std({color:'#5a3a00',emissive:'#ffaa00',emissiveIntensity:0}),std({color:'#5a3a00',emissive:'#ffaa00',emissiveIntensity:0})];
  for(const s of [-1,1])for(const z of [-L/2-.06,L/2+.06])(s<0?ind.l:ind.r).push(mk(G.box,s<0?im[0]:im[1],.22,.14,.05,s*(hw-.25),1.35,z,ext));
  const rev=std({color:'#ddd',emissive:'#ffffff',emissiveIntensity:0});mk(G.box,rev,.22,.12,.05,0,1,L/2+.05,ext);
  // roof gear
  if(spec.id==='city')mk(G.box,M.white,1.6,.32,3.4,0,H+.16,.8,ext,1);
  if(spec.id==='ev'){mk(G.box,paint('#e9eef2'),2.1,.36,5,0,H+.18,.4,ext,1);mk(G.box,M.dark,.5,.12,.5,0,H+.42,-2.6,ext)}
  // wheels
  const fz=-L/2+2.7,rz=fz+spec.wb,wheels=[];
  for(const z of [fz,rz])for(const s of [-1,1]){const wg=new T.Group();wg.position.set(s*(hw-.3),.52,z);ext.add(wg);const t=mk(G.wheel,M.tire,.32,.52,.52,0,0,0,wg,1);mk(G.wheel,M.rim,.33,.3,.3,0,0,0,wg);wheels.push({wg,front:z===fz,t})}
  // doors (right side): front + middle
  const doors=[];
  for(const dz of [-L/2+1.55,spec.id==='dd'?.2:-.1]){
    for(const k of [-1,1]){const d=mk(G.box,glass,.06,2.3,.58,hw+.03,1.5,dz+k*.29,ext);doors.push({m:d,z0:dz+k*.29,k})}
    mk(G.box,M.dark,.05,2.36,.04,hw+.04,1.5,dz,ext);
  }
  // headlight beams
  const beams=[];
  for(const s of [-1,1]){const sl=new T.SpotLight('#fff3dc',0,70,.42,.55,1.2);sl.position.set(s*(hw-.4),1,-L/2-.2);sl.target.position.set(s*1.2,0,-L/2-30);g.add(sl,sl.target);beams.push(sl)}
  // driver cab (only shown in cab view)
  const cab=new T.Group();cab.visible=false;g.add(cab);
  const cz=-L/2;
  mk(G.box,M.plastic,Wd-.1,.5,.9,0,1.18,cz+.5,cab);
  mk(G.box,M.dark,Wd,.07,.12,0,H-.12,cz+.1,cab);
  for(const s of [-1,1])mk(G.box,M.dark,.07,H-1.1,.07,s*(hw-.04),(H+.95)/2,cz+.08,cab);
  mk(G.box,M.dark,.1,.1,2.2,-hw+.02,1.55,cz+1.2,cab);mk(G.box,M.dark,.1,.1,2.2,hw-.02,1.55,cz+1.2,cab);
  const sw=new T.Group();sw.position.set(-hw+.78,1.5,cz+1.1);sw.rotation.x=-1.05;cab.add(sw);
  const rim=new T.Mesh(new T.TorusGeometry(.26,.028,8,28),M.plastic);sw.add(rim);
  const spokes=new T.Group();sw.add(spokes);mk(G.box,M.plastic,.5,.04,.03,0,0,0,spokes);mk(G.box,M.plastic,.04,.25,.03,0,-.12,0,spokes);mk(G.box,M.amber,.04,.05,.032,0,.25,0,spokes);
  const dash=std({color:'#0f1417',emissive:'#5cc8ff',emissiveIntensity:.3});mk(G.box,dash,.32,.12,.03,-hw+.78,1.5,cz+.75,cab).rotation.x=-.9;
  return {g,ext,cab,sw:spokes,wheels,doors,tails,ind,im,rev,glass,beams,spec,fz,rz};
}

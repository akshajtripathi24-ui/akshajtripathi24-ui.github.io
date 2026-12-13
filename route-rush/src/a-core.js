/* ===== core: renderer, sky, light, textures, materials ===== */
const T=THREE;
if(T.ColorManagement)T.ColorManagement.legacyMode=false;
const LANES=[-5.1,-1.7,1.7,5.1];          // 0,1 oncoming; 2 our inner; 3 our curb lane
const CURB=6.8,WALK=11.6,BFRONT=12.4,CROSSW=13;
const isTouch=matchMedia('(pointer:coarse)').matches;
const lowGPU=isTouch||(navigator.hardwareConcurrency||4)<=4;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const pick=a=>a[Math.random()*a.length|0];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const $=id=>document.getElementById(id);

const cv=$('gl');
const R=new T.WebGLRenderer({canvas:cv,antialias:!lowGPU,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(window.devicePixelRatio||1,lowGPU?1.5:2));
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();
const cam=new T.PerspectiveCamera(60,1,.1,1000);
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const ANISO=Math.min(8,R.capabilities.getMaxAnisotropy());

/* ---- sky dome ---- */
const skyU={top:{value:new T.Color()},hor:{value:new T.Color()},sunDir:{value:new T.Vector3(0,1,0)},sunCol:{value:new T.Color()},night:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(900,32,16),new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top,hor,sunCol,sunDir;uniform float night;varying vec3 vP;float hh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}'+
  'void main(){float y=max(vP.y,0.);vec3 c=mix(hor,top,pow(y,.5));float sd=max(dot(vP,sunDir),0.);c+=sunCol*(pow(sd,900.)*3.+pow(sd,10.)*.22);'+
  'if(night>.3){vec3 q=floor(vP*380.);float s=step(.9975,hh(q))*smoothstep(.03,.3,y);c+=vec3(s)*(night-.3)*1.6;}'+
  'if(vP.y<0.)c=hor;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'}));
sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);
scene.fog=new T.Fog(0xc6e6f5,90,420);

/* ---- lights ---- */
const hemi=new T.HemisphereLight(0xcfe6ff,0x51493e,.8);scene.add(hemi);
const sun=new T.DirectionalLight(0xffffff,1.6);
sun.castShadow=true;sun.shadow.mapSize.set(lowGPU?1024:2048,lowGPU?1024:2048);
{const c=sun.shadow.camera;c.left=-48;c.right=48;c.top=48;c.bottom=-48;c.near=1;c.far=320}
sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;
scene.add(sun,sun.target);

/* ---- time of day ---- */
const TOD=[ // hour, top, horizon, sun colour, sun i, hemi i, night
 [0,'#040a1c','#142140','#000000',0,.2,1],[5,'#091430','#26355a','#000000',0,.22,.95],
 [6.5,'#4c6aa6','#f3b78a','#ffb070',.7,.45,.35],[8,'#3f8fd8','#bfe0f2','#fff1d6',1.35,.62,0],
 [12,'#2f86da','#c6e6f5','#ffffff',1.6,.7,0],[17,'#3b88d0','#d2e4ef','#fff0d8',1.45,.65,0],
 [18.8,'#4a5ea8','#ffae70','#ff9a4a',.8,.5,.15],[20,'#1c2552','#5b4670','#ff7a3a',.15,.3,.65],
 [21.2,'#060d24','#1a2646','#000000',0,.22,1],[24,'#040a1c','#142140','#000000',0,.2,1]];
const ENV={hour:8,rain:0,night:0,wet:0};
const _c1=new T.Color(),_c2=new T.Color(),_v=new T.Vector3();
function setTime(hour,rain){
  ENV.hour=hour;ENV.rain=rain;
  let i=0;while(i<TOD.length-2&&hour>TOD[i+1][0])i++;
  const a=TOD[i],b=TOD[i+1],k=clamp((hour-a[0])/(b[0]-a[0]),0,1);
  const top=_c1.set(a[1]).lerp(_c2.set(b[1]),k).clone(),hor=_c1.set(a[2]).lerp(_c2.set(b[2]),k).clone(),sc=_c1.set(a[3]).lerp(_c2.set(b[3]),k).clone();
  let si=lerp(a[4],b[4],k),hi=lerp(a[5],b[5],k),nk=lerp(a[6],b[6],k);
  if(rain){const g=new T.Color(nk>.5?'#1b2333':'#8a96a3');top.lerp(g,.75*rain);hor.lerp(g.clone().offsetHSL(0,0,.06),.7*rain);si*=1-.75*rain;hi*=1-.15*rain;sc.multiplyScalar(1-.8*rain)}
  ENV.night=nk;
  skyU.top.value.copy(top);skyU.hor.value.copy(hor);skyU.sunCol.value.copy(sc);skyU.night.value=nk*(1-rain*.8);
  const el=Math.sin(clamp((hour-6.2)/13.6,0,1)*Math.PI)*1.05+.06;
  _v.set(Math.cos(el)*.62,Math.sin(el),Math.cos(el)*.55).normalize();
  skyU.sunDir.value.copy(_v);
  if(si<.12){sun.color.set('#9db2ff');sun.intensity=.32*(1-rain*.5);_v.set(-.35,.9,-.25).normalize()}
  else{sun.color.copy(sc).lerp(_c2.set('#ffffff'),.4);sun.intensity=si}
  sun.userData.dir=_v.clone();
  hemi.intensity=hi;hemi.color.copy(top).lerp(_c2.set('#ffffff'),.5);hemi.groundColor.set(nk>.5?'#20232c':'#5a5246');
  scene.fog.color.copy(hor);scene.fog.near=rain?40:90;scene.fog.far=rain?220:(nk>.5?300:420);
  R.toneMappingExposure=nk>.5?1.25:1.05;
  setNightMats(nk);
}

/* ---- canvas textures ---- */
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
function tex(c,srgb,rep){const t=new T.CanvasTexture(c);if(srgb)t.encoding=T.sRGBEncoding;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping}t.anisotropy=ANISO;return t}
function noise(g,w,h,n,a,col){g.fillStyle=col;for(let i=0;i<n;i++){g.globalAlpha=Math.random()*a;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2)}g.globalAlpha=1}
const FAC=[0,1,2].map(style=>{
  const S=512,C=64,[c,g]=canvas(S,S),[e,ge]=canvas(S,S);
  ge.fillStyle='#000';ge.fillRect(0,0,S,S);
  if(style===1){g.fillStyle='#b4634a';g.fillRect(0,0,S,S);g.fillStyle='rgba(60,25,15,.35)';for(let y=0;y<S;y+=6){g.fillRect(0,y,S,1);for(let x=(y/6%2)*8;x<S;x+=16)g.fillRect(x,y,1,6)}noise(g,S,S,5000,.25,'#2a120a')}
  else if(style===2){g.fillStyle='#93aab8';g.fillRect(0,0,S,S)}
  else{g.fillStyle='#ebe8e2';g.fillRect(0,0,S,S);noise(g,S,S,6000,.12,'#555')}
  for(let r=0;r<8;r++)for(let q=0;q<8;q++){
    const x=q*C,y=r*C,lit=Math.random()<.42,lc=pick(['#ffd9a0','#fff1cf','#ffc77a','#fbe3b8']);
    if(style===2){
      const gr=g.createLinearGradient(x,y,x+C,y+C);gr.addColorStop(0,'#5f7f95');gr.addColorStop(1,'#a9c4d4');g.fillStyle=gr;g.fillRect(x+2,y,C-4,C-14);
      g.fillStyle='#44525c';g.fillRect(x,y,3,C);g.fillStyle='#62727c';g.fillRect(x,y+C-14,C,14);
      if(lit){ge.fillStyle=lc;ge.fillRect(x+3,y+2,C-6,C-18)}
    }else{
      const wx=style===1?17:13,wy=style===1?12:9,ww=C-2*wx,wh=style===1?36:42;
      g.fillStyle=style===1?'#efe9df':'#d3cfc6';g.fillRect(x+wx-3,y+wy-3,ww+6,wh+7);
      const gr=g.createLinearGradient(x,y+wy,x+ww,y+wy+wh);gr.addColorStop(0,'#3c5566');gr.addColorStop(.6,'#5d7a8c');gr.addColorStop(1,'#2f4352');g.fillStyle=gr;g.fillRect(x+wx,y+wy,ww,wh);
      g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x+wx+ww/2-1,y+wy,2,wh);
      if(lit){ge.fillStyle=lc;ge.fillRect(x+wx,y+wy,ww,wh);ge.fillStyle='rgba(0,0,0,.5)';ge.fillRect(x+wx+ww/2-1,y+wy,2,wh)}
    }
  }
  return {map:tex(c,1,1),em:tex(e,1,1)};
});
const roadTex=(()=>{const W=512,H=512,[c,g]=canvas(W,H);g.fillStyle='#45494e';g.fillRect(0,0,W,H);noise(g,W,H,26000,.35,'#1c1e20');noise(g,W,H,9000,.25,'#8a8d90');
  const u=x=>(x+6.8)/13.6*W,ln=(x,w,col,dash)=>{g.fillStyle=col;if(dash)g.fillRect(u(x)-w/2,0,w,H*.25);else g.fillRect(u(x)-w/2,0,w,H)};
  ln(-6.45,6,'#e8e6dc');ln(6.45,6,'#e8e6dc');ln(-.18,5,'#f2c230');ln(.18,5,'#f2c230');ln(-3.4,5,'#e8e6dc',1);ln(3.4,5,'#e8e6dc',1);
  g.fillStyle='rgba(20,20,20,.18)';for(const x of [-5.1,-1.7,1.7,5.1])g.fillRect(u(x)-14,0,28,H);
  return tex(c,1,1)})();
const asphTex=(()=>{const[c,g]=canvas(256,256);g.fillStyle='#43474c';g.fillRect(0,0,256,256);noise(g,256,256,7000,.35,'#1c1e20');noise(g,256,256,2500,.25,'#8a8d90');return tex(c,1,1)})();
const walkTex=(()=>{const[c,g]=canvas(256,256);g.fillStyle='#bdb7ab';g.fillRect(0,0,256,256);noise(g,256,256,5000,.18,'#5c574e');g.fillStyle='rgba(70,64,56,.45)';for(let i=0;i<=256;i+=64){g.fillRect(i,0,2,256);g.fillRect(0,i,256,2)}return tex(c,1,1)})();
const poolTex=(()=>{const[c,g]=canvas(128,128),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return tex(c,0)})();
function labelTex(text,w,h,bg,fg,font){const[c,g]=canvas(w,h);g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2+2);return tex(c,1)}
function bayTex(){const[c,g]=canvas(128,768);g.clearRect(0,0,128,768);g.strokeStyle='#f2c230';g.lineWidth=7;g.strokeRect(6,6,116,756);
  g.fillStyle='#f2c230';g.font='900 46px Overpass,sans-serif';g.textAlign='center';g.save();g.translate(64,384);g.rotate(Math.PI/2);g.fillText('BUS STOP',0,16);g.restore();
  for(let y=30;y<130;y+=22){g.beginPath();g.moveTo(10,y);g.lineTo(64,y+40);g.lineTo(118,y);g.lineWidth=5;g.stroke()}
  const t=tex(c,1);return t}

/* ---- materials ---- */
const std=(o)=>new T.MeshStandardMaterial(o);
const M={
  road:std({map:roadTex,roughness:.85}),asph:std({map:asphTex,roughness:.85}),
  walk:std({map:walkTex,roughness:.95}),curb:std({color:'#c9c4b8',roughness:.85}),
  white:std({color:'#f1efe8',roughness:.6}),line:std({color:'#efede4',roughness:.7}),
  glass:std({color:'#1d2b35',roughness:.08,metalness:.45}),glassL:std({color:'#2e4656',roughness:.1,metalness:.6}),
  tire:std({color:'#1a1b1d',roughness:.92}),rim:std({color:'#b9bec2',roughness:.35,metalness:.8}),
  dark:std({color:'#2b3035',roughness:.6,metalness:.3}),pole:std({color:'#4a5258',roughness:.45,metalness:.6}),
  chrome:std({color:'#d7dadd',roughness:.2,metalness:.9}),plastic:std({color:'#24282c',roughness:.7}),
  head:std({color:'#fffbe8',emissive:'#fff6d8',emissiveIntensity:.25,roughness:.2}),
  tail:std({color:'#8a1010',emissive:'#ff2a1a',emissiveIntensity:.35,roughness:.3}),
  amber:std({color:'#8a5a00',emissive:'#ffaa00',emissiveIntensity:0,roughness:.3}),
  lampHead:std({color:'#fff4d6',emissive:'#ffd9a0',emissiveIntensity:0,roughness:.3}),
  trunk:std({color:'#5d4331',roughness:.95}),
  leaf:[std({color:'#3f7f43',roughness:.9,flatShading:true}),std({color:'#4c8e3a',roughness:.9,flatShading:true}),std({color:'#2f6b3e',roughness:.9,flatShading:true})],
  shGlass:std({color:'#bfe3ef',roughness:.05,metalness:.1,transparent:true,opacity:.32}),
  pool:new T.MeshBasicMaterial({map:poolTex,color:'#ffcf8a',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}),
  store:std({color:'#5d7887',roughness:.12,metalness:.2,emissive:'#ffe2b0',emissiveIntensity:0}),
  roof:std({color:'#6d6a66',roughness:.95}),
  bay:new T.MeshStandardMaterial({map:bayTex(),transparent:true,roughness:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
};
const AWN=['#c8372d','#1f6fb2','#e07b1a','#2a8c78','#7d4fb0','#efe9df','#2c3e50'].map(c=>std({color:c,roughness:.8,side:T.DoubleSide}));
const PLASTER=['#e9dcc4','#d9c3a5','#c9d3d8','#e8d2c8','#d2c7b8','#bcc7c0','#efe6d6','#d6b896','#c3b4cc'];
const BRICK=['#ffffff','#e8d8d0','#d9c8bd','#f0e0d0'];
const facadeMats=[];
PLASTER.forEach(c=>facadeMats.push({s:0,m:std({color:c,map:FAC[0].map,emissive:'#ffffff',emissiveMap:FAC[0].em,emissiveIntensity:0,roughness:.9})}));
BRICK.forEach(c=>facadeMats.push({s:1,m:std({color:c,map:FAC[1].map,emissive:'#ffffff',emissiveMap:FAC[1].em,emissiveIntensity:0,roughness:.9})}));
['#ffffff','#dfe8ee','#e9e4dc'].forEach(c=>facadeMats.push({s:2,m:std({color:c,map:FAC[2].map,emissive:'#ffffff',emissiveMap:FAC[2].em,emissiveIntensity:0,roughness:.25,metalness:.35})}));
function setNightMats(nk){
  const k=clamp((nk-.25)/.6,0,1);
  for(const f of facadeMats)f.m.emissiveIntensity=k*.95;
  M.lampHead.emissiveIntensity=k*2.2;M.store.emissiveIntensity=k*.7;M.pool.opacity=k*.55;
  M.head.emissiveIntensity=.25+k*2;M.tail.emissiveIntensity=.35+k*1.3;
}
function setWet(w){ENV.wet=w;M.road.roughness=lerp(.85,.32,w);M.road.color.set(w?'#8c9096':'#ffffff');M.asph.roughness=M.road.roughness;M.asph.color.copy(M.road.color);M.walk.roughness=lerp(.95,.5,w);M.walk.color.set(w?'#9a968e':'#ffffff')}

/* ---- geometry helpers ---- */
const G={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(1,1,1,14),wheel:new T.CylinderGeometry(1,1,1,18).rotateZ(Math.PI/2),plane:new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),sph:new T.IcosahedronGeometry(1,1)};
function mk(geo,mat,sx,sy,sz,x,y,z,parent,cast,recv){const m=new T.Mesh(geo,mat);m.scale.set(sx,sy,sz);m.position.set(x,y,z);if(cast)m.castShadow=true;if(recv)m.receiveShadow=true;if(parent)parent.add(m);return m}
function boxUV(w,h,d,unit){ // box with UVs scaled to world size (for repeating facades)
  const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv;
  const spans=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,uv.getX(i)*spans[f][0]/unit,uv.getY(i)*spans[f][1]/unit)}
  return g;
}

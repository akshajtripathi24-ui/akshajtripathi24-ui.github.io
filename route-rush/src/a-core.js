/* ===== core: renderer, sky, reflections, light, textures, materials, batching, people ===== */
const T=THREE;
if(T.ColorManagement)T.ColorManagement.legacyMode=false;
const LANES=[-5.1,-1.7,1.7,5.1];          // 0,1 oncoming; 2 our inner; 3 our curb lane
const CURB=6.8,WALK=11.6,BFRONT=12.4,CROSSW=13.6;
const isTouch=matchMedia('(pointer:coarse)').matches;
const lowGPU=isTouch||(navigator.hardwareConcurrency||4)<=4;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const pick=a=>a[Math.random()*a.length|0];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const $=id=>document.getElementById(id);
function seeded(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function wpick(w,r){let s=0;for(const k in w)s+=w[k];let x=(r||Math.random)()*s;for(const k in w){x-=w[k];if(x<=0)return k}return Object.keys(w)[0]}

const cv=$('gl');
const R=new T.WebGLRenderer({canvas:cv,antialias:!lowGPU,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(window.devicePixelRatio||1,lowGPU?1.5:2));
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();
const cam=new T.PerspectiveCamera(60,1,.06,1300);
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const ANISO=Math.min(8,R.capabilities.getMaxAnisotropy());

/* ---- sky dome with drifting clouds ---- */
const skyU={top:{value:new T.Color()},hor:{value:new T.Color()},sunDir:{value:new T.Vector3(0,1,0)},sunCol:{value:new T.Color()},cloudCol:{value:new T.Color()},night:{value:0},cover:{value:.3},time:{value:0}};
const skyMat=new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,hor,sunCol,sunDir,cloudCol;uniform float night,cover,time;varying vec3 vP;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){vec3 d=normalize(vP);float y=max(d.y,0.);
 vec3 c=mix(hor,top,pow(y,.55));
 float sd=max(dot(d,sunDir),0.);
 c+=sunCol*(pow(sd,800.)*4.+pow(sd,12.)*.25+pow(sd,3.)*.05);
 if(night>.3){vec3 q=floor(d*420.);float s=step(.9973,h3(q))*smoothstep(.03,.3,y);c+=vec3(s)*(night-.3)*1.8;}
 if(d.y>0.){vec2 uv=d.xz/(d.y+.1)*.9+vec2(time*.006,time*.003);float n=fbm(uv*1.4);
  float cl=smoothstep(1.05-cover,1.4-cover,n+.25)*smoothstep(0.,.12,d.y);
  vec3 cc=cloudCol*(.7+.45*smoothstep(.35,.85,n))+sunCol*pow(sd,5.)*.4;
  c=mix(c,cc,clamp(cl,0.,.96));}
 if(d.y<0.)c=mix(hor,hor*.55,clamp(-d.y*4.,0.,1.));
 gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`});
const sky=new T.Mesh(new T.SphereGeometry(900,32,16),skyMat);
sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);
scene.fog=new T.Fog(0xc6e6f5,90,420);

/* ---- reflection environment (sky + a ring of city blocks), rebuilt when the light changes ---- */
const envScene=new T.Scene();
envScene.add(new T.Mesh(new T.SphereGeometry(80,32,16),skyMat));
const envGroundM=new T.MeshBasicMaterial({color:'#444'}),envBldM=new T.MeshBasicMaterial({color:'#666'}),envWinM=new T.MeshBasicMaterial({color:'#000'});
{const gnd=new T.Mesh(new T.CircleGeometry(80,24).rotateX(-Math.PI/2),envGroundM);gnd.position.y=-1.6;envScene.add(gnd);
 const r=seeded(7);for(let i=0;i<26;i++){const a=i/26*Math.PI*2,rad=24+r()*16,h=8+r()*30,w=7+r()*8,m=new T.Mesh(new T.BoxGeometry(w,h,w),envBldM);m.position.set(Math.cos(a)*rad,h/2-1.6,Math.sin(a)*rad);m.lookAt(0,h/2-1.6,0);envScene.add(m);
  const wn=new T.Mesh(new T.PlaneGeometry(w*.8,h*.7),envWinM);wn.position.set(Math.cos(a)*(rad-w/2-.05),h/2-1.6,Math.sin(a)*(rad-w/2-.05));wn.lookAt(0,h/2-1.6,0);envScene.add(wn)}}
const pmrem=new T.PMREMGenerator(R);let envRT=null;
function updateEnv(){const rt=pmrem.fromScene(envScene,0,.1,200);if(envRT)envRT.dispose();envRT=rt;scene.environment=rt.texture}

/* ---- lights ---- */
const hemi=new T.HemisphereLight(0xcfe6ff,0x51493e,.45);scene.add(hemi);
const sun=new T.DirectionalLight(0xffffff,1.5);
sun.castShadow=true;sun.shadow.mapSize.set(lowGPU?1024:2048,lowGPU?1024:2048);
{const c=sun.shadow.camera;c.left=-52;c.right=52;c.top=52;c.bottom=-52;c.near=1;c.far=340}
sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;
scene.add(sun,sun.target);

/* ---- time of day and weather ---- */
const TOD=[ // hour, top, horizon, sun colour, sun i, hemi i, night
 [0,'#040a1c','#142140','#000000',0,.2,1],[5,'#091430','#26355a','#000000',0,.22,.95],
 [6.5,'#4c6aa6','#f3b78a','#ffb070',.7,.45,.35],[8,'#3f8fd8','#bfe0f2','#fff1d6',1.35,.62,0],
 [12,'#2f86da','#c6e6f5','#ffffff',1.6,.7,0],[17,'#3b88d0','#d2e4ef','#fff0d8',1.45,.65,0],
 [18.8,'#4a5ea8','#ffae70','#ff9a4a',.8,.5,.15],[20,'#1c2552','#5b4670','#ff7a3a',.15,.3,.65],
 [21.2,'#060d24','#1a2646','#000000',0,.22,1],[24,'#040a1c','#142140','#000000',0,.2,1]];
const ENV={hour:8,rain:0,snow:0,fog:0,night:0,wet:0};
const _c1=new T.Color(),_c2=new T.Color(),_v=new T.Vector3();
let envKey='';
function setTime(hour,wx){
  hour=((hour%24)+24)%24;
  if(wx){ENV.rain=wx.rain||0;ENV.snow=wx.snow||0;ENV.fog=wx.fog||0}
  ENV.hour=hour;
  let i=0;while(i<TOD.length-2&&hour>TOD[i+1][0])i++;
  const a=TOD[i],b=TOD[i+1],k=clamp((hour-a[0])/(b[0]-a[0]),0,1);
  const top=new T.Color(a[1]).lerp(_c2.set(b[1]),k),hor=new T.Color(a[2]).lerp(_c2.set(b[2]),k),sc=new T.Color(a[3]).lerp(_c2.set(b[3]),k);
  let si=lerp(a[4],b[4],k),hi=lerp(a[5],b[5],k),nk=lerp(a[6],b[6],k);
  const over=Math.max(ENV.rain,ENV.snow*.9,ENV.fog*.85);
  if(over){const g=new T.Color(nk>.5?'#1b2333':ENV.snow?'#aab3bd':'#8a96a3');top.lerp(g,.78*over);hor.lerp(g.clone().offsetHSL(0,0,.06),.72*over);si*=1-.7*over;hi*=1-.1*over;sc.multiplyScalar(1-.72*over)}
  ENV.night=nk;
  skyU.top.value.copy(top);skyU.hor.value.copy(hor);skyU.sunCol.value.copy(sc);skyU.night.value=nk*(1-over*.85);
  skyU.cover.value=.25+.68*over;
  skyU.cloudCol.value.set('#f4f6f8').lerp(_c2.set('#8f98a2'),over).lerp(_c2.set('#151b27'),nk);
  if(si>.1&&si<1.1&&nk<.5)skyU.cloudCol.value.lerp(_c2.copy(sc),.35*(1-over));
  const el=Math.sin(clamp((hour-6.2)/13.6,0,1)*Math.PI)*1.05+.06;
  _v.set(Math.cos(el)*.62,Math.sin(el),Math.cos(el)*.55).normalize();
  skyU.sunDir.value.copy(_v);
  if(si<.12){sun.color.set('#9db2ff');sun.intensity=.3*(1-over*.5);_v.set(-.35,.9,-.25).normalize()}
  else{sun.color.copy(sc).lerp(_c2.set('#ffffff'),.4);sun.intensity=si*.95}
  sun.userData.dir=_v.clone();
  hemi.intensity=hi*.6;hemi.color.copy(top).lerp(_c2.set('#ffffff'),.5);hemi.groundColor.set(nk>.5?'#20232c':ENV.snow?'#9aa2aa':'#5a5246');
  scene.fog.color.copy(hor);
  let fn=90,ff=nk>.5?300:430;if(ENV.rain){fn=40;ff=230}if(ENV.snow){fn=30;ff=190}
  scene.fog.near=lerp(fn,3,ENV.fog);scene.fog.far=lerp(ff,95,ENV.fog);
  R.toneMappingExposure=nk>.5?1.2:1;
  setNightMats(nk);
  envGroundM.color.copy(hor).multiplyScalar(ENV.snow?1.1:.35);envBldM.color.copy(hor).multiplyScalar(.45).lerp(_c2.set('#3a3d42'),.45*(1-nk));
  envWinM.color.set(nk>.5?'#6a5534':'#1d2a33');
  const key=Math.round(hour*3)+'|'+over.toFixed(2)+'|'+ENV.snow;
  if(key!==envKey){envKey=key;updateEnv()}
}

/* ---- canvas helpers ---- */
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
function tex(c,srgb,rep){const t=new T.CanvasTexture(c);if(srgb)t.encoding=T.sRGBEncoding;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping}t.anisotropy=ANISO;return t}
function noise(g,w,h,n,a,col,sz=2){g.fillStyle=col;for(let i=0;i<n;i++){g.globalAlpha=Math.random()*a;const s=.8+Math.random()*sz;g.fillRect(Math.random()*w,Math.random()*h,s,s)}g.globalAlpha=1}
function blotch(g,w,h,n,a,col,r0,r1){for(let i=0;i<n;i++){const x=Math.random()*w,y=Math.random()*h,r=rnd(r0,r1),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=Math.random()*a;g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}g.globalAlpha=1}
function nrmTex(hc,str){const w=hc.width,h=hc.height,s=hc.getContext('2d').getImageData(0,0,w,h).data,[c,g]=canvas(w,h),im=g.createImageData(w,h),d=im.data;
  const H=(x,y)=>s[((((y+h)%h)*w)+((x+w)%w))*4];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const nx=(H(x-1,y)-H(x+1,y))/255*str,ny=(H(x,y+1)-H(x,y-1))/255*str,l=Math.hypot(nx,ny,1),o=(y*w+x)*4;d[o]=(nx/l*.5+.5)*255;d[o+1]=(ny/l*.5+.5)*255;d[o+2]=(1/l*.5+.5)*255;d[o+3]=255}
  g.putImageData(im,0,0);return tex(c,0,1)}
const FONT='Overpass,"Arial Black",Arial,sans-serif';

/* ---- building facades: colour, lit windows and relief (normal map) ---- */
const LITC=['#ffd9a0','#fff1cf','#ffc77a','#fbe3b8','#ffe7c2','#dfe9ff'];
function facade(style){
  const S=512,[c,g]=canvas(S,S),[e,ge]=canvas(S,S),[hc,gh]=canvas(S,S);
  ge.fillStyle='#000';ge.fillRect(0,0,S,S);gh.fillStyle='#808080';gh.fillRect(0,0,S,S);
  const hv=v=>'rgb('+v+','+v+','+v+')';
  const box=(x,y,w,h,col,ht)=>{if(col){g.fillStyle=col;g.fillRect(x,y,w,h)}if(ht!=null){gh.fillStyle=hv(ht|0);gh.fillRect(x,y,w,h)}};
  const shade=(x,y,w,h,a)=>{g.fillStyle='rgba(0,0,0,'+a+')';g.fillRect(x,y,w,h)};
  function pane(x,y,w,h,lit){
    const gr=g.createLinearGradient(x,y,x+w*.5,y+h);gr.addColorStop(0,'#5b7686');gr.addColorStop(.45,'#2c3d49');gr.addColorStop(1,'#1a242c');g.fillStyle=gr;g.fillRect(x,y,w,h);
    gh.fillStyle=hv(40);gh.fillRect(x,y,w,h);
    const r=Math.random();
    if(r<.3){g.fillStyle='rgba(225,220,205,.6)';g.fillRect(x,y,w,h*rnd(.25,.6))}
    else if(r<.55){g.fillStyle=pick(['rgba(150,60,50,.65)','rgba(60,95,140,.65)','rgba(205,185,125,.65)','rgba(85,120,80,.65)']);g.fillRect(x,y,w*.24,h);g.fillRect(x+w*.76,y,w*.24,h)}
    g.fillStyle='rgba(255,255,255,.1)';g.beginPath();g.moveTo(x+w*.08,y+h);g.lineTo(x+w*.42,y);g.lineTo(x+w*.6,y);g.lineTo(x+w*.26,y+h);g.fill();
    shade(x,y,w,Math.max(3,h*.06),.35);shade(x,y,3,h,.2);
    if(lit){ge.fillStyle=pick(LITC);ge.globalAlpha=rnd(.6,1);ge.fillRect(x,y,w,h);ge.globalAlpha=1;
      ge.fillStyle='rgba(0,0,0,.5)';if(r<.3)ge.fillRect(x,y,w,h*.4);else if(r<.55){ge.fillRect(x,y,w*.24,h);ge.fillRect(x+w*.76,y,w*.24,h)}}
  }
  function win(x,y,w,h,o){
    const lit=Math.random()<.4;
    if(o.lintel){box(x-6,y-11,w+12,8,o.lintel,215);shade(x-6,y-3,w+12,2,.25)}
    box(x-4,y-4,w+8,h+8,o.frame,200);
    pane(x,y,w,h,lit);
    box(x+w/2-2,y,4,h,o.frame,190);ge.fillStyle='#000';ge.fillRect(x+w/2-2,y,4,h);
    if(o.tran){box(x,y+h*.3,w,3,o.frame,190);ge.fillRect(x,y+h*.3,w,3)}
    if(o.sill){box(x-7,y+h+4,w+14,6,o.sill,235);shade(x-7,y+h+10,w+14,4,.28)}
  }
  if(style===0){
    box(0,0,S,S,'#f3f0ea',128);noise(g,S,S,9000,.1,'#6b665c');blotch(g,S,S,14,.08,'rgb(90,80,60)',20,60);
    for(let r=0;r<4;r++){const y=r*128;box(0,y+120,S,8,'#fbfaf6',178);shade(0,(y+128)%S,S,3,.18)}
    const shut=Math.random()<.55?pick(['#3f6e5a','#2f5d8a','#7a3b2e','#5c6b73','#6d5a3c']):null;
    for(let r=0;r<4;r++)for(let q=0;q<4;q++){const x=q*128+38,y=r*128+24;
      if(shut){box(x-21,y-2,14,80,shut,170);box(x+59,y-2,14,80,shut,170);for(let k=0;k<80;k+=5){shade(x-21,y-2+k,14,1,.25);shade(x+59,y-2+k,14,1,.25)}}
      win(x,y,52,76,{frame:'#fbfaf6',sill:'#ece8df',lintel:'#ece8df',tran:true})}
  }else if(style===1||style===4){
    const base=style===1?['#9c4a35','#a8553c','#8e4030','#b25e44','#94503c','#7d3a2c']:['#c9a26b','#bf9660','#d1ad78','#b88c58','#c59d68','#ab8150'];
    box(0,0,S,S,style===1?'#8b7f72':'#a59a88',95);
    for(let y=0;y<S;y+=5){const off=(y/5%2)*5.5;for(let x=-off;x<S;x+=11){g.fillStyle=pick(base);g.fillRect(x+1,y+1,10,4);gh.fillStyle=hv(150+rnd(-14,14)|0);gh.fillRect(x+1,y+1,10,4)}}
    noise(g,S,S,6000,.18,'#2a120a');blotch(g,S,S,10,.12,'rgb(40,20,10)',20,70);
    for(let r=0;r<4;r++)for(let q=0;q<4;q++){const x=q*128+38,y=r*128+28;
      if(style===4){g.fillStyle='#e7dcc8';g.beginPath();g.arc(x+26,y+4,33,Math.PI,0);g.fill();gh.fillStyle=hv(215);gh.beginPath();gh.arc(x+26,y+4,33,Math.PI,0);gh.fill()}
      win(x,y,52,74,{frame:'#efe9df',sill:'#ddd5c6',lintel:style===1?'#ddd5c6':null,tran:true})}
  }else if(style===2){
    const tint=pick([['#7a9db2','#2e4757','#1b2b36'],['#86aaa6','#2f4b4a','#1c2e2d'],['#93a4ba','#33415a','#1d2536'],['#a3b1bd','#3c4954','#20282f']]);
    for(let r=0;r<4;r++){const rowLit=Math.random()<.6;for(let q=0;q<8;q++){const x=q*64,y=r*128;
      const gr=g.createLinearGradient(x,y,x+40,y+100);gr.addColorStop(0,tint[0]);gr.addColorStop(.5,tint[1]);gr.addColorStop(1,tint[2]);g.fillStyle=gr;g.fillRect(x,y,64,100);
      gh.fillStyle=hv(70);gh.fillRect(x,y,64,100);
      box(x,y+100,64,28,'#36424c',150);shade(x,y+100,64,3,.3);
      if(Math.random()<.35){g.fillStyle='rgba(230,230,225,.3)';g.fillRect(x,y,64,rnd(20,60))}
      if(Math.random()<(rowLit?.85:.12)){ge.fillStyle=pick(['#e8f0ff','#fff4dc','#dfe9ff']);ge.globalAlpha=rnd(.5,.95);ge.fillRect(x,y,64,100);ge.globalAlpha=1}}}
    for(let q=0;q<=8;q++)box(q*64-2,0,4,S,'#a9b4bb',230);
    for(let r=0;r<4;r++)box(0,r*128+98,S,3,'#a9b4bb',225);
  }else if(style===3){
    box(0,0,S,S,'#d6d1c8',140);noise(g,S,S,8000,.12,'#55504a');blotch(g,S,S,12,.1,'rgb(70,65,60)',30,80);
    for(let x=0;x<S;x+=128){shade(x,0,2,S,.25);gh.fillStyle=hv(110);gh.fillRect(x,0,2,S)}
    for(let r=0;r<4;r++){const y=r*128+34;box(0,y-7,S,7,'#bdb7ad',172);shade(0,y,S,3,.3);
      for(let q=0;q<16;q++)pane(q*32+2,y,28,58,Math.random()<.4);
      for(let q=0;q<=16;q++){box(q*32-2,y,4,58,'#5b6166',120);ge.fillStyle='#000';ge.fillRect(q*32-2,y,4,58)}
      box(0,y+58,S,5,'#cfc9be',190)}
  }else{
    box(0,0,S,S,'#e9e0cf',150);noise(g,S,S,9000,.1,'#6b6252');
    for(let y=0;y<S;y+=16){shade(0,y,S,1,.22);gh.fillStyle=hv(105);gh.fillRect(0,y,S,1);const off=(y/16%2)*24;for(let x=off;x<S;x+=48){shade(x,y,1,16,.18);gh.fillRect(x,y,1,16)}}
    blotch(g,S,S,16,.1,'rgb(80,70,50)',20,60);
    for(let r=0;r<4;r++){const y=r*128;box(0,y+118,S,10,'#f1eadb',190);shade(0,(y+128)%S,S,3,.2)}
    for(let r=0;r<4;r++)for(let q=0;q<4;q++){const x=q*128+40,y=r*128+24;
      g.fillStyle='#efe7d6';g.beginPath();g.moveTo(x-10,y-9);g.lineTo(x+24,y-23);g.lineTo(x+58,y-9);g.fill();gh.fillStyle=hv(215);gh.beginPath();gh.moveTo(x-10,y-9);gh.lineTo(x+24,y-23);gh.lineTo(x+58,y-9);gh.fill();
      win(x,y,48,80,{frame:'#f3ecde',sill:'#e6dcc8',lintel:'#e6dcc8',tran:true})}
  }
  return {map:tex(c,1,1),em:tex(e,1,1),nrm:nrmTex(hc,2.4)};
}

/* ---- ground textures ---- */
const roadSet=(()=>{const W=512,H=1024,[c,g]=canvas(W,H),[hc,gh]=canvas(W,H); // 13.6 m wide x 24 m long
  g.fillStyle='#43474c';g.fillRect(0,0,W,H);gh.fillStyle='#808080';gh.fillRect(0,0,W,H);
  blotch(g,W,H,40,.22,'rgb(28,30,33)',20,90);blotch(g,W,H,22,.15,'rgb(115,117,120)',20,80);
  noise(g,W,H,42000,.32,'#1a1c1e',1.4);noise(g,W,H,16000,.26,'#8c8f93',1.4);
  noise(gh,W,H,30000,.6,'#000',1.4);noise(gh,W,H,30000,.6,'#fff',1.4);
  const u=x=>(x+6.8)/13.6*W;
  for(const x of LANES){for(const o of [-.9,.9]){g.fillStyle='rgba(18,18,20,.12)';g.fillRect(u(x+o)-9,0,18,H)}g.fillStyle='rgba(10,10,12,.13)';g.fillRect(u(x)-5,0,10,H)}
  for(let i=0;i<3;i++){const px=rnd(20,W-120),py=rnd(0,H-160),pw=rnd(40,110),ph=rnd(60,160);g.fillStyle='rgba(30,32,35,.5)';g.fillRect(px,py,pw,ph);g.strokeStyle='rgba(15,15,15,.45)';g.lineWidth=1.5;g.strokeRect(px,py,pw,ph)}
  g.strokeStyle='rgba(15,16,18,.55)';g.lineWidth=1.2;gh.strokeStyle='#202020';gh.lineWidth=1.2;
  for(let i=0;i<16;i++){let x=rnd(W),y=rnd(H);const pts=[[x,y]];for(let k=0;k<8;k++){x+=rnd(-14,14);y+=rnd(-22,22);pts.push([x,y])}for(const gg of [g,gh]){gg.beginPath();gg.moveTo(pts[0][0],pts[0][1]);for(const p of pts)gg.lineTo(p[0],p[1]);gg.stroke()}}
  const ln=(x,w,col,dash)=>{const pw=w/13.6*W,draw=(gg,cc)=>{gg.fillStyle=cc;if(dash){for(let y=0;y<H;y+=H/2)gg.fillRect(u(x)-pw/2,y+H/8,pw,H/8)}else gg.fillRect(u(x)-pw/2,0,pw,H)};draw(g,col);draw(gh,'#a8a8a8')};
  ln(-6.45,.14,'#e8e6dc');ln(6.45,.14,'#e8e6dc');ln(-.17,.12,'#efc12f');ln(.17,.12,'#efc12f');ln(-3.4,.13,'#e8e6dc',1);ln(3.4,.13,'#e8e6dc',1);
  noise(g,W,H,9000,.5,'#43474c',2.2);
  return {c,map:tex(c,1,1),nrm:nrmTex(hc,1.4)}})();
const asphSet=(()=>{const S=512,[c,g]=canvas(S,S),[hc,gh]=canvas(S,S);g.fillStyle='#41454a';g.fillRect(0,0,S,S);gh.fillStyle='#808080';gh.fillRect(0,0,S,S);
  blotch(g,S,S,20,.2,'rgb(28,30,33)',20,90);noise(g,S,S,26000,.32,'#1a1c1e',1.4);noise(g,S,S,10000,.26,'#8c8f93',1.4);noise(gh,S,S,24000,.6,'#000',1.4);noise(gh,S,S,24000,.6,'#fff',1.4);
  return {map:tex(c,1,1),nrm:nrmTex(hc,1.4)}})();
const walkSet=(()=>{const S=256,[c,g]=canvas(S,S),[hc,gh]=canvas(S,S); // 4 m x 4 m, 1 m slabs
  g.fillStyle='#bfb9ae';g.fillRect(0,0,S,S);gh.fillStyle='#909090';gh.fillRect(0,0,S,S);
  for(let y=0;y<S;y+=64)for(let x=0;x<S;x+=64){const v=rnd(-11,11)|0;g.fillStyle='rgb('+(190+v)+','+(184+v)+','+(174+v)+')';g.fillRect(x+1,y+1,62,62)}
  noise(g,S,S,7000,.2,'#5c574e');blotch(g,S,S,6,.12,'rgb(60,55,50)',8,26);
  for(let i=0;i<=S;i+=64){g.fillStyle='rgba(70,64,56,.55)';g.fillRect(i-1,0,2,S);g.fillRect(0,i-1,S,2);gh.fillStyle='#303030';gh.fillRect(i-1,0,2,S);gh.fillRect(0,i-1,S,2)}
  noise(gh,S,S,8000,.4,'#fff',1.2);
  for(let i=0;i<14;i++){g.fillStyle='rgba(40,40,40,.25)';g.beginPath();g.arc(rnd(S),rnd(S),rnd(1,2.5),0,7);g.fill()}
  return {map:tex(c,1,1),nrm:nrmTex(hc,1.6)}})();
let snowSet=null;
function makeSnow(){if(snowSet)return snowSet;
  const S=256,[c,g]=canvas(S,S);g.fillStyle='#f2f5f8';g.fillRect(0,0,S,S);noise(g,S,S,9000,.18,'#9fb0c2');blotch(g,S,S,20,.15,'rgb(170,185,200)',10,40);
  const [rc,rg]=canvas(512,1024);rg.drawImage(roadSet.c,0,0);rg.fillStyle='rgba(235,240,245,.55)';rg.fillRect(0,0,512,1024);
  const u=x=>(x+6.8)/13.6*512;for(const x of LANES)for(const o of [-.9,.9]){rg.fillStyle='rgba(55,58,62,.55)';rg.fillRect(u(x+o)-12,0,24,1024)}
  for(const e of [0,512-46]){const gr=rg.createLinearGradient(e,0,e+46,0);gr.addColorStop(e?0:1,'rgba(250,252,255,0)');gr.addColorStop(e?1:0,'rgba(250,252,255,.95)');rg.fillStyle=gr;rg.fillRect(e,0,46,1024)}
  noise(rg,512,1024,14000,.35,'#ffffff',2);
  snowSet={walk:tex(c,1,1),road:tex(rc,1,1)};return snowSet}

/* ---- shop windows, shop signs, adverts ---- */
const SHOPS=[['CAFÉ','#6b3e26'],['BAKERY','#b5651d'],['PHARMACY','#1f8a4c'],['BOOKS','#2d4a7a'],['FLOWERS','#b0306a'],['PIZZA','#c0392b'],['BARBER','#22313f'],['DELI','#8e5b2c'],['MARKET','#2e7d32'],['HARDWARE','#d35400'],['NOODLES','#a93226'],['FASHION','#111111'],['BANK','#1b3b6f'],['OPTICIAN','#5d6d7e'],['TOYS','#e67e22'],['SHOES','#6c3483'],['GROCER','#27ae60'],['SUSHI','#283747'],['LAUNDRY','#2980b9'],['BIKES','#16a085'],['RECORDS','#7b241c'],['GALLERY','#424949'],['TAILOR','#4a235a'],['CINEMA','#922b21']];
const signAtlas=(()=>{const[c,g]=canvas(1024,1024);SHOPS.forEach(([n,col],i)=>{const x=(i%2)*512,y=(i>>1)*85;g.fillStyle=col;g.fillRect(x,y,512,85);g.fillStyle='rgba(255,255,255,.14)';g.fillRect(x,y,512,5);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x,y+80,512,5);
  g.fillStyle='#fff';g.font='900 50px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(n,x+256,y+45)});return tex(c,1)})();
const signUV=i=>{const x=(i%2)*512,y=(i>>1)*85;return [x/1024,1-(y+85)/1024,(x+512)/1024,1-y/1024]};
const shopAtlas=(()=>{const W=1024,H=512,[c,g]=canvas(W,H),[e,ge]=canvas(W,H);ge.fillStyle='#000';ge.fillRect(0,0,W,H);
  for(let i=0;i<8;i++){const x=(i%4)*256,y=(i>>2)*256;
    g.fillStyle=pick(['#3b3026','#2b3238','#40372e','#2c2a33','#34302a']);g.fillRect(x,y,256,256);
    const lc=pick(['#ffe2b0','#fff3dc','#ffd9a0','#f4f1ff']);ge.fillStyle=lc;ge.globalAlpha=.55;ge.fillRect(x,y,256,256);ge.globalAlpha=1;
    for(let s=0;s<4;s++){const sy=y+64+s*46;g.fillStyle='#6d5a48';g.fillRect(x+12,sy,166,5);
      for(let k=0;k<9;k++){const gx=x+15+k*18,gw=rnd(8,15),gh2=rnd(12,34),col='hsl('+(rnd(360)|0)+',55%,'+(rnd(40,65)|0)+'%)';g.fillStyle=col;g.fillRect(gx,sy-gh2,gw,gh2);ge.fillStyle=col;ge.fillRect(gx,sy-gh2,gw,gh2)}}
    if(i%3===0){g.fillStyle='#d9cfc2';g.beginPath();g.arc(x+70,y+80,12,0,7);g.fill();g.fillStyle=pick(['#a33','#336','#363','#333']);g.fillRect(x+55,y+94,30,70);g.fillStyle='#d9cfc2';g.fillRect(x+60,y+164,8,60);g.fillRect(x+72,y+164,8,60)}
    g.fillStyle='#1d2328';g.fillRect(x+186,y+16,64,240);g.fillStyle='#4a5660';g.fillRect(x+193,y+26,50,206);ge.fillStyle='#5a4c36';ge.fillRect(x+193,y+26,50,206);g.fillStyle='#c9ccce';g.fillRect(x+196,y+130,4,22);
    g.fillStyle='#1c2024';g.fillRect(x,y,256,10);g.fillRect(x,y+244,186,12);g.fillRect(x,y,7,256);g.fillRect(x+180,y,7,256);ge.fillStyle='#000';ge.fillRect(x,y,256,10);ge.fillRect(x,y+244,256,12);ge.fillRect(x+180,y,7,256);ge.fillRect(x+186,y+16,7,240);
    g.fillStyle='rgba(255,255,255,.13)';g.beginPath();g.moveTo(x+20,y+244);g.lineTo(x+120,y+10);g.lineTo(x+165,y+10);g.lineTo(x+65,y+244);g.fill();
  }
  return {map:tex(c,1),em:tex(e,1)}})();
const shopUV=i=>{const x=(i%4)*256,y=(i>>2)*256;return [x/1024,1-(y+256)/512,(x+256)/1024,1-y/512]};
const adAtlas=(()=>{const[c,g]=canvas(1024,512);const ads=[['RIDE THE BUS','Every 8 minutes','#1f5fa8','#ffd23f'],['CITY MUSEUM','Free on Sundays','#2b2d42','#ef8354'],['FRESH BREAD','Baked at dawn','#bc6c25','#fefae0'],['HARBOUR FERRY','Daily trips','#0a9396','#e9d8a6']];
  ads.forEach(([t,s,bg,fg],i)=>{const x=i*256;g.fillStyle=bg;g.fillRect(x,0,256,512);g.fillStyle=fg;g.beginPath();g.arc(x+128,200,rnd(70,95),0,7);g.fill();g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x+20,320,216,4);
    g.fillStyle='#fff';g.font='900 30px '+FONT;g.textAlign='center';g.fillText(t,x+128,380);g.font='700 22px '+FONT;g.fillText(s,x+128,420)});return tex(c,1)})();
const adUV=i=>[i*.25,0,(i+1)*.25,1];

/* ---- small textures ---- */
const poolTex=(()=>{const[c,g]=canvas(128,128),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return tex(c,0)})();
function labelTex(text,w,h,bg,fg,font){const[c,g]=canvas(w,h);g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2+2);return tex(c,1)}
function bayTex(){const[c,g]=canvas(128,768);g.clearRect(0,0,128,768);g.strokeStyle='#f2c230';g.lineWidth=7;g.strokeRect(6,6,116,756);
  g.fillStyle='#f2c230';g.font='900 46px '+FONT;g.textAlign='center';g.save();g.translate(64,384);g.rotate(Math.PI/2);g.fillText('BUS STOP',0,16);g.restore();
  for(let y=30;y<130;y+=22){g.beginPath();g.moveTo(10,y);g.lineTo(64,y+40);g.lineTo(118,y);g.lineWidth=5;g.stroke()}
  return tex(c,1)}
const arrowTex=(()=>{const[c,g]=canvas(64,256);g.fillStyle='#ecebe4';g.fillRect(26,70,12,186);g.beginPath();g.moveTo(32,0);g.lineTo(58,80);g.lineTo(6,80);g.fill();return tex(c,1)})();
function ledTex(text,num){const[c,g]=canvas(512,64);g.fillStyle='#0d0f10';g.fillRect(0,0,512,64);g.fillStyle='#ffb020';g.shadowColor='#ff9000';g.shadowBlur=8;g.font='800 38px '+FONT;g.textBaseline='middle';
  if(num){g.textAlign='left';g.fillText(num,14,35);g.textAlign='center';g.fillText(text,290,35)}else{g.textAlign='center';g.fillText(text,256,35)}return tex(c,1)}
const seatTex=(()=>{const S=128,[c,g]=canvas(S,S);g.fillStyle='#ffffff';g.fillRect(0,0,S,S);for(let i=0;i<90;i++){g.fillStyle=pick(['#9aa0a6','#6f757b','#c9cdd1','#ffd166','#ef476f','#06d6a0']);g.globalAlpha=.55;g.fillRect(rnd(S),rnd(S),rnd(3,9),rnd(2,4))}g.globalAlpha=1;noise(g,S,S,2500,.25,'#000');return tex(c,1,1)})();
const floorTex=(()=>{const S=256,[c,g]=canvas(S,S);g.fillStyle='#8f949a';g.fillRect(0,0,S,S);noise(g,S,S,9000,.35,'#3e4247',1.2);noise(g,S,S,5000,.3,'#e8eaec',1.2);g.fillStyle='rgba(0,0,0,.12)';for(let x=0;x<S;x+=32)g.fillRect(x,0,2,S);return tex(c,1,1)})();
const glowTex=(()=>{const[c,g]=canvas(64,64),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return tex(c,0)})();

/* ---- materials ---- */
const std=o=>new T.MeshStandardMaterial(o),phys=o=>new T.MeshPhysicalMaterial(o);
const M={
  road:std({map:roadSet.map,normalMap:roadSet.nrm,normalScale:new T.Vector2(.55,.55),roughness:.9}),
  asph:std({map:asphSet.map,normalMap:asphSet.nrm,normalScale:new T.Vector2(.55,.55),roughness:.9}),
  walk:std({map:walkSet.map,normalMap:walkSet.nrm,normalScale:new T.Vector2(.7,.7),roughness:.92}),
  curb:std({color:'#b9b4aa',roughness:.75}),
  white:std({color:'#f1efe8',roughness:.6}),line:std({color:'#efede4',roughness:.7}),
  tire:std({color:'#17181b',roughness:.88}),rim:std({color:'#c3c8cc',roughness:.28,metalness:.85}),
  dark:std({color:'#2b3035',roughness:.55,metalness:.3}),trim:std({color:'#16181b',roughness:.55}),
  pole:std({color:'#3f474d',roughness:.45,metalness:.6}),chrome:std({color:'#e4e7ea',roughness:.1,metalness:1}),
  plastic:std({color:'#22262a',roughness:.65}),metal:std({color:'#8d969c',roughness:.38,metalness:.75}),
  head:std({color:'#fffbe8',emissive:'#fff6d8',emissiveIntensity:.25,roughness:.15}),
  tail:std({color:'#8a1010',emissive:'#ff2a1a',emissiveIntensity:.35,roughness:.25}),
  amber:std({color:'#8a5a00',emissive:'#ffaa00',emissiveIntensity:0,roughness:.3}),
  lampHead:std({color:'#fff4d6',emissive:'#ffd9a0',emissiveIntensity:0,roughness:.3}),
  trunk:std({color:'#5a4433',roughness:.95}),
  leaf:['#4b7f3e','#5a8f3a','#3c6e42','#6a8f45'].map(c=>std({color:c,roughness:.85,vertexColors:true})),
  shGlass:phys({color:'#cfe8f0',roughness:.04,metalness:0,transparent:true,opacity:.28,depthWrite:false}),
  pool:new T.MeshBasicMaterial({map:poolTex,color:'#ffcf8a',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}),
  glow:new T.SpriteMaterial({map:glowTex,color:'#ffd9a0',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}),
  shop:std({map:shopAtlas.map,emissive:'#ffffff',emissiveMap:shopAtlas.em,emissiveIntensity:.08,roughness:.08,metalness:.35}),
  sign:std({map:signAtlas,emissive:'#ffffff',emissiveMap:signAtlas,emissiveIntensity:0,roughness:.45}),
  adLit:std({map:adAtlas,emissive:'#ffffff',emissiveMap:adAtlas,emissiveIntensity:.25,roughness:.3}),
  roof:std({color:'#5f5c58',roughness:.95}),roofLight:std({color:'#9a968f',roughness:.9}),
  cornice:std({color:'#e7e1d5',roughness:.85}),
  plinth:['#3b3b3d','#5a4a3f','#6d6a64','#2f3438','#7a6f62'].map(c=>std({color:c,roughness:.7})),
  lobby:std({color:'#16222b',roughness:.05,metalness:.6,emissive:'#fff0d0',emissiveIntensity:0}),
  bay:new T.MeshStandardMaterial({map:bayTex(),transparent:true,roughness:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),
  arrow:new T.MeshStandardMaterial({map:arrowTex,transparent:true,roughness:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),
  cglass:phys({color:'#0b1014',roughness:.05,metalness:.25,clearcoat:1,clearcoatRoughness:.04}),
  bglass:phys({color:'#0c1419',roughness:.03,metalness:0,transparent:true,opacity:.36,depthWrite:false,emissive:'#ffefc8',emissiveIntensity:0}),
  wscreen:phys({color:'#0e171c',roughness:.02,metalness:0,transparent:true,opacity:.2,depthWrite:false}),
  person:std({vertexColors:true,roughness:.82}),
  personIn:std({vertexColors:true,roughness:.82,emissive:'#4a4a4a',emissiveIntensity:0}),
  floor:std({map:floorTex,color:'#ffffff',roughness:.75,emissive:'#5a5e63',emissiveIntensity:0}),
  intWall:std({color:'#d7dbde',roughness:.6,emissive:'#c9ced2',emissiveIntensity:0}),
  ceil:std({color:'#eef0f1',roughness:.6,emissive:'#eef0f1',emissiveIntensity:0}),
  intLight:std({color:'#ffffff',emissive:'#fff6e4',emissiveIntensity:.6}),
  ypole:std({color:'#f2c230',roughness:.35,metalness:.3}),stopBtn:std({color:'#d62828',emissive:'#ff3020',emissiveIntensity:.3,roughness:.4}),
  lcd:std({color:'#0b1a12',emissive:'#4dff9a',emissiveIntensity:.8,roughness:.3}),
  dash:std({color:'#1d2226',roughness:.55}),
  wood:std({color:'#8a6240',roughness:.75}),green:std({color:'#24563f',roughness:.6,metalness:.2}),
  red:std({color:'#b3221a',roughness:.5}),yellow:std({color:'#f2b705',roughness:.5}),orange:std({color:'#ff6a00',roughness:.6}),
  grey:std({color:'#9aa0a4',roughness:.7}),water:std({color:'#6b5040',roughness:.8}),solar:std({color:'#1b2a44',roughness:.15,metalness:.5}),
  wire:std({color:'#202326',roughness:.5,metalness:.6})
};
M.pool.userData.ro=2;M.bay.userData.ro=1;M.arrow.userData.ro=1;
const AWN=['#c8372d','#1f6fb2','#e07b1a','#2a8c78','#7d4fb0','#efe9df','#2c3e50','#3f6e5a'].map(c=>std({color:c,roughness:.85,side:T.DoubleSide}));
const FAC=[0,1,2,3,4,5].map(facade);
const TINTS=[['#ffffff','#f3e3c8','#e4d0b5','#d7e0e6','#f2dcd2','#dde3d9','#efe6d6','#e8cba8','#d9cfe2'],['#ffffff','#f0e2da','#e2d0c6'],['#ffffff','#e6eef2','#f2efe8'],['#ffffff','#e9e6df','#dcd8d0'],['#ffffff','#f3e6d2'],['#ffffff','#f6efe2','#e8e1d4']];
const facadeMats=[],FBY=[[],[],[],[],[],[]];
FAC.forEach((f,s)=>TINTS[s].forEach(c=>{const m=std({color:c,map:f.map,normalMap:f.nrm,normalScale:new T.Vector2(.9,.9),emissive:'#ffffff',emissiveMap:f.em,emissiveIntensity:0,roughness:s===2?.12:.85,metalness:s===2?.55:0});facadeMats.push({s,m});FBY[s].push(m)}));
function setNightMats(nk){
  const k=clamp((nk-.25)/.6,0,1);
  for(const f of facadeMats)f.m.emissiveIntensity=k*.9;
  M.lampHead.emissiveIntensity=k*2.4;M.shop.emissiveIntensity=.06+k*.95;M.sign.emissiveIntensity=k*.85;M.pool.opacity=k*.5;M.glow.opacity=k*.85;M.lobby.emissiveIntensity=k*.5;
  M.head.emissiveIntensity=.25+k*2;M.tail.emissiveIntensity=.35+k*1.3;M.adLit.emissiveIntensity=.25+k*.9;
  M.intLight.emissiveIntensity=.7+k*1.6;M.lcd.emissiveIntensity=.8+k*.5;
  for(const m of [M.intWall,M.ceil,M.floor])m.emissiveIntensity=k*.32;
  M.personIn.emissiveIntensity=k*.45;M.bglass.emissiveIntensity=k*.1;
}
function setSurface(){
  const w=ENV.rain>0?1:0,s=ENV.snow>0?1:0;ENV.wet=w||s?1:0;
  if(s)makeSnow();
  M.road.map=s?snowSet.road:roadSet.map;M.walk.map=s?snowSet.walk:walkSet.map;
  M.road.roughness=s?.6:lerp(.9,.26,w);M.road.color.set(w&&!s?'#8c9096':'#ffffff');
  M.asph.map=s?snowSet.road:asphSet.map;M.asph.roughness=M.road.roughness;M.asph.color.copy(M.road.color);
  M.walk.roughness=s?.75:lerp(.92,.45,w);M.walk.color.set(w&&!s?'#9a968e':'#ffffff');
  M.roof.color.set(s?'#eef2f5':'#5f5c58');M.curb.color.set(s?'#e8edf1':'#b9b4aa');
}

/* ---- geometry helpers ---- */
const G={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(1,1,1,16),cyl8:new T.CylinderGeometry(1,1,1,8),taper:new T.CylinderGeometry(.6,1,1,10),
  wheel:new T.CylinderGeometry(1,1,1,24).rotateZ(Math.PI/2),plane:new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),vplane:new T.PlaneGeometry(1,1),
  sph:new T.SphereGeometry(1,14,10),sph8:new T.SphereGeometry(1,8,6),cone:new T.ConeGeometry(1,1,12),torus:new T.TorusGeometry(1,.08,6,20),disc:new T.CircleGeometry(1,20)};
function mk(geo,mat,sx,sy,sz,x,y,z,parent,cast,recv){const m=new T.Mesh(geo,mat);m.scale.set(sx,sy,sz);m.position.set(x,y,z);if(cast)m.castShadow=true;if(recv)m.receiveShadow=true;if(parent)parent.add(m);return m}
function boxUV2(bx,by,bz,uw,vh){ // box whose UVs repeat every uw metres across and vh metres up
  const g=new T.BoxGeometry(bx,by,bz),uv=g.attributes.uv;
  const sp=[[bz,by],[bz,by],[bx,bz],[bx,bz],[bx,by],[bx,by]];
  for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,uv.getX(i)*sp[f][0]/uw,uv.getY(i)*sp[f][1]/(f===2||f===3?uw:vh))}
  return g;
}
function roundRect(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2;
  if(r<=.0005){s.moveTo(x,y);s.lineTo(x+w,y);s.lineTo(x+w,y+h);s.lineTo(x,y+h);s.lineTo(x,y);return s}
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
const _rb={};
function rbox(w,h,d,r,seg=2){ // rounded box: x=w, y=h, z=d
  const key=[w,h,d,r,seg].map(v=>(+v).toFixed(3)).join(',');if(_rb[key])return _rb[key];
  const b=Math.max(.001,Math.min(r,w/2,h/2,d/2)*.98),iw=w-2*b,ih=h-2*b,ir=Math.max(0,Math.min(r-b,iw/2,ih/2));
  const g=new T.ExtrudeGeometry(roundRect(Math.max(.002,iw),Math.max(.002,ih),ir),{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:seg,curveSegments:Math.max(2,seg)});
  g.translate(0,0,-Math.max(.001,d-2*b)/2);_rb[key]=g;return g}
function extrudeSide(shape,width,bev){ // side profile drawn in (z,y), extruded across x and centred
  const g=new T.ExtrudeGeometry(shape,{depth:Math.max(.001,width-2*bev),bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:8});
  g.translate(0,0,-(width-2*bev)/2);g.rotateY(-Math.PI/2);return g}

/* ---- merging many parts into a few meshes ---- */
const _p3=new T.Vector3(),_n3=new T.Matrix3(),_wc=new T.Color(1,1,1),_cc3=new T.Color();
function mergeParts(parts){
  let n=0;for(const p of parts){const g=p[0];n+=g.index?g.index.count:g.attributes.position.count}
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),hasC=parts.some(p=>p[2]||p[0].attributes.color),col=hasC?new Float32Array(n*3):null;let o=0;
  for(const [g,m4,c,uvr] of parts){
    _n3.getNormalMatrix(m4);const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,C=g.attributes.color,I=g.index,cnt=I?I.count:P.count,flip=m4.determinant()<0;
    for(let k=0;k<cnt;k++){const kk=flip?k-(k%3)+(2-(k%3)):k,i=I?I.getX(kk):kk;
      _p3.fromBufferAttribute(P,i).applyMatrix4(m4);pos[o*3]=_p3.x;pos[o*3+1]=_p3.y;pos[o*3+2]=_p3.z;
      _p3.fromBufferAttribute(N,i).applyMatrix3(_n3).normalize();nor[o*3]=_p3.x;nor[o*3+1]=_p3.y;nor[o*3+2]=_p3.z;
      if(U){let u=U.getX(i),v=U.getY(i);if(uvr){u=uvr[0]+u*(uvr[2]-uvr[0]);v=uvr[1]+v*(uvr[3]-uvr[1])}uv[o*2]=u;uv[o*2+1]=v}
      if(col){const cc=c||(C?_cc3.fromBufferAttribute(C,i):_wc);col[o*3]=cc.r;col[o*3+1]=cc.g;col[o*3+2]=cc.b}o++}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));if(col)g.setAttribute('color',new T.BufferAttribute(col,3));
  g.computeBoundingSphere();return g}
const _q=new T.Quaternion(),_e=new T.Euler(),_s3=new T.Vector3(),_t3=new T.Vector3();
function mx(x,y,z,sx=1,sy=1,sz=1,ry=0,rx=0,rz=0){_e.set(rx,ry,rz,'YXZ');_q.setFromEuler(_e);return new T.Matrix4().compose(_t3.set(x,y,z),_q,_s3.set(sx,sy,sz))}
class Batch{
  constructor(){this.m=new Map();this.tmp=[]}
  add(geo,mat,m4,cast=true,col=null,uvr=null){let e=this.m.get(mat);if(!e){e={p:[],cast:false};this.m.set(mat,e)}e.p.push([geo,m4,col,uvr]);if(cast)e.cast=true;return this}
  box(mat,sx,sy,sz,x,y,z,ry=0,cast=true,rx=0,rz=0){return this.add(G.box,mat,mx(x,y,z,sx,sy,sz,ry,rx,rz),cast)}
  cyl(mat,r,h,x,y,z,cast=true,low){return this.add(low?G.cyl8:G.cyl,mat,mx(x,y,z,r,h,r),cast)}
  temp(g){this.tmp.push(g);return g}
  flush(parent,list,recv=true){const out=new Map();
    for(const [mat,e] of this.m){if(!e.p.length)continue;const g=mergeParts(e.p);g.userData.own=1;const m=new T.Mesh(g,mat);m.castShadow=e.cast;m.receiveShadow=recv&&!mat.transparent;if(mat.userData.ro)m.renderOrder=mat.userData.ro;parent.add(m);if(list)list.push(m);out.set(mat,m)}
    this.m.clear();for(const g of this.tmp)g.dispose();this.tmp=[];return out}
}

/* ---- people: one merged mesh per person, coloured per vertex ---- */
const PG={leg:new T.CapsuleGeometry(.07,.74,2,7),arm:new T.CapsuleGeometry(.047,.5,2,6),torso:new T.CapsuleGeometry(.17,.3,3,9),head:new T.SphereGeometry(.105,10,8),
  hair:new T.SphereGeometry(.113,10,6,0,Math.PI*2,0,Math.PI*.56),hand:new T.SphereGeometry(.045,6,4),neck:new T.CylinderGeometry(.05,.055,.1,6)};
const SKINS=['#f1c7a5','#e0ac85','#c68f6a','#a86f4c','#7a4a2f','#5b3622','#f5d6bf'];
const HAIRS=['#1c1410','#3b2416','#6b4423','#a0703c','#d6b26e','#2a2a2a','#8b3a1e'];
const GREYS=['#d8d8d8','#bfbfbf','#eeeeee','#a9a9a9'];
const SHIRTS=['#3d5a80','#c8553d','#2a9d8f','#e9c46a','#6d597a','#264653','#b56576','#8d99ae','#f4a261','#5e6472','#9c6644','#1d3557','#e5e5e5','#7f5539'];
const PANTS=['#2b2f3a','#1f2933','#3d4451','#5a4a3a','#24364f','#6b6f75','#4a3b2f','#1b1b1b','#3b5b7a'];
const SHOES=['#1b1b1b','#3a2a20','#e8e8e8','#5a3a2a'];
function makeLook(type){
  const L={type,scale:rnd(.94,1.04),skin:pick(SKINS),hair:pick(HAIRS),hs:pick(['short','short','long','bun','bald']),shirt:pick(SHIRTS),pants:pick(PANTS),shoe:pick(SHOES),acc:[],bag:pick(['#5a3a2a','#1b1b1b','#7b2d26'])};
  if(type==='child'){L.scale=rnd(.6,.7);L.shirt=pick(['#e63946','#f4a261','#2a9d8f','#e9c46a','#8ecae6','#ff70a6','#70d6ff']);L.acc.push('backpack');if(Math.random()<.4)L.acc.push('cap');L.bag=pick(['#ff595e','#1982c4','#8ac926','#ffca3a','#6a4c93']);L.hs=pick(['short','long','bun'])}
  else if(type==='student'){L.scale=rnd(.95,1.03);L.shirt=pick(['#4a4e69','#9a8c98','#22223b','#355070','#6d597a','#b56576','#2a9d8f']);L.acc.push('backpack','hood');if(Math.random()<.5)L.acc.push('phones');L.bag=pick(['#22223b','#3d405b','#81b29a','#e07a5f'])}
  else if(type==='senior'){L.hair=pick(GREYS);L.hs=pick(['short','bun','bald','short']);L.shirt=pick(['#8d7b68','#a4907c','#6b705c','#7f5539','#9c6644','#5e548e']);L.pants=pick(['#4a4e4d','#6b705c','#5c5048']);L.scale=rnd(.92,.98);L.acc.push('cane')}
  else if(type==='tourist'){L.shirt=pick(['#ffd166','#06d6a0','#ef476f','#118ab2','#ffffff','#f78c6b']);L.pants=pick(['#c2b280','#d4c5a0','#8fa1b3']);L.acc.push('hat','camera');if(Math.random()<.45)L.acc.push('suitcase');L.hatc=pick(['#f1e3c6','#e9d8a6','#ffffff','#c9b28a'])}
  else if(type==='pram'){L.acc.push('pram')}
  else if(type==='bike'){L.acc.push('bike');if(Math.random()<.5)L.acc.push('backpack');L.bag=pick(['#1b1b1b','#2a6fdb','#c8553d'])}
  else if(type==='guide'){L.acc.push('dog')}
  else if(type==='wheelchair'){L.acc.push('wheelchair');if(Math.random()<.3)L.acc.push('bag')}
  else if(type==='pass'){L.acc.push('lanyard');if(Math.random()<.5){L.acc.push('suit');L.shirt=pick(['#2b2d42','#3d405b','#1d3557','#4a4e69']);L.pants=L.shirt}}
  else{if(Math.random()<.18){L.acc.push('hivis');L.shirt=pick(['#e9f00a','#ff8c1a'])}else if(Math.random()<.25){L.acc.push('suit');L.shirt=pick(['#2b2d42','#3d405b','#1d3557']);L.pants=L.shirt}if(Math.random()<.3)L.acc.push('bag')}
  return L;
}
function personGeo(L,pose){
  const P=[],A=(geo,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>P.push([geo,mx(x,y,z,sx,sy,sz,ry,rx,rz),new T.Color(c)]);
  const wc=L.acc.includes('wheelchair');if(wc&&pose!=='body')pose='sit';
  const sit=pose==='sit',legs=pose!=='body',ty=sit?.8:1.17,hy=sit?1.27:1.64,zt=sit?.02:0;
  if(sit){
    if(legs){for(const s of [-1,1]){A(G.box,L.shoe,s*.09,.04,-.44,.11,.08,.24);A(PG.leg,L.pants,s*.09,.25,-.42,1,.5,1);A(PG.leg,L.pants,s*.095,.47,-.2,1.05,.48,1.05,Math.PI/2)}}
    A(G.box,L.pants,0,.5,0,.34,.16,.24);
    A(PG.torso,L.shirt,0,ty,zt,1,1,.62,-.06);
    for(const s of [-1,1]){A(PG.arm,L.shirt,s*.22,.84,-.08,1,1,1,.45,0,s*.06);A(PG.hand,L.skin,s*.16,.57,-.3)}
  }else{
    if(legs){for(const s of [-1,1]){A(G.box,L.shoe,s*.09,.04,-.03,.11,.08,.25);A(PG.leg,L.pants,s*.09,.5,0)}}
    A(G.box,L.pants,0,.92,0,.34,.17,.21);
    A(PG.torso,L.shirt,0,ty,0,1,1,.62);
    for(const s of [-1,1]){A(PG.arm,L.shirt,s*.225,1.13,0,1,1,1,0,0,s*.07);A(PG.hand,L.skin,s*.25,.8,0)}
  }
  A(PG.neck,L.skin,0,hy-.13,zt);A(PG.head,L.skin,0,hy,zt,1,1.12,1.05);
  if(L.hs!=='bald'){A(PG.hair,L.hair,0,hy+.02,zt+.012,1.04,1.05,1.06);if(L.hs==='long')A(G.box,L.hair,0,hy-.12,zt+.08,.2,.28,.08);if(L.hs==='bun')A(G.sph8,L.hair,0,hy+.06,zt+.12,.06,.06,.06)}
  const a=L.acc;
  if(wc){const F='#2b2f36',Ty='#111317';for(const s of [-1,1]){A(G.cyl,Ty,s*.31,.3,.08,.3,.035,.3,0,0,Math.PI/2);A(G.cyl,'#9aa3a8',s*.34,.3,.08,.25,.01,.25,0,0,Math.PI/2);A(G.cyl,Ty,s*.2,.07,-.42,.07,.03,.07,0,0,Math.PI/2);A(G.box,F,s*.22,.62,.05,.03,.03,.5);A(G.box,F,s*.22,.7,.27,.03,.45,.03)}
    A(G.box,'#1d2125',0,.44,0,.42,.04,.42);A(G.box,'#1d2125',0,.78,.24,.42,.42,.03);A(G.box,F,0,.1,-.44,.3,.02,.12)}
  if(a.includes('pram')&&!sit){const F='#2b2f36';A(G.box,'#3d5a80',0,.78,-.62,.42,.34,.6);A(G.box,'#24364f',0,.98,-.8,.42,.18,.3,-.5);for(const s of [-1,1]){A(G.cyl,'#111317',s*.2,.14,-.42,.13,.03,.13,0,0,Math.PI/2);A(G.cyl,'#111317',s*.2,.14,-.82,.13,.03,.13,0,0,Math.PI/2);A(G.box,F,s*.2,.88,-.28,.025,.025,.36,-.9)}}
  if(a.includes('bike')&&!sit){for(const z of [-.1,.12])A(G.cyl,'#1b1b1b',.36,.24,z,.22,.025,.22,0,0,Math.PI/2);A(G.box,'#c8553d',.36,.3,0,.03,.06,.4)}
  if(a.includes('dog')){const D='#c9a66b';A(G.box,D,.42,.36,-.05,.18,.2,.52);A(G.box,D,.42,.52,-.36,.15,.16,.2);A(G.box,'#2b2b2b',.42,.47,-.48,.08,.07,.08);for(const z of [-.24,.14])for(const x of [.36,.48])A(G.box,D,x,.13,z,.05,.26,.05);A(G.box,'#e8e8e8',.42,.48,-.02,.2,.05,.3);A(G.box,'#7a5230',.3,.62,-.15,.02,.02,.3,.6)}
  if(a.includes('backpack'))A(G.box,L.bag,0,ty+.04,zt+.17,.3,.36,.14);
  if(a.includes('hood'))A(G.sph8,L.shirt,0,hy-.12,zt+.11,.13,.09,.07);
  if(a.includes('phones')){A(G.box,'#111111',0,hy+.11,zt,.25,.03,.05);for(const s of [-1,1])A(G.box,'#111111',s*.115,hy,zt,.04,.07,.07)}
  if(a.includes('cap')){A(PG.hair,L.bag,0,hy+.03,zt,1.08,1.0,1.08);A(G.box,L.bag,0,hy+.04,zt-.13,.16,.02,.12)}
  if(a.includes('cane')&&!sit){A(G.cyl8,'#3b2a1e',.32,.46,-.06,.015,.9,.015);A(G.box,'#3b2a1e',.32,.92,-.1,.03,.03,.1)}
  if(a.includes('hat')){A(G.cyl,L.hatc,0,hy+.1,zt,.21,.02,.21);A(G.cyl,L.hatc,0,hy+.16,zt,.115,.1,.115);A(G.cyl,'#5a3a2a',0,hy+.125,zt,.118,.025,.118)}
  if(a.includes('camera'))A(G.box,'#111111',0,ty+.06,zt-.16,.11,.07,.06);
  if(a.includes('suitcase')&&!sit){A(G.box,'#33415c',.4,.33,0,.2,.5,.38);A(G.box,'#111111',.4,.62,0,.03,.08,.12)}
  if(a.includes('hivis'))for(const y of [-.08,.12])A(G.box,'#d7dde0',0,ty+y,zt,.355,.035,.27);
  if(a.includes('suit')){A(G.box,'#f1f1f1',0,ty+.24,zt-.08,.14,.06,.08);A(G.box,'#7a1d1d',0,ty+.06,zt-.105,.05,.3,.02)}
  if(a.includes('lanyard')){A(G.box,'#2a6fdb',0,ty+.12,zt-.105,.025,.26,.01);A(G.box,'#ffffff',0,ty-.04,zt-.11,.07,.09,.01)}
  if(a.includes('bag')&&!sit)A(G.box,L.bag,.27,.78,0,.08,.28,.32);
  const g=mergeParts(P);g.scale(L.scale,L.scale,L.scale);g.computeBoundingSphere();return g;
}
function personMesh(L,pose,inside){const m=new T.Mesh(personGeo(L,pose),inside?M.personIn:M.person);m.castShadow=!inside;m.geometry.userData.own=1;return m}
function disposeMesh(o){o.traverse(m=>{if(!m.isMesh)return;if(m.geometry&&m.geometry.userData.own)m.geometry.dispose();
  for(const mt of Array.isArray(m.material)?m.material:[m.material])if(mt&&mt.userData.own){if(mt.map)mt.map.dispose();mt.dispose();mt.userData.own=0}})}

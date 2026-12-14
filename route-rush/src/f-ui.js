/* ===== audio ===== */
const AU={c:null,nb:null,eng:null};
function au(){
  try{
    if(!AU.c){AU.c=new(window.AudioContext||window.webkitAudioContext)();const c=AU.c;
      const nb=c.createBuffer(1,c.sampleRate*2|0,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;AU.nb=nb;
      const out=c.createGain();out.gain.value=PROG.sound?1:0;out.connect(c.destination);AU.out=out;
      const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;const eg=c.createGain();eg.gain.value=0;lp.connect(eg);eg.connect(out);
      const o1=c.createOscillator();o1.type='sawtooth';const o2=c.createOscillator();o2.type='square';const g2=c.createGain();g2.gain.value=.45;o1.connect(lp);o2.connect(g2);g2.connect(lp);o1.start();o2.start();
      const ew=c.createOscillator();ew.type='sine';const ewg=c.createGain();ewg.gain.value=0;ew.connect(ewg);ewg.connect(out);ew.start();
      const loop=(f,q,type)=>{const s=c.createBufferSource();s.buffer=nb;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(out);s.start();return g};
      AU.eng={o1,o2,lp,eg,ew,ewg,rain:loop(2500,.4,'highpass'),skid:loop(1300,6,'bandpass'),road:loop(300,.7,'lowpass'),wind:loop(600,.5,'bandpass')};
    }
    if(AU.c.state==='suspended')AU.c.resume().catch(()=>{});
  }catch(e){}
}
function tone(f,dur,type,vol,slide,delay){const c=AU.c;if(!c||!PROG.sound)return;const t=c.currentTime+(delay||0),o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(f*slide,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(AU.out);o.start(t);o.stop(t+dur+.05)}
function burst(dur,vol,f,type,delay){const c=AU.c;if(!c||!PROG.sound)return;const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime+(delay||0);s.buffer=AU.nb;b.type=type;b.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(b);b.connect(g);g.connect(AU.out);s.start(t,Math.random());s.stop(t+dur)}
const SFX={
  bell:()=>{tone(1568,.9,'sine',.18);tone(2093,.7,'sine',.08)},
  chime:()=>{tone(660,.18,'sine',.14);tone(990,.35,'sine',.12,1,.14)},
  buzz:()=>{tone(130,.32,'square',.07);tone(98,.32,'square',.06)},
  door:()=>{burst(.7,.25,2600,'highpass');tone(180,.25,'sine',.06,.6)},
  thump:(k)=>{tone(58,.16,'sine',.12+.2*k,.55);burst(.07,.06+.1*k,600,'lowpass')},
  crash:(v)=>{burst(.6+v*.03,Math.min(.7,.15+v*.05),700,'lowpass');tone(70,.4,'square',.1,.5);if(v>4)burst(.4,.25,3200,'highpass',.05)},
  scrape:()=>burst(.5,.18,420,'bandpass'),
  step:()=>tone(900,.05,'sine',.04),
  tick:()=>tone(1900,.02,'square',.015),
  tock:()=>tone(1200,.02,'square',.012),
  horn:()=>{tone(311,.45,'sawtooth',.05);tone(392,.45,'sawtooth',.045)},
  honk:()=>{tone(466,.25,'square',.03);tone(554,.25,'square',.025)},
  scream:()=>tone(900,.35,'sawtooth',.03,1.6),
  doorBeep:()=>{for(let i=0;i<3;i++)tone(2350,.09,'square',.025,1,i*.22)},
  hiss:()=>{burst(.75,.16,2400,'highpass');burst(.3,.08,900,'bandpass',.05)},
  revBeep:()=>tone(1150,.32,'square',.03),
  print:()=>{for(let i=0;i<6;i++)burst(.05,.06,3000,'bandpass',i*.06);tone(1760,.08,'sine',.05,1,.4)}
};
function audioFrame(){
  const e=AU.eng;if(!e)return;const t=AU.c.currentTime,live=MODE==='drive'||MODE==='menu';
  const elec=['Battery','Overhead wire','Hydrogen'].includes(BUS.spec.fuel),v=BUS.v,f=BUS.rpm/22;
  e.o1.frequency.setTargetAtTime(Math.max(28,f),t,.08);e.o2.frequency.setTargetAtTime(Math.max(14,f/2),t,.08);
  e.lp.frequency.setTargetAtTime(300+BUS.thr*500+v*12,t,.1);
  e.eg.gain.setTargetAtTime(live&&!elec&&BUS.engOn!==false&&!BUS.idleOff?.05+BUS.thr*.05:0,t,.1);
  e.ew.frequency.setTargetAtTime(140+v*42,t,.1);e.ewg.gain.setTargetAtTime(live&&elec&&BUS.engOn!==false&&!BUS.idleOff?.012+BUS.thr*.02:0,t,.1);
  e.rain.gain.setTargetAtTime(live?ENV.rain*.06:0,t,.3);
  e.skid.gain.setTargetAtTime(live&&BUS.skid?.12:0,t,.05);
  e.road.gain.setTargetAtTime(live?Math.min(.12,v*.006)*(1+ENV.wet):0,t,.1);
  e.wind.gain.setTargetAtTime(live?(ENV.snow?.03:0)+Math.min(.05,v*.002):0,t,.3);
}

/* ===== HUD ===== */
const hc={};
function put(id,v){if(hc[id]!==v){hc[id]=v;$(id).textContent=v}}
function say(text,cls){const box=$('msg'),d=document.createElement('div');d.textContent=text;if(cls)d.className=cls;box.appendChild(d);while(box.children.length>3)box.firstChild.remove();setTimeout(()=>d.remove(),2600)}
// the instrument cluster: rev counter, speedometer, fuel gauge, warning lamps
function dial(cx,cy,r,a0,a1,max,step,major,label,id,red){
  const A=v=>(a0+(a1-a0)*v/max)*Math.PI/180;let h='<circle cx="'+cx+'" cy="'+cy+'" r="'+(r+5)+'" fill="url(#bez)"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="url(#face)"/>';
  if(red){const p=(v,rr)=>[cx+Math.sin(A(v))*rr,cy-Math.cos(A(v))*rr];const [x0,y0]=p(red,r-4),[x1,y1]=p(max,r-4);h+='<path d="M'+x0.toFixed(1)+' '+y0.toFixed(1)+' A'+(r-4)+' '+(r-4)+' 0 0 1 '+x1.toFixed(1)+' '+y1.toFixed(1)+'" fill="none" stroke="#e0302a" stroke-width="5"/>'}
  for(let v=0;v<=max+1e-6;v+=step){const a=A(v),mj=Math.abs(v/major-Math.round(v/major))<1e-6,r1=r-(mj?10:6);
    h+='<line x1="'+(cx+Math.sin(a)*r1).toFixed(1)+'" y1="'+(cy-Math.cos(a)*r1).toFixed(1)+'" x2="'+(cx+Math.sin(a)*(r-2)).toFixed(1)+'" y2="'+(cy-Math.cos(a)*(r-2)).toFixed(1)+'" stroke="#e8eef0" stroke-width="'+(mj?2.2:1.1)+'"/>';
    if(mj)h+='<text x="'+(cx+Math.sin(a)*(r-19)).toFixed(1)+'" y="'+(cy-Math.cos(a)*(r-19)+3.5).toFixed(1)+'" class="dn">'+(label?label(v):v)+'</text>'}
  h+='<g id="'+id+'"><path d="M'+(cx-2.2)+' '+(cy+8)+' L'+cx+' '+(cy-r+7)+' L'+(cx+2.2)+' '+(cy+8)+' Z" fill="#ff5a2a" filter="url(#glow)"/></g><circle cx="'+cx+'" cy="'+cy+'" r="6" fill="#1b2226" stroke="#7d8a90" stroke-width="1.5"/>';
  return h}
const LAMP={l:'M2 8 8 3v3h7v4H8v3z',r:'M18 8 12 3v3H5v4h7v3z',door:'M5 2h10v16H5zM8 5h4v5H8z',park:'M10 2a8 8 0 1 0 .01 0zM8 6h3a3 3 0 0 1 0 6H9.5v3H8z',fuel:'M4 3h7v14H4zM12 7l3 2v6a1 1 0 0 0 2 0V8l-2-3',abs:'M3 15 6 5h2l3 10H9l-.6-2H5.6L5 15zm3-4h2l-1-3.5zM12 5h3a2 2 0 0 1 0 5 2.5 2.5 0 0 1 0 5h-3z',beam:'M9 4C5 4 3 7 3 10s2 6 6 6zM12 6h6M12 10h6M12 14h6',bat:'M3 6h13v8H3zM16 8h2v4h-2zM6 10h7'};
let LIM_MAX=100;
function buildCluster(){
  const mph=!!PROG.mph,max=mph?(BUS.spec.top*2.237>47?80:60):(BUS.spec.top*3.6>75?120:100);LIM_MAX=max;
  let h='<defs><radialGradient id="face" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="#1d2a30"/><stop offset="1" stop-color="#05090b"/></radialGradient><linearGradient id="bez" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7dde0"/><stop offset=".5" stop-color="#5c666b"/><stop offset="1" stop-color="#b9c1c5"/></linearGradient><filter id="glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="1.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
  h+='<rect x="2" y="2" width="356" height="146" rx="26" fill="#0a0f12" stroke="#2a3439" stroke-width="2"/>';
  h+=dial(66,74,48,-135,90,3,.25,1,v=>v,'nTach',2.4)+'<text x="84" y="108" class="du">×1000 rpm</text>';
  h+=dial(180,72,62,-135,135,max,5,mph?10:20,null,'nSpd',0)+'<path id="limArc" fill="none" stroke="#ff4d3d" stroke-width="4" opacity=".9"/><text x="180" y="96" class="du">'+(mph?'mph':'km/h')+'</text><text id="iLim" x="230" y="143" class="du" opacity=".13">LIMITER</text>';
  h+='<rect x="152" y="104" width="56" height="34" rx="6" fill="#0d2a1e" stroke="#1d4a36"/><text id="lcdG" x="160" y="125" class="lcd" text-anchor="start">D1</text><text id="lcdS" x="203" y="125" class="lcd" text-anchor="end">0</text>';
  h+=dial(292,74,40,-90,90,1,.25,.5,v=>v===0?'E':v===1?'F':'½','nFuel',0)+'<path id="fuelIco" transform="translate(283 86) scale(.9)" d="'+LAMP.fuel+'" fill="none" stroke="#9fb3b8" stroke-width="1.6"/>';
  h+='<text id="odo" x="292" y="128" class="du">000.0 km</text>';
  const lamps=[['iL','l','#2adf6a'],['iR','r','#2adf6a'],['iDoor','door','#ffb000'],['iPark','park','#ff4033'],['iFuel','fuel','#ffb000'],['iAbs','abs','#ffb000'],['iBeam','beam','#5cc8ff']];
  lamps.forEach(([id,p,c],i)=>{const x=14+i*19,y=124;h+='<g id="'+id+'" transform="translate('+x+' '+y+') scale(.8)" opacity=".13"><path d="'+LAMP[p]+'" fill="'+(p==='beam'||p==='bat'?'none':c)+'" stroke="'+c+'" stroke-width="'+(p==='beam'?2.2:.6)+'"/></g>'});
  h+='<g id="iBat" transform="translate(222 124) scale(.8)" opacity=".13"><path d="'+LAMP.bat+'" fill="none" stroke="#ff4033" stroke-width="2"/></g>';
  h+='<text id="iStop" x="340" y="128" class="stopl" opacity=".13">STOP</text>';
  h+=clusExtra();
  $('clus').innerHTML=h;setLimitArc(limNum(LV.limit));
}
function setLimitArc(lim){const A=v=>(-135+270*v/LIM_MAX)*Math.PI/180,a0=A(lim),a1=A(Math.min(LIM_MAX,lim+40)),r=58;
  const el=$('limArc');if(el)el.setAttribute('d','M'+(180+Math.sin(a0)*r).toFixed(1)+' '+(72-Math.cos(a0)*r).toFixed(1)+' A'+r+' '+r+' 0 0 1 '+(180+Math.sin(a1)*r).toFixed(1)+' '+(72-Math.cos(a1)*r).toFixed(1))}
// damage diagram: a top view of the bus with zones that turn yellow, orange and red
function buildDamage(){const art=!!BUS.spec.artic,L=art?120:96;
  let h='<rect x="18" y="8" width="44" height="'+L+'" rx="9" fill="#13202a" stroke="#3a4a52" stroke-width="2"/>';
  const Z=[['front',20,10,40,10],['rear',20,L-2,40,10],['leftFront',18,20,10,L/2-14],['leftRear',18,L/2+6,10,L/2-14],['rightFront',52,20,10,L/2-14],['rightRear',52,L/2+6,10,L/2-14]];
  for(const [z,x,y,w,hh] of Z)h+='<rect id="dz_'+z+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+hh+'" rx="3" fill="#2adf6a" opacity=".55"/>';
  h+='<rect x="31" y="'+(L/2-2)+'" width="18" height="16" rx="3" fill="#0b1418" stroke="#3a4a52"/>';
  $('dmgSvg').setAttribute('viewBox','0 0 80 '+(L+18));$('dmgSvg').innerHTML=h;}
function damageZones(){const worst={};for(const d of RUN.dents){const z=d.zone;worst[z]=Math.max(worst[z]===undefined?-1:worst[z],d.sev)}
  for(const z of ['front','rear','leftFront','leftRear','rightFront','rightRear']){const el=$('dz_'+z);if(!el)continue;const w=worst[z];el.setAttribute('fill',w===undefined?'#2adf6a':['#ffd23d','#ff8a1f','#ff3b2a'][w]);el.setAttribute('opacity',w===undefined?.45:.9)}}
let hudT=0;
function lampOn(id,on){const k='l'+id;if(hc[k]!==on){hc[k]=on;$(id).setAttribute('opacity',on?1:.13)}}
function hud(dt){
  const kmh=BUS.v*(PROG.mph?2.23694:3.6);
  $('nSpd').setAttribute('transform','rotate('+(-135+270*Math.min(LIM_MAX*1.02,kmh)/LIM_MAX).toFixed(1)+' 180 72)');
  $('nTach').setAttribute('transform','rotate('+(-135+225*clamp(BUS.rpm/3000,0,1.02)).toFixed(1)+' 66 74)');
  $('nFuel').setAttribute('transform','rotate('+(-90+180*clamp(BUS.fuel/100,0,1)).toFixed(1)+' 292 74)');
  const blink=((BUS.indT*2.6)|0)%2===0;lampOn('iL',(BUS.ind<0||BUS.haz)&&blink);lampOn('iR',(BUS.ind>0||BUS.haz)&&blink);
  lampOn('iDoor',BUS.doors>.02);lampOn('iPark',!!BUS.pbrake);lampOn('iFuel',BUS.fuel<18);lampOn('iAbs',BUS.skid||BUS.skidB);lampOn('iBeam',BUS.head>0);
  lampOn('iBat',BUS.engOn===false||!!BUS.crank);
  {const ns=nextStop();lampOn('iStop',!!(ns&&ns.req&&ns.state!=='serving'))}
  gpsFrame(dt);
  hudT-=dt;if(hudT>0)return;hudT=.1;
  put('lcdG',BUS.gear<0?'R':PROG.manual?'M'+(BUS.mg||1):BUS.v<.05&&!BUS.thr?'N':'D'+BUS.gear);put('lcdS',String(Math.round(kmh)));
  put('odo',(RUN.km).toFixed(1).padStart(5,'0')+' km');
  put('hCash',(RUN.cash<0?'−$':'$')+Math.abs(RUN.cash).toFixed(2));
  {const n=BUS.riders.length,se=BUS.model.seats.length;put('hRiders',n+'/'+busCap()+' aboard'+(n>se?' • '+(n-se)+' standing':''))}
  put('hClock',fmtClock(RUN.clock).slice(0,-3));
  put('hCondT',Math.max(0,BUS.cond).toFixed(0)+'%');
  const cw=Math.max(0,BUS.cond).toFixed(0)+'%';if(hc.cw!==cw){hc.cw=cw;$('hCond').style.width=cw;$('hCondB').classList.toggle('low',BUS.cond<35);damageZones()}
  if(hc.dn!==RUN.dents.length){hc.dn=RUN.dents.length;damageZones()}
  put('hComf',Math.round(BUS.comfort)+'%');put('hTix',String(RUN.tickets));put('hFine','$'+RUN.fines);
  banner();routeLine();
}
function banner(){
  const st=nextStop();let title='Follow the GPS',sub='',cls='',dot='•';
  if(st){
    const hl=BUS.spec.L/2,dd=st.L===BUS.leg?st.s-(BUS.s+hl):pathTo(st),dist=dd===null?null:Math.max(0,Math.round(dd)),need=needsStop(st),due=stopDue(st)-RUN.clock;
    dot=st.terminus?'T':String(st.idx+1);title=st.name+(st.terminus?' (end of route)':'');
    const why=st.terminus?'Terminus':st.req?'Stop requested':st.waiting.length?st.waiting.length+' waiting':'No one waiting, you may pass';
    sub=(dist===null?'':dist+' m • ')+why+' • '+(due>=0?'due in '+fmtDur(due):'late '+fmtDur(due));
    const bay=inBay(st);
    if(st.state==='serving'){cls='ok';sub=RUN.tix?'Sell a ticket: keys 1 to 6':RUN.cur&&RUN.cur.doneMsg?(st.terminus?'Route complete':'All aboard: close the doors ('+(isTouch?'Doors':'Space')+')'):'Riders getting off and on…'}
    else if(bay&&BUS.v<.25&&need){cls='ok';sub='Open the doors: '+(isTouch?'tap Doors':'press Space')+(st.waiting.some(w=>w.type==='senior')&&!BUS.kneelOn?' • older rider: kneel ('+(isTouch?'Kneel':'K')+')':'')}
    else if(bay&&need){cls='ok';sub='In the bay: brake to a stop'}
    else if(need&&st.L===BUS.leg&&dist<90&&BUS.x<LANES[3]-1.2){cls='warn';sub='Move into the right lane for the bus bay'}
    else if(need&&st.L===BUS.leg&&dist<35&&BUS.v>9){cls='warn';sub='Slow down for the stop • '+dist+' m'}
  }
  if(BUS.doorOpen&&!(st&&st.state==='serving')){cls='warn';sub='Doors are open: close them to drive'}
  put('nTitle',title);put('nSub',sub);put('nDot',dot);
  const k='next pan '+cls;if(hc.nc!==k){hc.nc=k;$('nxt').className=cls+' pan'}
}
function routeLine(){
  const el=$('line');if(!W.stops.length&&!RUN.stopBase)return;
  const nx=nextStop(),ni=nx?nx.idx:W.stopN;
  const total=LV.cycle?null:LV.stops,first=total?0:Math.max(0,ni-2),n=total||6,last=first+n-1;
  const key=first+'|'+ni+'|'+(nx&&nx.req);
  if(hc.rl!==key){hc.rl=key;
    let h='<div class="tr"></div>';
    for(let i=first;i<=last;i++){const st=W.stops.find(o=>o.idx===i),done=i<ni;
      h+='<div class="st'+(done?' done':'')+(st&&st.req&&!done?' req':'')+'" style="left:calc(6px + (100% - 12px)*'+((i-first)/Math.max(1,n-1)).toFixed(3)+')"></div>'}
    h+='<div class="bus" id="lBus" style="left:calc(6px + (100% - 12px)*'+clamp((ni-first-.5)/Math.max(1,n-1),0,1).toFixed(3)+')"></div>';el.innerHTML=h;
    put('hRoute',(total?'Route '+LV.route+' • stop '+Math.min(ni+1,total)+' of '+total:'Endless • stop '+(ni+1)));
  }
}

/* ===== GPS: heading-up map of the streets around the bus, with the route and the next turn ===== */
const gps={c:null,g:null,t:0,scale:.8};
function gpsFrame(dt){
  gps.t-=dt;if(gps.t>0)return;gps.t=.08;
  const c=gps.c||(gps.c=$('gpsC')),g=gps.g||(gps.g=c.getContext('2d')),W2=c.width,H2=c.height,k=gps.scale*W2/200;
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#16242c';g.fillRect(0,0,W2,H2);
  g.translate(W2/2,H2*.68);g.rotate(BUS.ry);g.translate(-BUS.wx*k,-BUS.wz*k);
  // blocks: pavements and roads
  for(const L of W.legs){
    for(const b of L.blocks){const s0=L.parent&&b===L.blocks[0]?0:b.s0-CROSSW/2;quad(g,L,-BFRONT-14,BFRONT+14,b.s0,b.s1,'#22343d',k);quad(g,L,-CURB,CURB,s0,b.s1+CROSSW/2,'#46565e',k)}
    if(L.capped)quad(g,L,-30,30,L.capS,L.capS+16,'#22343d',k);
  }
  // the route ahead
  g.lineCap='round';g.lineJoin='round';g.strokeStyle='#3fa9ff';g.lineWidth=5.5*W2/200;g.beginPath();let first=true;
  for(const c of routeChain(6)){const a=toW(c.L,LANES[3]-1.6,c.from),b=toW(c.L,LANES[3]-1.6,c.I?c.to:c.to-4);
    if(first){g.moveTo(a[0]*k,a[1]*k);first=false}else g.lineTo(a[0]*k,a[1]*k);g.lineTo(b[0]*k,b[1]*k)}
  g.stroke();
  // stops
  for(const st of W.stops){if(st.state!=='ahead'&&st.state!=='serving')continue;const p=toW(st.L,BFRONT-2,st.s+st.len/2);
    g.fillStyle=st.terminus?'#ff6b5b':'#ffc53d';g.beginPath();g.arc(p[0]*k,p[1]*k,5*W2/200,0,7);g.fill();g.strokeStyle='#0b1418';g.lineWidth=1.5;g.stroke()}
  // the bus
  g.setTransform(1,0,0,1,0,0);g.translate(W2/2,H2*.68);g.fillStyle='#ffffff';g.strokeStyle='#0b1418';g.lineWidth=2;
  g.beginPath();const u=W2/200;g.moveTo(0,-10*u);g.lineTo(7*u,8*u);g.lineTo(0,4*u);g.lineTo(-7*u,8*u);g.closePath();g.fill();g.stroke();
  // instruction
  const ch=routeChain(3),cur=ch[0];let arrow='↑',txt='',sub2=BUS.leg?BUS.leg.name:'';
  if(cur&&cur.I){const d=Math.max(0,Math.round(cur.I.c-BUS.s)),nx=cur.I.side[cur.I.turn];arrow=cur.I.turn>0?'↱':'↰';txt=(cur.I.div?'Diversion: ':'')+(d<15?'Turn ':'In '+d+' m turn ')+(cur.I.turn>0?'right':'left');sub2='onto '+(nx?nx.name:'the next street')}
  else if(BUS.leg&&(BUS.leg.kind==='side'||BUS.leg.capped)&&BUS.leg.capS-BUS.s<120){arrow='⤺';txt='Dead end ahead';sub2='Turn around at a junction'}
  else{const st=nextStop();txt=st?'Continue to '+st.name:'Continue';}
  if(Math.abs(BUS.yaw)>2.2&&BUS.v>.5){arrow='⤺';txt='Turn around'}
  put('gA',arrow);put('gT',txt);put('gS',sub2);
}
function quad(g,L,x0,x1,s0,s1,col,k){const p=[toW(L,x0,s0),toW(L,x1,s0),toW(L,x1,s1),toW(L,x0,s1)];g.fillStyle=col;g.beginPath();g.moveTo(p[0][0]*k,p[0][1]*k);for(let i=1;i<4;i++)g.lineTo(p[i][0]*k,p[i][1]*k);g.closePath();g.fill()}

/* ===== ticket machine ===== */
(function buildTix(){
  $('tixB').innerHTML=TICKETS.map((t,i)=>'<button type="button" data-k="'+t.k+'"><kbd>'+(i+1)+'</kbd><b>'+t.n+'</b><span>'+(t.f?'$'+t.f.toFixed(2):'$0')+'</span></button>').join('');
  for(const b of $('tixB').querySelectorAll('button'))b.onclick=()=>{au();sellTicket(b.dataset.k)};
  $('tixAuto').onchange=e=>{PROG.autoTix=e.target.checked;saveProg()};
})();
function showTix(who,line){$('tixWho').textContent=who;$('tixSay').textContent='“'+line+'”';$('tixAuto').checked=!!PROG.autoTix;for(const b of $('tixB').querySelectorAll('button'))b.classList.remove('bad');$('tix').hidden=false;layHUD()}
function hideTix(){$('tix').hidden=true;layHUD()}
function tixWrong(k){const b=$('tixB').querySelector('[data-k="'+k+'"]');if(b)b.classList.add('bad')}
let tkTimer=0,tkNo=1000+(Math.random()*8000|0);
function showTicketCard(k,f,w){const el=$('tk');tkNo++;
  el.innerHTML='<b>ROUTE RUSH TRANSIT</b><span>Route '+(LV.cycle?'99':LV.route)+' • '+fmtClock(RUN.clock).slice(0,-3)+'</span><strong>'+TNAME[k]+'</strong><span>To '+destName(w.dest)+'</span><em>$'+f.toFixed(2)+'</em><i>No. '+String(tkNo).padStart(6,'0')+'</i><i>Driver '+escH(drvName())+' • badge '+drvBadge()+'</i>';
  el.hidden=false;el.classList.remove('in');void el.offsetWidth;el.classList.add('in');clearTimeout(tkTimer);tkTimer=setTimeout(()=>el.hidden=true,2400)}

/* ===== input ===== */
const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake'};
addEventListener('keydown',e=>{
  au();const k=e.code;
  if(PHOTO.on){if(k==='KeyO'||k==='Escape'||k==='KeyP'){exitPhoto();e.preventDefault()}return}
  if(MODE==='drive'){
    if(KEYS[k]){INP[KEYS[k]]=1;e.preventDefault();return}
    if(e.repeat)return;
    if(EV.cur&&/^Digit[7-9]$/.test(k)){evPick(+k.slice(-1)-7);e.preventDefault();return}
    if(RUN.tix&&/^Digit[1-6]$|^Numpad[1-6]$/.test(k)){sellTicket(TICKETS[+k.slice(-1)-1].k);e.preventDefault();return}
    if(k==='Space'){toggleDoors();e.preventDefault()}
    else if(k==='KeyK')toggleKneel();
    else if(k==='KeyI')startEngine();else if(k==='KeyB')toggleRamp();else if(k==='KeyL')toggleSaloon();
    else if(k==='KeyN')cycleHead();else if(k==='KeyX')toggleHaz();else if(k==='KeyZ')togglePark();else if(k==='KeyU')toggleLim();else if(k==='KeyO'){enterPhoto();e.preventDefault()}
    else if(k==='KeyQ')setInd(-1);else if(k==='KeyE')setInd(1);
    else if(k==='KeyH'){hornDown();e.preventDefault()}
    else if(k==='PageUp'||k==='BracketRight'){shiftM(1);e.preventDefault()}else if(k==='PageDown'||k==='BracketLeft'){shiftM(-1);e.preventDefault()}
    else if(k==='KeyT')toggleCruise();else if(k==='KeyJ')cycleRet();else if(k==='KeyG')flashHead();else if(k==='KeyY')cycleWip();else if(k==='KeyM')toggleDemist();else if(k==='KeyF')toggleDoors(true);else if(k==='Enter'){setSign();e.preventDefault()}
    else if(k==='KeyR')shiftGear();
    else if(k==='KeyC')nextCam();
    else if(k==='KeyV')resetView();
    else if(k==='KeyP'||k==='Escape'){pause();e.preventDefault()}
  }else if(MODE==='pause'&&(k==='KeyP'||k==='Escape'))resume();
});
addEventListener('keyup',e=>{if(KEYS[e.code])INP[KEYS[e.code]]=0;if(e.code==='KeyH')hornUp()});
addEventListener('blur',()=>{for(const k in INP)if(k!=='tSteer')INP[k]=0;INP.tSteer=null;if(MODE==='drive')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&MODE==='drive')pause()});
function setInd(d){BUS.ind=BUS.ind===d?0:d;BUS.indT=0;SFX.tick()}
function shiftGear(){if(BUS.v>.3){say('Stop the bus to change gear','bad');return}BUS.fdir*=-1;say(BUS.fdir>0?'Drive':'Reverse');SFX.tick()}
// free camera: drag to look around, wheel or pinch to zoom, double-click or V to reset
const CAMI={yaw:0,pitch:0,zoom:1,drag:null,pts:new Map(),pinch:0,idle:0};
function resetView(){CAMI.yaw=0;CAMI.pitch=0;CAMI.zoom=1}
(function camInput(){
  cv.addEventListener('pointerdown',e=>{CAMI.pts.set(e.pointerId,[e.clientX,e.clientY]);cv.setPointerCapture(e.pointerId);if(CAMI.pts.size===2){const p=[...CAMI.pts.values()];CAMI.pinch=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])}});
  cv.addEventListener('pointermove',e=>{const o=CAMI.pts.get(e.pointerId);if(!o)return;
    if(CAMI.pts.size===2){CAMI.pts.set(e.pointerId,[e.clientX,e.clientY]);const p=[...CAMI.pts.values()],d=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);if(CAMI.pinch)CAMI.zoom=clamp(CAMI.zoom*CAMI.pinch/d,.45,2.6);CAMI.pinch=d;return}
    const dx=e.clientX-o[0],dy=e.clientY-o[1];CAMI.pts.set(e.pointerId,[e.clientX,e.clientY]);
    CAMI.yaw-=dx*.0065;CAMI.pitch=clamp(CAMI.pitch+dy*.005,-.9,1.1);CAMI.idle=0});
  const up=e=>{CAMI.pts.delete(e.pointerId);CAMI.pinch=0};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{CAMI.zoom=clamp(CAMI.zoom*Math.exp(e.deltaY*.0012),.45,2.6);e.preventDefault()},{passive:false});
  cv.addEventListener('dblclick',resetView);
})();
(function touch(){
  const wh=$('tWheel'),wg=$('tWheelG');let id=null,a0=0,rot0=0,rot=0;
  const ang=e=>{const r=wh.getBoundingClientRect();return Math.atan2(e.clientX-r.left-r.width/2,-(e.clientY-r.top-r.height/2))*180/Math.PI};
  wh.addEventListener('pointerdown',e=>{au();INP.touchUsed=1;id=e.pointerId;a0=ang(e);rot0=rot;wh.setPointerCapture(id);e.preventDefault()});
  wh.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;let d=ang(e)-a0;if(d>180)d-=360;if(d<-180)d+=360;rot=clamp(rot0+d*1.6*(PROG.steer||1),-100,100);a0=ang(e);rot0=rot;INP.tSteer=Math.sign(rot)*Math.min(1,Math.abs(rot)/100)**.85});
  const up=e=>{if(e.pointerId!==id)return;id=null;rot=0;INP.tSteer=null};wh.addEventListener('pointerup',up);wh.addEventListener('pointercancel',up);wh.addEventListener('lostpointercapture',up);
  let lastShown=null;const draw=()=>{const shown=id===null?BUS.steer/.62*100:rot;if(lastShown===null||Math.abs(shown-lastShown)>.3){lastShown=shown;wg.setAttribute('transform','rotate('+shown.toFixed(1)+' 50 50)')}requestAnimationFrame(draw)};requestAnimationFrame(draw);
  const pedal=(el,key)=>{el.addEventListener('pointerdown',e=>{au();INP[key]=1;el.classList.add('on');el.setPointerCapture(e.pointerId);e.preventDefault()});
    for(const t of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,()=>{INP[key]=0;el.classList.remove('on')})};
  pedal($('tGas'),'tGas');pedal($('tBrake'),'tBrake');
  $('tDoor').addEventListener('click',()=>{au();toggleDoors()});$('tHorn').addEventListener('pointerdown',e=>{au();hornDown();$('tHorn').setPointerCapture(e.pointerId)});for(const t of ['pointerup','pointercancel','lostpointercapture'])$('tHorn').addEventListener(t,hornUp);$('tGear').addEventListener('click',shiftGear);$('tKneel').addEventListener('click',()=>{au();toggleKneel()});$('tRamp').addEventListener('click',()=>{au();toggleRamp()});$('tMore').addEventListener('click',()=>{au();toggleMore()});
  $('tIL').addEventListener('click',()=>setInd(-1));$('tIR').addEventListener('click',()=>setInd(1));
  for(const el of [wh,$('tGas'),$('tBrake'),cv])el.addEventListener('contextmenu',e=>e.preventDefault());
})();

/* ===== HUD layout: measured each time the screen changes, so nothing overlaps on any phone, tablet or monitor ===== */
function layHUD(){
  const hud=$('hud');if(!hud||hud.hidden)return;
  const W=innerWidth,H=innerHeight,cs=getComputedStyle(hud),pl=parseFloat(cs.paddingLeft),pr=parseFloat(cs.paddingRight),pb=parseFloat(cs.paddingBottom),M=8;
  const touch=!matchMedia('(pointer:fine)').matches||document.body.classList.contains('touchnow'),land=W>H,selling=!$('tix').hidden;
  document.body.classList.toggle('selling',selling);document.body.classList.toggle('tlay',touch);document.body.classList.toggle('tland',touch&&land);
  // place an element: sides not given are released ('auto'), except those kept for the stylesheet
  const px=(el,o,keep=[])=>{for(const k of ['left','right','top','bottom'])el.style[k]=k in o?o[k]+'px':keep.includes(k)?'':'auto'};
  const tb=document.querySelector('#hud .top').getBoundingClientRect().bottom;
  const clus=$('clus'),bot=document.querySelector('#hud .bot'),dmg=document.querySelector('#hud .dmg');
  const gps=$('gps'),msg=$('msg'),tix=$('tix');
  gps.style.display=selling?'none':'';
  if(!touch){
    const cw=W<=560?230:W<=860?280:360,clusH=cw*150/360;clus.style.width=cw+'px';clus.style.height=clusH+'px';
    if(dmg)dmg.style.display=W<=860?'none':'';
    const gw=gps.offsetWidth||212;px(gps,{right:pr,top:tb+M});
    const mw=Math.min(520,W-2*(gw+pr+M*2));msg.style.transform='';
    if(selling){msg.style.width=Math.min(520,W-pl-pr)+'px';px(msg,{bottom:pb+4},['left'])}
    else if(mw>=260){msg.style.width=mw+'px';px(msg,{top:Math.max(tb+M,H*.3)},['left'])}
    else{msg.style.width=Math.min(520,W-pl-pr)+'px';px(msg,{top:Math.max(tb+M,gps.getBoundingClientRect().bottom+M)},['left'])}
    tix.style.maxHeight=(H-tb-M*2)+'px';const th=tix.offsetHeight;
    px(tix,{bottom:Math.max(pb,Math.min(pb+clusH+12,H-tb-M-th))},['left']);
    return}
  // ---- touch screens ----
  const wheel=$('tWheel'),ped=document.querySelector('.pedals'),btns=document.querySelector('.tbtns');
  const avail=W-pl-pr;
  let k=clamp(Math.min(W,H)/(land?400:430),.72,1.15);
  if(!land&&292*k+42>avail)k=(avail-42)/292;
  k=clamp(k,.6,1.15);
  const wS=150*k,pedH=130*k,pedW=142*k,side=Math.max(wS,pedW);
  wheel.style.width=wheel.style.height=wS+'px';
  ped.style.transform='scale('+k+')';ped.style.transformOrigin='100% 100%';
  // cluster: between the wheel and the pedals in landscape, under them in portrait
  let cw=land?Math.min(clamp((H-tb)*.62*2.4,190,330),avail-2*side-40):clamp(avail-20,200,320);cw=Math.max(170,cw);
  const clusH=cw*150/360;clus.style.width=cw+'px';clus.style.height=clusH+'px';bot.style.justifyContent='center';
  if(dmg){const dw=200;dmg.style.display=land&&avail-2*side-40>=cw+dw+12?'':'none'}
  const ctlBottom=land?pb+4:pb+clusH+12;
  px(wheel,{left:pl+6,bottom:ctlBottom});px(ped,{right:pr+6,bottom:ctlBottom});
  btns.style.gridTemplateColumns=land?'repeat(4,auto)':'';
  let bk=Math.min(1,k*1.05);
  {const room=H-ctlBottom-pedH-12-(tb+M),fitTop=H-ctlBottom-Math.max(pedH,land?0:wS)-12-(tb+M);if(btns.offsetHeight*bk>room&&btns.offsetHeight*bk>fitTop)bk=Math.max(.5,Math.min(bk,fitTop/btns.offsetHeight))}
  btns.style.transform='scale('+bk+')';
  const bH=btns.offsetHeight*bk,bW=btns.offsetWidth*bk,ctlTop=H-ctlBottom-Math.max(wS,pedH);
  let bTop,bAtTop;
  if(H-ctlBottom-pedH-12-bH>=tb+M){btns.style.transformOrigin='100% 100%';px(btns,{right:pr+6,bottom:ctlBottom+pedH+12});bTop=H-(ctlBottom+pedH+12)-bH;bAtTop=false}
  else{btns.style.transformOrigin='100% 0';px(btns,{right:pr+6,bottom:H-(tb+M)-btns.offsetHeight});bTop=tb+M;bAtTop=true} // #touch is a zero-height strip at the bottom edge
  // GPS: top left, shrunk to the room above the wheel
  const gpsC=$('gpsC'),gw=land?clamp(W*.2,110,170):clamp(W*.32,104,150);
  const gText=56,roomG=H-ctlBottom-wS-tb-M*2-gText;
  const gh=clamp(Math.min(gw*.8,roomG),0,140);
  gpsC.style.width=(gw-8)+'px';gpsC.style.height=gh+'px';gpsC.style.display=gh<46?'none':'';
  gps.style.width=gw+'px';px(gps,{left:pl,top:tb+M});
  {const over=gps.getBoundingClientRect().bottom-(H-ctlBottom-wS)+M;if(over>0){const g2=gh-over;gpsC.style.height=Math.max(0,g2)+'px';gpsC.style.display=g2<46?'none':''}}
  const gR=gps.getBoundingClientRect();
  // messages: in the middle column under the bar; if it is too thin, just above the driving controls
  msg.style.transform='none';
  msg.style.maxHeight='';
  if(selling){msg.style.width=avail+'px';px(msg,{left:pl,top:tb+M});return placeTix()}
  const colL=gR.right+M,colR=(land||bAtTop)?W-pr-bW-M:W-pr-M;
  if(colR-colL>=180){msg.style.width=(colR-colL)+'px';px(msg,{left:colL,top:tb+M})}
  else{const right=bAtTop?0:bW+M,top=Math.max(gR.bottom,bAtTop?bTop+bH:0)+M;msg.style.width=(avail-right)+'px';msg.style.maxHeight=Math.max(0,ctlTop-M-top)+'px';px(msg,{left:pl,bottom:H-ctlTop+M})}
  placeTix();
  function placeTix(){tix.style.maxHeight=(H-tb-M*2-44-(land?0:clusH+12))+'px';px(tix,{bottom:land?pb:pb+clusH+12},['left'])}
}
// touchscreen laptops report a mouse as their main pointer: show the touch controls once a finger is used
addEventListener('touchstart',()=>{document.body.classList.add('touchnow');layHUD()},{once:true,passive:true});
addEventListener('resize',()=>requestAnimationFrame(layHUD));addEventListener('orientationchange',()=>setTimeout(layHUD,250));
setInterval(()=>{if(MODE==='drive')layHUD()},700);

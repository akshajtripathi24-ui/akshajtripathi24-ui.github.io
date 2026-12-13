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
      AU.eng={o1,o2,lp,eg,ew,ewg,rain:loop(2500,.4,'highpass'),skid:loop(1300,6,'bandpass'),road:loop(300,.7,'lowpass')};
    }
    if(AU.c.state==='suspended')AU.c.resume().catch(()=>{});
  }catch(e){}
}
function tone(f,dur,type,vol,slide,delay){const c=AU.c;if(!c||!PROG.sound)return;const t=c.currentTime+(delay||0),o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(f*slide,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(AU.out);o.start(t);o.stop(t+dur+.05)}
function burst(dur,vol,f,type){const c=AU.c;if(!c||!PROG.sound)return;const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime;s.buffer=AU.nb;b.type=type;b.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(b);b.connect(g);g.connect(AU.out);s.start(t,Math.random());s.stop(t+dur)}
const SFX={
  bell:()=>{tone(1568,.9,'sine',.18);tone(2093,.7,'sine',.08)},
  chime:()=>{tone(660,.18,'sine',.14);tone(990,.35,'sine',.12,1,.14)},
  buzz:()=>{tone(130,.32,'square',.07);tone(98,.32,'square',.06)},
  door:()=>{burst(.7,.25,2600,'highpass');tone(180,.25,'sine',.06,.6)},
  crash:(v)=>{burst(.6,Math.min(.6,.15+v*.05),700,'lowpass');tone(70,.4,'square',.1,.5)},
  scrape:()=>burst(.5,.18,420,'bandpass'),
  step:()=>tone(900,.05,'sine',.04),
  tick:()=>tone(1900,.02,'square',.015),
  horn:()=>{tone(311,.45,'sawtooth',.05);tone(392,.45,'sawtooth',.045)}
};
function audioFrame(){
  const e=AU.eng;if(!e)return;const t=AU.c.currentTime,live=MODE==='drive'||MODE==='menu';
  const ev=BUS.spec.fuel==='Battery',v=BUS.v;
  const f=32+v*3.4+BUS.thr*14-(v>9?14:0)-(v>14?10:0);
  e.o1.frequency.setTargetAtTime(Math.max(28,f),t,.08);e.o2.frequency.setTargetAtTime(Math.max(14,f/2),t,.08);
  e.lp.frequency.setTargetAtTime(300+BUS.thr*500+v*12,t,.1);
  e.eg.gain.setTargetAtTime(live&&!ev?.05+BUS.thr*.05:0,t,.1);
  e.ew.frequency.setTargetAtTime(140+v*42,t,.1);e.ewg.gain.setTargetAtTime(live&&ev?.012+BUS.thr*.02:0,t,.1);
  e.rain.gain.setTargetAtTime(live?ENV.rain*.06:0,t,.3);
  e.skid.gain.setTargetAtTime(live&&BUS.skid?.12:0,t,.05);
  e.road.gain.setTargetAtTime(live?Math.min(.12,v*.006)*(1+ENV.wet):0,t,.1);
}

/* ===== HUD ===== */
const hc={};
function put(id,v){if(hc[id]!==v){hc[id]=v;$(id).textContent=v}}
function say(text,cls){const box=$('msg'),d=document.createElement('div');d.textContent=text;if(cls)d.className=cls;box.appendChild(d);while(box.children.length>3)box.firstChild.remove();setTimeout(()=>d.remove(),2600)}
(function buildGauge(){
  const s=$('spdo'),NS='http://www.w3.org/2000/svg';let h='<circle cx="60" cy="60" r="56" fill="#0d1a1f" stroke="rgba(255,255,255,.15)" stroke-width="2"/>';
  for(let k=0;k<=100;k+=10){const a=(-120+k*2.4)*Math.PI/180,r1=k%20?47:43,x1=60+Math.sin(a)*r1,y1=60-Math.cos(a)*r1,x2=60+Math.sin(a)*52,y2=60-Math.cos(a)*52;
    h+='<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="#dfe7e9" stroke-width="'+(k%20?1.5:2.5)+'"/>';
    if(k%20===0)h+='<text x="'+(60+Math.sin(a)*34).toFixed(1)+'" y="'+(64-Math.cos(a)*34).toFixed(1)+'" fill="#dfe7e9" font-size="11" font-weight="800" text-anchor="middle" font-family="Overpass,sans-serif">'+k+'</text>'}
  h+='<path id="limArc" fill="none" stroke="#ff4d3d" stroke-width="4"/><text id="spdT" x="60" y="92" fill="#fff" font-size="20" font-weight="900" text-anchor="middle" font-family="Overpass,sans-serif">0</text><text x="60" y="104" fill="#9fb3b8" font-size="9" font-weight="700" text-anchor="middle" font-family="Overpass,sans-serif">km/h</text>';
  h+='<g id="needle"><path d="M58.5 60 L60 14 L61.5 60 Z" fill="#ffc53d"/></g><circle cx="60" cy="60" r="5" fill="#ffc53d"/>';
  s.innerHTML=h;void NS;
})();
function setLimitArc(lim){const a0=(-120+lim*2.4)*Math.PI/180,a1=(-120+Math.min(100,lim+50)*2.4)*Math.PI/180;
  $('limArc').setAttribute('d','M'+(60+Math.sin(a0)*52).toFixed(1)+' '+(60-Math.cos(a0)*52).toFixed(1)+' A52 52 0 0 1 '+(60+Math.sin(a1)*52).toFixed(1)+' '+(60-Math.cos(a1)*52).toFixed(1));$('hLim').textContent=lim}
let hudT=0;
function hud(dt){
  const kmh=BUS.v*3.6;$('needle').setAttribute('transform','rotate('+(-120+Math.min(104,kmh)*2.4).toFixed(1)+' 60 60)');
  hudT-=dt;if(hudT>0)return;hudT=.1;
  put('spdT',String(Math.round(kmh)));
  put('hCash',(RUN.cash<0?'−$':'$')+Math.abs(RUN.cash).toFixed(RUN.cash%1?1:0));
  put('hRiders',BUS.riders.length+'/'+BUS.spec.cap+' riders');
  put('hClock',fmtClock(RUN.clock).slice(0,-3));
  put('hGear',BUS.fdir>0?'D':'R');
  const fw=Math.max(0,BUS.fuel).toFixed(0)+'%',cw=Math.max(0,BUS.cond).toFixed(0)+'%';
  if(hc.fw!==fw){hc.fw=fw;$('hFuel').style.width=fw;$('hFuelB').classList.toggle('low',BUS.fuel<20)}
  if(hc.cw!==cw){hc.cw=cw;$('hCond').style.width=cw;$('hCondB').classList.toggle('low',BUS.cond<35)}
  put('hFuelL',BUS.spec.fuel==='Battery'?'Battery':'Fuel');
  put('hComf',Math.round(BUS.comfort)+'%');put('hOnt',RUN.timed?RUN.onTime+'/'+RUN.timed:'–');put('hFine','$'+RUN.fines);
  banner();routeLine();
}
function banner(){
  const st=nextStop();let title='Follow the road',sub='',cls='',dot='•';
  if(st){
    const hl=BUS.spec.L/2,dist=Math.max(0,Math.round(st.s-(BUS.s+hl))),need=needsStop(st),due=stopDue(st)-RUN.clock;
    dot=st.terminus?'T':String(st.idx+1);title=st.name+(st.terminus?' (end of route)':'');
    const why=st.terminus?'Terminus':st.req?'Stop requested':st.waiting.length?st.waiting.length+' waiting':'No one waiting, you may pass';
    const tt=due>=0?'due in '+fmtDur(due):'late '+fmtDur(due);
    sub=dist+' m • '+why+' • '+tt;
    const bay=inBay(st);
    if(st.state==='serving'){cls='ok';sub=RUN.cur&&RUN.cur.doneMsg?(st.terminus?'Route complete':'All aboard: close the doors ('+(isTouch?'Doors':'Space')+')'):'Riders getting off and on…'}
    else if(bay&&BUS.v<.25&&need){cls='ok';sub='Open the doors: '+(isTouch?'tap Doors':'press Space')}
    else if(bay&&need){cls='ok';sub='In the bay: brake to a stop'}
    else if(need&&dist<90&&BUS.x<LANES[3]-1.2){cls='warn';sub='Move into the right lane for the bus bay'}
    else if(need&&dist<35&&BUS.v>9){cls='warn';sub='Slow down for the stop • '+dist+' m'}
  }
  if(BUS.doorOpen&&!(st&&st.state==='serving')){cls='warn';sub='Doors are open: close them to drive'}
  put('nTitle',title);put('nSub',sub);put('nDot',dot);
  const k='next pan '+cls;if(hc.nc!==k){hc.nc=k;$('nxt').className=cls+' pan'}
}
function routeLine(){
  const el=$('line');const all=W.stops;if(!all.length)return;
  const nx=nextStop(),ni=nx?nx.idx:all[all.length-1].idx+1;
  const total=LV.stops===Infinity?null:LV.stops;
  const first=total?0:Math.max(0,ni-2),n=total||6,last=first+n-1;
  const key=first+'|'+ni+'|'+all.length+'|'+(nx&&nx.req);
  if(hc.rl!==key){hc.rl=key;
    let h='<div class="tr"></div>';
    for(let i=first;i<=last;i++){const st=all.find(o=>o.idx===i),done=st&&st.state!=='ahead'&&st.state!=='serving';
      h+='<div class="st'+(done?' done':'')+(st&&st.req&&!done?' req':'')+'" style="left:calc(6px + (100% - 12px)*'+((i-first)/(n-1)).toFixed(3)+')"></div>'}
    h+='<div class="bus" id="lBus"></div>';el.innerHTML=h;
    put('hRoute',(total?LV.name+' • stop '+Math.min(ni+1,total)+' of '+total:'Endless • stop '+(ni+1)));
  }
  const prev=all.find(o=>o.idx===ni-1),ps=prev?prev.s:0,ns=nx?nx.s:ps+1;
  const frac=clamp((BUS.s-ps)/Math.max(1,ns-ps),0,1),pos=(ni-1-first+frac)/(n-1);
  const b=$('lBus');if(b)b.style.left='calc(6px + (100% - 12px)*'+clamp(pos,0,1).toFixed(3)+')';
}

/* ===== input ===== */
const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake'};
addEventListener('keydown',e=>{
  au();const k=e.code;
  if(MODE==='drive'){
    if(KEYS[k]){INP[KEYS[k]]=1;e.preventDefault();return}
    if(e.repeat)return;
    if(k==='Space'||k==='KeyE'){toggleDoors();e.preventDefault()}
    else if(k==='KeyH'){SFX.horn();e.preventDefault()}
    else if(k==='KeyR')shiftGear();
    else if(k==='KeyC')nextCam();
    else if(k==='KeyP'||k==='Escape'){pause();e.preventDefault()}
  }else if(MODE==='pause'&&(k==='KeyP'||k==='Escape'))resume();
});
addEventListener('keyup',e=>{if(KEYS[e.code])INP[KEYS[e.code]]=0});
addEventListener('blur',()=>{for(const k in INP)if(k!=='tSteer')INP[k]=0;INP.tSteer=null;if(MODE==='drive')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&MODE==='drive')pause()});
function shiftGear(){if(BUS.v>.3){say('Stop the bus to change gear','bad');return}BUS.fdir*=-1;say(BUS.fdir>0?'Drive':'Reverse');SFX.tick()}
(function touch(){
  const wh=$('tWheel'),wg=$('tWheelG');let id=null,a0=0,rot0=0,rot=0;
  const ang=e=>{const r=wh.getBoundingClientRect();return Math.atan2(e.clientX-r.left-r.width/2,-(e.clientY-r.top-r.height/2))*180/Math.PI};
  wh.addEventListener('pointerdown',e=>{au();id=e.pointerId;a0=ang(e);rot0=rot;wh.setPointerCapture(id);e.preventDefault()});
  wh.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;let d=ang(e)-a0;if(d>180)d-=360;if(d<-180)d+=360;rot=clamp(rot0+d,-150,150);a0=ang(e);rot0=rot;INP.tSteer=rot/150});
  const up=e=>{if(e.pointerId!==id)return;id=null;rot=0;INP.tSteer=null};wh.addEventListener('pointerup',up);wh.addEventListener('pointercancel',up);
  setInterval(()=>{const shown=id===null?BUS.steer/.62*150:rot;wg.setAttribute('transform','rotate('+shown.toFixed(1)+' 50 50)')},50);
  const pedal=(el,key)=>{el.addEventListener('pointerdown',e=>{au();INP[key]=1;el.classList.add('on');el.setPointerCapture(e.pointerId);e.preventDefault()});
    for(const t of ['pointerup','pointercancel'])el.addEventListener(t,()=>{INP[key]=0;el.classList.remove('on')})};
  pedal($('tGas'),'tGas');pedal($('tBrake'),'tBrake');
  $('tDoor').addEventListener('click',()=>{au();toggleDoors()});$('tHorn').addEventListener('click',()=>{au();SFX.horn()});$('tGear').addEventListener('click',shiftGear);
  for(const el of [wh,$('tGas'),$('tBrake'),cv])el.addEventListener('contextmenu',e=>e.preventDefault());
})();

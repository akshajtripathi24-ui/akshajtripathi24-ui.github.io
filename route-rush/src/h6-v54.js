/* ===================== v5.4: screens and settings ===================== */
// ---- GPS zoom and the big route map in the pause screen ----
gps.scale=PROG.gpsZ||.8;
function gpsZoom(d){gps.scale=clamp(Math.round((gps.scale+d)*10)/10,.4,1.8);PROG.gpsZ=gps.scale;saveProg();gps.t=0;say('Map zoom '+Math.round(gps.scale/.8*100)+'%')}
$('gZin').onclick=()=>gpsZoom(.2);$('gZout').onclick=()=>gpsZoom(-.2);
function bigMap(){const c=$('pMap');if(!c)return;const sv={c:gps.c,g:gps.g,scale:gps.scale,t:gps.t};const r=c.getBoundingClientRect();c.width=Math.round((r.width||600)*Math.min(2,devicePixelRatio||1));c.height=Math.round((r.height||300)*Math.min(2,devicePixelRatio||1));
  gps.c=c;gps.g=c.getContext('2d');gps.scale=.22*c.width/600*2.2;gps.t=0;try{gpsFrame(1)}finally{Object.assign(gps,sv)}}
{const pz=pauseSum;pauseSum=function(){pz();requestAnimationFrame(bigMap)}}

// ---- display: colour-blind mode, text size, left-handed, FPS ----
function applyV54(){const b=document.body;b.classList.toggle('cb',!!PROG.cb);b.classList.toggle('lefty',!!PROG.lefty);document.documentElement.style.setProperty('--ts',PROG.ts||1);
  $('fps').hidden=!PROG.fps;wakeSync()}
function cbStep(){if(!PROG.cb||!BUS.leg)return;for(const L of W.legs)for(const I of L.inters)if(!I.cb){I.cb=1;for(const m of [I.mats[2],I.cm[2]]){m.color.set('#003a5a');m.emissive.set('#16c8ff')}}}
const FPS={n:0,t:0};function fpsFrame(dt){if(!PROG.fps)return;FPS.n++;FPS.t+=dt;if(FPS.t>=.5){$('fps').textContent=Math.round(FPS.n/FPS.t)+' fps';FPS.n=0;FPS.t=0}}

// ---- tilt steering ----
let tiltOn=false;
function tiltHandler(e){if(!PROG.tilt||MODE!=='drive')return;const land=Math.abs(window.orientation||screen.orientation&&screen.orientation.angle||0)===90;
  let a=land?(e.beta||0)*((screen.orientation&&screen.orientation.angle===270)||window.orientation===-90?-1:1):(e.gamma||0);INP.tSteer=clamp(a/28*(PROG.steer||1),-1,1);INP.tiltT=.4}
function tiltSet(on){PROG.tilt=on;saveProg();if(on&&!tiltOn){const go=()=>{addEventListener('deviceorientation',tiltHandler);tiltOn=true};
  if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission)DeviceOrientationEvent.requestPermission().then(r=>{if(r==='granted')go();else{PROG.tilt=false;saveProg();render54()}}).catch(()=>{});else go()}
  if(!on)INP.tSteer=null}

// ---- gamepad ----
const PAD={prev:[],said:false};
function padStep(dt){const gp=navigator.getGamepads?[...navigator.getGamepads()].find(g=>g&&g.connected):null;if(!gp)return;
  if(!PAD.said){PAD.said=true;say('Game controller connected','good')}
  const b=i=>gp.buttons[i]?gp.buttons[i].value:0,press=i=>b(i)>.5&&!(PAD.prev[i]>.5),key=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,key:code}));
  if(MODE==='drive'){const ax=gp.axes[0]||0;if(Math.abs(ax)>.12){INP.tSteer=clamp(ax*1.15,-1,1);PAD.steer=true}else if(PAD.steer){INP.tSteer=null;PAD.steer=false}
    INP.gas=Math.max(b(7),(gp.axes[1]||0)<-.4?1:0);INP.brake=Math.max(b(6),(gp.axes[1]||0)>.4?1:0);PAD.drive=true;
    if(press(0))key('Space');if(press(1)){hornDown();PAD.horn=true}if(!(b(1)>.5)&&PAD.horn){hornUp();PAD.horn=false}if(press(2))key('KeyK');if(press(3))key('KeyC');
    if(press(4))key('KeyQ');if(press(5))key('KeyE');if(press(9))key('KeyP');if(press(12))key('KeyI');if(press(13))key('KeyZ');if(press(14))key('KeyR');if(press(15))key('KeyL');
    if(RUN.tix&&!RUN.tix.change&&press(8)){const k=RUN.tix.want;sellTicket(k)}}
  else{if(PAD.drive){INP.gas=INP.brake=0;PAD.drive=false}if(MODE==='pause'&&press(9))resume()}
  PAD.prev=gp.buttons.map(x=>x.value)}
addEventListener('gamepadconnected',()=>{PAD.said=false});

// ---- remapping keys ----
const ACTIONS=[['KeyW','Gas'],['KeyS','Brake'],['KeyA','Steer left'],['KeyD','Steer right'],['Space','Doors'],['KeyK','Kneel'],['KeyH','Horn'],['KeyQ','Left indicator'],['KeyE','Right indicator'],['KeyC','Camera'],['KeyI','Engine'],['KeyZ','Parking brake'],['KeyL','Saloon lights'],['KeyN','Headlights'],['KeyP','Pause']];
let remapWait=null;
addEventListener('keydown',e=>{
  if(remapWait){e.preventDefault();e.stopImmediatePropagation();if(e.code!=='Escape'){const km=PROG.keys||(PROG.keys={});for(const k in km)if(km[k]===remapWait)delete km[k];if(e.code!==remapWait)km[e.code]=remapWait;saveProg()}remapWait=null;renderKeys();return}
  const km=PROG.keys;if(!km||!km[e.code]||e.synthetic)return;e.preventDefault();e.stopImmediatePropagation();const ev=new KeyboardEvent('keydown',{code:km[e.code],key:km[e.code],repeat:e.repeat});ev.synthetic=true;window.dispatchEvent(ev)},true);
addEventListener('keyup',e=>{const km=PROG.keys;if(!km||!km[e.code]||e.synthetic)return;e.preventDefault();e.stopImmediatePropagation();const ev=new KeyboardEvent('keyup',{code:km[e.code],key:km[e.code]});ev.synthetic=true;window.dispatchEvent(ev)},true);
function keyName(c){return c.replace(/^Key|^Digit/,'').replace('Space','Space').replace('Arrow','')}
function renderKeys(){const km=PROG.keys||{},rev={};for(const k in km)rev[km[k]]=k;
  $('sKeys').innerHTML=ACTIONS.map(a=>'<button type="button" data-a="'+a[0]+'" class="'+(remapWait===a[0]?'wait':'')+'"><span>'+a[1]+'</span><kbd>'+(remapWait===a[0]?'Press a key…':escH(keyName(rev[a[0]]||a[0]))+(rev[a[0]]?' ('+keyName(a[0])+')':''))+'</kbd></button>').join('');
  for(const b of $('sKeys').querySelectorAll('button'))b.onclick=()=>{remapWait=b.dataset.a;renderKeys()}}
$('sKeysReset').onclick=()=>{PROG.keys={};saveProg();renderKeys()};

// ---- sound: volume mixer and the cab radio ----
const MIX={eng:null,radio:null};
{const a0=au;au=function(){a0.apply(this,arguments);if(AU.c&&!MIX.eng){const c=AU.c;MIX.eng=c.createGain();MIX.eng.connect(AU.out);MIX.radio=c.createGain();MIX.radio.connect(AU.out);
  for(const n of [AU.eng.eg,AU.eng.ewg,AU.eng.rain,AU.eng.skid,AU.eng.road,AU.eng.wind]){try{n.disconnect();n.connect(MIX.eng)}catch(e){}}volApply()}}}
function volApply(){if(!AU.c)return;const v=PROG.vol||{};if(AU.out)AU.out.gain.value=PROG.sound?(v.master??1):0;if(MIX.eng)MIX.eng.gain.value=v.eng??1;if(MIX.radio)MIX.radio.gain.value=(v.radio??.7)*.5}
{const ss=setSound;setSound=function(){ss();volApply()}}
const CABR={on:false,next:0,step:0,timer:null,st:0};
const STATIONS=[{n:'Route FM',bpm:96,prog:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],root:57,wave:'triangle'},{n:'Night Jazz',bpm:78,prog:[[2,5,9,12],[7,11,14,17],[0,4,7,11],[9,12,16,19]],root:50,wave:'sine'},{n:'Drive Beats',bpm:118,prog:[[0,3,7],[8,12,15],[3,7,10],[10,14,17]],root:52,wave:'sawtooth'}];
function mtof(m){return 440*Math.pow(2,(m-69)/12)}
function radioNote(f,t,d,type,vol){const c=AU.c,o=c.createOscillator(),g=c.createGain(),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(lp);lp.connect(g);g.connect(MIX.radio);o.start(t);o.stop(t+d+.05)}
function radioTick(){if(!CABR.on||!AU.c||!MIX.radio)return;const c=AU.c,S=STATIONS[CABR.st],beat=60/S.bpm;
  if(CABR.next<c.currentTime)CABR.next=c.currentTime+.05;
  while(CABR.next<c.currentTime+.4){const t=CABR.next,i=CABR.step,ch=S.prog[(i>>3)%S.prog.length];
    if(i%8===0)for(const n of ch)radioNote(mtof(S.root+n),t,beat*7.5,S.wave,.035);
    if(i%2===0)radioNote(mtof(S.root-12+ch[0]),t,beat*.9,'sine',.09);
    if(i%4===1||i%8===6)radioNote(mtof(S.root+12+ch[(i>>1)%ch.length]),t,beat*.45,'square',.018);
    {const s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=AU.nb;f.type='highpass';f.frequency.value=7000;g.gain.setValueAtTime(i%2?.02:.035,t);g.gain.exponentialRampToValueAtTime(.0001,t+.05);s.connect(f);f.connect(g);g.connect(MIX.radio);s.start(t,Math.random());s.stop(t+.06)}
    CABR.next+=beat/2;CABR.step++}}
function radioToggle(){au();if(!CABR.on){CABR.on=true;CABR.next=0;say('📻 '+STATIONS[CABR.st].n+' ('+kh(',','More → Radio')+' to change)');CABR.timer=setInterval(radioTick,120)}
  else if(CABR.st<STATIONS.length-1){CABR.st++;CABR.step=0;say('📻 '+STATIONS[CABR.st].n)}else{CABR.on=false;CABR.st=0;clearInterval(CABR.timer);say('Radio off')}$('mRadio')&&$('mRadio').classList.toggle('on',CABR.on)}
function radioOff(){if(CABR.on){CABR.on=false;CABR.st=0;clearInterval(CABR.timer)}}

// ---- subtitles and hints ----
{const sp=speak;speak=function(text){sp(text);if(PROG.subs){const s=$('subs');s.textContent=text;s.hidden=false;clearTimeout(s._t);s._t=setTimeout(()=>s.hidden=true,3800)}}}
{const s0=say;say=function(text,cls){if(PROG.hints===false&&!cls&&/\((?:[^)]*)\)\s*$|^Tip|Press |press |Tap |tap /.test(text))return;return s0(text,cls)}}

// ---- keep the screen awake while driving ----
let wakeL=null;
function wakeSync(){const want=PROG.wake!==false&&(MODE==='drive'||MODE==='pause')&&document.visibilityState==='visible';
  if(want&&!wakeL&&navigator.wakeLock)navigator.wakeLock.request('screen').then(l=>{wakeL=l;l.addEventListener('release',()=>{wakeL=null})}).catch(()=>{});
  if(!want&&wakeL){wakeL.release().catch(()=>{});wakeL=null}}
document.addEventListener('visibilitychange',wakeSync);

// ---- progress: export, import and reset ----
$('sExport').onclick=()=>{let framed=false;try{framed=window.top!==window}catch(e){framed=true}if(framed&&!/github\.io$/.test(location.hostname)){$('sProgMsg').textContent='Saving to a file is not allowed in this preview. Open the game at akshajtripathi24-ui.github.io/route-rush to save your progress.';return}const blob=new Blob([JSON.stringify({game:'route-rush',v:VERSION,prog:PROG},null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='route-rush-progress.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};
$('sImport').onclick=()=>$('sImportF').click();
$('sImportF').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{let d;try{d=JSON.parse(t)}catch(x){}
  if(!d||d.game!=='route-rush'||!d.prog||typeof d.prog!=='object'||typeof d.prog.stars!=='object'){$('sProgMsg').textContent='That file is not a Route Rush progress file.';return}
  localStorage.setItem('routerush4',JSON.stringify(d.prog));localStorage.removeItem('routerush4run');$('sProgMsg').textContent='Progress loaded. Restarting…';setTimeout(()=>location.reload(),600)})};
$('sReset').onclick=()=>{const b=$('sReset');if(!b.dataset.ask){b.dataset.ask=1;b.textContent='Tap again to erase everything';b.classList.add('danger');$('sProgMsg').textContent='This erases your stars, buses, money and settings. It cannot be undone.';setTimeout(()=>{delete b.dataset.ask;b.textContent='Reset progress';b.classList.remove('danger')},5000);return}
  localStorage.removeItem('routerush4');localStorage.removeItem('routerush4run');location.reload()};

// ---- settings screen ----
function render54(){const seg=(id,cur)=>{for(const b of $(id).querySelectorAll('button'))b.classList.toggle('sel',b.dataset.v===cur)};
  seg('sCb',PROG.cb?'on':'off');seg('sTs',String(PROG.ts||1));seg('sHand',PROG.lefty?'left':'right');seg('sTilt',PROG.tilt?'on':'off');seg('sSubs',PROG.subs?'on':'off');seg('sHints',PROG.hints===false?'off':'on');seg('sWake',PROG.wake===false?'off':'on');seg('sFps',PROG.fps?'on':'off');
  $('sTiltRow').hidden=!isTouch;$('sWakeRow').hidden=!navigator.wakeLock;const v=PROG.vol||{};$('vMaster').value=v.master??1;$('vEng').value=v.eng??1;$('vRadio').value=v.radio??.7;renderKeys()}
const segH=(id,fn)=>{for(const b of $(id).querySelectorAll('button'))b.onclick=()=>{fn(b.dataset.v);saveProg();applyV54();render54()}};
segH('sCb',v=>{PROG.cb=v==='on';for(const L of W.legs)for(const I of L.inters)I.cb=0});segH('sTs',v=>PROG.ts=+v);segH('sHand',v=>{PROG.lefty=v==='left';layHUD()});segH('sTilt',v=>tiltSet(v==='on'));
segH('sSubs',v=>PROG.subs=v==='on');segH('sHints',v=>PROG.hints=v==='on');segH('sWake',v=>PROG.wake=v==='on');segH('sFps',v=>PROG.fps=v==='on');
for(const [id,k] of [['vMaster','master'],['vEng','eng'],['vRadio','radio']])$(id).oninput=e=>{(PROG.vol||(PROG.vol={}))[k]=+e.target.value;saveProg();volApply()};
{const os=openSettings;openSettings=function(){os();render54()}}$('mSet').onclick=openSettings;

// ---- cameras: cinematic, wheel and side ----
queueMicrotask(()=>CAMS.push('Cinematic camera','Wheel camera','Side camera'));
nextCam=function(){camMode=(camMode+1)%CAMS.length;PROG.cam=camMode;saveProg();say(CAMS[camMode]+(camMode===2&&BUS.spec.decks===2?' (top deck)':'')+(camMode<4?' • drag to look around':''));snapCam=true;resetView();CIN.spot=null};
$('bCam').onclick=nextCam;
const CIN={spot:null,t:0};
{const cf=cameraFrame;cameraFrame=function(dt){cf(dt);if(!(MODE==='drive'||MODE==='pause')||camMode<4||!BUS.leg)return;
  const S=BUS.spec,fx=-Math.sin(BUS.ry),fz=-Math.cos(BUS.ry),rx=Math.cos(BUS.ry),rz=-Math.sin(BUS.ry);
  if(camMode===4){const d=CIN.spot?Math.hypot(CIN.spot.x-BUS.wx,CIN.spot.z-BUS.wz):1e9,behind=CIN.spot?((CIN.spot.x-BUS.wx)*fx+(CIN.spot.z-BUS.wz)*fz)<-25:true;
    if(!CIN.spot||d>70||behind){const ahead=rnd(30,55),side=pick([-1,1])*rnd(7.5,10.5);CIN.spot={x:BUS.wx+fx*ahead+rx*side,z:BUS.wz+fz*ahead+rz*side,y:rnd(1.2,3.4)}}
    cam.position.set(CIN.spot.x,CIN.spot.y,CIN.spot.z);cam.lookAt(BUS.wx,S.H*.45,BUS.wz);const f=clamp(26+Math.hypot(CIN.spot.x-BUS.wx,CIN.spot.z-BUS.wz)*-.15+30*0,16,40);if(Math.abs(cam.fov-f)>.5){cam.fov=f;cam.updateProjectionMatrix()}}
  else if(camMode===5){const fz0=S.L/2-(S.fo||2.4);cam.position.set(BUS.wx+fx*fz0+rx*(S.Wd/2+.25),.55,BUS.wz+fz*fz0+rz*(S.Wd/2+.25));cam.lookAt(cam.position.x+fx*20,.4,cam.position.z+fz*20);if(cam.fov!==75){cam.fov=75;cam.updateProjectionMatrix()}}
  else{const fz0=S.L/2-.6;cam.position.set(BUS.wx+fx*fz0+rx*(S.Wd/2+.45),S.H*.55,BUS.wz+fz*fz0+rz*(S.Wd/2+.45));cam.lookAt(cam.position.x-fx*20+rx*.8,S.H*.3,cam.position.z-fz*20+rz*.8);if(cam.fov!==55){cam.fov=55;cam.updateProjectionMatrix()}}
  sky.position.copy(cam.position)}}

// ---- the driving lesson ----
const TUT=[{t:()=>'Start the engine: '+kh('I','tap Start engine'),ok:()=>BUS.engOn},{t:()=>'Release the parking brake: '+kh('Z','tap the button'),ok:()=>!BUS.pbrake},
  {t:()=>'Gently drive off: '+kh('↑ or W','hold Gas'),ok:()=>BUS.v>3},{t:()=>'Follow the blue line on the map. Signal with '+kh('Q / E','◀ ▶')+' before you turn',ok:()=>RUN.km>.12},
  {t:()=>'Pull into the yellow bay at the first stop, stop, then open the doors: '+kh('Space','tap Doors'),ok:()=>BUS.doorOpen&&!!RUN.cur},
  {t:()=>'Sell each rider the ticket they ask for: '+kh('1 to 6','tap the ticket'),ok:()=>RUN.tickets>=1||(RUN.cur&&RUN.cur.doneMsg)},
  {t:()=>'When everyone is aboard, close the doors: '+kh('Space','tap Doors'),ok:()=>!BUS.doorOpen&&RUN.served>=1},
  {t:()=>'Well done! Drive on to the terminus to finish the lesson',ok:()=>false}];
function lessonLevel(){const b=LEVELS[0];return Object.assign({},b,{id:998,name:'Driving lesson',route:'L',stops:3,traffic:.12,works:0,parked:.1,lesson:true,hour:11,w:{rain:0},rain:0,snow:0,fog:0,cycle:false,daily:false})}
{const lb=lvById;lvById=function(id){return id===998?lessonLevel():lb(id)}}
function tutStep(){const el=$('tut');if(!LV.lesson||MODE!=='drive'){el.hidden=true;return}el.hidden=false;let i=Math.max(0,RUN.tutI||0);while(i<TUT.length-1&&TUT[i].ok())i++;
  if(i!==RUN.tutI){RUN.tutI=i;el.innerHTML='<b>Lesson '+(i+1)+' of '+TUT.length+'</b><span>'+TUT[i].t()+'</span>';if(i)SFX.chime()}}
$('mLesson').onclick=()=>startLevel(lessonLevel(),null,1);

// ---- hooks ----
function step54(dt){tutStep();cbStep();if(INP.tiltT>0){INP.tiltT-=dt;if(INP.tiltT<=0&&PROG.tilt)INP.tSteer=null}}
function frame54(dt){padStep(dt);fpsFrame(dt);if(MODE!=='drive'&&MODE!=='pause'&&CABR.on)radioOff()}
addEventListener('keydown',e=>{if(MODE!=='drive')return;if(e.code==='Minus')gpsZoom(-.2);else if(e.code==='Equal')gpsZoom(.2);else if(e.code==='Comma')radioToggle()});
{const sl=startLevel;startLevel=function(){sl.apply(this,arguments);RUN.tutI=-1;wakeSync()}}
{const sh=show;show=function(id){sh(id);wakeSync()}}
queueMicrotask(applyV54);
// ---- install as an app (works offline after the first visit) ----
if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
let installEv=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e;$('mInstall').hidden=false});
$('mInstall').onclick=()=>{if(installEv){installEv.prompt();installEv.userChoice.finally(()=>{installEv=null;$('mInstall').hidden=true})}};
$('mRadio').onclick=radioToggle;
// left-handed touch layout: mirror what layHUD placed
{const lh=layHUD;layHUD=function(){const r=lh.apply(this,arguments);if(PROG.lefty&&document.body.classList.contains('touchnow')||PROG.lefty&&isTouch){
  for(const el of [$('tWheel'),document.querySelector('.pedals'),document.querySelector('.tbtns'),$('gps'),$('msg')]){if(!el)continue;const l=el.style.left,rr=el.style.right;el.style.left=rr||'auto';el.style.right=l||'auto';
    const o=el.style.transformOrigin;if(o)el.style.transformOrigin=o.replace(/^100%/,'X').replace(/^0%?(?= )/,'100%').replace(/^X/,'0%')}}return r}}

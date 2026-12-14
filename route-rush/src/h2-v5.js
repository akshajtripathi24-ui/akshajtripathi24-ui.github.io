/* ===================== v5.0: driving and the bus ===================== */
// ---- wear, dirt and mileage, kept for each bus ----
function wear(id){const W=PROG.wear&&typeof PROG.wear==='object'?PROG.wear:(PROG.wear={});id=id||BUS.spec.id;return W[id]||(W[id]={brakes:100,tyres:100,dirt:0,km:0,shifts:0})}
function brakeK(){return MODE==='drive'&&wear().brakes<40?.78:1}
function tyreK(){return MODE==='drive'&&wear().tyres<35?.9:1}
function wearStep(dt){const w=wear(),v=BUS.v,km=v*dt/1000;
  w.brakes=Math.max(0,w.brakes-BUS.brk*v*dt*.0022*(BUS.ret?.6:1));w.tyres=Math.max(0,w.tyres-km*.35-(BUS.skid||BUS.skidB?dt*.15:0));
  w.dirt=Math.min(100,w.dirt+km*(1.2+ENV.wet*4+(ENV.snow?3:0)));w.km+=km;
  if(w.brakes<40&&!RUN.wBrakeSaid){RUN.wBrakeSaid=1;say('Brakes worn ('+Math.round(w.brakes)+'%): service them in the garage','bad')}
  if(w.tyres<35&&!RUN.wTyreSaid){RUN.wTyreSaid=1;say('Tyres worn ('+Math.round(w.tyres)+'%): less grip. New tyres in the garage','bad')}}
const _dirtC=new T.Color('#5b4a36');
function applyDirt(){const m=BUS.model;if(!m||!m.pm)return;const pm=m.pm;if(!pm.userData.base)pm.userData.base=pm.color.clone();
  const d=MODE==='garage'?wear(garSel).dirt:wear().dirt;pm.color.copy(pm.userData.base).lerp(_dirtC,d/100*.5);pm.clearcoat=.75*(1-d/120)}
function renderCare(spec){const w=wear(spec.id),bank=PROG.bank||0,row=(n,v,cost,k,lab)=>'<div class="care"><span>'+n+'</span><div class="bar"><i style="width:'+Math.round(v)+'%;background:'+(v<40?'#ff5a3c':v<70?'#ffc53d':'#2adf6a')+'"></i></div><em>'+Math.round(v)+'%</em><button type="button" data-k="'+k+'"'+(v>=99.5||bank<cost?' disabled':'')+'>'+lab+' $'+cost+'</button></div>';
  $('gCare').innerHTML='<h3 class="uph">Maintenance <span>'+w.km.toFixed(1)+' km on the clock • '+(w.shifts||0)+' shifts</span></h3>'+row('Brakes',w.brakes,40,'brakes','Service')+row('Tyres',w.tyres,60,'tyres','New tyres')+row('Clean',100-w.dirt,10,'dirt','Wash');
  for(const b of $('gCare').querySelectorAll('button'))b.onclick=()=>{const k=b.dataset.k,c={brakes:40,tyres:60,dirt:10}[k];if((PROG.bank||0)<c)return;PROG.bank-=c;if(k==='dirt'){w.dirt=0;burst(1.6,.12,1400,'bandpass')}else w[k]=100;saveProg();SFX.chime();applyDirt();renderUpgrades();renderCare(spec)}}

// ---- manual gearbox ----
const GT=[0,4.5,8,12,16.5,99],GF=[0,1.25,1.12,1,.92,.85];
function gearK(){if(!PROG.manual||BUS.fdir<0)return 1;const g=BUS.mg||1,v=BUS.v;
  if(v>GT[g]*1.04){if(!(RUN.shiftCd>0)&&g<5){RUN.shiftCd=4;say('Change up ('+kh('] or Page Up','Gear +')+')')}return 0}
  if(g>1&&v<GT[g-1]*.45)return .32;return GF[g]}
function shiftM(d){if(MODE!=='drive'||!PROG.manual)return;BUS.mg=clamp((BUS.mg||1)+d,1,5);tone(600+BUS.mg*60,.05,'square',.02);burst(.12,.06,500,'bandpass')}
function gearStep(dt){RUN.shiftCd=(RUN.shiftCd||0)-dt;if(!PROG.manual||BUS.engOn===false||BUS.idleOff)return;
  if(BUS.fdir>0){const g=BUS.mg||1;BUS.gear=g;BUS.rpm=lerp(BUS.rpm,700+clamp(BUS.v/GT[g],0,1.06)*2300*(g===5?.8:1),Math.min(1,dt*8))}}

// ---- cruise control, retarder, stop-start, temperature ----
function toggleCruise(){if(MODE!=='drive')return;if(BUS.cruise){BUS.cruise=0;say('Cruise control off')}else if(BUS.v>3&&BUS.fdir>0){BUS.cruise=BUS.v;say('Cruise control: '+spd(BUS.v)+' '+spdU())}else say('Drive faster than '+spd(3)+' '+spdU()+' to set cruise control');SFX.tick()}
function cycleRet(){if(MODE!=='drive')return;BUS.ret=((BUS.ret|0)+1)%4;SFX.tick();say(BUS.ret?'Retarder stage '+BUS.ret:'Retarder off')}
function cruiseGas(gas){
  if(!BUS.cruise)return gas;
  if(Math.max(INP.brake,INP.tBrake)>0||BUS.doorOpen||BUS.fdir<0){BUS.cruise=0;say('Cruise control off');return gas}
  return Math.max(gas,clamp((BUS.cruise-BUS.v)*.9+.15,0,1))}
function heatK(){return BUS.temp>.92?.6:1}
function tempStep(dt){
  const hot=ENV.snow?-.4:clamp((ENV.hour-10)/8,0,1)*(1-ENV.rain)*.5;
  const target=BUS.engOn===false||BUS.idleOff?.15:.42+BUS.thr*.42*(1-Math.min(1,BUS.v/14))+hot*.25-(BUS.v>8?.08:0)+(BUS.cond<35?.15:0);
  BUS.temp=clamp((BUS.temp||.35)+(target-(BUS.temp||.35))*dt*.04,0,1);
  if(BUS.temp>.92&&!(RUN.hotCd>0)){RUN.hotCd=40;say('Engine overheating! Ease off the gas and let it cool','bad');SFX.buzz()}RUN.hotCd=(RUN.hotCd||0)-dt}
function idleStep(dt){
  if(ELEC()||BUS.engOn===false){BUS.idleOff=false;return}
  if(BUS.v<.05&&BUS.doorOpen&&!BUS.thr){RUN.idleT+=dt;if(RUN.idleT>4&&!BUS.idleOff){BUS.idleOff=true;if(!RUN.idleSaid){RUN.idleSaid=1;say('Stop-start: the engine pauses at stops to save fuel')}}}
  else{RUN.idleT=0;if(BUS.idleOff){BUS.idleOff=false;burst(.4,.16,200,'lowpass');tone(52,.5,'sawtooth',.04,1.4)}}
  if(BUS.idleOff)BUS.rpm=lerp(BUS.rpm,0,Math.min(1,dt*4))}

// ---- horn: a tap or a long blast ----
const HORN={o:null,g:null,t:0};
function hornDown(){if(MODE!=='drive'||!AU.c||!PROG.sound||HORN.o)return;const c=AU.c,g=c.createGain();g.gain.value=0;g.gain.setTargetAtTime(.05,c.currentTime,.01);g.connect(AU.out);
  const o=hornFreqs().map(f=>{const x=c.createOscillator();x.type='sawtooth';x.frequency.value=f;x.connect(g);x.start();return x});HORN.o=o;HORN.g=g;HORN.t=performance.now()}
function hornUp(){if(!HORN.o)return;const c=AU.c,o=HORN.o,g=HORN.g,held=performance.now()-HORN.t,end=c.currentTime+Math.max(0,.18-held/1000);g.gain.setTargetAtTime(0,end,.03);for(const x of o)x.stop(end+.2);HORN.o=null;
  if(held>800&&MODE==='drive'&&BUS.riders.length&&!(RUN.hornCd>0)){RUN.hornCd=20;say('Riders: "Was that really necessary?"')}}

// ---- headlight flash ----
function flashHead(){if(MODE!=='drive')return;RUN.flashT=.6;SFX.tick();
  const A=(BUS.leg&&BUS.leg.agents||[]).find(a=>a.lane>=2&&a.s>BUS.s&&a.s-BUS.s<35&&a.v<1&&!a.parked&&a.kind!=='works');if(A){A.wait=0;A.v0=Math.max(A.v0,9)}}
function flashFrame(dt){if(!(RUN.flashT>0)||!BUS.model)return;RUN.flashT-=dt;const on=RUN.flashT>.4||(RUN.flashT<.2&&RUN.flashT>0);for(const b of BUS.model.beams)b.intensity=on?6:[0,2.2,4.2][BUS.head|0]}

// ---- wipers and the demister ----
function cycleWip(){if(MODE!=='drive')return;BUS.wip=((BUS.wip===undefined?3:BUS.wip)+1)%4;SFX.tick();say('Wipers: '+['off','slow','fast','automatic'][BUS.wip])}
function toggleDemist(){if(MODE!=='drive')return;BUS.demist=!BUS.demist;SFX.tick();burst(.8,.06,900,'bandpass');say(BUS.demist?'Demister on':'Demister off')}
function glassStep(dt){
  const cold=ENV.snow?1:ENV.rain>.3?.6:ENV.hour<7||ENV.hour>20?.35:0;
  BUS.mist=clamp((BUS.mist||0)+(BUS.demist?-dt*.2:cold*dt*.006*(1+BUS.riders.length/20)),0,.65);
  if(BUS.mist>.3&&!RUN.mistSaid){RUN.mistSaid=1;say('The windscreen is misting up: demister ('+kh('M','More → Demister')+')','warn')}
  if(BUS.mist<.1)RUN.mistSaid=0}
function glassFrame(){const cab=(MODE==='drive'||MODE==='pause')&&camMode===1&&!PHOTO.on;
  const wm=BUS.wip===undefined?3:BUS.wip,wetGlass=cab&&ENV.rain>.2&&wm===0?Math.min(1,ENV.rain):0;
  mput('mist',cab?Math.round((BUS.mist||0)*20)/20:0,v=>$('mist').style.opacity=v);
  mput('wetg',wetGlass?1:0,v=>$('wetGlass').classList.toggle('on',!!v))}

// ---- destination sign ----
function setSignTex(){const m=BUS.model;if(!m||!m.led)return;const on=BUS.sign!==false;
  if(m.led.map)m.led.map.dispose();m.led.map=on?ledTex(LV.cycle?'CITY CIRCULAR':LV.name.toUpperCase(),LV.cycle?'99':LV.route):ledTex('NOT IN SERVICE','');m.led.needsUpdate=true}
function setSign(){if(MODE!=='drive')return;BUS.sign=!BUS.sign;setSignTex();SFX.tick();say(BUS.sign?'Destination sign: '+(LV.cycle?'99 City Circular':LV.route+' '+LV.name):'Destination sign: Not in service')}
function signStep(){const c=RUN.cur;if(!c||BUS.sign||RUN.signSaid[c.idx])return;if(c.waiting.length){RUN.signSaid[c.idx]=1;BUS.comfort=Math.max(0,BUS.comfort-3);RUN.signBad=(RUN.signBad||0)+1;say('Riders: "Is this the '+(LV.cycle?'99':LV.route)+'? Your sign says Not in service!" ('+kh('Enter','More → Sign')+')','bad')}}

// ---- refuelling at the depot in endless shifts ----
function depotStep(){const c=RUN.cur;if(!c||c.fuelled||c.name!=='Depot (refuel)'||!BUS.doorOpen)return;c.fuelled=1;
  const need=100-BUS.fuel,cost=Math.round(need*.25*100)/100;BUS.fuel=100;RUN.cash-=cost;say((ELEC()?'Recharged':'Refuelled')+' at the depot: −$'+cost.toFixed(2),'good');burst(1.2,.1,700,'bandpass')}

// ---- reversing camera, drawn in a corner of the screen ----
const RCAM=new T.PerspectiveCamera(70,1.4,.2,300);
function rearCamRender(){
  const show=MODE==='drive'&&BUS.fdir<0&&BUS.model&&!PHOTO.on;mput('rcam',!!show,v=>$('rcamL').hidden=!v);if(!show)return;
  const S=BUS.spec,back=S.L/2+(S.artic?S.artic+.9:0)+.1,ry=S.artic?BUS.rry:BUS.ry,cx=S.artic?BUS.rwx:BUS.wx,cz=S.artic?BUS.rwz:BUS.wz;
  RCAM.position.set(cx+Math.sin(ry)*back,S.H-.5,cz+Math.cos(ry)*back);RCAM.lookAt(cx+Math.sin(ry)*(back+12),0,cz+Math.cos(ry)*(back+12));
  const W2=innerWidth,H2=innerHeight,w=Math.round(Math.min(300,W2*.34)),h=Math.round(w/1.4),x=Math.round((W2-w)/2),y=Math.round(H2*.36);
  RCAM.aspect=w/h;RCAM.updateProjectionMatrix();
  const el=$('rcamL');el.style.left=x+'px';el.style.top=(H2-y-h)+'px';el.style.width=w+'px';el.style.height=h+'px';
  const sa=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;rain.visible=snow.visible=false;
  R.setScissorTest(true);R.setScissor(x,y,w,h);R.setViewport(x,y,w,h);R.clearDepth();R.render(scene,RCAM);R.setScissorTest(false);R.setViewport(0,0,W2,H2);R.shadowMap.autoUpdate=sa}

// ---- tachograph: breaks on long shifts ----
function breakStep(dt){
  if(BUS.v>1)RUN.driveT+=dt;
  if(!RUN.breakDue&&RUN.driveT>1200){RUN.breakDue=true;RUN.breakCd=300;say('Tachograph: you have driven 20 minutes. Take a break at the next stop','warn')}
  if(RUN.breakDue){
    if(BUS.doorOpen&&BUS.v<.1){RUN.breakT+=dt;if(RUN.breakT>=20){RUN.breakDue=false;RUN.driveT=0;RUN.breakT=0;BUS.comfort=Math.min(100,BUS.comfort+5);say('Break taken. Back on the road!','good')}else if(!RUN.breakSaid){RUN.breakSaid=1;say('Taking a break: keep the bus stopped for 20 seconds')}}
    else{RUN.breakT=0;RUN.breakSaid=0;RUN.breakCd-=dt;if(RUN.breakCd<=0){RUN.breakCd=300;fine(25,'Driving hours exceeded')}}}}

// ---- cluster: temperature bar and status line ----
function clusExtra(){return '<text x="18" y="16" class="du" text-anchor="start">TEMP</text><rect x="46" y="9" width="62" height="8" rx="3" fill="#1b2328"/><rect id="tmpB" x="46" y="9" width="20" height="8" rx="3" fill="#2adf6a"/>'+
  '<text id="stLine" x="346" y="20" class="du" text-anchor="end"></text>'}
function hud5(){
  const t=BUS.temp||0;mput('tmp',Math.round(t*40),v=>{const b=$('tmpB');if(!b)return;b.setAttribute('width',(62*v/40).toFixed(1));b.setAttribute('fill',v>36?'#ff4033':v>30?'#ffb000':'#2adf6a')});
  const parts=[];if(BUS.cruise)parts.push('CRUISE '+spd(BUS.cruise));if(BUS.ret)parts.push('RET '+BUS.ret);if(BUS.idleOff)parts.push('ECO');if(BUS.demist)parts.push('DEMIST');if(BUS.wip!==undefined&&BUS.wip!==3)parts.push('WIPE '+['OFF','1','2'][BUS.wip]);if(BUS.sign===false)parts.push('SIGN OFF');
  mput('st',parts.join(' • '),v=>{const e=$('stLine');if(e)e.textContent=v});
  mput('manual',!!PROG.manual,v=>{$('mGu').hidden=$('mGd').hidden=!v});
  mput('cru',!!BUS.cruise,v=>$('mCru').classList.toggle('on',v));mput('ret',BUS.ret|0,v=>{$('mRet').classList.toggle('on',v>0);$('mRet').textContent=v?'Retarder '+v:'Retarder'});
  mput('dem',!!BUS.demist,v=>$('mDem').classList.toggle('on',v));mput('wip',BUS.wip===undefined?3:BUS.wip,v=>$('mWip').textContent='Wipers: '+['off','slow','fast','auto'][v]);
  mput('sign',BUS.sign!==false,v=>$('mSign').classList.toggle('on',v));mput('rear',!!(BUS.doorOpen&&BUS.rearOnly),v=>$('mRear').classList.toggle('on',v));
}

// ---- results: the ticket machine prints a shift receipt ----
function afterRun5(ok){
  const w=wear();w.shifts=(w.shifts||0)+1;saveProg();
  const tb=RUN.tixBy||{},lines=Object.keys(tb).map(k=>[TNAME[k]||k,tb[k][0],tb[k][1]]);
  const pad=(a,n)=>String(a).padEnd(n).slice(0,n),padl=(a,n)=>String(a).padStart(n).slice(-n);
  const d=new Date(),total=lines.reduce((a,l)=>a+l[2],0);
  let t='ROUTE RUSH TRANSIT\nShift receipt\n'+d.toLocaleDateString()+'  Route '+(LV.cycle?'99':LV.route)+'\nDriver '+drvName()+'  Badge '+drvBadge()+'\n--------------------------------\n';
  for(const l of lines)t+=pad(l[0],18)+padl('x'+l[1],5)+padl('$'+l[2].toFixed(2),9)+'\n';
  if(!lines.length)t+='No tickets sold\n';
  t+='--------------------------------\n'+pad('TOTAL',18)+padl('x'+RUN.tickets,5)+padl('$'+total.toFixed(2),9)+'\nDistance '+RUN.km.toFixed(2)+' km\nThank you for driving safely';
  $('rReceipt').textContent=t}

// ---- hooks ----
function step5(dt){wearStep(dt);gearStep(dt);tempStep(dt);idleStep(dt);glassStep(dt);signStep();depotStep();breakStep(dt);
  if(BUS.engOn&&!BUS.sign&&!RUN.signHint&&RUN.t>3){RUN.signHint=1;say('Set the destination sign ('+kh('Enter','More → Sign')+')','warn')}}
function frame5(dt){flashFrame(dt);glassFrame();if(BUS.model&&BUS.model!==RUN.dirtM){RUN.dirtM=BUS.model;applyDirt()}}
$('mGu').onclick=()=>shiftM(1);$('mGd').onclick=()=>shiftM(-1);$('mCru').onclick=toggleCruise;$('mRet').onclick=cycleRet;$('mFlash').onclick=flashHead;$('mWip').onclick=cycleWip;$('mDem').onclick=toggleDemist;$('mSign').onclick=setSign;$('mRear').onclick=()=>toggleDoors(true);
function isFrontDoor(d){if(d.front===undefined){const S=BUS.spec,z=-S.L/2+S.doors[0][0];d.front=Math.abs(d.z0-z)<S.doors[0][1]}return d.front}

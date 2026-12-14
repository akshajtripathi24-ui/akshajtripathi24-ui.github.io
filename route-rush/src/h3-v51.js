/* ===================== v5.1: passengers ===================== */
// ---- events: a small panel with up to three choices (keys 7, 8, 9) ----
const EV={cur:null};
function evOpen(title,text,choices,timeout){if(EV.cur||MODE!=='drive')return false;EV.cur={choices,t:timeout||18};
  $('evT').textContent=title;$('evX').textContent=text;
  $('evB').innerHTML=choices.map((c,i)=>'<button type="button" data-i="'+i+'"><kbd class="kb">'+(i+7)+'</kbd> '+c[0]+'</button>').join('');
  for(const b of $('evB').querySelectorAll('button'))b.onclick=()=>{au();evPick(+b.dataset.i)};
  $('evP').hidden=false;SFX.chime();return true}
function evPick(i){const e=EV.cur;if(!e||!e.choices[i])return;EV.cur=null;$('evP').hidden=true;e.choices[i][1]()}
function evStep(dt){if(!EV.cur)return;EV.cur.t-=dt;if(EV.cur.t<=0)evPick(EV.cur.choices.length-1)}

// ---- cash fares: give the right change ----
function tapBeep(){tone(1800,.07,'sine',.06);tone(2400,.09,'sine',.05,1,.09)}
function cashStep(t,k,fare){
  if(t.change||k==='pass'||fare<=0||Math.random()>.28){t.card=true;return false}
  const paid=fare<=2.5?pick([5,5,10]):pick([10,10,20]),correct=+(paid-fare).toFixed(2);
  const opts=[correct,+(correct+(Math.random()<.5?.5:1)).toFixed(2),Math.max(0,+(correct-(Math.random()<.5?.5:1)).toFixed(2))].sort(()=>Math.random()-.5);
  t.change={paid,fare,k,opts,correct};
  $('tixSay').textContent='“Here you are.” Pays $'+paid.toFixed(2)+' cash for a $'+fare.toFixed(2)+' ticket. How much change?';
  $('tixB').hidden=true;const c=$('tixC');c.hidden=false;
  c.innerHTML=opts.map((o,i)=>'<button type="button" data-i="'+i+'"><kbd>'+(i+1)+'</kbd><b>Give $'+o.toFixed(2)+'</b></button>').join('');
  for(const b of c.querySelectorAll('button'))b.onclick=()=>{au();changePick(t,+b.dataset.i)};
  burst(.3,.05,3000,'highpass');return true}
function changePick(t,i){const ch=t.change;if(!ch||i<0||i>=ch.opts.length)return;
  if(ch.opts[i]===ch.correct){t.paidOk=true;t.change=null;RUN.changeOk=(RUN.changeOk||0)+1;$('tixC').hidden=true;$('tixB').hidden=false;for(let j=0;j<3;j++)tone(3200,.03,'square',.02,1,j*.05);sellTicket(ch.k)}
  else{const b=$('tixC').querySelectorAll('button')[i];if(b&&b.classList.contains('bad'))return;RUN.mistakes++;if(b)b.classList.add('bad');
    say(ch.opts[i]>ch.correct?'"That\'s too much, you\'ve given me extra!"':'"Hang on, that\'s not enough change."','bad');SFX.buzz()}}

// ---- riders getting off: thumbs, the mayor, guide dogs ----
function alighted(r,tip){
  const up=BUS.comfort>=70;RUN.thumbs[up?0:1]++;RUN.stopTh=RUN.stopTh||[0,0];RUN.stopTh[up?0:1]++;
  if(tip>=1.2&&Math.random()<.25)setTimeout(()=>{if(MODE==='drive')say('A happy rider left a tip: +$'+tip.toFixed(2),'good')},600);
  if(r.type==='guide'&&PROG.voice!==false)setTimeout(()=>{if(MODE==='drive')say('"Thanks for the announcements, driver!"','good')},800);
  if(r.mayor){const ok=BUS.comfort>=RUN.mayor.c0-6&&RUN.mayor.min>=55;RUN.mayor=null;
    setTimeout(()=>{if(MODE!=='drive')return;if(ok){RUN.cash+=20;say('The mayor: "Splendid service!" +$20 bonus','good');SFX.chime()}else say('The mayor was not impressed by the ride.','bad')},700)}}

// ---- sleeping rider at the terminus ----
function sleeperCheck(c){if(c.sleepDone)return false;c.sleepDone=1;if(Math.random()>.3)return false;
  return evOpen('Sleeping rider','Everyone is off, except one rider fast asleep on the back seat.',[
    ['Wake them gently',()=>{say('"Oh! Is this the end? Thank you, driver."','good');BUS.comfort=Math.min(100,BUS.comfort+3);endRun(true)}],
    ['Leave them to the depot',()=>{fine(10,'Left a sleeping rider on the bus');endRun(true)}]],25)}

// ---- school groups waiting at a stop ----
function schoolGroup(L,b,st,zc){
  const h=ENV.hour||12;if(st.terminus||!LV.mix||!((h>=7.3&&h<=9.2)||(h>=14.8&&h<=16.6))||Math.random()>.3)return;
  const n=5+(Math.random()*3|0),last=LV.cycle?st.idx+5:LV.stops-1,dest=Math.min(last,st.idx+1+(Math.random()*3|0));
  for(let i=0;i<=n;i++){const type=i===n?'adult':'child',Lk=makeLook(type);if(i===n)Lk.acc.push('lanyard');
    const m=personMesh(Lk,'stand');m.position.set(8.4+(i%2)*.7,.16,-(st.s+2+i*.55));m.rotation.y=Math.PI/2;add(L,b,m);st.waiting.push({dest,type,look:Lk,fig:m,group:true})}
  st.group=n}

// ---- random events on the way ----
function routeEvent(){
  const c=[];const n=BUS.riders.length;
  if(n>=4)c.push('rowdy');if(n>=2)c.push('dir');if(!RUN.mayorDone&&n<busCap()-1)c.push('mayor');if(n>=2&&((LV.mix&&LV.mix.tourist>1)||BUS.riders.some(r=>r.type==='tourist')))c.push('photo');
  const k=pick(c.length?c:['none']);
  if(k==='rowdy')evOpen('Loud music','A rider at the back is playing music out loud. Others are rolling their eyes.',[
    ['Ask them politely to turn it down',()=>{if(Math.random()<.8){BUS.comfort=Math.min(100,BUS.comfort+4);say('"Sorry, driver." The music stops.','good')}else{BUS.comfort=Math.max(0,BUS.comfort-3);say('They grumble, but turn it down a bit.')}}],
    ['Ignore it',()=>{BUS.comfort=Math.max(0,BUS.comfort-7);say('Riders: "Can\'t you do something?"','bad')}]]);
  else if(k==='dir'){const nx=nextStop();const ahead=W.stops.filter(s=>s.state==='ahead'&&nx&&s.idx>nx.idx&&s.idx<=nx.idx+3&&!s.terminus);if(!ahead.length)return;
    const st=pick(ahead),ans=st.idx-nx.idx+1,wrong=[ans+1,ans>1?ans-1:ans+2],opts=[ans].concat(wrong).sort(()=>Math.random()-.5);
    evOpen('A question','A rider asks: "How many stops is it to '+st.name+'?"',opts.map(o=>[o+' stop'+(o>1?'s':''),()=>{if(o===ans){RUN.cash+=1;BUS.comfort=Math.min(100,BUS.comfort+2);say('"Thanks!" They give you a $1 tip.','good')}else{BUS.comfort=Math.max(0,BUS.comfort-3);say('Hmm, the rider will find out the hard way.','bad')}}]))}
  else if(k==='mayor'){RUN.mayorDone=1;const nx=nextStop();if(!nx)return;const last=LV.cycle?nx.idx+4:LV.stops-1,look=makeLook('pass');look.acc=['suit','lanyard'];look.shirt=look.pants='#1d3557';
    const r=addRider(Math.min(last,nx.idx+1),'pass',look);r.mayor=true;RUN.mayor={c0:BUS.comfort,min:BUS.comfort};say('The mayor has hopped on for a couple of stops! Keep the ride smooth.','warn');SFX.chime()}
  else if(k==='photo')evOpen('Photo stop?','Tourists ask: "Could you slow down by the next square so we can take a photo?"',[
    ['Slow down for them',()=>{RUN.photoReq={t:30,slow:0};say('Slow to under '+spd(15/3.6)+' '+spdU()+' for a few seconds')}],
    ['Keep to the timetable',()=>say('"Oh well, maybe next time."')]]);
}
function photoReqStep(dt){const p=RUN.photoReq;if(!p)return;p.t-=dt;if(BUS.v>.5&&BUS.v*3.6<15)p.slow+=dt;
  if(p.slow>=4){RUN.photoReq=null;RUN.cash+=3;say('Tourists: "Perfect shot, thank you!" +$3','good')}else if(p.t<=0){RUN.photoReq=null;say('The tourists missed their photo.')}}

// ---- boarding: fare dodgers, lost children, school groups ----
{const ob=onBoarded;onBoarded=function(w){ob(w);
  if(!w.group&&Math.random()<.06&&!RUN.dodgeDone){RUN.dodgeDone=1;const look=makeLook('adult');
    evOpen('Fare dodger!','Someone slipped on behind that rider without paying.',[
      ['Call them back to pay',()=>{if(Math.random()<.7){RUN.cash+=2.5;RUN.tickets++;say('They come back, red-faced, and buy a ticket. +$2.50','good')}else{BUS.comfort=Math.max(0,BUS.comfort-2);say('They argue, then jump off at the back.','bad')}}],
      ['Let it go',()=>{if(Math.random()<.35)setTimeout(()=>{if(MODE==='drive')fine(5,'Inspector: a fare dodger was on your bus')},8000)}]],14)}}}
function stopEvents(){const c=RUN.cur;if(!c)return;
  if(c.group&&!c.groupSaid){c.groupSaid=1;say('A school group is waiting: '+c.group+' children and a teacher','warn')}
  if(!c.lostTried&&BUS.doorOpen){c.lostTried=1;if(!c.terminus&&Math.random()<.05){const nx=W.stops.find(s=>s.idx===c.idx+1);
    evOpen('Lost child','A small child is crying at the stop. They have lost their grown-up.',[
      ['Take them aboard and call control',()=>{RUN.lostKid=nx?nx.idx:-1;say('Control: "Police will meet you at '+(nx?nx.name:'the next stop')+'."','good')}],
      ['Leave them at the stop',()=>{BUS.comfort=Math.max(0,BUS.comfort-12);say('Riders are shocked you left a child behind.','bad')}]],20)}}
  if(RUN.lostKid!==undefined&&RUN.lostKid===c.idx&&BUS.doorOpen){RUN.lostKid=undefined;RUN.cash+=10;BUS.comfort=Math.min(100,BUS.comfort+5);say('The police reunite the child with their family. +$10 reward','good');SFX.chime()}}

// ---- standing riders stumble when you brake hard ----
function stumbleStep(dt){RUN.stumbleCd-=dt;const se=BUS.model.seats.length;
  if(BUS.riders.length>se&&BUS.lon<-4.3&&RUN.stumbleCd<=0){RUN.stumbleCd=8;BUS.comfort=Math.max(0,BUS.comfort-6);say('A standing rider stumbled! Brake more gently','bad');SFX.thump(.4)}}

// ---- the sign says BUS FULL when there is no room ----
function fullSignStep(){const full=BUS.riders.length>=busCap();if(full===!!RUN.fullSign)return;RUN.fullSign=full;
  if(full)say('The bus is full: the sign now says BUS FULL');const m=BUS.model;if(!m||!m.led||BUS.sign===false)return;
  if(m.led.map)m.led.map.dispose();m.led.map=full?ledTex('BUS FULL',LV.cycle?'99':LV.route):ledTex(LV.cycle?'CITY CIRCULAR':LV.name.toUpperCase(),LV.cycle?'99':LV.route);m.led.needsUpdate=true}

// ---- thumbs summary after each stop ----
function thumbsStep(){if(RUN.cur){RUN.lastCur=RUN.cur;return}if(RUN.lastCur){RUN.lastCur=null;const t=RUN.stopTh;RUN.stopTh=null;if(t&&t[0]+t[1]>0)say('Riders getting off: '+t[0]+' thumbs up, '+t[1]+' down',t[1]>t[0]?'bad':'good')}}

function step51(dt){evStep(dt);photoReqStep(dt);stopEvents();stumbleStep(dt);fullSignStep();thumbsStep();
  if(RUN.mayor)RUN.mayor.min=Math.min(RUN.mayor.min,BUS.comfort);
  if(!EV.cur&&BUS.v>3&&!BUS.doorOpen){RUN.evT-=dt;if(RUN.evT<=0){RUN.evT=rnd(70,130);routeEvent()}}}
function afterRun51(){EV.cur=null;$('evP').hidden=true}

// ---- settings: announcement voice ----
function renderVoices(){const sel=$('sVoices');if(!('speechSynthesis' in window)){$('sVoiceRow').hidden=true;return}
  const vs=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)).slice(0,12);
  sel.innerHTML='<option value="">Automatic</option>'+vs.map(v=>'<option'+(v.name===PROG.voiceName?' selected':'')+'>'+escH(v.name)+'</option>').join('')}
$('sVoices').onchange=e=>{PROG.voiceName=e.target.value;saveProg();speak('The next stop is Market Square.')};
if('speechSynthesis' in window)speechSynthesis.onvoiceschanged=()=>{if(!$('sSet').hidden)renderVoices()};
{const st0=showTix;showTix=function(a,b){$('tixC').hidden=true;$('tixB').hidden=false;st0(a,b)}}

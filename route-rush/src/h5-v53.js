/* ===================== v5.3: career and progress ===================== */
// ---- XP and ranks ----
const RANKS=[[0,'Trainee'],[300,'Driver'],[1000,'Senior Driver'],[2500,'Route Master'],[5000,'Inspector'],[9000,'Depot Chief'],[15000,'Legend of the Road']];
function rankOf(xp){let i=0;while(i<RANKS.length-1&&xp>=RANKS[i+1][0])i++;const nx=RANKS[i+1];return {i,name:RANKS[i][1],next:nx?nx[1]:null,k:nx?(xp-RANKS[i][0])/(nx[0]-RANKS[i][0]):1,need:nx?nx[0]-xp:0}}
function renderCareer53(){const xp=PROG.xp||0,r=rankOf(xp);
  $('mRank').innerHTML='<b>'+escH(r.name)+'</b><span>'+Math.round(xp).toLocaleString()+' XP'+(r.next?' • '+Math.round(r.need)+' to '+escH(r.next):'')+'</span><div class="bar"><i style="width:'+Math.round(r.k*100)+'%"></i></div>';
  renderChal();renderContract()}

// ---- daily and weekly challenges ----
const CHAL=[{k:'tix',n:'Sell {n} tickets',v:[10,15,25]},{k:'riders',n:'Deliver {n} riders',v:[12,20,30]},{k:'km',n:'Drive {n} km on route',v:[3,5,8]},{k:'thumbs',n:'Get {n} thumbs up',v:[8,12,20]},
  {k:'clean',n:'Finish a route with no fines',v:[1]},{k:'comfy',n:'Finish a route with comfort above 90%',v:[1]},{k:'ontime',n:'Arrive on time at {n} stops',v:[5,8,12]},{k:'change',n:'Give the right change {n} times',v:[3,5]},
  {k:'access',n:'Help {n} wheelchair users aboard',v:[1,2]},{k:'tips',n:'Earn ${n} in tips',v:[5,10]}];
const WCHAL=[{k:'money',n:'Earn ${n} this week',v:[600,1000]},{k:'routes',n:'Finish {n} routes this week',v:[8,12]},{k:'stars3',n:'Get 3 stars {n} times this week',v:[4,6]}];
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function weekKey(){const d=new Date(),j=new Date(d.getFullYear(),0,1);return d.getFullYear()+'w'+Math.ceil(((d-j)/864e5+j.getDay()+1)/7)}
function chal(){const dk=dayKey();let C=PROG.dch;if(!C||C.day!==dk){const r=seeded(+dk.replace(/-/g,'')),pool=CHAL.slice(),list=[];
    while(list.length<3){const c=pool.splice(r()*pool.length|0,1)[0];list.push({k:c.k,t:c.n,n:c.v[r()*c.v.length|0],p:0,done:false,pay:20+list.length*10})}PROG.dch=C={day:dk,list}}
  const wk=weekKey();let Wk=PROG.wch;if(!Wk||Wk.week!==wk){const r=seeded(+wk.replace('w','')),c=WCHAL[r()*WCHAL.length|0];PROG.wch=Wk={week:wk,k:c.k,t:c.n,n:c.v[r()*c.v.length|0],p:0,done:false,pay:150}}
  return {C,Wk}}
function renderChal(){const {C,Wk}=chal(),row=c=>'<li class="'+(c.done?'ok':'')+'"><span>'+escH(c.t.replace('{n}',c.n))+'</span><em>'+(c.done?'Done +$'+c.pay:Math.floor(Math.min(c.p,c.n)*10)/10+' / '+c.n)+'</em></li>';
  $('mChal').innerHTML='<b>Today\'s challenges</b><ul>'+C.list.map(row).join('')+'</ul><b>This week</b><ul>'+row(Wk)+'</ul>'}
function chalAdd(ok,comf,score){const {C,Wk}=chal(),got=[],tl=RUN.thumbs||[0,0];
  const inc={tix:RUN.tickets,riders:RUN.delivered,km:RUN.km,thumbs:tl[0],clean:ok&&!RUN.fines?1:0,comfy:ok&&comf>90?1:0,ontime:RUN.onTime||0,change:RUN.changeOk||0,access:RUN.wcBoard||0,tips:RUN.tips||0};
  for(const c of C.list)if(!c.done){c.p+=inc[c.k]||0;if(c.p>=c.n){c.done=true;PROG.bank=(PROG.bank||0)+c.pay;got.push(c.t.replace('{n}',c.n)+' (+$'+c.pay+')')}}
  if(!Wk.done){Wk.p+=Wk.k==='money'?Math.max(0,score):Wk.k==='routes'?(ok?1:0):(RUN.lastStars===3?1:0);if(Wk.p>=Wk.n){Wk.done=true;PROG.bank=(PROG.bank||0)+Wk.pay;got.push('Weekly: '+Wk.t.replace('{n}',Wk.n)+' (+$'+Wk.pay+')')}}
  return got}

// ---- contracts: pick one before a shift ----
const CONTRACTS=[{k:'none',n:'No contract',d:'Just drive.'},{k:'punctual',n:'Punctuality',d:'+$30 if 90% of stops are on time; −$15 if not.'},
  {k:'comfort',n:'Comfort',d:'+$30 if average comfort stays above 85%; −$15 if not.'},{k:'clean',n:'Clean record',d:'+$40 with no fines and no dents; −$20 if not.'},{k:'tickets',n:'Ticket sales',d:'+$25 with no ticket mistakes and 8 or more tickets; −$10 if not.'}];
function renderContract(){const cur=PROG.contract||'none',c=CONTRACTS.find(x=>x.k===cur)||CONTRACTS[0];
  $('mContract').innerHTML='<b>Contract</b><div class="seg">'+CONTRACTS.map(x=>'<button type="button" data-k="'+x.k+'" class="'+(x.k===cur?'sel':'')+'">'+x.n+'</button>').join('')+'</div><span>'+c.d+'</span>';
  for(const b of $('mContract').querySelectorAll('button'))b.onclick=()=>{PROG.contract=b.dataset.k;saveProg();renderContract()}}
function contractResult(ok,comf,ont){const k=PROG.contract||'none';if(k==='none'||!ok)return null;
  const pass=k==='punctual'?ont>=.9&&RUN.timed>=3:k==='comfort'?comf>85:k==='clean'?!RUN.fines&&!RUN.dents.length:k==='tickets'?!RUN.mistakes&&RUN.tickets>=8:false;
  const amt={punctual:[30,-15],comfort:[30,-15],clean:[40,-20],tickets:[25,-10]}[k][pass?0:1];PROG.bank=(PROG.bank||0)+amt;
  return (CONTRACTS.find(x=>x.k===k).n)+' contract: '+(pass?'met, +$'+amt:'missed, −$'+(-amt))}

// ---- medals for every level ----
function medalFor(score,lv){if(lv.cycle||lv.daily||lv.lesson)return 0;const s=lv.stops||6;return score>=s*10?3:score>=s*6.5?2:score>=s*3.5?1:0}
const MEDAL=['','Bronze','Silver','Gold'];
{const rm=renderMenu;renderMenu=function(){rm.apply(this,arguments);const md=PROG.medal||{};for(const t of document.querySelectorAll('#levels .lt[data-id]')){const m=md[t.dataset.id];if(m){const i=document.createElement('i');i.className='md md'+m;i.title=MEDAL[m]+' medal';i.textContent='●';t.appendChild(i)}}}}

// ---- depot manager ----
const MGR='Depot manager Ms Adeyemi';
function managerStart(){const L=PROG.lastShift;let m;
  if(!L)m='Welcome to the depot. Drive safely and look after the riders.';
  else if(L.fines>40)m='Last shift cost us $'+Math.round(L.fines)+' in fines. Mind the rules today, please.';
  else if(L.comfort<70)m='Riders said last shift was a bumpy ride. Smooth on the pedals today.';
  else if(L.missed)m='You missed '+L.missed+' stop'+(L.missed>1?'s':'')+' last time. Watch for riders at every stop.';
  else m=pick(['Great work last shift. Keep it up!','Riders have been praising you. Well done.','Clean shift last time. That is how we like it.']);
  setTimeout(()=>{if(MODE==='drive')say('📻 '+MGR+': "'+m+'"')},4500)}
function managerEnd(ok,comf){if(!ok)return 'Shame about that one. Get some rest and try again.';
  if(RUN.fines>40)return 'Too many fines today. Read the rules again before your next shift.';
  if(comf>=90&&!RUN.dents.length)return 'Superb shift. Smooth, safe and on time.';if(RUN.missed)return 'Good effort, but we had riders left behind.';return 'Solid shift. Thank you.'}

// ---- maintenance ----
function maintCost(){return Math.round((RUN.km*.6+RUN.dents.length*4+(BUS.spec.decks===2?2:0)+(BUS.spec.artic?2:0))*100)/100}

// ---- shift timeline ----
{const f0=fine;fine=function(a,t){f0(a,t);tlAdd('bad',t+' (−$'+a+')')}}
{const e0=evOpen;evOpen=function(t,x,c,to){const r=e0(t,x,c,to);if(r)tlAdd('ev',t);return r}}
function tlAdd(kind,txt){if(MODE!=='drive')return;const T=RUN.tl||(RUN.tl=[]);if(T.length<60)T.push({t:RUN.t,kind,txt})}
function step53(){const s=RUN.served||0,m=RUN.missed||0;if(s>(RUN.tlS||0)){const st=W.stops.filter(x=>x.state==='served').pop();tlAdd('good','Served '+(st?st.name:'a stop'))}if(m>(RUN.tlM||0))tlAdd('bad','Missed a stop');RUN.tlS=s;RUN.tlM=m}
function renderTimeline(){const T=RUN.tl||[],tot=Math.max(RUN.t,1),mm=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  $('rTl').innerHTML='<div class="tlbar">'+T.map(e=>'<i class="'+e.kind+'" style="left:'+(e.t/tot*100).toFixed(1)+'%" title="'+escH(mm(e.t)+' '+e.txt)+'"></i>').join('')+'</div><ol>'+(T.length?T.map(e=>'<li class="'+e.kind+'"><b>'+mm(e.t)+'</b> '+escH(e.txt)+'</li>').join(''):'<li>A quiet shift: nothing to report.</li>')+'</ol>'}

// ---- personal leaderboard ----
function boardAdd(score,ok){if(!ok||score<=0)return 0;const B=PROG.board||(PROG.board=[]);const e={s:score,lv:LV.cycle?'Endless':LV.daily?'Daily route':(LV.route+' '+LV.name),bus:BUS.spec.name,d:dayKey()};
  B.push(e);B.sort((a,b)=>b.s-a.s);B.length=Math.min(B.length,10);return B.indexOf(e)+1}
function renderBoard(){const B=PROG.board||[];$('stBoard').innerHTML=B.length?'<ol>'+B.map((e,i)=>'<li><b>$'+e.s.toFixed(2)+'</b><span>'+escH(e.lv)+' • '+escH(e.bus)+' • '+e.d+'</span></li>').join('')+'</ol>':'<p>Finish a route to get on the board.</p>'}
{const rs=renderStats;renderStats=function(){rs.apply(this,arguments);renderBoard();const xp=PROG.xp||0,r=rankOf(xp);$('stRank').textContent=r.name+' • '+Math.round(xp).toLocaleString()+' XP'}}

// ---- after every shift ----
function afterRun53(ok,stars,score,comf,ont){RUN.lastStars=stars;
  const xp=Math.round(Math.max(0,score)*2+stars*40+(ok?50:0)+RUN.delivered*3),r0=rankOf(PROG.xp||0);PROG.xp=(PROG.xp||0)+xp;const r1=rankOf(PROG.xp);
  const lines=[];lines.push('<b>+'+xp+' XP</b> '+(r1.i>r0.i?'Promoted to <b>'+escH(r1.name)+'</b>!':escH(r1.name)+(r1.next?' • '+Math.round(r1.need)+' XP to '+escH(r1.next):'')));
  const md=medalFor(score,LV);if(ok&&md){const M0=PROG.medal||(PROG.medal={});const old=M0[LV.id]||0;if(md>old)M0[LV.id]=md;lines.push('<span class="md md'+md+'">●</span> '+MEDAL[md]+' medal'+(md>old&&old?' (up from '+MEDAL[old]+')':''))}
  const cr=contractResult(ok,comf,ont);if(cr)lines.push(escH(cr));
  for(const g of chalAdd(ok,comf,score))lines.push('Challenge complete: '+escH(g));
  const mc=maintCost();if(mc>0){PROG.bank=(PROG.bank||0)-mc;lines.push('Maintenance: −$'+mc.toFixed(2)+' from your bank')}
  const pos=boardAdd(score,ok);if(pos)lines.push('Leaderboard: #'+pos+' of your best shifts');
  lines.push('📻 '+MGR+': “'+escH(managerEnd(ok,comf))+'”');
  PROG.lastShift={fines:RUN.fines,comfort:comf,missed:RUN.missed};
  const w=wear();w.best=Math.max(w.best||0,score);
  saveProg();$('rCareer').innerHTML=lines.map(l=>'<div>'+l+'</div>').join('');renderTimeline()}

// ---- garage: liveries, seat colours, horn, compare, history ----
const LIVERY=['#ffffff','#ffd23f','#e63946','#1d3557','#2a9d8f','#f77f00','#7b2cbf','#111111'];
const SEATC=['#2f4f8f','#8c1c13','#2b2d42','#386641','#6a4c93','#b5651d','#3c6e71','#555555'];
{const bm=busModel;busModel=function(S,color,a,b){const lv=(PROG.livery||{})[S.id],sc=(PROG.seatc||{})[S.id];if(lv||sc){S=Object.assign(Object.create(Object.getPrototypeOf(S)),S);if(lv)S.stripe=lv;if(sc)S.seatCol=sc}return bm(S,color,a,b)}}
{const rc=renderCare;renderCare=function(spec){rc(spec);const w=wear(spec.id);
  const sw=(id,list,cur,lab)=>'<div class="crow"><span>'+lab+'</span><div class="paints sm" id="'+id+'">'+list.map(c=>'<button type="button" aria-label="'+lab+' '+c+'" class="'+(cur===c?'sel':'')+'" style="background:'+c+'" data-c="'+c+'"></button>').join('')+'</div></div>';
  const hist='<p class="hist">History: '+(w.shifts||0)+' shift'+(w.shifts===1?'':'s')+' • '+(w.km||0).toFixed(1)+' km'+(w.best?' • best $'+w.best.toFixed(2):'')+'</p>';
  $('gExtra').innerHTML=sw('gLiv',LIVERY,(PROG.livery||{})[spec.id]||'',' Stripe livery')+sw('gSeatC',SEATC,(PROG.seatc||{})[spec.id]||spec.seatCol||'#2f4f8f','Seat colour')+hist+
    '<button type="button" id="gCmp">Compare with '+(PROG.bus===spec.id?'another bus':'your bus')+'</button><div id="gCmpBox" hidden></div>';
  for(const el of $('gLiv').querySelectorAll('button'))el.onclick=()=>{(PROG.livery||(PROG.livery={}))[spec.id]=el.dataset.c;saveProg();setupRunGarage();renderGarage()};
  for(const el of $('gSeatC').querySelectorAll('button'))el.onclick=()=>{(PROG.seatc||(PROG.seatc={}))[spec.id]=el.dataset.c;saveProg();setupRunGarage();renderGarage()};
  $('gCmp').onclick=()=>{const box=$('gCmpBox');box.hidden=!box.hidden;if(box.hidden)return;const a=spec,b=BUSES.find(x=>x.id===(PROG.bus===spec.id?(BUSES.find(x=>x.id!==spec.id&&busUnlocked(x))||BUSES[1]).id:PROG.bus));
    const row=(n,f,fmt)=>{const va=f(a),vb=f(b);return '<tr><th>'+n+'</th><td class="'+(va>vb?'up':va<vb?'dn':'')+'">'+fmt(va)+'</td><td>'+fmt(vb)+'</td></tr>'};
    box.innerHTML='<table><tr><th></th><td><b>'+escH(a.name)+'</b></td><td><b>'+escH(b.name)+'</b></td></tr>'+row('Top speed',s=>s.top,v=>Math.round(spd(v))+' '+spdU())+row('Acceleration',s=>s.acc,v=>v.toFixed(2))+row('Brakes',s=>s.brk,v=>v.toFixed(1))+row('Handling',s=>s.agil,v=>v.toFixed(2))+row('Length',s=>-(s.L+(s.artic?s.artic+.9:0)),v=>(-v).toFixed(1)+' m')+'</table>'}}}

// ---- settings: horn sound and custom sign ----
const HORNS={city:[311,392],deep:[196,233],twin:[349,440],coach:[262,330,392]};
function hornFreqs(){return HORNS[PROG.hornT]||HORNS.city}
function render53Settings(){const seg=(id,cur)=>{for(const b of $(id).querySelectorAll('button'))b.classList.toggle('sel',b.dataset.v===cur)};seg('sHornT',PROG.hornT||'city');$('sRno').value=PROG.signNo||'';$('sRdest').value=PROG.signDest||''}
for(const b of document.querySelectorAll('#sHornT button'))b.onclick=()=>{PROG.hornT=b.dataset.v;saveProg();render53Settings();au();const c=AU.c;if(c&&PROG.sound){for(const f of hornFreqs())tone(f,.45,'sawtooth',.04)}};
$('sRno').oninput=e=>{PROG.signNo=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3);saveProg()};$('sRdest').oninput=e=>{PROG.signDest=e.target.value.slice(0,22);saveProg()};
{const os=openSettings;openSettings=function(){os();render53Settings()}}
{const lt=ledTex;ledTex=function(text,num){if(MODE==='drive'&&text!=='NOT IN SERVICE'&&text!=='BUS FULL'){if(PROG.signDest)text=PROG.signDest.toUpperCase();if(PROG.signNo)num=PROG.signNo}return lt(text,num)}}
$('mSet').onclick=openSettings;

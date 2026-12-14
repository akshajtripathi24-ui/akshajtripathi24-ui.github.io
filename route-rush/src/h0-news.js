/* ===== versions and the update log ("What's new") ===== */
const VERSION='5.5';
const NEWS=[
 {v:'5.5',d:'14 December 2026',t:'Diversions',items:[
  'Roads on your route can be closed by an accident or emergency works, with barriers and a ROAD CLOSED sign',
  'Yellow DIVERSION signs and the GPS send you down a side street, and the route carries on from there',
  'Miss the diversion and the road is blocked: reverse back to the junction and take it',
  'Traffic stuck at a closure clears away instead of queueing for ever',
  'Fixed: turning onto a street whose next turn was already planned could count as going off route']},
 {v:'5.4',d:'14 December 2026',t:'Screens and settings',items:[
  'Zoom the GPS map, and a route map on the pause screen',
  'Colour-blind friendly colours, three text sizes and left-handed touch controls',
  'Tilt the phone to steer, or play with a game controller',
  'Remap the keys, and a volume mixer for everything, the engine and the radio',
  'A cab radio with three stations of made-up music',
  'Subtitles for announcements, and hints you can turn off',
  'A driving lesson that walks you through your first stop',
  'The screen stays on while you drive',
  'Save your progress to a file and load it on another device, or reset it (it asks first)',
  'Frame rate counter, plus cinematic, wheel and side cameras',
  'Install Route Rush as an app; it works offline after your first visit']},
 {v:'5.3',d:'14 December 2026',t:'Career and progress',items:[
  'XP and seven ranks, from Trainee to Legend of the Road',
  'Three daily challenges and one weekly challenge, paid into your bank',
  'Contracts to pick before a shift: punctuality, comfort, clean record or ticket sales',
  'Bronze, silver and gold medals on every level',
  'Messages from the depot manager at the start and end of each shift',
  'Maintenance costs after each shift, and each bus keeps its mileage, shifts and best shift',
  'A shift timeline on the results screen and a top-10 board of your best shifts',
  'Stripe liveries and seat colours for every bus, and a bus comparison in the garage',
  'Choose your horn, and put your own route number and destination on the sign']},
 {v:'5.2',d:'14 December 2026',t:'World and traffic',items:[
  'Cyclists, motorbikes and scooters, bin lorries that stop every few houses, taxis that pull over suddenly and double-parked vans',
  'Accidents with an ambulance, and fallen trees after storms, block a lane',
  'Red bus lanes, yellow box junctions (stopping in one is a fine) and bus priority at traffic lights',
  'Level crossings with barriers, flashing lights and trains',
  'Traffic police with speed guns',
  'Thunderstorms with lightning, shinier wet roads, puddles, ice patches and low sun glare',
  'Umbrellas in the rain, dog walkers, market stalls, pigeons at stops, birds overhead, blowing leaves and litter',
  'Seasonal decorations (lights in December, pumpkins in October, bunting in summer) and billboards that change',
  'Heavier traffic and slower jams at rush hour']},
 {v:'5.1',d:'14 December 2026',t:'Passengers',items:[
  'New riders: parents with prams, cyclists with folding bikes, people with guide dogs, and school groups',
  'Cash fares: give the right change. Contactless and pass taps beep',
  'Events on the bus: loud music, fare dodgers, questions about stops, a lost child, a sleeping rider at the terminus, the mayor, tourists asking for a photo stop',
  'Standing riders stumble if you brake hard; the dashboard shows how many are standing',
  'Tips and thumbs up or down as riders get off; the sign switches to BUS FULL',
  'Choose the announcement voice in Settings']},
 {v:'5.0',d:'14 December 2026',t:'Driving and the bus',items:[
  'Manual gearbox option (Settings), cruise control (T) and a retarder (J) for gentle slowing',
  'Brakes and tyres wear out; the bus gets dirty. Service, re-tyre and wash it in the garage, which also shows each bus\'s mileage',
  'Refuel at the depot every eighth stop of an endless shift',
  'Reversing camera; the rear door opens on its own (F); stop-start pauses the engine at stops',
  'Hold H for a long horn; flash your headlights (G); wiper speeds (Y); the windscreen mists up until you use the demister (M)',
  'Adjustable driver seat height; set the destination sign (Enter) or riders get confused',
  'Engine temperature gauge and overheating; tachograph break reminders on long shifts; a printed shift receipt']},
 {v:'4.3',d:'14 December 2026',t:'Fifty more buses',items:[
  '50 new buses, 63 in all, every one with its own size, doors, seats, paint and a full interior',
  'New double-deckers, bendy buses, electric, hydrogen and trolley buses, coaches, school buses and classics',
  'The garage sorts buses by type: single deck, double deck, articulated, zero emission, coach and special']},
 {v:'4.2',d:'14 December 2026',t:'Two hundred more levels',items:[
  '200 new levels in 20 new districts, 300 levels in all',
  'Chinatown, the Industrial Estate, the Seafront, the Stadium on match day, Theatre Land, Blizzard Pass, the Grand Terminal and more',
  'The level menu is split into three regions: the city, beyond the city, and far and wide']},
 {v:'4.1',d:'14 December 2026',t:'Lights, bumps, badges and settings',items:[
  'Headlights you switch yourself (N), with main beam; hazard lights (X); parking brake (Z); speed limiter (U)',
  'Speed bumps and potholes, rush-hour crowds, and riders running for the bus',
  'Spray from the wheels on wet roads, and a moon and stars at night',
  'Radio messages from control, rider comments and lost property to hand in',
  'Settings: driver name, steering sensitivity, graphics quality, km/h or mph, vibration, fullscreen',
  'Photo mode (O), lifetime stats, 15 achievements and a new daily route every day',
  'Pause screen shows how your shift is going; results show a new best and your achievements']},
 {v:'4.0',d:'14 December 2026',t:'Engine, ramp, lights and reviews',items:[
  'Update log: this page, with every version of the game and an Update button',
  'Start the engine at the start of each shift (I, or the Start engine button)',
  'Wheelchair riders: fold out the ramp (B, or the Ramp button) so they can board',
  'Saloon lights (L): turn them on at dusk, at night and in heavy rain',
  'Speed cameras with warning signs on some streets',
  'Passenger reviews at the end of every route',
  'Bug fixes: updates now always load the newest version, and more (see below)']},
 {v:'3.2',d:'13 December 2026',t:'Bug hunt on every device',items:[
  'Phone and tablet screens laid out properly: no more overlapping panels or off-screen buttons',
  'Driving controls step aside while you sell tickets',
  'Fixed a traffic jam that never cleared beside roadworks',
  'Fixed pedals that could stick on phones, and double-tap zoom on iPhone',
  'Touch controls on touchscreen laptops; low fuel warning; safer saves']},
 {v:'3.1.1',d:'13 December 2026',t:'White screen fix',items:[
  'The loading screen now shows at once instead of a blank white page',
  'If something goes wrong while starting, the game says what happened']},
 {v:'3.1',d:'13 December 2026',t:'Mirrors, sirens and the pavement',items:[
  'Working mirrors, wipers, interior next-stop screen and spoken stop announcements',
  'Kneeling for older riders; ambulances, police and fire engines with sirens',
  'Drive onto the pavement; people jump clear or get knocked down',
  'Realistic damage: dents, debris, steering pull, limp mode and smoke',
  'Garage upgrades, faster phone steering and many bug fixes']},
 {v:'3.0',d:'13 December 2026',t:'The big update',items:[
  '100 levels in 10 districts and an endless mode',
  '13 buses, every one with a full interior',
  'Tickets for every kind of rider',
  'Turns and routes that pay by distance, with a GPS map',
  'Dents sized by how hard you hit; a realistic dashboard; free camera in every view']},
 {v:'2.1',d:'13 December 2026',t:'Saving and updates',items:[
  'Progress inside a route is saved, with a Continue button',
  'An Update button appears when a new version is out']},
 {v:'2.0',d:'13 December 2026',t:'Real 3D',items:[
  'The game rebuilt in real 3D with realistic steering',
  'Levels, and playable from a link on GitHub Pages']},
 {v:'1.0',d:'December 2026',t:'The first Route Rush',items:[
  'The first version of the city bus game']}
];
const UPD={latest:null,checking:false};
function verNewer(a,b){const p=s=>String(s).split('.').map(Number);const x=p(a),y=p(b);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0}return false}
function renderNews(){
  $('nVer').textContent='You have version '+VERSION;
  $('newsList').innerHTML=NEWS.map((n,i)=>'<article class="nv'+(n.v===VERSION?' cur':'')+'"><header><b>Version '+n.v+'</b>'+(n.v===VERSION?'<i>Installed</i>':'')+'<span>'+n.d+'</span></header><h3>'+n.t+'</h3><ul>'+n.items.map(x=>'<li>'+x+'</li>').join('')+'</ul></article>').join('');
  renderUpdState()}
function renderUpdState(){
  const b=$('nUpd'),s=$('nUpdS');if(!b)return;
  if(UPD.latest&&UPD.latest.newer){b.textContent='Update to version '+(UPD.latest.v||'new');b.classList.add('go');s.textContent='A new version is ready. Your progress is saved first.'}
  else{b.textContent=UPD.checking?'Checking…':'Check for updates';b.classList.remove('go');s.textContent=UPD.checking?'':UPD.latest?'You have the newest version.':''}}
async function doUpdate(){ // fetch the page past every cache first, so the reload really gets the new version
  saveCk();saveProg();for(const el of [$('upd'),$('nUpd')])if(el&&el.firstChild)el.firstChild.textContent='Updating…';
  try{await fetch(location.href.split('#')[0],{cache:'reload'})}catch(e){}
  location.reload()}
function openNews(){renderNews();show('sNews');$('sNews').scrollTop=0}

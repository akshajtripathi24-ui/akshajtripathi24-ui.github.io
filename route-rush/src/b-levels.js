/* ===== 100 levels in 10 districts, passengers and tickets ===== */
const DISTRICTS=[
 {name:'Old Town',col:'#c8553d',blurb:'Narrow old streets, gentle traffic and lots of older riders.',h:[7.6,11],w:{rain:.12},tr:[.35,.7],tall:[9,22],st:[0,1,4,5],lim:50,mix:{adult:5,senior:4,child:1,student:1,tourist:2,pass:2},tree:.8,
  words:['Cathedral','Clock Tower','Gatehouse','Cobblestone','Guildhall','Abbey','Market Cross','Old Mill','Castle Hill','Bell Lane']},
 {name:'Riverside',col:'#2a9d8f',blurb:'Showers roll in off the river. Wet roads mean longer braking.',h:[10.5,15.5],w:{rain:.75},tr:[.45,.8],tall:[10,30],st:[0,1,3,5],lim:50,mix:{adult:5,senior:2,child:1,student:2,tourist:2,pass:3},tree:.9,
  words:['Riverside','Willow Bank','Boathouse','Weir','Towpath','Kingfisher','Bridge Street','Lock Gate','Meadow','Water Lane']},
 {name:'University',col:'#6d597a',blurb:'Students everywhere and full buses between lectures.',h:[8,13],w:{rain:.25},tr:[.5,.85],tall:[12,30],st:[1,3,4,5],lim:50,mix:{adult:2,student:8,senior:1,child:1,tourist:1,pass:3},tree:.8,
  words:['Campus','Library','Science Park','Lecture Hall','Student Union','Observatory','Chancellor','Botanic','Quad','Graduate']},
 {name:'Harbour',col:'#1f6fb2',blurb:'Early fog over the docks, delivery trucks and ferry crowds.',h:[5.8,8.2],w:{fog:.75,rain:.2},tr:[.5,.85],tall:[10,26],st:[1,3,4],lim:50,mix:{adult:6,senior:1,child:1,student:1,tourist:3,pass:3},tree:.4,trucks:1,
  words:['Harbour','Lighthouse','Dockside','Ferry Pier','Fish Quay','Anchor','Container','Breakwater','Customs House','Seagull']},
 {name:'Downtown',col:'#3a3f47',blurb:'Rush hour between glass towers, with heavy traffic at every junction.',h:[16.6,18.4],w:{rain:.2},tr:[.9,1.3],tall:[26,85],st:[2,2,3,5],lim:50,mix:{adult:6,pass:6,student:1,senior:1,child:0,tourist:2},tree:.5,
  words:['Downtown','Central','Exchange','Tower','Plaza','Financial','Metro','Skyline','Civic','Grand Avenue']},
 {name:'Suburbs',col:'#5a8f3a',blurb:'Wide quiet roads, the school run and lots of children.',h:[7.5,9],w:{rain:.2},tr:[.3,.6],tall:[7,13],st:[0,1,4],lim:50,mix:{adult:3,child:7,senior:2,student:1,pass:2,tourist:0},tree:1,
  words:['Maple','Primrose','Orchard','School Run','Greenway','Hilltop','Oakwood','Cherry Tree','Park Estate','Sunnyside']},
 {name:'Market District',col:'#e07b1a',blurb:'Vans parked everywhere, roadworks and busy shoppers.',h:[10,16],w:{rain:.3},tr:[.6,1],tall:[9,24],st:[0,1,3,4],lim:50,mix:{adult:6,senior:3,child:1,student:1,tourist:2,pass:2},tree:.5,parked:1.6,works:1.6,
  words:['Market','Bazaar','Corn Exchange','Butchers Row','Spice Lane','Arcade','Flea Market','Wholesale','Bakers Row','Fruit Hall']},
 {name:'Airport Link',col:'#118ab2',blurb:'A fast road to the terminals, with tourists, luggage and day passes.',h:[11,20],w:{rain:.25},tr:[.6,1],tall:[8,40],st:[2,3],lim:70,mix:{tourist:7,adult:4,pass:2,student:1,senior:1,child:1},tree:.5,fast:1.2,
  words:['Airport','Terminal','Runway','Departures','Arrivals','Skyport','Jetway','Cargo','Concourse','Hangar']},
 {name:'Winter Heights',col:'#8ecae6',blurb:'Snow on the ground and ice on the road. Be gentle on the pedals.',h:[8,16],w:{snow:1},tr:[.35,.7],tall:[9,28],st:[0,1,4,5],lim:40,mix:{adult:5,senior:2,child:2,student:2,tourist:1,pass:3},tree:.8,
  words:['Frost','Snowfield','Icicle','Pine Ridge','Glacier','Sleigh','Winter Park','Ski Lodge','Chalet','Aurora']},
 {name:'Night Lines',col:'#14213d',blurb:'The last buses of the night, in drizzle and mist.',h:[21.6,26.5],w:{rain:.5,fog:.35},tr:[.4,.8],tall:[12,50],st:[0,1,2,3],lim:50,mix:{adult:6,student:3,pass:2,senior:1,child:0,tourist:1},tree:.6,
  words:['Midnight','Moonlight','Owl','Lantern','Starlight','Nightingale','Neon','Late Show','Dawn Patrol','Last Orders']}];
const SUFFIX=['Loop','Line','Circular','Link','Hopper','Express','Shuttle','Sprinter','Rider','Flyer'];
const LEVELS=[];
DISTRICTS.forEach((D,d)=>{for(let n=0;n<10;n++){
  const id=d*10+n+1,r=seeded(id*977+13),k=(id-1)/99,fin=n===9;
  const wx={rain:0,snow:0,fog:0};
  if(D.w.snow)wx.snow=.7+r()*.3;
  if(D.w.rain&&r()<D.w.rain)wx.rain=+(.55+r()*.45).toFixed(2);
  if(D.w.fog&&r()<D.w.fog)wx.fog=+(.35+r()*.4).toFixed(2);
  const hour=lerp(D.h[0],D.h[1],r());
  const stops=Math.min(13,4+Math.floor(k*6)+(n%3===2?1:0)+(fin?2:0));
  const traffic=lerp(D.tr[0],D.tr[1],n/9)*(.9+k*.3)*(fin?1.15:1);
  const word=D.words[n]+' '+SUFFIX[(n*3+d)%SUFFIX.length];
  LEVELS.push(Object.assign({id,d,n,fin,name:word,route:String((d+1)*10+n),district:D.name,hour,traffic,parked:(.25+k*.5)*(D.parked||1),works:Math.min(.8,(.06+k*.34)*(D.works||1)),
    stops,limit:D.lim,sched:(6.9-k*1.3)*(D.fast||1)*(wx.snow?.86:1)*(wx.fog?.92:1),tall:D.tall,styles:D.st,mix:D.mix,tree:D.tree,trucks:D.trucks||0},wx));
}});
const ENDLESS={id:0,d:-1,name:'Endless shift',route:'99',district:'All over town',desc:'Drive until the bus is wrecked or five stops are missed. Day turns to night and the weather changes as you go.',
  hour:9,rain:0,snow:0,fog:0,traffic:.8,parked:.5,works:.25,stops:Infinity,limit:50,sched:6.5,tall:[10,48],styles:[0,1,2,3,4,5],mix:{adult:5,child:2,student:2,senior:2,tourist:2,pass:3},tree:.8,trucks:0,cycle:true};
function timeWord(h){h=((h%24)+24)%24;return h<5.5||h>=21?'Night':h<7.5?'Dawn':h<11.5?'Morning':h<16?'Afternoon':h<18.6?'Evening':'Sunset'}
function trafficWord(t){return t<.55?'Light traffic':t<.85?'Steady traffic':t<1.1?'Busy traffic':'Heavy traffic'}
function weatherWord(l){return l.snow?'Snow':l.fog&&l.rain?'Rain and fog':l.fog?'Fog':l.rain?'Rain':'Dry'}
function lvDesc(l){if(l.cycle)return l.desc;const D=DISTRICTS[l.d];
  return (l.n===0?D.blurb+' ':'')+(l.fin?'The district final: more stops and more traffic. ':'')+l.stops+' stops, '+trafficWord(l.traffic).toLowerCase()+', '+weatherWord(l).toLowerCase()+'.'}
const STOPNAMES=['Maple Avenue','Harbour Street','Library','Market Square','Elm Road','Riverside','City Hall','Station Road','Park Lane','Museum','General Hospital','Oak Street','Victoria Bridge','Cathedral','College','Mill Lane','Bakers Row','Old Town Gate','Clock Tower','Fish Market','Theatre','Kings Parade','Canal Walk','Rose Gardens','Union Square','Hill Street','Sports Centre','Ferry Terminal',
  'Post Office','Fire Station','Zoo Gates','Swimming Pool','Town Hall','High Street','Chapel Road','Queens Road','Water Tower','Art Gallery','Railway Arches','Lighthouse Road','Science Park','Bus Garage','Primary School','Shopping Centre','Botanic Gardens','North Gate','South Quay','Windmill Hill','Cricket Ground','Cinema'];

/* passengers and tickets */
const TICKETS=[{k:'adult',n:'Adult',f:2.5},{k:'child',n:'Child',f:1.2},{k:'student',n:'Student',f:1.5},{k:'senior',n:'Senior',f:1},{k:'day',n:'Day pass',f:6},{k:'pass',n:'Scan pass',f:0}];
const TNAME={adult:'Adult single',child:'Child single',student:'Student single',senior:'Senior single',day:'Day pass',pass:'Pass checked'};
function wantTicket(type){return type==='tourist'?'day':type}
const SAYS={
  adult:['One to {d}, please.','Single to {d}.','{d}, please.','Hi! Just to {d}.','A ticket to {d}, thanks.'],
  child:['Child ticket to {d}, please!','I\'m eight! Going to {d}.','One for me to {d}. I\'m in year four.'],
  student:['Student ticket to {d}. Here\'s my ID.','{d}, please. I\'ve got my student card.','Student fare to {d}?'],
  senior:['Senior fare to {d}, please.','Here\'s my senior card. {d}, please.','{d}, please. I\'m 76, you know.'],
  tourist:['A day pass, please! We\'re sightseeing.','Can I get a ticket for the whole day?','Day ticket, please. Is {d} nice?'],
  pass:['I\'ve got a monthly pass.','Just tapping my pass.','Season pass. Morning!','Pass holder, thanks.']};
function whoText(L){const a=L.acc;
  if(L.type==='child')return 'A child with a school bag';
  if(L.type==='student')return 'A young person with a backpack';
  if(L.type==='senior')return 'An older person with a walking stick';
  if(L.type==='tourist')return a.includes('suitcase')?'A visitor with a sun hat and a suitcase':'A visitor with a sun hat and a camera';
  if(a.includes('hivis'))return 'A builder in a hi-vis vest';
  if(a.includes('suit'))return 'Someone in a smart suit';
  if(a.includes('lanyard'))return 'A commuter with a lanyard';
  return 'An adult';}
const COMPLAIN={pass:'No need, I have a monthly pass!',child:'But I\'m only eight! A child ticket, please.',senior:'I\'m a pensioner. Senior fare, please.',student:'I\'m a student, look, here\'s my card.',day:'I wanted a ticket for the whole day!',adult:'Oh, that\'s not me. Just a normal adult ticket.'};

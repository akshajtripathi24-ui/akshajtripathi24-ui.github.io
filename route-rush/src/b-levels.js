/* ===== 300 levels in 30 districts, passengers and tickets ===== */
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
  words:['Midnight','Moonlight','Owl','Lantern','Starlight','Nightingale','Neon','Late Show','Dawn Patrol','Last Orders']},
 // ---- v4.2: twenty more districts, levels 101 to 300 ----
 {name:'Chinatown',col:'#d1342f',blurb:'Lanterns, crowds and steady evening trade on tight streets.',h:[16,20.5],w:{rain:.25},tr:[.6,1],tall:[10,30],st:[0,2,3,5],lim:50,mix:{adult:5,tourist:4,senior:2,student:2,pass:2,child:1},tree:.4,parked:1.4,
  words:['Lantern','Dragon Gate','Jade','Red Pavilion','Tea House','Lotus','Silk Road','Golden Bell','Bamboo','Moon Gate']},
 {name:'Industrial Estate',col:'#7a6a55',blurb:'Early shifts, mist and lorries everywhere. Workers in hi-vis fill the bus.',h:[5.4,7.4],w:{fog:.6,rain:.3},tr:[.45,.8],tall:[8,18],st:[1,3,4],lim:50,mix:{adult:8,pass:4,student:1,senior:0,child:0,tourist:0},tree:.2,trucks:1.6,works:1.4,
  words:['Foundry','Gasworks','Steelyard','Rivet','Kiln','Crane','Boiler','Forge','Depot Yard','Smelter']},
 {name:'Seafront',col:'#3fa7d6',blurb:'Promenade breezes, sudden showers and day trippers with buckets and spades.',h:[11,18],w:{rain:.4},tr:[.4,.8],tall:[7,20],st:[0,1,4,5],lim:50,mix:{tourist:6,adult:4,child:3,senior:2,pass:1,student:1},tree:.5,
  words:['Promenade','Pier','Lighthouse','Sandcastle','Seagull','Boardwalk','Rock Pool','Bandstand','Beach Hut','Esplanade']},
 {name:'Hospital Quarter',col:'#2a9d6f',blurb:'Patients, visitors and nurses on shift. Smooth driving matters most here.',h:[8,15],w:{rain:.3},tr:[.5,.85],tall:[10,34],st:[1,2,3],lim:40,mix:{senior:6,adult:4,pass:3,child:1,student:1,tourist:0},tree:.7,
  words:['Infirmary','Clinic','Maternity','Outpatients','Physio','Pharmacy','Ward Nine','Recovery','Bluebell','Nightingale']},
 {name:'Stadium',col:'#4b2e83',blurb:'Match day. Crowds at every stop and heavy traffic around the ground.',h:[17.5,19.8],w:{rain:.35},tr:[.9,1.35],tall:[9,26],st:[1,2,3,4],lim:50,mix:{adult:7,student:3,child:2,pass:2,tourist:2,senior:1},tree:.4,parked:1.5,
  words:['Kick Off','Terrace','Turnstile','Final Whistle','Penalty','Extra Time','Half Time','Grandstand','Floodlight','Derby Day']},
 {name:'Garden Village',col:'#6a994e',blurb:'Leafy lanes, cottage gardens and very polite passengers.',h:[9,16],w:{rain:.2},tr:[.25,.55],tall:[6,11],st:[0,4,5],lim:40,mix:{senior:5,adult:3,child:3,pass:1,student:1,tourist:1},tree:1,
  words:['Rose Arbour','Foxglove','Orchard','Willow','Hollyhock','Primrose','Meadow','Lavender','Bluebell Wood','Honeysuckle']},
 {name:'Tech Park',col:'#00a6a6',blurb:'Glass offices and the morning commute. Almost everyone has a pass.',h:[7.2,9.4],w:{rain:.2,fog:.15},tr:[.7,1.1],tall:[14,48],st:[2,3],lim:50,mix:{pass:8,adult:4,student:2,senior:0,child:0,tourist:0},tree:.6,
  words:['Silicon','Data','Circuit','Server','Pixel','Quantum','Fibre','Byte','Cloud','Startup']},
 {name:'Cathedral Hill',col:'#8d6e63',blurb:'Morning mist round the spires, tourists and choir boys.',h:[6.5,10],w:{fog:.7},tr:[.35,.7],tall:[9,22],st:[0,1,4,5],lim:40,mix:{tourist:5,senior:3,adult:3,child:2,pass:1,student:1},tree:.7,
  words:['Spire','Cloister','Chapter House','Vestry','Choir','Belfry','Nave','Crypt','Lantern Tower','Close']},
 {name:'Canal Quarter',col:'#4a7c8c',blurb:'Towpaths, lock gates and a steady drizzle over the water.',h:[10,17],w:{rain:.7},tr:[.45,.8],tall:[9,24],st:[0,1,3,5],lim:50,mix:{adult:5,student:3,tourist:2,pass:2,senior:2,child:1},tree:.8,
  words:['Lock Gate','Towpath','Narrowboat','Wharf','Swing Bridge','Basin','Aqueduct','Mooring','Heron','Lockkeeper']},
 {name:'Theatre Land',col:'#a4133c',blurb:'Bright lights and late crowds pouring out after the shows.',h:[21.4,23.8],w:{rain:.35},tr:[.6,1],tall:[12,40],st:[0,2,3,5],lim:50,mix:{tourist:4,adult:6,student:2,pass:2,senior:1,child:0},tree:.4,
  words:['Encore','Curtain Call','Matinee','Footlights','Stage Door','Overture','Interval','Box Office','Spotlight','Finale']},
 {name:'Northern Hills',col:'#90a4ae',blurb:'Snowy villages high above the city. Take the bends gently.',h:[8,15],w:{snow:1},tr:[.25,.55],tall:[6,14],st:[0,4,5],lim:40,mix:{adult:4,senior:3,child:3,pass:2,student:1,tourist:1},tree:.9,
  words:['Summit','Ridge','Pine','Fell','Snowcap','Tarn','Crag','Larch','Highland','Moorland']},
 {name:'Lakeside',col:'#5b8bd0',blurb:'Fog lifting off the water and lazy morning traffic.',h:[6.2,10.5],w:{fog:.75},tr:[.3,.65],tall:[7,18],st:[0,1,4,5],lim:50,mix:{tourist:3,adult:4,senior:3,child:2,pass:2,student:1},tree:.9,
  words:['Jetty','Boathouse','Reed Bed','Swan','Marina','Kingfisher','Shoreline','Lily Pad','Ferry Slip','Mirror Water']},
 {name:'Ring Road',col:'#f28f3b',blurb:'Fast wide roads round the city, and heavy traffic at every junction.',h:[7.5,18.5],w:{rain:.3},tr:[.85,1.3],tall:[8,30],st:[2,3],lim:70,mix:{adult:6,pass:4,student:2,senior:1,child:1,tourist:1},tree:.3,fast:1.25,trucks:1,
  words:['Orbital','Bypass','Flyover','Interchange','Slip Road','Gyratory','Overpass','Underpass','Junction','Cloverleaf']},
 {name:'Old Mill Town',col:'#9c6644',blurb:'Wet cobbles, steep terraces and red-brick mills.',h:[8,16],w:{rain:.8},tr:[.35,.7],tall:[8,20],st:[0,1,4],lim:40,mix:{adult:4,senior:4,child:2,student:1,pass:2,tourist:1},tree:.6,
  words:['Loom','Spindle','Mill Race','Weaver','Cotton','Waterwheel','Chimney','Bobbin','Shuttle','Warehouse']},
 {name:'Festival Fields',col:'#ff9f1c',blurb:'Summer festival week: music, tents and huge crowds of visitors.',h:[12,20.5],w:{rain:.25},tr:[.6,1.05],tall:[6,16],st:[0,4,5],lim:50,mix:{tourist:6,student:5,adult:3,child:1,pass:1,senior:0},tree:.8,parked:1.6,
  words:['Main Stage','Wristband','Bunting','Encore','Glitter','Headliner','Campfire','Ferris Wheel','Food Truck','Sunset Set']},
 {name:'Midnight Express',col:'#22223b',blurb:'The all-night service through fog and drizzle. Quiet roads, sleepy riders.',h:[23.6,28.5],w:{rain:.5,fog:.5},tr:[.3,.6],tall:[12,50],st:[0,1,2,3],lim:50,mix:{adult:6,student:3,pass:2,senior:0,child:0,tourist:1},tree:.6,
  words:['Witching Hour','Owl Run','Graveyard Shift','Small Hours','Insomnia','Night Bus','Twilight','Stargazer','Moonrise','First Light']},
 {name:'Blizzard Pass',col:'#cfe8ef',blurb:'Heavy snow and poor grip. The hardest weather on the network.',h:[7,17],w:{snow:1,fog:.4},tr:[.3,.6],tall:[6,14],st:[0,4,5],lim:40,mix:{adult:5,senior:2,child:2,student:2,pass:2,tourist:1},tree:.9,
  words:['Avalanche','Whiteout','Snowdrift','Icicle','Frostbite','Glacier','Permafrost','Snowplough','Hailstone','Polar']},
 {name:'Capital Boulevard',col:'#264653',blurb:'Embassies, ministries and towers, at the height of the evening rush.',h:[16.8,18.6],w:{rain:.25},tr:[1,1.4],tall:[30,95],st:[2,3],lim:50,mix:{pass:6,adult:6,tourist:2,student:1,senior:1,child:0},tree:.5,
  words:['Parliament','Embassy','Ministry','Monument','Treasury','Senate','Plaza','Colonnade','Obelisk','Avenue Royal']},
 {name:'Coastal Highway',col:'#1d7874',blurb:'Fast cliff-top roads in wind and rain, linking the seaside towns.',h:[9,19],w:{rain:.65,fog:.25},tr:[.5,.9],tall:[6,16],st:[0,1,4],lim:70,mix:{tourist:4,adult:4,senior:2,child:2,pass:2,student:1},tree:.5,fast:1.2,
  words:['Clifftop','Headland','Cove','Breakwater','Seawall','Lookout','Smugglers','Driftwood','Tidal','Shipwreck']},
 {name:'Grand Terminal',col:'#ffd166',blurb:'The final district: everything at once, at the busiest bus station in the land.',h:[7,22],w:{rain:.4,fog:.2},tr:[1,1.45],tall:[20,90],st:[0,1,2,3,4,5],lim:50,mix:{adult:5,pass:4,tourist:3,student:2,senior:2,child:1},tree:.5,parked:1.5,works:1.5,
  words:['Concourse','Platform','Departure','Arrival','Interchange','Timetable','Rush Hour','Last Call','Grand Central','Master Driver']}];
const SUFFIX=['Loop','Line','Circular','Link','Hopper','Express','Shuttle','Sprinter','Rider','Flyer'];
const LEVELS=[];
DISTRICTS.forEach((D,d)=>{for(let n=0;n<10;n++){
  const id=d*10+n+1,r=seeded(id*977+13),k=id<=100?(id-1)/99:clamp(.5+(id-101)/199*.5,0,1),fin=n===9;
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
function wantTicket(type){return type==='tourist'?'day':type==='wheelchair'||type==='pram'||type==='bike'||type==='guide'?'adult':type}
const SAYS={
  adult:['One to {d}, please.','Single to {d}.','{d}, please.','Hi! Just to {d}.','A ticket to {d}, thanks.'],
  child:['Child ticket to {d}, please!','I\'m eight! Going to {d}.','One for me to {d}. I\'m in year four.'],
  student:['Student ticket to {d}. Here\'s my ID.','{d}, please. I\'ve got my student card.','Student fare to {d}?'],
  senior:['Senior fare to {d}, please.','Here\'s my senior card. {d}, please.','{d}, please. I\'m 76, you know.'],
  tourist:['A day pass, please! We\'re sightseeing.','Can I get a ticket for the whole day?','Day ticket, please. Is {d} nice?'],
  wheelchair:['One to {d}, please. Thanks for the ramp!','{d}, please.','Single to {d}, thank you.'],
  pram:['One to {d}, please. Mind the pram!','Single to {d}. Thanks for waiting.'],
  bike:['{d}, please. It folds up, I promise.','Single to {d}. Is the bike OK here?'],
  guide:['Could you tell me when we reach {d}, please?','{d}, please. Is there a seat near the front?'],
  pass:['I\'ve got a monthly pass.','Just tapping my pass.','Season pass. Morning!','Pass holder, thanks.']};
function whoText(L){const a=L.acc;
  if(L.type==='wheelchair')return 'Someone in a wheelchair';
  if(L.type==='pram')return 'A parent with a pram';
  if(L.type==='bike')return 'A cyclist with a folding bike';
  if(L.type==='guide')return 'Someone with a guide dog';
  if(L.type==='child')return 'A child with a school bag';
  if(L.type==='student')return 'A young person with a backpack';
  if(L.type==='senior')return 'An older person with a walking stick';
  if(L.type==='tourist')return a.includes('suitcase')?'A visitor with a sun hat and a suitcase':'A visitor with a sun hat and a camera';
  if(a.includes('hivis'))return 'A builder in a hi-vis vest';
  if(a.includes('suit'))return 'Someone in a smart suit';
  if(a.includes('lanyard'))return 'A commuter with a lanyard';
  return 'An adult';}
const COMPLAIN={pass:'No need, I have a monthly pass!',child:'But I\'m only eight! A child ticket, please.',senior:'I\'m a pensioner. Senior fare, please.',student:'I\'m a student, look, here\'s my card.',day:'I wanted a ticket for the whole day!',adult:'Oh, that\'s not me. Just a normal adult ticket.'};

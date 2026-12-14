/* ===== v4.3: fifty more buses, each built and furnished by the same model builder ===== */
(function moreBuses(){
  const base=id=>BUSES.find(b=>b.id===id);
  // [id, name, base, changes, description]
  const L=[
  ['citylite','City Lite','city',{L:11.2,paint:'#e63946',seatCol:'#1d3557',acc:1.75,unlock:40},'A lighter take on the City Classic. Nippy and easy to place.'],
  ['metro12','Metro 12','city',{paint:'#457b9d',stripe:'#f1faee',seatCol:'#e63946',top:18,unlock:44},'The workhorse of the metro fleet, with a smart stripe.'],
  ['suburb','Suburban Star','city',{L:12.4,paint:'#2a9d8f',stripe:'#e9c46a',seatCol:'#264653',brk:6.4,unlock:48},'Long-wheelbase single-decker for the leafy routes.'],
  ['tri','Tri-Door Metro','city',{L:13.2,doors:[[1.3,1.2],[6.4,1.3],[10.6,1.2]],wb:6.6,paint:'#ffb703',seatCol:'#023047',acc:1.6,unlock:52},'Three doors for fast boarding on busy city lines.'],
  ['lowrider','Low Rider','city',{fl:.3,H:3.05,paint:'#8338ec',stripe:'#ffbe0b',seatCol:'#3a0ca3',agil:1.05,unlock:56},'Extra-low floor and a sporty paint job.'],
  ['county','County Rambler','midi',{L:10.6,paint:'#606c38',stripe:'#fefae0',seatCol:'#283618',top:17.5,unlock:60},'A tough midi for twisting country lanes.'],
  ['hopper2','Hopper Mk2','midi',{L:9.6,paint:'#fb8500',seatCol:'#023047',agil:1.16,unlock:64},'Short, sharp and very easy to turn.'],
  ['village','Village Link','mini',{L:8.4,doors:[[1.25,1]],paint:'#588157',seatCol:'#344e41',unlock:68},'A small bus that keeps villages connected.'],
  ['dart','City Dart','mini',{L:8,paint:'#ef476f',seatCol:'#073b4c',acc:2.15,agil:1.3,unlock:72},'The quickest mini in the depot.'],
  ['minivan','Minibus 16','mini',{L:7,H:2.7,Wd:2.15,wb:3.8,paint:'#f8f9fa',stripe:'#1f6fb2',seatCol:'#212529',acc:2.2,agil:1.34,unlock:76},'A sixteen-seat minibus for the quietest routes.'],
  ['ddcity','Metro Decker','dd',{paint:'#1d3557',stripe:'#e63946',seatCol:'#457b9d',unlock:80},'A modern double-decker in navy and red.'],
  ['ddlong','Tri-Axle Decker','dd',{L:12.8,doors:[[1.3,1.2],[6.8,1.2]],wb:6.5,paint:'#6a040f',stripe:'#ffba08',seatCol:'#370617',acc:1.25,agil:.8,unlock:86},'A long three-axle double-decker that carries a crowd.'],
  ['ddev','Electric Decker','dd',{fuel:'Battery',acc:1.7,top:16,paint:'#e9eef2',stripe:'#2adf6a',seatCol:'#1d6f63',unlock:92},'A battery double-decker: quiet, smooth and clean.'],
  ['ddheritage','Heritage Decker','dd',{L:9.6,doors:[[1.3,1.1]],wb:5,front:'classic',paint:'#7f0000',stripe:'#f1e3c6',seatCol:'#7a3b2e',top:14,acc:1.15,unlock:98},'A classic front-engined decker with chrome and a split screen.'],
  ['ddsight','Sightseer','opentop',{paint:'#2d6a4f',stripe:'#ffd166',seatCol:'#e76f51',unlock:104},'An open-top tour bus in racing green.'],
  ['ddnight','Night Owl Decker','dd',{paint:'#14213d',stripe:'#fca311',seatCol:'#3a3f47',unlock:110},'The late-night double-decker, dark blue with amber trim.'],
  ['ddhydro','Hydrogen Decker','dd',{fuel:'Hydrogen',acc:1.6,top:16,paint:'#118ab2',stripe:'#e9eef2',seatCol:'#264653',unlock:118},'Fuel-cell power on two decks.'],
  ['bendy','Bendy Metro','artic',{paint:'#e85d04',seatCol:'#2d4b8e',unlock:126},'A bright orange articulated bus for the trunk routes.'],
  ['bendyev','Electric Bendy','artic',{fuel:'Battery',roof:'battery',acc:1.8,top:17.5,paint:'#f1f1f1',stripe:'#2adf6a',seatCol:'#1d6f63',unlock:134},'An articulated battery bus with a long silent glide.'],
  ['bendylong','Mega Bendy','artic',{L:11.6,artic:7.6,rdoors:[[3.4,1.3]],paint:'#9d0208',seatCol:'#370617',acc:1.35,agil:.88,unlock:142},'Nineteen metres of bus. Plan every turn.'],
  ['bendytrolley','Trolley Bendy','artic',{fuel:'Overhead wire',roof:'trolley',acc:1.85,paint:'#386641',stripe:'#f2e8cf',seatCol:'#5a4a3f',unlock:150},'An articulated trolleybus on the overhead wires.'],
  ['brt','Rapid Transit','artic',{paint:'#c1121f',stripe:'#fdf0d5',seatCol:'#003049',top:18,acc:1.55,unlock:158},'Built for fast bus-rapid-transit lines.'],
  ['evshort','Electric Midi','midi',{fuel:'Battery',roof:'battery',acc:2.2,paint:'#d8f3dc',stripe:'#2d6a4f',seatCol:'#1b4332',unlock:166},'A short battery bus for town centres.'],
  ['evlong','Electric Long','ev',{L:13.2,doors:[[1.3,1.2],[6.6,1.3],[10.7,1.2]],wb:6.7,paint:'#caf0f8',stripe:'#0077b6',seatCol:'#03045e',unlock:174},'A long three-door battery bus.'],
  ['evmini','Electric Mini','mini',{fuel:'Battery',acc:2.3,paint:'#b7e4c7',stripe:'#081c15',seatCol:'#2d6a4f',unlock:182},'A tiny electric shuttle that whispers through traffic.'],
  ['evsport','Volt Sprinter','ev',{top:20.5,acc:2.45,agil:1.12,paint:'#3a0ca3',stripe:'#4cc9f0',seatCol:'#7209b7',unlock:190},'The fastest-accelerating bus on the network.'],
  ['solar','Solar Glider','ev',{roof:'battery',paint:'#ffd60a',stripe:'#003566',seatCol:'#001d3d',unlock:198},'Solar panels on the roof top up its battery.'],
  ['trolley2','Trolley Classic','trolley',{L:11,front:'classic',paint:'#bc4749',stripe:'#f2e8cf',seatCol:'#6a4c3a',top:16,unlock:206},'A heritage-style trolleybus with chrome trim.'],
  ['trolley3','Trolley Metro','trolley',{L:12.6,paint:'#0081a7',stripe:'#fdfcdc',seatCol:'#00afb9',unlock:214},'A modern trolleybus for the hilly lines.'],
  ['h2midi','Hydrogen Midi','hydrogen',{L:10.4,doors:[[1.25,1.1],[5.4,1.2]],wb:5.1,paint:'#48cae4',stripe:'#023e8a',seatCol:'#03045e',unlock:222},'A compact fuel-cell bus.'],
  ['h2coach','Hydrogen Coach','coach',{fuel:'Hydrogen',roof:'h2',acc:1.7,paint:'#e0fbfc',stripe:'#3d5a80',seatCol:'#293241',unlock:230},'An intercity coach that runs on hydrogen.'],
  ['coachlux','Luxury Liner','coach',{L:13.4,wb:6.9,H:3.8,paint:'#1b1b1b',stripe:'#d4af37',seatCol:'#5c0a0a',top:21.5,unlock:240},'Leather seats, gold trim and a smooth highway ride.'],
  ['coachexp','Express Coach','coach',{paint:'#d62828',stripe:'#fcbf49',seatCol:'#003049',top:22,acc:1.6,unlock:250},'The motorway express: the fastest top speed in the depot.'],
  ['coachmid','Midi Coach','coach',{L:10,wb:5.2,paint:'#f4f1de',stripe:'#e07a5f',seatCol:'#3d405b',agil:1,unlock:260},'A small coach for day trips and private hire.'],
  ['coachdd','Double-Deck Coach','dd',{front:'coach',seats:'coach',L:12.6,H:4.2,doors:[[1.4,1]],wb:6.4,paint:'#2b2d42',stripe:'#8d99ae',seatCol:'#ef233c',top:20,acc:1.3,unlock:270},'Two decks of reclining coach seats.'],
  ['school2','School Shuttle','school',{L:9.6,wb:5.1,paint:'#ffc300',seatCol:'#3e6b48',agil:1.02,unlock:280},'A short school bus for small villages.'],
  ['school3','Activity Bus','school',{paint:'#ffffff',stripe:'#d00000',seatCol:'#1d3557',unlock:290},'White with a red stripe: used for trips and clubs.'],
  ['schoolflat','Flat-Front School Bus','city',{front:'school',fl:.9,belt:1.7,seats:'bench',paint:'#f2b705',stripe:'#111111',seatCol:'#3e6b48',top:16,acc:1.5,unlock:300},'A flat-fronted school bus with bench seats.'],
  ['heritage2','Vintage Coachline','heritage',{L:10.4,paint:'#264653',stripe:'#e9c46a',seatCol:'#7a3b2e',unlock:315},'A 1950s coach-built bus in teal and cream.'],
  ['heritage3','Market Day Classic','heritage',{paint:'#386641',stripe:'#f2e8cf',seatCol:'#6a4c3a',unlock:330},'A country bus that has run on market day for sixty years.'],
  ['heritage4','Seaside Rover','heritage',{paint:'#0077b6',stripe:'#ffffff',seatCol:'#023e8a',unlock:345},'A cheerful old bus for the coast road.'],
  ['airport2','Terminal Express','airport',{L:12.4,doors:[[1.35,1.5],[5.4,1.5],[9.4,1.5]],wb:6.1,paint:'#003049',stripe:'#fcbf49',seatCol:'#3a3f47',top:17,unlock:360},'Moves passengers and luggage between terminals.'],
  ['apron','Apron Shuttle','airport',{L:13.8,Wd:3,H:3,top:12.5,acc:1.5,paint:'#ffd60a',stripe:'#000000',seatCol:'#3a3f47',agil:.85,unlock:380},'An extra-wide airside shuttle. Mostly standing room.'],
  ['parkride','Park and Ride','city',{L:12.2,paint:'#80b918',stripe:'#ffffff',seatCol:'#2b9348',unlock:400},'Green and white, for the edge-of-town car parks.'],
  ['uni','Uni Bus','midi',{paint:'#7209b7',stripe:'#f72585',seatCol:'#3a0ca3',unlock:420},'Purple and pink, packed with students.'],
  ['hospital','Hospital Hopper','mini',{paint:'#ffffff',stripe:'#2a9d6f',seatCol:'#2a9d6f',brk:7,unlock:440},'Gentle, with extra-strong brakes for a calm ride.'],
  ['festival','Festival Bus','opentop',{paint:'#ff006e',stripe:'#ffbe0b',seatCol:'#8338ec',unlock:470},'An open-top party bus for festival week.'],
  ['snowcat','Alpine Climber','midi',{L:10,paint:'#e0e1dd',stripe:'#d00000',seatCol:'#1b263b',brk:6.6,acc:1.95,unlock:500},'Built for steep, snowy mountain roads.'],
  ['royal','Royal Tourer','coach',{paint:'#3c096c',stripe:'#d4af37',seatCol:'#240046',top:21,unlock:540},'Purple and gold, fit for a royal visit.'],
  ['golden','Golden Master','ev',{paint:'#d4af37',stripe:'#1b1b1b',seatCol:'#1b1b1b',top:21,acc:2.5,brk:7,agil:1.15,unlock:600},'The reward for master drivers: the best all-rounder of all.']];
  for(const [id,name,b,ch,desc] of L){const B=base(b),o=Object.assign({},B,ch,{id,name,desc});
    if(ch.L&&!ch.doors)o.doors=B.doors.map(([z,w],i)=>i===0?[z,w]:[Math.min(o.L-2.2,+(z*o.L/B.L).toFixed(2)),w]);
    if(ch.L&&!ch.wb)o.wb=+(B.wb*o.L/B.L).toFixed(2);
    if(!('stripe' in ch)&&B.stripe&&ch.paint)o.stripe=B.stripe;
    BUSES.push(o)}
})();
function busKind(b){return b.decks===2?'Double deck':b.artic?'Articulated':['Battery','Overhead wire','Hydrogen'].includes(b.fuel)?'Zero emission':b.front||b.seats==='airport'||b.seats==='coach'?'Coach and special':'Single deck'}

# Route Rush

A 3D city-bus driving game that runs in the browser. Play it at
https://akshajtripathi24-ui.github.io/route-rush/

Drive a bus through a 3D city that builds itself around you. Follow the GPS, take your turns,
stop at red lights, pull into named stops, open the doors and sell every rider the right ticket.

## What is in it
- **100 levels in 10 districts** (Old Town, Riverside, University, Harbour, Downtown, Suburbs,
  Market District, Airport Link, Winter Heights and Night Lines), plus an endless free-roam shift.
  Each district opens with 10 more stars. Morning, sunset and night; rain, fog and snow.
- **Routes with turns.** Every level can be driven three ways: Direct, Standard or Scenic.
  Longer routes have more turns and pay more for every kilometre driven on the route.
  Miss a turn and the GPS finds a new way (for a small fee).
- **GPS map** at the side showing the route in blue, the stops, and the next turn.
- **Tickets.** Each rider asks for one: adult, child, student, senior, day ticket or a pass.
  The wrong ticket upsets them. You can let the machine sell them for half the money.
- **13 buses**, every one with an interior: City Classic, Midi Hopper, Mini Shuttle, Double
  Decker, Electric Glider, School Bus, Articulated (bendy), Trolleybus, Intercity Coach,
  Hydrogen Hopper, Heritage Liner, Airport Shuttle and Open-Top Tour. Unlock them with stars
  and paint them in the garage, where you can also look inside.
- **Dents** sized by how hard you hit: small, medium or big. A big front hit cracks the
  windscreen. A damage diagram shows which part of the bus is hurt.
- **A real dashboard:** rev counter, speedometer with the speed limit marked, fuel or charge
  gauge, gear display, odometer and warning lamps.
- **Free camera** in every view (chase, driver cab, passenger seat, high): drag to look
  around, scroll or pinch to zoom, double-click or V to reset.
- **Working mirrors** that show the road behind, **wipers** that sweep in rain and snow, and
  an **interior screen** with the next stop and the clock.
- **Stop announcements:** a chime, then "The next stop is …" read out as you pull away.
- **Kneeling (K):** lower the bus at a stop so older riders board quickly. They walk slowly
  and complain if you forget.
- **Sirens:** ambulances, police cars and fire engines come up behind you. Keep right and
  let them pass, or pay a fine for holding them up.
- **Garage upgrades** bought with your earnings: stronger brakes, a bigger engine, a bigger
  tank, comfier seats and a ticket machine (automatic sales then pay the full fare).
- **Small details:** air-brake hiss when you stop, reverse beeper, door-closing beeps, a red
  STOP lamp on the dashboard when a rider presses the bell, cab shake from the engine and road.
- **Pavement driving:** mount the kerb (with a bump and a lean) and drive on the pavement.
  Lamp posts, trees, bins, benches and shelters are solid. People run out of the way; anyone
  you hit is thrown, tumbles and lies dazed before getting up and staggering off. It costs a
  $100 fine, and three hits in a shift get you suspended.
- **Realistic damage:** dents bend the body panels where you hit, with scraped bare metal;
  debris is thrown across the road; a hard front hit pulls the steering to one side; a badly
  damaged bus goes into limp mode (30 km/h) and smokes.
- **Endless mode:** pause and choose **End shift** to bank what you earned.

## Saving and updates
- Stars, unlocked buses, paint and earnings are saved in the browser on this device.
- Progress inside a route is saved at every stop, every 10 seconds and whenever the page is
  closed or hidden. The menu then shows a **Continue** button.
- The page checks for a new version every minute. When one is out, an **Update** button
  appears; it saves your progress and loads the new version.

## Controls
| Action | Keyboard | Phone |
| --- | --- | --- |
| Steer | ← → or A D | Drag the steering wheel |
| Gas / brake | ↑ ↓ or W S | Gas and Brake pedals |
| Indicators | Q / E | ◀ ▶ |
| Doors | Space | Doors |
| Kneel | K | Kneel |
| Tickets | 1 to 6 | Tap the ticket |
| Horn | H | Horn |
| Reverse gear | R | Gear |
| Camera | C | Camera button |
| Look around | Drag, scroll, V to reset | Drag, pinch, double-tap |
| Pause | P or Esc | Pause button |

## How it is built
- One HTML page using [three.js](https://threejs.org/) r149 from the jsDelivr CDN. All the
  buildings, buses, cars, people and textures are made in code; there are no image files.
- The city is made of straight streets joined at junctions with traffic lights. Streets ahead
  are built as you drive and old ones are removed.
- The bus uses a bicycle steering model with grip that drops in rain and snow; the articulated
  bus has a trailing rear section. Traffic follows the car ahead (the Intelligent Driver Model).

The source is split into parts in `src/`. Edit those, then run `src/build.sh` to rebuild
`index.html`.

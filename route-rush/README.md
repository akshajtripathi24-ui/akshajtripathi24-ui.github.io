# Route Rush

A 3D city-bus driving game that runs in the browser. Play it at
https://akshajtripathi24-ui.github.io/route-rush/

Drive a bus through the city, stop at red lights, pull into named stops, open the doors
for riders and keep to the timetable.

## Levels
1. **Old Town Loop**: morning, light traffic, 5 stops
2. **Riverside Rain**: wet roads, less grip, 6 stops
3. **Downtown Rush Hour**: heavy traffic and delivery vans, 7 stops
4. **Sunset Express**: faster speed limit, tighter timetable, 7 stops
5. **Night Owl**: night, drizzle and roadworks, 8 stops
6. **Endless shift**: free drive; day turns to night and the weather changes as you go

Each level gives 1 to 3 stars and unlocks the next one. Finishing level 2 unlocks the
Double Decker in the garage, and finishing level 4 unlocks the Electric Glider.

## Saving and updates
- Stars, unlocked buses and paint are saved in the browser on this device.
- Progress inside a route is saved at every stop, every 10 seconds and whenever the page is
  closed or hidden. The menu then shows a **Continue** button that picks up at the next stop
  with the same cash, riders and bus condition.
- The page checks for a new version every minute. When one is out, an **Update** button
  appears at the top; it saves your progress and loads the new version.

## Controls
| Action | Keyboard | Phone |
| --- | --- | --- |
| Steer | ← → or A D | Drag the steering wheel |
| Gas / brake | ↑ ↓ or W S | Gas and Brake pedals |
| Doors | Space or E | Doors |
| Horn | H | Horn |
| Reverse gear | R | Gear |
| Camera (chase, driver cab, high) | C | Camera button |
| Pause | P or Esc | Pause button |

## How it is built
- One HTML page using [three.js](https://threejs.org/) r149 from the jsDelivr CDN. All the
  buildings, buses, cars and textures are drawn in code; there are no image files.
- The bus uses a bicycle steering model: the wheel turns at a limited rate, turns less at
  high speed, returns to centre, and the tyres lose grip in the rain.
- Traffic follows the car ahead and stops at red lights (the Intelligent Driver Model).
- Progress is saved in the browser (localStorage).

The source is split into parts in `src/`. Edit those, then run `src/build.sh` to rebuild
`index.html`.

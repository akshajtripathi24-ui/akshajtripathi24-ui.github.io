# Rolldillo

A slingshot physics game that runs in the browser. Play it at
https://akshajtripathi24-ui.github.io/rolldillo/

Pull a rolled-up armadillo back in a forked-branch sling, let go, and knock down the wood,
sandstone and glass forts that a gang of grumpy beetles hide in. It's an original game: its own
name, characters, levels, drawings and sounds.

## What is in it
- **8 canyons,** from *First roll* to *Canyon fort*, with a horned beetle king in the last two.
  Clearing a canyon opens the next one.
- **Three armadillos.** Tap the screen (or press Space) mid-flight to use a move:
  - **Pip** has no move.
  - **Skip** (in goggles) hops again in mid-air.
  - **Thud** is the heavy one. It slams straight down with a shockwave that throws blocks
    aside.
- **Real physics** (Planck.js, a JavaScript version of the Box2D engine). Forts topple, slide
  and collapse in chains.
- **Damage.** Blocks crack as they're hit, then break. Glass breaks easily, wood takes a few
  hits and sandstone is tough. Beetles get a cracked shell before they're knocked out.
- **Scores and stars.** Points come from every block wrecked and every beetle knocked out, and
  each armadillo left over is a 10,000 bonus. Your score earns one to three stars, and your best
  score and stars are saved for each canyon.
- **Aiming help.** Dots show the start of the flight while you pull back, and the last shot's
  path stays on screen so you can adjust.
- **Sunset or night.** The canyon is at sunset in light mode and under the moon and stars in
  dark mode.
- **Phones.** On a narrow screen the camera follows your shot, and you can drag across the sky to
  look ahead at the fort.
- **Sound effects** for the sling, wood, stone and glass breaking, beetles, moves and wins.
  They're made in the browser, so there are no sound files. The speaker button turns them off.
- **Add to home screen.** It installs like an app and plays offline after the first visit.

## Controls
- **Drag** the armadillo in the sling back, aim, and let go.
- **Tap** (or press **Space**) mid-flight to use Skip's or Thud's move.
- **R** restarts the canyon. **Esc** opens the level menu.

## How it is built
- `index.html` is the whole game: HTML, CSS and JavaScript drawing on a canvas, with no image or
  sound files.
- Planck.js 1.4.3 is loaded from the jsDelivr CDN.
- `sw.js` keeps the game, the icons, Planck.js and the fonts cached for offline play, and
  `manifest.webmanifest` and the icons let you add it to a home screen.
- Progress and the sound setting are saved in the browser's local storage.

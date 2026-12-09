# Treat Trouble

A small 3D third-person arcade game that runs in the browser. You play a fluffy cream-coloured
pup in a cozy house (living room, hallway and kitchen). The owner wanders from room to room with a
leaky tote bag, and things keep tumbling out of it:

| Falls out of the bag | Effect |
| --- | --- |
| Drumstick, steak, cake, biscuit, donut | **+1 point** |
| Pencil, pushpin | **-1 heart** (then a short moment of invulnerability) |
| Kitchen knife | **Game over**, straight away |

You start with 3 hearts. Every item shows a coloured ring where it is going to land (gold for
snacks, orange for pencils and pins, red for knives) and blinks before it disappears. The bag
shakes just before something drops, and a red "!" pops up over the owner when a knife is coming.
Every 25 seconds the level goes up: the owner walks faster, drops come more often and fly
further, and knives become more common.

## Controls

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Run (relative to the camera) | `W` `A` `S` `D` or arrow keys | left joystick |
| Sprint | `Shift` | push the joystick all the way |
| Jump (hold for higher) | `Space` | Jump button |
| Turn the camera | drag the mouse or click to capture it, `Q` / `E` | drag on the screen |
| Zoom | mouse wheel | |
| Pause | `P` or `Esc` | pause button |
| Mute | `M` | sound button |

The camera follows behind the dog, slides in front of walls instead of going through them, and
fades furniture (and the owner) that would hide the dog. A marker at the screen edge points to
the owner when they are out of sight.

## Run it

`index.html` is a single self-contained file (Three.js is bundled in), so you can open it
straight from disk or host it anywhere static.

## Develop

```sh
npm install
npm run build   # src/ -> index.html
npm test        # headless Chromium smoke test: plays a scripted round, fails on console errors
npm run soak    # a few minutes of automated play, checks nothing escapes the house
```

`npm test` saves screenshots when `SHOTS=some/dir` is set.

Source layout (`src/`):

- `main.js`: game loop, rules, difficulty curve, state flow (menu, play, pause, game over)
- `house.js`: the house, furniture, box colliders, the owner's walking routes, lights
- `dog.js`: the procedurally modelled dog, its movement physics and animations
- `owner.js`: the owner and their tote bag
- `items.js`: falling items, their physics, landing rings and shadows
- `camera.js`: third-person follow camera with wall avoidance
- `physics.js`: box, cylinder, sphere and ray collision helpers
- `input.js`, `audio.js` (synthesized Web Audio sound and music), `ui.js`, `effects.js`, `textures.js`

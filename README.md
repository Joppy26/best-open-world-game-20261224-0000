[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Joppy26/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Joppy26/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

# Emberfall Vale — The Lantern Road

An original open-world courier adventure that runs entirely in a desktop
browser from static files: no build step, no libraries, no network requests,
no image or audio assets. Every sprite is painterly canvas vector art and
every chime is generated with WebAudio.

You are the hooded courier of Lantern Village. Five star shards fell across
one seamless vale (5200×3800 world units, ten named landmarks). Gather them,
deliver Elder Mira's parcel to the lighthouse keeper, relight the three
lanterns of the Lantern Road, then climb Frostpeak and kindle the summit
beacon so the whole vale can see it.

## The world

- **Lantern Village** — lit-window houses, market stalls, well, signposts (start)
- **Windmill Hill** and **Mirror Lake** — turning sails, a dock and a rowboat
- **Pinewood Forest** and the **Mushroom Grove** — deer, foxes, glowing caps
- **River Senn** — crossed at the stone bridge, lanterns on its parapets
- **Sunspire Canyon** — desert arch, mesas, cacti and old bones
- **Old Thornkeep** — ivy-clad ruined towers on the road east
- **Gullwatch Light** — red-and-white lighthouse with a rotating beam
- **Frostpeak** — snowfield, aurora nights and the summit beacon

Roads join every landmark; a golden dotted route, quest tracker with
compass and distance, a live minimap and a full parchment map (M) keep the
errand readable. A slow day–night cycle turns golden hour to dusk to
firefly night; windows and road lanterns wake as it darkens.

## Controls

| Input | Action |
| --- | --- |
| WASD / Arrow keys | Walk, drive the steam Puffcart, row the boat |
| Shift | Sprint on foot |
| E | Talk to villagers, light lanterns, kindle the beacon |
| F | Climb into / out of the Puffcart or the Mirror Lake rowboat |
| M / Tab | Parchment map of the whole vale |
| Mouse | Aim your lantern glow; click to drop a golden pin |
| H | Help overlay |
| B | Sound on/off |

The Puffcart crosses the whole vale in about a minute; on foot every road
is walkable too. Water blocks feet and wheels — cross the River Senn at
the stone bridge, or row across Mirror Lake.

## Run it

```sh
node serve.ts        # then open the printed localhost address
```

Or open `game/index.html` through any static file server. Screenshot
states are deterministic: `?shot=cover|map|drive|summit&seed=7`
(see `shots.json`).

## Layout

- `game/index.html` + `game/src/` — the game (`world.js` seeded vale,
  `render.js` vector painters, `main.js` systems/HUD/map, `audio.js` synth)
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`)
- `serve.ts` — tiny static server for local play
- `screenshots/` — four real renders; the first by name is the cover

Bounty: https://make.fun/bounty/best-open-world-game-20261224-0000

MIT licensed — see `LICENSE`.

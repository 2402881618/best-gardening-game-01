[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/2402881618/best-gardening-game-01/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/2402881618/best-gardening-game-01/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Sunny Patch — a cozy gardening game

Plant seeds, water them, chase off aphids, and harvest ripe crops to sell through
four seasons. A complete 2D canvas game that runs offline in a desktop browser
from its own files — no build step, no network requests. Built for the
[make.fun best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200).

## How to play

- **Plant:** pick a seed in the Seed Shop (left), click an empty bed.
- **Water:** pick the watering can (`Q`) and click a bed. Crops only grow in moist
  soil; dry crops wilt, then die. Rain waters everything for free.
- **Harvest:** pick the glove (`E`) and click a ripe crop, then sell the basket
  (`S` or the Sell button).
- **Pests & weeds:** aphids stop growth — spray them off (`R`). Weeds block
  planting — pull them with the glove.
- **Seasons:** each season has favourite crops that grow 50% faster and sell for
  25% more. Winter belongs to hardy kale.
- **Goals:** finish garden goals for coin bonuses and level up to unlock
  strawberries, kale and pumpkins.
- **End the day** with `Space` or the End Day button and see the overnight report.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Click beds, shop, tools and buttons |
| `1`–`7` | Select a seed |
| `Q` / `E` / `R` | Watering can / glove / bug spray |
| Arrow keys + `Enter` | Move the bed cursor and use the tool |
| `Space` | End the day |
| `S` | Sell the harvest basket |
| `M` | Mute / unmute |
| `H` | Help |

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots were staged with `?shot=start|play|harvest|autumn&seed=N` (see
`shots.json`); each scene plays the real rules forward from a fresh world.

## Layout

- `game/` — the game itself: `index.html` plus ES modules under `src/`
  (`world.js` rules, `render.js` drawing, `input.js` controls, `crops.js` crop
  data, `shots.js` screenshot scenes, `audio.js` synthesised sounds,
  `random.js` seeded RNG)
- `screenshots/` — 4 screenshots of the game, taken in a desktop browser
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes the dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).

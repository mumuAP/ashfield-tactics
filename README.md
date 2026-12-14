# ashfield-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mumuAP/ashfield-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mumuAP/ashfield-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

## Ashfield · The Cinder March

Lead five travellers across Willow Ford, through Copperwood and into Cinder Keep. Pin a raider on the far bank, light the meadow under their boots, or send them into the river with Shield Rush. Each chapter lasts at most 24 rounds. The squad regroups at full health between battles.

| Chapter | Objective | Field notes |
| --- | --- | --- |
| Willow Ford | Defeat all five raiders | Bridges are choke points. Water adds 6 damage to a successful push. |
| Copperwood | Clear the ridge | Break sight with walls, use forest cover and cleanse the Shaman's hex. |
| Cinder Keep | Defeat the Regent | Avoid ember pits. At half health the Regent gains power, movement and range. |

## Play offline

Use Node 22.18 or later. Run `node serve.ts` and visit http://localhost:8080 in desktop Chrome. If the port is busy run `node serve.ts --port 18372` and visit http://127.0.0.1:18372 instead. ES modules need a static server. No installation or internet connection is needed.

The gold portrait acts first. Click a blue tile for a provisional move, then pick a skill and click a legal target. Stripes show reach. Hover over a destination to see potential strikes, or over a target to preview the hit chance and damage. A red dotted route and solid arrow show the next enemy plan against your current formation. The forecast changes as you move. The white triangle marks facing.

Try Pin Shot followed by Kestrel's Backstab. Protect the advance with Oathguard, then have the Oracle use Clear Sky on a pinned ally. Fireball and Flame Line target the ground, including empty cells. Move before aiming these skills. Their fire spreads through grass and burns both sides. The Ranger can gain an extra tile of range from a height, then use Deadeye on a later turn without moving.

| Controls | Action |
| --- | --- |
| Mouse or arrows and F | Choose a tile |
| 1, 2, 3 | Basic attack or skill |
| Z or right click | Undo uncommitted movement |
| Tab or click a portrait | Inspect movement and attack range |
| Esc | Cancel selection or close a panel |
| 4, Space, Enter | Wait and commit movement |
| H, then left or right | Manual, squad tactics and enemy guide |
| M, L | Toggle sound, read the battle log |
| Enter after battle | Advance, retry the chapter or start a new campaign |

## Reproduce

The default seed is 1. Append `?seed=71` for another sequence. Try `?shot=battle&seed=1`, `?shot=combo&seed=1`, `?shot=boss&seed=1` or `?shot=victory&seed=1` to replay legal actions up to a scene. The third capture uses the alias `duel`. Alternate seeds may end the campaign earlier.

With the local server running, `node tools/capture.mjs 18372` captures the scripted scenes and plays all chapters via Chrome input events. It also tests defeat and retry. Run `node tools/selfplay.mjs` for deterministic duels and rule checks. Run `node tools/verify.mjs` to verify local references, image sizes and identical output from two clean builds.

Run `MAKEFUN_OUTPUT_DIR=out node main.ts` in a POSIX shell. In PowerShell set `$env:MAKEFUN_OUTPUT_DIR='out'` then run `node main.ts`. The output contains the static game, browser images and dossier. All sprites and landscapes are drawn with Canvas.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>

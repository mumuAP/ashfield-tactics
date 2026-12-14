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

The gold portrait acts now. Small bars show health, and a gold divider marks the start of the next round. Click a blue dot to preview a move. A white trail shows the route, with costs on mud and hazardous tiles. Gold brackets mark targets you could attack from there. Choose a skill and click a legal target to commit. Stripes show skill range. Ground spells and Dash take priority over walking, so move with a basic attack selected first.

Hover over a target to see damage, accuracy and the chance of a knockout. White sections of health bars show the minimum damage if the attacks hit. The KO chance includes misses. Small triangles show facing. A side attack adds 2 damage, a rear attack adds 3, and both add 5 percentage points to accuracy. Rotate before waiting to protect your back. Attacking turns the unit toward the target.

### Reading the field

- **Next enemy** — The dashed line predicts movement. The arrow marks the intended attack. A gold link indicates an interception. The forecast assumes intervening allies wait, accounts for fire at the round boundary and updates when your formation changes.
- **Danger** — Press T to count how many different foes could reach a tile with a move and basic attack from the current formation. Each foe counts once. Gold flame rings show where the current fire will spread at round end.
- **Fire** — Fireball and Flame Line can ignite empty grass. Crossing fire costs 3 HP, and units still on fire at round end lose another 3. New flames start hurting occupants the following round. Ember pits only cost HP on entry. To cast across allies or Dash onto a lethal tile, confirm the same tile twice. Esc cancels the warning.
- **Combinations** — Pin a raider with the Ranger and use Kestrel's Backstab for double base damage. A Shield Rush can drive a survivor into the river or a burning tile. Oathguard intercepts one hit on an adjacent ally before the Warden acts again. Clear Sky removes pin, douses the tile and grants two extra movement points.

| Controls | Action |
| --- | --- |
| Click, or arrows then F | Explore and confirm a tile |
| N | Cycle legal targets for the selected skill |
| 1, 2, 3 | Basic attack or skill |
| R or click the facing label | Rotate clockwise |
| Z or right click | Undo movement and rotation before committing |
| T or click Danger | Toggle enemy reach and fire spread |
| Tab or click a portrait | Inspect movement and attack range |
| Esc | Cancel selection or close a panel |
| 4, Space, Enter | Wait and commit the current position and facing |
| H, then left or right | Manual, squad tactics and enemy guide |
| M | Mute or unmute synthesized sound |
| L, then left or right | Page through the latest 60 battle events |
| Enter after battle | Advance, retry the chapter or start a new campaign |

Help and the battle log pause enemy actions. Press Esc to return. The game follows the system's reduced-motion preference, including changes during play. A live text region describes the cursor, orders, incoming attacks, help pages and results for screen readers.

## Reproduce

The default seed is 1. Append `?seed=71` for another sequence. Try `?shot=battle&seed=1`, `?shot=combo&seed=1`, `?shot=boss&seed=1` or `?shot=victory&seed=1` to replay legal actions up to a scene. The third capture uses the alias `duel`. Alternate seeds may end the campaign earlier.

With the local server running on port 18372, run `node tools/capture.mjs 18372`. It uses a temporary browser profile under `.tmp/`, records the scenes at 1280 × 800 and plays all chapters with keyboard and mouse events. It checks player turns against the rules engine, exercises defeat and retry, and writes the four JPEGs after the tests pass. Use `CHROME_PATH` to specify a browser executable if needed.

Run `node tools/selfplay.mjs` for 72 AI battles across three maps and twelve seeds, with each match replayed to compare action traces. It also checks skill interactions, hazards, intent forecasts, UI placement and the final round. Run `node tools/verify.mjs` to check local references, screenshots, source and image inclusion in the dossier, and byte equality across two fresh builds and an in-place rebuild.

Run `MAKEFUN_OUTPUT_DIR=out node main.ts` in a POSIX shell. In PowerShell set `$env:MAKEFUN_OUTPUT_DIR='out'` then run `node main.ts`. Use a fresh destination if the build reports stale files. The output contains the static game, browser images and dossier. All sprites and landscapes are drawn with Canvas.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>

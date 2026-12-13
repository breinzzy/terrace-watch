# terrace-watch

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/breinzzy/terrace-watch/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/breinzzy/terrace-watch/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**TERRACE WATCH — flood beasts downhill: 7 maps, 6 wardens, 18 abilities, 5 beast kinds + boss, 6 terrains, 12 draft tools, enemy intents & hit forecasts shown.**

Sari keeps the sluice gates her grandfather built above Kawah Rimba. The
harvest festival is seven dawns away, and the beasts of the mist want the
water first. Command six named wardens — Sari the Sluice Keeper, Bimo the
Bamboo Spearman, Tini the Lantern Bearer, Joko the Mud Runner, Ratna the
Kite Archer and Pak Darma the Drum Elder — across terraced rice fields in 3D.

- **Positioning is priced, in the open:** higher terrace +10 hit, bamboo
  cover −20, water channels slow movement and carry Sari's flood. Every
  attack previews hit chance, damage, each modifier by name, and the
  counterattack before AP is spent; a miss log names the modifier that
  caused it.
- **18 abilities that combine:** open the sluice to flood beasts downhill,
  brace Bimo's spear for overwatch, flare and light a target for everyone,
  snare and oil the mud, rally an ally with the drum, rain a kite volley.
- **5 beast kinds that hunt differently:** charging Ember Boars, flying
  Mist Herons that strike and slip away, armoured Rootbacks that root
  wardens, Silt Husks throwing from cover, and the Drowned Buffalo boss
  of festival dawn.
- **A campaign, not a loop:** 7 dawns with rout, defend-the-gates and
  survive objectives, a pick-1-of-3 tool draft between dawns (sets of two
  switch bonuses on), grades per dawn, and a harvest debrief recorder.
- **Enemy intents are telegraphed:** the next beasts to act announce gate
  rushes, charges, roots and the buffalo stomp with damage/hit forecasts
  before you commit AP.
- **Initiative turn order** is shown as a ribbon and is the real order;
  2 AP per activation, move and range overlays that never hide the board.

Three.js vendored locally, no network, synthesised WebAudio sound.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Mouse: click a blue tile to move, a beast in red range to attack, ability
buttons then a gold tile. Keyboard: `Tab` inspect, arrows + `Enter`,
`1-3` abilities, `E` wait, `Esc` cancel.

---
<sub>Entered on [make.fun](https://make.fun/?ref=rp1x5e31&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>

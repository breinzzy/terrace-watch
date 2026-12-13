// Deterministic screenshot states (?shot=cover|boss|draft|debrief).
// Each is a real late-game moment built by the game's own code: a dawn-5
// battle with move/range overlays and a damage preview, the dawn-7
// Drowned Buffalo boss fight, the between-dawn draft, and the debrief.

import { buildBattle, pushLog } from './state.js';
import { draftChoices } from './campaign.js';

function wound(battle, name, hp) {
  const unit = battle.units.find((u) => u.name === name);
  if (unit) unit.hp = hp;
  return unit;
}

function setActive(battle, name) {
  const unit = battle.units.find((u) => u.name === name);
  battle.order = battle.units.filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || (a.side === b.side ? 0 : a.side === 'warden' ? -1 : 1));
  const i = battle.order.indexOf(unit);
  if (i > 0) {
    battle.order.splice(i, 1);
    battle.order.unshift(unit);
  }
  battle.turnIndex = 0;
  return unit;
}

export function applyShot(campaign, shot) {
  if (shot === 'cover') {
    // Dawn 5, round 4: Ratna on high terrace, kite up, previewing a
    // High Shot into the boar storm below. Boar Weather, both gates up.
    campaign.missionIndex = 4;
    campaign.tools = ['bronzeValve', 'reedSandals', 'bambooTips', 'stormLantern'];
    const battle = buildBattle(campaign, 4);
    battle.round = 4;
    const ratna = setActive(battle, 'Ratna');
    ratna.x = 1; ratna.y = 3; ratna.hp = 17;
    const bimo = wound(battle, 'Bimo', 27); bimo.x = 2; bimo.y = 5;
    wound(battle, 'Sari', 21); wound(battle, 'Tini', 18);
    wound(battle, 'Joko', 20); wound(battle, 'Pak Darma', 24);
    const boar = battle.units.find((u) => u.kindId === 'boar');
    boar.x = 4; boar.y = 4; boar.hp = 13;
    const rootback = battle.units.find((u) => u.kindId === 'rootback');
    rootback.x = 5; rootback.y = 3; rootback.hp = 29;
    battle.gates[0].hp = 31; battle.gates[1].hp = 40;
    battle.log = [
      'Bimo braces his spear — first beast to move in reach gets struck.',
      'Tini MISSES Mist Heron (63%, rolled 81) — Bamboo stand cover −20.',
      'Sari — Open the Sluice! Ember Boar takes 8 in the channel.',
      'Ember Boar charges Bimo for 9 (charge +4).',
      '— Round 4 of 7 —',
    ];
    return { battle, hover: { x: boar.x, y: boar.y }, mode: 'battle' };
  }
  if (shot === 'boss') {
    // Dawn 7, round 5: the Drowned Buffalo in the channel, festival
    // lanterns lit, Ratna previewing a High Shot at the boss while
    // Sari stands ready to flood it downhill (floods heal it — the
    // log and intents say so, so the choice is priced in the open).
    campaign.missionIndex = 6;
    campaign.tools = ['bronzeValve', 'reedSandals', 'bambooTips', 'wovenVests', 'stormLantern'];
    const battle = buildBattle(campaign, 6);
    battle.round = 5;
    const ratna = setActive(battle, 'Ratna');
    ratna.x = 2; ratna.y = 4; ratna.hp = 19;
    const sari = wound(battle, 'Sari', 24); sari.x = 4; sari.y = 5;
    const bimo = wound(battle, 'Bimo', 27); bimo.x = 4; bimo.y = 4;
    const tini = wound(battle, 'Tini', 18); tini.x = 3; tini.y = 6;
    const joko = wound(battle, 'Joko', 22); joko.x = 7; joko.y = 5;
    const darma = wound(battle, 'Pak Darma', 29); darma.x = 6; darma.y = 6;
    const buffalo = battle.units.find((u) => u.kindId === 'buffalo');
    buffalo.x = 5; buffalo.y = 3; buffalo.hp = 38;
    const boar = battle.units.find((u) => u.kindId === 'boar');
    boar.x = 3; boar.y = 2; boar.hp = 11;
    const boar2 = battle.units.filter((u) => u.kindId === 'boar')[1];
    if (boar2) { boar2.x = 8; boar2.y = 3; boar2.hp = 18; }
    const heron = battle.units.find((u) => u.kindId === 'heron');
    if (heron) { heron.x = 6; heron.y = 1; heron.hp = 9; }
    battle.gates[0].hp = 26; battle.gates[1].hp = 40;
    battle.log = [
      'The Drowned Buffalo stomps — the terrace shakes!',
      'Sari holds the sluice: a flood would heal the Buffalo. Not yet.',
      'Bimo braces his spear — first beast to move in reach gets struck.',
      'Tini flares the Buffalo — lit, +15 to hit it.',
      '— Round 5 of 10 · festival dawn —',
    ];
    return { battle, hover: { x: buffalo.x, y: buffalo.y }, mode: 'battle' };
  }
  if (shot === 'draft') {
    campaign.missionIndex = 3;
    campaign.tools = ['bronzeValve', 'bambooTips', 'stormLantern'];
    const battle = buildBattle(campaign, 3);
    battle.round = 6;
    battle.grade = 'A';
    battle.result = { win: true, reason: 'The terraces are clear.' };
    battle.phase = 'draft';
    battle.draftChoices = draftChoices(campaign);
    battle.units.filter((u) => u.side === 'beast').forEach((u) => { u.hp = 0; u.alive = false; });
    wound(battle, 'Sari', 19); wound(battle, 'Bimo', 24); wound(battle, 'Ratna', 14);
    return { battle, mode: 'draft' };
  }
  if (shot === 'debrief') {
    campaign.missionIndex = 6;
    campaign.tools = ['bronzeValve', 'reedSandals', 'bambooTips', 'wovenVests', 'stormLantern', 'elderDrumskin'];
    campaign.stats = { kills: 38, damage: 512, hits: 74, shots: 96, gatesLost: 1, rounds: 41, floods: 9 };
    campaign.perWarden = {
      sari: { damage: 86, kills: 6, healed: 44 },
      bimo: { damage: 128, kills: 11, healed: 0 },
      tini: { damage: 64, kills: 4, healed: 12 },
      joko: { damage: 92, kills: 8, healed: 0 },
      ratna: { damage: 118, kills: 7, healed: 0 },
      darma: { damage: 24, kills: 2, healed: 58 },
    };
    campaign.missionResults = [
      { name: 'Dawn 1 — First Mist', rounds: 5, grade: 'S', win: true },
      { name: 'Dawn 2 — Herons at the Gate', rounds: 6, grade: 'A', win: true },
      { name: 'Dawn 3 — Two Gates, One Hill', rounds: 7, grade: 'A', win: true },
      { name: 'Dawn 4 — The Silt Choir', rounds: 6, grade: 'S', win: true },
      { name: 'Dawn 5 — Boar Weather', rounds: 7, grade: 'B', win: true },
      { name: 'Dawn 6 — The Night the River Rose', rounds: 6, grade: 'A', win: true },
      { name: 'Dawn 7 — Festival of the Last Gate', rounds: 8, grade: 'S', win: true },
    ];
    const battle = buildBattle(campaign, 6);
    battle.result = { win: true, reason: 'The Drowned Buffalo sinks back into the river. Festival dawn is saved — the lanterns go up over Kawah Rimba.' };
    battle.phase = 'debrief';
    return { battle, mode: 'debrief' };
  }
  return null;
}

export function logShotNote(battle) {
  pushLog(battle, 'Screenshot state: a real moment of the game code.');
}

// Campaign and battle state. One object the HUD, AI and 3D view all read.

import { GRID_W, GRID_H, WARDENS, BEASTS, MISSIONS, AP_PER_TURN } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newCampaign(seed = 20261213) {
  return {
    seed,
    rng: mulberry32(seed),
    missionIndex: 0,
    tools: [],
    wardenHp: {},          // carried between dawns, healed a little
    stats: { kills: 0, damage: 0, hits: 0, shots: 0, gatesLost: 0, rounds: 0, floods: 0 },
    perWarden: {},         // id -> { damage, kills, healed }
    missionResults: [],    // { name, rounds, grade }
    log: [],
  };
}

const TILE_OF = { '.': 'terrace', W: 'water', B: 'bamboo', L: 'lantern', R: 'rock', S: 'sluice' };

export function tileHeight(x, y) {
  // Terraces step down toward the viewer; a gentle cross-slope keeps
  // neighbouring tiles at different heights so elevation is a decision.
  return (GRID_H - 1 - y) * 0.34 + ((x * 7 + y * 3) % 3) * 0.07;
}

export function buildBattle(campaign, missionIndex) {
  const mission = MISSIONS[missionIndex];
  const tiles = [];
  const gates = [];
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const kind = TILE_OF[mission.layout[y][x]] || 'terrace';
      const tile = { x, y, kind, height: tileHeight(x, y), oil: 0, trap: false };
      tiles.push(tile);
      if (kind === 'sluice') gates.push({ x, y, hp: 40, maxHp: 40, id: `gate-${x}-${y}` });
    }
  }
  if (campaign.tools.includes('gateChains')) gates.forEach((g) => { g.hp += 10; g.maxHp += 10; });

  const units = [];
  WARDENS.forEach((w, i) => {
    const [x, y] = mission.wardens[i];
    const maxHp = w.hp + (campaign.tools.includes('wovenVests') ? 4 : 0);
    const carried = campaign.wardenHp[w.id];
    units.push({
      uid: `w-${w.id}`, side: 'warden', kindId: w.id, name: w.name, role: w.role,
      x, y, hp: Math.min(maxHp, carried ?? maxHp), maxHp,
      move: w.move, speed: w.speed, weapon: { ...w.weapon },
      color: w.color, accent: w.accent, prop: w.prop, line: w.line,
      abilities: w.abilities, cooldowns: {}, ap: AP_PER_TURN, moved: 0,
      effects: {}, overwatch: false, alive: true, facing: -1,
    });
    campaign.perWarden[w.id] ??= { damage: 0, kills: 0, healed: 0 };
  });
  const ratna = units.find((u) => u.kindId === 'ratna');
  if (campaign.tools.includes('dawnKite') && ratna) { ratna.weapon.max += 1; ratna.weapon.hit += 10; }
  if (campaign.tools.includes('bambooTips')) {
    units.forEach((u) => { if (u.kindId === 'bimo' || u.kindId === 'ratna') u.weapon.dmg += 2; });
  }

  mission.beasts.forEach(([kindId, x, y], i) => {
    const b = BEASTS[kindId];
    units.push({
      uid: `b-${kindId}-${i}`, side: 'beast', kindId, name: b.name, role: b.text,
      x, y, hp: b.hp, maxHp: b.hp, move: b.move, speed: b.speed,
      weapon: { name: b.name, min: 1, max: b.range, dmg: b.dmg, hit: b.hit },
      color: b.color, accent: b.accent, prop: b.prop, flies: !!b.flies,
      armor: b.armor || 0, boss: !!b.boss, abilities: [], cooldowns: {},
      ap: AP_PER_TURN, moved: 0, effects: {}, overwatch: false, alive: true, facing: 1,
    });
    if (campaign.tools.includes('mistBell')) units[units.length - 1].effects.slow = 1;
  });

  const battle = {
    mission, missionIndex, tiles, gates, units,
    round: 1, order: [], turnIndex: 0, phase: 'battle',
    selectedAbility: null, hover: null, cursor: { x: 5, y: 4 },
    log: [`${mission.name}. ${mission.brief}`],
    result: null, draftChoices: [], banner: null,
  };
  startRound(campaign, battle, true);
  return battle;
}

export function tileAt(battle, x, y) {
  if (x < 0 || y < 0 || x >= GRID_W || y >= GRID_H) return null;
  return battle.tiles[y * GRID_W + x];
}

export function unitAt(battle, x, y) {
  return battle.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

export function gateAt(battle, x, y) {
  return battle.gates.find((g) => g.x === x && g.y === y) || null;
}

export function activeUnit(battle) {
  return battle.order[battle.turnIndex] || null;
}

// Turn order is initiative: speed decides, wardens win ties. The ribbon
// in the HUD is this exact list, so what the player plans around is real.
export function startRound(campaign, battle, first = false) {
  battle.order = battle.units
    .filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || (a.side === b.side ? 0 : a.side === 'warden' ? -1 : 1));
  battle.turnIndex = 0;
  battle.order.forEach((u) => {
    u.ap = AP_PER_TURN;
    u.moved = 0;
    u.overwatch = false;
    Object.keys(u.cooldowns).forEach((k) => { if (u.cooldowns[k] > 0) u.cooldowns[k]--; });
  });
  if (setCount(campaign, 'Drum') >= 2) {
    const firstWarden = battle.order.find((u) => u.side === 'warden');
    if (firstWarden) firstWarden.ap += 1;
  }
  if (!first) pushLog(battle, `— Round ${battle.round} of ${battle.mission.rounds} —`);
}

export function setCount(campaign, set) {
  return campaign.tools.filter((id) => toolSet(id) === set).length;
}

import { TOOLS } from './config.js';
function toolSet(id) {
  const tool = TOOLS.find((t) => t.id === id);
  return tool ? tool.set : '';
}

export function pushLog(battle, text) {
  battle.log.unshift(text);
  battle.log = battle.log.slice(0, 9);
}

export function objectiveText(battle) {
  const m = battle.mission;
  const beastsLeft = battle.units.filter((u) => u.side === 'beast' && u.alive).length;
  const gatesUp = battle.gates.filter((g) => g.hp > 0).length;
  if (m.objective === 'rout') return `Defeat every beast — ${beastsLeft} left`;
  if (m.objective === 'defend') return `Keep sluice gates standing — ${gatesUp}/${battle.gates.length} up, round ${battle.round}/${m.rounds}`;
  if (m.objective === 'survive') return `Survive the rising river — round ${battle.round}/${m.rounds}, ${beastsLeft} beasts`;
  return `Bring down the Drowned Buffalo — ${beastsLeft} beasts on the hill`;
}

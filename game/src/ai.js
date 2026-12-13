// Beast AI. Each kind hunts differently: boars charge in straight
// lines, herons strike and slip away, rootbacks root wardens in place,
// husks keep range 4 and cover, the buffalo stomps and breaks gates.
// Beasts on defend missions go for the gates; the rest hunt wardens,
// preferring the wounded and the ones standing in the open.

import { tileAt, pushLog } from './state.js';
import { reachableTiles, manhattan, canAttackFrom, previewAttack } from './grid.js';
import { resolveAttack, damageGate, dealDamage, onUnitMoved, checkBattleEnd } from './combat.js';

function scoreTarget(battle, beast, target) {
  let score = 100 - target.hp;                       // finish the wounded
  const tile = tileAt(battle, target.x, target.y);
  if (tile.kind === 'bamboo') score -= 18;           // cover is respected
  if (target.effects.lit) score += 10;
  if (target.kindId === 'sari' || target.kindId === 'tini') score += 8;
  return score;
}

function bestMoveToward(campaign, battle, beast, goals) {
  const reach = reachableTiles(campaign, battle, beast);
  let best = null;
  for (const entry of reach.values()) {
    const tile = tileAt(battle, entry.x, entry.y);
    let score = -entry.cost * 0.4 + tile.height * 2;
    if (tile.kind === 'bamboo') score += 6;
    if (tile.kind === 'water' && beast.kindId !== 'buffalo') score -= 5;
    for (const goal of goals) {
      const d = manhattan(entry.x, entry.y, goal.x, goal.y);
      score += Math.max(0, 14 - d * 2.2);
      const probe = { ...beast, x: entry.x, y: entry.y };
      if (canAttackFrom(battle, probe, goal)) score += 26;
    }
    if (!best || score > best.score) best = { ...entry, score };
  }
  return best;
}

function moveBeast(campaign, battle, beast, entry) {
  if (!entry || entry.path.length === 0) return;
  beast.moved += entry.path.length;
  const from = { x: beast.x, y: beast.y };
  beast.x = entry.x; beast.y = entry.y;
  beast.facing = entry.x >= from.x ? 1 : -1;
  battle.events ??= [];
  battle.events.push({ type: 'move', unit: beast, path: entry.path, from });
  onUnitMoved(campaign, battle, beast);
}

// One beast activation: up to 2 AP of move / attack / special, decided
// in the open so the log explains every choice.
export function runBeastTurn(campaign, battle, beast) {
  let guard = 0;
  while (beast.alive && beast.ap > 0 && !battle.result && guard++ < 4) {
    const wardens = battle.units.filter((u) => u.side === 'warden' && u.alive);
    const gates = battle.gates.filter((g) => g.hp > 0);
    const wantsGates = battle.mission.objective === 'defend' &&
      (beast.kindId === 'boar' || beast.kindId === 'rootback' || beast.kindId === 'buffalo');

    // Buffalo stomp: every adjacent warden shakes.
    if (beast.kindId === 'buffalo') {
      const adjacent = wardens.filter((w) => manhattan(beast.x, beast.y, w.x, w.y) === 1);
      if (adjacent.length >= 2 && beast.ap >= 1) {
        beast.ap -= 1;
        pushLog(battle, 'The Drowned Buffalo stomps — the terrace shakes!');
        adjacent.forEach((w) => dealDamage(campaign, battle, beast, w, 6, 'stomp'));
        checkBattleEnd(campaign, battle);
        continue;
      }
    }

    // Attack a gate if beside one and that is the mission.
    const nearGate = gates.find((g) => manhattan(beast.x, beast.y, g.x, g.y) === 1);
    if (wantsGates && nearGate) {
      beast.ap -= 1;
      damageGate(campaign, battle, nearGate, beast.weapon.dmg, beast.name);
      checkBattleEnd(campaign, battle);
      continue;
    }

    // Attack the best warden in reach.
    const inReach = wardens
      .filter((w) => canAttackFrom(battle, beast, w))
      .sort((a, b) => scoreTarget(battle, beast, b) - scoreTarget(battle, beast, a));
    if (inReach.length) {
      const target = inReach[0];
      beast.ap -= 1;
      const straight = beast.moved >= 3;
      resolveAttack(campaign, battle, beast, target, { charge: straight });
      // Rootback roots; heron slips away after striking.
      if (beast.kindId === 'rootback' && target.alive) {
        target.effects.rooted = 1;
        pushLog(battle, `Roots hold ${target.name} in place next turn.`);
      }
      if (beast.kindId === 'heron' && beast.ap > 0) {
        beast.ap -= 1;
        const away = bestMoveToward(campaign, battle, beast,
          gates.length ? gates : [{ x: beast.x, y: 0 }]);
        if (away) moveBeast(campaign, battle, beast, away);
        pushLog(battle, 'The Mist Heron slips back into the mist.');
      }
      continue;
    }

    // Otherwise move toward the goal that matters.
    const goals = wantsGates && gates.length ? gates : wardens;
    const entry = bestMoveToward(campaign, battle, beast, goals);
    beast.ap -= 1;
    if (entry && entry.path.length) {
      moveBeast(campaign, battle, beast, entry);
    } else {
      pushLog(battle, `${beast.name} waits in the mist.`);
      break;
    }
  }
  beast.ap = 0;
}

// Telegraphed enemy intents: what each beast will try on its next
// activation, shown before the player commits AP — gate rushes on
// defend dawns, the buffalo stomp, boar charges, heron slip-aways,
// rootback roots, husk cover shots, and the damage/hit forecast.
export function previewBeastIntent(battle, beast) {
  const wardens = battle.units.filter((u) => u.side === 'warden' && u.alive);
  const gates = battle.gates.filter((g) => g.hp > 0);
  const wantsGates = battle.mission.objective === 'defend' &&
    (beast.kindId === 'boar' || beast.kindId === 'rootback' || beast.kindId === 'buffalo');
  if (beast.kindId === 'buffalo') {
    const adjacent = wardens.filter((w) => manhattan(beast.x, beast.y, w.x, w.y) === 1);
    if (adjacent.length >= 2) return 'STOMP next: 6 dmg to every adjacent warden';
  }
  if (wantsGates && gates.length) {
    const gate = gates.sort((a, b) =>
      manhattan(beast.x, beast.y, a.x, a.y) - manhattan(beast.x, beast.y, b.x, b.y))[0];
    return `rushing the sluice gate · ${beast.weapon.dmg} dmg per smash`;
  }
  const nearest = wardens.sort((a, b) =>
    manhattan(beast.x, beast.y, a.x, a.y) - manhattan(beast.x, beast.y, b.x, b.y))[0];
  if (!nearest) return '';
  const preview = previewAttack({ tools: [] }, battle, beast, nearest);
  const verb = { boar: 'charging', heron: 'diving on', rootback: 'rooting',
    husk: 'throwing silt at', buffalo: 'hunting' }[beast.kindId] || 'hunting';
  return `${verb} ${nearest.name} · ${preview.dmg} dmg at ${preview.hit}% if it reaches`;
}

export function enemyIntents(battle, count = 3) {
  return battle.order
    .filter((u) => u.side === 'beast' && u.alive)
    .slice(0, count)
    .map((beast) => ({ name: beast.name, hp: beast.hp, intent: previewBeastIntent(battle, beast) }));
}

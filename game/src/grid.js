// Grid maths: movement reach (Dijkstra over terrain costs), attack
// range rings, line of sight, and the hit-chance preview the player
// reads before committing. Positioning is the game, so this file is
// where positioning is priced.

import { GRID_W, GRID_H, TERRAIN } from './config.js';
import { tileAt, unitAt, gateAt } from './state.js';

export const key = (x, y) => `${x},${y}`;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
export const inGrid = (x, y) => x >= 0 && y >= 0 && x < GRID_W && y < GRID_H;

export function effectiveMove(unit) {
  let move = unit.move;
  if (unit.effects.slow) move -= 2;
  if (unit.effects.rooted) move = 0;
  return Math.max(0, move);
}

// Tiles a unit can reach with one move action, with the cheapest path
// to each. Water and bamboo cost 2 (reed sandals make water cost 1),
// climbing a full terrace costs +1, beasts block, allies can be passed.
export function reachableTiles(campaign, battle, unit) {
  const budget = effectiveMove(unit);
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, path: [] }]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0, path: [] }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inGrid(nx, ny)) continue;
      const tile = tileAt(battle, nx, ny);
      const terrain = TERRAIN[tile.kind];
      if (terrain.blocks && !unit.flies) continue;
      if (tile.kind === 'sluice') continue;
      const occupant = unitAt(battle, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      let step = unit.flies ? 1 : terrain.moveCost;
      if (tile.kind === 'water' && campaign.tools.includes('reedSandals') && unit.side === 'warden') step = 1;
      const climb = tile.height - tileAt(battle, cur.x, cur.y).height;
      if (!unit.flies && climb > 0.3) step += 1;
      const cost = cur.cost + step;
      if (cost > budget) continue;
      const seen = best.get(key(nx, ny));
      if (seen && seen.cost <= cost) continue;
      const entry = { x: nx, y: ny, cost, path: [...cur.path, { x: nx, y: ny }] };
      best.set(key(nx, ny), entry);
      frontier.push(entry);
    }
  }
  // Cannot end on an occupied tile.
  for (const [k, entry] of best) {
    const occupant = unitAt(battle, entry.x, entry.y);
    if (occupant && occupant !== unit) best.delete(k);
  }
  best.delete(key(unit.x, unit.y));
  return best;
}

// Tiles inside a weapon or ability range ring (Manhattan), for the
// red overlay. The overlay is translucent so the board stays readable.
export function rangeTiles(unit, min, max) {
  const tiles = [];
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const d = manhattan(unit.x, unit.y, x, y);
      if (d >= min && d <= max) tiles.push({ x, y });
    }
  }
  return tiles;
}

// Sight line between tile centres; rock and sluice gates block it,
// bamboo does not (it gives cover instead). High ground sees over rock.
export function hasLineOfSight(battle, ax, ay, bx, by) {
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
  const fromHeight = tileAt(battle, ax, ay).height;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(ax + ((bx - ax) * i) / steps);
    const y = Math.round(ay + ((by - ay) * i) / steps);
    if ((x === ax && y === ay) || (x === bx && y === by)) continue;
    const tile = tileAt(battle, x, y);
    if (tile && (tile.kind === 'rock' || tile.kind === 'sluice') && tile.height >= fromHeight - 0.2) {
      return false;
    }
  }
  return true;
}

// The full preview: every modifier named, so a miss is never a mystery.
// Returns { hit, dmg, reasons: [{label, delta}], counter }.
export function previewAttack(campaign, battle, attacker, target, opts = {}) {
  const weapon = opts.weapon || attacker.weapon;
  const reasons = [];
  let hit = weapon.hit;
  reasons.push({ label: `${weapon.name} base`, delta: weapon.hit });

  const aTile = tileAt(battle, attacker.x, attacker.y);
  const tTile = tileAt(battle, target.x, target.y);
  const heightDiff = aTile.height - tTile.height;
  if (heightDiff > 0.25) { hit += 10; reasons.push({ label: 'higher terrace', delta: 10 }); }
  if (heightDiff < -0.25) { hit -= 10; reasons.push({ label: 'shooting uphill', delta: -10 }); }

  const dist = manhattan(attacker.x, attacker.y, target.x, target.y);
  if (dist > 1 && !opts.ignoreCover) {
    const cover = TERRAIN[tTile.kind].cover;
    if (cover) { hit -= cover; reasons.push({ label: `${TERRAIN[tTile.kind].name} cover`, delta: -cover }); }
  }
  if (attacker.effects.blind) { hit -= 30; reasons.push({ label: 'blinded by flare', delta: -30 }); }
  if (attacker.effects.mudded) { hit -= 25; reasons.push({ label: 'mud in the eyes', delta: -25 }); }
  if (attacker.effects.guided) { hit += 15; reasons.push({ label: 'guiding light', delta: 15 }); }
  if (target.effects.lit) { hit += 15; reasons.push({ label: 'target lit', delta: 15 }); }
  if (opts.bonusHit) { hit += opts.bonusHit; reasons.push({ label: opts.bonusLabel || 'ability', delta: opts.bonusHit }); }

  let dmg = opts.dmg ?? weapon.dmg;
  if (attacker.effects.warBeat) dmg += 3;
  if (attacker.kindId === 'boar' && attacker.moved >= 3 && opts.charge) dmg += 4;
  if (target.armor) dmg = Math.max(1, dmg - target.armor);
  if (target.side === 'warden' && tTile.kind === 'bamboo' &&
      campaign.tools.filter((id) => ['bambooTips', 'wovenVests', 'thornSnares'].includes(id)).length >= 2) {
    dmg = Math.max(1, dmg - 2);
  }
  if (target.effects.lit && campaign.tools.filter((id) => ['stormLantern', 'festivalOil', 'dawnKite'].includes(id)).length >= 2) dmg += 2;

  // Counterattack: the target answers if the attacker stands in its reach.
  let counter = null;
  if (!opts.noCounter && target.alive && dist >= target.weapon.min && dist <= target.weapon.max) {
    counter = { dmg: Math.max(1, Math.round(target.weapon.dmg / 2)), hit: Math.max(30, target.weapon.hit - 15) };
  }
  return {
    hit: Math.max(5, Math.min(98, hit)),
    dmg, reasons, counter,
    kills: dmg >= target.hp,
    dist,
  };
}

export function canAttackFrom(battle, attacker, target, weapon = attacker.weapon) {
  const dist = manhattan(attacker.x, attacker.y, target.x, target.y);
  if (dist < weapon.min || dist > weapon.max) return false;
  if (dist > 1 && !hasLineOfSight(battle, attacker.x, attacker.y, target.x, target.y)) return false;
  return true;
}

export function pushUnit(battle, unit, dx, dy, tiles) {
  let pushed = 0, blocked = false;
  for (let i = 0; i < tiles; i++) {
    const nx = unit.x + dx, ny = unit.y + dy;
    if (!inGrid(nx, ny) || unitAt(battle, nx, ny) || gateAt(battle, nx, ny) ||
        tileAt(battle, nx, ny).kind === 'rock') { blocked = true; break; }
    unit.x = nx; unit.y = ny; pushed++;
  }
  return { pushed, blocked };
}

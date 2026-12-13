// Combat resolution: attacks with named hit modifiers, all 18 warden
// abilities, gate damage, deaths, and the win/lose check. Every result
// is logged in words the player can learn from ("MISS — bamboo cover").

import { ABILITIES } from './config.js';
import { tileAt, unitAt, gateAt, pushLog, setCount } from './state.js';
import { manhattan, previewAttack, pushUnit, inGrid } from './grid.js';

export function emit(battle, event) {
  battle.events ??= [];
  battle.events.push(event);
}

export function dealDamage(campaign, battle, source, target, amount, why) {
  if (!target.alive) return 0;
  target.hp -= amount;
  emit(battle, { type: 'damage', unit: target, amount, why });
  if (source && source.side === 'warden') {
    campaign.stats.damage += amount;
    campaign.perWarden[source.kindId].damage += amount;
  }
  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    emit(battle, { type: 'death', unit: target });
    pushLog(battle, target.side === 'beast'
      ? `${target.name} is driven off the terrace!`
      : `${target.name} is down — carried to the lantern post.`);
    if (source && source.side === 'warden' && target.side === 'beast') {
      campaign.stats.kills++;
      campaign.perWarden[source.kindId].kills++;
    }
  }
  return amount;
}

export function healUnit(campaign, battle, source, target, amount) {
  const healed = Math.min(amount, target.maxHp - target.hp);
  target.hp += healed;
  emit(battle, { type: 'heal', unit: target, amount: healed });
  if (source && source.side === 'warden') campaign.perWarden[source.kindId].healed += healed;
  return healed;
}

export function damageGate(campaign, battle, gate, amount, sourceName) {
  gate.hp -= amount;
  emit(battle, { type: 'gate', gate, amount });
  pushLog(battle, `${sourceName} smashes the sluice gate — ${Math.max(0, gate.hp)}/${gate.maxHp} HP.`);
  if (gate.hp <= 0 && !gate.counted) {
    gate.counted = true;
    campaign.stats.gatesLost++;
    pushLog(battle, 'A sluice gate breaks! Water pours where it should not.');
  }
}

// One attack roll. The preview the player saw is the roll that happens:
// same modifiers, named again in the log when it misses.
export function resolveAttack(campaign, battle, attacker, target, opts = {}) {
  const preview = previewAttack(campaign, battle, attacker, target, opts);
  if (attacker.side === 'warden') campaign.stats.shots++;
  const roll = Math.floor(campaign.rng() * 100) + 1;
  const hit = roll <= preview.hit;
  emit(battle, { type: 'attack', attacker, target, hit, ranged: preview.dist > 1 });
  if (hit) {
    if (attacker.side === 'warden') campaign.stats.hits++;
    dealDamage(campaign, battle, attacker, target, preview.dmg, opts.why || attacker.weapon.name);
    pushLog(battle, `${attacker.name} hits ${target.name} for ${preview.dmg} (${preview.hit}%, rolled ${roll}).`);
  } else {
    const worst = preview.reasons.filter((r) => r.delta < 0).sort((a, b) => a.delta - b.delta)[0];
    pushLog(battle, `${attacker.name} MISSES ${target.name} (${preview.hit}%, rolled ${roll})${worst ? ` — ${worst.label} ${worst.delta}` : ''}.`);
    emit(battle, { type: 'miss', unit: target });
  }
  // Counterattack at half strength, if the target still stands in reach.
  if (preview.counter && target.alive && !opts.noCounter) {
    const cRoll = Math.floor(campaign.rng() * 100) + 1;
    if (cRoll <= preview.counter.hit) {
      dealDamage(campaign, battle, target, attacker, preview.counter.dmg, 'counter');
      pushLog(battle, `${target.name} counters ${attacker.name} for ${preview.counter.dmg}.`);
    } else {
      pushLog(battle, `${target.name} counters and misses.`);
    }
  }
  checkBattleEnd(campaign, battle);
  return { hit, preview };
}

// Ability targeting rules, shared by HUD highlighting and resolution.
export function abilityTargets(battle, unit, abilityId) {
  const ability = ABILITIES[abilityId];
  const targets = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 11; x++) {
      const dist = manhattan(unit.x, unit.y, x, y);
      const occupant = unitAt(battle, x, y);
      const gate = gateAt(battle, x, y);
      const tile = tileAt(battle, x, y);
      switch (abilityId) {
        case 'flood':
          if (tile.kind === 'water') targets.push({ x, y });
          break;
        case 'sweep':
          if (dist === 1) targets.push({ x, y });
          break;
        case 'guidingLight': case 'warBeat':
          if (dist <= 3) targets.push({ x, y });
          break;
        case 'brace': case 'dash':
          if (x === unit.x && y === unit.y) targets.push({ x, y });
          break;
        case 'mendGate':
          if (dist <= ability.range && ((occupant && occupant.side === 'warden') || gate)) targets.push({ x, y });
          break;
        case 'waterStep':
          if (dist <= ability.range && tile.kind === 'water' && !occupant) targets.push({ x, y });
          break;
        case 'pierce': case 'flare': case 'mudThrow': case 'highShot': case 'windGust':
          if (dist >= 1 && dist <= ability.range && occupant && occupant.side === 'beast') targets.push({ x, y });
          break;
        case 'oilSlick': case 'volley':
          if (dist >= 1 && dist <= ability.range) targets.push({ x, y });
          break;
        case 'snare':
          if (dist === 1 && !occupant && tile.kind !== 'sluice' && tile.kind !== 'rock') targets.push({ x, y });
          break;
        case 'rally': case 'rootSong':
          if (dist <= ability.range && occupant && occupant.side === 'warden' && occupant !== unit) targets.push({ x, y });
          break;
        default: break;
      }
    }
  }
  return targets;
}

export function useAbility(campaign, battle, unit, abilityId, tx, ty) {
  const ability = ABILITIES[abilityId];
  if (unit.ap < ability.ap || (unit.cooldowns[abilityId] || 0) > 0) return false;
  const target = unitAt(battle, tx, ty);
  const gate = gateAt(battle, tx, ty);
  const tile = tileAt(battle, tx, ty);
  unit.ap -= ability.ap;
  unit.cooldowns[abilityId] = ability.cd + 1;
  emit(battle, { type: 'ability', unit, abilityId, x: tx, y: ty });
  pushLog(battle, `${unit.name} — ${ability.name}!`);

  switch (abilityId) {
    case 'flood': {
      campaign.stats.floods++;
      const bonus = campaign.tools.includes('bronzeValve') ? 3 : 0;
      const pushTiles = campaign.tools.includes('bronzeValve') ? 3 : 2;
      // The whole channel network downhill of Sari carries the water.
      battle.units.filter((u) => u.alive && tileAt(battle, u.x, u.y).kind === 'water')
        .forEach((u) => {
          if (u.side === 'beast') {
            if (u.kindId === 'buffalo') { healUnit(campaign, battle, null, u, 6); pushLog(battle, 'The flood heals the Drowned Buffalo!'); }
            else {
              dealDamage(campaign, battle, unit, u, 5 + bonus, 'flood');
              if (u.alive) pushUnit(battle, u, 0, 1, pushTiles);
            }
          } else if (setCount(campaign, 'Water') >= 2) {
            healUnit(campaign, battle, unit, u, 3);
          }
        });
      break;
    }
    case 'mendGate':
      if (gate) { gate.hp = Math.min(gate.maxHp, gate.hp + 8); emit(battle, { type: 'heal', gate, amount: 8 }); pushLog(battle, `Sari binds the gate back to ${gate.hp}/${gate.maxHp} HP.`); }
      else if (target) healUnit(campaign, battle, unit, target, 8);
      break;
    case 'waterStep':
      unit.x = tx; unit.y = ty;
      emit(battle, { type: 'teleport', unit });
      break;
    case 'brace':
      unit.overwatch = true;
      pushLog(battle, 'Bimo braces his spear — first beast to move in reach gets struck.');
      break;
    case 'pierce':
      if (target) resolveAttack(campaign, battle, unit, target, { dmg: 9, ignoreCover: true, why: 'Piercing Thrust' });
      break;
    case 'sweep':
      battle.units.filter((u) => u.alive && u.side === 'beast' && manhattan(unit.x, unit.y, u.x, u.y) === 1)
        .forEach((u) => {
          dealDamage(campaign, battle, unit, u, 5, 'sweep');
          if (u.alive) pushUnit(battle, u, Math.sign(u.x - unit.x), Math.sign(u.y - unit.y), 1);
        });
      break;
    case 'flare':
      if (target) {
        target.effects.blind = 2; target.effects.lit = 2;
        if (campaign.tools.includes('stormLantern')) dealDamage(campaign, battle, unit, target, 4, 'flare');
        pushLog(battle, `${target.name} is blinded and lit — every warden can see it now.`);
      }
      break;
    case 'guidingLight':
      battle.units.filter((u) => u.alive && u.side === 'warden' && manhattan(unit.x, unit.y, u.x, u.y) <= 3)
        .forEach((u) => { u.effects.guided = 1; });
      break;
    case 'oilSlick':
      tile.oil = 3;
      pushLog(battle, 'Oil spreads on the terrace. Beasts crossing it will slip.');
      break;
    case 'snare':
      tile.trap = true;
      pushLog(battle, 'Joko sets a snare in the mud.');
      break;
    case 'dash':
      unit.effects.dash = 1;
      unit.ap += 1;
      pushLog(battle, 'Joko dashes through the mud — +1 AP for a free move.');
      break;
    case 'mudThrow':
      if (target) {
        dealDamage(campaign, battle, unit, target, 3, 'mud');
        target.effects.mudded = 1; target.effects.slow = Math.max(target.effects.slow || 0, 1);
      }
      break;
    case 'highShot':
      if (target) {
        const high = tileAt(battle, unit.x, unit.y).height > tileAt(battle, target.x, target.y).height;
        resolveAttack(campaign, battle, unit, target, { dmg: 9, bonusHit: high ? 20 : 0, bonusLabel: 'high ground', why: 'High Shot' });
      }
      break;
    case 'volley':
      battle.units.filter((u) => u.alive && u.side === 'beast' && Math.abs(u.x - tx) <= 1 && Math.abs(u.y - ty) <= 1)
        .forEach((u) => dealDamage(campaign, battle, unit, u, 4, 'volley'));
      break;
    case 'windGust':
      if (target) {
        const { blocked } = pushUnit(battle, target, Math.sign(target.x - unit.x) || 0, 1, 3);
        if (blocked) dealDamage(campaign, battle, unit, target, 4, 'gust impact');
        pushLog(battle, `The kite wind shoves ${target.name} downhill.`);
      }
      break;
    case 'rally':
      if (target) {
        target.ap += 1;
        if (campaign.tools.includes('elderDrumskin')) healUnit(campaign, battle, unit, target, 4);
        pushLog(battle, `The drum gives ${target.name} another action.`);
      }
      break;
    case 'warBeat':
      battle.units.filter((u) => u.alive && u.side === 'warden' && manhattan(unit.x, unit.y, u.x, u.y) <= 3)
        .forEach((u) => { u.effects.warBeat = 1; });
      break;
    case 'rootSong':
      if (target) {
        healUnit(campaign, battle, unit, target, 7);
        delete target.effects.blind; delete target.effects.mudded; delete target.effects.slow;
      }
      break;
    default: break;
  }
  checkBattleEnd(campaign, battle);
  return true;
}

// Traps, oil and overwatch trigger when a unit finishes a move.
export function onUnitMoved(campaign, battle, unit) {
  const tile = tileAt(battle, unit.x, unit.y);
  if (unit.side === 'beast' && tile.trap) {
    tile.trap = false;
    const dmg = campaign.tools.includes('thornSnares') ? 10 : 6;
    dealDamage(campaign, battle, battle.units.find((u) => u.kindId === 'joko'), unit, dmg, 'snare');
    unit.ap = 0;
    if (campaign.tools.includes('thornSnares')) unit.effects.rooted = 1;
    pushLog(battle, `The snare snaps shut on ${unit.name} — its turn ends.`);
  }
  if (unit.side === 'beast' && tile.oil > 0) {
    const dmg = campaign.tools.includes('festivalOil') ? 6 : 3;
    dealDamage(campaign, battle, battle.units.find((u) => u.kindId === 'tini'), unit, dmg, 'oil');
    unit.effects.slow = Math.max(unit.effects.slow || 0, 1);
    pushLog(battle, `${unit.name} slips in the oil and burns.`);
  }
  if (unit.side === 'beast') {
    const bimo = battle.units.find((u) => u.kindId === 'bimo' && u.alive && u.overwatch);
    if (bimo && manhattan(bimo.x, bimo.y, unit.x, unit.y) <= 2) {
      bimo.overwatch = false;
      pushLog(battle, 'Brace Spear triggers!');
      resolveAttack(campaign, battle, bimo, unit, { noCounter: true, why: 'overwatch' });
    }
  }
  checkBattleEnd(campaign, battle);
}

export function checkBattleEnd(campaign, battle) {
  if (battle.result) return battle.result;
  const wardensAlive = battle.units.some((u) => u.side === 'warden' && u.alive);
  const beastsAlive = battle.units.filter((u) => u.side === 'beast' && u.alive);
  const gatesUp = battle.gates.filter((g) => g.hp > 0).length;
  const m = battle.mission;
  let result = null;
  if (!wardensAlive) result = { win: false, reason: 'Every warden is down. The mist takes the hill.' };
  else if ((m.objective === 'rout' || m.objective === 'boss') && beastsAlive.length === 0) {
    result = { win: true, reason: m.objective === 'boss' ? 'The Drowned Buffalo sinks back into the river. Festival dawn is saved.' : 'The terraces are clear.' };
  } else if (m.objective === 'boss' && !beastsAlive.some((u) => u.boss)) {
    result = { win: true, reason: 'The Drowned Buffalo sinks back into the river. Festival dawn is saved.' };
  } else if (m.objective === 'defend' && gatesUp === 0) {
    result = { win: false, reason: 'Every sluice gate is broken. The water is gone.' };
  } else if (battle.round > m.rounds) {
    if (m.objective === 'defend' && gatesUp > 0) result = { win: true, reason: 'The gates held until the mist burned off.' };
    else if (m.objective === 'survive') result = { win: true, reason: 'The river settles. The wardens are still standing.' };
    else result = { win: false, reason: 'The mist closes in — the dawn is lost.' };
  }
  if (result) {
    battle.result = result;
    battle.phase = 'result';
    pushLog(battle, result.reason);
    emit(battle, { type: 'result', result });
  }
  return result;
}

export function tickEffects(battle) {
  battle.units.forEach((u) => {
    Object.keys(u.effects).forEach((k) => {
      if (k === 'dash') return;
      u.effects[k]--;
      if (u.effects[k] <= 0) delete u.effects[k];
    });
  });
  battle.tiles.forEach((t) => { if (t.oil > 0) t.oil--; });
}

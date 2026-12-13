// TERRACE WATCH — game orchestration: campaign flow, turn advance,
// player actions (move / attack / ability), beast activations, event
// feedback (flash, sound, banner), and the screenshot states.

import { ABILITIES, MISSIONS } from './config.js';
import {
  newCampaign, buildBattle, activeUnit, startRound, unitAt, pushLog,
} from './state.js';
import { reachableTiles, rangeTiles, canAttackFrom, key } from './grid.js';
import {
  resolveAttack, useAbility, abilityTargets, onUnitMoved,
  checkBattleEnd, tickEffects,
} from './combat.js';
import { runBeastTurn } from './ai.js';
import { draftChoices, applyTool, missionGrade, carryWardenHp } from './campaign.js';
import { createWorld, buildBoard, drawOverlays, syncGates } from './world3d.js';
import { syncUnitMeshes, flashUnit } from './units3d.js';
import {
  renderHud, renderIntro, renderDraft, renderResult, renderDebrief, hideOverlay,
} from './hud.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed')) || 20261213;

let campaign = newCampaign(seed);
let battle = buildBattle(campaign, 0);
let mode = 'intro';
const ui = { ability: null, hover: null, inspect: null, busy: false, moveTiles: null, cursor: { x: 5, y: 4 } };

const canvas = document.getElementById('game');
const world = createWorld(canvas);

function currentOverlays() {
  const active = activeUnit(battle);
  const sets = {};
  ui.moveTiles = null;
  if (mode === 'battle' && active && active.side === 'warden' && active.alive && !ui.busy) {
    if (ui.ability) {
      sets.ability = abilityTargets(battle, active, ui.ability);
    } else if (active.ap > 0) {
      ui.moveTiles = reachableTiles(campaign, battle, active);
      sets.move = [...ui.moveTiles.values()];
      sets.range = rangeTiles(active, active.weapon.min, active.weapon.max)
        .filter((t) => {
          const occupant = unitAt(battle, t.x, t.y);
          return occupant && occupant.side === 'beast' && canAttackFrom(battle, active, occupant);
        });
      // Faint full range ring behind the attackable tiles.
      sets.ring = rangeTiles(active, active.weapon.min, active.weapon.max)
        .filter((t) => !sets.range.some((r) => r.x === t.x && r.y === t.y));
    }
    if (ui.hover && ui.moveTiles?.has(key(ui.hover.x, ui.hover.y))) {
      sets.path = ui.moveTiles.get(key(ui.hover.x, ui.hover.y)).path;
    }
  }
  if (ui.hover) sets.hover = [ui.hover];
  return sets;
}

function refresh() {
  drawOverlays(world, battle, currentOverlays());
  syncGates(world, battle);
  renderHud(campaign, battle, ui);
}

function drainEvents() {
  const events = battle.events || [];
  battle.events = [];
  for (const event of events) {
    if (event.type === 'damage' && event.unit) { flashUnit(world, event.unit.uid); sfx.hit(); banner(`-${event.amount}`, 'bad'); }
    if (event.type === 'heal') { sfx.heal(); banner(`+${event.amount}`, 'good'); }
    if (event.type === 'miss') { sfx.miss(); banner('MISS', 'warn'); }
    if (event.type === 'death') sfx.death();
    if (event.type === 'gate') { sfx.gate(); banner('GATE HIT', 'bad'); }
    if (event.type === 'ability' && event.abilityId === 'flood') { sfx.flood(); banner('SLUICE OPEN!', 'good'); }
    if (event.type === 'ability' && event.abilityId === 'flare') sfx.flare();
    if (event.type === 'ability' && ['rally', 'warBeat'].includes(event.abilityId)) sfx.drum();
    if (event.type === 'attack') sfx.attack();
  }
}

let bannerTimer = null;
function banner(text, kind) {
  const el = document.getElementById('banner');
  el.textContent = text;
  el.className = `show ${kind}`;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { el.className = ''; }, 1100);
}

function afterAction() {
  drainEvents();
  checkBattleEnd(campaign, battle);
  if (battle.result && mode === 'battle') {
    mode = 'result';
    ui.busy = false;
    if (battle.result.win) sfx.win(); else sfx.lose();
    setTimeout(() => {
      if (!battle.result.win) { renderResult(campaign, battle); refresh(); return; }
      battle.grade = missionGrade(battle);
      campaign.missionResults[campaign.missionIndex] = {
        name: battle.mission.name, rounds: battle.round, grade: battle.grade, win: true,
      };
      carryWardenHp(campaign, battle);
      if (campaign.missionIndex >= MISSIONS.length - 1) {
        mode = 'debrief';
        renderDebrief(campaign, battle);
      } else {
        mode = 'draft';
        battle.draftChoices = draftChoices(campaign);
        renderDraft(campaign, battle);
        sfx.draft();
      }
      refresh();
    }, 900);
    refresh();
    return;
  }
  const active = activeUnit(battle);
  if (active && active.side === 'warden' && active.ap <= 0) {
    advanceTurn();
    return;
  }
  refresh();
}

function advanceTurn() {
  if (battle.result) { afterAction(); return; }
  ui.ability = null;
  ui.inspect = null;
  battle.turnIndex++;
  while (battle.turnIndex < battle.order.length && !battle.order[battle.turnIndex].alive) {
    battle.turnIndex++;
  }
  if (battle.turnIndex >= battle.order.length) {
    tickEffects(battle);
    battle.round++;
    campaign.stats.rounds++;
    checkBattleEnd(campaign, battle);
    if (battle.result) { afterAction(); return; }
    startRound(campaign, battle);
  }
  const active = activeUnit(battle);
  if (active && active.side === 'beast') {
    ui.busy = true;
    refresh();
    setTimeout(() => {
      runBeastTurn(campaign, battle, active);
      ui.busy = false;
      drainEvents();
      if (battle.result) { afterAction(); return; }
      advanceTurn();
    }, 720);
  } else {
    ui.busy = false;
    if (active) banner(`${active.name} — ${active.role}`, 'good');
    refresh();
  }
}

function playerClick(tile) {
  if (mode !== 'battle' || ui.busy) return;
  const active = activeUnit(battle);
  if (!active || active.side !== 'warden') return;
  ui.hover = tile;
  ui.cursor = tile;
  const occupant = unitAt(battle, tile.x, tile.y);

  if (ui.ability) {
    const targets = abilityTargets(battle, active, ui.ability);
    if (targets.some((t) => t.x === tile.x && t.y === tile.y)) {
      const abilityId = ui.ability;
      ui.ability = null;
      useAbility(campaign, battle, active, abilityId, tile.x, tile.y);
      afterAction();
    } else {
      ui.ability = null;
      refresh();
    }
    return;
  }
  if (occupant && occupant.side === 'beast' && active.ap > 0 && canAttackFrom(battle, active, occupant)) {
    active.ap -= 1;
    resolveAttack(campaign, battle, active, occupant);
    afterAction();
    return;
  }
  const moveTiles = reachableTiles(campaign, battle, active);
  const entry = moveTiles.get(key(tile.x, tile.y));
  if (entry && active.ap > 0) {
    active.ap -= 1;
    active.moved += entry.path.length;
    active.x = tile.x; active.y = tile.y;
    if (active.effects.dash) delete active.effects.dash;
    sfx.move();
    pushLog(battle, `${active.name} moves ${entry.path.length} tiles (cost ${entry.cost}).`);
    onUnitMoved(campaign, battle, active);
    afterAction();
    return;
  }
  if (occupant) { ui.inspect = occupant; sfx.select(); }
  refresh();
}

function startMission(index) {
  campaign.missionIndex = index;
  battle = buildBattle(campaign, index);
  world.unitMeshes = new Map();
  world.unitGroup.clear();
  world.gateMeshes = [];
  buildBoard(world, battle);
  mode = 'battle';
  ui.ability = null; ui.inspect = null; ui.busy = false; ui.hover = null;
  hideOverlay();
  banner(battle.mission.name, 'good');
  const active = activeUnit(battle);
  if (active && active.side === 'beast') advanceTurn();
  else refresh();
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action === 'start') { sfx.drum(); startMission(0); }
  if (action === 'wait') {
    const active = activeUnit(battle);
    if (active && active.side === 'warden' && !ui.busy && mode === 'battle') {
      pushLog(battle, `${active.name} waits, watching the mist.`);
      active.ap = 0;
      advanceTurn();
    }
  }
  if (action === 'restart' || action === 'retry') startMission(campaign.missionIndex);
  if (action === 'ability') {
    const active = activeUnit(battle);
    if (!active || active.side !== 'warden') return;
    const id = button.dataset.id;
    const ability = ABILITIES[id];
    // Self abilities fire at once; targeted ones arm the gold overlay.
    const targets = abilityTargets(battle, active, id);
    const selfOnly = targets.length === 1 && targets[0].x === active.x && targets[0].y === active.y;
    if (selfOnly) {
      useAbility(campaign, battle, active, id, active.x, active.y);
      afterAction();
    } else {
      ui.ability = ui.ability === id ? null : id;
      sfx.select();
      refresh();
    }
  }
  if (action === 'draft') {
    const tool = applyTool(campaign, battle, button.dataset.id);
    pushLog(battle, `Drafted ${tool.name} (${tool.set} set).`);
    startMission(campaign.missionIndex + 1);
  }
  if (action === 'next') {
    mode = 'draft';
    battle.grade = missionGrade(battle);
    battle.draftChoices = draftChoices(campaign);
    renderDraft(campaign, battle);
    refresh();
  }
  if (action === 'again') {
    campaign = newCampaign(seed);
    startMission(0);
  }
});

bindInput(canvas, {
  world,
  onHover(tile) {
    if (!ui.hover || ui.hover.x !== tile.x || ui.hover.y !== tile.y) {
      ui.hover = tile;
      ui.cursor = tile;
      if (mode === 'battle') refresh();
    }
  },
  onClick: playerClick,
  onTab() {
    const wardens = battle.units.filter((u) => u.side === 'warden' && u.alive);
    const i = wardens.indexOf(ui.inspect);
    ui.inspect = wardens[(i + 1) % wardens.length];
    ui.hover = { x: ui.inspect.x, y: ui.inspect.y };
    refresh();
  },
  onCancel() { ui.ability = null; ui.inspect = null; refresh(); },
  onConfirm() { playerClick(ui.cursor); },
  onWait() {
    const active = activeUnit(battle);
    if (active && active.side === 'warden' && !ui.busy && mode === 'battle') {
      active.ap = 0;
      advanceTurn();
    }
  },
  onAbility(index) {
    const active = activeUnit(battle);
    if (!active || active.side !== 'warden') return;
    const id = active.abilities[index];
    if (id) document.querySelector(`[data-action="ability"][data-id="${id}"]`)?.click();
  },
  onCursor(dx, dy) {
    ui.cursor = {
      x: Math.max(0, Math.min(10, ui.cursor.x + dx)),
      y: Math.max(0, Math.min(7, ui.cursor.y + dy)),
    };
    ui.hover = ui.cursor;
    refresh();
  },
});

// Boot: screenshot state, or the intro over dawn 1.
if (shot) {
  const state = applyShot(campaign, shot);
  if (state) {
    battle = state.battle;
    mode = state.mode;
    ui.hover = state.hover || null;
    ui.ability = state.ability || null;
    buildBoard(world, battle);
    if (mode === 'draft') renderDraft(campaign, battle);
    if (mode === 'debrief') renderDebrief(campaign, battle);
    refresh();
  }
} else {
  buildBoard(world, battle);
  renderIntro(campaign, battle);
  refresh();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  syncUnitMeshes(world, battle, activeUnit(battle)?.uid, world.time, dt);
  world.render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks: play the game from state alone, step time deterministically.
window.render_game_to_text = () => JSON.stringify({
  mode,
  mission: battle.mission.name,
  round: battle.round,
  active: activeUnit(battle)?.name,
  gates: battle.gates.map((g) => g.hp),
  units: battle.units.filter((u) => u.alive).map((u) => ({
    name: u.name, side: u.side, x: u.x, y: u.y, hp: u.hp, ap: u.ap,
  })),
  result: battle.result,
  note: 'grid 11x8, x right, y down the terraces, initiative turn order',
});
window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) {
    syncUnitMeshes(world, battle, activeUnit(battle)?.uid, world.time, 1 / 60);
    world.render(1 / 60);
  }
};

// HUD rendering: top bar with the spec sheet, initiative ribbon,
// active-warden card with ability buttons, damage preview with every
// modifier named, combat log, draft cards and the harvest debrief.
// Dense but readable — the screenshot must tell the whole game.

import { ABILITIES, MISSIONS, RULES_TEXT, TERRAIN, TOOLS } from './config.js';
import { activeUnit, objectiveText, tileAt, unitAt, gateAt } from './state.js';
import { previewAttack, canAttackFrom, manhattan } from './grid.js';
import { activeSetBonuses, campaignGrade, debriefLines } from './campaign.js';
import { previewBeastIntent, enemyIntents } from './ai.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hpBar = (u) =>
  `<span class="hpbar"><span style="width:${Math.max(0, (u.hp / u.maxHp) * 100)}%" class="${u.hp / u.maxHp > 0.5 ? 'ok' : u.hp / u.maxHp > 0.25 ? 'warn' : 'bad'}"></span></span>`;

export function renderHud(campaign, battle, ui) {
  const active = activeUnit(battle);
  document.getElementById('topbar').innerHTML = `
    <div>
      <div class="title">TERRACE WATCH</div>
      <div class="spec">flood beasts downhill · 7 maps · 6 wardens · 18 abilities · 5 beast kinds + boss · 6 terrains · 12 draft tools</div>
    </div>
    <div class="topStats">
      <span class="mission">${esc(battle.mission.name)}</span>
      <span>Round <b class="big">${battle.round}</b>/${battle.mission.rounds}</span>
      <span>Gates <b class="gold">${battle.gates.filter((g) => g.hp > 0).length}/${battle.gates.length}</b>
        ${battle.gates.map((g) => `<span class="gateHp">${Math.max(0, g.hp)}</span>`).join(' ')}</span>
      <span class="dawns">${MISSIONS.map((_, i) =>
        `<span class="dawnDot ${i < campaign.missionIndex ? 'done' : i === campaign.missionIndex ? 'now' : ''}">${i + 1}</span>`).join('')}
        ${campaign.missionIndex < 6 ? `<span class="dim">${7 - campaign.missionIndex} to festival</span>` : ''}</span>
    </div>
    <div class="objective">🎯 ${esc(objectiveText(battle))}</div>`;

  document.getElementById('ribbon').innerHTML =
    `<span class="ribbonLabel">TURN ORDER</span>` + battle.order.map((u) => `
      <span class="turnChip ${u.side} ${u === active ? 'active' : ''} ${u.alive ? '' : 'down'}"
        title="${esc(u.name)} — ${esc(u.role)}">
        ${u === active ? '▶ ' : ''}${esc(u.name)} <b>${u.hp}</b>${u.side === 'warden' ? ` · ${'●'.repeat(Math.max(0, u.ap))}` : ''}
      </span>`).join('<span class="ribbonArrow">›</span>');

  renderUnitCard(campaign, battle, ui, active);
  renderPreview(campaign, battle, ui, active);
  document.getElementById('bottombar').innerHTML = `
    <span class="rules">${esc(RULES_TEXT)}</span>
    <button data-action="wait" ${!active || active.side !== 'warden' || ui.busy ? 'disabled' : ''}>Wait / End Turn (E)</button>
    <button data-action="restart">Restart Dawn</button>`;
}

function renderUnitCard(campaign, battle, ui, active) {
  const el = document.getElementById('unitCard');
  const shown = ui.inspect && ui.inspect.alive ? ui.inspect : active;
  if (!shown) { el.innerHTML = ''; return; }
  const tile = tileAt(battle, shown.x, shown.y);
  const effects = Object.entries(shown.effects)
    .map(([k, v]) => `<span class="fx">${k} ${v}</span>`).join(' ');
  const isActiveWarden = shown === active && shown.side === 'warden';
  const abilities = shown.side === 'warden' ? shown.abilities.map((id, i) => {
    const a = ABILITIES[id];
    const cd = shown.cooldowns[id] || 0;
    const disabled = !isActiveWarden || ui.busy || cd > 0 || shown.ap < a.ap;
    return `<button class="ability ${ui.ability === id ? 'chosen' : ''}" data-action="ability" data-id="${id}" ${disabled ? 'disabled' : ''}>
      <span class="abIcon">${a.icon}</span>
      <span class="abBody"><b>${i + 1}. ${esc(a.name)}</b>
      <span class="abMeta">${a.ap} AP · cooldown ${a.cd}${cd > 0 ? ` · ready in ${cd}` : ''}</span>
      <span class="abText">${esc(a.text)}</span></span>
    </button>`;
  }).join('') : `<div class="beastText">${esc(shown.role)}</div>
    <div class="intent">${esc(previewBeastIntent(battle, shown))}</div>`;

  el.innerHTML = `
    <h2>${shown.side === 'warden' ? '🪔' : '🐗'} ${esc(shown.name)}
      <span class="h2sub">${esc(shown.role)}</span></h2>
    ${shown.line ? `<div class="line">${esc(shown.line)}</div>` : ''}
    <div class="statGrid">
      <span>HP <b>${shown.hp}/${shown.maxHp}</b> ${hpBar(shown)}</span>
      <span>AP <b>${'●'.repeat(Math.max(0, shown.ap))}${'○'.repeat(Math.max(0, 2 - shown.ap))}</b></span>
      <span>Move <b>${shown.move}</b> · Speed <b>${shown.speed}</b></span>
      <span>${esc(shown.weapon.name)} <b>${shown.weapon.dmg} dmg</b> · range ${shown.weapon.min}–${shown.weapon.max} · ${shown.weapon.hit}%</span>
      <span>Standing: <b>${TERRAIN[tile.kind].name}</b>${tile.kind === 'bamboo' ? ' (−20 to be hit)' : ''}${tile.kind === 'water' ? ' (flood carries beasts here)' : ''}</span>
      ${shown.armor ? `<span>Bark armor <b>−${shown.armor}</b> per hit</span>` : ''}
    </div>
    ${effects ? `<div class="effects">${effects}</div>` : ''}
    ${isActiveWarden ? `<div class="hint">${ui.ability
      ? `Choose a gold tile for ${esc(ABILITIES[ui.ability].name)} — Esc cancels.`
      : 'Click a <b class="blue">blue tile</b> to move (1 AP), a beast in <b class="red">red range</b> to attack (1 AP), or pick an ability.'}</div>` : ''}
    <div class="abilities">${abilities}</div>
    ${campaign.tools.length ? `<div class="tools"><h3>TOOLS DRAFTED</h3>
      ${campaign.tools.map((id) => {
        const t = TOOLS.find((x) => x.id === id);
        return `<span class="toolChip" title="${esc(t.text)}">${esc(t.name)} · ${t.set}</span>`;
      }).join('')}
      ${activeSetBonuses(campaign).map((t) => `<div class="setBonus">${esc(t)}</div>`).join('')}
    </div>` : ''}`;
}

function renderPreview(campaign, battle, ui, active) {
  const el = document.getElementById('preview');
  const hover = ui.hover;
  let previewHtml = '';
  if (hover && active && active.side === 'warden') {
    const target = unitAt(battle, hover.x, hover.y);
    const gate = gateAt(battle, hover.x, hover.y);
    const tile = tileAt(battle, hover.x, hover.y);
    if (target && target.side === 'beast') {
      const inRange = canAttackFrom(battle, active, target);
      const p = previewAttack(campaign, battle, active, target);
      previewHtml = `<h2>⚔ Damage preview</h2>
        <div class="previewHead">${esc(active.name)} → ${esc(target.name)}
          <span class="hitPct ${p.hit >= 75 ? 'ok' : p.hit >= 50 ? 'warn' : 'bad'}">${p.hit}% hit</span></div>
        <div class="previewDmg"><b>${p.dmg} damage</b> · target HP ${target.hp}/${target.maxHp}
          ${p.kills ? '<span class="kill">— KILLS</span>' : `→ ${target.hp - p.dmg} left`}
          ${inRange ? '' : '<span class="kill">· OUT OF RANGE / NO SIGHT</span>'}</div>
        <table class="reasons">${p.reasons.map((r) =>
          `<tr><td>${esc(r.label)}</td><td class="${r.delta >= 0 ? 'plus' : 'minus'}">${r.delta >= 0 ? '+' : ''}${r.delta}</td></tr>`).join('')}
        </table>
        ${p.counter ? `<div class="counter">Counterattack: ${p.counter.dmg} dmg at ${p.counter.hit}% if it survives in reach.</div>`
          : '<div class="counter">No counterattack — outside its reach.</div>'}`;
    } else if (gate) {
      previewHtml = `<h2>🚪 Sluice gate</h2>
        <div class="previewDmg">HP <b>${Math.max(0, gate.hp)}/${gate.maxHp}</b></div>
        <div class="dim">Beasts smash gates on defend dawns. Sari can Mend &amp; Bind it for 8.
        Opening the sluice floods every beast standing in a water channel.</div>`;
    } else if (tile) {
      const reach = ui.moveTiles?.get(`${hover.x},${hover.y}`);
      previewHtml = `<h2>${esc(TERRAIN[tile.kind].name)}</h2>
        <div class="dim">Height ${tile.height.toFixed(1)} · move cost ${TERRAIN[tile.kind].moveCost > 90 ? 'impassable' : TERRAIN[tile.kind].moveCost}
        ${TERRAIN[tile.kind].cover ? `· cover −${TERRAIN[tile.kind].cover} hit` : ''}
        ${reach ? `· <b class="blue">reachable for ${reach.cost} move</b>` : ''}
        ${tile.trap ? '· <b>snare trap set</b>' : ''}${tile.oil > 0 ? `· <b>oil slick (${tile.oil} rounds)</b>` : ''}</div>
        <div class="dim">Higher terrace: +10 hit. Bamboo: −20 to be hit. Water: slow, and the flood pushes beasts downhill.</div>`;
    }
  }
  if (!previewHtml) {
    previewHtml = `<h2>⚔ Damage preview</h2>
      <div class="dim">Hover a beast to see hit chance, damage, every modifier and the counterattack — before you spend AP.</div>
      <div class="legend">
        <span><i class="sw move"></i>move</span><span><i class="sw range"></i>attack range</span>
        <span><i class="sw ability"></i>ability</span><span><i class="sw water"></i>water</span>
        <span><i class="sw bamboo"></i>bamboo cover</span><span><i class="sw gate"></i>sluice gate</span>
      </div>`;
  }
  const intents = enemyIntents(battle, 3);
  el.innerHTML = `${previewHtml}
    ${intents.length ? `<h3>⚠ ENEMY INTENTS — NEXT TO ACT</h3>
    <div class="intents">${intents.map((i) =>
      `<div><b>${esc(i.name)}</b> <span class="dim">${i.hp} HP</span> — ${esc(i.intent)}</div>`).join('')}</div>` : ''}
    <h3>COMBAT LOG</h3>
    <div class="log">${battle.log.map((line) => `<div>${esc(line)}</div>`).join('')}</div>`;
}

export function renderIntro(campaign, battle) {
  const el = document.getElementById('overlay');
  el.className = 'overlay show';
  el.innerHTML = `<div class="modal intro">
    <div class="title big">TERRACE WATCH</div>
    <div class="spec">flood beasts downhill · 7 maps · 6 wardens · 18 abilities · 5 beast kinds + boss · 6 terrains · 12 draft tools · enemy intents &amp; hit forecasts shown</div>
    <p>Sari keeps the sluice gates her grandfather built above Kawah Rimba.
    The harvest festival is <b>seven dawns</b> away, and the beasts of the mist
    want the water first. Command six named wardens across terraced rice fields:
    height, bamboo cover and water channels decide every fight, and opening a
    sluice lets the hill itself attack.</p>
    <div class="wardenRow">${battle.units.filter((u) => u.side === 'warden').map((u) =>
      `<span class="wardenChip"><b>${esc(u.name)}</b> ${esc(u.role)}<br>
       <span class="dim">${u.abilities.map((id) => esc(ABILITIES[id].name)).join(' · ')}</span></span>`).join('')}
    </div>
    <p class="dim">${esc(RULES_TEXT)}</p>
    <button class="primary" data-action="start">Begin Dawn 1 — First Mist</button>
  </div>`;
}

export function renderDraft(campaign, battle) {
  const el = document.getElementById('overlay');
  el.className = 'overlay show';
  el.innerHTML = `<div class="modal draft">
    <h2>🌅 ${esc(battle.mission.name)} held — grade ${esc(battle.grade || '')}</h2>
    <div class="spec">Between dawns: draft 1 of 3 tools · sets of two switch a bonus on ·
      festival in ${7 - campaign.missionIndex - 1} dawns</div>
    <div class="draftCards">${battle.draftChoices.map((tool) => `
      <button class="draftCard ${tool.rarity.toLowerCase()}" data-action="draft" data-id="${tool.id}">
        <span class="rarity">${tool.rarity} · ${tool.set} set</span>
        <b>${esc(tool.name)}</b>
        <span>${esc(tool.text)}</span>
        <span class="dim">${campaign.tools.filter((id) => TOOLS.find((t) => t.id === id)?.set === tool.set).length
          ? 'Second of its set — bonus switches ON.' : 'First of its set.'}</span>
      </button>`).join('')}
    </div>
    <div class="dim">Squad: ${battle.units.filter((u) => u.side === 'warden')
      .map((u) => `${esc(u.name)} ${Math.max(0, u.hp)}/${u.maxHp}`).join(' · ')}
      · gates standing ${battle.gates.filter((g) => g.hp > 0).length}/${battle.gates.length}</div>
  </div>`;
}

export function renderResult(campaign, battle) {
  const el = document.getElementById('overlay');
  el.className = 'overlay show';
  const win = battle.result.win;
  el.innerHTML = `<div class="modal">
    <h2>${win ? '🌅 Dawn held' : '🌫 Dawn lost'} — ${esc(battle.mission.name)}</h2>
    <p>${esc(battle.result.reason)}</p>
    <p class="dim">Rounds ${battle.round}/${battle.mission.rounds} ·
      beasts left ${battle.units.filter((u) => u.side === 'beast' && u.alive).length} ·
      gates ${battle.gates.filter((g) => g.hp > 0).length}/${battle.gates.length}</p>
    <button class="primary" data-action="${win ? 'next' : 'retry'}">${win ? 'Draft a tool, next dawn' : 'Try this dawn again'}</button>
  </div>`;
}

export function renderDebrief(campaign, battle) {
  const el = document.getElementById('overlay');
  el.className = 'overlay show';
  const maxDamage = Math.max(1, ...Object.values(campaign.perWarden).map((p) => p.damage));
  el.innerHTML = `<div class="modal debrief">
    <div class="debriefHead">
      <div>
        <div class="title">HARVEST DEBRIEF</div>
        <div class="spec">Terrace Watch · 7 dawns · the festival ferry of lanterns leaves at dusk</div>
        <p>${esc(battle.result?.reason || 'The gates held. Kawah Rimba eats this year.')}</p>
      </div>
      <div class="grade">${campaignGrade(campaign)}<span>campaign grade</span></div>
    </div>
    <div class="debriefGrid">
      <div>
        <h3>THE SEVEN DAWNS</h3>
        ${campaign.missionResults.map((r, i) => `
          <div class="dawnRow"><span>${i + 1}. ${esc(r.name.replace(/^Dawn \d+ — /, ''))}</span>
          <span>${r.rounds} rounds</span><b class="gradeSmall">${esc(r.grade)}</b></div>`).join('')}
        <h3>CAMPAIGN LEDGER</h3>
        ${debriefLines(campaign).map(([k, v]) =>
          `<div class="dawnRow"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}
      </div>
      <div>
        <h3>WARDEN RECORDER</h3>
        ${battle.units.filter((u) => u.side === 'warden').map((u) => {
          const p = campaign.perWarden[u.kindId] || { damage: 0, kills: 0, healed: 0 };
          return `<div class="recRow"><span><b>${esc(u.name)}</b> ${esc(u.role)}</span>
            <span class="recBar"><span style="width:${(p.damage / maxDamage) * 100}%"></span></span>
            <span>${p.damage} dmg · ${p.kills} driven off · ${p.healed} healed</span></div>`;
        }).join('')}
        <h3>TOOLS DRAFTED (${campaign.tools.length})</h3>
        <div>${campaign.tools.map((id) => {
          const t = TOOLS.find((x) => x.id === id);
          return `<span class="toolChip">${esc(t.name)} · ${t.set}</span>`;
        }).join('') || '<span class="dim">none</span>'}</div>
        ${activeSetBonuses(campaign).map((t) => `<div class="setBonus">${esc(t)}</div>`).join('')}
        <p class="dim">Seed ${campaign.seed} · every hit chance was previewed with its modifiers named ·
          height, bamboo and water decided the hill.</p>
      </div>
    </div>
    <button class="primary" data-action="again">Play the seven dawns again</button>
  </div>`;
}

export function hideOverlay() {
  const el = document.getElementById('overlay');
  el.className = 'overlay';
  el.innerHTML = '';
}

export function manhattanText(a, b) {
  return manhattan(a.x, a.y, b.x, b.y);
}

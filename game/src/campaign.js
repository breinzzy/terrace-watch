// Campaign flow between battles: the pick-1-of-3 tool draft, grades,
// and the harvest debrief that proves the whole seven-dawn arc.

import { TOOLS, SET_BONUSES, MISSIONS } from './config.js';
import { setCount } from './state.js';

export function draftChoices(campaign) {
  const pool = TOOLS.filter((t) => !campaign.tools.includes(t.id));
  const picks = [];
  const copy = [...pool];
  while (picks.length < 3 && copy.length) {
    const i = Math.floor(campaign.rng() * copy.length);
    picks.push(copy.splice(i, 1)[0]);
  }
  return picks;
}

export function applyTool(campaign, battle, toolId) {
  campaign.tools.push(toolId);
  const tool = TOOLS.find((t) => t.id === toolId);
  if (toolId === 'wovenVests') {
    battle.units.filter((u) => u.side === 'warden').forEach((u) => {
      u.maxHp += 4; u.hp = Math.min(u.maxHp, u.hp + 4);
    });
  }
  if (toolId === 'harvestRice') {
    battle.units.filter((u) => u.side === 'warden' && u.alive).forEach((u) => {
      u.hp = Math.min(u.maxHp, u.hp + 8);
    });
  }
  if (toolId === 'gateChains') {
    battle.gates.forEach((g) => { g.maxHp += 10; g.hp += 10; });
  }
  return tool;
}

export function activeSetBonuses(campaign) {
  return Object.entries(SET_BONUSES)
    .filter(([set]) => setCount(campaign, set) >= 2)
    .map(([, text]) => text);
}

export function missionGrade(battle) {
  const wardens = battle.units.filter((u) => u.side === 'warden');
  const hpLeft = wardens.reduce((sum, u) => sum + Math.max(0, u.hp), 0);
  const hpMax = wardens.reduce((sum, u) => sum + u.maxHp, 0);
  const gatesUp = battle.gates.filter((g) => g.hp > 0).length;
  const score = (hpLeft / hpMax) * 60 +
    (battle.gates.length ? (gatesUp / battle.gates.length) * 25 : 25) +
    Math.max(0, 15 - battle.round);
  if (!battle.result?.win) return '—';
  if (score >= 82) return 'S';
  if (score >= 68) return 'A';
  if (score >= 52) return 'B';
  return 'C';
}

export function campaignGrade(campaign) {
  const grades = campaign.missionResults.map((r) => r.grade);
  const points = grades.reduce((sum, g) => sum + ({ S: 4, A: 3, B: 2, C: 1 }[g] || 0), 0);
  const avg = grades.length ? points / grades.length : 0;
  if (avg >= 3.5) return 'S';
  if (avg >= 2.7) return 'A';
  if (avg >= 1.8) return 'B';
  return 'C';
}

export function debriefLines(campaign) {
  const s = campaign.stats;
  const accuracy = s.shots ? Math.round((s.hits / s.shots) * 100) : 0;
  return [
    ['Dawns held', `${campaign.missionResults.filter((r) => r.win).length} / ${MISSIONS.length}`],
    ['Beasts driven off', `${s.kills}`],
    ['Damage dealt', `${s.damage}`],
    ['Shot accuracy', `${accuracy}% (${s.hits}/${s.shots})`],
    ['Sluices opened', `${s.floods}`],
    ['Gates lost', `${s.gatesLost} of 12`],
    ['Rounds fought', `${s.rounds}`],
    ['Tools drafted', `${campaign.tools.length}`],
  ];
}

export function carryWardenHp(campaign, battle) {
  battle.units.filter((u) => u.side === 'warden').forEach((u) => {
    // A night of rice and lantern light: downed wardens return at half.
    campaign.wardenHp[u.kindId] = u.alive
      ? Math.min(u.maxHp, u.hp + 10)
      : Math.round(u.maxHp * 0.6);
  });
}

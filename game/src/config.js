// TERRACE WATCH — campaign, warden, beast, ability and tool tables.
// Every number the title promises lives here: 7 maps, 6 wardens,
// 18 abilities (3 per warden), 5 beast kinds + boss, 6 terrains,
// 12 draft tools, 12 sluice gates.

export const GRID_W = 11;
export const GRID_H = 8;
export const AP_PER_TURN = 2;

// Terrain: moveCost to enter, cover = hit chance subtracted from a
// ranged shot into the tile, blocks = impassable and blocks sight.
export const TERRAIN = {
  terrace: { name: 'Rice terrace', moveCost: 1, cover: 0, blocks: false },
  water:   { name: 'Water channel', moveCost: 2, cover: 0, blocks: false },
  bamboo:  { name: 'Bamboo stand', moveCost: 2, cover: 20, blocks: false },
  lantern: { name: 'Lantern post', moveCost: 1, cover: 10, blocks: false },
  rock:    { name: 'Volcano rock', moveCost: 99, cover: 30, blocks: true },
  sluice:  { name: 'Sluice gate', moveCost: 99, cover: 0, blocks: true },
};

// The six wardens of Kawah Rimba village. Sari keeps the gates her
// grandfather built; the harvest festival is seven dawns away and the
// beasts of the mist want the water first.
export const WARDENS = [
  { id: 'sari', name: 'Sari', role: 'Sluice Keeper', hp: 30, move: 4, speed: 7,
    weapon: { name: 'Gate hook', min: 1, max: 1, dmg: 6, hit: 90 },
    color: 0x2e8b9a, accent: 0xffd166, prop: 'wheel',
    line: '“Open it at the right breath; the hill fights.”',
    abilities: ['flood', 'mendGate', 'waterStep'] },
  { id: 'bimo', name: 'Bimo', role: 'Bamboo Spearman', hp: 38, move: 4, speed: 6,
    weapon: { name: 'Bamboo spear', min: 1, max: 2, dmg: 8, hit: 85 },
    color: 0x4a7c3a, accent: 0xe8dcc0, prop: 'spear',
    line: '“Two terraces of reach. Test the second.”',
    abilities: ['brace', 'pierce', 'sweep'] },
  { id: 'tini', name: 'Tini', role: 'Lantern Bearer', hp: 26, move: 5, speed: 9,
    weapon: { name: 'Oil sling', min: 2, max: 4, dmg: 5, hit: 80 },
    color: 0xd97b2f, accent: 0xffe9a8, prop: 'lantern',
    line: '“Mist hates a lit path. So do boars.”',
    abilities: ['flare', 'guidingLight', 'oilSlick'] },
  { id: 'joko', name: 'Joko', role: 'Mud Runner', hp: 28, move: 6, speed: 11,
    weapon: { name: 'Mud knife', min: 1, max: 1, dmg: 7, hit: 92 },
    color: 0x8a5a33, accent: 0x9fd8e8, prop: 'satchel',
    line: '“I know every soft step on this hill.”',
    abilities: ['snare', 'dash', 'mudThrow'] },
  { id: 'ratna', name: 'Ratna', role: 'Kite Archer', hp: 25, move: 4, speed: 8,
    weapon: { name: 'Kite bow', min: 2, max: 5, dmg: 7, hit: 82 },
    color: 0x7a4a9e, accent: 0xff8fab, prop: 'kite',
    line: '“The kite reads the wind. I agree, loudly.”',
    abilities: ['highShot', 'volley', 'windGust'] },
  { id: 'darma', name: 'Pak Darma', role: 'Drum Elder', hp: 32, move: 3, speed: 5,
    weapon: { name: 'Drum mallet', min: 1, max: 1, dmg: 5, hit: 88 },
    color: 0xa63d40, accent: 0xf2c98a, prop: 'drum',
    line: '“Seventy harvests. The drum counts dawns.”',
    abilities: ['rally', 'warBeat', 'rootSong'] },
];

// 18 abilities. kind drives combat.js; ap = action points, cd = cooldown
// in rounds. Odds and damage are previewed before anything is spent.
export const ABILITIES = {
  flood:        { name: 'Open the Sluice', icon: '≋', ap: 1, cd: 3, range: 0,
    text: 'Flood your channel row: beasts in water take 5 and are pushed 2 downhill.' },
  mendGate:     { name: 'Mend & Bind', icon: '✚', ap: 1, cd: 2, range: 3,
    text: 'Heal an ally or a sluice gate for 8.' },
  waterStep:    { name: 'Water Step', icon: '↝', ap: 1, cd: 3, range: 6,
    text: 'Slip along the channels to any water tile in range 6.' },
  brace:        { name: 'Brace Spear', icon: '⛨', ap: 1, cd: 2, range: 0,
    text: 'Overwatch: strike the first beast that moves within spear reach 2.' },
  pierce:       { name: 'Piercing Thrust', icon: '➶', ap: 1, cd: 2, range: 2,
    text: 'A line thrust: 9 damage, ignores bamboo cover.' },
  sweep:        { name: 'Terrace Sweep', icon: '◠', ap: 1, cd: 3, range: 0,
    text: 'Sweep every adjacent beast for 5 and push them 1 tile.' },
  flare:        { name: 'Flare', icon: '✦', ap: 1, cd: 2, range: 4,
    text: 'Blind a beast: −30 hit for 2 rounds, and it is lit (+15 to hit it).' },
  guidingLight: { name: 'Guiding Light', icon: '☀', ap: 1, cd: 3, range: 0,
    text: 'Wardens within 3 gain +15 hit until next round.' },
  oilSlick:     { name: 'Oil Slick', icon: '●', ap: 1, cd: 2, range: 4,
    text: 'Oil a tile: beasts crossing it slip, −2 move, 3 fire damage.' },
  snare:        { name: 'Snare Trap', icon: '◎', ap: 1, cd: 2, range: 1,
    text: 'Trap an adjacent tile: first beast in takes 6 and stops.' },
  dash:         { name: 'Mud Dash', icon: '»', ap: 0, cd: 2, range: 0,
    text: 'Free: gain +1 AP right now — dash, strike, or both.' },
  mudThrow:     { name: 'Mud Throw', icon: '✿', ap: 1, cd: 2, range: 3,
    text: 'Mud in the eyes: 3 damage, −25 hit and −2 move for 1 round.' },
  highShot:     { name: 'High Shot', icon: '↑', ap: 1, cd: 2, range: 6,
    text: 'A climbing shot: 9 damage, +20 hit from higher ground.' },
  volley:       { name: 'Kite Volley', icon: '⁂', ap: 1, cd: 3, range: 5,
    text: 'Arrows rain on a tile and its neighbours for 4 each.' },
  windGust:     { name: 'Wind Gust', icon: '≀', ap: 1, cd: 2, range: 4,
    text: 'Push a beast 3 tiles downhill; 4 damage if it hits rock or gate.' },
  rally:        { name: 'Rally Beat', icon: '♪', ap: 1, cd: 3, range: 3,
    text: 'Give an ally +1 AP this round. The drum decides who moves.' },
  warBeat:      { name: 'War Beat', icon: '♫', ap: 1, cd: 3, range: 0,
    text: 'Wardens within 3 gain +3 damage until next round.' },
  rootSong:     { name: 'Root Song', icon: '❀', ap: 1, cd: 3, range: 3,
    text: 'Heal an ally 7 and clear blind, mud and slow.' },
};

// 5 beast kinds. Each fights differently, so positioning answers differ.
export const BEASTS = {
  boar:    { name: 'Ember Boar', hp: 18, move: 5, speed: 8, dmg: 6, hit: 78, range: 1,
    color: 0x5a3a2a, accent: 0xff7b3a, prop: 'boar',
    text: 'Charges: +4 damage after moving 3+ tiles in a straight line.' },
  heron:   { name: 'Mist Heron', hp: 14, move: 6, speed: 10, dmg: 4, hit: 82, range: 2,
    color: 0xcfd8dc, accent: 0x7fb3c8, prop: 'heron', flies: true,
    text: 'Flies over channels and bamboo; strikes from reach 2, then slips away.' },
  rootback:{ name: 'Rootback', hp: 32, move: 3, speed: 4, dmg: 8, hit: 72, range: 1,
    color: 0x4a5d3a, accent: 0x8a6a3a, prop: 'rootback', armor: 2,
    text: 'Bark armor −2 per hit. Its roots hold a warden in place (no move).' },
  husk:    { name: 'Silt Husk', hp: 14, move: 4, speed: 6, dmg: 5, hit: 75, range: 4,
    color: 0xb8a888, accent: 0x6a7a8a, prop: 'husk',
    text: 'A drowned scarecrow that throws silt from range 4 and loves cover.' },
  buffalo: { name: 'The Drowned Buffalo', hp: 56, move: 4, speed: 5, dmg: 10, hit: 80, range: 1,
    color: 0x3a4a5a, accent: 0x9fd8e8, prop: 'buffalo', armor: 1, boss: true,
    text: 'Boss of dawn 7. Stomp shakes every adjacent terrace; floods heal it.' },
};

// 7 dawns. Layout rows run top (high terrace) to bottom (low terrace):
// . terrace  W water  B bamboo  L lantern  R rock  S sluice gate
// Gates across the campaign: 1+1+2+2+2+2+2 = 12 sluice gates.
export const MISSIONS = [
  { name: 'Dawn 1 — First Mist', objective: 'rout', rounds: 8,
    brief: 'Boars in the lower terraces. Drive them off before the mist lifts.',
    layout: [
      '...........',
      '..B.....B..',
      '....W......',
      '.L..W...L..',
      '....W..B...',
      '..B.W......',
      '....W...S..',
      '...........'],
    beasts: [['boar', 8, 1], ['boar', 9, 3], ['boar', 7, 5], ['husk', 10, 2]],
    wardens: [[1, 6], [2, 5], [1, 4], [3, 6], [0, 5], [2, 7]] },
  { name: 'Dawn 2 — Herons at the Gate', objective: 'defend', rounds: 6,
    brief: 'Mist herons want the north gate open. Keep it standing 6 rounds.',
    layout: [
      '....S......',
      '..B.W...B..',
      '....W......',
      '.B..W..R...',
      '....W......',
      '..L.W...L..',
      '....W..B...',
      '...........'],
    beasts: [['heron', 2, 0], ['heron', 7, 0], ['heron', 9, 2], ['boar', 9, 5], ['husk', 0, 2]],
    wardens: [[3, 3], [5, 3], [4, 5], [6, 4], [2, 5], [4, 6]] },
  { name: 'Dawn 3 — Two Gates, One Hill', objective: 'defend', rounds: 7,
    brief: 'Two gates, one hill, and rootbacks in the bamboo. Hold both.',
    layout: [
      '..S.....S..',
      '..W..B..W..',
      '..W.....W..',
      '.BWWW.WWWB.',
      '....W......',
      '..B.W...B..',
      '.L..W...L..',
      '....W......'],
    beasts: [['rootback', 5, 1], ['boar', 0, 3], ['boar', 10, 3], ['husk', 5, 0], ['heron', 9, 5]],
    wardens: [[3, 5], [5, 4], [4, 6], [6, 6], [2, 6], [5, 7]] },
  { name: 'Dawn 4 — The Silt Choir', objective: 'rout', rounds: 9,
    brief: 'Silt husks sing from the bamboo. Break the choir, all of it.',
    layout: [
      '.B..W...B..',
      '....W......',
      '..B.W..B...',
      '....W..R...',
      '.R..W......',
      '....W..B.S.',
      '..B.W......',
      '....W...S..'],
    beasts: [['husk', 1, 0], ['husk', 9, 0], ['husk', 5, 2], ['boar', 8, 4], ['rootback', 9, 6], ['heron', 0, 4]],
    wardens: [[2, 6], [4, 5], [3, 7], [6, 7], [1, 7], [5, 6]] },
  { name: 'Dawn 5 — Boar Weather', objective: 'defend', rounds: 7,
    brief: 'A boar storm rolls downhill at both gates. Brace, flood, hold.',
    layout: [
      '...........',
      '.S..W...S..',
      '....W..B...',
      '..B.W......',
      '....WWWW...',
      '.L.....W.L.',
      '....B..W...',
      '...........'],
    beasts: [['boar', 5, 0], ['boar', 7, 2], ['boar', 3, 2], ['rootback', 5, 3], ['husk', 10, 4], ['heron', 0, 1]],
    wardens: [[2, 4], [4, 4], [3, 6], [6, 5], [1, 5], [5, 6]] },
  { name: 'Dawn 6 — The Night the River Rose', objective: 'survive', rounds: 6,
    brief: 'The river is rising and everything in it is awake. Survive 6 rounds.',
    layout: [
      '..S..W..S..',
      '....WW.....',
      '.B..W..B...',
      '....W..R...',
      '..WWWWWW...',
      '....W......',
      '.L..W...L..',
      '....W......'],
    beasts: [['rootback', 5, 1], ['boar', 1, 1], ['boar', 9, 1], ['husk', 0, 4], ['husk', 10, 4], ['heron', 5, 0], ['heron', 8, 3]],
    wardens: [[3, 5], [5, 5], [4, 7], [6, 6], [2, 6], [5, 7]] },
  { name: 'Dawn 7 — Festival of the Last Gate', objective: 'boss', rounds: 10,
    brief: 'Festival dawn. The Drowned Buffalo comes for the last gates itself.',
    layout: [
      '...........',
      '..S..W..S..',
      '....W......',
      '.B..W...B..',
      '....W..R...',
      '..B.W......',
      '.L..W...L..',
      '...........'],
    beasts: [['buffalo', 5, 0], ['boar', 2, 1], ['boar', 8, 1], ['husk', 0, 2], ['husk', 10, 2], ['heron', 5, 2]],
    wardens: [[3, 6], [5, 5], [4, 7], [6, 6], [2, 6], [5, 7]] },
];

// Between-dawn draft: pick 1 of 3 tools. Sets of two switch a bonus on.
export const TOOLS = [
  { id: 'bronzeValve', name: 'Bronze Valve', set: 'Water', rarity: 'Rare', text: 'Open the Sluice deals +3 and pushes 1 farther.' },
  { id: 'reedSandals', name: 'Reed Sandals', set: 'Water', rarity: 'Common', text: 'Water channels cost 1 move for every warden.' },
  { id: 'gateChains', name: 'Gate Chains', set: 'Water', rarity: 'Rare', text: 'Every sluice gate gains +10 HP.' },
  { id: 'bambooTips', name: 'Hardened Bamboo Tips', set: 'Bamboo', rarity: 'Common', text: 'Spear and bow deal +2 damage.' },
  { id: 'wovenVests', name: 'Woven Vests', set: 'Bamboo', rarity: 'Common', text: 'Every warden gains +4 max HP and heals 4.' },
  { id: 'thornSnares', name: 'Thorn Snares', set: 'Bamboo', rarity: 'Rare', text: 'Snare traps deal +4 and root for a round.' },
  { id: 'stormLantern', name: 'Storm Lantern', set: 'Lantern', rarity: 'Rare', text: 'Flare also deals 4 and lights a 3×3 patch.' },
  { id: 'festivalOil', name: 'Festival Oil', set: 'Lantern', rarity: 'Common', text: 'Oil slicks burn for +3.' },
  { id: 'dawnKite', name: 'Dawn Kite', set: 'Lantern', rarity: 'Rare', text: 'Ratna gains +1 range and +10 hit.' },
  { id: 'elderDrumskin', name: 'Elder Drumskin', set: 'Drum', rarity: 'Rare', text: 'Rally Beat also heals its target 4.' },
  { id: 'harvestRice', name: 'Harvest Rice Cakes', set: 'Drum', rarity: 'Common', text: 'Heal every warden 8 right now.' },
  { id: 'mistBell', name: 'Mist Bell', set: 'Drum', rarity: 'Rare', text: 'Beasts start each dawn slowed (−2 move, round 1).' },
];

export const SET_BONUSES = {
  Water: 'Water ×2: flooding also heals wardens standing in channels for 3.',
  Bamboo: 'Bamboo ×2: wardens in bamboo take −2 damage.',
  Lantern: 'Lantern ×2: lit beasts take +2 damage from every hit.',
  Drum: 'Drum ×2: the first warden each round gains +1 AP.',
};

export const RULES_TEXT =
  '2 AP per turn · blue = move · red = attack range · higher terrace +10 hit, ' +
  'bamboo cover −20 · water slows and carries the flood · defend the sluice gates · ' +
  'Tab cycle · 1-3 abilities · E wait · click a tile or beast';

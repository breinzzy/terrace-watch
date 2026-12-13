// The 3D terrace hill: stepped rice terraces, water channels, bamboo
// stands, lantern posts, sluice gates and the volcano behind. Built
// with vendored Three.js; overlays for move / range / ability tiles
// are translucent so they never hide the board.

import { GRID_W, GRID_H } from './config.js';

const THREE = window.THREE;
export const tileToWorld = (x, y, height = 0) => ({
  x: x - (GRID_W - 1) / 2,
  y: height,
  z: y - (GRID_H - 1) / 2,
});

const TILE_COLORS = {
  terrace: [0x6fae4e, 0x7fbb57, 0x5f9e46, 0x8ac464],
  water: 0x3a7ca5,
  bamboo: 0x4a7c3a,
  lantern: 0x77a653,
  rock: 0x6a6a72,
  sluice: 0x8a6a3a,
};

function gradientSky() {
  const canvas = document.createElement('canvas');
  canvas.width = 4; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#2a4a6a');
  grad.addColorStop(0.45, '#7fb3c8');
  grad.addColorStop(0.72, '#f2c98a');
  grad.addColorStop(1, '#f7e3b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  return new THREE.CanvasTexture(canvas);
}

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = gradientSky();
  scene.fog = new THREE.Fog(0xd8e4e0, 26, 46);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  camera.position.set(0, 10.2, 11.6);
  camera.lookAt(0, -0.2, -0.35);

  const sun = new THREE.DirectionalLight(0xffe3b3, 2.6);
  sun.position.set(-7, 12, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -11; sun.shadow.camera.right = 11;
  sun.shadow.camera.top = 11; sun.shadow.camera.bottom = -11;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xbfe3f2, 0x4a6a3a, 1.15));

  // Volcano and far hills behind the terraces.
  const volcano = new THREE.Mesh(
    new THREE.ConeGeometry(7.5, 8.5, 7),
    new THREE.MeshStandardMaterial({ color: 0x5a6a7a, flatShading: true }));
  volcano.position.set(-11, 2.2, -15);
  scene.add(volcano);
  const crater = new THREE.Mesh(
    new THREE.ConeGeometry(1.7, 1.1, 7),
    new THREE.MeshStandardMaterial({ color: 0xd97b2f, emissive: 0x8a3a00, flatShading: true }));
  crater.position.set(-11, 6.2, -15);
  scene.add(crater);
  for (let i = 0; i < 5; i++) {
    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(5 + i, 3.4 + (i % 3), 6),
      new THREE.MeshStandardMaterial({ color: i % 2 ? 0x4a7a5a : 0x5a8a6a, flatShading: true }));
    hill.position.set(-14 + i * 7.5, 0.4, -13 - (i % 2) * 2.5);
    scene.add(hill);
  }
  // Dawn sun disc.
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.5, 32),
    new THREE.MeshBasicMaterial({ color: 0xffd166, fog: false }));
  sunDisc.position.set(10.5, 6.4, -18);
  scene.add(sunDisc);

  const boardGroup = new THREE.Group();
  const overlayGroup = new THREE.Group();
  const unitGroup = new THREE.Group();
  scene.add(boardGroup, overlayGroup, unitGroup);

  const world = {
    renderer, scene, camera, boardGroup, overlayGroup, unitGroup,
    waterMeshes: [], lanternLights: [], mistPlanes: [], time: 0,
    resize() {
      const w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h, false);
      const view = 9.05;
      camera.left = -view * (w / h) / 1.45;
      camera.right = view * (w / h) / 1.45;
      camera.top = view / 1.45;
      camera.bottom = -view / 1.45;
      camera.updateProjectionMatrix();
    },
    render(dt) {
      world.time += dt;
      world.waterMeshes.forEach((mesh, i) => {
        mesh.position.y = mesh.userData.baseY + Math.sin(world.time * 2 + i) * 0.018;
        mesh.material.opacity = 0.82 + Math.sin(world.time * 1.6 + i * 1.3) * 0.08;
      });
      world.mistPlanes.forEach((mesh, i) => {
        mesh.position.x = mesh.userData.baseX + Math.sin(world.time * 0.14 + i * 2) * 1.6;
      });
      renderer.render(scene, camera);
    },
  };
  world.resize();
  window.addEventListener('resize', world.resize);
  return world;
}

function seeded(x, y, n) {
  const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

export function buildBoard(world, battle) {
  world.boardGroup.clear();
  world.waterMeshes = [];
  world.lanternLights = [];
  world.mistPlanes = [];
  const group = world.boardGroup;

  // Earth skirt under the whole hill.
  const skirt = new THREE.Mesh(
    new THREE.BoxGeometry(GRID_W + 1.6, 1.6, GRID_H + 1.6),
    new THREE.MeshStandardMaterial({ color: 0x5a4632, flatShading: true }));
  skirt.position.y = -1.15;
  skirt.receiveShadow = true;
  group.add(skirt);

  for (const tile of battle.tiles) {
    const pos = tileToWorld(tile.x, tile.y);
    const depth = tile.height + 0.55;
    const colors = TILE_COLORS[tile.kind];
    const color = Array.isArray(colors)
      ? colors[Math.floor(seeded(tile.x, tile.y, 1) * colors.length)]
      : colors;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.97, depth, 0.97),
      new THREE.MeshStandardMaterial({ color, flatShading: true }));
    box.position.set(pos.x, tile.height - depth / 2 + 0.28, pos.z);
    box.receiveShadow = true;
    box.castShadow = tile.height > 1.2;
    box.userData.tile = tile;
    group.add(box);
    // Bright top rim so every grid cell reads at thumbnail size.
    const rim = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.97, 0.97)),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34 }));
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(pos.x, tile.height + 0.29, pos.z);
    group.add(rim);

    if (tile.kind === 'water') {
      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(0.94, 0.94),
        new THREE.MeshStandardMaterial({
          color: 0x5ab3d9, transparent: true, opacity: 0.85,
          emissive: 0x1a4a6a, roughness: 0.25 }));
      water.rotation.x = -Math.PI / 2;
      water.position.set(pos.x, tile.height + 0.31, pos.z);
      water.userData.baseY = tile.height + 0.31;
      group.add(water);
      world.waterMeshes.push(water);
    }
    if (tile.kind === 'terrace' || tile.kind === 'lantern') {
      // Rice sprouts: little green cones in rows.
      for (let i = 0; i < 5; i++) {
        const sprout = new THREE.Mesh(
          new THREE.ConeGeometry(0.055, 0.24, 5),
          new THREE.MeshStandardMaterial({ color: 0xa8d86a, flatShading: true }));
        sprout.position.set(
          pos.x - 0.32 + (i % 3) * 0.32 + seeded(tile.x, tile.y, i) * 0.08,
          tile.height + 0.4,
          pos.z - 0.28 + Math.floor(i / 3) * 0.5);
        group.add(sprout);
      }
    }
    if (tile.kind === 'bamboo') {
      for (let i = 0; i < 6; i++) {
        const bx = pos.x - 0.34 + seeded(tile.x, tile.y, i + 9) * 0.68;
        const bz = pos.z - 0.34 + seeded(tile.y, tile.x, i + 3) * 0.68;
        const stalk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.045, 1.5 + seeded(i, tile.x, tile.y) * 0.7, 6),
          new THREE.MeshStandardMaterial({ color: 0x6a9e4a, flatShading: true }));
        stalk.position.set(bx, tile.height + 1.05, bz);
        stalk.castShadow = true;
        group.add(stalk);
        const leaves = new THREE.Mesh(
          new THREE.ConeGeometry(0.24, 0.55, 6),
          new THREE.MeshStandardMaterial({ color: 0x3f7d33, flatShading: true }));
        leaves.position.set(bx, tile.height + 1.95, bz);
        leaves.castShadow = true;
        group.add(leaves);
      }
    }
    if (tile.kind === 'lantern') {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.06, 1.25, 6),
        new THREE.MeshStandardMaterial({ color: 0x6a4a2a, flatShading: true }));
      post.position.set(pos.x + 0.3, tile.height + 0.9, pos.z - 0.3);
      post.castShadow = true;
      group.add(post);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.3, 0.24),
        new THREE.MeshStandardMaterial({
          color: 0xffd166, emissive: 0xffa62b, emissiveIntensity: 1.6 }));
      lamp.position.set(pos.x + 0.3, tile.height + 1.62, pos.z - 0.3);
      group.add(lamp);
      if (world.lanternLights.length < 4) {
        const light = new THREE.PointLight(0xffb84d, 5, 5.5);
        light.position.copy(lamp.position);
        group.add(light);
        world.lanternLights.push(light);
      }
    }
    if (tile.kind === 'rock') {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({ color: 0x7a7a84, flatShading: true }));
      rock.position.set(pos.x, tile.height + 0.55, pos.z);
      rock.rotation.set(seeded(tile.x, tile.y, 4), seeded(tile.y, tile.x, 5), 0);
      rock.castShadow = true;
      group.add(rock);
    }
    if (tile.kind === 'sluice') buildSluiceGate(world, battle, tile);
  }

  // Drifting mist sheets at the hill's edge.
  for (let i = 0; i < 4; i++) {
    const mist = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 1.1),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.13, depthWrite: false }));
    mist.position.set(-6 + i * 4, 0.7 + i * 0.55, -4.6 - i * 0.4);
    mist.userData.baseX = mist.position.x;
    group.add(mist);
    world.mistPlanes.push(mist);
  }
}

function buildSluiceGate(world, battle, tile) {
  const pos = tileToWorld(tile.x, tile.y);
  const gate = battle.gates.find((g) => g.x === tile.x && g.y === tile.y);
  const group = new THREE.Group();
  group.position.set(pos.x, tile.height + 0.28, pos.z);
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a5230, flatShading: true });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x5a3a20, flatShading: true });
  for (const side of [-0.38, 0.38]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.14), wood);
    post.position.set(side, 0.67, 0);
    post.castShadow = true;
    group.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.16), darkWood);
  beam.position.y = 1.38;
  beam.castShadow = true;
  group.add(beam);
  // Gate planks, lowered by damage so the gate's state reads in 3D.
  const planks = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 0.07),
      new THREE.MeshStandardMaterial({ color: i % 2 ? 0x9a6a3a : 0x8a5a30, flatShading: true }));
    plank.position.y = 0.18 + i * 0.22;
    plank.castShadow = true;
    planks.add(plank);
  }
  group.add(planks);
  const wheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.045, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0xc0392b, flatShading: true }));
  wheel.position.set(0.52, 1.05, 0.1);
  wheel.castShadow = true;
  group.add(wheel);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.2),
    new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide }));
  flag.position.set(0.2, 1.55, 0);
  group.add(flag);
  group.userData.gate = gate;
  group.userData.planks = planks;
  world.boardGroup.add(group);
  (world.gateMeshes ??= []).push(group);
}

export function syncGates(world, battle) {
  (world.gateMeshes || []).forEach((group) => {
    const gate = battle.gates.find((g) => g.x === group.userData.gate?.x && g.y === group.userData.gate?.y);
    if (!gate) return;
    const frac = Math.max(0, gate.hp / gate.maxHp);
    group.userData.planks.position.y = -0.55 * (1 - frac);
    group.rotation.z = gate.hp <= 0 ? 0.5 : 0;
  });
}

// Translucent tile overlays: blue move, red attack range, gold ability,
// white hover. Borders keep every tile countable.
export function drawOverlays(world, battle, sets) {
  world.overlayGroup.clear();
  const styles = {
    move: { color: 0x1a7ad9, opacity: 0.62 },
    ring: { color: 0xffc93a, opacity: 0.13 },
    range: { color: 0xd92a1a, opacity: 0.62 },
    ability: { color: 0xf5a623, opacity: 0.58 },
    hover: { color: 0xffffff, opacity: 0.4 },
    path: { color: 0xffffff, opacity: 0.75 },
  };
  for (const [kind, tiles] of Object.entries(sets)) {
    if (!tiles) continue;
    const style = styles[kind];
    for (const t of tiles) {
      const tile = battle.tiles[t.y * GRID_W + t.x];
      const pos = tileToWorld(t.x, t.y);
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(kind === 'path' ? 0.3 : 0.93, kind === 'path' ? 0.3 : 0.93),
        new THREE.MeshBasicMaterial({
          color: style.color, transparent: true, opacity: style.opacity, depthWrite: false }));
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(pos.x, tile.height + 0.34, pos.z);
      world.overlayGroup.add(plane);
      if (kind !== 'path') {
        const edge = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.93, 0.93)),
          new THREE.LineBasicMaterial({ color: style.color, transparent: true, opacity: 0.95 }));
        edge.rotation.x = -Math.PI / 2;
        edge.position.copy(plane.position);
        world.overlayGroup.add(edge);
      }
    }
  }
  // Trap and oil markers stay visible once placed.
  for (const tile of battle.tiles) {
    if (!tile.trap && tile.oil <= 0) continue;
    const pos = tileToWorld(tile.x, tile.y);
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.34, 20),
      new THREE.MeshBasicMaterial({
        color: tile.trap ? 0xff8c3a : 0x2a2a3a, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(pos.x, tile.height + 0.36, pos.z);
    world.overlayGroup.add(marker);
  }
}

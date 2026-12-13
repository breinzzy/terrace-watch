// Unit figures: six wardens with distinct silhouettes and props (gate
// wheel, long spear, glowing lantern, satchel, kite, drum) and five
// beast kinds nobody could confuse (boar, heron, rootback, husk,
// buffalo). Name plates and HP bars ride above every figure so the
// board reads without clicking anything.

import { tileToWorld } from './world3d.js';

const THREE = window.THREE;
const mat = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, ...extra });

function box(w, h, d, color, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}
function cone(r, h, color, x = 0, y = 0, z = 0, seg = 8) {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}
function ball(r, color, x = 0, y = 0, z = 0, extra = {}) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat(color, extra));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}
function pole(r, h, color, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 7), mat(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

function wardenFigure(unit) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.27, 0.56, 8), mat(unit.color));
  body.position.y = 0.42;
  body.castShadow = true;
  g.add(body);
  const sash = box(0.4, 0.1, 0.4, unit.accent, 0, 0.52, 0);
  g.add(sash);
  g.add(ball(0.16, 0xc98a5a, 0, 0.82, 0));                 // head
  g.add(cone(0.28, 0.18, 0xe8d9a0, 0, 1.0, 0, 10));        // woven cone hat
  g.add(box(0.13, 0.3, 0.13, 0x4a3a2a, -0.11, 0.1, 0));    // legs
  g.add(box(0.13, 0.3, 0.13, 0x4a3a2a, 0.11, 0.1, 0));
  const armL = pole(0.05, 0.42, unit.color, -0.26, 0.5, 0);
  armL.rotation.z = 0.5;
  const armR = pole(0.05, 0.42, unit.color, 0.26, 0.5, 0);
  armR.rotation.z = -0.5;
  g.add(armL, armR);

  switch (unit.prop) {
    case 'wheel': { // Sari: red gate wheel on her back, hook in hand
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 18), mat(0xc0392b));
      wheel.position.set(0, 0.62, -0.24);
      wheel.castShadow = true;
      g.add(wheel);
      const hook = pole(0.03, 0.7, 0x8a8a92, 0.36, 0.55, 0.1);
      hook.rotation.z = -0.4;
      g.add(hook);
      break;
    }
    case 'spear': { // Bimo: spear taller than he is
      const spear = pole(0.03, 1.7, 0x9a7a4a, 0.34, 0.95, 0);
      g.add(spear);
      g.add(cone(0.07, 0.3, 0xd8d8e0, 0.34, 1.92, 0, 6));
      g.add(box(0.3, 0.42, 0.06, 0x6a9e4a, -0.32, 0.5, 0.08)); // bamboo shield
      break;
    }
    case 'lantern': { // Tini: glowing lantern on a pole
      g.add(pole(0.03, 1.35, 0x6a4a2a, 0.34, 0.8, 0));
      g.add(box(0.26, 0.32, 0.26, 0xffd166, 0.34, 1.5, 0));
      const glow = ball(0.2, 0xffc93a, 0.34, 1.5, 0,
        { emissive: 0xffa62b, emissiveIntensity: 1.8, transparent: true, opacity: 0.55 });
      g.add(glow);
      break;
    }
    case 'satchel': // Joko: satchel, rope coil, low crouch
      g.add(box(0.3, 0.34, 0.16, 0x9fd8e8, -0.3, 0.42, 0));
      { const coil = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 7, 14), mat(0xc9a86a));
        coil.position.set(0.3, 0.55, 0); coil.castShadow = true; g.add(coil); }
      g.scale.y = 0.92;
      break;
    case 'kite': { // Ratna: bow plus the dawn kite flying above her
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 14, Math.PI), mat(0x7a4a2a));
      bow.position.set(0.36, 0.62, 0);
      bow.rotation.z = -Math.PI / 2;
      bow.castShadow = true;
      g.add(bow);
      const kite = new THREE.Group();
      const sail = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 4),
        new THREE.MeshStandardMaterial({ color: 0xff8fab, flatShading: true, side: THREE.DoubleSide }));
      sail.rotation.x = Math.PI;
      kite.add(sail);
      kite.position.set(0.55, 2.15, -0.3);
      kite.userData.isKite = true;
      g.add(kite);
      const string = pole(0.008, 1.5, 0xffffff, 0.45, 1.4, -0.15);
      string.rotation.z = 0.18;
      g.add(string);
      break;
    }
    case 'drum': { // Pak Darma: big drum worn at the belly, white beard
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.34, 12), mat(0xa63d40));
      drum.rotation.x = Math.PI / 2;
      drum.position.set(0, 0.45, 0.3);
      drum.castShadow = true;
      g.add(drum);
      g.add(ball(0.17, 0xf2f2f2, 0, 0.72, 0.08));
      break;
    }
    default: break;
  }
  return g;
}

function beastFigure(unit) {
  const g = new THREE.Group();
  switch (unit.prop) {
    case 'boar': {
      const body = ball(0.34, unit.color, 0, 0.42, 0);
      body.scale.set(1.25, 0.9, 0.9);
      g.add(body);
      g.add(ball(0.2, 0x6a4632, 0.42, 0.4, 0));
      g.add(box(0.16, 0.14, 0.2, 0xd98a8a, 0.62, 0.36, 0));       // snout
      g.add(cone(0.045, 0.22, 0xf2e8d0, 0.58, 0.5, 0.14, 5));     // tusks
      g.add(cone(0.045, 0.22, 0xf2e8d0, 0.58, 0.5, -0.14, 5));
      for (let i = 0; i < 5; i++) g.add(cone(0.06, 0.3, 0xff7b3a, -0.3 + i * 0.16, 0.78, 0, 5)); // ember mane
      for (const [lx, lz] of [[-0.24, 0.16], [-0.24, -0.16], [0.26, 0.16], [0.26, -0.16]]) {
        g.add(box(0.11, 0.3, 0.11, 0x4a3226, lx, 0.12, lz));
      }
      break;
    }
    case 'heron': {
      g.add(pole(0.03, 0.62, 0x8a9aa2, -0.09, 0.31, 0));
      g.add(pole(0.03, 0.62, 0x8a9aa2, 0.09, 0.31, 0));
      const body = ball(0.26, unit.color, 0, 0.78, 0);
      body.scale.set(1.3, 0.85, 0.8);
      g.add(body);
      const neck = pole(0.05, 0.5, unit.color, 0.34, 1.05, 0);
      neck.rotation.z = -0.5;
      g.add(neck);
      g.add(ball(0.13, 0xe8f0f2, 0.52, 1.28, 0));
      const beak = cone(0.05, 0.44, 0xf2a65a, 0.82, 1.26, 0, 6);
      beak.rotation.z = -Math.PI / 2;
      g.add(beak);
      for (const side of [-1, 1]) {
        const wing = box(0.62, 0.05, 0.34, 0x9fc4d4, -0.08, 0.95, side * 0.34);
        wing.rotation.x = side * 0.55;
        wing.userData.isWing = side;
        g.add(wing);
      }
      break;
    }
    case 'rootback': {
      const body = ball(0.44, unit.color, 0, 0.5, 0);
      body.scale.set(1.1, 0.95, 1);
      g.add(body);
      g.add(ball(0.24, 0x5d7050, 0.44, 0.42, 0));
      for (let i = 0; i < 6; i++) {
        const branch = pole(0.035, 0.55, 0x6a4a2a, -0.3 + (i % 3) * 0.28, 1.05, (i < 3 ? -0.16 : 0.16));
        branch.rotation.z = -0.4 + i * 0.14;
        g.add(branch);
        g.add(ball(0.13, 0x6a9e4a, -0.42 + (i % 3) * 0.3, 1.32, (i < 3 ? -0.2 : 0.2)));
      }
      for (const [lx, lz] of [[-0.28, 0.22], [-0.28, -0.22], [0.3, 0.22], [0.3, -0.22]]) {
        g.add(box(0.16, 0.36, 0.16, 0x4a3a26, lx, 0.15, lz));
      }
      break;
    }
    case 'husk': {
      g.add(pole(0.045, 1.15, 0x6a5232, 0, 0.58, 0));
      const arms = pole(0.04, 1.05, 0x6a5232, 0, 0.92, 0);
      arms.rotation.z = Math.PI / 2;
      g.add(arms);
      g.add(box(0.44, 0.55, 0.3, unit.color, 0, 0.72, 0));        // straw coat
      g.add(ball(0.17, 0xd8c8a0, 0, 1.28, 0));
      g.add(cone(0.36, 0.22, 0x8a7a52, 0, 1.46, 0, 9));           // drowned hat
      g.add(ball(0.045, 0x2a3a4a, 0.07, 1.3, 0.15));              // silt eyes
      g.add(ball(0.045, 0x2a3a4a, -0.07, 1.3, 0.15));
      break;
    }
    case 'buffalo': {
      const body = ball(0.52, unit.color, 0, 0.62, 0);
      body.scale.set(1.35, 0.95, 0.95);
      g.add(body);
      g.add(ball(0.3, 0x46586a, 0.66, 0.58, 0));
      g.add(box(0.24, 0.2, 0.3, 0x5a6a7a, 0.98, 0.5, 0));
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 7, 12, Math.PI * 0.9),
          mat(0xe8e0c8));
        horn.position.set(0.62, 0.82, side * 0.3);
        horn.rotation.set(side * 0.4, 0, 2.4);
        horn.castShadow = true;
        g.add(horn);
      }
      for (let i = 0; i < 6; i++) g.add(cone(0.07, 0.34, 0x9fd8e8, -0.5 + i * 0.2, 1.14, 0, 5));
      for (const [lx, lz] of [[-0.42, 0.26], [-0.42, -0.26], [0.44, 0.26], [0.44, -0.26]]) {
        g.add(box(0.17, 0.48, 0.17, 0x2f3f4f, lx, 0.2, lz));
      }
      g.scale.setScalar(1.18);
      break;
    }
    default: break;
  }
  return g;
}

function namePlate(unit) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 56;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = unit.side === 'warden' ? 'rgba(16,52,44,0.88)' : 'rgba(74,24,20,0.88)';
  ctx.beginPath();
  ctx.roundRect(8, 6, 240, 44, 12);
  ctx.fill();
  ctx.strokeStyle = unit.side === 'warden' ? '#ffd166' : '#ff9a7a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 27px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(unit.name, 128, 29);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false }));
  sprite.scale.set(1.18, 0.26, 1);
  sprite.position.y = unit.boss ? 2.15 : 1.78;
  sprite.renderOrder = 20;
  return sprite;
}

export function createUnitMesh(unit) {
  const group = new THREE.Group();
  const figure = unit.side === 'warden' ? wardenFigure(unit) : beastFigure(unit);
  group.add(figure);
  group.add(namePlate(unit));
  // Team ring on the ground: gold wardens, red beasts.
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.44, 28),
    new THREE.MeshBasicMaterial({
      color: unit.side === 'warden' ? 0xffd166 : 0xd94a3a,
      transparent: true, opacity: 0.95, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);
  // HP bar: dark backing plus a coloured fill that scales with hp.
  const barBg = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.11),
    new THREE.MeshBasicMaterial({ color: 0x1a1a22, transparent: true, opacity: 0.85, depthTest: false }));
  barBg.position.y = unit.boss ? 1.92 : 1.56;
  barBg.renderOrder = 19;
  const barFill = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.075),
    new THREE.MeshBasicMaterial({ color: 0x63d66a, depthTest: false }));
  barFill.position.set(0, barBg.position.y, 0.001);
  barFill.renderOrder = 20;
  group.add(barBg, barFill);
  group.userData = { figure, ring, barBg, barFill, unit, flash: 0, lunge: 0 };
  return group;
}

export function syncUnitMeshes(world, battle, activeUid, time, dt) {
  const seen = new Set();
  for (const unit of battle.units) {
    seen.add(unit.uid);
    let mesh = world.unitMeshes?.get(unit.uid);
    if (!mesh) {
      mesh = createUnitMesh(unit);
      const tile = battle.tiles[unit.y * 11 + unit.x];
      const pos = tileToWorld(unit.x, unit.y);
      mesh.position.set(pos.x, tile.height + 0.28, pos.z);
      world.unitGroup.add(mesh);
      (world.unitMeshes ??= new Map()).set(unit.uid, mesh);
    }
    const tile = battle.tiles[unit.y * 11 + unit.x];
    const target = tileToWorld(unit.x, unit.y);
    const targetY = tile.height + 0.28 + (unit.flies ? 0.55 + Math.sin(time * 3 + unit.x) * 0.07 : 0);
    const k = Math.min(1, dt * 7);
    mesh.position.x += (target.x - mesh.position.x) * k;
    mesh.position.z += (target.z - mesh.position.z) * k;
    mesh.position.y += (targetY - mesh.position.y) * k;
    const { figure, ring, barBg, barFill } = mesh.userData;
    figure.position.y = unit.alive ? Math.abs(Math.sin(time * 2.2 + unit.x * 1.7 + unit.y)) * 0.035 : 0;
    figure.rotation.z = unit.alive ? 0 : Math.PI / 2.4;
    figure.rotation.y = unit.side === 'beast' ? -0.5 : 0.35;
    figure.traverse((child) => {
      if (child.userData.isKite) {
        child.position.y = 2.15 + Math.sin(time * 1.8) * 0.12;
        child.rotation.z = Math.sin(time * 1.3) * 0.22;
      }
      if (child.userData.isWing) child.rotation.x = child.userData.isWing * (0.55 + Math.sin(time * 6) * 0.3);
    });
    if (mesh.userData.flash > 0) {
      mesh.userData.flash -= dt;
      figure.scale.setScalar(1.12);
    } else figure.scale.setScalar(1);
    const frac = Math.max(0, unit.hp / unit.maxHp);
    barFill.scale.x = Math.max(0.001, frac);
    barFill.position.x = -0.34 * (1 - frac);
    barFill.material.color.set(frac > 0.5 ? 0x63d66a : frac > 0.25 ? 0xffc93a : 0xd94a3a);
    barBg.quaternion.copy(world.camera.quaternion);
    barFill.quaternion.copy(world.camera.quaternion);
    const isActive = unit.uid === activeUid && unit.alive;
    ring.scale.setScalar(isActive ? 1.25 + Math.sin(time * 5) * 0.14 : 1);
    ring.material.opacity = unit.alive ? (isActive ? 1 : 0.75) : 0.15;
    mesh.visible = true;
  }
  if (world.unitMeshes) {
    for (const [uid, mesh] of world.unitMeshes) {
      if (!seen.has(uid)) { world.unitGroup.remove(mesh); world.unitMeshes.delete(uid); }
    }
  }
}

export function flashUnit(world, uid) {
  const mesh = world.unitMeshes?.get(uid);
  if (mesh) mesh.userData.flash = 0.22;
}

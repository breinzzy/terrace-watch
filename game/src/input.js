// Pointer and keyboard input: raycast picking of terrace tiles, and
// the keyboard map (Tab inspect, arrows cursor, Enter confirm,
// 1-3 abilities, E wait, Esc cancel).

const THREE = window.THREE;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

export function pickTile(world, event) {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, world.camera);
  const tileMeshes = world.boardGroup.children.filter((c) => c.userData.tile);
  const hits = raycaster.intersectObjects(tileMeshes, false);
  if (!hits.length) return null;
  const tile = hits[0].object.userData.tile;
  return { x: tile.x, y: tile.y };
}

export function bindInput(canvas, handlers) {
  canvas.addEventListener('pointermove', (event) => {
    const tile = pickTile(handlers.world, event);
    if (tile) handlers.onHover(tile);
  });
  canvas.addEventListener('click', (event) => {
    const tile = pickTile(handlers.world, event);
    if (tile) handlers.onClick(tile);
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === 'Tab') { event.preventDefault(); handlers.onTab(); }
    else if (key === 'Escape') handlers.onCancel();
    else if (key === 'Enter' || key === ' ') { event.preventDefault(); handlers.onConfirm(); }
    else if (key === 'e' || key === 'E') handlers.onWait();
    else if (['1', '2', '3'].includes(key)) handlers.onAbility(Number(key) - 1);
    else if (key.startsWith('Arrow')) {
      event.preventDefault();
      const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
      handlers.onCursor(delta[0], delta[1]);
    }
  });
}

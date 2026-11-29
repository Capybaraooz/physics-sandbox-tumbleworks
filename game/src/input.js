// input.js — mouse and keyboard: spawn parts, grab and throw, spring links,
// a blast tool for controlled demolition, erase, and the toolbar wiring.

import { explode, makeBall, makeBox, makePlank, makeSpring, makeWheel } from './physics.js';

export const TOOLS = ['ball', 'box', 'plank', 'wheel', 'spring', 'grab', 'bomb', 'erase'];

export function attachInput(canvas, world, state, ui) {
  const mouse = { x: 0, y: 0, down: false, linkFrom: null, held: null };
  state.mouse = mouse;

  function pos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function bodyAt(x, y) {
    for (let i = world.bodies.length - 1; i >= 0; i--) {
      const b = world.bodies[i];
      // Test in the body's own rotated frame so tilted planks stay clickable.
      const dx = x - b.x;
      const dy = y - b.y;
      const c = Math.cos(-b.angle);
      const s = Math.sin(-b.angle);
      const lx = dx * c - dy * s;
      const ly = dx * s + dy * c;
      if (Math.abs(lx) <= b.w / 2 + 4 && Math.abs(ly) <= b.h / 2 + 4) return b;
    }
    return null;
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = pos(event);
    mouse.x = p.x;
    mouse.y = p.y;
    if (mouse.held) {
      mouse.held.px = mouse.held.x;
      mouse.held.py = mouse.held.y;
      mouse.held.x = p.x;
      mouse.held.y = p.y;
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = pos(event);
    mouse.down = true;
    const tool = state.tool;
    if (tool === 'ball') world.bodies.push(makeBall(p.x, p.y, 14 + Math.random() * 10));
    else if (tool === 'box') world.bodies.push(makeBox(p.x, p.y));
    else if (tool === 'plank') world.bodies.push(makePlank(p.x, p.y));
    else if (tool === 'wheel') world.bodies.push(makeWheel(p.x, p.y));
    else if (tool === 'grab') {
      const b = bodyAt(p.x, p.y);
      if (b) { mouse.held = b; b.held = true; }
    } else if (tool === 'spring') {
      const b = bodyAt(p.x, p.y);
      if (!b) return;
      if (!mouse.linkFrom) mouse.linkFrom = b;
      else if (mouse.linkFrom !== b) {
        world.springs.push(makeSpring(mouse.linkFrom, b));
        mouse.linkFrom = null;
        ui.setStatus('Spring linked');
      }
    } else if (tool === 'bomb') {
      explode(world, p.x, p.y);
      ui.blast(p.x, p.y);
    } else if (tool === 'erase') {
      const b = bodyAt(p.x, p.y);
      if (b) removeBody(world, b);
    }
    ui.refreshCounts();
  });

  window.addEventListener('pointerup', () => {
    mouse.down = false;
    if (mouse.held) {
      mouse.held.held = false;
      mouse.held = null;
    }
  });

  window.addEventListener('keydown', (event) => {
    const idx = Number(event.key) - 1;
    if (idx >= 0 && idx < TOOLS.length) ui.selectTool(TOOLS[idx]);
    else if (event.key === ' ') { event.preventDefault(); ui.togglePause(); }
    else if (event.key === 's' || event.key === 'S') ui.toggleSlow();
    else if (event.key === 'c' || event.key === 'C') ui.clearParts();
  });

  return mouse;
}

export function removeBody(world, body) {
  const i = world.bodies.indexOf(body);
  if (i >= 0) world.bodies.splice(i, 1);
  for (let s = world.springs.length - 1; s >= 0; s--) {
    if (world.springs[s].a === body || world.springs[s].b === body) world.springs.splice(s, 1);
  }
}

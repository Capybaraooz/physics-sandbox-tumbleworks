// main.js — wires the world, controls and scoreboard together and runs the
// fixed-step loop. A star counts as toppled once it falls below its perch;
// the blast tool routes through ui.blast so demolition shows dust and status.

import { shakeWorld, stepWorld, WORLD } from './physics.js';
import { burst, drawScene, stepParticles } from './render.js';
import { loadPreset } from './presets.js';
import { attachInput } from './input.js';

const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');

const world = { bodies: [], springs: [] };
const particles = [];
const state = {
  tool: 'ball',
  paused: false,
  slow: false,
  elapsed: 0,
  mouse: null,
};
const settings = { gravity: 900, wind: 0, bounce: 0.9 };

const el = {
  stars: document.getElementById('stars'),
  parts: document.getElementById('parts'),
  clock: document.getElementById('clock'),
  status: document.getElementById('status'),
  pause: document.getElementById('pause'),
  slow: document.getElementById('slow'),
};

const ui = {
  setStatus(text) { el.status.textContent = text; },
  blast(x, y) {
    burst(particles, x, y, 9);
    burst(particles, x - 14, y + 6, 6);
    burst(particles, x + 14, y + 6, 6);
    ui.setStatus('Boom — parts scattered');
  },
  refreshCounts() {
    el.parts.textContent = String(world.bodies.length);
  },
  selectTool(tool) {
    state.tool = tool;
    document.querySelectorAll('.tool').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    });
    if (state.mouse) state.mouse.linkFrom = null;
  },
  togglePause() {
    state.paused = !state.paused;
    el.pause.textContent = state.paused ? 'Resume' : 'Pause';
    ui.setStatus(state.paused ? 'Paused' : 'Running');
  },
  toggleSlow() {
    state.slow = !state.slow;
    el.slow.classList.toggle('active', state.slow);
    ui.setStatus(state.slow ? 'Slow motion on' : 'Full speed');
  },
  clearParts() {
    world.bodies.length = 0;
    world.springs.length = 0;
    state.elapsed = 0;
    ui.refreshCounts();
    ui.setStatus('Cleared — build something');
  },
};

document.querySelectorAll('.tool').forEach((btn) => {
  btn.addEventListener('click', () => ui.selectTool(btn.dataset.tool));
});
document.querySelectorAll('[data-preset]').forEach((btn) => {
  btn.addEventListener('click', () => {
    loadPreset(world, btn.dataset.preset);
    markPerches();
    state.elapsed = 0;
    ui.refreshCounts();
    ui.setStatus(`Preset loaded: ${btn.textContent}`);
  });
});
document.getElementById('gravity').addEventListener('input', (e) => { settings.gravity = Number(e.target.value); });
document.getElementById('wind').addEventListener('input', (e) => { settings.wind = Number(e.target.value); });
document.getElementById('bounce').addEventListener('input', (e) => { settings.bounce = Number(e.target.value) / 50; });
el.pause.addEventListener('click', ui.togglePause);
el.slow.addEventListener('click', ui.toggleSlow);
document.getElementById('shake').addEventListener('click', () => { shakeWorld(world); ui.setStatus('Shaken'); });
document.getElementById('clear').addEventListener('click', ui.clearParts);

attachInput(canvas, world, state, ui);

function markPerches() {
  for (const body of world.bodies) {
    if (body.star) { body.perchY = body.y; body.toppled = false; }
  }
}

function scoreStars() {
  let toppled = 0;
  for (const body of world.bodies) {
    if (!body.star) continue;
    if (!body.toppled && body.y > (body.perchY ?? body.y) + 60) {
      body.toppled = true;
      ui.setStatus('Star toppled');
    }
    if (body.toppled) toppled++;
  }
  el.stars.textContent = String(toppled);
  const total = world.bodies.filter((b) => b.star).length;
  if (total > 0 && toppled === total && !state.celebrated) {
    state.celebrated = true;
    ui.setStatus('All stars toppled — rebuild bigger');
  }
  if (toppled < total) state.celebrated = false;
}

const params = new URLSearchParams(location.search);
loadPreset(world, params.get('preset') || 'tower');
markPerches();
ui.refreshCounts();
if (params.get('tool')) ui.selectTool(params.get('tool'));

let last = performance.now();
function frame(now) {
  const rawDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused) {
    const dt = state.slow ? rawDt * 0.3 : rawDt;
    state.elapsed += dt;
    stepWorld(world, dt, settings, (body, impact) => {
      burst(particles, body.x, body.y + body.h / 2, impact);
    });
    stepParticles(particles);
    scoreStars();
  }
  el.clock.textContent = `${state.elapsed.toFixed(1)}s`;
  drawScene(ctx, world, particles, state.mouse);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

export { WORLD };

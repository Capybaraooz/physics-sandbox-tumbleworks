// physics.js — verlet bodies, circle/box collisions, spring links, sleeping.
// Bodies are circles or axis-aligned boxes with a visual rotation that follows
// their horizontal motion, which keeps stacks stable while still tumbling.

export const WORLD = { width: 1120, height: 640, floor: 596 };

let nextId = 1;

export function makeBall(x, y, r = 16) {
  return {
    id: nextId++, kind: 'ball', x, y, px: x, py: y, r,
    w: r * 2, h: r * 2, angle: 0, spin: 0,
    mass: r * r * 0.004, rest: 0.55, hue: 18 + Math.random() * 30,
    sleep: 0, star: false,
  };
}

export function makeBox(x, y, w = 44, h = 44) {
  return {
    id: nextId++, kind: 'box', x, y, px: x, py: y, r: Math.max(w, h) / 2,
    w, h, angle: 0, spin: 0,
    mass: w * h * 0.0022, rest: 0.18, hue: 32,
    sleep: 0, star: false,
  };
}

export function makePlank(x, y) {
  const b = makeBox(x, y, 150, 16);
  b.kind = 'plank';
  b.rest = 0.08;
  return b;
}

export function makeWheel(x, y) {
  const b = makeBall(x, y, 24);
  b.kind = 'wheel';
  b.rest = 0.35;
  return b;
}

export function makeStar(x, y) {
  const b = makeBall(x, y, 15);
  b.kind = 'star';
  b.star = true;
  b.rest = 0.3;
  return b;
}

export function makeSpring(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { a, b, rest: Math.hypot(dx, dy), stiff: 0.22 };
}

function halfExtents(body) {
  return { hw: body.w / 2, hh: body.h / 2 };
}

function applyBounds(body, bounceScale) {
  const { hw, hh } = halfExtents(body);
  const rest = body.rest * bounceScale;
  if (body.x - hw < 4) { body.x = 4 + hw; body.px = body.x + (body.x - body.px) * rest; }
  if (body.x + hw > WORLD.width - 4) { body.x = WORLD.width - 4 - hw; body.px = body.x + (body.x - body.px) * rest; }
  if (body.y + hh > WORLD.floor) {
    body.y = WORLD.floor - hh;
    const vy = body.y - body.py;
    body.py = body.y + vy * rest;
    body.px += (body.x - body.px) * 0.12; // floor friction
  }
  if (body.y - hh < 4) { body.y = 4 + hh; body.py = body.y; }
}

function collidePair(a, b, bounceScale) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const ah = halfExtents(a);
  const bh = halfExtents(b);
  const overlapX = ah.hw + bh.hw - Math.abs(dx);
  const overlapY = ah.hh + bh.hh - Math.abs(dy);
  if (overlapX <= 0 || overlapY <= 0) return 0;
  const totalMass = a.mass + b.mass;
  const rest = Math.min(a.rest, b.rest) * bounceScale;
  let impact = 0;
  if (overlapX < overlapY) {
    const dir = dx >= 0 ? 1 : -1;
    const push = overlapX * 0.82;
    a.x -= dir * push * (b.mass / totalMass);
    b.x += dir * push * (a.mass / totalMass);
    const rel = (b.x - b.px) - (a.x - a.px);
    impact = Math.abs(rel);
    const impulse = rel * (1 + rest) * 0.5;
    a.px += impulse * (b.mass / totalMass) * dir;
    b.px -= impulse * (a.mass / totalMass) * dir;
    a.spin += dir * rel * 0.004;
    b.spin -= dir * rel * 0.004;
  } else {
    const dir = dy >= 0 ? 1 : -1;
    const push = overlapY * 0.82;
    a.y -= dir * push * (b.mass / totalMass);
    b.y += dir * push * (a.mass / totalMass);
    const rel = (b.y - b.py) - (a.y - a.py);
    impact = Math.abs(rel);
    const impulse = rel * (1 + rest) * 0.5;
    a.py += impulse * (b.mass / totalMass) * dir;
    b.py -= impulse * (a.mass / totalMass) * dir;
    // tangential friction so stacks settle instead of skating
    const slide = ((b.x - b.px) - (a.x - a.px)) * 0.08;
    a.px += slide * (b.mass / totalMass);
    b.px -= slide * (a.mass / totalMass);
  }
  a.sleep = 0;
  b.sleep = 0;
  return impact;
}

export function stepWorld(world, dt, settings, onImpact) {
  const substeps = 3;
  const sdt = dt / substeps;
  for (let s = 0; s < substeps; s++) {
    for (const body of world.bodies) {
      if (body.held) continue;
      if (body.sleep > 45) continue; // settled bodies rest until a collision wakes them
      const vx = (body.x - body.px) * 0.999;
      const vy = (body.y - body.py) * 0.999;
      body.px = body.x;
      body.py = body.y;
      body.x += vx + settings.wind * sdt * sdt * 60;
      body.y += vy + settings.gravity * sdt * sdt * 60;
      body.angle += body.spin + vx * 0.01;
      body.spin *= 0.96;
      if (Math.abs(vx) + Math.abs(vy) < 0.02) body.sleep++;
      else body.sleep = 0;
    }
    for (const spring of world.springs) {
      const dx = spring.b.x - spring.a.x;
      const dy = spring.b.y - spring.a.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const diff = (dist - spring.rest) / dist;
      const total = spring.a.mass + spring.b.mass;
      const fx = dx * diff * spring.stiff;
      const fy = dy * diff * spring.stiff;
      if (!spring.a.held) { spring.a.x += fx * (spring.b.mass / total); spring.a.y += fy * (spring.b.mass / total); }
      if (!spring.b.held) { spring.b.x -= fx * (spring.a.mass / total); spring.b.y -= fy * (spring.a.mass / total); }
    }
    for (let i = 0; i < world.bodies.length; i++) {
      for (let j = i + 1; j < world.bodies.length; j++) {
        const impact = collidePair(world.bodies[i], world.bodies[j], settings.bounce);
        if (impact > 2.2 && onImpact) onImpact(world.bodies[j], impact);
      }
    }
    for (const body of world.bodies) applyBounds(body, settings.bounce);
  }
}

export function shakeWorld(world, strength = 7) {
  for (const body of world.bodies) {
    body.px -= (Math.random() - 0.5) * strength;
    body.py -= Math.random() * strength * 0.7;
    body.sleep = 0;
  }
}

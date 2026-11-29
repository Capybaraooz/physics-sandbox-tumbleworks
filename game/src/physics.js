// physics.js — verlet bodies, circle/box collisions, spring links, sleeping.
// Boxes carry real angular state: contact impulses apply torque, the floor
// grips and rolls them, and collision extents grow with the rotated shape,
// so planks tip, crates tumble and dominoes fall with believable rotation.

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
  // A rotated box occupies more room: use the axis-aligned box around the
  // turned rectangle so a tipping plank lifts and settles like a real one.
  const hw = body.w / 2;
  const hh = body.h / 2;
  if (body.kind === 'ball' || body.kind === 'wheel' || body.kind === 'star') return { hw, hh };
  const c = Math.abs(Math.cos(body.angle));
  const s = Math.abs(Math.sin(body.angle));
  // Blend toward the rotated extents: full growth makes settled stacks
  // push themselves apart, half growth still lifts a tipping plank.
  return { hw: hw + (hw * c + hh * s - hw) * 0.1, hh: hh + (hw * s + hh * c - hh) * 0.1 };
}

function inertia(body) {
  return Math.max(0.35, (body.w * body.w + body.h * body.h) / 900);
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
    // The floor grips the bottom edge, so sliding boxes roll instead of
    // gliding flat, and a tilted plank rocks back toward rest.
    body.spin += (body.x - body.px) * 0.002 / inertia(body);
    body.spin -= Math.sin(body.angle) * 0.004;
    body.spin *= 0.9;
    // Resting boxes settle flat: ease the angle toward the nearest
    // quarter turn so stacks stop rocking on a corner.
    const quarter = Math.round(body.angle / (Math.PI / 2)) * (Math.PI / 2);
    body.angle += (quarter - body.angle) * 0.05;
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
    // Off-centre hits twist the bodies: torque grows with how far the
    // contact sits from each centre, so edge hits spin crates and planks.
    // Gentle contacts add no torque, which keeps settled stacks calm.
    if (Math.abs(rel) > 1.4) {
      a.spin += dir * rel * (dy / Math.max(24, a.h)) * 0.008 / inertia(a);
      b.spin -= dir * rel * (dy / Math.max(24, b.h)) * 0.008 / inertia(b);
    }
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
    // A load landing off-centre tips what it lands on (seesaws, dominoes).
    if (Math.abs(rel) > 1.4) {
      a.spin += rel * (dx / Math.max(24, a.w)) * 0.008 / inertia(a);
      b.spin -= rel * (dx / Math.max(24, b.w)) * 0.008 / inertia(b);
    }
  }
  a.spin *= 0.92;
  b.spin *= 0.92;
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
      body.spin = Math.max(-0.22, Math.min(0.22, body.spin));
      body.angle += body.spin + vx * 0.004;
      body.spin *= 0.97;
      if (Math.abs(vx) + Math.abs(vy) < 0.02 && Math.abs(body.spin) < 0.004) body.sleep++;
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

export function explode(world, x, y, power = 15) {
  // Radial blast: nearby parts are thrown outward and spun, with the
  // push falling off with distance so towers topple instead of vanishing.
  for (const body of world.bodies) {
    const dx = body.x - x;
    const dy = body.y - y;
    const dist = Math.hypot(dx, dy) || 1;
    const reach = 300;
    if (dist > reach) continue;
    const fall = 1 - dist / reach;
    const push = power * fall * fall;
    body.px -= (dx / dist) * push;
    body.py -= (dy / dist) * push - push * 0.35;
    body.spin += (dx >= 0 ? 1 : -1) * push * 0.012 / inertia(body);
    body.sleep = 0;
  }
}

export function shakeWorld(world, strength = 7) {
  for (const body of world.bodies) {
    body.px -= (Math.random() - 0.5) * strength;
    body.py -= Math.random() * strength * 0.7;
    body.sleep = 0;
  }
}

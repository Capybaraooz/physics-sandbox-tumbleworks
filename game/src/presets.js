// presets.js — ready-made constructions: a tower with a star on top, a spring
// bridge, a wheeled cart aimed at a crate wall, a domino run, a seesaw that
// launches its star, and a wrecking ball swinging at a crate tower.

import { makeBall, makeBox, makePlank, makeSpring, makeStar, makeWheel } from './physics.js';

export function loadPreset(world, name) {
  world.bodies.length = 0;
  world.springs.length = 0;
  if (name === 'bridge') buildBridge(world);
  else if (name === 'cart') buildCart(world);
  else if (name === 'domino') buildDominoes(world);
  else if (name === 'seesaw') buildSeesaw(world);
  else if (name === 'wrecking') buildWrecking(world);
  else buildTower(world);
}

function buildTower(world) {
  const baseX = 820;
  const floorY = 596;
  for (let row = 0; row < 5; row++) {
    const y = floorY - 23 - row * 45;
    const count = row % 2 === 0 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const x = baseX + (i - (count - 1) / 2) * 46;
      world.bodies.push(makeBox(x, y));
    }
  }
  world.bodies.push(makePlank(baseX, floorY - 23 - 5 * 45));
  world.bodies.push(makeStar(baseX, floorY - 60 - 5 * 45));
  const ball = makeBall(300, 180, 20);
  ball.px = ball.x - 7.5;
  world.bodies.push(ball);
  world.bodies.push(makeBox(430, floorY - 23));
  world.bodies.push(makeBox(430, floorY - 68));
}

function buildBridge(world) {
  const left = makeBox(210, 470, 54, 54);
  const right = makeBox(910, 470, 54, 54);
  world.bodies.push(left, right);
  world.bodies.push(makeBox(210, 540, 54, 54));
  world.bodies.push(makeBox(910, 540, 54, 54));
  const deck = [];
  for (let i = 0; i < 6; i++) {
    const plank = makePlank(330 + i * 92, 438);
    deck.push(plank);
    world.bodies.push(plank);
  }
  world.springs.push(makeSpring(left, deck[0]));
  for (let i = 0; i + 1 < deck.length; i++) world.springs.push(makeSpring(deck[i], deck[i + 1]));
  world.springs.push(makeSpring(deck[deck.length - 1], right));
  const cartBall = makeBall(360, 360, 18);
  cartBall.px = cartBall.x - 4;
  world.bodies.push(cartBall);
  world.bodies.push(makeStar(910, 400));
}

function buildCart(world) {
  const deck = makePlank(300, 500);
  const w1 = makeWheel(245, 548);
  const w2 = makeWheel(355, 548);
  world.bodies.push(deck, w1, w2);
  world.springs.push(makeSpring(deck, w1));
  world.springs.push(makeSpring(deck, w2));
  const load = makeBox(300, 452, 40, 40);
  world.bodies.push(load);
  for (const body of [deck, w1, w2, load]) body.px = body.x - 6.5;
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3 - row; i++) {
      world.bodies.push(makeBox(880 + i * 46 + row * 23, 596 - 23 - row * 45));
    }
  }
  world.bodies.push(makeStar(903, 596 - 23 - 3 * 45 - 24));
}

function buildSeesaw(world) {
  const floorY = 596;
  // Fulcrum crate with a long plank balanced across it; a heavy ball drops
  // on the left end and the star on the right end gets launched.
  world.bodies.push(makeBox(560, floorY - 27, 54, 54));
  const plank = makeBox(560, floorY - 62, 340, 16);
  plank.kind = 'plank';
  plank.rest = 0.08;
  world.bodies.push(plank);
  world.bodies.push(makeStar(700, floorY - 92));
  const drop = makeBall(430, 300, 26);
  world.bodies.push(drop);
  world.bodies.push(makeBox(180, floorY - 23));
  world.bodies.push(makeBox(180, floorY - 68));
  world.bodies.push(makeBall(940, floorY - 20, 20));
}

function buildWrecking(world) {
  const floorY = 596;
  // A heavy ball hangs from a spring chain anchored to a high crate stack
  // and swings into a small tower carrying the star.
  world.bodies.push(makeBox(240, floorY - 23));
  world.bodies.push(makeBox(240, floorY - 68));
  world.bodies.push(makeBox(240, floorY - 113));
  const anchor = makeBox(240, floorY - 158);
  world.bodies.push(anchor);
  const link1 = makeBall(330, floorY - 170, 10);
  const link2 = makeBall(420, floorY - 165, 10);
  const ball = makeBall(520, floorY - 150, 30);
  world.bodies.push(link1, link2, ball);
  world.springs.push(makeSpring(anchor, link1));
  world.springs.push(makeSpring(link1, link2));
  world.springs.push(makeSpring(link2, ball));
  for (let row = 0; row < 3; row++) {
    const count = row % 2 === 0 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      world.bodies.push(makeBox(830 + (i - (count - 1) / 2) * 46, floorY - 23 - row * 45));
    }
  }
  world.bodies.push(makePlank(830, floorY - 23 - 3 * 45));
  world.bodies.push(makeStar(830, floorY - 60 - 3 * 45));
}

function buildDominoes(world) {
  for (let i = 0; i < 11; i++) {
    const d = makeBox(240 + i * 58, 596 - 42, 16, 84);
    d.hue = 200 + i * 8;
    world.bodies.push(d);
  }
  const first = world.bodies[0];
  first.px = first.x + 2.6;
  first.angle = 0.12;
  first.spin = 0.045;
  world.bodies.push(makePlank(920, 596 - 120));
  world.bodies.push(makeStar(920, 596 - 150));
  world.bodies.push(makeBall(150, 300, 15));
}

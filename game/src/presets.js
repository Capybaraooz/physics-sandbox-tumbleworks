// presets.js — ready-made constructions: a tower with a star on top, a spring
// bridge, a wheeled cart aimed at a crate wall, and a domino run.

import { makeBall, makeBox, makePlank, makeSpring, makeStar, makeWheel } from './physics.js';

export function loadPreset(world, name) {
  world.bodies.length = 0;
  world.springs.length = 0;
  if (name === 'bridge') buildBridge(world);
  else if (name === 'cart') buildCart(world);
  else if (name === 'domino') buildDominoes(world);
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

function buildDominoes(world) {
  for (let i = 0; i < 11; i++) {
    const d = makeBox(240 + i * 58, 596 - 42, 16, 84);
    d.hue = 200 + i * 8;
    world.bodies.push(d);
  }
  const first = world.bodies[0];
  first.px = first.x + 2.6;
  first.angle = 0.12;
  world.bodies.push(makePlank(920, 596 - 120));
  world.bodies.push(makeStar(920, 596 - 150));
  world.bodies.push(makeBall(150, 300, 15));
}

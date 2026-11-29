// render.js — canvas drawing: sky, floor, bodies with material shading,
// spring links, impact dust, and the star markers.

import { WORLD } from './physics.js';

export function drawScene(ctx, world, particles, mouse) {
  drawBackdrop(ctx);
  for (const spring of world.springs) drawSpring(ctx, spring);
  for (const body of world.bodies) drawBody(ctx, body);
  drawParticles(ctx, particles);
  if (mouse && mouse.linkFrom) {
    ctx.strokeStyle = 'rgba(29,39,51,0.55)';
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(mouse.linkFrom.x, mouse.linkFrom.y);
    ctx.lineTo(mouse.x, mouse.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBackdrop(ctx) {
  ctx.clearRect(0, 0, WORLD.width, WORLD.height);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  cloud(ctx, 150, 70, 46);
  cloud(ctx, 880, 52, 58);
  cloud(ctx, 560, 96, 34);
  ctx.fillStyle = '#8a6f3c';
  ctx.fillRect(0, WORLD.floor, WORLD.width, WORLD.height - WORLD.floor);
  ctx.fillStyle = '#a5854c';
  for (let x = 0; x < WORLD.width; x += 56) ctx.fillRect(x, WORLD.floor, 26, 5);
  ctx.fillStyle = 'rgba(29,39,51,0.35)';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.fillText('workshop floor', 12, WORLD.floor + 26);
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.arc(x + r * 0.5, y + 4, r * 0.42, 0, Math.PI * 2);
  ctx.arc(x - r * 0.5, y + 5, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawSpring(ctx, spring) {
  const { a, b } = spring;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;
  const coils = 9;
  ctx.strokeStyle = '#5c6a76';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  for (let i = 1; i < coils; i++) {
    const t = i / coils;
    const off = (i % 2 === 0 ? 1 : -1) * 6;
    ctx.lineTo(a.x + dx * t + nx * off, a.y + dy * t + ny * off);
  }
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.lineWidth = 1;
}

function drawBody(ctx, body) {
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.angle);
  if (body.kind === 'ball') drawBall(ctx, body);
  else if (body.kind === 'wheel') drawWheel(ctx, body);
  else if (body.kind === 'star') drawStar(ctx, body);
  else if (body.kind === 'plank') drawPlank(ctx, body);
  else drawCrate(ctx, body);
  ctx.restore();
}

function shade(ctx, w, h, base, light) {
  const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  grad.addColorStop(0, light);
  grad.addColorStop(1, base);
  return grad;
}

function drawBall(ctx, body) {
  ctx.fillStyle = shade(ctx, body.w, body.h, `hsl(${body.hue} 72% 42%)`, `hsl(${body.hue} 85% 66%)`);
  ctx.beginPath();
  ctx.arc(0, 0, body.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(29,39,51,0.6)';
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(-body.r * 0.35, -body.r * 0.35, body.r * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

function drawWheel(ctx, body) {
  ctx.fillStyle = '#2e3742';
  ctx.beginPath();
  ctx.arc(0, 0, body.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8d2dc';
  ctx.beginPath();
  ctx.arc(0, 0, body.r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e3742';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * body.r * 0.45, Math.sin(a) * body.r * 0.45);
    ctx.lineTo(Math.cos(a) * body.r * 0.92, Math.sin(a) * body.r * 0.92);
    ctx.stroke();
  }
}

function drawCrate(ctx, body) {
  const { w, h } = body;
  ctx.fillStyle = shade(ctx, w, h, '#9a6b35', '#c99a58');
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = '#5e3f1c';
  ctx.lineWidth = 2;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2, h / 2);
  ctx.moveTo(w / 2, -h / 2);
  ctx.lineTo(-w / 2, h / 2);
  ctx.stroke();
  ctx.lineWidth = 1;
}

function drawPlank(ctx, body) {
  const { w, h } = body;
  ctx.fillStyle = shade(ctx, w, h, '#7c5a2e', '#b08347');
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = '#4e3717';
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = 'rgba(78,55,23,0.5)';
  for (const fx of [-0.35, 0, 0.35]) ctx.fillRect(fx * w - 2, -2, 4, 4);
}

function drawStar(ctx, body) {
  const r = body.r;
  ctx.fillStyle = body.toppled ? '#b8a888' : '#f5b921';
  ctx.strokeStyle = '#8a5c00';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.fillStyle = `rgba(120,96,60,${Math.max(0, p.life)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function burst(particles, x, y, strength) {
  const n = Math.min(10, 3 + Math.floor(strength));
  for (let i = 0; i < n; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 3.4,
      vy: -Math.random() * 2.6,
      r: 2 + Math.random() * 3.5,
      life: 0.75,
    });
  }
}

export function stepParticles(particles) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.09;
    p.life -= 0.03;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

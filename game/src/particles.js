// particles.js — one small pool of sparks and puffs that everything shares:
// engine exhaust, the burst when a discovery lands, docking sparkles, the
// spray of a hard landing. A particle is a point with a velocity, a life and
// a colour; the pool updates and draws them all, and caps itself so a long
// burn cannot flood the frame.

const MAX_PARTICLES = 900;

export function createParticles() {
  const pool = [];
  return {
    spawn(x, y, { count = 8, colour = '#ffffff', speed = 60, life = 0.7, size = 2, spread = Math.PI * 2, angle = 0, drag = 1.5 }) {
      for (let i = 0; i < count; i++) {
        if (pool.length >= MAX_PARTICLES) pool.shift();
        const a = angle + (Math.random() - 0.5) * spread;
        const v = speed * (0.35 + Math.random() * 0.85);
        pool.push({
          x, y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: life * (0.6 + Math.random() * 0.7),
          age: 0,
          colour,
          size: size * (0.6 + Math.random() * 0.8),
          drag,
        });
      }
    },
    update(dt) {
      for (let i = pool.length - 1; i >= 0; i--) {
        const p = pool[i];
        p.age += dt;
        if (p.age >= p.life) {
          pool.splice(i, 1);
          continue;
        }
        const damp = Math.max(0, 1 - p.drag * dt);
        p.vx *= damp;
        p.vy *= damp;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    },
    draw(ctx) {
      for (const p of pool) {
        const fade = 1 - p.age / p.life;
        ctx.globalAlpha = fade * 0.9;
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * fade + 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    clear() {
      pool.length = 0;
    },
  };
}

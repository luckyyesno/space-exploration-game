// starfield.js — the deep background: three layers of stars that slide at
// different rates as the camera moves (parallax), a handful of soft nebula
// clouds baked once to offscreen canvases, and a gentle twinkle. The layers
// are drawn in world space with a wrap, so the field never runs out.

import { VIEW_WIDTH, VIEW_HEIGHT, WORLD_SIZE, COLOURS } from './config.js';

const LAYERS = [
  { count: 420, size: 1.1, parallax: 0.15, alpha: 0.68 },
  { count: 300, size: 1.7, parallax: 0.35, alpha: 0.88 },
  { count: 170, size: 2.5, parallax: 0.6, alpha: 1 },
];

const NEBULA_TINTS = [
  [64, 60, 160],   // indigo
  [20, 110, 130],  // teal
  [130, 50, 120],  // magenta
  [30, 70, 170],   // deep blue
  [90, 40, 140],   // violet
];

function bakeNebula(rng, tint) {
  const size = rng.int(380, 620);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const blobs = rng.int(7, 11);
  for (let i = 0; i < blobs; i++) {
    const x = size * rng.range(0.25, 0.75);
    const y = size * rng.range(0.25, 0.75);
    const r = size * rng.range(0.12, 0.34);
    const [red, green, blue] = tint;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, `rgba(${red}, ${green}, ${blue}, 0.21)`);
    gradient.addColorStop(1, `rgba(${red}, ${green}, ${blue}, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return canvas;
}

export function createStarfield(rng) {
  const layers = LAYERS.map((spec) => ({
    ...spec,
    stars: Array.from({ length: spec.count }, () => ({
      x: rng.range(0, WORLD_SIZE),
      y: rng.range(0, WORLD_SIZE),
      phase: rng.range(0, Math.PI * 2),
      warm: rng.chance(0.22),
    })),
  }));
  const nebulae = Array.from({ length: 9 }, (_, i) => ({
    image: bakeNebula(rng, NEBULA_TINTS[i % NEBULA_TINTS.length]),
    x: rng.range(0, WORLD_SIZE),
    y: rng.range(0, WORLD_SIZE),
    parallax: 0.22,
  }));

  function drawWrapped(ctx, draw, x, y) {
    // The world is a torus for the backdrop: a sprite near an edge is drawn
    // again on the far side so the camera never sees the seam.
    for (const ox of [-WORLD_SIZE, 0, WORLD_SIZE]) {
      for (const oy of [-WORLD_SIZE, 0, WORLD_SIZE]) {
        draw(x + ox, y + oy);
      }
    }
  }

  return {
    draw(ctx, camera, time) {
      const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
      gradient.addColorStop(0, COLOURS.spaceTop);
      gradient.addColorStop(1, COLOURS.spaceBottom);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

      for (const nebula of nebulae) {
        const sx = nebula.x - camera.x * nebula.parallax;
        const sy = nebula.y - camera.y * nebula.parallax;
        drawWrapped(ctx, (x, y) => {
          if (x + nebula.image.width < 0 || y + nebula.image.height < 0 ||
              x > VIEW_WIDTH || y > VIEW_HEIGHT) return;
          ctx.drawImage(nebula.image, x, y);
        }, sx, sy);
      }

      for (const layer of layers) {
        for (const star of layer.stars) {
          const sx = star.x - camera.x * layer.parallax;
          const sy = star.y - camera.y * layer.parallax;
          const twinkle = 0.72 + 0.28 * Math.sin(time * 1.7 + star.phase);
          const alpha = layer.alpha * twinkle;
          drawWrapped(ctx, (x, y) => {
            if (x < -4 || y < -4 || x > VIEW_WIDTH + 4 || y > VIEW_HEIGHT + 4) return;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = star.warm ? '#ffd9a0' : '#dfeaff';
            ctx.fillRect(x, y, layer.size, layer.size);
            if (layer.size > 2) {
              ctx.globalAlpha = alpha * 0.35;
              ctx.fillRect(x - layer.size, y + layer.size / 2 - 0.5, layer.size * 3, 1);
              ctx.fillRect(x + layer.size / 2 - 0.5, y - layer.size, 1, layer.size * 3);
            }
          }, sx, sy);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}

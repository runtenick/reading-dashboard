import { atmosphere, paintWorld } from './atmosphere.mjs?v=fde5975a55255066';
import { colors, layoutStack, designFor, stackHeightMm, selectSpine, overviewScale } from './stack.mjs?v=fde5975a55255066';
import { surface, rect, spine, symbol } from './book.mjs?v=fde5975a55255066';

const canvas = document.getElementById('art');
const ctx = canvas.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const ease = t => (1 - Math.cos(Math.PI * clamp(t))) / 2;
const mix = (a, b, t) => a + (b - a) * t;
const world = surface(1, 1);
let width, height, base, scale, center, layers, pitch;
let art = [], books = [], total = 0;
let explore = null, landing = null, frame, idleTimer;

function shadow(x, w) {
  ctx.fillStyle = '#090b2ab5';
  ctx.beginPath();
  ctx.ellipse(x, 0, w, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function volume(i, pitch) {
  const { top, thickness: h } = layers[i];
  const w = [178, 169, 180, 174, 166, 177, 170][i % 7];
  const dx = 13 + pitch * 30;
  const x = [-3, 1, -1, 3, 0][i % 5] - (w + dx) / 2;
  const edge = Math.min(pitch * 9, h * .12);
  const { face, color } = art[i];
  ctx.save();
  ctx.translate(x, top);
  if (h * scale < 7 || h <= 1) {
    // At a distance the title would resolve into noise. Keep the book's color.
    rect(ctx, color, 0, 0, w + dx, h);
    rect(ctx, '#140d3040', 0, h * .82, w + dx, h * .18);
  } else {
    ctx.save();
    ctx.translate(0, edge);
    ctx.transform(1, -edge / dx, 0, 1, 0, 0);
    rect(ctx, color, 0, 0, dx, h);
    rect(ctx, '#f1debb', 1, h * .14, dx - 2, h * .72);
    ctx.restore();
    // Extend the cloth on thick volumes without stretching the lettering.
    if (h > 32) {
      ctx.drawImage(face, 0, 4, 360, 1, dx, 0, w, h);
      ctx.drawImage(face, 0, 3, 360, 34, dx, (h - 28) / 2, w, 28);
      rect(ctx, '#160f303d', dx, h - 1, w, 1);
    } else {
      ctx.drawImage(face, dx, 0, w, h);
    }
  }
  ctx.restore();
}

function render(now = performance.now()) {
  cancelAnimationFrame(frame);
  clearTimeout(idleTimer);
  if (!width || !height) return;
  const t = reduce.matches ? 0 : now;
  const ms = landing && !reduce.matches ? now - landing.start : 5000;
  const before = landing?.before ?? total;
  const drop = clamp(ms / 660);
  const settle = Math.sin(Math.PI * clamp((ms - 660) / 175));
  if (landing && drop === 1 && !landing.hit) {
    landing.hit = true;
    landing.contact();
  }
  if (landing && ms >= 1510) {
    const done = landing.done;
    landing = null;
    done();
  }
  const framing = ease((ms - 865) / 630);
  const focus = ease(ms / 400) * (1 - framing);
  const empty = !books.length;
  const steady = overviewScale(width, height, total);
  const near = Math.min(height / 388, width / 362, height * .34 / (layers.at(-1)?.thickness || 1));
  const start = overviewScale(width, height, before);
  scale = mix(start, steady, framing) * (1 - focus) + near * focus;
  center = width / 2;
  // Follow the top edge even halfway through a large change of scale.
  const target = mix(before, total, ease(ms / 400));
  base = height * .733 + Math.max(0, target * scale - height * (.39 - .06 * focus));
  if (explore) {
    scale = explore.zoom;
    base = height / 2 + explore.at * scale;
  }
  ctx.imageSmoothingEnabled = false;
  const scene = atmosphere(total, before, ms, reduce.matches);
  paintWorld(world, scene, base * world.canvas.height / height, t);
  ctx.drawImage(world.canvas, 0, 0, width, height);
  ctx.save();
  ctx.translate(center, base);
  ctx.scale(scale, scale);
  if (!empty) shadow(0, 108);
  const clearance = Math.max(0, base - total * scale - height * .28);
  const lift = (1 - drop ** 2) * Math.min(height * .32, clearance, 180 * scale) / scale;
  const squash = Math.min(4, before * .04) * settle;
  for (const [i, layer] of layers.entries()) {
    const active = landing && i === layers.length - 1;
    if (!active && (base + layer.top * scale > height || base + (layer.top + layer.thickness) * scale < 0)) continue;
    ctx.save();
    if (active) {
      ctx.globalAlpha = ease(ms / 200);
      ctx.translate(0, squash - lift - before);
      ctx.rotate(-.12 * (1 - drop));
      ctx.translate(0, before);
    } else if (before) ctx.scale(1, 1 - squash / before);
    volume(i, pitch);
    ctx.restore();
  }
  ctx.restore();
  if (explore) {
    // A glint marks a thin edge without moving either neighboring volume.
    const x = Math.min(width - 22, center + 81 * scale);
    for (const { top, thickness } of layers) {
      const y = base + (top + thickness / 2) * scale;
      if (thickness * scale < 5 && y > 0 && y < height) {
        rect(ctx, '#fff1aa', x - 30, y - 1, 46, 2);
        symbol(ctx, 'Star', '#ffe984', x, y, 18);
      }
    }
  }
  if (landing && ms >= 660 && ms < 1240) {
    const p = (ms - 660) / 580;
    ctx.globalAlpha = 1 - p;
    for (let i = -10; i <= 10; i++) {
      const x = center + i * scale * (9 + 5 * p);
      const y = base - before * scale - Math.sin(p * 3) * (17 + (i * i * 19) % 46);
      symbol(ctx, 'Star', '#ffe8a6', x, y, 4 + i * i % 8);
    }
    ctx.globalAlpha = 1;
  }
  if (reduce.matches) return;
  // The ant and butterfly move only a few pixels per second.
  if (landing) frame = requestAnimationFrame(render);
  else idleTimer = setTimeout(() => { frame = requestAnimationFrame(render); }, 80);
}

export function showStack(list, animation = null) {
  landing = animation && { ...animation, start: performance.now(), before: total };
  books = list;
  total = stackHeightMm(list);
  ({ books: layers, pitch } = layoutStack(books, width, height));
  art = books.map((book, i) => {
    const design = designFor(book, i);
    return { face: spine(book.title, design), color: colors[design.color] };
  });
  render();
}

export function view(position) {
  explore = position;
  if (explore) {
    explore.zoom = clamp(explore.zoom, width / 490, width / 135);
    explore.at = clamp(explore.at, Math.min(total / 2, height * .19 / explore.zoom), total);
  }
  render();
}

export function pick(x, y) {
  if (Math.abs(x - center) > scale * 109 + 14) return -1;
  return selectSpine(layers, y - base, scale);
}

new ResizeObserver(() => {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  const pixel = Math.max(2, Math.round(height / 260));
  world.canvas.width = Math.ceil(width / pixel);
  world.canvas.height = Math.ceil(height / pixel);
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);
  view(explore);
}).observe(canvas);
reduce.onchange = () => render();

import { layoutStack, MUG_HEIGHT_MM as mug } from './stack.mjs?v=48d391b9a989610a';

const canvas = document.getElementById('art');
const ctx = canvas.getContext('2d');
const ice = '#8ff8ff';
const blue = '#5abfff';
const amber = '#ffb16e';
let frame;

function path(points, stroke, fill, width = 1) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  paint(stroke, fill, width);
}

function paint(stroke, fill, width) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

function label(text, x, y, color, size = 11) {
  ctx.fillStyle = color;
  ctx.font = size + 'px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function drawMug(pitch) {
  const rim = (y, r, color, fill) => {
    ctx.beginPath();
    ctx.ellipse(0, y, r, r * pitch, 0, 0, Math.PI * 2);
    paint(color, fill, 1);
  };
  ctx.save();
  ctx.translate(277, 0);
  ctx.beginPath();
  ctx.moveTo(36, -72);
  ctx.bezierCurveTo(78, -84, 74, -22, 35, -20);
  ctx.lineTo(35, -28);
  ctx.bezierCurveTo(62, -30, 66, -72, 36, -64);
  ctx.closePath();
  paint('#c5d8eb', '#19314a', 1.2);
  const r = 37;
  ctx.beginPath();
  ctx.moveTo(-r, -mug);
  ctx.lineTo(-r, -5);
  ctx.ellipse(0, -5, r, r * pitch + 5, 0, Math.PI, 0, true);
  ctx.lineTo(r, -mug);
  paint('#c5d8eb', '#12243bdd', 1.25);
  for (let a = 0; a < 16; a++) {
    const x = r * Math.cos(a * Math.PI / 16);
    const y = r * pitch * Math.sin(a * Math.PI / 16);
    path([[x, y - mug], [x, y - 3]], '#accfee40', null, .7);
  }
  for (let y = -75; y <= 0; y += 15) rim(y, r - 1, '#accfee45');
  rim(-mug, r, '#f1f8ff', '#13273e');
  rim(-mug, r - 4, '#a0b7cd');
  ctx.restore();
}

function drawBook(book, index, pitch, active, empty) {
  const w = [181, 170, 186, 176][index % 4];
  const dx = pitch * 76;
  const dy = -pitch * 116;
  const h = book.thickness;
  const edge = empty ? blue : active ? ice : '#54baff';
  const face = ctx.createLinearGradient(0, 0, w, 0);
  face.addColorStop(0, active ? '#1686b3' : '#103866');
  face.addColorStop(1, active ? '#0a476c' : '#0a203d');
  ctx.save();
  ctx.translate(119 - (w + dx) / 2 + [0, 3, -2][index % 3], book.top - dy / 2);
  if (empty) {
    ctx.setLineDash([4, 4]);
    ctx.globalAlpha = .68;
  }
  const cover = [[0, 0], [dx, dy], [dx + w, dy], [w, 0], [0, 0]];
  path(cover, edge, empty ? '#0b86da22' : active ? '#125b85' : '#154575');
  path([[0, 0], [0, h], [w, h], [w, 0]], edge, empty ? '#0e8ef022' : face);
  path([[w, 0], [w + dx, dy], [w + dx, dy + h], [w, h]], edge, empty ? null : '#061d39');
  if (!empty) {
    for (let y = 3; y < h; y += 3) path([[w, y], [w + dx, dy + y]], '#70ccfa77', null, .65);
    path([[7, 0], [7, h]], edge);
    path([[w - 8, 0], [w - 8, h]], edge);
    if (h >= 9) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(13, 0, w - 26, h);
      ctx.clip();
      const limit = Math.floor((w - 26) / (Math.min(12, h * .7) * .61));
      const letters = Array.from(book.title);
      const title = letters.length > limit ? letters.slice(0, limit - 1).join('') + '…' : book.title;
      label(title, w / 2, h / 2, active ? '#ffffff' : '#bde7ff', Math.min(12, h * .7));
      ctx.restore();
    }
    ctx.transform(1, 0, -dx / 116, pitch, dx, dy);
    ctx.strokeStyle = edge;
    ctx.strokeRect(6, 6, w - 12, 104);
    for (let i = 0; i < 3; i++) {
      const y = 42 + i * 12;
      path([[w / 2 - 18, y], [w / 2, y + 9], [w / 2 + 18, y]], ice, null, 2);
    }
  }
  ctx.restore();
}

const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => (1 - Math.cos(Math.PI * clamp(t))) / 2;

export function drawScene(books, adding = false) {
  cancelAnimationFrame(frame);
  const { width, height } = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const layout = list => layoutStack(list, width, height - 90);
  const next = layout(books);
  const before = adding ? layout(books.slice(0, -1)) : next;
  const milestone = before.levels !== next.levels;
  const motion = adding && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now();

  function render(now) {
    const ms = motion ? now - start : 2000;
    const zoom = ease(ms / 450);
    const scale = before.scale + (next.scale - before.scale) * zoom;
    const pitch = before.pitch + (next.pitch - before.pitch) * ease((ms - 590) / 750);
    const total = -next.books.at(-1)?.top || 0;
    const oldHeight = Math.max(-before.books.at(-1)?.top || 0, mug);
    const center = oldHeight + (Math.max(total, mug) - oldHeight) * zoom;
    const base = (height + center * scale) / 2;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.translate(width / 2, base);
    ctx.scale(scale, scale);
    ctx.translate(-180, 0);
    ctx.lineJoin = 'round';

    // Oblique projection keeps every vertical millimeter the same length.
    for (let i = -10; i <= 10; i++) {
      const y = i * 25 * pitch;
      const x = 180 + i * 25;
      const alpha = (1 - Math.abs(i) / 11) * .28;
      ctx.globalAlpha = alpha;
      path([[-80, y], [440, y]], blue, null, .65);
      path([[x - pitch * 150, pitch * 230], [x + pitch * 150, -pitch * 230]], blue, null, .65);
    }
    ctx.globalAlpha = 1;
    const landing = clamp(ms / 540);
    if (books.length === 0 || total < mug) {
      ctx.setLineDash([3, 5]);
      path([[14, -mug], [230, -mug]], '#ffb16e99', null, .8 / scale);
      ctx.setLineDash([]);
    }
    const lift = (1 - landing ** 2) * Math.min(120, height / scale * .26);
    const pulse = Math.sin(Math.PI * clamp((ms - 540) / 580));
    if (!books.length) drawBook({ top: -18, thickness: 18 }, 0, pitch, false, true);
    for (const [i, book] of next.books.entries()) {
      const top = i === books.length - 1;
      const compression = Math.sin(Math.PI * clamp((ms - 540) / 130));
      ctx.save();
      if (!top) ctx.scale(1, 1 - .012 * compression);
      if (top) {
        ctx.globalAlpha = ease(ms / 180);
        ctx.translate(0, -lift + Math.min(4, .012 * (total - book.thickness)) * compression);
        ctx.rotate(-.08 * (1 - landing));
        ctx.shadowBlur = 12 * ratio;
        ctx.shadowColor = '#24dfff88';
      }
      drawBook(book, i, pitch, top, false);
      ctx.restore();
    }
    drawMug(pitch);

    const ref = Math.max(1, ms < 540 ? before.levels : next.levels);
    const size = 11 / scale;
    const y = -mug * ref;
    const step = Math.max(1, Math.ceil(30 / (mug * scale)));
    const rail = Math.max(290, 230 + 25 / scale);
    for (let level = ref; level > 0; level -= step) {
      const line = -mug * level;
      ctx.setLineDash([3, 5]);
      path([[230, line], [rail + 22 / scale, line]], level === ref ? '#ffb16e99' : '#9bdeff77', null, .8 / scale);
      ctx.setLineDash([]);
      if (level > 1 || ref === 1) label(level * 9 + ' CM', rail, line - (level === 1 ? 40 * pitch : 0) - size, level === ref ? amber : '#97aabe', size);
    }
    if (ref > 1) label('9 CM', rail, -mug - 40 * pitch - size, '#cfe5fa', size);
    if (pulse > 0 && milestone) {
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      const radius = 220 * ease((ms - 540) / 580);
      ctx.ellipse(120, y, radius, radius * pitch, 0, 0, 2 * Math.PI);
      paint(amber, '#ffb16e17', 1.5 / scale);
    }
    if (pulse > 0) {
      ctx.globalAlpha = pulse;
      ctx.shadowColor = milestone ? amber : ice;
      ctx.shadowBlur = 15 * ratio;
      const reach = 360 * ease((ms - 540) / 420);
      path([[0, -total], [reach, -total]], ice, null, 2 / scale);
      if (milestone) path([[0, y], [reach, y]], amber, null, 2 / scale);
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }
    if (ms < 1350) frame = requestAnimationFrame(render);
  }
  render(start);
}

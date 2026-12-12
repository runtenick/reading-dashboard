import { layoutStack, designFor, stackHeightMm, selectSpine, overviewScale } from './stack.mjs?v=83fa859fa0d24577';
import { surface, rect, spine, symbol } from './book.mjs?v=83fa859fa0d24577';

const canvas = document.getElementById('art');
const ctx = canvas.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const ease = t => (1 - Math.cos(Math.PI * clamp(t))) / 2;
const mix = (a, b, t) => a + (b - a) * t;
const load = src => {
  const img = new Image();
  img.src = src;
  return img;
};
const cave = load('./cave.webp?v=83fa859fa0d24577');
const forest = load('./forest.webp?v=83fa859fa0d24577');
const grotto = load('./grotto.webp?v=83fa859fa0d24577');
const dusk = load('./dusk.webp?v=83fa859fa0d24577');
const ledge = load('./ledge.webp?v=83fa859fa0d24577');

// Horizontal runs on a small pixel grid give the steel its stepped reflections.
function mug() {
  const pen = surface(116, 90);
  const ellipse = (x, y, rx, ry, color) => {
    for (let j = -ry; j <= ry; j++) {
      const r = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2));
      rect(pen, color, x - r, y + j, 2 * r + 1, 1);
    }
  };
  const navy = '#0c1030';
  for (const [inset, tone] of [[0, navy], [2, '#8a8bad'], [4, '#fff4dc'], [6, '#56587c'], [9, navy], [11, null]]) {
    pen.beginPath();
    pen.roundRect(59 + inset, 14 + inset, 56 - 2 * inset, 61 - 2 * inset, 19 - inset);
    pen.fillStyle = tone ?? '#000';
    pen.globalCompositeOperation = tone ? 'source-over' : 'destination-out';
    pen.fill();
  }
  pen.globalCompositeOperation = 'source-over';
  const bands = [[0, navy], [2, '#6c80b4'], [4, '#d3efff'], [6, '#7589ae'], [9, '#38446d'],
    [15, '#1b2147'], [21, '#424778'], [24, '#8f94bc'], [28, '#bac4da'], [31, '#4e5077'],
    [36, '#20284f'], [47, '#101737'], [51, '#34395e'], [55, '#8183a5'], [60, '#ded5cf'],
    [64, '#fff4da'], [70, '#aaa9b9'], [72, '#fffde2'], [74, '#64668a'], [77, '#363856'], [80, navy]];
  for (let x = 0; x <= 81; x++) {
    const arc = Math.sqrt(1 - ((x - 40.5) / 41) ** 2);
    const y = Math.round(7 + arc * 6);
    const bottom = Math.round(80 + arc * 10);
    const color = bands.findLast(([start]) => x >= start)[1];
    rect(pen, navy, x, 7, 1, bottom - 7);
    rect(pen, color, x, y, 1, bottom - y - 2);
    if (x < 2 || x >= 80) continue;
    const shade = Math.round(Math.sin(x * .17) * 7 + Math.sin(x) * 1.5);
    rect(pen, '#0f193140', x, 38 + shade, 1, bottom - 43 - shade);
    rect(pen, '#9ccaff45', x, 63 + shade, 1, bottom - 68 - shade);
    rect(pen, '#fff4de99', x, bottom - 5, 1, 1);
    rect(pen, '#fbf7f799', x, y, 1, 2);
  }
  ellipse(40, 7, 40, 7, navy);
  ellipse(40, 7, 39, 6, '#fff8de');
  ellipse(40, 7, 35, 4, '#7884a8');
  ellipse(40, 8, 34, 3, '#121933');
  ellipse(13, 58, 5, 15, '#a7454c');
  ellipse(13, 56, 3, 10, '#ff9841');
  ellipse(13, 53, 2, 6, '#ffdf74');
  return pen.canvas;
}

const silver = mug();
function pencil() {
  const pen = surface(18, 180);
  rect(pen, '#25152f', 1, 20, 16, 158);
  for (const [x, color] of [[2, '#ffab2a'], [4, '#ffe26d'], [8, '#ffa323'], [13, '#ae4222']]) {
    rect(pen, color, x, 22, 16 - x, 144);
  }
  for (let j = 0; j < 24; j++) {
    const w = Math.floor(j / 3);
    rect(pen, j < 8 ? '#121737' : '#f9d59e', 8 - w, j, 2 + w * 2, 1);
    if (j > 7) rect(pen, '#b06549', 9 + Math.round(w / 2), j, Math.ceil(w / 2), 1);
  }
  rect(pen, '#d35c70', 2, 166, 14, 14);
  rect(pen, '#ff9790', 4, 166, 6, 14);
  for (const y of [151, 155, 159, 163]) {
    rect(pen, '#707089', 1, y, 16, 4);
    rect(pen, '#fff0d6', 2, y, 12, 2);
  }
  return pen.canvas;
}
const yellow = pencil();

let width, height, base, scale, center, layers, pitch;
let art = [], books = [], total = 0, object = 'Mug';
let explore = null, landing = null, frame;
const boards = new Map();
const cliff = surface(1440, 480);

function shadeCliff() {
  cliff.drawImage(ledge, 0, 0, 1440, 480);
  const shade = cliff.createLinearGradient(0, 270, 0, 480);
  shade.addColorStop(0, '#06092300');
  shade.addColorStop(1, '#060923');
  cliff.globalCompositeOperation = 'source-atop';
  rect(cliff, shade, 0, 270, 1440, 210);
}

function backdrop(img, brightness) {
  if (!boards.has(img)) {
    const board = surface(width, height);
    const ratio = img.naturalWidth / img.naturalHeight;
    const w = Math.max(width, height * ratio);
    const h = w / ratio;
    board.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
    rect(board, 'rgba(3,5,39,' + brightness + ')', 0, 0, width, height);
    const shade = board.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, '#06082b80');
    shade.addColorStop(.4, '#04093500');
    shade.addColorStop(.72, '#060a230a');
    shade.addColorStop(1, '#05081ced');
    rect(board, shade, 0, 0, width, height);
    boards.set(img, board.canvas);
  }
  ctx.drawImage(boards.get(img), 0, 0);
}

function scenery(t, daylight, reveal) {
  const portrait = width / height < .85;
  if (reveal < 1) {
    backdrop(portrait ? grotto : cave, 0);
    rect(ctx, 'rgba(3,5,39,' + (.16 - daylight * .15) + ')', 0, 0, width, height);
  }
  if (reveal > 0) {
    ctx.globalAlpha = reveal;
    backdrop(portrait ? dusk : forest, .04);
    ctx.globalAlpha = 1;
  }
  for (let i = 0; i < width / 12 + 25; i++) {
    const x = ((i * 197.7) % width) + Math.sin(t / 3200 + i) * 9;
    const y = height - (i * 121.31 + t * (.003 + i % 4 * .002)) % height;
    ctx.globalAlpha = .52 + .4 * Math.sin(i + t / 750);
    const size = i % 6 === 0 ? 3 : 1.6;
    if (i % 8 === 0) symbol(ctx, 'Star', '#ffec9d', x, y, 10);
    else rect(ctx, i % 3 ? '#ffdd86' : '#81eaff', x, y, size, size);
  }
  ctx.globalAlpha = 1;
  const w = Math.max(Math.min(width * 1.1, height * 1.1), Math.min(scale, width / 388) * 474);
  const y = base - w * .17;
  if (y < height) {
    ctx.drawImage(cliff.canvas, (width - w) / 2, y, w, w / 3);
    const shadow = ctx.createLinearGradient(0, base + w * .06, 0, base + w * .156);
    shadow.addColorStop(0, '#06092300');
    shadow.addColorStop(1, '#060923');
    rect(ctx, shadow, 0, base + w * .06, width, height);
  }
}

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
  const face = art[i];
  ctx.save();
  ctx.translate(x, top + edge);
  if (h * scale < 1.7 || h <= 1) {
    rect(ctx, '#ffe6ad', 0, 0, w + dx, h);
  } else {
    ctx.save();
    ctx.transform(1, 0, dx, -edge, 0, 0);
    ctx.drawImage(face, 0, 0, 360, 6, 0, 0, w, 1);
    ctx.restore();
    ctx.save();
    ctx.transform(1, -edge / dx, 0, 1, 0, 0);
    rect(ctx, '#170e2f', 0, 0, dx + 2, h);
    ctx.drawImage(face, 0, 0, 6, 40, 0, 0, dx, h);
    rect(ctx, '#fed6a5', 2, h * .14, dx - 2, h * .72);
    for (let y = h * .22; y < h * .87; y += 2.75) {
      rect(ctx, '#a15e5788', 2, y, dx - 2, .65);
    }
    ctx.restore();
    rect(ctx, '#100b29', dx - 1, -edge, w + 2, h + .4);
    const band = Math.min(h - .6, 32);
    if (h > 32) {
      ctx.drawImage(face, 20, 0, 1, 40, dx, -edge, w, h);
    }
    ctx.drawImage(face, dx, -edge + (h - band) / 2, w, band);
  }
  ctx.restore();
}

function measure(x, h) {
  const y = base - h * scale;
  const half = (y + base) / 2;
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffefc2cc';
  ctx.beginPath();
  for (const [start, end] of [[y, half - 17], [base, half + 17]]) {
    ctx.moveTo(x - 5, start);
    ctx.lineTo(x + 5, start);
    ctx.moveTo(x, start);
    ctx.lineTo(x, end);
  }
  ctx.stroke();
  ctx.font = '26px Jersey, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffefc2';
  ctx.shadowColor = '#001039';
  ctx.shadowBlur = 4;
  ctx.fillText(h / 10 + ' cm', x, half);
  ctx.restore();
}

function render(now = performance.now()) {
  cancelAnimationFrame(frame);
  if (!width || !height || !ready) return;
  const t = reduce.matches ? 0 : now;
  const ms = landing && !reduce.matches ? now - landing.start : 5000;
  const before = landing?.before ?? total;
  const unlock = before < 90 && total >= 90;
  const reveal = unlock ? ease((ms - 1020) / 920) : Number(total >= 90);
  const drop = clamp(ms / 660);
  const settle = Math.sin(Math.PI * clamp((ms - 660) / 175));
  if (landing && drop === 1 && !landing.hit) {
    landing.hit = true;
    landing.contact();
  }
  if (landing && ms >= (unlock ? 2100 : 1510)) {
    const done = landing.done;
    landing = null;
    done();
  }
  const framing = ease((ms - (unlock ? 1210 : 865)) / 630);
  const focus = ease(ms / 400) * (1 - framing);
  const mug = object === 'Mug';
  const empty = !books.length;
  const steady = overviewScale(width, height, total, object);
  const near = Math.min(height / 388, width / 362, height * .34 / (layers.at(-1)?.thickness || 1));
  const start = overviewScale(width, height, before, unlock ? 'Mug' : object);
  scale = mix(start, steady, framing) * (1 - focus) + near * focus;
  const offset = mug ? 64 : mix(64, 28, reveal);
  center = width / 2 - offset * scale * (1 - focus * .045);
  // Follow the top edge even halfway through a large change of scale.
  const target = mix(before, total, ease(ms / 400));
  base = height * .733 + Math.max(0, target * scale - height * (.39 - .06 * focus));
  if (explore) {
    scale = explore.zoom;
    center = width / 2 - Math.min(width * .085, 29 * scale);
    base = height / 2 + explore.at * scale;
  }
  ctx.imageSmoothingEnabled = false;
  scenery(t, clamp(mix(before, total, ease(ms / 1200)) / 90), reveal);
  ctx.save();
  ctx.translate(center, base);
  ctx.scale(scale, scale);
  if (!empty) shadow(0, 108);
  const mugX = mix(5, 120, empty ? 0 : before ? 1 : ease(ms / 430));
  const pencilX = explore ? 218 : 136;
  if (before < 90 && (before >= 54 || explore) && books.length && reveal < 1) {
    ctx.globalAlpha = .42 * (1 - reveal);
    ctx.filter = 'brightness(0.15)';
    ctx.drawImage(yellow, 174, -155, 16, 155);
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
  }
  if (mug || explore || reveal < 1) {
    ctx.globalAlpha = explore ? 1 : 1 - reveal * Number(!mug);
    shadow(mugX + 42, 48);
    ctx.drawImage(silver, mugX, -90);
    ctx.globalAlpha *= .75 + .25 * Math.cos(t / 800);
    symbol(ctx, 'Star', '#fffdeb', mugX + 64, -84, 11);
    ctx.globalAlpha = 1;
  }
  if (reveal && (!mug || explore)) {
    ctx.globalAlpha = reveal;
    shadow(pencilX + 9, 14);
    ctx.drawImage(yellow, pencilX, -180);
    ctx.globalAlpha = 1;
  }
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
  if (empty) measure(width / 2 + scale * 84, 90);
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
  if (!reduce.matches) frame = requestAnimationFrame(render);
}

export function showStack(list, item, animation = null) {
  landing = animation && { ...animation, start: performance.now(), before: total };
  object = item;
  books = list;
  total = stackHeightMm(list);
  ({ books: layers, pitch } = layoutStack(books, width, height));
  art = books.map((book, i) => spine(book.title, designFor(book, i)));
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
  boards.clear();
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);
  view(explore);
}).observe(canvas);
let ready = false;
Promise.all([cave, forest, grotto, dusk, ledge].map(img => img.decode())).then(() => {
  shadeCliff();
  ready = true;
  render();
});
reduce.onchange = () => render();

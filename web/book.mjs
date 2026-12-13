// Orthographic projection. Each drawing starts at the top left of the spine.
const ink = '#24467f';
const blue = '#1656f5';
const fine = '#7394cd';
export const glyphs = [
  'M0 -9 9 7H-9ZM0 -2 5 7H-5Z',
  'M-8 0H8M0 -8V8M-6 -6 6 6M6 -6 -6 6',
  'M0 -9 8 0 0 9 -8 0ZM0 -4 4 0 0 4 -4 0Z',
  'M-8 7V-7M-3 7V-3M2 7V-7M7 7V1',
  'M-9 5Q-4 -1 0 5T9 5M-9 0Q-4 -6 0 0T9 0M-9 -5Q-4 -11 0 -5T9 -5',
  'M-8 7 -3 -7 2 7M-2 7 3 -5 9 7Z',
  'M0 -9Q1 -1 9 0Q1 1 0 9Q-1 1 -9 0Q-1 -1 0 -9Z',
  'M0 -8 8 -4V4L0 8 -8 4V-4ZM0 8V0L8 -4M0 0 -8 -4'
];

function gradient(ctx, x, y, stops) {
  const result = ctx.createLinearGradient(0, 0, x, y);
  for (const [at, color] of stops) result.addColorStop(at, color);
  return result;
}

function line(ctx, x, y, u, v, color, weight = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(u, v);
  ctx.stroke();
}

function cover(ctx, w, d, selected, exposed) {
  ctx.save();
  ctx.transform(1, 0, 1, -.72, 0, 0);
  ctx.fillStyle = selected ? '#4882ff' : gradient(ctx, 0, d, [[0, '#d6e5ff'], [.4, '#f7fbff'], [1, '#eaf2ff']]);
  ctx.strokeStyle = selected ? '#103bc2' : ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, d, 4);
  ctx.fill();
  ctx.stroke();
  line(ctx, 1, 9, w - 1, 9, selected ? '#accfff' : fine, 1);
  if (exposed) {
    ctx.strokeStyle = selected ? '#d2e6ff' : '#6388c6';
    ctx.lineWidth = 1;
    ctx.strokeRect(12, 16, w - 24, d - 24);
    ctx.translate(w / 2, d / 2 + 4);
    for (const radius of [18, 30, 43]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.8, radius, 0, 0, 2 * Math.PI);
      ctx.stroke();
    }
    const color = selected ? '#fff' : '#4272ce';
    line(ctx, -112, 0, 112, 0, color);
    line(ctx, 0, -40, 0, 40, color);
    ctx.fillStyle = color;
    for (const x of [-77, 0, 54]) {
      ctx.beginPath();
      ctx.ellipse(x, 0, x ? 5 : 10, x ? 3 : 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function edge(ctx, w, h, d, selected) {
  ctx.save();
  ctx.translate(w - 3, 0);
  ctx.transform(1, -.72, 0, 1, 0, 0);
  const binding = selected ? blue : '#d8e6ff';
  ctx.fillStyle = binding;
  ctx.strokeStyle = selected ? '#103bc2' : ink;
  ctx.lineWidth = 1.2;
  ctx.fillRect(0, 0, d + 2, h);
  ctx.strokeRect(0, 0, d + 2, h);
  if (h > 7) {
    ctx.fillStyle = gradient(ctx, d, 0, [[0, '#7399da'], [.08, '#bed4fa'], [.6, '#e9f1ff'], [1, '#c6d9fc']]);
    ctx.fillRect(1, 3, d - 2, h - 6);
    ctx.strokeStyle = selected ? '#1642ba' : '#5175b4';
    ctx.lineWidth = 1;
    ctx.strokeRect(1, 3, d - 2, h - 6);
    for (let y = 5; y < h - 4; y += 2.45) {
      line(ctx, 1, y, d - 1, y, '#3a61a678', .65);
    }
    line(ctx, 5, 3, 5, h - 3, '#618bce', 1);
  }
  ctx.restore();
}

function spine(ctx, { w, h, i, title }, selected) {
  const color = selected ? '#fff' : '#17366c';
  const trim = selected ? '#adcfff' : fine;
  const paper = ['#e2edff', '#f4f8ff', '#eaf3ff', '#d2e3ff'][i % 4];
  ctx.fillStyle = gradient(ctx, 0, h, selected
    ? [[0, '#5e93ff'], [.1, '#2267ff'], [.7, blue], [1, '#073bbd']]
    : [[0, '#bfd3f6'], [.09, '#fff'], [.25, paper], [.78, paper], [.96, '#c6dafa'], [1, '#98b7e9']]);
  ctx.strokeStyle = selected ? '#0c3bbc' : ink;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(-2, 0, w + 3, h, Math.min(7, h / 3));
  ctx.fill();
  ctx.stroke();
  if (h < 7) return;
  for (const x of [9, w - 10]) {
    line(ctx, x, 1, x, h - 1, trim, .8);
    if (i % 3 === 0) line(ctx, x + 3, 1, x + 3, h - 1, trim, .75);
  }
  if (h < 15) return;
  ctx.save();
  ctx.translate(27, h / 2);
  const size = Math.min(1, h / 29);
  ctx.scale(size, size);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.stroke(new Path2D(glyphs[i % glyphs.length]));
  ctx.restore();
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.font = '600 ' + Math.min(selected ? 19 : 16, h * .53) + 'px Inter, sans-serif';
  let text = title;
  if (ctx.measureText(text).width > w - 86) {
    const chars = Array.from(text);
    let low = 0, high = chars.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (ctx.measureText(chars.slice(0, mid).join('') + '…').width > w - 86) high = mid - 1;
      else low = mid;
    }
    text = chars.slice(0, low).join('') + '…';
  }
  ctx.fillText(text, 46, h / 2 + .6);
  ctx.textAlign = 'right';
  ctx.font = '500 ' + Math.min(12, h * .48) + 'px Plex, monospace';
  ctx.fillText(String(i + 1).padStart(2, '0'), w - 19, h / 2 + .4);
}

// Catch the light across the new binding, then echo its four-point glyph.
function glint(ctx, w, h, p) {
  const t = (p - .42) / .58;
  if (t <= 0 || t >= 1) return;
  ctx.save();
  const x = (w + 130) * t - 65;
  const shine = ctx.createLinearGradient(x - 52, 0, x + 52, h * .65);
  shine.addColorStop(0, '#ffffff00');
  shine.addColorStop(.48, '#ffffff66');
  shine.addColorStop(.58, '#ffffff22');
  shine.addColorStop(1, '#ffffff00');
  ctx.fillStyle = shine;
  ctx.fillRect(1, 2, w - 2, h - 4);
  const star = new Path2D(glyphs[6]);
  for (const [left, y, delay, size] of [[-13, -4, 0, 1.65], [-28, 14, .14, .8], [w - 5, h, .34, 1.3]]) {
    const age = (t - delay) / .65;
    if (age <= 0 || age >= 1) continue;
    const r = size * Math.sin(age * Math.PI);
    ctx.save();
    ctx.translate(left, y - age * 23);
    ctx.scale(r, r);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke(star);
    ctx.fillStyle = blue;
    ctx.fill(star);
    ctx.restore();
  }
  ctx.restore();
}

// Cover and page block share the same projection as the spine.
export function drawBook(ctx, layer, selected, exposed, scale, arrival = 0) {
  ctx.save();
  ctx.translate(layer.x, layer.y);
  ctx.transform(1, .12, 0, 1, 0, 0);
  ctx.lineJoin = 'round';
  cover(ctx, layer.w, layer.d, selected, exposed);
  if (layer.h * scale < 7) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.2;
    // At overview scale the page lines and type would alias into a solid mass.
    ctx.fillStyle = selected ? blue : '#e5efff';
    ctx.fillRect(0, 0, layer.w, layer.h);
    ctx.strokeRect(0, 0, layer.w, layer.h);
    ctx.translate(layer.w, 0);
    ctx.transform(1, -.72, 0, 1, 0, 0);
    ctx.fillStyle = selected ? '#0d3ebc' : '#c6d9fc';
    ctx.fillRect(0, 0, layer.d, layer.h);
    ctx.strokeRect(0, 0, layer.d, layer.h);
  } else {
    edge(ctx, layer.w, layer.h, layer.d, selected);
    spine(ctx, layer, selected);
    if (arrival) glint(ctx, layer.w, layer.h, arrival);
  }
  ctx.restore();
}

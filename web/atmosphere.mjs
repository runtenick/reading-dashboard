// Height in mm, upper and lower light, then opacity of each layer.
const stages = [
  // Underground
  { mm: 0, top: 0x242038, light: 0x654054, roots: .58, daylight: 0, grass: 0, ant: 1, butterfly: 0 },
  { mm: 30, top: 0x251d39, light: 0x885659, roots: .85, daylight: 0, grass: 0, ant: 1, butterfly: 0 },
  { mm: 60, top: 0x363049, light: 0xb77b5e, roots: 1, daylight: 0, grass: .18, ant: 1, butterfly: 0 },
  // Ground level
  { mm: 120, top: 0x435574, light: 0xffdca1, roots: .16, daylight: 1, grass: .85, ant: .3, butterfly: 0 },
  { mm: 180, top: 0x386585, light: 0xffebbc, roots: 0, daylight: 1, grass: 1, ant: 0, butterfly: 1 },
  { mm: 300, top: 0x42789c, light: 0xd5eee0, roots: 0, daylight: 1, grass: .36, ant: 0, butterfly: 1 }
];

export function atmosphere(total, before = total, elapsed = 1510, reduced = false) {
  const phase = reduced ? 1 : Math.max(0, Math.min(1, (elapsed - 835) / 660));
  const last = stages.at(-1).mm;
  const start = Math.min(before, last);
  const mm = start + (Math.min(total, last) - start) * (1 - Math.cos(Math.PI * phase)) / 2;
  const index = Math.max(1, stages.findIndex(stage => stage.mm >= mm));
  const a = stages[index - 1], b = stages[index];
  const progress = (mm - a.mm) / (b.mm - a.mm);
  const mix = (x, y) => x + (y - x) * progress;
  const color = key => 'rgb(' + [16, 8, 0].map(shift =>
    Math.round(mix(a[key] >> shift & 255, b[key] >> shift & 255))).join(',') + ')';
  return {
    top: color('top'), light: color('light'), roots: mix(a.roots, b.roots),
    daylight: mix(a.daylight, b.daylight), grass: mix(a.grass, b.grass),
    ant: mix(a.ant, b.ant), butterfly: mix(a.butterfly, b.butterfly)
  };
}

// Draw on a small pixel grid. The same root forks and tufts stay in place as light changes.
function roots(ctx, x, y, length, direction, size) {
  const fork = Math.floor(length * .39);
  for (let i = 0; i < length; i++) {
    const bend = Math.sin(i / 6 + size * 2) + .45 * Math.sin(i / 2);
    if (i % 3 && Math.abs(bend) > .58) x += Math.sign(bend) * direction;
    if (i === fork && size > 1) {
      roots(ctx, x, y + i, Math.floor(length * .48), -direction, size - 1);
    }
    const thickness = Math.ceil(size * (1 - i / length));
    ctx.fillRect(x, y + i, thickness, 1);
    if (i % 17 === 9) ctx.fillRect(x - 1, y + i, thickness + 2, 1);
  }
}

function tuft(ctx, x, y) {
  ctx.fillRect(x, y - 5, 1, 5);
  ctx.fillRect(x + 1, y - 6, 1, 2);
  ctx.fillRect(x - 2, y - 3, 1, 3);
  ctx.fillRect(x - 3, y - 4, 1, 2);
  ctx.fillRect(x + 2, y - 2, 1, 2);
  ctx.fillRect(x + 3, y - 3, 1, 2);
}

function life(ctx, w, floor, t, scene) {
  ctx.globalAlpha = scene.ant;
  const x = Math.round(w * .15 + Math.sin(t / 5400) * w * .08);
  ctx.save();
  ctx.translate(x, floor);
  ctx.scale(Math.cos(t / 5400) < 0 ? -1 : 1, 1);
  ctx.fillStyle = '#28182e';
  ctx.fillRect(-4, -4, 3, 3);
  ctx.fillRect(-1, -3, 3, 2);
  ctx.fillRect(2, -4, 2, 3);
  ctx.fillRect(4, -5, 1, 1);
  ctx.fillStyle = '#df9761';
  ctx.fillRect(-3, -4, 2, 1);
  ctx.fillRect(3, -3, 1, 1);
  ctx.fillStyle = '#28182e';
  for (let i = -2; i <= 2; i += 2) ctx.fillRect(i + Math.floor(t / 260) % 2, -1, 1, 1);
  ctx.restore();

  ctx.globalAlpha = scene.butterfly;
  const bx = Math.round(w * (.82 + .09 * Math.sin(t / 5200)));
  const by = Math.round(floor * (.71 + .07 * Math.cos(t / 3000)) + 2 * Math.sin(t / 650));
  const wing = Math.round(2 + Math.cos(t / 210));
  ctx.fillStyle = '#684764';
  ctx.fillRect(bx, by, 1, 3);
  ctx.fillStyle = '#fff2b7';
  ctx.fillRect(bx - wing, by - 2, wing, 4);
  ctx.fillRect(bx + 1, by - 2, wing, 4);
  ctx.fillStyle = '#e89263';
  ctx.fillRect(bx - 1, by + 1, 1, 2);
  ctx.fillRect(bx + 1, by + 1, 1, 2);
  ctx.globalAlpha = 1;
}

export function paintWorld(ctx, scene, base, t) {
  const { width: w, height: h } = ctx.canvas;
  const floor = Math.round(base);
  const sky = ctx.createLinearGradient(0, 0, 0, h * .76);
  sky.addColorStop(0, scene.top);
  sky.addColorStop(.32, scene.top);
  sky.addColorStop(1, scene.light);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.globalAlpha = scene.roots;
  ctx.fillStyle = '#120e2680';
  for (const [at, depth, dir] of [[.05, .43, 1], [.18, .19, -1], [.76, .11, 1], [.91, .35, -1]]) {
    roots(ctx, Math.round(at * w), 0, Math.round(depth * h), dir, 4);
  }
  ctx.fillStyle = '#ffcb862b';
  for (let i = 1; i < w / 4; i++) {
    ctx.fillRect(i * 83 % w, Math.floor(h * .31 + (i * 53 % (h * .4))), i % 3 + 1, 1);
  }
  ctx.globalAlpha = scene.daylight;
  for (const [depth, color] of [[.12, '#728a884d'], [.06, '#425c6970']]) {
    ctx.fillStyle = color;
    for (let x = 0; x < w; x += 3) {
      const ridge = .8 + .26 * Math.cos(x / 23 + depth * 65) + .1 * Math.sin(x / 9);
      ctx.fillRect(x, floor - Math.round(h * depth * ridge), 3, h);
    }
  }
  ctx.globalAlpha = 1;
  const soil = ctx.createLinearGradient(0, floor, 0, floor + h * .26);
  soil.addColorStop(0, '#55364a');
  soil.addColorStop(.28, '#352840');
  soil.addColorStop(1, '#12152e');
  ctx.fillStyle = soil;
  ctx.fillRect(0, floor, w, h);
  ctx.fillStyle = '#251c365c';
  for (let x = 6; x < w; x += 41) roots(ctx, x, floor, 8 + x % 18, x % 2 ? 1 : -1, 2);
  for (let x = 0; x < w; x += 7) {
    ctx.fillStyle = '#80515b';
    ctx.fillRect(x, floor, 7, 3 + x % 4);
    ctx.fillStyle = '#d1936e';
    ctx.fillRect(x, floor, 7, 1 + x % 2);
    ctx.fillStyle = '#ffc09726';
    ctx.fillRect(x + 1, floor + 7 + x * 3 % 17, 1 + x % 3, 1);
  }
  // Small outcrops break up the edge without competing with the spines.
  for (const edge of [0, w]) {
    ctx.save();
    ctx.translate(edge, floor);
    if (edge) ctx.scale(-1, 1);
    ctx.fillStyle = '#694454';
    ctx.fillRect(0, -3, 10, 4);
    ctx.fillRect(3, -5, 5, 2);
    ctx.fillRect(11, -1, 3, 2);
    ctx.fillStyle = '#bb7e68';
    ctx.fillRect(3, -5, 5, 1);
    ctx.fillRect(8, -3, 2, 1);
    ctx.restore();
  }
  ctx.globalAlpha = scene.grass;
  ctx.fillStyle = '#567061';
  ctx.fillRect(0, floor, w, 3);
  ctx.fillStyle = '#a4b972';
  ctx.fillRect(0, floor, w, 1);
  for (let x = 2; x < w; x += 9 + x % 7) {
    if (Math.abs(x - w / 2) < w * .24) continue;
    ctx.fillStyle = x % 2 ? '#66805f' : '#879c62';
    tuft(ctx, x, floor);
    if (x % 3 === 0) {
      ctx.fillStyle = '#ffdf91';
      ctx.fillRect(x + 1, floor - 7, 2, 2);
    }
  }
  life(ctx, w, floor, t, scene);
}

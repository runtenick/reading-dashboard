import { colors, accents } from './stack.mjs?v=83fa859fa0d24577';

export function surface(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

export function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

const icons = {
  Orbit: [
    '       ####      ', '     ########  ##', '    ########### #',
    '   ###########  #', '   #########  ## ', '  ########  ##   ',
    '  #####  ### ##  ', ' ##   ###    ##  ', ' # ###    #####  ',
    '###   ########   ', '    #########    ', '      #####      '
  ],
  Peak: [
    '        #        ', '       ###       ', '      #####      ',
    '     #######  #  ', '   # ## ### ###  ', '  ###   #  ##### ',
    ' #####    #######', '#################'
  ],
  Flame: [
    '      #    ', '     ##    ', '    ####   ', '    ####   ', '   ######  ',
    ' # ###### #', ' ##########', '###########', '##### #####', '####  #####',
    '###    ####', ' ##     ## ', '  #     #  '
  ],
  Waves: ['  ####     #### ', ' ##  ##   ##  ##', '##    #####     ', '',
    '  ####     #### ', ' ##  ##   ##  ##', '##    #####     ', '',
    '  ####     #### ', ' ##  ##   ##  ##', '##    #####     '],
  Star: ['       #       ', '       #       ', '   #   #   #   ', '    # ### #    ',
    '     #####     ', '   #########   ', '###############', '   #########   ',
    '     #####     ', '    # ### #    ', '   #   #   #   ', '       #       ', '       #       '],
  Leaf: ['           ###', '          ####', '         #### ', '    ##  ###   ', '    ## ##     ',
    '    #### #####', '     ######## ', '  # ##        ', '  ### #####   ', '  ########    ', ' ##           ', '##            '],
  Moon: ['      ####  ', '    ####    ', '   ####     ', '  ####      ', ' #####      ', ' #####      ',
    ' #####      ', ' ######     ', '  ######    ', '  ######## #', '   ######## ', '     #####  '],
  Crystal: ['      #      ', '     ###     ', '    #####    ', '   ### ###   ', '  ###   ###  ',
    ' ###     ### ', '#############', ' ###  #  ### ', '  ### # ###  ', '   #######   ', '    #####    ', '     ###     ', '      #      ']
};

const tiles = new Map();

function makeTile(name, color) {
  const rows = icons[name];
  const w = Math.max(...rows.map(row => row.length));

  const tile = surface(w, rows.length);
  for (const [j, row] of rows.entries()) {
    for (const [i, dot] of [...row].entries()) {
      if (dot === '#') {
        rect(tile, color, i, j, 1, 1);
        if (j < rows.length * .32) rect(tile, '#fff5', i, j, 1, 1);
        if (j > rows.length * .68) rect(tile, '#82222240', i, j, 1, 1);
      }
    }
  }
  return tile.canvas;
}

export function symbol(ctx, name, color, x, y, size) {
  const key = name + color;
  if (!tiles.has(key)) tiles.set(key, makeTile(name, color));
  const tile = tiles.get(key);
  const { width: w, height: h } = tile;
  const unit = size / Math.max(w, h);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tile, x - w * unit / 2, y - h * unit / 2, w * unit, h * unit);
}

function cloth(ctx, color, vertical) {
  const { width: w, height: h } = ctx.canvas;
  rect(ctx, color, 0, 0, w, h);
  const light = ctx.createLinearGradient(0, 0, vertical ? 0 : w, vertical ? h : 0);
  for (const [stop, tone] of [[0, '#fff9'], [.09, '#fff2'], [.4, '#ffffff06'], [.82, '#16013445'], [1, '#0f032790']]) {
    light.addColorStop(stop, tone);
  }
  rect(ctx, light, 0, 0, w, h);
  for (let i = 1; i < w * h / 60; i++) {
    rect(ctx, i % 2 ? '#fedd9222' : '#22062222', i * 271 % w, (i * i * 17 + i * 3) % h, 2, 1);
  }
}

function titleText(ctx, title, type, color, x, y, width, size) {
  ctx.font = type === 'Pixel' ? size + 'px Jersey, sans-serif'
    : 'bold ' + Math.round(size * .68) + 'px ' + (type === 'Serif' ? 'Georgia, serif' : 'Arial, sans-serif');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = Array.from(title.toUpperCase());
  let text = chars.join('');
  while (ctx.measureText(text).width > width * 1.15 && chars.length) {
    chars.pop();
    text = chars.join('') + '…';
  }
  ctx.fillStyle = '#13052980';
  ctx.fillText(text, x, y + 2, width);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y, width);
}

function inks(design) {
  const light = design.color === 'Honey';
  return { accent: light ? '#461830' : accents[design.accent], ink: light ? '#301832' : '#fff3ce' };
}

export function spine(title, design) {
  const ctx = surface(360, 40);
  const { ink, accent } = inks(design);
  cloth(ctx, colors[design.color], true);
  rect(ctx, '#fff8', 4, 2, 352, 1);
  rect(ctx, '#13062988', 0, 37, 360, 3);
  if (design.trim !== 'Simple') {
    for (const x of [10, 346]) {
      rect(ctx, accent, x, 1, 3, 37);
      if (design.trim === 'Gilt') rect(ctx, accent, x + (x < 100 ? 6 : -5), 1, 1, 37);
    }
  }
  titleText(ctx, title, design.type, ink, 151, 21, 244, 34);
  symbol(ctx, design.symbol, accent, 307, 20, 32);
  return ctx.canvas;
}

function cover(title, design) {
  const ctx = surface(220, 320);
  const { ink, accent } = inks(design);
  cloth(ctx, colors[design.color], false);
  if (design.pattern === 'Hills') {
    for (let i = 0; i < 3; i++) {
      for (let x = 0; x < 220; x += 4) {
        const y = 232 + i * 22 + 4 * Math.round(4 * Math.sin(x / 30 + i * 2) + 2 * Math.cos(x / 8 + i));
        rect(ctx, '#21082e55', x, y, 4, 320 - y);
      }
    }
  } else if (design.pattern !== 'Plain') {
    for (let i = 0; i < 90; i++) {
      const stars = design.pattern === 'Stars';
      const x = stars ? i * 73 % 195 + 14 : i % 9 * 22 + 22;
      const y = stars ? (i * i * 11 + i) % 283 + 18 : Math.floor(i / 9) * 29 + 30;
      ctx.globalAlpha = stars ? .6 : .2;
      if (stars && i % 4) rect(ctx, accent, x, y, 2, 2);
      else symbol(ctx, stars ? 'Star' : 'Crystal', accent, x, y, stars ? 8 : 13);
    }
    ctx.globalAlpha = 1;
  }
  for (const x of [9, 208]) {
    rect(ctx, accent, x, 10, 3, 300);
    for (const y of [10, 307]) {
      rect(ctx, accent, 9, y, 202, 3);
      rect(ctx, accent, x === 9 ? 15 : 199, y === 10 ? 16 : 298, 6, 6);
    }
  }
  const lines = title.length > 10 ? title.match(/.{1,14}(?:\s|$)|.{1,14}/gu).slice(0, 3) : [title];
  lines.forEach((line, i) => titleText(ctx, line.trim(), design.type, ink, 110,
    65 + (i - (lines.length - 1) / 2) * 30, 180, lines.length > 1 ? 35 : 52));
  symbol(ctx, design.symbol, '#14072670', 111, 183, 125);
  symbol(ctx, design.symbol, accents[design.accent], 110, 178, 125);
  for (const [x, y, size] of [[39, 130, 15], [177, 220, 20], [51, 238, 9], [166, 126, 8]]) {
    symbol(ctx, 'Star', ink, x, y, size);
  }
  return ctx.canvas;
}

// Project a hardback around its vertical axis. Each visible face has
// a horizontal extent and a depth-dependent vertical offset.
export function portrait(canvas, title, design, angle) {
  const ctx = canvas.getContext('2d');
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  const scale = Math.min(canvas.width / 285, canvas.height / 395);
  ctx.scale(scale, scale);
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  const project = (x, z) => [x * cosine + z * sine, (z * cosine - x * sine) * -.23];
  const a = project(-110, 22), b = project(110, 22), c = project(110, -22), d = project(-110, -22);
  function face(p, q, draw) {
    ctx.save();
    ctx.transform((q[0] - p[0]) / 220, (q[1] - p[1]) / 220, 0, 1, p[0], p[1] - 160);
    draw();
    ctx.restore();
  }
  ctx.beginPath();
  for (const p of [a, b, c, d]) ctx.lineTo(p[0], p[1] + 160);
  ctx.closePath();
  ctx.fillStyle = '#f6cc93';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#32152b';
  ctx.stroke();
  for (let i = 1; i < 7; i++) {
    const [x, y] = project(-110, 22 - i * 6);
    const [u, v] = project(110, 22 - i * 6);
    ctx.strokeStyle = '#a06b58';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 160 + y);
    ctx.lineTo(u, 160 + v);
    ctx.stroke();
  }
  if (sine > 0) face(d, a, () => {
    ctx.translate(0, 320);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(spine(title, design), 0, 0, 320, 220);
  });
  if (sine < 0) face(b, c, () => {
    rect(ctx, colors[design.color], 0, 0, 220, 320);
    rect(ctx, '#ffdfa8', 16, 5, 188, 310);
    for (let x = 23; x < 200; x += 11) rect(ctx, '#be8866', x, 5, 3, 310);
  });
  if (cosine > .001) face(a, b, () => ctx.drawImage(cover(title, design), 0, 0));
}

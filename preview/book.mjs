import { colors, accents } from './stack.mjs?v=ccb91691e1cc56bc';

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
      if (dot === '#') rect(tile, color, i, j, 1, 1);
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

function cloth(ctx, color, binding) {
  const { width: w, height: h } = ctx.canvas;
  rect(ctx, color, 0, 0, w, h);
  if (binding) {
    rect(ctx, '#ffffff30', 0, 0, w, 2);
    rect(ctx, '#160f303d', 0, h - 3, w, 3);
  } else {
    rect(ctx, '#160f3026', 0, 0, 10, h);
    rect(ctx, '#ffffff28', 10, 0, 2, h);
  }
}

function titleText(ctx, title, type, color, x, y, width, size) {
  ctx.font = type === 'Pixel' ? size + 'px Jersey, sans-serif'
    : 'bold ' + Math.round(size * .68) + 'px ' + (type === 'Serif' ? 'Georgia, serif' : 'Arial, sans-serif');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = Array.from(type === 'Pixel' ? title.toUpperCase() : title);
  let text = chars.join('');
  while (ctx.measureText(text).width > width * 1.15 && chars.length) {
    chars.pop();
    text = chars.join('') + '…';
  }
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
  if (design.trim !== 'Simple') {
    for (const x of [10, 346]) {
      rect(ctx, accent, x, 3, 2, 34);
      if (design.trim === 'Gilt') rect(ctx, accent, x + (x < 100 ? 6 : -5), 3, 1, 34);
    }
  }
  titleText(ctx, title, design.type, ink, 154, 21, 250, 33);
  symbol(ctx, design.symbol, accent, 312, 20, 28);
  return ctx.canvas;
}

export function coverLines(title) {
  const lines = title.trim().replace(/\s+/gu, ' ').match(/.{1,14}(?:\s|$)|.{1,14}/gu) ?? [];
  const visible = lines.slice(0, 3).map(line => line.trim());
  if (lines.length > visible.length) visible[2] += '…';
  return visible;
}

function cover(title, design) {
  const ctx = surface(220, 320);
  const { ink, accent } = inks(design);
  cloth(ctx, colors[design.color], false);
  if (design.pattern === 'Hills') {
    for (let i = 0; i < 3; i++) {
      for (let x = 0; x < 220; x += 4) {
        const y = 257 + i * 18 + 4 * Math.round(4 * Math.sin(x / 30 + i * 2) + 2 * Math.cos(x / 8 + i));
        rect(ctx, '#21082e36', x, y, 4, 320 - y);
      }
    }
  } else if (design.pattern !== 'Plain') {
    for (let i = 0; i < 54; i++) {
      const stars = design.pattern === 'Stars';
      const x = stars ? i * 73 % 195 + 14 : i % 9 * 22 + 22;
      const y = stars ? (i * i * 11 + i) % 190 + 115 : Math.floor(i / 9) * 33 + 130;
      ctx.globalAlpha = stars ? .33 : .13;
      if (stars && i % 4) rect(ctx, accent, x, y, 2, 2);
      else symbol(ctx, stars ? 'Star' : 'Crystal', accent, x, y, stars ? 8 : 13);
    }
    ctx.globalAlpha = 1;
  }
  const lines = coverLines(title);
  lines.forEach((line, i) => titleText(ctx, line, design.type, ink, 110,
    75 + (i - (lines.length - 1) / 2) * 30, 184, lines.length > 1 ? 32 : 46));
  // The light cloth needs a dark edge behind the chosen foil.
  if (design.color === 'Honey') symbol(ctx, design.symbol, ink, 112, 193, 96);
  symbol(ctx, design.symbol, accents[design.accent], 110, 190, 96);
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
  ctx.fillStyle = '#f1debb';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = colors[design.color];
  ctx.stroke();
  if (sine > 0) face(d, a, () => {
    ctx.translate(0, 320);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(spine(title, design), 0, 0, 320, 220);
  });
  if (sine < 0) face(b, c, () => {
    rect(ctx, colors[design.color], 0, 0, 220, 320);
    rect(ctx, '#f1debb', 16, 5, 188, 310);
    for (let x = 45; x < 200; x += 42) rect(ctx, '#c6a987', x, 5, 2, 310);
  });
  if (cosine > .001) face(a, b, () => ctx.drawImage(cover(title, design), 0, 0));
}

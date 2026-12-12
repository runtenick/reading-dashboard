import { layoutStack } from './stack.mjs';

const editions = [
  // Spine, ink, front edge, width, depth offset, tilt.
  ['#c3472c', '#fff2cb', 20, 187, 22, -1],
  ['#28554b', '#ffdf90', 32, 172, 10, 1.4],
  ['#eeb44c', '#50291c', 25, 178, 31, -2.1],
  ['#253864', '#ffdf98', 17, 194, 12, .8],
  ['#f5d9af', '#833522', 38, 169, 6, 2.2],
  ['#884055', '#fff0cb', 25, 180, 24, -.8],
  ['#67989a', '#102b3c', 21, 191, 19, -.3],
];

function svg(tag, attrs, parent) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  parent.append(el);
  return el;
}

function drawBook(parent, { title, top, thickness: h }, index) {
  const [color, ink, x, w, depth, tilt] = editions[index % editions.length];
  const layer = svg('g', { transform: `translate(${x} ${top + h - tilt / 2}) skewY(${tilt / w * 57.3})` }, parent);
  const shadow = svg('g', { fill: '#270f0a' }, layer);
  const footprint = `M0 0h${w}l${depth} -32h-${w}Z`;
  if (!index) {
    svg('path', { d: footprint, transform: 'translate(12 2)', opacity: .35, filter: 'url(#soft)' }, shadow);
  }
  svg('path', { d: footprint, transform: 'translate(2 1)', opacity: .62, filter: 'url(#contact)' }, shadow);
  const book = svg('g', {}, layer);
  svg('title', {}, book).textContent = title;

  // Project the cover and page block onto the two planes behind the spine.
  const side = svg('g', { transform: `matrix(${depth} -32 0 1 ${w - .5} ${-h})` }, book);
  svg('rect', { width: 1, height: h, fill: color }, side);
  if (h > 2) {
    svg('rect', { x: .015, y: .8, width: .96, height: h - 1.6, fill: 'url(#page-edges)' }, side);
    for (let y = 2; y < h - 1; y += 1.45) {
      svg('path', { d: `M.02 ${y}h.95`, stroke: '#643619', 'stroke-width': .3, opacity: .46 }, side);
    }
  }
  const cover = svg('g', { transform: `matrix(1 0 ${-depth / 128} .25 ${depth} ${-32 - h})` }, book);
  svg('rect', { width: w, height: 130, rx: 2, fill: color }, cover);
  svg('rect', { x: 6, y: 7, width: w - 12, height: 114, rx: 2, fill: 'none', stroke: ink, opacity: .65 }, cover);
  const stamp = svg('g', { transform: `translate(${w / 2} 64)`, fill: ink }, cover);
  svg('use', { href: '#sun' }, stamp);
  svg('rect', { width: w, height: 128, fill: 'url(#light)' }, cover);

  const spine = svg('g', { transform: `translate(0 ${-h})` }, book);
  const edge = { width: w, height: h, rx: Math.min(1.8, h / 3) };
  svg('rect', { ...edge, fill: color }, spine);
  if (h > 5) {
    const foil = svg('g', { fill: ink }, spine);
    const size = Math.min(12.6, h * .69);
    for (const offset of [5, w - 6]) {
      svg('rect', { x: offset, width: .9, height: h }, foil);
      if (index % 2 === 0) svg('rect', { x: offset + 2, width: .45, height: h }, foil);
    }
    svg('path', { d: 'M0-5Q0 0 4 0Q0 0 0 5Q0 0-4 0Q0 0 0-5', transform: `translate(16 ${h / 2}) scale(${size / 11})` }, foil);
    const label = svg('text', {
      x: w / 2 + 5, y: h / 2, 'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-size': size, 'font-family': index % 3 === 1 ? 'system-ui' : 'Georgia, serif',
      'font-style': index % 3 === 2 ? 'italic' : 'normal', 'font-weight': 600,
    }, foil);
    label.textContent = title;
    if (label.getComputedTextLength() > w - 48) {
      const letters = Array.from(title);
      let low = 0;
      let high = letters.length;
      while (high - low > 1) {
        const end = Math.floor((low + high) / 2);
        label.textContent = letters.slice(0, end).join('') + '…';
        if (label.getComputedTextLength() > w - 48) high = end;
        else low = end;
      }
      label.textContent = letters.slice(0, low).join('') + '…';
    }
  }
  svg('rect', { ...edge, fill: 'url(#round)' }, spine);
  return { book, shadow };
}

function land({ book, shadow }, { thickness, top }, height) {
  const below = -top - thickness;
  const distance = Math.min(145, height + top - 48);
  const weight = Math.min(1, thickness / 33);
  const duration = 650 + distance * .9 - weight * 110;
  const sink = 1 + weight * 1.3;
  // The low corner touches first. Let the other end settle against the pile.
  book.animate([
    { transform: `translate(-9px, -${distance}px) rotate(-7deg)`, opacity: 0 },
    { transform: `translate(-6px, -${distance * .9}px) rotate(-5deg)`, opacity: 1, offset: .2, easing: 'cubic-bezier(.43,.18,.72,.54)' },
    { transform: 'translate(0, 0) rotate(-2.4deg)', offset: .65 },
    { transform: `translateY(${sink}px) rotate(.12deg)`, offset: .73 },
    { transform: 'translateY(-1.5px) rotate(-.35deg)', offset: .82 },
    { transform: 'none' },
  ], duration);
  if (below > 0) {
    const press = 1 - Math.min(.08, sink / below);
    document.getElementById('pile').animate([
      { transform: 'none' },
      { transform: `scaleY(${press})`, offset: .25 },
      { transform: 'none' },
    ], { delay: duration * .65, duration: duration * .32 });
  }
  shadow.animate([
    { opacity: 0, transform: 'translateX(32px)' },
    { opacity: .2, transform: 'translateX(12px)', offset: .68 },
    { opacity: 1, transform: 'none' },
  ], duration * .72);
}

export function drawScene(books, adding = false) {
  const art = document.getElementById('art');
  const scene = document.getElementById('still-life');
  const pile = document.getElementById('pile');
  const { width, height } = art.getBoundingClientRect();
  const layout = layoutStack(books, width, height);
  const animate = adding && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const camera = scale => `translate(${width / 2}px, ${height}px) scale(${scale}) translateX(-187px)`;
  const previous = scene.style.transform;
  scene.style.transform = camera(layout.scale);
  if (animate && previous !== scene.style.transform) {
    scene.animate([{ transform: previous }, { transform: scene.style.transform }], { duration: 400, easing: 'ease-out' });
  }
  document.getElementById('empty').style.display = books.length ? 'none' : '';
  pile.replaceChildren();
  const arrival = document.getElementById('arrival');
  arrival.replaceChildren();
  layout.books.forEach((book, i) => {
    const newest = animate && i === books.length - 1;
    const layer = drawBook(newest ? arrival : pile, book, i);
    if (newest) land(layer, book, height / layout.scale);
  });
}

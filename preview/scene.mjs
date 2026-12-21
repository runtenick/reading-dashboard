import { drawBook } from './book.mjs?v=1f9f2e61743d161a';
import { createObjectRenderer } from './objects.mjs?v=1f9f2e61743d161a';
import { canMove, DEFAULT_PAGES, stackHeightMm } from './stack.mjs?v=1f9f2e61743d161a';

const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const mix = (a, b, t) => a + (b - a) * t;

function spineHeight(pages, full, selected = false) {
  const base = (pages ?? DEFAULT_PAGES) * .082;
  return full ? Math.max(base, selected ? 14 : 1) : clamp(10 + base, selected ? 25 : 16, 88);
}

// Drawing units are relative to the center of the viewport. Keep a readable
// minimum spine in Focus. Full stack compresses tall piles to fit the screen.
export function layout(books, index, full, width, height, cursor = index, object = null, mobile = false, readingPages = 0) {
  const thickness = books.map(({ pages }, i) => spineHeight(pages, full, i === index));
  const sum = thickness.reduce((a, b) => a + b, 0);
  // Reserve room above the top cover without including the bookmark in the ruler.
  const floating = readingPages ? spineHeight(readingPages, full) : 0;
  const clearance = readingPages ? floating + 30 : 0;
  const focusHeight = width < 490 ? 465 : 615;
  const fit = full ? Math.max(focusHeight, Math.min(1570, sum + 200)) : focusHeight;
  let scale = Math.min(width / (width < 490 ? 610 : 670), height / (fit + clearance), 1.4);
  const available = height / scale - 180 - clearance;
  let ratio = full ? Math.min(1, available / sum) : 1;
  let shift = 0, figure = null;
  if (full && object) {
    // Normalize the whole pile, including the minimum selected spine, to
    // the same units per cm as the object. Leave space for the handle.
    const cm = stackHeightMm(books) / 10;
    const units = Math.min(14, 1390 / Math.max(cm, object.cm));
    ratio = cm * units / sum;
    const h = object.cm * units;
    const w = h * object.width / 100;
    const extent = Math.max(cm * units + 125 + (readingPages ? floating * ratio + 30 : 0), h);
    // The ruler starts at -285 and the grip starts at +235. Reserve its
    // touch target in screen pixels, between the subjects on phones.
    const stackWidth = 285 + 235;
    const gap = mobile ? 60 : 38;
    const left = mobile ? 28 : 18;
    const right = mobile ? 20 : 62;
    scale = Math.min(1.4, (width - left - gap - right) / (stackWidth + w), height * .9 / extent);
    const start = (left - right - gap) / (2 * scale) - (stackWidth + w) / 2;
    shift = start + 285 + (mobile ? 0 : w + gap / scale);
    const x = start + w / 2 + (mobile ? stackWidth + gap / scale : 0);
    figure = { x, h, floor: extent / 2 };
  }
  let bottom = 0;
  const layers = books.map(({ title }, i) => {
    const active = i === index;
    const w = 310 + [0, -16, 13, -3, 5, -12, 17][i % 7];
    const d = 114 + [4, -7, 0, 7, -2][i % 5];
    const x = -(w + d) / 2 + [1, -8, 8, 2, -4][i % 5] - (active ? 28 : 0);
    const h = thickness[i] * ratio;
    bottom -= h;
    return { title, i, w, d, x, h, y: bottom + x * .12, active: Number(active) };
  });
  // Between detents the camera follows the finger, including across unequal spines.
  const centerOf = b => -(b.y + b.h / 2 - b.x * .12);
  const center = mix(centerOf(layers[Math.floor(cursor)]), centerOf(layers[Math.ceil(cursor)]), cursor % 1);
  // On short screens frame the selected spine lower so the cover above it can fit.
  const focus = readingPages ? center + Math.max(0, 303 + clearance - height / scale / 2) : center;
  const foot = layers[0];
  const offset = figure ? figure.floor - (foot.x + foot.w) * .12 : bottom >= -available ? 42 + (clearance - bottom) / 2
    : clamp(focus, height / scale / 2 - 46, -bottom - height / scale / 2 + 134 + clearance);
  for (const layer of layers) layer.y += offset;
  return { layers, scale, shift, figure, floatingHeight: floating * ratio };
}

export function pick(layers, x, y) {
  for (let i = layers.length - 1; i >= 0; i--) {
    const b = layers[i];
    const dx = x - b.x;
    const depth = Math.max(0, dx - b.w);
    const dy = y - b.y - .12 * dx + .72 * depth;
    if (dx >= 0 && depth <= b.d && dy <= b.h && dy >= (i === layers.length - 1 ? -.72 * (b.d - depth) : 0)) return i;
  }
  return -1;
}

function guides(ctx, layers, height, scale) {
  const top = layers.at(-1), bottom = layers[0];
  const start = Math.max(-height / 2, top.y * scale);
  const end = Math.min(height / 2, (bottom.y + bottom.h) * scale);
  const x = -280 * scale;
  ctx.save();
  ctx.strokeStyle = '#7397cf99';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, start);
  ctx.lineTo(x, end);
  const origin = top.y * scale;
  for (let n = Math.ceil((start - origin) / 7); origin + n * 7 < end; n++) {
    ctx.moveTo(x, origin + n * 7);
    ctx.lineTo(x + (n % 5 ? 4 : 9), origin + n * 7);
  }
  ctx.stroke();
  for (const [y, edge] of [[start, top.x], [end, bottom.x]]) {
    if (Math.abs(y) >= height / 2) continue;
    ctx.beginPath();
    ctx.moveTo(x - 5, y);
    ctx.lineTo(x + 5, y);
    ctx.stroke();
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(x + 8, y);
    ctx.lineTo(edge * scale, y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function pointer(ctx, x, y, end, targetY, outside, mobile) {
  const blue = '#1d58f6';
  ctx.strokeStyle = blue;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(x, y);
  if (mobile) {
    ctx.lineTo(end, y);
    ctx.lineTo(end, targetY);
  } else {
    const elbow = outside + (end - outside) * .24;
    const corner = Math.min(Math.abs(y - targetY) / 2, (end - elbow) * .35);
    ctx.lineTo(elbow, y);
    ctx.lineTo(elbow + corner, y + Math.sign(targetY - y) * corner);
    ctx.lineTo(elbow + corner, targetY - Math.sign(targetY - y) * corner);
    ctx.lineTo(elbow + 2 * corner, targetY);
    ctx.lineTo(end, targetY);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fillStyle = blue;
  ctx.fill();
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.strokeStyle = '#1d58f6aa';
  ctx.lineWidth = 1;
  ctx.stroke();
}

// Measure against the original spines so opening a gap cannot move the
// threshold under a stationary finger. Positive distances travel upward.
export function dropPosition(layers, from, distance) {
  const step = Math.sign(distance);
  let to = from;
  let remaining = Math.abs(distance);
  while (step && layers[to + step]) {
    const height = layers[to + step].h;
    if (remaining < height / 2) break;
    remaining -= height;
    to += step;
  }
  return to;
}

// Let the camera catch up before sliding a book into the gap. A book with
// nothing above it can fall straight down instead.
function arrive(layer, to, above, p) {
  const approach = clamp((p - .14) / .36, 0, 1);
  const rebound = Math.sin(Math.PI * clamp((p - .5) / .18, 0, 1));
  const dx = above ? -125 * (1 - approach) ** 2 + 6 * rebound : 0;
  layer.x = to.x + dx;
  layer.y = above
    ? above.y + above.h + (layer.x - above.x) * .12
    : to.y - 135 * (1 - approach ** 2) - 10 * rebound;
  layer.active = clamp((p - .1) / .18, .001, 1);
}

export function createScene(canvas, anchor, select, grip, commitMove, status, floating) {
  const ctx = canvas.getContext('2d');
  const drawObject = createObjectRenderer(paint);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 820px)');
  let books = [], index = -1, full = false, current, target;
  let width, height, density, targetY, lastTime, landing, frame = null;
  let drag, wheelCursor, snapTimer, object = null;

  function readingPages() {
    return floating.hidden ? 0 : Number(floating.value);
  }

  function paint() {
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!books.length || !current) return;
    const { layers, scale, shift } = current;
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.save();
    ctx.translate(shift * scale, 0);
    guides(ctx, layers, height, scale);
    ctx.scale(scale, scale);
    const base = layers[0];
    const floor = base.y + base.h + base.w * .12;
    const shade = ctx.createRadialGradient(0, 0, 5, 0, 0, 260);
    shade.addColorStop(0, '#3767c54a');
    shade.addColorStop(1, '#3c69bb00');
    ctx.save();
    ctx.translate(0, floor - 30);
    ctx.scale(1, .24);
    ctx.fillStyle = shade;
    ctx.fillRect(-260, -260, 520, 520);
    ctx.restore();
    for (const layer of layers) {
      if (layer.y - 85 > height / scale / 2 || layer.y + layer.h + 44 < -height / scale / 2) continue;
      const arriving = landing && layer.i === index;
      const exposed = layer.i === books.length - 1 || (landing && layer.i === index - 1 && landing.p < .5);
      if (!arriving && layer.active < 1) drawBook(ctx, layer, false, exposed, scale);
      if (layer.active > 0) {
        ctx.globalAlpha = layer.active;
        drawBook(ctx, layer, true, exposed, scale, arriving ? landing.p : 0);
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
    if (object && target.figure) {
      ctx.save();
      // Fade in at the destination as the books make room for the object.
      const distance = Math.abs(shift * scale - target.shift * target.scale);
      ctx.globalAlpha = clamp(1 - distance / 48, 0, 1);
      ctx.scale(target.scale, target.scale);
      drawObject(ctx, object, target.figure, mobile.matches);
      ctx.restore();
    }
    if (!floating.hidden) {
      const top = layers.at(-1);
      const left = width / 2 + (shift + top.x) * scale;
      const row = height / 2 + (top.y - current.floatingHeight - 24) * scale;
      floating.style.setProperty('--thickness', current.floatingHeight + 'px');
      floating.parentElement.style.top = canvas.offsetTop + 'px';
      floating.style.width = top.w + 'px';
      floating.style.transform = 'translate(' + left + 'px,' + row + 'px) scale(' + scale + ') skewY(6.84deg)';
      floating.style.visibility = row + (current.floatingHeight + 42) * scale < 0 || drag?.held || landing ? 'hidden' : 'visible';
    }
    const topVisible = (layers.at(-1).y - layers.at(-1).d * .6) * scale > -height / 2;
    const fade = ctx.createLinearGradient(0, -height / 2, 0, height / 2);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(topVisible ? .025 : .1, 'black');
    fade.addColorStop(floor * scale < height / 2 ? .98 : .9, 'black');
    fade.addColorStop(1, 'transparent');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade;
    ctx.fillRect(-width / 2, -height / 2, width, height);
    ctx.globalCompositeOperation = 'source-over';
    // Let the leader travel with the blue highlight, even if a swipe changes
    // direction before the previous transition has finished.
    let x = 0, y = 0, weight = 0;
    for (const b of layers) {
      if (!b.active) continue;
      x += b.active * (b.x + (mobile.matches ? 0 : b.w + b.d * .64));
      y += b.active * (b.y + b.h / 2 + (mobile.matches ? 0 : b.w * .12 - b.d * .64 * .6));
      weight += b.active;
    }
    if (!grip.hidden) {
      const row = height / 2 + y * scale / weight;
      grip.style.top = canvas.offsetTop + clamp(row, 22, height - 22) + 'px';
      grip.style.left = Math.min(width - 28, width / 2 + (shift + 235) * scale + 24) + 'px';
    }
    const rail = Math.max(22, (width - 660) / 2 + 22) - width / 2;
    pointer(ctx, (shift + x / weight) * scale, y * scale / weight,
      mobile.matches ? rail : width / 2 - 12, mobile.matches ? height / 2 : targetY, (shift + 230) * scale, mobile.matches);
    ctx.restore();
  }

  function tick(time) {
    frame = null;
    const dt = clamp(time - lastTime, 1, 50);
    lastTime = time;
    // Finish the pan before contact, even across a long stack.
    const remaining = landing && 280 - (time - landing.start);
    const t = landing ? (remaining <= 0 ? 1 : 1 - (remaining / (remaining + dt)) ** 3)
      : 1 - Math.exp(-dt / (drag ? 36 : 76));
    let moving = Math.abs(current.scale - target.scale) > .0001;
    const center = mix(current.shift * current.scale, target.shift * target.scale, t);
    current.scale = mix(current.scale, target.scale, t);
    current.floatingHeight = mix(current.floatingHeight, target.floatingHeight, t);
    if (Math.abs(current.floatingHeight - target.floatingHeight) > .01) moving = true;
    current.shift = center / current.scale;
    if (Math.abs(current.shift - target.shift) > .01) moving = true;
    current.layers.forEach((layer, i) => {
      for (const key of ['x', 'y', 'h', 'active']) {
        const to = target.layers[i][key];
        layer[key] = mix(layer[key], to, t);
        if (Math.abs(layer[key] - to) > .01) moving = true;
        else layer[key] = to;
      }
    });
    if (landing) {
      landing.p = clamp((time - landing.start) / 900, 0, 1);
      arrive(current.layers[index], target.layers[index], current.layers[index + 1], landing.p);
      if (landing.p === 1) landing = null;
    }
    paint();
    if (moving || landing) frame = requestAnimationFrame(tick);
  }

  function update(next, selected, overview, adding = false, comparison = object) {
    object = comparison;
    if (drag?.held) stopMove();
    const changed = next !== books;
    if (changed || selected !== index || full !== overview || reduced.matches) landing = null;
    books = next;
    index = selected;
    full = overview;
    if (changed) {
      drag = null;
      wheelCursor = undefined;
    }
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    density = Math.min(devicePixelRatio, 3);
    if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
    }
    if (!books.length || !width || !height) {
      if (!floating.hidden) floating.style.setProperty('--thickness', spineHeight(readingPages(), false) + 'px');
      current = null;
      cancelAnimationFrame(frame);
      frame = null;
      return;
    }
    const label = anchor.getBoundingClientRect();
    targetY = label.top + label.height / 2 - canvas.getBoundingClientRect().top - height / 2;
    target = layout(books, index, full, width, height, index, object, mobile.matches, readingPages());
    if (adding && current?.layers.length === books.length - 1 && !reduced.matches) {
      current.layers.splice(index, 0, { ...target.layers[index], active: 0 });
      // Keep the books above the insertion paired with their own titles.
      for (let i = index + 1; i < books.length; i++) {
        const { w, d } = target.layers[i];
        Object.assign(current.layers[i], { i, w, d });
      }
    } else if (changed || !current || reduced.matches) {
      current = structuredClone(target);
    }
    if (adding && !reduced.matches) landing = { start: performance.now(), p: 0 };
    if (reduced.matches || (changed && !landing)) return paint();
    schedule();
  }

  function schedule() {
    if (frame !== null) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function browse(position, snap = false) {
    const cursor = clamp(position, 0, books.length - 1);
    const nearest = Math.round(cursor);
    if (index !== nearest) select(nearest, full);
    if (!full && !reduced.matches) {
      target = layout(books, index, full, width, height, snap ? index : cursor, null, mobile.matches, readingPages());
      schedule();
    }
    return cursor;
  }

  canvas.addEventListener('wheel', event => {
    if (event.ctrlKey || !books.length || drag) return;
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode ? 32 : 1);
    wheelCursor = browse((wheelCursor ?? index) - clamp(delta / 96, -4, 4));
    clearTimeout(snapTimer);
    snapTimer = setTimeout(() => {
      if (current && !drag) browse(index, true);
      wheelCursor = undefined;
    }, 110);
  }, { passive: false });
  function bookAt(event) {
    const rect = canvas.getBoundingClientRect();
    return pick(current.layers, (event.clientX - rect.left - width / 2) / current.scale - current.shift,
      (event.clientY - rect.top - height / 2) / current.scale);
  }

  function stopMove() {
    clearInterval(drag.scroll);
    drag = null;
    status.hidden = true;
    current = null;
  }

  function previewMove() {
    const { from, original, offset, dy, cancel } = drag;
    const distance = -dy / original.scale + offset;
    const to = dropPosition(original.layers, from, distance);
    status.textContent = cancel ? 'Release to cancel' : 'Position ' + (to + 1) + ' of ' + books.length
      + ' · Slide sideways to cancel';
    if (drag.to === to && drag.lastOffset === offset) return;

    // Follow each book through the animation, including when reversing.
    const [held] = current.layers.splice(drag.to, 1);
    current.layers.splice(to, 0, held);
    current.layers.forEach((layer, i) => { layer.i = i; });
    drag.to = to;
    drag.lastOffset = offset;
    const preview = books.toSpliced(from, 1).toSpliced(to, 0, books[from]);
    target = layout(preview, to, full, width, height, to, object, mobile.matches, readingPages());
    const bottom = layer => layer.y + layer.h - layer.x * .12;
    const shift = bottom(original.layers[0]) - bottom(target.layers[0]) + offset;
    for (const layer of target.layers) layer.y += shift;
    target.layers[to].x -= 30;
    target.layers[to].y -= 30 * .12;
    if (reduced.matches) {
      current = structuredClone(target);
      paint();
    } else schedule();
  }

  function startMove() {
    suppressClick = true;
    const original = structuredClone(current);
    landing = null;
    Object.assign(drag, { held: true, from: index, to: index, original, dy: 0, offset: 0 });
    status.hidden = false;
    navigator.vibrate?.(12);
    // Pan at the edges in Focus so distant positions are reachable.
    if (!full) drag.scroll = setInterval(() => {
      if (drag.cancel) return;
      const y = drag.y + drag.dy - canvas.getBoundingClientRect().top;
      const step = y < 36 ? 1 : y > height - 36 ? -1 : 0;
      if (!step || !books[drag.to + step]) return;
      drag.offset += step * 9 / drag.original.scale;
      previewMove();
    }, 40);
  }

  // A pointer release after a drag also fires click. Keep taps and keyboard activation.
  let suppressClick = false;
  grip.addEventListener('click', event => {
    if (suppressClick && event.detail) event.stopImmediatePropagation();
  }, true);
  canvas.oncontextmenu = grip.oncontextmenu = event => event.preventDefault();
  canvas.onpointerdown = grip.onpointerdown = event => {
    if (!event.isPrimary || event.button || !current || drag) return;
    suppressClick = false;
    const moving = event.currentTarget === grip;
    if (moving && !canMove(books[index])) return;
    wheelCursor = undefined;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, start: index, moving,
      moved: false, velocity: 0, last: event.clientY, time: event.timeStamp };
  };
  canvas.onpointermove = grip.onpointermove = event => {
    if (!drag || !event.isPrimary) return;
    const dy = event.clientY - drag.y;
    if (Math.abs(dy) > 5) drag.moved = true;
    if (drag.moving && drag.moved && !drag.held) startMove();
    if (drag.held) {
      drag.cancel = Math.abs(event.clientX - drag.x) > Math.min(110, width * .23);
      drag.dy = dy;
      previewMove();
      return;
    }
    const elapsed = event.timeStamp - drag.time;
    if (elapsed > 0) drag.velocity = (event.clientY - drag.last) / elapsed;
    drag.last = event.clientY;
    drag.time = event.timeStamp;
    if (drag.moved) browse(drag.start + dy / 38);
  };
  function cancelDrag() {
    if (drag?.held) {
      stopMove();
      update(books, index, full);
      return;
    }
    if (!drag) return;
    drag = null;
    if (current) browse(index, true);
  }
  grip.onlostpointercapture = grip.onpointercancel = cancelDrag;
  canvas.onlostpointercapture = canvas.onpointercancel = cancelDrag;
  window.addEventListener('blur', cancelDrag);
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') cancelDrag();
  });
  canvas.onpointerup = grip.onpointerup = event => {
    if (!drag || !event.isPrimary) return;
    const gesture = drag;
    if (gesture.held) {
      const { from, to, cancel } = gesture;
      stopMove();
      if (!cancel && from !== to && commitMove(from, to)) {
        navigator.vibrate?.(8);
        return;
      }
      update(books, index, full);
      return;
    }
    drag = null;
    if (gesture.moving) return;
    if (gesture.moved) {
      const flick = !reduced.matches && event.timeStamp - gesture.time < 60;
      browse(index + (flick ? clamp(gesture.velocity * 2, -5, 5) : 0), true);
      return;
    }
    const hit = bookAt(event);
    if (hit !== -1) select(hit, false);
  };
  const observer = new ResizeObserver(() => {
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) update(books, index, full);
  });
  observer.observe(canvas);
  document.fonts.ready.then(() => update(books, index, full));
  return update;
}

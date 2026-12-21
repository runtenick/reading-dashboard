// Contact shadows in fractions of the model's bounding box.
// Each entry locates a foot, wheel or base by center x, y and horizontal radius.
const contacts = {
  'Coffee mug': [[.36, .97, .44]],
  'Rubber duck': [[.5, .96, .54]],
  'Garden gnome': [[.65, .99, .25], [.28, .97, .26]],
  'Sitting cat': [[.56, .96, .58]],
  Penguin: [[.35, .96, .28], [.61, .98, .28]],
  'Baseball bat': [[.5, .99, .66]],
  Flamingo: [[.38, .994, .2]],
  'Standing reader': [[.45, .96, .32], [.7, .99, .28]],
  'Library ladder': [[.37, .998, .17], [.93, .99, .14]],
  Ostrich: [[.38, .99, .23], [.61, .99, .23]],
  'Longboard surfboard': [[.5, .996, .33]],
  'Street lamp': [[.5, .994, .58]],
  Giraffe: [[.22, .99, .14], [.46, 1, .14], [.6, .96, .14], [.85, .97, .14]],
  'Italian cypress': [[.5, .995, .26]]
};

function shadow(ctx, x, y, radius) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, radius * .21);
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, '#24467f58');
  shade.addColorStop(1, '#3767c500');
  ctx.fillStyle = shade;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

export function createObjectRenderer(repaint) {
  const images = new Map();
  return function drawObject(ctx, object, { x, floor, h }, mobile) {
    // Load only comparisons the reader visits. Repaint the current scene even
    // when motion is reduced or the reader has since switched comparisons.
    if (!images.has(object.src)) {
      const image = new Image();
      image.onload = repaint;
      image.src = object.src;
      images.set(object.src, image);
    }
    const image = images.get(object.src);
    if (!image.complete || !image.naturalWidth) return;

    const width = h * object.width / 100;
    ctx.translate(x, floor);
    // Turn figures toward the pile.
    if (!mobile) ctx.scale(-1, 1);
    ctx.translate(-width / 2, -h);
    for (const [cx, cy, radius] of contacts[object.name]) {
      shadow(ctx, width * cx, h * cy, width * radius);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, width, h);
  };
}

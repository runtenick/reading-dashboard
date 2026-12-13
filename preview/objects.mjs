// Contact shadows in fractions of the model's bounding box.
// Each entry locates a foot, wheel or base by center x, y and horizontal radius.
const contacts = {
  'Coffee mug': [[.36, .97, .44]],
  'Rubber duck': [[.5, .96, .54]],
  'Garden gnome': [[.65, .99, .25], [.28, .97, .26]],
  'Sitting cat': [[.56, .96, .58]],
  Penguin: [[.35, .96, .28], [.61, .98, .28]],
  'Shopping cart': [[.09, .94, .12], [.29, 1, .12], [.58, .82, .12], [.85, .9, .12]],
  Flamingo: [[.38, .994, .2]],
  'Standing reader': [[.45, .96, .32], [.7, .99, .28]],
  Bookshelf: [[.48, .96, .62]],
  'Giant teddy bear': [[.49, .95, .57]],
  'Basketball hoop': [[.59, .97, .54]],
  'Double-decker bus': [[.44, .99, .16], [.87, .84, .14]],
  Giraffe: [[.3, .98, .11], [.47, 1, .11], [.65, .97, .11], [.89, .98, .11]],
  'Small tree': [[.48, .99, .23]]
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
    const height = h * (1 + (object.aboveRim ?? 0) / 100);
    ctx.translate(x, floor);
    // Keep the bookshelf parallel to the spines. Turn figures toward the pile.
    if (!mobile && object.name !== 'Bookshelf') ctx.scale(-1, 1);
    ctx.translate(-width / 2, -height);
    for (const [cx, cy, radius] of contacts[object.name]) {
      shadow(ctx, width * cx, height * cy, width * radius);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, width, height);
  };
}

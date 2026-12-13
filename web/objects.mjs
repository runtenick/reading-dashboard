// Orthographic ink studies. Each drawing runs from y=0 to the floor at
// y=100. The basketball rim is at zero, with the backboard above it.
const ink = '#24467f', dark = '#547aba', shade = '#abc7f5', white = '#f9fcff';

export function drawObject(ctx, object, { x, floor, h }, scale) {
  const size = h / 100;
  ctx.translate(x - object.width * size / 2, floor - h);
  ctx.scale(size, size);
  ctx.lineJoin = ctx.lineCap = 'round';
  const light = ctx.createLinearGradient(0, 0, object.width, 22);
  light.addColorStop(0, '#dceaff');
  light.addColorStop(.28, '#fff');
  light.addColorStop(.72, '#e3eeff');
  light.addColorStop(1, '#93b5ee');
  const weight = Math.min(1.7, Math.max(.45, 1.25 / (size * scale)));

  function shape(path, fill = light, stroke = ink, width = weight) {
    if (typeof path === 'string') path = new Path2D(path);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
  }
  function line(path, color = ink, width = weight * .72) {
    shape(path, null, color, width);
  }
  function oval(cx, cy, rx, ry, fill, stroke) {
    const path = new Path2D();
    path.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    shape(path, fill, stroke);
  }
  function eye(cx, cy, r) {
    oval(cx, cy, r, r, ink, null);
    oval(cx - r * .28, cy - r * .35, r * .3, r * .3, white, null);
  }

  oval(object.width / 2, 98, object.width * .48, 4, '#3767c52b', null);
  switch (object.name) {
    case 'Coffee mug':
      shape('M82 28C139 8 130 81 82 82L83 72C116 67 124 22 82 39Z', shade);
      line('M93 27C126 20 132 66 90 78', white);
      shape('M2 14L7 85C8 105 85 105 86 85L91 14Z');
      oval(46.5, 14, 44.5, 14);
      oval(46.5, 14, 39, 10, shade);
      oval(46, 17, 35, 7, dark, null);
      line('M12 34L15 79M18 37L19 55', white, weight * 3);
      line('M7 80C10 99 84 99 86 80M3 22C7 43 84 42 90 22', dark);
      oval(42, 62, 12, 14, null, dark);
      shape('M42 52L45 60L52 63L45 65L42 73L39 65L32 62L39 60Z', dark, null);
      break;
    case 'Rubber duck':
      shape('M26 50C6 22 29 0 49 1C76 2 85 30 72 49Q100 61 125 39C133 70 115 100 69 100C20 100 6 77 26 50Z');
      shape('M23 32Q8 38 1 32Q-1 48 27 48Q40 41 23 32Z', shade);
      line('M2 38Q13 44 29 40M30 50Q47 61 64 49');
      eye(38, 24, 4);
      shape('M51 73Q62 55 82 63Q99 68 111 58C105 89 70 94 51 73Z');
      line('M56 77Q97 97 120 62M35 88Q58 98 88 91', dark);
      break;
    case 'Garden gnome':
      oval(17, 94, 12, 6, dark);
      oval(41, 94, 12, 6, dark);
      shape('M13 46Q3 56 2 74L9 76L7 88Q28 96 51 88L48 76L56 74Q55 54 44 46Z', shade);
      oval(6, 76, 4, 6);
      oval(52, 76, 4, 6);
      shape('M11 40Q4 65 28 84Q52 70 47 39Z');
      shape('M8 44Q14 15 42 0Q35 16 50 42Q28 36 8 44Z', dark);
      line('M15 37Q21 20 35 9M12 40Q27 35 46 39', white);
      oval(28, 46, 8, 6);
      line('M17 51Q22 57 28 52Q34 57 41 51M14 54Q14 63 22 69M39 59L33 71M26 64L28 75', dark);
      break;
    case 'Sitting cat':
      shape('M39 85C76 94 58 57 73 58C86 60 76 103 41 96Z', shade);
      shape('M20 31C20 54 7 62 13 89Q4 98 20 99L49 99C75 96 60 63 47 52L42 31Z');
      shape('M10 19L7 0L22 10Q31 7 39 10L53 1L50 21C60 48 2 53 10 19Z');
      shape('M11 6L14 17L19 12ZM49 7L42 13L47 17Z', shade, null);
      eye(20, 24, 2.2);
      eye(38, 24, 2.2);
      shape('M26 29H32L29 32Z', ink);
      line('M29 32Q26 36 23 33M29 32Q32 36 35 33M19 30L1 27M19 33L3 36M39 30L58 26M39 33L57 36');
      line('M22 62L23 92Q16 95 21 99M32 63L34 92Q27 95 32 99M43 69Q33 74 42 91Q36 92 37 99M22 92H27M34 92H38');
      line('M23 11L26 17M30 10V16M36 11L34 16M51 60L44 62M55 65L48 67', dark, 2);
      break;
    case 'Penguin':
      oval(21, 96, 11, 4, shade);
      oval(42, 96, 11, 4, shade);
      shape('M13 29C9 9 22 0 32 0C48 0 55 14 51 29Q72 74 58 72L53 64C57 104 5 107 10 63L4 73Q-4 64 13 29Z', dark);
      shape('M16 28C12 13 25 7 31 18C40 6 51 15 47 30C44 40 56 47 51 76C45 103 10 96 12 67Q12 49 17 42Z');
      eye(23, 24, 2.3);
      eye(39, 24, 2.3);
      shape('M24 32Q31 26 38 32L31 39Z', shade);
      line('M25 32L32 34L37 32M11 61L16 45M52 61L47 44');
      line('M15 68Q15 92 37 90M18 78L23 84', dark);
      break;
    case 'Shopping cart':
      for (const [cx, cy] of [[48, 84], [113, 83], [25, 92], [91, 93]]) {
        oval(cx, cy, 6, 7, dark);
        oval(cx, cy, 3, 4);
      }
      line('M6 3L22 5L42 65L19 80L92 87L118 74L44 67M47 84L48 68M26 89L26 81M92 88L93 84M114 81V74', ink, 3);
      shape('M28 17L56 6L134 14L110 27Z');
      shape('M28 17L110 27L134 14L122 51L98 64L41 57Z');
      shape('M110 27L134 14L122 51L98 64Z', shade);
      for (let i = 1; i < 10; i++) line('M' + (28 + i * 8.2) + ' ' + (17 + i) + 'L' + (41 + i * 5.7) + ' ' + (57 + i * .7), dark);
      line('M31 27L107 36L131 23M34 37L104 45L128 32M38 47L101 54L125 41M119 22L106 60M127 18L114 55', dark);
      line('M3 2L22 4', dark, 5);
      break;
    case 'Flamingo':
      line('M28 53L25 79L26 98L17 99M34 52L43 76L18 83L20 89', ink, 2);
      oval(25, 79, 1.5, 2, dark);
      shape('M12 8C12 -5 34 -2 31 12C30 22 8 30 21 41C33 38 45 45 53 57L42 55C31 71 5 59 9 39C11 24 28 18 25 10Q16 15 12 8Z');
      shape('M13 6Q1 8 4 20L10 15L17 11Z', shade);
      shape('M4 20L10 15L5 13Z', ink);
      eye(18, 5, 1.35);
      shape('M18 49Q27 37 48 56Q38 56 34 54Q24 59 18 49Z', shade);
      line('M24 49Q29 53 35 51M28 47L39 51M14 43Q9 33 23 21', white);
      break;
    case 'Standing reader':
      shape('M12 92L4 97Q1 100 8 100L18 99L17 91ZM27 92L22 98Q20 100 33 99L32 92Z', ink);
      shape('M12 48L11 94L18 95L22 62L26 95L33 94L32 47Z', dark);
      line('M15 54L14 91M25 57L29 90', shade);
      shape('M17 13L16 20L23 24L24 11Z');
      shape('M12 5L10 11L12 12Q12 20 21 15L25 8L22 3Z');
      shape('M11 5Q8 1 17 0Q31 0 24 15L20 13L19 9L17 10L17 6Z', ink);
      line('M10 8L17 9M13 8V11H16V9');
      shape('M16 17L22 20L24 16Q34 17 34 29L32 52L10 51L12 39Q3 45 4 33L9 23Q11 19 16 17Z');
      shape('M2 23L12 27L23 24L21 36L12 39L4 35Z', shade);
      line('M12 27V39M4 26L10 28M15 29L20 27');
      shape('M31 25L38 39Q39 45 30 44L17 38L20 33L29 36L25 29');
      oval(17, 35, 3, 3);
      oval(5, 32, 2.5, 3);
      line('M13 48L30 49M24 42L29 46M30 37L33 35', dark);
      break;
    case 'Bookshelf':
      shape('M1 6L12 0L61 6V92L50 100L1 94Z');
      shape('M50 12L61 6V92L50 100Z', shade);
      line('M1 6L50 12V100');
      ctx.save();
      ctx.transform(1, .12, 0, 1, 4, 9);
      for (let y = 0; y < 84; y += 21) {
        shape(`M0 ${y}h43v19H0Z`, dark);
        for (let i = 0; i < 7; i++) {
          const left = 1 + i * 5, base = y + 19;
          const height = 11 + (i * 3 + y) % 8;
          shape(`M${left} ${base}v-${height}h5v${height}Z`, i % 3 ? light : shade);
          line(`M${left + 1} ${base - 3}h3`, dark);
        }
        shape(`M39 ${y + 19}l-3 -14 4 -1 3 14Z`);
      }
      ctx.restore();
      break;
    case 'Giant teddy bear':
      for (const x of [18, 67]) {
        oval(x, 12, 12, 12);
        oval(x, 12, 7, 7, shade);
      }
      oval(43, 69, 29, 30);
      oval(42, 72, 20, 22, white);
      oval(14, 62, 12, 18);
      oval(71, 62, 12, 18);
      for (const x of [18, 67]) {
        oval(x, 84, 15, 16);
        oval(x, 85, 10, 11, shade);
      }
      shape('M42 49Q18 32 27 57L42 52Q66 66 58 42Z', dark);
      oval(42, 25, 30, 24);
      eye(30, 22, 3);
      eye(54, 22, 3);
      oval(42, 34, 14, 10, white);
      oval(42, 30, 5, 3, ink);
      line('M42 33V37Q38 41 35 36M42 37Q46 41 49 36M42 59V65M42 68V74M42 77V83');
      break;
    case 'Basketball hoop':
      shape('M24 95L35 90L58 93L47 100L24 97Z', dark);
      shape('M37 95V-12H43V95L40 97Z');
      line('M40 95V-7M38 61L42 61', dark);
      shape('M7 -36L65 -29V5L7 -2Z');
      line('M10 -33L62 -27V2L10 -4ZM25 -17L48 -14V-2L25 -5Z', dark);
      line('M18 0L22 16Q30 19 38 16L42 0M22 1L37 16M30 2L38 12M39 2L23 16M30 2L21 12M19 6Q30 10 41 6M21 12Q30 15 39 12', dark);
      oval(30, 0, 12, 2.4, null);
      break;
    case 'Double-decker bus':
      shape('M2 13Q3 2 37 0L201 17Q210 18 210 23V77L174 96L2 76Z');
      shape('M2 13L174 33V96L2 76Z');
      shape('M174 33L210 23V77L174 96Z', shade);
      ctx.save();
      ctx.transform(1, .12, 0, 1, 3, 13);
      for (const y of [7, 32]) {
        for (let x = 4; x < (y === 7 ? 160 : 140); x += 20) {
          shape(`M${x} ${y}h16v16h-16Z`, dark);
          line(`M${x + 2} ${y + 11}l7 -9m-3 10 7 -9`, shade);
        }
      }
      shape('M146 32H167V62H146Z', dark);
      line('M156 32V62M0 26H171M0 29H171M0 54H145');
      for (const cx of [29, 124]) {
        oval(cx, 61, 10, 10, ink);
        oval(cx, 61, 5, 5);
      }
      ctx.restore();
      shape('M178 37L206 28V40L178 54ZM178 63L206 49V67L178 81Z', dark);
      line('M192 33V47M192 56V74M178 89L207 74M179 59L205 46');
      oval(181, 85, 2, 2, white);
      oval(204, 73, 2, 2, white);
      break;
    case 'Giraffe':
      line('M49 56Q59 65 54 76M54 74L52 79M54 74L55 79M15 7L13 1M20 6L21 1', ink, 1.6);
      shape('M23 51L18 98H22L31 56M44 54L39 98H43L50 53', shade);
      shape('M2 12L13 5L23 4L29 2Q29 7 22 9L34 40C49 40 56 48 51 59L49 100H45L44 77L40 60Q36 63 30 61L29 100H25L23 61Q18 54 23 43L16 13L7 17Q1 18 2 12Z');
      line('M22 11L31 34', dark, 2);
      eye(14, 9, 1.4);
      for (const [cx, cy, r] of [[20,17,2],[22,23,2],[23,30,2],[26,36,2.6],[27,43,3],[34,47,3],[44,46,3],[25,51,3],[32,56,3],[40,53,3],[48,55,2],[26,63,2],[46,65,2]]) {
        shape(`M${cx - r} ${cy}l1 -${r}h${r}l${r} ${r} -1 ${r}h-${r}Z`, dark, null);
      }
      line('M25 99H29M45 99H49M5 13H6', ink, 1.6);
      break;
    case 'Small tree':
      shape('M11 61C-4 55 0 35 10 33Q4 14 25 14C31 -5 58 -4 63 12Q83 10 81 32C96 46 79 72 61 66Q48 81 30 67Q14 72 11 61Z');
      shape('M31 99Q43 95 39 66L19 45L40 59L39 27L46 50L68 30L48 58L47 68L70 53L48 76Q46 94 58 100Z', shade);
      line('M42 95L44 60M24 48L23 35M27 50L15 51M55 44L57 29M44 41L52 22M60 60L67 44M40 43L29 29');
      line('M7 39Q3 52 15 56M12 29Q14 17 26 19M31 14Q37 4 50 6M59 17Q71 13 76 25M55 67Q60 60 69 62Q85 57 81 43M15 61Q21 66 30 61M33 97L19 98M56 98L71 97', dark);
      break;
  }
}

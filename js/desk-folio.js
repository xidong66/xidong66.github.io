// Hand-drawn H&E illustration, also used as the base of the overlay.
// Keep the contour and fine structure registered across all magnifications.
const outline = new Path2D(`
  M 69 253 Q 56 227 75 203 C 66 159 110 163 139 121
  C 166 94 182 117 209 101 Q 231 81 247 91
  C 274 94 294 58 320 66 C 353 70 363 48 395 51
  Q 432 62 447 46 C 462 36 492 54 505 50
  Q 516 49 530 64 C 551 87 606 69 616 106
  C 623 132 654 130 646 163 Q 675 198 648 219
  C 650 259 595 274 577 266 Q 549 256 519 283
  C 503 300 484 277 453 300 Q 419 329 383 309
  C 349 303 325 353 288 349 Q 264 342 247 371
  C 228 392 204 371 183 393 Q 162 405 126 385
  C 95 386 103 344 80 334 C 51 319 87 277 69 253 Z`);

function stain(ctx, x, y, r, color) {
  const wash = ctx.createRadialGradient(x,y,0,x,y,r);
  wash.addColorStop(0,color);
  wash.addColorStop(1,color.slice(0,7)+'00');
  ctx.fillStyle = wash;
  ctx.fillRect(x-r,y-r,2*r,2*r);
}

function drawSection(ctx, channel = -1) {
  let seed = 2719;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const map = channel >= 0;
  ctx.save();
  ctx.scale(ctx.canvas.width/720,ctx.canvas.height/450);
  ctx.clip(outline);
  ctx.fillStyle = map ? '#32666b' : '#f3cde0';
  ctx.fillRect(0,0,720,450);
  if (map) {
    const centers = channel === 0 ? [[175,250,158],[440,165,117],[583,188,76]] :
      [[296,188,174],[511,110,102],[375,279,80]];
    for (const [x,y,r] of centers) {
      stain(ctx,x,y,r*1.35,'#7fa69c');
      stain(ctx,x,y,r*.85,'#ddd098');
      stain(ctx,x,y,r*.46,'#c95f41');
    }
  } else {
    for (let i=0;i<125;i++) {
      stain(ctx,random()*700,random()*420,22+random()*85,
        ['#8d68c470','#e691be66','#fff8f0aa','#b69be066'][i%4]);
    }
  }

  // Loose bundles of fine, variably stained fibres. Their orientation changes
  // gently across the specimen, including in the magnified field on screen.
  const direction = (x,y) => -.42+.52*Math.sin(x/45+y/32)+.4*Math.cos(y/24-x/79);
  for (let i=0;i<510;i++) {
    const x = random()*720, y = random()*450, angle = direction(x,y);
    const span = 9+random()*37, bend = (random()-.5)*span*.66;
    ctx.save();
    ctx.translate(x,y); ctx.rotate(angle);
    ctx.strokeStyle = map ? '#eeffff19' : ['#fffafa65','#b371ae33','#8e68b633','#fce8e772'][i%4];
    for (let strand=0;strand<7;strand++) {
      const offset = strand*1.9+random()*2;
      ctx.lineWidth = .5+random()*2.2;
      ctx.beginPath();
      ctx.moveTo(-span*random(),offset);
      ctx.quadraticCurveTo(0,bend+offset,span,offset+random()*6);
      ctx.stroke();
    }
    ctx.restore();
  }

  // A darker, folded border and a few delicate seams in the interior.
  ctx.lineCap = 'round';
  const folds = [
    'M 49 197 C 133 213 99 119 195 135 S 265 70 348 106 S 426 40 496 83 S 578 78 651 147',
    'M 135 417 C 174 291 234 360 273 283 S 366 269 409 214 S 547 168 575 40',
    'M 304 256 Q 331 203 308 178 T 327 47',
    'M 399 227 Q 451 189 495 220 T 690 145'
  ];
  folds.forEach((path,i) => {
    const line = new Path2D(path);
    for (const width of [18,10,6,3,1]) {
      ctx.lineWidth=width*(i===0 ? 1.5 : .48);
      ctx.strokeStyle=map ? '#d1ffff18' : i===0 ? '#7250a53d' : '#fffaf344';
      ctx.stroke(line);
    }
  });
  const small = ctx.canvas.width<500;
  for (let i=0;i<(small?720:3800);i++) {
    const x=random()*720, y=random()*450;
    const size=.7+random()*1.2;
    ctx.fillStyle=map ? '#f7ffff59' : ['#62419590','#7855a669','#915eaa66','#623992ad'][i%4];
    ctx.beginPath();
    ctx.ellipse(x,y,size*1.45,size*.65,direction(x,y)+random()-.5,0,Math.PI*2);
    ctx.fill();
  }
  ctx.lineWidth=5;
  ctx.strokeStyle=map?'#cff9ff77':'#916aba63';
  ctx.stroke(outline);
  ctx.restore();
}


const word = (en, zh) => window.SitePreferences?.language === 'zh' ? zh : en;
const ink = '#22484d', red = '#b24d38', paper = '#fff9e9';
const clamp = value => Math.max(0, Math.min(1, value));
const records = () => [
  [1, word('First visit', '初诊'), word('A note opens the record.', '一则简短的就诊记录。')],
  [5, word('Slide scan', '切片扫描'), word('The section on page 2.', '第 2 页的组织切片。')],
  [11, word('Spatial map', '空间图谱'), word('A second view of the same field.', '同一视野的另一种表达。')],
  [24, word('Follow-up', '随访'), word('Thirteen days without a new entry.', '距上一条记录已有十三天。')],
];
const pages = () => [
  [word('Pathology', '病理切片'), word('A landscape on a glass slide.', '一块玻璃上的微观地貌。'), 'H&E',
    word('Move the lens across the section.', '移动放大镜，观察切片。')],
  [word('Spatial transcriptomics', '空间转录组'), word('One tissue, two layers of information.', '同一张切片，两层信息。'), 'RNA',
    word('Drag the seam to compare.', '拖动分界线，对照两层图像。')],
  [word('Electronic health records', '电子健康记录'), word('A history measured in visits.', '用一次次就诊，丈量时间。'), 'EHR',
    word('Trace the timeline.', '沿时间轴拖动，翻阅记录。')],
];

function layer(channel) {
  const canvas = document.createElement('canvas');
  canvas.width = 1440;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  drawSection(ctx, channel);
  if (channel === 0) {
    ctx.scale(2, 2);
    ctx.clip(outline);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.beginPath();
    for (let row = 0; row < 34; row++) for (let col = 0; col < 46; col++) {
      const x = 16 * col + 8 * (row % 2), y = 14 * row;
      ctx.moveTo(x + 7, y);
      ctx.arc(x, y, 7, 0, Math.PI * 2);
    }
    ctx.fillStyle = ink;
    ctx.fill();
  }
  return canvas;
}

function line(ctx, path, color = ink, width = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(path));
}
function circle(ctx, x, y, r, color = ink) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}
function text(ctx, label, x, y, font = '20px monospace', color = ink) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.fillText(label, x, y);
}

// Left-hand study plates. The right-hand pages use the same source drawings.
function plate(ctx, index, slide, map) {
  ctx.save();
  ctx.translate(325, 224);
  ctx.rotate(-.17);
  if (index < 2) {
    if (index) {
      ctx.rotate(-.15);
      ctx.fillStyle = '#cfdfda90';
      ctx.fillRect(-243, -116, 500, 231);
      ctx.drawImage(slide, -174, -104, 340, 218);
      line(ctx, 'M-243 -116H257V115H-243Z');
      ctx.translate(28, -58);
      ctx.rotate(.32);
    }
    ctx.fillStyle = '#b9d4ce88';
    ctx.fillRect(-271, -108, 540, 216);
    ctx.fillStyle = '#fffdf3c9';
    ctx.fillRect(-267, -104, 122, 208);
    ctx.fillRect(-115, -102, 367, 204);
    ctx.drawImage(index ? map : slide, -106, -104, 348, 210);
    line(ctx, 'M-272 -107L269 -108L268 108L-270 109ZM-146 -108V108M-114 -101H251V100H-114Z', ink, 2.2);
    line(ctx, 'M-260 101H259M-266 -98H250', '#ffffff', 3);
    for (let i = 0; i < 24; i++) line(ctx, `M${-251 + i*4} 17v44`, ink, i % 3 ? 1.4 : 4);
    text(ctx, index ? 'RNA' : 'H&E', -247, -18, 'italic 40px Georgia', red);
    line(ctx, 'M-250 -6Q-203 -10 -169 -4', red);
  } else {
    for (let i = 0; i < 3; i++) {
      ctx.rotate(.14);
      ctx.translate(9, -15);
      ctx.fillStyle = '#faf2db';
      ctx.fillRect(-197, -115, 394, 244);
      line(ctx, 'M-197 -115H197V129H-197Z M-197 -66H197');
      text(ctx, 'EHR    /    0' + (i + 1), -175, -81, '22px monospace');
      for (let n = 0; n < 6; n++) line(ctx, `M-174 ${-40+n*26}h${n%2 ? 184 : 226}`, '#547674', 1.4);
    }
    circle(ctx, 123, 57, 42, red);
    line(ctx, 'M123 35V79M101 57H145', paper, 12);
    line(ctx, 'M-55 -80V-130Q-43 -154 -30 -130V-62Q-47 -31 -62 -64V-127', '#8a826d', 4);
  }
  ctx.restore();
}

function drawRecords(ctx, selected) {
  const events = records();
  const xFor = day => 62 + (day - 1) * 26;
  const [day, title, body] = events[selected];
  ctx.fillStyle = '#2d68620a';
  ctx.fillRect(46, 50, 625, 227);
  line(ctx, 'M46 50H671V277H46Z M46 116H671M62 345H660', ink);
  text(ctx, word('VISIT LOG', '就诊记录'), 73, 92, '24px monospace');
  text(ctx, word('DAY ', '第 ') + String(day).padStart(2, '0') + word('', ' 天'), 522, 92, '24px monospace', red);
  text(ctx, title, 72, 185, 'italic 48px Georgia');
  text(ctx, body, 73, 238, '26px Georgia');
  for (let i = 0; i < 24; i++) line(ctx, `M${xFor(i+1)} 345v${i%5 ? -10 : -22}`, ink);
  for (const [i, [d]] of events.entries()) {
    const x = xFor(d), active = selected === i;
    circle(ctx, x, 345, active ? 14 : 8, active ? red : ink);
    if (active) {
      circle(ctx, x, 345, 5, paper);
      line(ctx, `M${x} 277v53`, red);
    }
    text(ctx, String(d).padStart(2,'0'), x-15, 398, '24px monospace', active ? red : ink);
  }
}

function paint(ctx, index, slide, map, x, y) {
  ctx.clearRect(0, 0, 720, 450);
  if (index === 2) return drawRecords(ctx, x);
  ctx.drawImage(slide, 0, 0, 720, 450);
  if (index === 0) {
    const cx = 110 + 468 * x, cy = 110 + 196 * y;
    line(ctx, `M${cx+71} ${cy+71}l69 69`, ink, 16);
    line(ctx, `M${cx+85} ${cy+80}l54 54`, '#b5a47f', 5);
    circle(ctx, cx, cy + 6, 110, '#2f363523');
    circle(ctx, cx, cy, 108);
    circle(ctx, cx, cy, 101, '#d8c095');
    circle(ctx, cx, cy, 97, ink);
    circle(ctx, cx, cy, 94, paper);
    ctx.save();
    ctx.clip();
    ctx.drawImage(slide, cx * 2 - 66, cy * 2 - 66, 132, 132, cx - 94, cy - 94, 188, 188);
    line(ctx, `M${cx-69} ${cy-39}q16 -35 61 -40`, '#ffffffa6', 7);
    ctx.restore();
  } else {
    const cut = 15 + x * 690;
    ctx.save();
    ctx.beginPath();
    ctx.rect(cut, 0, 720, 450);
    ctx.clip();
    ctx.drawImage(map, 0, 0, 720, 450);
    ctx.restore();
    line(ctx, `M${cut} 17V423`, paper, 7);
    line(ctx, `M${cut} 17V423`, ink, 2.5);
    circle(ctx, cut, 418, 25, ink);
    line(ctx, `M${cut-7} 412l-6 6 6 6M${cut+7} 412l6 6 -6 6`, paper, 3);
  }
}
export function initFolio(dialog) {
  let index = 0, slide, map, turning = false;
  dialog.setAttribute('aria-labelledby', 'folio-title');
  dialog.innerHTML = `
    <button type="button" class="folio-close">×</button>
    <div class="folio-book">
      <div class="folio-leaf folio-left">
        <small></small><h2 id="folio-title"></h2>
        <canvas width="1440" height="900" aria-hidden="true"></canvas>
        <i></i><span></span>
      </div>
      <div class="folio-leaf folio-right">
        <small></small>
        <canvas width="1440" height="900" tabindex="0" role="group"></canvas>
        <p aria-live="polite"></p><i></i><span></span>
      </div>
      <div class="folio-wire" aria-hidden="true">${'<b></b>'.repeat(9)}</div>
      <button class="folio-prev" type="button"></button>
      <button class="folio-next" type="button"></button>
    </div>`;
  const find = selector => dialog.querySelector(selector);
  const close = find('.folio-close'), next = find('.folio-next'), prev = find('.folio-prev');
  const book = find('.folio-book'), left = find('.folio-left'), right = find('.folio-right');
  const canvas = find('.folio-right canvas'), ctx = canvas.getContext('2d');
  const illustration = find('.folio-left canvas').getContext('2d');
  ctx.scale(2, 2);
  illustration.scale(2, 2);
  const state = [[.51,.46],[.45,0],[0,0]];
  function draw() {
    const [x, y] = state[index];
    paint(ctx, index, slide, map, x, y);
    const event = records()[x];
    const detail = [word('3× lens', '3 倍放大'), 'H&E　/　RNA', event && event.join(' · ')][index];
    const caption = find('.folio-right p');
    if (caption.textContent !== detail) {
      caption.textContent = detail;
      canvas.setAttribute('aria-label', pages()[index][3] + ' ' + word('Use arrow keys.', '可使用方向键。') + ' ' + detail);
    }
  }
  function render() {
    slide ??= layer(-1);
    map ??= layer(0);
    const [title, note, tag, hint] = pages()[index];
    book.dataset.page = index;
    close.setAttribute('aria-label', word('Close notebook', '合上手记'));
    prev.setAttribute('aria-label', word('Previous spread', '上一页'));
    next.setAttribute('aria-label', word('Next spread', '下一页'));
    prev.hidden = index === 0;
    next.hidden = index === 2;
    left.querySelector('small').textContent = word('FIELD NOTES', '研究手记') + '  /  0' + (index + 1);
    right.querySelector('small').textContent = tag + '   ·   ' + word('Illustration', '模拟示意');
    left.querySelector('h2').textContent = title;
    left.querySelector('i').textContent = note;
    right.querySelector('i').textContent = hint;
    left.querySelector('span').textContent = '0' + (index * 2 + 1);
    right.querySelector('span').textContent = '0' + (index * 2 + 2);
    illustration.clearRect(0, 0, 720, 450);
    plate(illustration, index, slide, map);
    draw();
  }
  async function turn(step) {
    if (turning || index + step < 0 || index + step > 2) return;
    turning = true;
    const source = step === 1 ? right : left;
    const active = document.activeElement;
    const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const single = matchMedia('(max-width: 690px)').matches;
    const fly = single ? book : source;
    const spin = (node, angle, reverse) => node.animate(
      [{transform:'rotateY(0deg)'}, {transform:`rotateY(${angle}deg)`,filter:'brightness(.84)'}],
      {duration: 275, easing: reverse ? 'ease-out' : 'ease-in', direction: reverse ? 'reverse' : 'normal'}
    ).finished;
    try {
      if (animate) await spin(fly, -step * 90, false);
      index += step;
      render();
      if (animate) await spin(single ? book : step === 1 ? left : right, step * 90, true);
      if (active.hidden && dialog.open) (step === 1 ? prev : next).focus({preventScroll:true});
    } finally { turning = false; }
  }
  close.onclick = () => dialog.close();
  prev.onclick = () => turn(-1);
  next.onclick = () => turn(1);
  dialog.addEventListener('keydown', e => {
    const direction = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowDown:[0,1], ArrowUp:[0,-1] }[e.key];
    if (!direction) return;
    if (e.target !== canvas) {
      if (direction[0]) { e.preventDefault(); turn(direction[0]); }
      return;
    }
    e.preventDefault();
    const field = state[index];
    field[0] = index === 2 ? Math.min(3, Math.max(0, field[0]+direction[0])) : clamp(field[0]+direction[0]*.04);
    field[1] = clamp(field[1]+direction[1]*.06);
    draw();
  });
  function position(event) {
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * 720 / bounds.width;
    const y = (event.clientY - bounds.top) * 450 / bounds.height;
    if (index === 2) {
      const days = records().map(([d]) => Math.abs(x - (62 + (d-1) * 26)));
      state[2][0] = days.indexOf(Math.min(...days));
    } else state[index] = index ? [clamp((x-15)/690),0] : [clamp((x-110)/468),clamp((y-110)/196)];
    draw();
  }
  canvas.onpointerdown = e => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    position(e);
  };
  canvas.onpointermove = e => { if (e.isPrimary && (canvas.hasPointerCapture(e.pointerId) || e.pointerType === 'mouse')) position(e); };
  let drag;
  book.addEventListener('pointerdown', e => {
    if (e.target === canvas || !e.isPrimary) return;
    if (e.target.closest('button')) {
      e.target.closest('button').setPointerCapture(e.pointerId);
      return;
    }
    drag = {x:e.clientX, y:e.clientY};
    book.setPointerCapture(e.pointerId);
  });
  book.addEventListener('pointerup', e => {
    if (!drag || !book.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > Math.max(40, Math.abs(e.clientY-drag.y))) turn(dx < 0 ? 1 : -1);
    drag = null;
  });
  window.addEventListener('xw:languagechange', () => { if (dialog.open) render(); });
  new MutationObserver(() => { if (dialog.open) render(); }).observe(dialog, {attributes:true, attributeFilter:['open']});
  close.setAttribute('aria-label', word('Close notebook', '合上手记'));
}

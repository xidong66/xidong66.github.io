// One simulated H&E section shared by the monitor, microscope and spatial maps.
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

export function drawSection(ctx, channel = -1) {
  let seed = 2719;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const map = channel >= 0;
  ctx.save();
  ctx.scale(ctx.canvas.width/720,ctx.canvas.height/450);
  ctx.clip(outline);
  ctx.fillStyle = map ? '#465b9b' : '#f3cde0';
  ctx.fillRect(0,0,720,450);
  if (map) {
    const centers = channel === 0 ? [[175,250,158],[440,165,117],[583,188,76]] :
      [[296,188,174],[511,110,102],[375,279,80]];
    for (const [x,y,r] of centers) {
      stain(ctx,x,y,r*1.35,'#57cfdf');
      stain(ctx,x,y,r*.85,'#84e3c1');
      stain(ctx,x,y,r*.46,'#ffd080');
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

// At room scale the glass, frosted label and loupe are the visual cues.
// The loupe samples the actual marked area instead of a second illustration.
export function drawSlideMonitor(ctx, field) {
  drawSection(field.ctx);
  ctx.save();
  ctx.translate(242,356);
  ctx.rotate(-.265);
  ctx.lineWidth=5;
  ctx.strokeStyle='#90c7ee';
  const glass = ctx.createLinearGradient(0,-78,0,78);
  glass.addColorStop(0,'#effaff'); glass.addColorStop(1,'#b9ddec');
  ctx.fillStyle=glass;
  ctx.beginPath();ctx.roundRect(-213,-76,426,152,9);ctx.fill();ctx.stroke();
  ctx.fillStyle='#9cafe2';ctx.fillRect(-208,-71,108,142);
  ctx.fillStyle='#233858';ctx.font='bold 32px monospace';ctx.fillText('H&E',-185,-12);
  for(let i=0;i<17;i++)ctx.fillRect(-193+i*4.5,12,i%3?2:4,32);
  ctx.fillStyle='#fffafc';ctx.fillRect(-55,-65,221,130);
  ctx.drawImage(field.canvas,-54,-65,219,130);
  ctx.strokeStyle='#4461a7';ctx.lineWidth=4;
  ctx.strokeRect(21,-40,60,60);
  ctx.restore();

  ctx.strokeStyle='#bcdafa';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(254,315);ctx.lineTo(179,258);ctx.stroke();
  ctx.save();
  ctx.beginPath();ctx.arc(145,209,94,0,Math.PI*2);
  ctx.fillStyle='#fff6ff';ctx.fill();
  ctx.strokeStyle='#aca9ff';ctx.lineWidth=10;ctx.stroke();ctx.clip();
  ctx.drawImage(field.canvas,247,87,198,208,51,115,188,188);
  ctx.restore();
  ctx.fillStyle='#dedfff';ctx.font='bold 32px monospace';ctx.fillText('4×',284,165);
  ctx.fillRect(288,185,96,4);
  ctx.fillStyle='#c9ceff';ctx.font='bold 37px monospace';ctx.fillText('PATHOLOGY',32,528);
}

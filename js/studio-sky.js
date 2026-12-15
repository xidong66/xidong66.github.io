// A window onto the bay. Paint the panorama once per palette, then move only
// the shuttles and spray. All measurements below use a 1200 × 540 view.
const WIDTH = 1200, HEIGHT = 540, SHORE = 410;
const tau = 2 * Math.PI;

// Approximate the lunar near side on a lit sphere. The small texture is
// independent of the sky palette, so switching themes only repaints the haze.
function lunarDisc() {
  const moon = document.createElement('canvas');
  const size = 192;
  moon.width = moon.height = size;
  const ctx = moon.getContext('2d');
  const pixels = ctx.createImageData(size, size);
  let seed = 247;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const noise = Float32Array.from({ length: 256 * 256 }, () => rand() - .5);
  function grain(x, y, step) {
    const u = x / step, v = y / step;
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    const p = i + j * 256;
    return (noise[p] * (1 - a) + noise[p + 1] * a) * (1 - b) +
      (noise[p + 256] * (1 - a) + noise[p + 257] * a) * b;
  }
  const maria = [[-.28,-.44,.28,.24],[-.63,-.15,.28,.41],[-.45,.18,.16,.16],
    [-.35,.42,.16,.14],[.25,-.34,.18,.18],[.39,-.06,.2,.16],
    [.57,.11,.12,.15],[.37,.22,.1,.09],[.7,-.29,.1,.13],[.03,-.07,.19,.09]];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size * 2 - 1, v = (y + .5) / size * 2 - 1;
    const r2 = u * u + v * v;
    if (r2 > 1) continue;
    const z = Math.sqrt(1 - r2);
    const detail = grain(x, y, 12) * .35 + grain(x, y, 5) * .38 + grain(x, y, 2) * .29 + grain(x, y, 1) * .19;
    let basin = 2;
    for (const [cx, cy, rx, ry] of maria) {
      const dx = (u - cx) / rx, dy = (v - cy) / ry;
      basin = Math.min(basin, dx * dx + dy * dy);
    }
    const albedo = .93 + detail * .65 - .26 * Math.min(1, Math.max(0, 2.2 - basin * 1.6 - detail * 5));
    const sun = .72 * u - .31 * v + .62 * z + detail * .25;
    const light = 244 * albedo * Math.pow(Math.max(0, sun), .32);
    const p = (y * size + x) * 4;
    pixels.data[p] = 31 + light * 1.04;
    pixels.data[p + 1] = 48 + light * .95;
    pixels.data[p + 2] = 88 + light * .77;
    pixels.data[p + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  ctx.beginPath(); ctx.arc(96, 96, 95, 0, tau); ctx.clip();
  for (let i = 0; i < 310; i++) {
    const x = rand() * size, y = rand() * size, r = .5 + rand() ** 5 * 4;
    if (x < 43 + y * .14) continue;
    ctx.fillStyle = '#34395a4d'; ctx.beginPath(); ctx.arc(x, y, r, 0, tau); ctx.fill();
    ctx.lineWidth = .9; ctx.strokeStyle = '#ffffe79a';
    ctx.beginPath(); ctx.arc(x, y, r, 1.65, 3.93); ctx.stroke();
  }
  for (let i = 0; i < 65; i++) {
    ctx.beginPath(); ctx.moveTo(84, 162);
    ctx.lineTo(84 + Math.cos(i) * rand() * 138, 162 + Math.sin(i) * rand() * 142);
    ctx.strokeStyle = '#ffffec32'; ctx.stroke();
  }
  return moon;
}

let moonTexture;

function paintBay(canvas, dark) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  // Keep windows, stars and buildings fixed when the palette changes.
  let seed = 1327;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function gradient(x, y, dx, dy, ...colors) {
    const fill = ctx.createLinearGradient(x, y, x + dx, y + dy);
    colors.forEach((color, index) => fill.addColorStop(index / (colors.length - 1), color));
    return fill;
  }
  function box(x, y, w, h, fill) {
    ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  }
  function disk(x, y, radius, fill) {
    ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, radius, 0, tau); ctx.fill();
  }
  function halo(x, y, w, h, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(w, h);
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, color); light.addColorStop(1, color.slice(0, 7) + '00');
    box(-1, -1, 2, 2, light); ctx.restore();
  }
  function path(d, color, stroke, width = 1) {
    const p = new Path2D(d);
    if (color) { ctx.fillStyle = color; ctx.fill(p); }
    if (stroke) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(p); }
  }

  // Dusk and streaks of high cirrus catching light from the horizon.
  box(0, 0, WIDTH, SHORE, dark
    ? gradient(0, 0, 0, SHORE, '#02071b', '#0d1a47', '#1e3976', '#625995', '#ee9ba0')
    : gradient(0, 0, 0, SHORE, '#081432', '#192f6a', '#405ca4', '#a375ab', '#ffb88e'));
  halo(604, 395, 443, 228, dark ? '#ec798e70' : '#ffb476ac');
  halo(188, 129, 320, 150, '#459eeb35');
  for (let i = 0; i < 74; i++) {
    const x = random() * WIDTH, y = random() * 130 + 235;
    halo(x, y, 40 + random() * 164, 1 + random() * 8, i % 3 ? '#25195820' : '#f6b6c531');
  }
  for (const [cx, cy, w] of [[79, 123, 225], [430, 161, 176], [611, 213, 227], [1080, 94, 185]]) {
    for (let i = 0; i < 115; i++) {
      const offset = (random() - .5) * w;
      const y = cy - offset * .12 + 5 * Math.sin(offset / 41) + (random() - .5) * 22;
      halo(cx + offset, y, 9 + random() * 77, 1 + random() * 5, y > cy ? '#f9d4ec0d' : '#b8aff109');
    }
  }
  for (let i = 0; i < 700; i++) {
    const x = random() * WIDTH, y = random() ** 1.3 * 284, size = random() ** 4 + .22;
    ctx.globalAlpha = (.24 + random() * .68) * (1 - y / 300);
    disk(x, y, size, '#f2ffff');
    if (size > 1.18) {
      halo(x, y, 8, 8, '#94e3ffaa');
      box(x - 4, y, 8, .65, '#ccf5ff'); box(x, y - 5, .65, 10, '#e6ffff');
    }
  }
  ctx.globalAlpha = 1;

  halo(886, 98, 181, 174, '#b7dcff56');
  halo(896, 96, 78, 76, '#ffeace55');
  moonTexture ??= lunarDisc();
  ctx.drawImage(moonTexture, 831, 43, 110, 110);

  // Several layers of glass towers, with the low waterfront kept clear.
  function tower(x, w, h, layer) {
    const y = SHORE - h;
    const edge = ['#7886ca', '#6adde3', '#e7a8cd', '#c9baff'][Math.floor(random() * 4)];
    const wall = ['#554b82', '#27376d', '#122344'][layer];
    const side = ['#483971', '#1e2853', '#091530'][layer];
    const crown = random() > .55;
    box(x, y, w, h, gradient(x, y, w, h, wall, side));
    box(x, y, w * .26, h, side);
    if (crown) {
      box(x + w * .17, y - 7, w * .66, 7, side);
      box(x + w * .54, y - 21, 1, 17, side);
      disk(x + w * .54, y - 21, 1, '#ff8a83');
    }
    box(x, y, w, layer === 2 ? 1.6 : .7, edge);
    if (layer === 2) {
      box(x + w - 2, y, 1.3, h * .85, edge);
      halo(x + w, y, 18, 15, edge + '63');
    }
    for (let j = y + 4; j < SHORE; j += layer === 2 ? 5 : 4) {
      if (random() < .33) continue;
      for (let k = x + 2; k < x + w - 3; k += 4) {
        if (random() > .38) continue;
        box(k, j, 2.5, layer === 2 ? 1.8 : 1.3, random() > .73 ? '#f6c79baa' : edge + 'ba');
      }
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    ctx.globalAlpha = [.4, .72, 1][layer];
    for (let x = -12; x < WIDTH;) {
      const w = 9 + layer * 6 + random() * (16 + layer * 8);
      const outskirts = Math.min(1, Math.max(0, (Math.abs(x - 484) - 243) / 145));
      const h = (26 + random() * 85 + outskirts * (62 + random() * 115)) * (1 - layer * .19);
      tower(x, w, x < 945 ? Math.min(h, 214) : h, layer); x += w + random() * 6;
    }
  }

  // Three concave hotel towers and their long, overhanging sky garden.
  ctx.save(); ctx.translate(0, -59); ctx.scale(1, 1.145);
  for (let i = 0; i < 3; i++) {
    const x = 309 + i * 86;
    ctx.save(); ctx.translate(x, 221 - i * 2);
    const facade = new Path2D('M0 0H49 Q42 88 70 183H-15 Q8 82 0 0Z');
    ctx.save(); ctx.clip(facade);
    box(-15, 0, 85, 183, gradient(0, 0, 55, 0, '#0f1936', '#243862', '#405a86', '#738dc3'));
    for (let y = 2; y < 183; y += 4) {
      box(-15, y, 85, .7, '#b1daee75');
      for (let j = 0; j < 5; j++) {
        box(random() * 80 - 15, y, 4, 1.9, random() < .45 ? '#93e5ff' : '#ffd4aa');
      }
    }
    for (let j = -1; j <= 11; j++) box(4.8 * j, 0, .7, 183, '#09153098');
    ctx.restore();
    path('M7 0Q16 79 -6 183H-15Q8 82 0 0Z', '#090f29');
    path('M0 0Q8 82 -15 183M49 0Q42 88 70 183', null, '#b2efff', 1.5);
    path('M39 0Q36 88 59 183', null, '#99bfff90', 2);
    ctx.restore();
  }
  for (let i = 0; i < 11; i++) {
    const x = 309 + i * 22, y = 207 - i * .56;
    box(x, y - 8, 1.3, 8, '#0d1937');
    for (let leaf = -3; leaf <= 3; leaf++) {
      path('M' + x + ' ' + (y - 7) + 'q' + leaf + ' -5 ' + leaf * 2.6 + ' -1', null, '#0e1d37', 1.3);
    }
  }
  for (let i = 0; i < 49; i++) disk(292 + i * 5.3, 208 - i * .12, random() * 4 + 2, '#12203e');
  path('M277 208L574 200Q567 222 511 221L294 224Z',
    gradient(0, 200, 0, 24, '#68ceef', '#152749', '#121633'), '#92dcff', 1.1);
  path('M281 213L568 205', null, '#ffdfb0', 2);
  halo(554, 209, 56, 16, '#5edadf87');
  for (let i = 0; i < 46; i++) disk(294 + 5.6 * i, 218 - i * .16, .95, '#f9eaa8');
  ctx.restore();

  // Observation wheel and the lotus-like galleries along the promenade.
  ctx.save(); ctx.translate(666, 332);
  path('M-27 70L0 0L27 70', null, '#e8beed', 3);
  ctx.strokeStyle = '#ffc2da'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 60, 0, tau); ctx.stroke();
  for (let i = 0; i < 28; i++) {
    ctx.rotate(tau / 28); box(0, 0, .55, 60, '#ffc1e980'); disk(0, 60, 1.8, '#fff4e3');
  }
  ctx.restore();
  ctx.save(); ctx.translate(539, 402);
  for (const angle of [-1.13, 1.16, -.32, .42, -.75, .8, .04]) {
    ctx.save(); ctx.rotate(angle);
    path('M-4 0Q-10 -6 -13 -41Q0 -49 13 -41Q10 -6 4 0Z',
      gradient(-12, -43, 24, 36, '#f7d8ea', '#819cd2', '#284779'), '#cbe9ff', .8);
    ctx.restore();
  }
  ctx.restore();
  box(0, 399, WIDTH, 11, '#0d1937');
  for (let x = 0; x < WIDTH; x += 6) {
    const color = random() < .56 ? '#ffe1a6' : '#9aefff';
    disk(x, 399, random() * 1.4 + .5, color); halo(x, 399, 12, 6, color + '64');
  }

  // Snapshot the quay once to avoid copying a full canvas for each ripple.
  const shore = document.createElement('canvas');
  shore.width = WIDTH; shore.height = 220;
  const scale = canvas.height / HEIGHT;
  shore.getContext('2d').drawImage(canvas, 0, (SHORE - shore.height) * scale,
    canvas.width, shore.height * scale, 0, 0, WIDTH, shore.height);
  box(0, SHORE, WIDTH, HEIGHT - SHORE, '#112c50');
  ctx.globalAlpha = .68;
  for (let dy = 0; dy < HEIGHT - SHORE; dy++) {
    const drift = (random() - .5) * (4 + dy * .31);
    ctx.drawImage(shore, 0, shore.height - 8 - dy * 1.5 - random() * 5,
      WIDTH, 2, drift, SHORE + dy, WIDTH, 1);
  }
  ctx.globalAlpha = 1;
  box(0, SHORE, WIDTH, 130, gradient(0, SHORE, 0, 130, '#4370bb30', '#111b4794', '#020b22ef'));
  for (let i = 0; i < 570; i++) {
    const x = random() * WIDTH;
    box(x, SHORE + random() * 125, random() * 24, .9, i % 3 ? '#a9ceff33' : '#ffb9c745');
  }

  // The Merlion on the near shore. Carved scales, swept mane and a stone
  // muzzle are picked out by cool floodlights from the water's edge.
  halo(83, 290, 122, 195, '#91caff4f');
  const ivory = gradient(45, 287, 71, -21, '#617596', '#abc0d7', '#fef8e8', '#fbecdc');
  const flank = new Path2D('M40 254Q34 286 59 333C78 369 74 388 37 405L99 416Q122 367 101 304Q100 275 115 254Z');
  ctx.save(); ctx.clip(flank);
  box(21, 241, 103, 184, gradient(50, 320, 60, -8, '#506688', '#adcde0', '#edfbff'));
  for (let j = 0; j < 14; j++) {
    const y = 288 + j * 8;
    for (let k = 0; k < 6; k++) {
      const x = 20 + k * 15 + (j % 2) * 7.5;
      ctx.save(); ctx.translate(x, y);
      path('M0 0 Q7 -14 15 0 Q12 8 7 9 Q2 6 0 0Z',
        gradient(0, -4, 1, 13, '#a4c5d6', '#e1faff', '#83a7c5'), '#728ba6', 1);
      ctx.restore();
    }
  }
  box(35, 280, 90, 144, gradient(48, 0, 60, 0, '#273965c0', '#517da245', '#fffada94'));
  ctx.restore();
  path('M36 407Q71 393 74 377Q61 378 54 365Q55 383 30 382L36 389L22 394Z', ivory, '#c3e9fc');
  path('M102 301Q117 324 106 373L98 413L91 392Q109 338 91 311Z', ivory);
  path('M29 408Q48 388 65 409Q83 386 98 405Q123 387 135 427H16Z', '#86aec2', '#d3f3fb', 3);
  box(8, 424, 144, 15, gradient(8, 424, 140, 0, '#3d6278', '#99d4df', '#91bbbe'));
  box(6, 423, 148, 2, '#edfbff');
  halo(81, 432, 100, 24, '#a6ebff9e');
  path('M100 196 Q60 180 43 207Q27 233 30 251Q35 298 67 312L66 306Q89 320 104 307L112 277Z', ivory);
  const stone = gradient(56, 210, 28, 54, '#fff7e3', '#8ca7bf', '#c8dfed');
  path('M92 201C60 188 55 224 25 218C38 252 69 214 92 201Z', stone, '#d9eefa');
  path('M84 214C57 211 53 255 23 242C35 271 66 250 84 214Z', stone, '#d9eefa');
  path('M87 232C58 236 61 275 32 263C44 290 74 280 87 232Z', stone, '#d9eefa');
  path('M87 246C68 252 70 291 47 281C54 308 89 303 87 246Z', stone, '#d9eefa');
  path('M100 263C79 270 88 292 70 298C93 312 102 292 100 263Z', stone, '#d9eefa');
  path('M69 214Q71 186 98 202L107 211L104 216L111 224L128 225L131 233Q128 241 118 242L101 248L118 258L117 268Q103 277 94 268L80 251L73 229Z', ivory);
  path('M75 222Q59 200 71 200Q80 202 82 212Z', '#f4f9ef', '#91a9bb');
  path('M73 214L70 205Q79 205 78 215Z', '#647b94');
  path('M80 214 Q91 201 104 215L96 224Z', '#adc3d3');
  path('M86 214Q94 210 103 216L99 220Q91 221 86 214Z', '#334b65');
  disk(97, 216, 1.4, '#fffcdf');
  path('M119 226L132 226L129 234L123 234Z', '#6e86a1');
  path('M91 224Q82 237 103 246L116 240L100 237Z', '#bed5df');
  path('M93 243Q104 248 121 237L117 243L105 248L119 254L119 260Q98 259 93 243Z', '#334664');
  path('M97 267L113 274Q110 284 104 289Q89 282 97 267Z', '#d5e7ee');
  halo(111, 230, 38, 64, '#fff6da39');

  // A parabolic stream, fraying into fine droplets as it reaches the bay.
  const jet = 'M111 249Q218 133 260 437';
  path(jet, null, '#86dcff30', 15);
  path(jet, null, '#a7edffb0', 7);
  path(jet, null, '#ffffffed', 3);
  for (let i = 0; i < 820; i++) {
    const t = random();
    const spread = 1 + 20 * t * t;
    const x = 111 + 214 * t - 65 * t * t + (random() - .5) * spread * 2;
    const y = 249 - 232 * t + 420 * t * t + (random() - .5) * spread;
    disk(x, y, .2 + random(), '#eeffffb5');
  }
  halo(258, 437, 74, 19, '#d1f5ffde');
  halo(220, 268, 43, 87, '#acf8ff33');
}

export function createSky(THREE, parent, dark = false) {
  const group = new THREE.Group();
  parent.add(group);
  function panel(w, h, pixels, transparent) {
    const canvas = document.createElement('canvas');
    canvas.width = pixels; canvas.height = Math.round(pixels * h / w);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({ map, transparent, toneMapped: false, depthWrite: !transparent });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    group.add(mesh);
    return mesh;
  }
  const sky = panel(12, 5.4, 1920, false);
  sky.position.y = 2.7;
  const map = sky.material.map;
  paintBay(map.image, dark);
  // A single instanced draw for the sparkling edges of the Merlion jet.
  // Its arc uses the same quadratic Bézier as the painted water above.
  const drop = document.createElement('canvas');
  drop.width = drop.height = 32;
  const ctx = drop.getContext('2d');
  const glint = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  glint.addColorStop(0, '#ffffff');
  glint.addColorStop(.3, '#b8faffdb');
  glint.addColorStop(1, '#70ccff00');
  ctx.fillStyle = glint; ctx.fillRect(0, 0, 32, 32);
  const spray = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drop), transparent: true,
      blending: THREE.AdditiveBlending, opacity: .8, depthWrite: false, toneMapped: false }), 36);
  spray.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  spray.boundingSphere = new THREE.Sphere(new THREE.Vector3(-4.1, 2.3, .012), 1.7);
  group.add(spray);
  const pose = new THREE.Object3D();
  let lastTime;
  function updateSpray(time) {
    if (time === lastTime) return;
    lastTime = time;
    for (let i = 0; i < spray.count; i++) {
      const t = (time * (.56 + .032 * (i % 5)) + i * .618034) % 1;
      const side = i % 2 ? -1 : 1;
      const spread = side * (2 + (4 + i % 8) * t * t + Math.sin(i * 4.7));
      const x = 111 + 214 * t - 65 * t * t + spread;
      const y = 249 - 232 * t + 420 * t * t + spread * (1 - 2 * t);
      const size = (.036 + .007 * (i % 4)) * Math.min(1, 12 * t, 10 * (1 - t));
      pose.position.set(x / 100 - 6, 5.4 - y / 100, .012);
      pose.rotation.z = Math.atan2(232 - 840 * t, 214 - 130 * t);
      pose.scale.set(size * (1.35 + t), size, 1);
      pose.updateMatrix();
      spray.setMatrixAt(i, pose.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
  }
  const shuttles = ['#7feaff', '#ffb594', '#f7ddff', '#92ebff'].map((color, i) => {
    const craft = panel(1.2, .16, 240, true);
    const ctx = craft.material.map.image.getContext('2d');
    const streak = ctx.createLinearGradient(0, 0, 216, 0);
    streak.addColorStop(0, color + '00'); streak.addColorStop(1, color);
    ctx.fillStyle = streak; ctx.fillRect(0, 15, 211, 2);
    ctx.shadowColor = color; ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(207, 13, 16, 6);
    ctx.fillRect(211, 10, 7, 12);
    const scale = [.8, .55, .36, .63][i];
    craft.scale.set(i % 2 ? -scale : scale, scale, 1);
    craft.position.z = .02 + .01 * i;
    return craft;
  });
  function update(time = 0) {
    updateSpray(time);
    shuttles.forEach((mesh, i) => {
      const phase = (time * (.031 + i * .009) + .1 + i * .26) % 1;
      const x = (phase - .5) * (i % 2 ? -10.8 : 10.8);
      mesh.position.x = x;
      mesh.position.y = 4.7 - i * .57 + .19 * Math.sin(.66 * x + i);
      mesh.rotation.z = .125 * Math.cos(.66 * x + i);
      mesh.material.opacity = Math.min(1, phase * 12, (1 - phase) * 12);
    });
  }
  update(0);
  return {
    update,
    setTheme(value) {
      if (value === dark) return;
      dark = value;
      paintBay(map.image, dark);
      map.needsUpdate = true;
    },
  };
}

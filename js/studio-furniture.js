// The bookcase and cold archive share a small set of instanced primitives.
// Their moving parts get separate batches so picking follows the hinged door.
export function furnish(THREE, library, archive) {
  const cube = new THREE.BoxGeometry();
  const drum = new THREE.CylinderGeometry(.5, .5, 1, 16);
  const oval = new THREE.SphereGeometry(.5, 10, 7);
  const hoop = new THREE.TorusGeometry(.38, .017, 6, 44);
  const batches = new Map();
  const pose = new THREE.Object3D();
  const group = (parent, x, y, z) => {
    const node = new THREE.Group();
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  };
  function add(parent, color, x, y, z, w, h, d, luminous = false, shape = cube, tilt = 0, roll = 0) {
    if (!batches.has(parent)) batches.set(parent, new Map());
    const key = shape.id * 2 + Number(luminous), entries = batches.get(parent);
    if (!entries.has(key)) entries.set(key, { shape, luminous, parts: [] });
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(roll, 0, tilt);
    pose.updateMatrix();
    entries.get(key).parts.push([pose.matrix.clone(), new THREE.Color(color)]);
  }
  function panel(parent, x, y, z, w, h, draw, transparent = false) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 192;
    draw(canvas.getContext('2d'));
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map, transparent, depthWrite: !transparent });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.userData.skipPick = transparent;
    parent.add(mesh);
    return mat;
  }
  const wash = (from, to) => ctx => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 192);
    gradient.addColorStop(0, from);
    gradient.addColorStop(1, to);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 192);
  };
  // Tint the corners of the recesses and cast a narrow shadow onto the
  // shelf below. These gradients are baked once, not additional lights.
  function recess(ctx, warm) {
    wash(warm ? '#e2954b' : '#42d7fb', warm ? '#38222a' : '#06213d')(ctx);
    const vignette = ctx.createRadialGradient(256, 14, 40, 256, 14, 280);
    vignette.addColorStop(0, '#080a1100');
    vignette.addColorStop(.72, '#080a1126');
    vignette.addColorStop(1, '#080a11c9');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, 512, 192);
    for (let i = 1; i < 160; i++) {
      ctx.fillStyle = i % 2 ? '#fff6dc0e' : '#00092816';
      ctx.fillRect((i * 153) % 512, 0, .5 + i % 4, 192);
    }
  }
  const shell = 0x263043, bronze = 0xcd8853, gold = 0xffcc89;
  const walnut = 0x804d3b, ice = 0x80faff, steel = 0x889fbb;
  const shelf = (...args) => add(library, ...args);
  const cold = (...args) => add(archive, ...args);
  const book = group(library, 0, 4.12, .18);
  const orrery = group(library, .96, 5.72, .12);
  shelf(shell, 0, 3.75, -.73, 3.46, 7.5, .23);
  shelf(shell, 0, .12, 0, 3.42, .24, 1.58);
  for (const side of [-1, 1]) {
    shelf(shell, 1.64 * side, 3.78, 0, .21, 7.5, 1.54);
    shelf(bronze, 1.61 * side, 3.8, .78, .035, 7.4, .04);
    shelf(0x674334, .77 * side, .76, .12, 1.5, 1.02, 1.26);
    shelf(bronze, .14 * side, .8, .78, .055, .39, .07);
    panel(library, side * .77, .76, .755, 1.47, .99, ctx => {
      for (let j = 0; j < 300; j++) {
        ctx.fillStyle = j % 2 ? '#24171c36' : '#c57d421a';
        ctx.fillRect(j * 79 % 512, 0, 1 + (j % 5), 192);
      }
      ctx.strokeStyle = '#1f111651'; ctx.lineWidth = 9; ctx.strokeRect(26, 12, 460, 168);
      ctx.strokeStyle = '#cc884f80'; ctx.lineWidth = 3; ctx.strokeRect(34, 16, 444, 160);
    }, true);
  }
  for (let row = 0; row <= 5; row++) {
    const y = 1.35 + row * 1.22;
    shelf(walnut, 0, y, 0, 3.12, .14, 1.51);
    shelf(bronze, 0, y + .04, .76, 3.09, .022, .025);
    if (!row) continue;
    shelf(gold, 0, y - .075, .54, 2.93, .028, .11, true);
    panel(library, 0, y - .61, -.6, 3.07, 1.1, ctx => recess(ctx, true));
    panel(library, 0, y - .61, .77, 3.06, 1.08, ctx => {
      const aura = ctx.createLinearGradient(0, 0, 0, 192);
      for (const [offset, color] of [[0, '#ffd9a280'], [.09, '#ff993a4a'], [.48,'#ff881400'], [.85, '#170e1717'], [1, '#160e175e']]) aura.addColorStop(offset, color);
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, 512, 192);
      ctx.fillStyle = '#ffd094'; ctx.fillRect(12, 1, 488, 3);
    }, true);
  }
  // Bound volumes with individual foil stamps, cloth spines and a few leaning books.
  const cloth = [0x407580, 0xc37b48, 0x604875, 0xb84c43, 0xc59b69, 0x49597e, 0x2b434f];
  const titles = ['IMAGING', 'SIGNALS', 'GENOMICS', 'HISTOLOGY', 'ANATOMY', 'ATLAS', 'SYSTEMS', 'BIOLOGY', 'METHODS'];
  const spines = [];
  function volumes(row, start, count, lean = false) {
    let x = start;
    for (let i = 0; i < count; i++) {
      const index = i + row * 17 + (start > 0 ? 5 : 0);
      const w = .13 + index % 4 * .025;
      const h = .62 + (index * 7 % 9) * .043;
      const z = .52 + index % 3 * .055;
      const tilt = lean && i === count - 1 ? .3 : 0;
      const cx = x + w / 2 + tilt * .48, cy = 1.43 + 1.22 * row + h / 2;
      shelf(cloth[index % cloth.length], cx, cy, z - .43, w, h, .86, false, cube, tilt);
      spines.push({ cx, cy, z, w, h, tilt, index });
      for (const stripe of [.31, -.36]) {
        shelf(index % 3 ? 0xc99561 : 0xe8dac5, cx - stripe * h * Math.sin(tilt),
          cy + stripe * h * Math.cos(tilt), z, w * .78, stripe > 0 ? .043 : .016, .02, true, cube, tilt);
      }
      x += w + .014;
    }
  }
  volumes(0, -1.52, 14);
  volumes(1, .08, 6, true);
  volumes(2, -1.52, 6);
  volumes(2, .3, 6);
  volumes(3, -1.51, 7, true);
  volumes(4, -.45, 10);
  // One atlas for the curved leather highlights and tiny spine lettering.
  const atlas = document.createElement('canvas');
  atlas.width = 512; atlas.height = 2048;
  const ctx = atlas.getContext('2d'), vertices = [], uv = [];
  spines.forEach(({ cx, cy, z, w, h, tilt, index }, i) => {
    const col = i % 8, row = Math.floor(i / 8);
    ctx.save(); ctx.translate(col * 64, row * 256);
    const ridges = ctx.createLinearGradient(0, 0, 64, 0);
    for (const [stop, color] of [[0,'#060612be'], [.15,'#180f2a55'], [.35,'#fff7dc24'], [.87,'#1e142446'], [1,'#090514d0']]) ridges.addColorStop(stop, color);
    ctx.fillStyle = ridges; ctx.fillRect(0, 0, 64, 256);
    ctx.translate(34, 130); ctx.rotate(Math.PI * .5);
    ctx.fillStyle = '#ffdf9f'; ctx.textAlign = 'center';
    ctx.font = 'bold 22px Georgia, serif';
    if (index % 3) ctx.fillText(titles[index % titles.length], 0, 7, 138);
    else { ctx.fillRect(-32, -7, 64, 3); ctx.fillRect(-18, 5, 36, 3); }
    ctx.restore();
    for (const [u, v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      const dx = (u - .5) * w, dy = (v - .5) * h;
      vertices.push(cx + dx * Math.cos(tilt) - dy * Math.sin(tilt), cy + dx * Math.sin(tilt) + dy * Math.cos(tilt), z + .003);
      uv.push((col + u) / 8, 1 - (row + 1 - v) / 8);
    }
  });
  const faces = new THREE.BufferGeometry(), gilding = new THREE.CanvasTexture(atlas);
  faces.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  faces.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  gilding.colorSpace = THREE.SRGBColorSpace;
  const jackets = new THREE.Mesh(faces, new THREE.MeshBasicMaterial({ map: gilding, transparent: true, depthWrite: false }));
  jackets.userData.skipPick = true;
  library.add(jackets);
  for (let i = 0; i < 4; i++) {
    const y = 2.73 + i * .18;
    shelf(cloth[i], -.83 + i % 2 * .12, y, .12, 1.18, .17, 1);
    shelf(0xd5bba1, -.83 + i % 2 * .12, y, .625, 1.12, .1, .02);
  }
  add(book, 0x9c3927, 0, .2, 0, .4, .97, 1);
  for (const y of [-.17, .54]) add(book, gold, 0, y, .51, .37, .03, .014, true);
  add(book, gold, 0, .22, .51, .17, .17, .014, true, cube, Math.PI / 4);
  shelf(bronze, .96, 5.13, .12, .64, .1, .64, false, drum);
  shelf(bronze, .96, 5.29, .12, .08, .25, .08, false, drum);
  add(orrery, gold, 0, 0, 0, .26, .26, .26, true, oval);
  for (let i = -1; i <= 1; i++) {
    const angle = .85 + i * .59, r = 1 + .16 * i;
    add(orrery, 0xf2b260, 0, 0, 0, r, r, r, true, hoop, i, angle);
    add(orrery, i === 0 ? ice : gold, r * .38 * Math.cos(i), r * .38 * Math.sin(i) * Math.cos(angle),
      r * .38 * Math.sin(i) * Math.sin(angle), .076, .076, .076, true, oval);
  }
  // A framed miniature of a sunset on the bay and a stack of loose folios.
  shelf(bronze, .27, 5.36, .34, .58, .55, .09);
  panel(library, .27, 5.36, .39, .5, .47, ctx => {
    wash('#594882', '#ffad6d')(ctx);
    ctx.fillStyle = '#ffeab9'; ctx.beginPath(); ctx.ellipse(338, 80, 72, 31, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#25344c';
    for (let i = 0; i < 14; i++) ctx.fillRect(37 * i, 72 + (i * 31) % 51, 37, 80);
    ctx.fillStyle = '#51618d'; ctx.fillRect(0, 138, 512, 54);
    ctx.fillStyle = '#ffcdab'; for (let i = 0; i < 6; i++) ctx.fillRect(257 + i * 11, 143 + i * 7, 120 - i * 18, 3);
  });
  for (let i = 0; i < 4; i++) shelf(i % 2 ? 0xe9dbc9 : 0xbda287, -.78 + i * .035, 3.38 + i * .024, .17 + i * .02, .98, .022, .93);
  // A pot of trailing vines over the left edge.
  shelf(0xbce5e3, -1.03, 6.51, .28, .69, .42, .69, false, drum);
  for (let i = 0; i < 3; i++) {
    const x = -1.36 + .32 * i, length = [10, 6, 4][i];
    shelf(0x438673, x, 6.88 - length * .09, .8, .027, length * .18, .025);
    for (let j = 0; j < length; j++) {
      const dir = (j % 2) * 2 - 1;
      shelf([0x46ab88, 0x4f8768, 0x80c497][(i + j) % 3], x + dir * .082, 6.84 - j * .18,
        .81, .19, .32, .085, false, oval, dir * .8);
    }
    shelf(0x70bf8d, x, 6.96, .53, .28, .63, .3, false, oval, (1 - i) * .65);
  }

  // The lower drawers and the glass-front cold bay are distinct compartments.
  cold(shell, 0, 3.78, -.18, 3.46, 7.5, 1.31);
  const door = group(archive, 1.48, 4.68, .72);
  for (const sign of [-1, 1]) {
    cold(steel, sign * 1.62, 3.82, .02, .21, 7.38, 1.43);
    cold(0xc7dafa, sign * 1.54, 3.82, .744, .024, 7.35, .02);
    cold(0x344767, sign * 1.7, 3.82, .744, .032, 7.35, .02);
    for (const y of [.36, 2.48, 6.82, 7.35]) cold(shell, sign * 1.61, y, .746, .044, .025, .044, false, drum, 0, Math.PI / 2);
    cold(0x335575, sign * 1.49, 4.68, .54, .12, 4.5, .23);
    cold(ice, sign * 1.36, 4.68, .54, .035, 4.1, .03, true);
    add(door, 0x496582, -1.48 + 1.43 * sign, 0, 0, .105, 4.44, .1);
    add(door, 0x7899b4, -1.48, 2.17 * sign, 0, 2.8, .095, .1);
  }
  cold(0x132132, 0, 7.12, .6, 3.02, .74, .23);
  cold(steel, 0, 7.45, .03, 3.46, .14, 1.52);
  for (let i = 0; i < 10; i++) cold(0x526880, .25 + .114 * i, 7.14, .73, .047, .24, .025);
  panel(archive, -.7, 7.14, .73, 1.42, .49, ctx => {
    ctx.fillStyle = '#091829'; ctx.fillRect(0, 0, 512, 192);
    ctx.fillStyle = '#acfffe'; ctx.font = 'bold 80px monospace'; ctx.fillText('CRYO', 180, 125);
    ctx.translate(85, 96);
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(-4, 0, 8, 64);
      for (const side of [-1, 1]) {
        ctx.save(); ctx.translate(0, 31); ctx.rotate(side * .8); ctx.fillRect(-4, 0, 8, 30); ctx.restore();
      }
      ctx.rotate(Math.PI / 3);
    }
  });
  for (let row = 0; row < 4; row++) {
    const y = 2.65 + row * 1.035;
    panel(archive, 0, y + .51, .48, 2.78, 1.03, ctx => recess(ctx, false));
    cold(steel, 0, y, .58, 2.77, .085, .21);
    cold(0x19334c, 0, y + .096, .574, 2.53, .108, .182);
    cold(0x74a7c3, 0, y + .15, .662, 2.53, .023, .017);
    cold(ice, 0, y + .94, .57, 2.66, .035, .03, true);
    const count = [9, 6, 10, 7][row];
    for (let i = 0; i < count; i++) {
      const x = ((i + .5) / count - .5) * 2.41;
      const h = .57 + (i > count / 2 ? -.085 : .03) - .039 * row, w = .97 / count;
      cold(0x254763, x, y + .185, .57, w * 1.57, .092, .19);
      if ([2, 4, 7, -1][row] === i) continue;
      const fluid = [0x56d7fc, 0xac9cf1, 0x77efe0, 0x72b7fa][row], fill = h * (.32 + (i * 23 % 9) * .052);
      cold(0x22647b, x, y + .22 + h / 2, .579, w, h, w, false, drum);
      cold(fluid, x, y + .22 + fill / 2, .579, w + .01, fill, w + .01, true, drum);
      cold(0xddf6fe, x - w * .28, y + .22 + h / 2, .585 + w * .46, .012, h, .01, true);
      cold(i % 3 ? 0xa9c8e8 : 0xf5b974, x, y + .22 + h, .579, w + .04, .095, w + .04, false, drum);
      cold(0xd2e1db, x, y + .19 + h / 2, .579, w + .018, .087, w + .018, false, drum);
      cold(0x164363, x, y + .19 + h / 2, .594 + w / 2, .046, .032, .012, true);
    }
  }
  const glass = panel(door, -1.48, 0, .015, 2.78, 4.28, ctx => {
    const sheen = ctx.createLinearGradient(-20, 45, 481, 245);
    for (const [t, color] of [[0, '#132a4844'], [.085, '#adfaff63'], [.12, '#d1fdff18'], [.36, '#30598446'],
      [.64, '#30598411'], [.645, '#edfffe3b'], [.78, '#c6faff23'], [.785, '#0c2e5224'], [1, '#07162d88']]) sheen.addColorStop(t, color);
    ctx.fillStyle = sheen; ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#d8fdff7d'; ctx.lineWidth = 1.8; ctx.strokeRect(3, 1, 506, 190);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = '#deffff5e';
      ctx.fillRect((i * 163) % 512, i % 2 ? i * 17 % 10 : 192 - i * 7 % 22, 2.3, .68);
    }
  }, true);
  add(door, shell, -2.76, 0, .073, .13, 1.72, .095);
  add(door, ice, -2.76, 0, .124, .034, 1.47, .01, true);
  for (let row = 0; row < 3; row++) {
    const y = .62 + .67 * row;
    cold(0x506886, 0, y, .58, 2.93, .6, .26);
    cold(0x152c46, 0, y + .08, .72, 1.3, .17, .04);
    cold(steel, 0, y + .14, .75, 1.37, .07, .04);
    cold(row === 1 ? gold : ice, -1.23, y, .72, .075, .075, .03, true);
    cold(0x97afc9, 0, y + .285, .72, 2.83, .019, .025);
    cold(0x0e2136, 0, y - .262, .72, 2.83, .033, .025);
    panel(archive, 1.055, y, .724, .61, .258, ctx => {
      ctx.fillStyle = '#b2c3cb'; ctx.fillRect(0, 0, 512, 192);
      ctx.fillStyle = '#10233f'; ctx.font = 'bold 93px monospace'; ctx.fillText('S / 0' + (3 - row), 22, 116);
      for (let i = 0; i < 11; i++) ctx.fillRect(389 + i * 9, 25, 3 + (i + row) % 4, 134);
      ctx.fillRect(22, 131, 318, 10);
    });
  }
  for (const [parent, entries] of batches) {
    for (const { shape, luminous, parts } of entries.values()) {
      const metal = parent === archive || parent === door;
      const mat = luminous ? new THREE.MeshBasicMaterial() :
        new THREE.MeshStandardMaterial({ roughness: metal ? .32 : .64, metalness: metal ? .22 : .04 });
      const mesh = new THREE.InstancedMesh(shape, mat, parts.length);
      parts.forEach(([matrix, color], i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, color); });
      parent.add(mesh);
    }
  }
  return function animate(time, bookAmount, fridgeAmount) {
    book.position.z = .18 + bookAmount * .54;
    book.rotation.x = .16 * bookAmount;
    orrery.rotation.y = time * .55 + bookAmount * .9;
    door.rotation.y = fridgeAmount * .43;
    glass.opacity = 1 - fridgeAmount * .52;
  };
}

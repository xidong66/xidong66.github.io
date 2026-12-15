// All dimensions are local to the moving desktop. Textures are painted once.
export function addKeepsakes(T, object) {
  const plant = object('plant', 'Rubber tree', [3.30, 2.89, -1.03]);
  const coffee = object('coffee', 'Coffee break', [3.47, 2.89, .61]);
  const radio = object('signal', 'Cassette radio / synthetic ECG', [1.59, 2.89, -.89]);
  const ceramic = (color, roughness = .7, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const cream = ceramic(0xffedd1, .4), orange = ceramic(0xd65b30, .38);
  const ink = ceramic(0x173d40), brass = ceramic(0xd29e61, .36, .4);
  function mesh(parent, geometry, material, x = 0, y = 0, z = 0, casts = true) {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = casts;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function paint(size, draw) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.scale(size / 256, size / 256);
    draw(ctx);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  function tube(parent, mat, radius, points) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    return mesh(parent, new T.TubeGeometry(curve, 18, radius, 7), mat);
  }
  function lathe(parent, mat, points, n = 48) {
    const profile = points.map(([x,y]) => new T.Vector2(x, y));
    return mesh(parent, new T.LatheGeometry(profile, n), mat);
  }
  function ring(parent, mat, radius, width, height) {
    mesh(parent, new T.TorusGeometry(radius, width, 7, 48), mat, 0, height).rotation.x = Math.PI / 2;
  }
  const shade = paint(96, ctx => {
    const g = ctx.createRadialGradient(128,128,28,128,128,128);
    g.addColorStop(0, '#311e1aa1'); g.addColorStop(.7, '#311e1a25'); g.addColorStop(1, '#311e1a00');
    ctx.fillStyle = g; ctx.fillRect(0,0,256,256);
  });
  for (const [parent, w, d] of [[plant, 1.24, 1.24], [coffee, 1.35, 1.35], [radio, 2.4, 1.35]]) {
    const foot = mesh(parent, new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({
      map: shade, transparent: true, depthWrite: false
    }), 0, .006, 0, false);
    foot.rotation.x = -Math.PI / 2;
    foot.raycast = () => {};
  }

  // Throw the pot on a lathe and cut fine vertical flutes around its belly.
  const clay = ceramic(0xb85c3e, .94);
  const pot = lathe(plant, clay, [[0,.01],[.27,.01],[.30,.035],[.32,.08],[.39,.56],[.394,.59],
    [.415,.61],[.415,.67],[.4,.682],[.366,.682],[.357,.655],[.35,.54],[0,.54]], 128);
  const pos = pot.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    if (pos.getY(i) < .60 && Math.hypot(x,z) > .29) {
      const f = 1 + .025 * Math.cos(32 * Math.atan2(z, x));
      pos.setXYZ(i, x*f, pos.getY(i), z*f);
    }
  }
  pot.geometry.computeVertexNormals();
  ring(plant, ceramic(0xef9f68), .407, .012, .63);
  ring(plant, clay, .309, .017, .043);
  mesh(plant, new T.CylinderGeometry(.36,.35,.065,40), ceramic(0x45372a), 0,.606);
  const pebbles = new T.InstancedMesh(new T.DodecahedronGeometry(1), ceramic(0xa98056), 32);
  const p = new T.Object3D();
  for (let i = 0; i < pebbles.count; i++) {
    const r = .317 * Math.sqrt((i+.5) / pebbles.count), a = i * 2.4;
    p.position.set(r*Math.cos(a), .639, r*Math.sin(a));
    p.scale.set(.021 + .007 * (i%4), .016, .026); p.rotation.y = a;
    p.updateMatrix(); pebbles.setMatrixAt(i, p.matrix);
    pebbles.setColorAt(i, new T.Color([0xffcc8b,0x907066,0xa77c5e][i%3]));
  }
  plant.add(pebbles);
  // Each blade has a bowed midrib, lifted edges and a different twist.
  const leafMap = paint(256, ctx => {
    const g = ctx.createLinearGradient(0,0,256,0);
    ['#b8c7a2', '#f8f6af', '#d0e0bf', '#f5ecac', '#c4d598'].forEach((c,i) => g.addColorStop(i/4,c));
    ctx.fillStyle = g; ctx.fillRect(0,0,256,256);
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffefaeab';
    for (let i = 0; i < 12; i++) for (const sign of [-1,1]) {
      const y = 34 + i*21;
      ctx.beginPath(); ctx.moveTo(128,y); ctx.quadraticCurveTo(128+sign*82,y-11,128+sign*133,y-43); ctx.stroke();
    }
    ctx.strokeStyle = '#fff2af'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(128,260); ctx.lineTo(128,1); ctx.stroke();
  });
  const leafMaterial = new T.MeshStandardMaterial({ vertexColors: true, map: leafMap, roughness: .73, side: T.DoubleSide });
  const foliage = new T.Group(); foliage.position.y = .63; plant.add(foliage);
  const stalk = ceramic(0x59733b), base = new T.Vector3(0,0,0);
  const points = [], shades = [], uvs = [], faces = [];
  const leaves = [
    // Azimuth, stem height, reach, rise, width, colour, lateral twist.
    [2.80,.34,.66,.24,.40,0x3b815d,-.54],[.33,.35,.91,.18,.43,0x6d9e45,.28],
    [1.37,.48,.66,.01,.49,0x388162,-.46],[4.96,.55,.77,.32,.40,0x4c8961,.28],
    [3.60,.78,.81,.35,.52,0x467e40,.4],[6.02,.66,.85,.40,.48,0x468957,-.58],
    [2.20,.69,.77,.39,.45,0x78a83f,-.35],[.77,.91,.55,.46,.49,0x49966c,.47],
    [3.28,1.12,.63,.50,.42,0x569f66,-.24],[5.48,1.12,.42,.61,.35,0x94bc4b,.48]
  ];
  for (const [azimuth, y, reach, rise, breadth, tint, twist] of leaves) {
    const cos = Math.cos(azimuth), sin = Math.sin(azimuth);
    const mid = [cos*.19, y, sin*.19];
    const join = .19 + (reach - .19)/14;
    tube(foliage, stalk, .015, [base.toArray(), [cos*.08,y*.67,sin*.08],mid,
      [cos*join, y + rise/14 + .124*Math.sin(Math.PI/14), sin*join]]);
    const start = points.length / 3, color = new T.Color(tint);
    for (let j = 0; j <= 14; j++) {
      const t = j / 14, bow = Math.sin(Math.PI*t), radius = .19 + (reach - .19)*t;
      const width = Math.pow(bow,.62) * breadth * (.58 - .14*t);
      for (let k = 0; k <= 6; k++) {
        const edge = k/3 - 1, span = edge * width;
        const height = y + rise*t + .124*bow + span*(twist*t+.4*edge);
        points.push(cos*radius - sin*span, height, sin*radius + cos*span);
        const shade = .66 + .31*t + .12*edge, vein = k === 3 ? .16 * (1-.65*t) : 0;
        shades.push(color.r*shade + vein, color.g*shade + vein, color.b*shade);
        uvs.push(k/6,t);
        const a = start + j*7 + k;
        if (j < 14 && k < 6) faces.push(a,a+1,a+7,a+7,a+1,a+8);
      }
    }
  }
  const blades = new T.BufferGeometry();
  for (const [key, values, size] of [['position', points, 3], ['color', shades, 3], ['uv', uvs, 2]]) {
    blades.setAttribute(key, new T.Float32BufferAttribute(values, size));
  }
  blades.setIndex(faces); blades.computeVertexNormals();
  mesh(foliage, blades, leafMaterial);

  // Porcelain saucer, enamel lip and a heart poured into the crema.
  lathe(coffee, cream, [[0,.012],[.28,.012],[.48,.075],[.51,.1],[.50,.113],[.435,.104],[.31,.064],[0,.064]]);
  ring(coffee, orange, .49, .012, .106);
  lathe(coffee, cream, [[0,.064],[.20,.064],[.222,.08],[.23,.14],[.28,.22],[.314,.39],
    [.323,.574],[.321,.61],[.31,.617],[.293,.612],[.29,.53],[0,.53]]);
  ring(coffee, ink, .311, .018, .61);
  ring(coffee, orange, .22, .01, .093);
  coffee.rotation.y = .43;
  tube(coffee, orange, .045, [[.292,.49,0],[.43,.51,0],[.52,.435,0],[.5,.295,0],[.36,.225,0],[.258,.227,0]]);
  const latte = paint(256, ctx => {
    const g = ctx.createRadialGradient(120,132,25,128,128,128);
    for (const [v,c] of [[0,'#ca7135'],[.72,'#ad5321'],[.94,'#e5954d'],[1,'#733019']]) g.addColorStop(v,c);
    ctx.fillStyle = g; ctx.fillRect(0,0,256,256);
    ctx.translate(128,128);
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i%2 ? '#c18244' : '#fff2cb';
      ctx.beginPath(); ctx.moveTo(0,92); ctx.bezierCurveTo(-210,-42,-58,-131,0,-58);
      ctx.bezierCurveTo(58,-131,210,-42,0,92); ctx.fill(); ctx.scale(.858,.85);
    }
  });
  mesh(coffee, new T.CircleGeometry(.294,48), new T.MeshStandardMaterial({ map: latte, roughness: .48 }),
    0,.575,0,false).rotation.x = -Math.PI / 2;
  const steam = [-1,1].map(side => {
    const wisp = tube(coffee,new T.MeshBasicMaterial({color:0xfff8e5, transparent:true, depthWrite:false}),.012,
      [[0,0,0],[side*.058,.16,0],[-side*.026,.31,0],[side*.04,.49,0]]);
    wisp.castShadow = false; wisp.raycast = () => {}; wisp.visible = false;
    return wisp;
  });

  // A portable tape radio, with an inset fabric grille and a mechanical tuner.
  radio.rotation.y = .19;
  function rounded(mat,x,y,z,w,h,d,r,bevel,parent = radio) {
    const rect = new T.Shape(), a = w/2-bevel, b = h/2-bevel;
    rect.moveTo(-a+r,-b); rect.lineTo(a-r,-b); rect.quadraticCurveTo(a,-b,a,-b+r);
    rect.lineTo(a,b-r); rect.quadraticCurveTo(a,b,a-r,b);
    rect.lineTo(-a+r,b); rect.quadraticCurveTo(-a,b,-a,b-r);
    rect.lineTo(-a,-b+r); rect.quadraticCurveTo(-a,-b,-a+r,-b);
    return mesh(parent,new T.ExtrudeGeometry(rect, { depth:d-2*bevel, bevelThickness:bevel,
      bevelSize:bevel, bevelSegments:3, curveSegments:4 }),mat,x,y,z-d/2+bevel);
  }
  rounded(orange,0,.538,-.04,1.74,.978,.69,.093,.054);
  rounded(cream,0,.538,.28,1.71,.947,.14,.09,.022);
  for (const side of [-1,1]) rounded(ink,side*.57,.038,0,.26,.07,.53,.014,.008);
  tube(radio, brass, .025, [[-.55,1,0],[-.55,1.14,0],[-.44,1.17,0],[.44,1.17,0],[.55,1.14,0],[.55,1,0]]);
  rounded(ink,0,1.174,0,.83,.074,.087,.024,.01);
  const grille = paint(512, ctx => {
    ctx.fillStyle = '#372c29'; ctx.fillRect(0,0,256,256);
    for (let i = 0; i <= 256; i+=4) {
      ctx.fillStyle = '#957459'; ctx.fillRect(i,0,1.4,256);
      ctx.fillStyle = '#785039'; ctx.fillRect(0,i,256,1.6);
      ctx.fillStyle = '#c4a479';
      for (let j = i%8; j < 256; j+=8) ctx.fillRect(i,j,2,2);
    }
    const g = ctx.createRadialGradient(128,128,16,128,128,128);
    g.addColorStop(0,'#100c0988'); g.addColorStop(.58,'#100c092a'); g.addColorStop(.82,'#100c0958'); g.addColorStop(1,'#100c0900');
    ctx.fillStyle = g; ctx.fillRect(0,0,256,256);
  });
  const face = (map, x, y, z, w, h) => mesh(radio, new T.PlaneGeometry(w,h),
    new T.MeshStandardMaterial({ map, roughness:.84 }), x,y,z,false);
  rounded(brass,-.393,.536,.355,.776,.79,.04,.036,.009);
  face(grille,-.393,.536,.378,.735,.752);
  const scale = paint(512, ctx => {
    ctx.fillStyle = '#173d40'; ctx.fillRect(0,0,256,256);
    ctx.fillStyle = '#ffe4ae'; ctx.font = 'bold 34px monospace';
    ctx.fillText('FM    102',16,80);
    for (let i=0; i<54; i++) ctx.fillRect(10+i*4.42,104,1.6,i%5 ? 53 : 84);
    ctx.fillStyle = '#f26b39'; ctx.fillRect(159,18,5,219);
  });
  face(scale,.389,.811,.356,.692,.184);
  rounded(ink,.389,.54,.359,.694,.266,.031,.025,.005);
  const spool = paint(128,ctx => {
    ctx.fillStyle = '#c79246'; ctx.fillRect(0,0,256,256);
    ctx.translate(128,128);
    ctx.fillStyle = '#352d2b'; ctx.beginPath(); ctx.arc(0,0,78,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ffecc1';
    for (let i=0; i<5; i++) { ctx.fillRect(-14,54,28,49); ctx.rotate(Math.PI*2/5); }
  });
  const reels = [.23,.55].map(x => mesh(radio,new T.CircleGeometry(.09,24),
    new T.MeshStandardMaterial({map:spool}), x,.54,.379,false));
  for (let i=0; i<3; i++) {
    const x = .16 + .232*i;
    mesh(radio,new T.CylinderGeometry(.087,.096,.077,24),i===2 ? orange : ink,x,.256,.381).rotation.x = Math.PI/2;
    mesh(radio,new T.BoxGeometry(.018,.049,.005),cream,x,.292,.421);
  }
  // The print emerges through the top slot, clear of the neighbouring keyboard.
  const camera = object('photo','Instant camera',[1.08,2.89,.49]);
  camera.rotation.y = .16;
  const body = (...args) => rounded(...args,camera);
  const charcoal = ceramic(0x203035,.49), glass = ceramic(0x101929,.18,.13);
  const contact = mesh(camera,new T.PlaneGeometry(1.72,1.25),
    new T.MeshBasicMaterial({ map:shade, transparent:true, depthWrite:false }),0,.006,0,false);
  contact.rotation.x = -Math.PI/2; contact.raycast = () => {};
  body(charcoal,0,.095,0,1.09,.17,.78,.054,.022);
  body(cream,0,.232,-.016,1.105,.174,.756,.05,.032);
  body(cream,0,.464,-.067,1.072,.512,.641,.053,.042);
  body(ink,0,.19,.365,.865,.042,.016,.012,.004);
  body(charcoal,-.373,.571,.254,.213,.151,.036,.025,.009);
  body(ceramic(0x6d9f9b,.18),-.373,.572,.274,.145,.09,.013,.014,.005);
  body(charcoal,0,.716,-.153,.739,.014,.068,.002,.003);
  for (const [i,tint] of [0xde4930,0xef9030,0xf5c545,0x58a97e,0x4378aa].entries()) {
    const x = .264 + i*.04, stripe = ceramic(tint,.48);
    mesh(camera,new T.BoxGeometry(.04,.409,.006),stripe,x,.47,.256);
    mesh(camera,new T.BoxGeometry(.04,.005,.517),stripe,x,.721,-.057);
  }
  function lens(mat, radius, depth, x, y, z) {
    const part = mesh(camera,new T.CylinderGeometry(radius,radius,depth,32),mat,x,y,z);
    part.rotation.x = Math.PI/2;
  }
  lens(ink,.085,.038,-.37,.37,.263);
  lens(ceramic(0xe13520,.31),.071,.045,-.37,.37,.296);
  lens(charcoal,.217,.091,-.025,.474,.292);
  lens(brass,.183,.015,-.025,.474,.341);
  lens(ink,.167,.053,-.025,.474,.372);
  lens(glass,.124,.01,-.025,.474,.401);
  lens(ceramic(0xa0d6d7,.26),.037,.006,-.074,.519,.408);
  const postcard = paint(256, ctx => {
    ctx.fillStyle = '#fffaf0'; ctx.fillRect(0,0,256,256);
    const g = ctx.createLinearGradient(0,16,0,178);
    g.addColorStop(0,'#558889'); g.addColorStop(1,'#ffb369');
    ctx.fillStyle = g; ctx.fillRect(16,16,224,180);
    ctx.fillStyle = '#fff1ba'; ctx.beginPath(); ctx.arc(170,89,38,0,Math.PI*2); ctx.fill();
    for (const [tint, h, x] of [['#387475',123,81], ['#153746',164,155]]) {
      ctx.fillStyle = tint; ctx.beginPath(); ctx.moveTo(16,196);
      ctx.lineTo(16,h); ctx.lineTo(x,h-42); ctx.lineTo(240,h+18); ctx.lineTo(240,196); ctx.fill();
    }
  });
  const print = mesh(camera,new T.PlaneGeometry(.614,.663),new T.MeshStandardMaterial({ map:postcard }),0,.364,-.15);
  return function update(amounts,time) {
    const reveal = amounts.photo || 0;
    print.visible = reveal > .01;
    print.position.y = .364 + .62*reveal;
    const plantHover = amounts.plant || 0, coffeeHover = amounts.coffee || 0;
    foliage.rotation.z = plantHover * (.075 + .042 * Math.sin(time * 2.4));
    foliage.rotation.y = plantHover * .18;
    steam.forEach((wisp,i) => {
      wisp.visible = coffeeHover > .01;
      if (!wisp.visible) return;
      const phase = (time*.71 + i*.5) % 1;
      wisp.material.opacity = coffeeHover * .69 * Math.sin(Math.PI * phase);
      wisp.position.set((i-.5)*.21,.588 + phase*.42,0);
      wisp.scale.y = .58 + phase*.57;
    });
    if (amounts.signal) for (const reel of reels) reel.rotation.z = -time*3.4;
  };
}

import { buildRoom } from './studio-room.js';
import * as THREE from './vendor/three/three.module.js';

const C = { ink: 0x3f5258, ivory: 0xd8d7c9, blue: 0x8eacb4, dark: 0x263e49, metal: 0xb0b8b4, paper: 0xebe5d4 };
const outlines = new Map();
const rad = THREE.MathUtils.degToRad;

function material(color) {
  const metal = [C.metal, C.ink, 0x7183a1, 0x697b94, 0x3e4e67].includes(color);
  return new THREE.MeshStandardMaterial({ color, roughness: metal ? .32 : .66, metalness: metal ? .42 : .06 });
}
function outlined(geometry, color, parent, position = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material(color));
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  // Geometry objects are shared by identical keys where possible.
  const key = `${geometry.type}:${JSON.stringify(geometry.parameters)}`;
  if (!outlines.has(key)) outlines.set(key, new THREE.EdgesGeometry(geometry, 28));
  const edges = new THREE.LineSegments(outlines.get(key), new THREE.LineBasicMaterial({ color: C.ink, transparent: true, opacity: .17 }));
  mesh.add(edges);
  return mesh;
}
function box(parent, size, position, color = C.ivory) { return outlined(new THREE.BoxGeometry(...size), color, parent, position); }
function cylinder(parent, radius, height, position, color = C.metal) { return outlined(new THREE.CylinderGeometry(radius, radius, height, 24), color, parent, position); }
function rod(parent, start, end, radius = .04, color = C.ink) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
  const mesh = cylinder(parent, radius, a.distanceTo(b), a.clone().add(b).multiplyScalar(.5).toArray(), color);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  return mesh;
}
function cable(parent, points, color = C.ink) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, .023, 6, false), material(color));
  parent.add(mesh);
}
function drawing(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx: canvas.getContext('2d'), texture };
}
function panel(parent, size, position, texture) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ map: texture }));
  mesh.position.set(...position); parent.add(mesh); return mesh;
}

export function ecgValue(phase) {
  const p = ((phase % 1) + 1) % 1;
  const gaussian = (center, width, amplitude) => amplitude * Math.exp(-(((p - center) / width) ** 2));
  return gaussian(.16, .045, .12) + gaussian(.35, .016, -.14) + gaussian(.39, .014, 1)
    + gaussian(.43, .018, -.23) + gaussian(.65, .08, .25);
}

export function drawSignal(ctx, width, height, time, rate = 72, detail = false) {
  ctx.fillStyle = '#152e35'; ctx.fillRect(0, 0, width, height);
  ctx.lineWidth = 1;
  const step = detail ? 24 : 22;
  for (let x = 0; x < width; x += step) {
    ctx.strokeStyle = x % (step * 5) === 0 ? '#345454' : '#244344';
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
  }
  for (let y = 0; y < height; y += step) {
    ctx.strokeStyle = y % (step * 5) === 0 ? '#345454' : '#244344';
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
  }
  ctx.strokeStyle = '#b9dbbd'; ctx.lineWidth = detail ? 2 : 2.6;
  ctx.shadowColor = '#91c99c'; ctx.shadowBlur = 5; ctx.beginPath();
  for (let x = 0; x <= width; x += 1.5) {
    const value = ecgValue(x / width * 4.8 + time * rate / 60);
    const y = height * .63 - value * height * .44;
    if (!x) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke(); ctx.shadowBlur = 0;
}

function earthDrawing() {
  const result = drawing(2048, 1024);
  const { ctx, canvas } = result;
  ctx.fillStyle = '#e2e4d7'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#88967e44'; ctx.lineWidth = 1.2;
  for (let lon = -180; lon <= 180; lon += 30) {
    const x = (lon + 180) / 360 * canvas.width;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = (90 - lat) / 180 * canvas.height;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }
  return result;
}

export async function loadEarth() {
  const map = earthDrawing();
  try {
    const response = await fetch(new URL('../assets/studio/countries.geojson', import.meta.url));
    if (!response.ok) throw new Error(`Map HTTP ${response.status}`);
    const data = await response.json();
    const { ctx } = map;
    ctx.strokeStyle = '#64725f88'; ctx.lineWidth = 1.25;
    for (const [index, feature] of data.features.entries()) {
      ctx.fillStyle = ['#b9c7ac', '#c6d0b9', '#acbea2', '#ccd3be', '#b1c3b2'][index % 5];
      const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
      if (feature.geometry.type !== 'Polygon' && feature.geometry.type !== 'MultiPolygon') continue;
      for (const polygon of polygons) {
        ctx.beginPath();
        for (const ring of polygon) {
          ring.forEach(([lon, lat], index) => {
            const x = (lon + 180) / 360 * 2048, y = (90 - lat) / 180 * 1024;
            if (!index) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          });
          ctx.closePath();
        }
        ctx.fill('evenodd'); ctx.stroke();
      }
    }
    map.texture.needsUpdate = true;
    map.available = true;
  } catch (error) {
    console.warn('Using the coordinate-grid globe because map data is unavailable.', error.message);
    map.available = false;
  }
  return map;
}

function rendererFor(canvas, shadows = false) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

export function createDesk(canvas, earth, onAction, onHover, onLost, onHeight = () => {}, places = {}) {
  const renderer = rendererFor(canvas, true);
  const scene = new THREE.Scene();
  // Use a fixed reference distance for zoom and full-screen camera hand-offs.
  const distance = 17;
  let horizontalSpan = 18.8;
  const camera = new THREE.PerspectiveCamera(33, 1.91, .1, 100);
  camera.position.set(0, 8.7, 16.27); camera.lookAt(0, 3.78, 0);
  const ambient = new THREE.HemisphereLight(0xc5d8ff, 0x866789, 1.58); scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xc2dbff, 2);
  sun.position.set(-4, 12, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  sun.shadow.bias = -.001; sun.shadow.normalBias = .035; scene.add(sun);
  const desk = new THREE.Group(); scene.add(desk);
  const desktop = new THREE.Group(); desk.add(desktop);
  const columns = [], objects = [];
  for (const x of [-4.25, 4.25]) {
    columns.push(box(desk, [.34, 2.6, .38], [x, 1.35, .1], 0x7183a1));
  }
  box(desktop, [8.55, .26, .28], [0, 2.08, -.3], 0x253353);
  function object(action, label, position, parent = desktop) {
    const group = new THREE.Group(); group.position.set(...position);
    group.userData = { action, label }; group.name = action; parent.add(group); objects.push(group); return group;
  }
  const room = buildRoom(THREE, scene, desk, desktop, object, drawing, panel);
  const computer = object('projects', 'Computer / research projects', [0, 2.9, -1.26]);
  box(computer,[1.62,.1,.76],[0,.06,.08],0x3e4e67);
  box(computer,[.37,.68,.23],[0,.44,-.12],0x697b94);
  box(computer,[3.52,2.19,.2],[0,1.54,0],0x0a1221);
  const terminal = drawing(768, 480);
  const computerScreen = panel(computer,[3.36,2.04],[0,1.55,.105],terminal.texture);
  const keyboard = object('keyboard', 'Keyboard / research terminal', [0, 2.93, 1.15]);
  box(keyboard, [2.1, .13, .8], [0, .09, 0], 0x233653).rotation.x = .09;
  // Keycaps share geometry and a single legend texture.
  const keys = drawing(1024, 384);
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(.13,.075,.122), material(0xffffff), 52);
  const legends = ['1234567890-=←','QWERTYUIOP[]∖','ASDFGHJKL;↵  ','ZXCVBNM,./ ↑ '];
  keys.ctx.fillStyle='#effaff'; keys.ctx.font='bold 33px monospace';
  keys.ctx.textAlign='center';
  for (let row=0;row<4;row++) for (let col=0;col<13;col++) {
    const i=row*13+col;
    caps.setMatrixAt(i,new THREE.Matrix4().makeTranslation((col-6)*.148,.19,-.27+row*.15));
    caps.setColorAt(i,new THREE.Color(i===0 ? 0xff8257 : col===12 ? 0x3c85a4 : i<13 ? 0x465777 : 0x243551));
    keys.ctx.fillText(legends[row][col], (col+.5)*1024/13, row*96+60);
  }
  caps.castShadow=true; keyboard.add(caps);
  const legendsPanel=panel(keyboard,[1.924,.6],[0,.231,-.045],keys.texture);
  legendsPanel.material.transparent=true;
  box(keyboard,[.77,.064,.116],[0,.19,.346],0x739eb0);
  cable(desktop, [[.35, 2.92, 1.15], [.7, 2.94, .5], [.6, 2.94, -.6], [-.4, 2.96, -1.05]]);

  keyboard.scale.set(1.29,1,1.27);
  const notebook = object('notes', 'Notebook / research questions', [-2.58, 2.93, 1.04]);
  notebook.rotation.y = -.22;
  box(notebook, [1.17, .13, 1.6], [0, .065, 0], 0x633924);
  box(notebook, [.055,.14,1.61], [-.563, .079,0],0x3e2119);
  box(notebook, [.035,.01,.27], [.25,.077,.85],0xcb4c42);
  box(notebook, [1.14, .087, 1.6], [.028, .065, .016], C.paper);
  const note = drawing(320, 440);
  note.ctx.fillStyle = '#956451'; note.ctx.fillRect(0, 0, 320, 440);
  note.ctx.fillStyle = '#f1ebdb'; note.ctx.font = '18px monospace';
  note.ctx.fillText('FIELD NOTES', 34, 70); note.ctx.fillRect(34, 92, 250, 2);
  note.ctx.font = '32px Georgia'; note.ctx.fillText('Signals.', 34, 169); note.ctx.fillText('Images.', 34, 215); note.ctx.fillText('Ideas.', 34, 261);
  note.ctx.font = '13px monospace'; note.ctx.fillText('XIDONG WU', 34, 384); note.texture.needsUpdate = true;
  panel(notebook, [1.12, 1.54], [0, .135, 0], note.texture).rotation.x = -Math.PI / 2;
  rod(notebook, [.8, .12, -.65], [.8, .12, .6], .034, C.ink);

  const littleGlobe = object('atlas', 'Globe / connected places', [4.66, 2.9, -.39]);
  cylinder(littleGlobe, .38, .1, [0, .05, 0], C.metal);
  rod(littleGlobe, [0, .1, 0], [0, .45, 0], .055, C.ink);
  const globeMount = new THREE.Group(); globeMount.position.set(0, 1.08, 0); globeMount.rotation.z = rad(-23.4); littleGlobe.add(globeMount);
  const smallEarth = new THREE.Mesh(new THREE.SphereGeometry(.65, 48, 32), new THREE.MeshStandardMaterial({ map: earth.texture, roughness: .85 }));
  globeMount.add(smallEarth);
  for (const place of Object.values(places)) {
    const direction = new THREE.Vector3(Math.cos(rad(place.lon)) * Math.cos(rad(place.lat)), Math.sin(rad(place.lat)), -Math.sin(rad(place.lon)) * Math.cos(rad(place.lat)));
    rod(smallEarth, direction.clone().multiplyScalar(.65).toArray(), direction.clone().multiplyScalar(.7).toArray(), .004, C.ink);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(.014, 8, 6), material(place.education ? 0x517984 : 0xb66150)); pin.position.copy(direction).multiplyScalar(.705); smallEarth.add(pin);
  }
  const meridian = new THREE.Mesh(new THREE.TorusGeometry(.73, .018, 8, 80, Math.PI), material(C.ink)); meridian.rotation.z = Math.PI / 2; globeMount.add(meridian);
  rod(globeMount, [0, -.82, 0], [0, .82, 0], .025, C.ink);

  littleGlobe.scale.setScalar(1.28);
  const pcb = object('board', 'Circuit board / embedded AI', [4.63, 2.92, 1.51]); pcb.rotation.y = -.12;
  box(pcb, [1.35, .065, .85], [0, .035, 0], 0x6e9290);
  box(pcb, [.48, .1, .45], [-.12, .115, 0], C.dark);
  for (let i = 0; i < 9; i++) for (const z of [-.29, .29]) box(pcb, [.024, .02, .12], [-.32 + i * .052, .09, z], C.paper);
  for (let i = 0; i < 5; i++) box(pcb, [.1, .14, .13], [.49, .11, -.28 + i * .14], C.metal);

  const traces = drawing(512, 288);
  const track = traces.ctx;
  track.fillStyle='#114851';track.fillRect(0,0,512,288);
  for (let i=0;i<17;i++){
    const x=5+i*28;
    track.strokeStyle=i%3?'#44a68d':'#cdad62';track.lineWidth=3;
    track.beginPath();track.moveTo(x,8);track.lineTo(x,37+i%4*11);track.lineTo(232,145);track.lineTo(x,225-i%5*5);track.lineTo(x,276);track.stroke();
    track.fillStyle='#bccdca';track.fillRect(x-5,8,10,13);track.fillRect(x-5,269,10,13);
  }
  panel(pcb,[1.32,.831],[0,.073,0],traces.texture).rotation.x=-Math.PI/2;
  box(pcb,[.09,.06,.045],[-.53,.1,-.23],0x72ffe3).material.emissive.set(0x57ecbd);
  const envelope = object('letter', 'Envelope / write a little letter', [2.47, 2.94, 1.05]);
  envelope.rotation.y = -.13; envelope.scale.setScalar(1.19);
  box(envelope, [1.45, .035, .93], [0, .025, 0], C.paper);
  const stationery = drawing(600, 380);
  const letterContext = stationery.ctx;
  letterContext.fillStyle = '#eee4d2'; letterContext.fillRect(0, 0, 600, 380);
  letterContext.strokeStyle = '#a58f78'; letterContext.lineWidth = 3;
  letterContext.strokeRect(10, 10, 580, 360);
  letterContext.beginPath(); letterContext.moveTo(10, 10); letterContext.lineTo(300, 245); letterContext.lineTo(590, 10); letterContext.stroke();
  letterContext.beginPath(); letterContext.moveTo(10, 370); letterContext.lineTo(207, 178); letterContext.moveTo(590, 370); letterContext.lineTo(393, 178); letterContext.stroke();
  letterContext.fillStyle = '#b96e4e'; letterContext.beginPath(); letterContext.arc(300, 238, 28, 0, Math.PI * 2); letterContext.fill();
  letterContext.fillStyle = '#f7efdf'; letterContext.font = '23px Georgia'; letterContext.fillText('xw', 284, 246);
  stationery.texture.needsUpdate = true;
  panel(envelope, [1.43, .91], [0, .044, 0], stationery.texture).rotation.x = -Math.PI / 2;

  // The feet and outer sleeves remain on the floor; everything on the top moves together.
  let height = 75, targetHeight = 75, lift = 0, interactionAnimating = false;
  let heightDirection = 0, heightHoldTime = 0;
  const control = new THREE.Group(); control.position.set(.75, 2.55, 2.19); desktop.add(control);
  box(control, [1.9, .38, .15], [0, 0, 0], C.dark);
  function heightButton(action, label, x, width, texture) {
    const group = new THREE.Group(); group.position.x = x; group.userData = { action, label }; control.add(group);
    box(group, [width, .27, .07], [0, 0, .095], action === 'desk-toggle' ? 0x152e35 : C.paper);
    panel(group, [width - .04, .23], [0, 0, .133], texture);
    return group;
  }
  const heightDisplay = drawing(256, 72);
  heightButton('desk-toggle', 'Desk height / sit, stand or stop', -.39, .93, heightDisplay.texture);
  for (const [action, label, x, arrow] of [['desk-down', 'Lower the desk', .31, '↓'], ['desk-up', 'Raise the desk', .7, '↑']]) {
    const icon = drawing(72, 72); icon.ctx.fillStyle = '#ebe5d4'; icon.ctx.fillRect(0, 0, 72, 72);
    icon.ctx.fillStyle = '#263e49'; icon.ctx.font = '48px sans-serif'; icon.ctx.textAlign = 'center'; icon.ctx.fillText(arrow, 36, 53); icon.texture.needsUpdate = true;
    heightButton(action, label, x, .31, icon.texture);
  }
  let displayedHeight;
  function updateHeightDisplay() {
    const text = height.toFixed(1);
    if (text === displayedHeight) return;
    displayedHeight = text;
    heightDisplay.ctx.fillStyle = '#152e35'; heightDisplay.ctx.fillRect(0, 0, 256, 72);
    heightDisplay.ctx.fillStyle = '#c5d9a1'; heightDisplay.ctx.font = 'bold 45px monospace'; heightDisplay.ctx.textAlign = 'center';
    heightDisplay.ctx.fillText(text, 128, 53); heightDisplay.texture.needsUpdate = true;
  }
  updateHeightDisplay();
  function applyHeight() {
    lift = (height - 75) * .032;
    desktop.position.y = lift;
    for (const column of columns) { column.scale.y = (2.6 + lift) / 2.6; column.position.y = 1.35 + lift / 2; }
    onHeight(height, targetHeight); updateHeightDisplay();
  }
  function advanceHeightHold() {
    if (!heightDirection) return;
    const now = performance.now(), delta = Math.min((now - heightHoldTime) / 1000, .1);
    heightHoldTime = now;
    height = THREE.MathUtils.clamp(height + heightDirection * delta * 18, 75, 115);
    targetHeight = height;
    if (height === 75 || height === 115) heightDirection = 0;
    applyHeight();
  }
  const profiles = { bay: [0,0,0,0], projects: [.08, 0, 0, -.025], pathology: [.13, 0, .08, .02], ehr: [.13, 0, -.08, -.02], atlas: [.09, 0, .09, 0],
    notes: [.13, 0, .06, -.025], keyboard: [.09, -.045, .025, 0], letter: [.15, -.07, -.04, 0], spatial: [.04, 0, .04, 0], archive: [0,0,0,0], library: [0,0,0,0], board: [.1, 0, -.04, 0] };
  const reactions = objects.map(group => {
    const edges = [], materials = [];
    group.traverse(node => { if (node.isLineSegments) edges.push(node.material); if (node.isMesh && node.material.emissive) materials.push(node.material); });
    return { group, position: group.position.clone(), rotation: group.rotation.clone(), amount: 0, edges, materials };
  });

  let terminalMessage = 'MEDICAL WORLD MODELS', lastPaint = -1;
  const hoverAmounts = {};
  // A rotating constellation on the main monitor. Draw at a lower frequency
  // than the scene to avoid uploading an unchanged texture on every frame.
  function updateTerminal(time) {
    const tick = Math.floor(time * 12);
    if (tick === lastPaint) return;
    lastPaint = tick;
    const { ctx } = terminal;
    const bg = ctx.createRadialGradient(395,220,20,395,220,395);
    bg.addColorStop(0,'#282861'); bg.addColorStop(1,'#050f21');
    ctx.fillStyle=bg;ctx.fillRect(0,0,768,480);
    ctx.fillStyle='#74f7ff'; ctx.font='bold 22px monospace';ctx.fillText('XW  /  RESEARCH',28,40);
    ctx.fillText('02',703,40);
    for(let i=0;i<7;i++){
      ctx.beginPath();ctx.ellipse(384,228,244-i*7,91+i*4,time*.11+i*.46,0,Math.PI*2);
      ctx.strokeStyle=i%2?'#cf93ff55':'#58eeff61';ctx.lineWidth=1.6;ctx.stroke();
    }
    for(let i=0;i<1200;i++){
      const a=i*2.4+time*.38, y=2*i/1200-1, r=Math.sqrt(1-y*y)*(136+16*Math.sin(4*a+6*y+time));
      const z=Math.sin(a), sz=1.4+(z+1)*1.45;
      ctx.fillStyle=z<-.1?'#769bf891':y>.23?'#f3aeff':'#87fffa';
      ctx.fillRect(384+Math.cos(a)*r,228+y*146+z*8,sz,sz);
    }
    ctx.fillStyle='#d1faff';ctx.textAlign='center';ctx.font='bold 25px monospace';
    ctx.fillText(terminalMessage,384,448,720);ctx.textAlign='left';
    terminal.texture.needsUpdate=true;
  }
  updateTerminal(0);
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  const surfaces = [];
  // Decorative LineSegments have a world-space picking tolerance much wider
  // than their drawn edges. Pick only visible mesh surfaces, including the
  // noninteractive desktop/supports, so neither outlines nor hidden objects steal hits.
  desk.traverse(node => { if (node.isMesh && !node.userData.skipPick) surfaces.push(node); });
  let hovered = null, focused = null;
  function pick(event) {
    if (portalRect) return null;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    scene.updateMatrixWorld(true);
    const hits = raycaster.intersectObjects(surfaces, false);
    if (!hits.length) return null;
    let object = hits[0].object;
    while (object && !object.userData.action) object = object.parent;
    return object;
  }
  let pressed = null;
  let cameraFlight = null, portalRect = null, homeView = null, cameraFocus = null;
  let view = 'room';
  const benchPosition = camera.position.clone(), benchQuaternion = camera.quaternion.clone();
  function cameraPose(position, target, up, zoom) {
    const sample = new THREE.PerspectiveCamera(); sample.position.copy(position); sample.up.copy(up); sample.lookAt(target);
    return { position, quaternion: sample.quaternion.clone(), up, zoom };
  }
  function flyCamera(to, immediate = false, duration = 950) {
    cameraFlight?.resolve(false); cameraFlight = null;
    if (immediate) { camera.position.copy(to.position); camera.quaternion.copy(to.quaternion); camera.up.copy(to.up); camera.zoom = to.zoom; camera.updateProjectionMatrix(); renderer.render(scene, camera); return Promise.resolve(true); }
    return new Promise(resolve => {
      cameraFlight = { from: { position: camera.position.clone(), quaternion: camera.quaternion.clone(), zoom: camera.zoom }, to, start: performance.now(), duration, resolve };
    });
  }
  function advanceCamera() {
    if (!cameraFlight) return;
    const flight = cameraFlight, progress = Math.min(1, (performance.now() - flight.start) / flight.duration);
    const ease = progress < .5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
    camera.position.lerpVectors(flight.from.position, flight.to.position, ease);
    camera.quaternion.slerpQuaternions(flight.from.quaternion, flight.to.quaternion, ease);
    camera.zoom = THREE.MathUtils.lerp(flight.from.zoom, flight.to.zoom, ease);
    // Approach the glass above the standing desk, then lower the camera.
    // Match the field of view to our distance from the window during the turn.
    const enteringBay = flight.to.position.z < -1.5;
    if (enteringBay || flight.from.position.z < -1.5) {
      const start = enteringBay ? flight.from : flight.to;
      const end = enteringBay ? flight.to : flight.from;
      const t = enteringBay ? ease : 1-ease;
      const glide = 1-(1-t)**3;
      camera.position.lerpVectors(start.position,end.position,glide);
      // The top of the monitor is at y=5.54 plus the desk lift.
      const rise = THREE.MathUtils.smoothstep(t,0,.52);
      const descend = THREE.MathUtils.smoothstep(t,.65,1);
      const clearance = 5.92 + lift;
      camera.position.y = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(start.position.y,clearance,rise),end.position.y,descend);
      const target = new THREE.Vector3(0,5.08,-3.95);
      const aim = new THREE.Quaternion().setFromRotationMatrix(
        new THREE.Matrix4().lookAt(camera.position,target,new THREE.Vector3(0,1,0)));
      camera.quaternion.slerp(aim,Math.min(1,t*3));
      const width = THREE.MathUtils.lerp(start.position.distanceTo(target)/start.zoom,
        end.position.distanceTo(target)/end.zoom,t);
      camera.zoom = camera.position.distanceTo(target)/width;
    }
    camera.updateProjectionMatrix();
    if (progress === 1) { camera.up.copy(flight.to.up); cameraFlight = null; flight.resolve(true); }
  }
  function framingZoom(width, height) { return horizontalSpan / Math.max(width, height * canvas.clientWidth / canvas.clientHeight); }
  // Framing is independent of desk height. A closer view tracks its own pose
  // so leaving a full-screen panel takes you back to the same part of the room.
  function roomPose() {
    if (view === 'room') return { position: benchPosition, quaternion: benchQuaternion, up: new THREE.Vector3(0,1,0), zoom: 1 };
    if (view === 'bay') return cameraPose(new THREE.Vector3(0,5.08,-1.62),new THREE.Vector3(0,5.08,-3.95),
      new THREE.Vector3(0,1,0),framingZoom(88.5,46.2));
    const side = view === 'shelves' ? -1 : view === 'cabinet' ? 1 : 0;
    const target = new THREE.Vector3(side*4.31, side ? 3.92 : 4.07, side ? -1.3 : 0);
    const position = target.clone().add(new THREE.Vector3(-side*4.9, side ? 4.3 : 8.2, side ? 13.9 : 14.9));
    return cameraPose(position, target, new THREE.Vector3(0,1,0), side ? framingZoom(10.2,7.6) : framingZoom(12.6,6.68));
  }
  function homePose() {
    const rect = canvas.getBoundingClientRect(), original = portalRect;
    const pose = original.pose;
    const pixels = original.width / original.span, right = new THREE.Vector3(1, 0, 0).applyQuaternion(pose.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(pose.quaternion);
    const shift = right.multiplyScalar((rect.left + rect.width / 2 - original.left - original.width / 2) / pixels)
      .add(up.multiplyScalar((original.top + original.height / 2 - rect.top - rect.height / 2) / pixels));
    return { position: pose.position.clone().add(shift), quaternion: pose.quaternion.clone(), up: new THREE.Vector3(0, 1, 0), zoom: horizontalSpan / (rect.width / pixels) };
  }
  function screenRect() {
    scene.updateMatrixWorld(true); const rect = canvas.getBoundingClientRect();
    const corners = [[-1.68, -1.02, 0], [1.68, 1.02, 0]].map(p => computerScreen.localToWorld(new THREE.Vector3(...p)).project(camera));
    return { x: rect.left + (corners[0].x + 1) * rect.width / 2, y: rect.top + (1 - corners[1].y) * rect.height / 2,
      width: (corners[1].x - corners[0].x) * rect.width / 2, height: (corners[1].y - corners[0].y) * rect.height / 2 };
  }
  const isHeightArrow = group => ['desk-up', 'desk-down'].includes(group?.userData.action);
  function cancelPress() {
    const heldHeight = isHeightArrow(pressed?.[2]);
    pressed = null;
    if (heldHeight) onAction('desk-stop');
  }
  canvas.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    focused = null;
    hovered = isHeightArrow(pressed?.[2]) ? pressed[2] : pick(event); canvas.style.cursor = hovered ? 'pointer' : '';
    onHover(hovered?.userData.label, event, hovered?.userData.action);
  });
  canvas.addEventListener('pointerleave', () => { hovered = null; canvas.style.cursor = ''; onHover(null); });
  canvas.addEventListener('pointercancel', () => { cancelPress(); hovered = null; canvas.style.cursor = ''; onHover(null); });
  canvas.addEventListener('lostpointercapture', cancelPress);
  window.addEventListener('blur', cancelPress);
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    pressed = [event.clientX, event.clientY, pick(event)];
    if (isHeightArrow(pressed[2])) {
      event.preventDefault(); canvas.setPointerCapture(event.pointerId);
      onAction(pressed[2].userData.action);
    }
  });
  canvas.addEventListener('pointerup', event => {
    if (isHeightArrow(pressed?.[2])) {
      cancelPress();
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      return;
    }
    if (pressed && Math.hypot(event.clientX - pressed[0], event.clientY - pressed[1]) < 10 && pressed[2] === pick(event)) {
      const action = pressed[2]?.userData.action;
      if (action) onAction(action);
    }
    pressed = null;
  });
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    // Fit the full height range once per viewport. Height changes never move or zoom the camera.
    horizontalSpan = Math.max(18.8, aspect * 9.82);
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(horizontalSpan / (2 * aspect * distance)));
    camera.updateProjectionMatrix();
    if (!portalRect) {
      const pose = roomPose();
      if (cameraFlight) cameraFlight.to = pose;
      else { camera.position.copy(pose.position); camera.quaternion.copy(pose.quaternion); camera.zoom = pose.zoom; }
    }
    if (portalRect && cameraFocus && !cameraFlight) camera.zoom = framingZoom(...({ projects: [3.96, 2.75], atlas: [2.85, 2.95], letter: [3.2, 3] }[cameraFocus]));
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  new ResizeObserver(resize).observe(canvas); resize();
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); onLost(); });
  return {
    render(time, delta = 1 / 30, reduced = false) {
      interactionAnimating = false;
      advanceCamera();
      advanceHeightHold();
      const difference = targetHeight - height;
      if (difference) {
        height = reduced || Math.abs(difference) <= delta * 25 ? targetHeight : height + Math.sign(difference) * delta * 25;
        applyHeight();
      }
      for (const reaction of reactions) {
        const active = hovered === reaction.group || focused === reaction.group.userData.action;
        const target = active ? 1 : 0;
        reaction.amount = reduced ? target : THREE.MathUtils.damp(reaction.amount, target, 16, delta);
        if (Math.abs(reaction.amount - target) < .001) reaction.amount = target;
        else interactionAnimating = true;
        const amount = reduced ? 0 : reaction.amount, profile = profiles[reaction.group.userData.action];
        hoverAmounts[reaction.group.userData.action] = amount;
        reaction.group.position.y = reaction.position.y + profile[0] * amount;
        reaction.group.rotation.set(reaction.rotation.x + profile[1] * amount, reaction.rotation.y + profile[2] * amount, reaction.rotation.z + profile[3] * amount);
        for (const edge of reaction.edges) { edge.opacity = .17 + reaction.amount * .48; edge.color.set(active ? 0x527f90 : C.ink); }
        for (const material of reaction.materials) { material.emissive.set(0x74bccc); material.emissiveIntensity = reaction.amount * .22; }
      }
      smallEarth.rotation.y = -1.8 + time * .07;
      updateTerminal(time); room.update(time, hoverAmounts);
      renderer.render(scene, camera);
    },
    get height() { return height; },
    getGlobeBounds() {
      scene.updateMatrixWorld(true);
      const point = smallEarth.getWorldPosition(new THREE.Vector3()).project(camera), rect = canvas.getBoundingClientRect();
      const depth = -smallEarth.getWorldPosition(new THREE.Vector3()).applyMatrix4(camera.matrixWorldInverse).z;
      const radius = .65 * 1.28 * camera.zoom * distance / (horizontalSpan * depth) * rect.width;
      return { x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2, size: radius * 2 };
    },
    get targetHeight() { return targetHeight; },
    get isAnimating() { return Boolean(cameraFlight || heightDirection) || height !== targetHeight || interactionAnimating; },
    get isCameraAnimating() { return Boolean(cameraFlight); },
    getScreenRect: screenRect,
    setView(name, reduced) { view = name; flyCamera(roomPose(), reduced, 830); },
    beginPortal() {
      const { left, top, width, height } = canvas.getBoundingClientRect();
      portalRect = { left, top, width, height, span: horizontalSpan / camera.zoom,
        pose: { position: camera.position.clone(), quaternion: camera.quaternion.clone() } };
    },
    matchPortal() { resize(); homeView = homePose(); return flyCamera(homeView, true); },
    focusObject(action, immediate = false) {
      cameraFocus = action; scene.updateMatrixWorld(true);
      const up = new THREE.Vector3(0, 1, 0); let target, position;
      if (action === 'projects') { target = computerScreen.getWorldPosition(new THREE.Vector3()); position = target.clone().add(new THREE.Vector3(0, 0, distance)); }
      else if (action === 'atlas') { target = smallEarth.getWorldPosition(new THREE.Vector3()); position = target.clone().add(new THREE.Vector3(0, .45, distance)); }
      else { target = envelope.getWorldPosition(new THREE.Vector3()); position = target.clone().add(new THREE.Vector3(0, distance, .02)); up.set(0, 0, -1); }
      return flyCamera(cameraPose(position, target, up, framingZoom(...({ projects: [3.96, 2.75], atlas: [2.85, 2.95], letter: [3.2, 3] }[action]))), immediate);
    },
    returnToBench(immediate = false) { cameraFocus = null; return flyCamera(homeView || roomPose(), immediate, 850); },
    endPortal() { cameraFocus = null; portalRect = null; homeView = null; cameraFlight?.resolve(false); cameraFlight = null; camera.up.set(0, 1, 0); resize(); },
    playEntrance(immediate = false) {
      if (!immediate) { camera.position.set(0, 5.9, 12); camera.lookAt(0, 5.55, -3); camera.zoom = 1.77; }
      return flyCamera(roomPose(), immediate, 1400);
    },
    startHeight(direction) {
      heightDirection = Math.sign(direction); heightHoldTime = performance.now(); targetHeight = height;
      onHeight(height, targetHeight);
    },
    stopHeight() { advanceHeightHold(); heightDirection = 0; targetHeight = height; onHeight(height, targetHeight); },
    setHeight(value, immediate = false) {
      heightDirection = 0;
      targetHeight = THREE.MathUtils.clamp(value, 75, 115);
      if (immediate) { height = targetHeight; applyHeight(); }
      else onHeight(height, targetHeight);
    },
    setHover(action) { focused = action; },
    clearHover() { hovered = null; focused = null; canvas.style.cursor = ''; onHover(null); },
    setTerminal(text) { terminalMessage = text.replace(/[\r\n\t]/g, ' ').slice(0, 58); lastPaint = -1; },
    setTheme(dark) {
      ambient.intensity = dark ? 1.06 : 1.58; sun.intensity = dark ? 1.36 : 2.05;
      room.setTheme(dark); renderer.render(scene, camera);
    },
    restore() { resize(); },
  };
}

export { createAtlas } from './travel-globe.js';

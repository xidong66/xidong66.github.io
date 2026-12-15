import { buildMiniatures } from './desk-models.js';
import { makeButterflies } from './desk-origami.js';
import * as THREE from './vendor/three/three.module.js';

const C = { ink: 0x3f5258, ivory: 0xd8d7c9, dark: 0x263e49, paper: 0xebe5d4 };
const outlines = new Map();

function material(color) { return new THREE.MeshStandardMaterial({ color, roughness: .78 }); }
function outlined(geometry, color, parent, position = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material(color));
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  // Geometry objects are shared by identical keys where possible.
  const key = `${geometry.type}:${JSON.stringify(geometry.parameters)}`;
  if (!outlines.has(key)) outlines.set(key, new THREE.EdgesGeometry(geometry, 28));
  const edges = new THREE.LineSegments(outlines.get(key), new THREE.LineBasicMaterial({ color: C.ink, transparent: true, opacity: .4 }));
  mesh.add(edges);
  return mesh;
}
function box(parent, size, position, color = C.ivory) { return outlined(new THREE.BoxGeometry(...size), color, parent, position); }
function cylinder(parent, radius, height, position, color = 0xb0b8b4) { return outlined(new THREE.CylinderGeometry(radius, radius, height, 24), color, parent, position); }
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
  ctx.fillStyle = '#fff3d5'; ctx.fillRect(0, 0, width, height);
  ctx.lineWidth = 1;
  const step = detail ? 24 : 22;
  for (let x = 0; x < width; x += step) {
    ctx.strokeStyle = x % (step * 5) === 0 ? '#d5af89' : '#f1d8ac';
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
  }
  for (let y = 0; y < height; y += step) {
    ctx.strokeStyle = y % (step * 5) === 0 ? '#d5af89' : '#f1d8ac';
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
  }
  ctx.strokeStyle = '#173d40'; ctx.lineWidth = detail ? 2 : 2.6;
   ctx.beginPath();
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
  ctx.fillStyle = '#447d84'; ctx.fillRect(0, 0, canvas.width, canvas.height);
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
      ctx.fillStyle = ['#ffc989', '#eed29c', '#d6d4a6', '#ecd695', '#f3ddbc'][index % 5];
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

export function createDesk(canvas, earth, onAction, onHover, onLost, onHeight = () => {}, places = {}, onSpread = () => {}, onLayout = () => {}) {
  const T=THREE;
  const renderer = rendererFor(canvas, true);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-7, 7, 5, -5, .1, 100);
  camera.position.set(11, 9, 13); camera.lookAt(0, 2.7, 0);
  const ambient = new THREE.HemisphereLight(0xfff7e5, 0xb2bfc3, 2.26); scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffedd4, 2.15);
  sun.position.set(-6, 11, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  sun.shadow.bias = -.001; sun.shadow.normalBias = .035; scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .12 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.position.y = .03; scene.add(floor);
  const desk = new THREE.Group(); scene.add(desk);
  const desktop = new THREE.Group(); desk.add(desktop);
  const columns = [], objects = [];
  const items = new T.Group(); desktop.add(items);
  function object(action,label,position) {
    const group = new T.Group(); group.position.set(...position);
    group.userData = { action,label }; group.name=action; items.add(group); objects.push(group); return group;
  }
  const model = buildMiniatures(T, { desk, desktop, columns, object, earth, places, drawing, panel, rod, cable });
  const { smallEarth,terminal,computerScreen,envelope } = model;
  const butterflies = makeButterflies(T,items);
  // The furniture folds independently of the objects when the desk opens.
  const base = new T.Group(); desk.add(base);
  for (const node of [...desk.children]) if (node !== desktop && node !== base) base.add(node);
  const top = new T.Group(); desktop.add(top);
  for (const node of [...desktop.children]) if (node !== items && node !== top) top.add(node);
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
    lift = (height - 75) * .026;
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
  top.add(control);
  let terminalMessage = '', lastMessage;
  function updateTerminal() {
    if (terminalMessage === lastMessage) return;
    lastMessage = terminalMessage;
    const { ctx } = terminal;
    const g=ctx.createRadialGradient(380,220,20,380,220,465);
    g.addColorStop(0,'#2f5c53');g.addColorStop(1,'#112a2e');
    ctx.fillStyle=g;ctx.fillRect(0,0,800,515);
    ctx.fillStyle='#e6f6d0';ctx.font='italic 160px Georgia';ctx.fillText('hello',146,308);
    ctx.fillStyle='#ffc77a';ctx.beginPath();ctx.arc(524,293,14,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#bfe1cb';ctx.font='25px monospace';
    ctx.fillText(terminalMessage||'XW  /  RESEARCH STUDIO',153,396,540);
    ctx.fillStyle='#0419251c';for(let y=0;y<515;y+=5)ctx.fillRect(0,y,800,2);
    terminal.texture.needsUpdate=true;
  }
  updateTerminal();

  const {lerp, smoothstep, clamp, damp} = T.MathUtils;
  const order = ['atlas','projects','signal','plant','notes','keyboard','photo','letter','coffee'];
  const tilts = {notes:1.28, keyboard:1.12,letter:1.23,coffee:.36};
  const reactions = order.map(action => {
    const group=objects.find(m=>m.name===action);
    const center=new T.Box3().setFromObject(group).getCenter(new T.Vector3()).sub(group.position);
    return {group,action,center,origin:group.position.clone(),rotation:group.rotation.clone(),amount:0};
  });
  let azimuth=.48;
  const viewUp = new T.Vector3(), viewRight = new T.Vector3(), flightPoint = new T.Vector3();
  // Keep the wings clear of the header, even after turning or raising the desk.
  function fitFlight(point) {
    const ceiling = camera.top * (isTall() ? .575 : .79) - .09;
    flightPoint.copy(point).sub(benchPosition);
    flightPoint.y += lift;
    const over = flightPoint.dot(viewUp) - ceiling;
    if (over > 0) point.y -= over / viewUp.y;
    // Keep the leftmost glide beside the headline across desktop aspect ratios.
    if (!isTall()) {
      const y = Math.min(ceiling, flightPoint.dot(viewUp)) / camera.top;
      const avoid = smoothstep(y, -.09, .17) * (1 - smoothstep(y, .44, .69));
      const margin = camera.right * lerp(-.91, -.385, avoid);
      const shift = margin - flightPoint.dot(viewRight);
      if (shift > 0) point.addScaledVector(viewRight, shift);
    }
  }
  let spread=0, goal=0, opening=null, paper=0, release=false;
  const amounts={}, axis=new T.Vector3(), middle=new T.Vector3();
  const target=new T.Vector3(0,2.65,0);
  let width=1, heightPx=1;
  const isTall=()=>width/heightPx<=1.1;
  const sceneWidth=()=>isTall()
    ? Math.max(10.43,(width/heightPx)*12.25)
    : Math.max(14.4,(width/heightPx)*8.95);
  const setOrigin=()=>{
    const left = !isTall() ? -.077*sceneWidth() : 0;
    // Shallower side views keep the far edge and the plant inside the frame.
    // These are functions of azimuth only, never of the lift controls.
    const side = Math.max(smoothstep(-Math.sin(azimuth), 0, .9), smoothstep(Math.sin(azimuth), .49, .96));
    const pitch = .49 - side * .255;
    target.set(0,2.74,0);
    benchPosition.set(Math.sin(azimuth)*Math.cos(pitch), Math.sin(pitch), Math.cos(azimuth)*Math.cos(pitch)).multiplyScalar(19).add(target);
    const rotation=cameraPose(benchPosition,target,new T.Vector3(0,1,0),1);
    benchQuaternion.copy(rotation.quaternion);
    viewUp.set(0,1,0).applyQuaternion(benchQuaternion);
    viewRight.set(1,0,0).applyQuaternion(benchQuaternion);
    const offset = isTall() ? .43 + .56 * smoothstep(width/heightPx,.64,.87) : .08 + side * .245;
    benchPosition.add(new T.Vector3(left,offset,0).applyQuaternion(benchQuaternion));
  };
  // The same projected slots position the models, their captions and touch targets.
  function layoutCollection(){
    const tall=isTall(), cols=tall?3:5;
    const fullWidth=sceneWidth(), fullHeight=fullWidth*heightPx/width;
    const gap=Math.min(fullWidth*(tall?.294:.169),fullHeight*(tall?.246:.39));
    const stride=gap*(width/heightPx<.65?1.32:tall?1.09:1.06);
    const px=width/fullWidth;
    for(const [i,r] of reactions.entries()){
      const row=Math.floor(i/cols), count=Math.min(cols,order.length-row*cols);
      const x=gap*(i%cols-(count-1)*.5);
      const y=((tall?1:.5)-row)*stride+gap*.065;
      r.slot={x,y,gap,stride};
      onLayout(r.action,width/2+x*px,heightPx/2+(gap*.465-y)*px,gap*px);
    }
  }
  function arrange(time,delta,reduced) {
    // Entry starts edge-on, opens the slab, then sets each object upright.
    let reveal=1;
    if(opening) {
      reveal=clamp((performance.now()-opening.start)/1680,0,1);
      if(reveal===1 || reduced) { reveal=1;finishEntry(); }
      else interactionAnimating=true;
    }
    if (!portalRect) {
      if (spread !== goal) {
        const gap=goal-spread;
        spread = reduced || Math.abs(gap)<.001 ? goal : damp(spread,goal,7.6,delta);
        interactionAnimating=true;
      }
      if(paper!==Number(release)){
        paper=reduced?Number(release):clamp(paper+(release?1:-1)*delta/3.85,0,1);
        interactionAnimating=true;
      }
      const liftOff = 1-smoothstep(reveal,0,.73);
      camera.position.copy(benchPosition);
      camera.quaternion.copy(benchQuaternion);
      camera.zoom = 1-.19*liftOff;
      if (liftOff) {
        const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),liftOff*.59);
        camera.position.sub(target).applyQuaternion(turn).add(target);
        camera.quaternion.premultiply(turn);
      }
      camera.updateProjectionMatrix();
    }
    const tuck = smoothstep(spread,.04,.89);
    base.scale.y=Math.max(.0001,(1-tuck)*smoothstep(reveal,0,.39));
    base.visible = top.visible = tuck<.999;
    top.scale.x=1-smoothstep(tuck,.28,1);
    base.scale.x=top.scale.x;
    top.position.y=-(2.89+lift)*tuck-2.34*(1-smoothstep(reveal,0,.39));
    // Fold the worktop about its own centre rather than the world origin.
    const folded=(1-smoothstep(reveal,.01,.47))*.5;
    top.rotation.x=folded;
    top.position.z=-Math.sin(folded)*2.8;
    top.scale.z=1-tuck*.99;
    floor.visible=spread<.9;
    floor.material.opacity=(1-tuck)*.045;
    const screenSize = Math.min(1.15,reactions[0].slot.gap/2.86);
    const facing=benchQuaternion;
    for(const [i,r] of reactions.entries()) {
      const { group,action,origin,rotation,center }=r;
      const active = !portalRect && (hovered===group || focused===action);
      r.amount = reduced ? 0 : damp(r.amount,active?1:0,14,delta);
      if(Math.abs(r.amount-Number(active))<.001)r.amount=Number(active);
      else if(!reduced)interactionAnimating=true;
      const hover=amounts[action]=r.amount;
      const f=smoothstep(spread,(i%4)*.027,.81+i*.019);
      const start=.235+i*.047;
      const enter=smoothstep(reveal,start,start+.346);
      const arc=Math.sin(enter*Math.PI);
      const size = screenSize*({coffee:1.34,photo:1.34,letter:1.2,plant:.91,signal:1.1}[action]||1);
      group.scale.setScalar(lerp(1,size,f)*Math.max(.001,enter)*(1+.04*hover));
      group.visible=enter>.001;
      group.rotation.copy(rotation);
      group.rotation.x+=arc*.81;
      group.rotation.y+=.1*hover*(i%2?1:-1);
      group.position.copy(origin);
      group.position.y += .49*arc;
      if (f>0) {
        const {x,y}=r.slot;
        const face=facing.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(
          tilts[action]||.16,i%2?.18:-.17,(i%3-1)*.075)));
        group.quaternion.slerp(face,f);
        middle.copy(center).multiplyScalar(size).applyQuaternion(face);
        axis.set(x,y,-17).applyQuaternion(facing).add(benchPosition).sub(middle);
        axis.y-=lift;
        group.position.lerp(axis,f);
        group.position.y+=Math.sin(f*Math.PI)*(.9+i%3*.33);
      }
      group.position.y+=hover*(action==='plant'?.035:.17);
    }
    butterflies(paper*(1-tuck), fitFlight);
    model.update(amounts,time,tuck);
    if(!reduced && (amounts.coffee || amounts.keyboard || amounts.signal || amounts.plant)) interactionAnimating=true;
    updateTerminal();
  }
  function finishEntry() {
    const entry=opening;opening=null;entry?.resolve(true);
  }
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  const surfaces = [];
  // Decorative LineSegments have a world-space picking tolerance much wider
  // than their drawn edges. Pick only visible mesh surfaces, including the
  // noninteractive desktop/supports, so neither outlines nor hidden objects steal hits.
  desk.traverse(node => { if (node.isMesh) surfaces.push(node); });
  let hovered = null, focused = null;
  function pick(event) {
    if (portalRect || opening || !width || !heightPx) return null;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    if (spread > .93) {
      const x=pointer.x*camera.right, y=pointer.y*camera.top;
      return reactions.find(({slot:s})=>Math.abs(x-s.x)<s.gap*.49 &&
        Math.abs(y-s.y+s.gap*.095)<s.stride*.495)?.group || null;
    }
    raycaster.setFromCamera(pointer, camera);
    scene.updateMatrixWorld(true);
    const hits = raycaster.intersectObjects(surfaces, false).filter(({object})=>{
      for(let p=object;p;p=p.parent)if(!p.visible)return false;
      return true;
    });
    if (!hits.length) return null;
    let object = hits[0].object;
    while (object && !object.userData.action) object = object.parent;
    return object;
  }
  let pressed = null;
  let cameraFlight = null, portalRect = null, homeView = null, cameraFocus = null;
  const benchPosition = camera.position.clone(), benchQuaternion = camera.quaternion.clone();
  function cameraPose(position, target, up, zoom) {
    const sample = new THREE.OrthographicCamera(); sample.position.copy(position); sample.up.copy(up); sample.lookAt(target);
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
    camera.zoom = THREE.MathUtils.lerp(flight.from.zoom, flight.to.zoom, ease); camera.updateProjectionMatrix();
    if (progress === 1) { camera.up.copy(flight.to.up); cameraFlight = null; flight.resolve(true); }
  }
  function framingZoom(width, height) { return (camera.right - camera.left) / Math.max(width, height * canvas.clientWidth / canvas.clientHeight); }
  function homePose() {
    const rect = canvas.getBoundingClientRect(), original = portalRect;
    const pixels = original.width / original.span, right = new THREE.Vector3(1, 0, 0).applyQuaternion(benchQuaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(benchQuaternion);
    const shift = right.multiplyScalar((rect.left + rect.width / 2 - original.left - original.width / 2) / pixels)
      .add(up.multiplyScalar((original.top + original.height / 2 - rect.top - rect.height / 2) / pixels));
    return { position: benchPosition.clone().add(shift), quaternion: benchQuaternion.clone(), up: new THREE.Vector3(0, 1, 0), zoom: (camera.right - camera.left) / (rect.width / pixels) };
  }
  function screenRect() {
    scene.updateMatrixWorld(true); const rect = canvas.getBoundingClientRect();
    const corners = [[-.86, -.555, 0], [.86, .555, 0]].map(p => computerScreen.localToWorld(new THREE.Vector3(...p)).project(camera));
    return { x: rect.left + (corners[0].x + 1) * rect.width / 2, y: rect.top + (1 - corners[1].y) * rect.height / 2,
      width: (corners[1].x - corners[0].x) * rect.width / 2, height: (corners[1].y - corners[0].y) * rect.height / 2 };
  }
  // Horizontal movement rotates the model. An upward pull fans out its contents.
  const expand = value => {
    goal=clamp(value,0,1);
    onSpread(goal);
    onHover(null);
  };
  const isHeightArrow = group => ['desk-up','desk-down'].includes(group?.userData.action);
  function cancelPress(){
    if(isHeightArrow(pressed?.hit))onAction('desk-stop');
    if(pressed?.axis==='y') expand(goal>.5?1:0);
    pressed=null;
  }
  canvas.addEventListener('pointermove', event=>{
    if(portalRect)return;
    focused=null;
    if(pressed){
      if(pressed.id!==event.pointerId||isHeightArrow(pressed.hit))return;
      const dx=event.clientX-pressed.x,dy=event.clientY-pressed.y;
      if(!pressed.axis&&Math.hypot(dx,dy)>6)pressed.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
      if(!pressed.axis)return;
      hovered=null;canvas.style.cursor='grabbing';
      if(pressed.axis==='y')expand(pressed.initial-dy/Math.min(285,heightPx*.32));
      else if(!goal){azimuth=pressed.angle-dx*5/width;setOrigin();}
      onHover(null);return;
    }
    if(event.pointerType==='touch')return;
    hovered=pick(event);
    canvas.style.cursor=hovered?'pointer':'grab';
    onHover(hovered?.userData.label,event,hovered?.userData.action);
  });
  canvas.addEventListener('pointerleave',()=>{hovered=null;onHover(null);});
  canvas.addEventListener('pointercancel',cancelPress);
  canvas.addEventListener('lostpointercapture',cancelPress);
  window.addEventListener('blur',cancelPress);
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0||!event.isPrimary||portalRect)return;
    finishEntry();
    const hit=pick(event);
    onHover(null);
    pressed={id:event.pointerId,hit,x:event.clientX,y:event.clientY,angle:azimuth,initial:goal};
    canvas.setPointerCapture(event.pointerId);
    if(isHeightArrow(hit))onAction(hit.userData.action);
  });
  canvas.addEventListener('pointerup',event=>{
    if(!pressed||pressed.id!==event.pointerId)return;
    const selected=pressed;
    cancelPress();
    canvas.style.cursor='grab';
    if(!selected.axis&&!isHeightArrow(selected.hit)&&selected.hit&&
      (selected.hit===pick(event)||event.pointerType==='touch'))onAction(selected.hit.userData.action);
  });
  canvas.addEventListener('dblclick',event=>{
    if(!pick(event)&&!portalRect){azimuth=.48;setOrigin();expand(0);}
  });
  canvas.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      azimuth+=event.key==='ArrowLeft'?.21:-.21;setOrigin();onHover(null);
    }else if(event.key==='ArrowUp'||event.key==='ArrowDown')expand(event.key==='ArrowUp'?1:0);
    else if(event.key==='Home'){azimuth=.48;setOrigin();expand(0);}
    else return;
    event.preventDefault();
  });
  function resize() {
    width=canvas.clientWidth; heightPx=canvas.clientHeight;
    const height=heightPx;
    if(!width||!height)return;
    layoutCollection();
    renderer.setSize(width, height, false);
    const aspect = width / height;
    // Fit the full height range once per viewport. Height changes never move or zoom the camera.
    const horizontalSpan = sceneWidth();
    camera.left = -horizontalSpan / 2; camera.right = horizontalSpan / 2;
    camera.top = horizontalSpan / aspect / 2; camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    if(!portalRect){
      setOrigin();camera.position.copy(benchPosition);camera.quaternion.copy(benchQuaternion);
      onHover(null);
    }
    if (portalRect && cameraFocus && !cameraFlight) camera.zoom = framingZoom(...({ projects: [2.7, 2.15], atlas: [2.25, 2.35], letter: [3.2, 3] }[cameraFocus]));
    camera.updateProjectionMatrix();
    if(portalRect) renderer.render(scene,camera);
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
      arrange(time,delta,reduced);
      renderer.render(scene, camera);
    },
    get height() { return height; },
    objectOrigin(action) {
      const item=reactions.find(r=>r.action===action);
      if(!item) return null;
      scene.updateMatrixWorld(true);
      const p=item.group.localToWorld(item.center.clone()).project(camera);
      return { x:p.x*width/2, y:-p.y*heightPx/2 };
    },
    getGlobeBounds() {
      scene.updateMatrixWorld(true);
      const point = smallEarth.getWorldPosition(new THREE.Vector3()).project(camera), rect = canvas.getBoundingClientRect();
      const radius = .735 * camera.zoom / (camera.right - camera.left) * rect.width;
      return { x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2, size: radius * 2 };
    },
    get targetHeight() { return targetHeight; },
    get isAnimating() { return Boolean(cameraFlight || heightDirection) || height !== targetHeight || interactionAnimating; },
    get isCameraAnimating() { return Boolean(cameraFlight || opening); },
    getScreenRect: screenRect,
    beginPortal() {
      finishEntry();
      reactions.forEach(r=>r.amount=0);
      arrange(0,0,true);
      const rect = canvas.getBoundingClientRect(); portalRect = { left: rect.left, top: rect.top, width: rect.width, height: rect.height, span: camera.right - camera.left }; },
    matchPortal() { resize(); homeView = homePose(); return flyCamera(homeView, true); },
    focusObject(action, immediate = false) {
      cameraFocus = action; scene.updateMatrixWorld(true);
      const up = new THREE.Vector3(0, 1, 0); let target, position;
      if (action === 'projects') { target = computerScreen.getWorldPosition(new THREE.Vector3()); position = target.clone().add(new THREE.Vector3(0, 0, 13)); }
      else if (action === 'atlas') { target = smallEarth.getWorldPosition(new THREE.Vector3()); position = target.clone().add(new THREE.Vector3(0, .45, 13)); }
      else { target = envelope.getWorldPosition(new THREE.Vector3()); position = target.clone().add(new THREE.Vector3(0, 12, .02)); up.set(0, 0, -1); }
      // In the collection view each piece has a different orientation.
      if(spread>.001 && action!=='atlas'){
        const model=action==='projects'?computerScreen:envelope;
        const q=model.getWorldQuaternion(new THREE.Quaternion());
        const forward=action==='projects'?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0);
        position=target.clone().addScaledVector(forward.applyQuaternion(q),13);
        if(action==='letter')up.set(0,0,-1);
        up.applyQuaternion(q);
      }
      return flyCamera(cameraPose(position, target, up, framingZoom(...({ projects: [2.7, 2.15], atlas: [2.25, 2.35], letter: [3.2, 3] }[action]))), immediate);
    },
    returnToBench(immediate = false) { cameraFocus = null; return flyCamera(homeView || { position: benchPosition, quaternion: benchQuaternion, up: new THREE.Vector3(0, 1, 0), zoom: 1 }, immediate, 850); },
    endPortal() { cameraFocus = null; portalRect = null; homeView = null; cameraFlight?.resolve(false); cameraFlight = null; camera.position.copy(benchPosition); camera.quaternion.copy(benchQuaternion); camera.up.set(0, 1, 0); camera.zoom = 1; resize(); },
    playEntrance(immediate=false) {
      finishEntry();
      if(immediate)return Promise.resolve(true);
      return new Promise(resolve=>{opening={start:performance.now(),resolve};});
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
    resetView() { azimuth=.48; setOrigin(); release=false; expand(0); },
    setSpread(value) {finishEntry();expand(value);},
    togglePaper() {release=!release; if (goal) expand(0); return release;},
    setTerminal(text) { terminalMessage = text.replace(/[\r\n\t]/g, ' ').slice(0, 58); },
    setTheme(dark) { ambient.intensity = dark ? 1.36 : 2.26; sun.intensity = dark ? 1.82 : 2.15; floor.material.opacity = dark ? .18 : .10; },
    restore() { resize(); },
  };
}

export { createAtlas } from './travel-globe.js';

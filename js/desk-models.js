import { addKeepsakes } from './desk-keepsakes.js';

// Build the original tabletop as a collection of physical miniatures.
export function buildMiniatures(T, { desk, desktop, columns, object, earth, places, drawing, panel, rod, cable }) {
  const ivory = 0xf3e4c7, ink = 0x183839, orange = 0xeb572a, brass = 0xbd8841;
  const rounded = new Map();
  function solid(parent, geo, color, x,y,z) {
    const material = color.isMaterial ? color : new T.MeshStandardMaterial({
      color, roughness: color === brass ? .33 : .68, metalness: color === brass ? .47 : .035
    });
    const m = new T.Mesh(geo,material);
    m.castShadow = m.receiveShadow = true; m.position.set(x,y,z); parent.add(m);
    return m;
  }
  // Split normals along a rounded cuboid by projecting the outer vertices
  // of a segmented box onto a smaller volume with a spherical border.
  function block(parent, dims, pos, color, r=.035) {
    const key = [...dims,r].join('/');
    if (!rounded.has(key)) {
      const [w,h,d]=dims;
      r=Math.min(r,w*.49,h*.49,d*.49);
      const geo = new T.BoxGeometry(w,h,d,5,5,5);
      const xyz = geo.attributes.position, normal=geo.attributes.normal;
      const v = new T.Vector3(), q = new T.Vector3(), n = new T.Vector3();
      const half=new T.Vector3(w/2-r,h/2-r,d/2-r), min=half.clone().negate();
      for(let i=0;i<xyz.count;i++){
        v.fromBufferAttribute(xyz,i);
        for(const a of ['x','y','z']){
          const k=Math.abs(v[a])/(half[a]+r);
          v[a]=Math.sign(v[a])*(half[a]+Math.max(0,(k-.2)/.8)*r);
        }
        q.copy(v).clamp(min,half);n.copy(v).sub(q).normalize();
        q.addScaledVector(n,r);
        xyz.setXYZ(i,q.x,q.y,q.z);normal.setXYZ(i,n.x,n.y,n.z);
      }
      rounded.set(key,geo);
    }
    return solid(parent,rounded.get(key),color,...pos);
  }
  function disk(p,r,h,xyz,c){return solid(p,new T.CylinderGeometry(r,r,h,48),c,...xyz);}
  function paper(w,h,bg){
    const t=drawing(w,h);t.ctx.fillStyle=bg;t.ctx.fillRect(0,0,w,h);return t;
  }
  const shadow=drawing(128,128);
  const g=shadow.ctx.createRadialGradient(64,64,1,64,64,64);
  g.addColorStop(0,'#281609b0');g.addColorStop(.54,'#28160950');g.addColorStop(1,'#28160900');
  shadow.ctx.fillStyle=g;shadow.ctx.fillRect(0,0,128,128);
  function shade(parent,x,y,z,w,h,opacity) {
    const m=panel(parent,[w,h],[x,y,z],shadow.texture);
    m.material.transparent=true;m.material.opacity=opacity;m.material.depthWrite=false;
    m.rotation.x=-Math.PI/2;m.raycast=()=>{};return m;
  }
  // Maple end grain, dark inlay and enamel feet.
  const wood=paper(1024,512,'#d4a273');
  let seed=865;
  const rand=()=> (seed=Math.imul(seed,16807)>>>0)/4294967296;
  for(let i=0;i<1450;i++){
    const x=rand()*1190-240, y=rand()*520;
    wood.ctx.strokeStyle=i%3?'#8d4d2424':'#ffdaa565';
    wood.ctx.lineWidth=rand()*1.2;wood.ctx.beginPath();wood.ctx.moveTo(x,y);
    wood.ctx.bezierCurveTo(x+62,y-2,x+128,y+3,x+43+rand()*430,y);
    wood.ctx.stroke();
  }
  block(desktop,[8.5,.245,4.25],[0,2.767,0],new T.MeshStandardMaterial({map:wood.texture,roughness:.64}),.095);
  block(desktop,[8.31,.085,4.08],[0,2.626,0],0x8b5434,.04);
  block(desktop,[8.16,.085,3.95],[0,2.555,0],ink);
  block(desktop,[6.6,.245,.37],[0,2.32,0],ink);
  block(desktop,[3.68,.035,1.63],[-.46,2.899,1.07],0x35625d,.016);
  for(const x of [-3.2,3.2]){
    columns.push(block(desk,[.30,2.6,.38],[x,1.35,-.04],0x819c96));
    block(desk,[.44,1.32,.52],[x,.77,-.04],ink,.06);
    block(desk,[.46,.11,.54],[x,1.42,-.04],brass);
    block(desk,[.59,.19,2.96],[x,.15,0],ink,.075);
    block(desktop,[.56,.13,2.87],[x,2.44,0],ink);
    for(const z of [-1.24,1.24])disk(desk,.19,.1,[x,.05,z],0x26232a);
    shade(desk,x,.012,0,1.52,5,.58);
  }
  const floorShade=shade(desk,0,.008,0,13.1,7.2,.38);
  const keepsakes=addKeepsakes(T,object);
  const computer=object('projects','Research computer',[-.67,2.89,-1.02]);
  disk(computer,.54,.105,[0,.059,0],0x3e514e);
  block(computer,[.9,.38,.63],[0,.24,-.08],0xc0b5a0,.09);
  block(computer,[2.24,1.73,1.18],[0,1.17,-.116],ivory,.16);
  block(computer,[2.28,1.76,.32],[0,1.17,.404],0xf0dfbf,.127);
  block(computer,[1.925,1.30,.14],[0,1.24,.539],0xb4a893,.065);
  block(computer,[1.81,1.2,.12],[0,1.24,.58],0x273331,.059);
  const terminal=drawing(800,515);
  const computerScreen=panel(computer,[1.72,1.11],[0,1.24,.643],terminal.texture);
  for(let i=0;i<10;i++)block(computer,[.025,.113,.018],[-.86+i*.058,.469,.564],0x6b604f);
  for(let i=0;i<9;i++)for(const sign of [-1,1])block(computer,[.018,.46,.028],[sign*1.119,1.4,-.486+i*.074],0x938977);
  disk(computer,.069,.055,[.834,.476,.572],orange).rotation.x=Math.PI/2;
  const stickers=paper(184,48,'#eedfbf');stickers.ctx.font='bold 33px monospace';stickers.ctx.fillStyle='#3b4e48';stickers.ctx.fillText('XW–01',4,35);
  panel(computer,[.39,.104],[.39,.479,.568],stickers.texture);

  const keyboard=object('keyboard','Terminal',[-.68,2.92,1.12]);
  block(keyboard,[2.29,.14,.89],[0,.078,0],ivory,.055);
  block(keyboard,[2.15,.06,.759],[0,.158,0],ink);
  const keys=[];
  for(let row=0;row<5;row++){
    for(let col=0;col<14;col++){
      if(row===4&&col>3&&col<10)continue;
      const space=row===4&&col===3;
      const c=(row===0&&!col)||(row===2&&col===13)?orange:row===4||col===13?0x67928d:ivory;
      const key=block(keyboard,[space?1.026:.133,.089,.124],[space?-.075:(col-6.5)*.149,.21,(row-2)*.148],c,.018);
      keys.push(key);
    }
  }
  cable(desktop,[[-.13,2.97,.87],[.35,3,.33],[.48,2.961,-.01],[.13,2.96,-.33],[-.46,3.01,-.79]],ink);

  const notes=object('notes','Notebook',[-2.99,2.89,1.01]);notes.rotation.y=-.21;
  block(notes,[1.33,.17,1.67],[0,.102,0],0x283c38);
  block(notes,[1.28,.124,1.604],[.04,.112,0],0xe8cf95);
  const cover=new T.Group();cover.position.set(-.665,.191,0);notes.add(cover);
  block(cover,[1.33,.038,1.67],[.665,.017,0],0x18635b);
  const print=paper(396,500,'#195450'), c=print.ctx;
  c.strokeStyle=c.fillStyle='#ebc58c';c.lineWidth=2;c.strokeRect(16,16,364,468);
  c.font='bold 24px monospace';c.fillText('XW     /     N°01',44,72);
  c.font='italic 72px Georgia';c.fillText('Field',40,167);c.fillText('Notes',40,239);
  for(let i=0;i<21;i++){
    c.beginPath();c.ellipse(190,354,106,32+i*1.65,i*.137,0,Math.PI*2);c.stroke();
  }
  panel(cover,[1.25,1.59],[.665,.038,0],print.texture).rotation.x=-Math.PI/2;
  block(notes,[.078,.01,.27],[.4,.055,.893],orange);
  rod(notes,[.813,.041,-.585],[.813,.041,.65],.04,0xee8e29);
  rod(notes,[.813,.041,-.683],[.813,.041,-.586],.04,ink);

  const atlas=object('atlas','Travel atlas',[-3.15,2.89,-.89]);
  disk(atlas,.46,.073,[0,.046,0],ink);disk(atlas,.38,.072,[0,.11,0],brass);
  rod(atlas,[0,.14,0],[0,.45,0],.066,brass);
  const mount=new T.Group();mount.position.y=1.165;mount.rotation.z=-.36;atlas.add(mount);
  const smallEarth=solid(mount,new T.SphereGeometry(.735,64,40),new T.MeshStandardMaterial({map:earth.texture,roughness:.6}),0,0,0);
  const rail=solid(mount,new T.TorusGeometry(.824,.026,10,76,Math.PI),brass,0,0,0);
  rail.rotation.z=Math.PI/2;
  rod(mount,[0,-.91,0],[0,.91,0],.023,brass);
  for(const place of Object.values(places)){
    const a=place.lon*Math.PI/180,b=place.lat*Math.PI/180;
    const dir=new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(b),-Math.sin(a)*Math.cos(b));
    solid(smallEarth,new T.SphereGeometry(.024,9,7),orange,...dir.multiplyScalar(.758).toArray());
  }

  const envelope=object('letter','Write a letter',[2.01,2.919,1.43]);
  envelope.rotation.y=-.125;
  block(envelope,[1.63,.049,1.01],[0,.038,0],0xe1caa5);
  const mail=paper(600,380,'#fff3d7'),m=mail.ctx;
  m.lineWidth=11;
  for(let x=0;x<620;x+=25)for(const y of [7,373]){
    m.strokeStyle=x%50?'#b6442c':'#37595f';m.beginPath();m.moveTo(x-4,y+7);m.lineTo(x+4,y-7);m.stroke();
  }
  m.strokeStyle='#baa07a';m.lineWidth=3;
  m.stroke(new Path2D('M0 8 L300 240 L600 8 M0 374 L220 180 M600 374 L380 180'));
  panel(envelope,[1.618,.997],[0,.066,0],mail.texture).rotation.x=-Math.PI/2;
  disk(envelope,.136,.04,[0,.085,.11],0xa4321a);
  disk(envelope,.107,.01,[0,.111,.11],0xd84b26);

  const shadows=[];
  for (const [x,z,w,d,y] of [[-.66,-1,4.1,2.72],[-3.15,-.89,1.96,1.81],[-2.99,1.01,2.55,3.09],
    [2,1.43,2.89,1.48,2.919],[1.08,.49,2.28,1.7,2.92],[-.68,1.14,4.05,1.59,2.919]]) {
    shadows.push(shade(desktop,x,y||2.893,z,w,d,.58));
  }
  return {smallEarth,terminal,computerScreen,envelope,
    update(amounts,time,spread) {
      keepsakes(amounts,time);
      smallEarth.rotation.y = 2.02+amounts.atlas*1.38;
      cover.rotation.z = amounts.notes*.39;
      keys.forEach((key,i)=>key.position.y=.211-.04*amounts.keyboard*(.5+.5*Math.sin(i*.48-time*7)));
      shadows.forEach(m=>m.material.opacity=.58*(1-spread));
      floorShade.material.opacity=.38*(1-spread);
    }
  };
}

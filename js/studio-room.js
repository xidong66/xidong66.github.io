import { drawSection, drawSlideMonitor } from './studio-section.js';
// The studio is lit from the window and work surfaces. Only interactive meshes
// go into the pick list. Light pools and airborne motes have no hit area.
import { createSky } from './studio-sky.js';
import { furnish } from './studio-furniture.js';

export function buildRoom(T, scene, desk, desktop, object, drawing, panel) {
  const boxGeo = new T.BoxGeometry();
  const materials = new Map();
  function solid(parent, geometry, color, x, y, z, lit = false) {
    const key = [parent.userData.action || 'room', color, lit].join(':');
    if (!materials.has(key)) materials.set(key, lit ? new T.MeshBasicMaterial({ color }) : new T.MeshStandardMaterial({ color, roughness: .56, metalness: .1 }));
    const item = new T.Mesh(geometry, materials.get(key));
    item.position.set(x,y,z); parent.add(item); return item;
  }
  function block(p,x,y,z,w,h,d,color,lit) {
    const item=solid(p,boxGeo,color,x,y,z,lit);
    item.scale.set(w,h,d); return item;
  }
  function disc(p,x,y,z,r,h,c,lit) {
    return solid(p,new T.CylinderGeometry(r,r,h,48),c,x,y,z,lit);
  }
  const halo=drawing(128,128);
  const grad=halo.ctx.createRadialGradient(64,64,0,64,64,64);
  for (const [stop,alpha] of [[0,1],[.22,.62],[.54,.18],[1,0]]) grad.addColorStop(stop,'rgba(255,255,255,'+alpha+')');
  halo.ctx.fillStyle=grad; halo.ctx.fillRect(0,0,128,128);
  function pool(p,x,y,z,w,h,c,opacity,vertical=false) {
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
      map:halo.texture, transparent:true, depthWrite:false, color:c, opacity,
      blending:c===0 ? T.NormalBlending : T.AdditiveBlending
    }));
    mesh.position.set(x,y,z); if(!vertical) mesh.rotation.x=-Math.PI/2;
    mesh.userData.skipPick=true; p.add(mesh);return mesh;
  }
  const room=new T.Group(); scene.add(room);
  const shell=0x1e2844, trim=0x526581, ink=0x121628, teal=0x66f6ff;
  const windowFrame=object('bay','Marina Bay',[0,2.38,-3.95],desk);
  const sky=createSky(T,windowFrame,false);
  // Glass glints sit still while light and traffic pass behind the panes.
  const glazing = drawing(1200,540);
  const glass = glazing.ctx;
  const reflection = glass.createLinearGradient(0,90,940,450);
  for (const [offset,alpha] of [[0,.01],[.18,.025],[.185,.105],[.23,.035],[.42,.006],[.58,.04],[.63,.01],[.94,.055],[1,.005]]) {
    reflection.addColorStop(offset,'rgba(221,239,255,'+alpha+')');
  }
  glass.fillStyle=reflection; glass.fillRect(0,0,1200,540);
  const pane=panel(windowFrame,[12,5.4],[0,2.7,.09],glazing.texture);
  pane.material.transparent=true;pane.material.depthWrite=false;
  block(room,0,4,-4.24,50,24,.38,shell);
  pool(room,0,7.99,-3.17,15,1.3,0x81beff,.25,true);
  block(room,0,1.14,-3.62,12.5,2.33,.75,ink);
  block(room,0,2.34,-3.63,12.4,.15,.82,trim);
  block(room,0,2.23,-3.2,12.4,.045,.02,0xffae8e,true);
  block(room,0,8.05,-3.68,22,.55,.72,ink);
  block(room,0,7.88,-3.28,12,.037,.04,0x88beff,true);
  for (const side of [-1,1]) {
    block(room,side*5.96,5.08,-3.72,.19,5.5,.4,trim);
    block(room,side*5.8,5.08,-3.72,.027,5.4,.04,0x93d9ef,true);
    block(room,side*7.9,7.73,-2.62,3.8,.29,2.14,shell);
    block(room,side*7.9,7.69,-1.54,3.1,.025,.02,side<0?0xffbe88:teal,true);
    block(room,side*10,3.94,-2.9,.45,8.1,2.6,ink);
  }
  // Recessed side walls with acoustic oak slats, visible on side views.
  const slats=drawing(512,1024), sl=slats.ctx;
  for(let k=0;k<16;k++){
    const g=sl.createLinearGradient(k*32,0,k*32+32,0);
    g.addColorStop(0,'#171e2d'); g.addColorStop(.26,'#241e25');
    g.addColorStop(.29,'#815d47'); g.addColorStop(.76,'#5a392c');g.addColorStop(1,'#241820');
    sl.fillStyle=g;sl.fillRect(k*32,0,32,1024);
  }
  for(const side of [-1,1]){
    const wall=panel(room,[13,8],[side*10.28,4,2.4],slats.texture);
    wall.rotation.y=-side*Math.PI/2;
    const rail=block(room,side*10.2,4,2.5,.15,8,13,ink);
    rail.position.x=side*10.43;
    for(const x of [1.25,4.55,7.8]){
      block(room,side*10.19,4,x,.08,8,.3,ink);
      block(room,side*10.14,4,x,.02,7.9,.035,side===-1?0xfec48a:0x89b6ff,true);
    }
    pool(room,side*7.89,7.63,-1.49,5.28,.95,side<0?0xff9959:0x51c9ff,.42,true);
  }
  const library=object('library','Bookshelf',[-7.91,0,-2.56],desk);
  const archive=object('archive','Specimen archive',[7.91,0,-2.56],desk);
  const furniture=furnish(T,library,archive);
  // Long floor panels pick up the two different pools of light.
  const floorTex=drawing(1024,1024), fc=floorTex.ctx;
  fc.fillStyle='#252b49';fc.fillRect(0,0,1024,1024);
  for(let i=0;i<8;i++){
    fc.fillStyle=i%2?'#272f50':'#2b3250'; fc.fillRect(i*128+1,0,126,1024);
    fc.fillStyle='#454c68';fc.fillRect(i*128+1,0,1,1024);
    fc.fillStyle='#151830';fc.fillRect(i*128,(i*391)%1024,128,2);
  }
  floorTex.texture.wrapS=floorTex.texture.wrapT=T.RepeatWrapping;
  floorTex.texture.repeat.set(3.6,2);
  const floor=new T.Mesh(new T.PlaneGeometry(44,30),new T.MeshStandardMaterial({map:floorTex.texture,roughness:.48,metalness:.18}));
  floor.receiveShadow=true;floor.rotation.x=-Math.PI/2; room.add(floor);
  for (const s of [-1,1]) {
    const accent=s<0?0xff9659:0x42c8ff;
    pool(room,7.95*s,.012,-.2,5,9,accent,.37);
    for(let i=0;i<4;i++) pool(room,s*(6.85+i*.67),.014,1,.65,9-i*.7,accent,.1);
    pool(room,s*7.9,.01,-1.55,6,2,0,.82);
    pool(room,s*4.3,.018,1.7,2.6,6,0,.9);
    block(room,s*9.82,.017,1.95,.024,.01,8,accent,true);
    block(room,s*6.66,.018,5.95,6.35,.01,.024,accent,true);
  }
  pool(room,0,.01,1,14,9,0,.85);
  pool(room,0,.015,2.3,12,9,0x276bef,.29);
  // Walnut desktop grain, machined lip, illuminated trim and workstation mat.
  const wood=drawing(1024,384),ctx=wood.ctx;
  let seed=341;
  function random(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; }
  ctx.fillStyle='#905442';ctx.fillRect(0,0,1024,384);
  for(let i=0;i<2200;i++){
    const x=random()*1300-300, y=random()*384;
    ctx.strokeStyle=i%3?'#3f272416':'#ffce8b24';
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+200,y+random()*12-6,x+random()*740,y);ctx.stroke();
  }
  // Porous timber under a worn satin finish.
  for(let y=0;y<384;y++){
    const wave=1.8*Math.sin(y*.058)+.6*Math.cos(y*.19);
    const line=new Path2D();
    for(let x=0;x<=1024;x+=6)line.lineTo(x,y+wave*Math.sin(x*.016+y*.016)+.35*random());
    ctx.lineWidth=.83;ctx.strokeStyle=random()>.6?'#f6cc985c':'#31182555';ctx.stroke(line);
  }
  for (let i=1;i<4;i++) {
    ctx.fillStyle='#1e101c55';ctx.fillRect(0,i*96,1024,1.4);
    ctx.fillStyle='#ffc39355';ctx.fillRect(0,i*96+1.4,1024,.9);
  }
  const top=new T.Mesh(new T.BoxGeometry(11.45,.12,4.24),new T.MeshStandardMaterial({map:wood.texture,bumpMap:wood.texture,bumpScale:.006,roughness:.4}));
  top.position.y=2.83;top.receiveShadow=true;desktop.add(top);
  block(desktop,0,2.67,0,11.38,.22,4.2,shell);
  block(desktop,0,2.745,2.107,11.28,.032,.019,0x88f4ff,true);
  block(desktop,0,2.559,0,10.96,.14,3.96,ink);
  pool(desktop,0,2.68,2.14,12,.42,0x4becff,.54,true);
  block(desktop,0,2.899,1.02,6.77,.018,1.95,0x202c44);
  block(desktop,0,2.914,1.94,6.64,.008,.013,0x7488bb,true);
  for(const s of [-1,1]){
    block(desk,4.25*s,.74,.1,.54,1.3,.58,shell);
    block(desk,4.25*s,.8,.398,.048,1.04,.02,teal,true);
    block(desk,4.25*s,.105,.1,.75,.19,3.35,ink);
    block(desk,4.25*s,.12,1.793,.46,.046,.026,teal,true);
    pool(desk,4.25*s,.025,1.75,1,2.2,teal,.29);
    for(const z of [-1.4,1.6])block(desk,4.25*s,.035,z,.75,.07,.34,shell);
  }
  for(const [x,z,w,d,y] of [[0,-1.1,3.7,2.8,2.898],[-2.8,-1.1,2,2,2.899],[2.8,-1.1,2,2,2.899],
    [-4.67,.3,3,3,2.9],[4.66,-.39,2.5,2.5,2.9],[0,1.25,5.3,1.9,2.925],[2.47,1,2.8,1.8,2.92],
    [-2.5,1.18,2.6,2.9,2.92],[4.63,1.55,2.35,1.15,2.9]]) {
    pool(desktop,x,y,z,w,d,0,.91);
  }
  pool(desktop,0,2.922,.14,5,1.22,0x678fff,.16);
  pool(desktop,0,2.919,1.57,4.38,1.16,0x76dcff,.17);
  for(const side of [-1,1]){
    const x=side*4.25;
    block(desk,x-.22,.75,.39,.018,1.12,.018,trim);
    block(desk,x+.22,.75,.39,.018,1.12,.018,ink);
    block(desk,x,1.39,.1,.58,.066,.61,trim);
    block(desktop,x,2.47,.09,.75,.085,2.7,trim);
    pool(desk,x,.026,.4,2,6.8,0,.95);
  }
  // An indoor plant on each side breaks up the metal silhouettes.
  function plant(x,z,size) {
    const pot=new T.Group();pot.position.set(x,0,z);pot.scale.setScalar(size);room.add(pot);
    solid(pot,new T.CylinderGeometry(.6,.44,1.12,12),0x445576,0,.57,0);
    disc(pot,0,1.13,0,.62,.08,0xc99566);disc(pot,0,1.18,0,.54,.035,ink);
    pool(pot,0,.022,0,2.7,2.7,0,.96);
    const blade=new T.PlaneGeometry(2,1,6,16), coords=blade.attributes.position;
    for(let i=0;i<coords.count;i++){
      const v=coords.getY(i)+.5, u=coords.getX(i), width=Math.pow(Math.sin(Math.PI*v),.64);
      coords.setXYZ(i,u*width,2*v-1,.43*v*v-.22*Math.abs(u)*width);
    }
    blade.computeVertexNormals();
    const leaves=new T.InstancedMesh(blade,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.42}),38);
    const leaf=new T.Object3D();
    for(let i=0;i<38;i++){
      const a=i*2.39, r=random()*.9+.08, h=2.4-r*1.6+random()*.6;
      leaf.position.set(Math.sin(a)*r*.58,1.13+h*.48,Math.cos(a)*r*.58);
      leaf.scale.set(.125+random()*.105,Math.hypot(r,h)*.54,.98);
      leaf.rotation.set(Math.atan2(r,h),a,.18,'YXZ');leaf.updateMatrix();leaves.setMatrixAt(i,leaf.matrix);
      leaves.setColorAt(i,new T.Color([0x219283,0x5da282,0x26546a,0x40b6a2,0x365877][i%5]));
    }
    leaves.castShadow=true; pot.add(leaves);
  }
  plant(-6.78,1.18,.89);plant(6.83,.88,.71);
  const light=new T.PointLight(0xffae6a,13,7);light.position.set(-6.4,4,.65);room.add(light);
  const cool=new T.PointLight(0x55cbff,16,7);cool.position.set(6.6,3,.8);room.add(cool);
  const screenLight=new T.PointLight(0x7eacff,7,5);screenLight.position.set(0,4.08,.22);desktop.add(screenLight);
  const points=new Float32Array(225);
  for(let i=0;i<points.length;i+=3){points[i]=random()*19-9.5;points[i+1]=random()*7.8;points[i+2]=random()*5-1.6;}
  const dustGeometry=new T.BufferGeometry();dustGeometry.setAttribute('position',new T.BufferAttribute(points,3));
  const dust=new T.Points(dustGeometry,new T.PointsMaterial({color:0xffe6c6,size:.17,transparent:true,opacity:.55,map:halo.texture,blending:T.AdditiveBlending,depthWrite:false}));room.add(dust);
  const slide=object('pathology','Pathology',[-2.8,2.9,-1.16]);
  const chart=object('ehr','Health records',[2.8,2.9,-1.16]);
  const spatial=object('spatial','Spatial transcriptomics',[-4.67,2.9,.22]);
  const data=drawing(480,600), record=drawing(480,600);
  function wing(group,screen,side){
    group.rotation.y=-side*.25;
    disc(group,0,.07,0,.54,.11,trim);block(group,0,.6,-.09,.17,1.13,.14,ink);
    block(group,0,1.47,0,1.78,2.17,.145,ink);
    panel(group,[1.66,2.05],[0,1.47,.078],screen.texture);
    block(group,0,.415,.081,.56,.022,.015,side<0?0xabbeff:teal,true);
    pool(group,0,.014,.61,2.65,2.5,side<0?0x9ca3ff:teal,.3);
  }
  wing(slide,data,-1);wing(chart,record,1);
  function display(d,title,accent) {
    const c=d.ctx;c.fillStyle='#101731';c.fillRect(0,0,480,600);c.fillStyle=accent;
    c.font='bold 34px monospace';c.fillText(title,30,61);
    c.fillRect(30,90,420,3);
    for(let i=0;i<60;i++){c.fillStyle=i%8?'#36506d':accent;c.fillRect(30+i*7,551,3,14);}
    return c;
  }
  drawSlideMonitor(display(data,'01 / H&E','#b0c8ff'),drawing(720,450));
  pool(slide,0,1.5,.095,2.4,2.7,0xbbaaff,.06,true);
  const ec=display(record,'03 / EHR','#80f4fe');
  ec.fillStyle='#1f4059';ec.fillRect(29,125,420,110);
  ec.fillStyle='#93fff5';ec.beginPath();ec.arc(91,163,22,0,Math.PI*2);ec.fill();
  ec.beginPath();ec.arc(91,222,39,Math.PI,0);ec.fill();
  ec.font='bold 28px monospace';ec.fillText('DEMO   014',170,175);ec.fillRect(170,199,194,5);
  for(let i=0;i<4;i++){
    const y=275+i*68;ec.fillStyle='#415579';ec.fillRect(54,y+4,4,58);
    ec.fillStyle=['#7bfff2','#68ceff','#b3a5ff','#ff9e80'][i];ec.beginPath();ec.arc(56,y,10,0,2*Math.PI);ec.fill();ec.fillRect(100,y-7,155+i%2*98,11);
    ec.fillStyle='#506587';ec.fillRect(100,y+15,268-i*24,7);
  }
  // Floating layers of a synthetic spatial assay above a projection ring.
  disc(spatial,0,.09,0,.83,.16,ink);
  disc(spatial,0,.18,0,.74,.035,teal,true);
  disc(spatial,0,.22,0,.67,.06,0x28466a);
  pool(spatial,0,.016,0,3.8,3.8,0x5ee6ff,.51);
  const rings=[];
  for(let i=0;i<3;i++){
    const ring=solid(spatial,new T.TorusGeometry(.79+i*.03,.011,5,72,5.2),i===1?0xd4bcff:teal,0,.47+i*.53,0,true);
    ring.rotation.x=Math.PI/2;rings.push(ring);
  }
  const cloud=new T.Group();spatial.add(cloud);
  // Translucent floating slices, colored by the same continuous map as the viewer.
  for(let i=0;i<3;i++){
    const layer=drawing(360,225);
    drawSection(layer.ctx,i-1);
    const sheet = new T.Mesh(new T.PlaneGeometry(1.29,.95,24,16),
      new T.MeshBasicMaterial({map:layer.texture,side:T.DoubleSide,transparent:true,opacity:.86}));
    const positions = sheet.geometry.attributes.position;
    for(let j=0;j<positions.count;j++){
      positions.setZ(j, Math.cos(positions.getX(j)*4+i*.5+positions.getY(j)*3)*.115);
    }
    sheet.position.y=i*.37;sheet.rotation.x=-Math.PI/2;
    cloud.add(sheet);
  }
  const beam=solid(spatial,new T.CylinderGeometry(.88,.52,1.56,32,1,true),teal,0,1.16,0,true);
  beam.material=new T.MeshBasicMaterial({color:teal,opacity:.09,transparent:true,depthWrite:false,side:T.DoubleSide});
  const aura=pool(spatial,0,1.3,.28,3.35,3.35,0x54d5ff,.32,true);
  return {
    setTheme(dark){sky.setTheme(dark);light.intensity=dark?8:13;cool.intensity=dark?11:16;},
    update(time,hover) {
      sky.update(time);
      dust.position.y=.2*Math.sin(time*.49);dust.position.x=.2*Math.cos(time*.3);
      furniture(time,hover.library,hover.archive);
      cloud.rotation.y=.36*Math.sin(time*.59)+hover.spatial*.57;cloud.rotation.z=.14;cloud.rotation.x=.22;
      cloud.position.y=.59+.05*Math.sin(time*1.7)+hover.spatial*.16;
      rings.forEach((r,i)=>{r.rotation.z=time*(i%2?-.7:.9);r.position.y=.55+i*.52+.08*Math.sin(time*1.7+i);});
      aura.material.opacity=.3+.05*Math.sin(time*3)+.2*hover.spatial;
    }
  };
}

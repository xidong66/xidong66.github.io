// Pigments from the valley fold out to the light-catching tips.
const papers = [
  [0x8c2523, 0xdd4324, 0xff8043, 0xffcf87],
  [0x934a15, 0xe69012, 0xffc932, 0xffeda0],
  [0x8b5533, 0xd8a375, 0xffe3b5, 0xfff9e7],
  [0x0a3936, 0x12675c, 0x3f9c78, 0xb2d58e],
  [0x154274, 0x117a99, 0x23bdca, 0xb0eee2],
];

// One sheet per side. The non-indexed triangles keep the creases sharp.
function foldedPaper(T, palette, draw) {
  const positions = [], colors = [];
  const inks = palette.map(hex => new T.Color(hex));
  function face(a, b, c, i, j, k) {
    positions.push(...a, ...b, ...c);
    colors.push(...inks[i].toArray(), ...inks[j].toArray(), ...inks[k].toArray());
  }
  draw(face);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function cutWing(face) {
  const root = [0, 0, -.24], hinge = [0, 0, .12], tail = [0, 0, .46];
  const shoulder = [.55, .16, -.67], tip = [1, .06, -.81], pleat = [.76, .09, -.29];
  const edge = [.93, -.015, -.12], notch = [.52, -.04, .07];
  const lobe = [.8, -.015, .37], point = [.55, .04, .73], ridge = [.32, .16, .36];
  face(root, shoulder, tip, 0, 2, 3);
  face(root, tip, pleat, 1, 2, 1);
  face(pleat, tip, edge, 2, 3, 2);
  face(root, pleat, hinge, 0, 2, 1);
  face(hinge, pleat, edge, 0, 1, 2);
  face(hinge, edge, notch, 1, 3, 1);
  face(hinge, notch, ridge, 0, 1, 2);
  face(ridge, notch, lobe, 1, 2, 3);
  face(ridge, lobe, point, 2, 3, 1);
  face(hinge, ridge, tail, 0, 1, 1);
  face(tail, ridge, point, 1, 2, 3);
}

function cutBody(face) {
  const head = [0, .04, -.4], back = [0, .11, -.12], end = [0, .02, .55];
  for (const sign of [-1, 1]) {
    const side = [sign * .076, 0, -.04];
    face(head, back, side, 0, 1, 0);
    face(side, back, end, 0, 1, 0);
    face(head, [sign * .055, .07, -.31], [sign * .21, .21, -.64], 0, 1, 0);
  }
}

// Staggered paths out of the rubber tree, over the monitor, then down
// beside the globe and the notebook. Each row ends with two waypoints
// and a resting place, all in moving desktop coordinates.
// Paper, half-span, launch, arrival, resting yaw, pitch, bank, wing fold.
const flights = [
  [0,.38, .00, .94, 1.25,.26,-.28,.72, [1.1,5.6,.4], [-2.4,5.79,-.7], [-4.67,5.17,-.31]],
  [4,.30, .05, .88, -.32,.34,.21,.63, [1.9,5.4,1.2], [-2.1,5.6,.5], [-4.75,4.08,1.12]],
  [1,.34, .10,1.00, .09,.03,.00,.96, [1.4,5.56,-.7], [-2.9,5.46,.9], [-3.48,3.10,1.48]],
  [2,.31, .13, .84, .99,.47,.24,.67, [1.7,5.87,-1.2], [-1.1,5.5,-.5], [-3.48,5.75,-.9]],
  [3,.29, .18, .93, -.28,.41,.32,.76, [2.1,5.1,1.3], [.2,5.9,.7], [-2.13,5.85,-.7]],
  [0,.36, .23, .91, .77,.06,.00,.89, [1.7,5.7,.3], [-.9,5.78,-.6], [-.16,4.96,-.93]],
  [4,.31, .25, .99, .14,.42,-.17,.67, [3.6,5.6,-.3], [1.1,5.6,.6], [.03,5.91,-1.33]],
  [1,.36, .30, .88, 1.03,.45,.31,.69, [2.2,5.4,.6], [1.1,5.7,.1], [1.62,5.41,-.9]],
  [2,.29, .32, .92, -.12,.03,.00,.99, [3.0,5.37,.7], [1.6,4.9,.3], [1.83,4.13,-.94]],
  [0,.32, .38, .95, -.46,.32,-.18,.79, [3.8,5.55,.12], [4.5,5.5,-.55], [4.84,4.84,-.74]],
  [3,.34, .40, .98, .92,.34,-.26,.64, [3.6,4.6,1.2], [4.7,4.67,.6], [4.93,3.61,.08]],
  [4,.30, .46, .97, .67,.39,.18,.78, [2.6,5.28,.1], [2.8,5.67,-.86], [3.29,5.88,-1.23]],
];

export function makeButterflies(T, desktop) {
  const flock = new T.Group();
  flock.visible = false;
  desktop.add(flock);
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  const body = foldedPaper(T, [0x392524, 0x955635], cutBody);
  const wings = papers.map(palette => foldedPaper(T, palette, cutWing));
  const ignore = () => {};
  const butterflies = flights.map(([ink, size, start, finish, yaw, pitch, bank, fold, ...path], i) => {
    const butterfly = new T.Group();
    flock.add(butterfly);
    function add(geometry) {
      const mesh = new T.Mesh(geometry, material);
      mesh.raycast = ignore;
      butterfly.add(mesh);
      return mesh;
    }
    add(body);
    const right = add(wings[ink]), left = add(wings[ink]);
    left.scale.x = -1;
    const phase = i * 2.4;
    const origin = [3.3 + .33 * Math.sin(phase), 4.61 + .17 * Math.cos(phase), -.93 + .27 * Math.cos(phase)];
    const curve = new T.CatmullRomCurve3([origin, ...path].map(p => new T.Vector3(...p)));
    return (progress, fit) => {
      const t = T.MathUtils.clamp((progress - start) / (finish - start), 0, 1);
      butterfly.visible = t > 0;
      if (!butterfly.visible) return;

      // A single reversible clock controls the trajectory and the wing joints.
      // Decelerate for the landing, gradually tucking both wings into a V.
      const settle = T.MathUtils.smoothstep(t, .76, 1);
      const glide = Math.sin(Math.PI * t);
      const beat = (progress - start) * (78 + 4 * (i % 4)) + phase;
      const sway = t * 11 + phase;
      curve.getPoint(t * (1 + t - t * t), butterfly.position);
      butterfly.position.y += glide * (.145 * Math.sin(sway) + .035 * Math.sin(beat - 1.1));
      butterfly.position.z += glide * .22 * Math.cos(sway);
      fit(butterfly.position);
      butterfly.scale.setScalar(size * T.MathUtils.smoothstep(t, 0, .1));
      butterfly.rotation.set(
        pitch + glide * .26 * Math.cos(sway),
        yaw + glide * (.42 * Math.sin(sway) + (i < 9 ? .59 : -.39)),
        bank + glide * .37 * Math.sin(sway + 1.2), 'YXZ',
      );
      const angle = T.MathUtils.lerp(.32 + .78 * Math.sin(beat), fold, settle);
      right.rotation.z = angle;
      left.rotation.z = -angle;
    };
  });
  return (progress, fit) => {
    flock.visible = progress > 0;
    if (flock.visible) butterflies.forEach(move => move(progress, fit));
  };
}

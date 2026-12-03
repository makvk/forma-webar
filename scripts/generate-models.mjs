import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mkdir, writeFile } from 'node:fs/promises';
import { cars, colors, wheels, roofs } from '../src/data.js';

// GLTFExporter uses FileReader in browsers. No textures or DOM are required here.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onloadend?.(); }
};

const out = new URL('../public/models/', import.meta.url);
await mkdir(out, { recursive: true });
const steel = new T.MeshStandardMaterial({ color: '#b5bcc1', metalness: 0.94, roughness: 0.25 });
const darkMetal = new T.MeshStandardMaterial({ color: '#242b2e', metalness: 0.7, roughness: 0.34 });
const rubber = new T.MeshStandardMaterial({ color: '#16191b', roughness: 0.85 });
const glass = new T.MeshPhysicalMaterial({ name: 'Glass', color: '#172c37', metalness: 0.32, roughness: 0.12, clearcoat: 1 });
const black = new T.MeshStandardMaterial({ color: '#101719', roughness: 0.45 });
const headlight = new T.MeshStandardMaterial({ color: '#ebf8ff', emissive: '#d8edff', emissiveIntensity: 2.0 });
const taillight = new T.MeshStandardMaterial({ color: '#d72523', emissive: '#f52018', emissiveIntensity: 0.8 });
const brake = new T.MeshStandardMaterial({ color: '#a0442e', roughness: 0.5, metalness: 0.4 });

function add(parent, geo, mat, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const mesh = new T.Mesh(geo, mat);
  mesh.position.set(...position); mesh.rotation.set(...rotation);
  parent.add(mesh); return mesh;
}
function box(parent, size, material, pos, radius = .025, rot) {
  return add(parent, new RoundedBoxGeometry(...size, 1, Math.min(radius, ...size.map(v => v / 2.1))), material, pos, rot);
}
function beam(parent, a, b, radius, material) {
  const av = new T.Vector3(...a), bv = new T.Vector3(...b);
  const m = add(parent, new T.CylinderGeometry(radius, radius, av.distanceTo(bv), 8), material);
  m.position.copy(av.add(bv).multiplyScalar(.5));
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...b).sub(new T.Vector3(...a)).normalize());
  return m;
}
function curve(parent, points, radius, material) {
  return add(parent, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), 24, radius, 6, false), material);
}
function surface(parent, vertices, indices, material) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices.flat(), 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return add(parent, geometry, material);
}

export function createCar(car, color, wheel, roof) {
  const group = new T.Group(); group.name = `${car.name} / ${color.name} / ${wheel.name} / ${roof.name}`;
  const paint = new T.MeshPhysicalMaterial({ name: 'Body paint', color: color.hex, metalness: .63, roughness: .26, clearcoat: 1, clearcoatRoughness: .16 });
  const L = car.length, W = car.width, H = car.height;
  const suv = car.id === 'x', coupe = car.id === 'gt';
  const R = suv ? .39 : coupe ? .335 : .36;
  const wheelY = R, axle = L * .307, bodyTop = suv ? 1.03 : coupe ? .76 : .88;
  const arch = R + .065;
  const bottom = suv ? .36 : .265;
  const s = new T.Shape();
  s.moveTo(-L / 2 + .08, bottom);
  for (const z of [-axle, axle]) {
    s.lineTo(z - arch, bottom); s.lineTo(z - arch, wheelY);
    s.absarc(z, wheelY, arch, Math.PI, 0, true); s.lineTo(z + arch, bottom);
  }
  s.lineTo(L / 2 - .04, bottom + .07);
  s.quadraticCurveTo(L / 2 + .01, bodyTop - .24, L / 2 - .04, bodyTop - .13);
  s.quadraticCurveTo(L / 2 - .11, bodyTop - .04, L / 2 - .35, bodyTop);
  s.lineTo(-L / 2 + .23, bodyTop + (suv ? .03 : 0));
  s.quadraticCurveTo(-L / 2, bodyTop - .01, -L / 2, bodyTop - .19);
  s.lineTo(-L / 2 + .01, bottom + .08); s.closePath();
  const bodyGeo = new T.ExtrudeGeometry(s, { depth: W - .20, bevelEnabled: true, bevelSize: .065, bevelThickness: .06, bevelSegments: 3, steps: 1, curveSegments: 24 });
  bodyGeo.translate(0, 0, -(W - .20) / 2); bodyGeo.rotateY(-Math.PI / 2);
  add(group, bodyGeo, paint).name = 'Sculpted body with open wheel arches';
  box(group, [W - .28, .10, L - .35], black, [0, .28, 0]);

  // Glazed cabin; cross sections taper toward the roof and windscreen.
  const frontBase = L * (coupe ? .14 : .18), backBase = -L * (suv ? .41 : .34);
  const frontRoof = L * (coupe ? -.015 : .025), backRoof = -L * (suv ? .29 : .17);
  const roofY = H - .055, roofW = W * .365, baseW = W * .445;
  const stations = [
    [backBase, bodyTop + .015, baseW * .92],
    [backRoof, roofY - .045, roofW],
    [(backRoof + frontRoof) / 2, roofY, roofW * 1.015],
    [frontRoof, roofY - .03, roofW],
    [frontBase, bodyTop + .015, baseW * .98],
  ];
  const vertices = [];
  for (const [z, y, halfW] of stations) {
    vertices.push([-baseW, bodyTop - .005, z], [-halfW, y - .045, z], [0, y + .02, z], [halfW, y - .045, z], [baseW, bodyTop - .005, z]);
  }
  const indices = [];
  for (let j = 0; j < stations.length - 1; j++) for (let i = 0; i < 4; i++) {
    const a = j * 5 + i, b = a + 5;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  surface(group, vertices, indices, glass).name = 'Windows';
  // Roof panel follows the same crown as the glazing.
  const roofVerts = [];
  for (let j = 1; j <= 3; j++) {
    const [z, y, halfW] = stations[j];
    roofVerts.push([-halfW + .028, y - .025, z], [0, y + .035, z], [halfW - .028, y - .025, z]);
  }
  surface(group, roofVerts, [0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 3, 6, 4, 4, 6, 7, 4, 7, 5, 5, 7, 8], roof.id === 'panorama' ? glass : paint).name = 'Roof';
  for (const side of [-1, 1]) {
    beam(group, [baseW * side, bodyTop, frontBase], [roofW * side, roofY - .05, frontRoof], .038, paint);
    beam(group, [baseW * side, bodyTop, backBase], [roofW * side, roofY - .06, backRoof], .048, paint);
    curve(group, [[baseW * side, bodyTop + .01, backBase], [roofW * side, roofY - .04, backRoof], [roofW * side, roofY - .02, frontRoof], [baseW * side, bodyTop + .01, frontBase]], .026, paint);
    const pillarZ = (frontRoof + backRoof) * .48;
    if (!coupe) beam(group, [baseW * side, bodyTop, pillarZ], [roofW * side, roofY - .03, pillarZ], .032, black);
    box(group, [.035, .035, frontBase - backBase + .08], steel, [side * (baseW + .012), bodyTop + .004, (frontBase + backBase) / 2], .008);
    const mirrorZ = frontBase - .10;
    beam(group, [baseW * side, bodyTop + .05, mirrorZ], [(W / 2 + .015) * side, bodyTop + .13, mirrorZ + .02], .022, black);
    box(group, [.16, .09, .22], paint, [(W / 2 + .015) * side, bodyTop + .16, mirrorZ], .035);
    box(group, [.012, .058, .145], glass, [(W / 2 + .099) * side, bodyTop + .16, mirrorZ - .025], .008);
    // Flush handles, sculpted sill and fine door seams.
    box(group, [.035, .022, .18], darkMetal, [side * (W / 2 - .031), bodyTop - .12, -.08], .009);
    if (!coupe) box(group, [.035, .022, .17], darkMetal, [side * (W / 2 - .031), bodyTop - .12, -.9], .008);
    box(group, [.08, .055, axle * 2 - arch * 2], coupe ? darkMetal : paint, [side * (W / 2 - .055), bottom + .015, 0], .015);
    curve(group, [[side * (W / 2 - .029), bodyTop - .04, .50], [side * (W / 2 - .028), .49, .43], [side * (W / 2 - .028), bottom + .13, .32]], .0035, darkMetal);
    if (!coupe) curve(group, [[side * (W / 2 - .029), bodyTop - .04, -.44], [side * (W / 2 - .028), .49, -.48], [side * (W / 2 - .028), bottom + .13, -.48]], .0035, darkMetal);
  }
  // Front fascia, narrow LED signatures and rear light bar.
  box(group, [W * .72, .12, .045], black, [0, bodyTop - .32, L / 2 + .075], .035);
  box(group, [W * .5, .038, .018], darkMetal, [0, bodyTop - .33, L / 2 + .101], .01);
  for (const side of [-1, 1]) {
    box(group, [W * .30, .055, .05], black, [W * .28 * side, bodyTop - .105, L / 2 + .069], .02);
    box(group, [W * .28, .019, .025], headlight, [W * .28 * side, bodyTop - .098, L / 2 + .101], .007);
    box(group, [.025, .09, .04], headlight, [W * .425 * side, bodyTop - .133, L / 2 + .084], .007);
  }
  box(group, [W * .85, .022, .032], taillight, [0, bodyTop - .075, -L / 2 - .074], .008);
  box(group, [.36, .12, .025], black, [0, bodyTop - .28, -L / 2 - .073], .012);
  box(group, [.31, .07, .008], steel, [0, bodyTop - .28, -L / 2 - .089], .007);
  box(group, [.11, .018, .035], steel, [0, bodyTop + .045, L * .40], .005);

  for (const side of [-1, 1]) for (const z of [-axle, axle]) {
    const wg = new T.Group(); wg.position.set(side * (W / 2 - .055), wheelY, z); group.add(wg);
    const tireWidth = .245, rimR = wheel.id === 'sport' ? R * .76 : R * .69;
    add(wg, new T.CylinderGeometry(R, R, tireWidth, 40, 1), rubber, [0, 0, 0], [0, 0, Math.PI / 2]);
    const faceX = side * (tireWidth / 2 + .005);
    add(wg, new T.CylinderGeometry(rimR, rimR, .018, 40), darkMetal, [faceX, 0, 0], [0, 0, Math.PI / 2]);
    add(wg, new T.TorusGeometry(rimR * .97, .012, 8, 40), steel, [faceX + side * .013, 0, 0], [0, Math.PI / 2, 0]);
    add(wg, new T.CylinderGeometry(rimR * .75, rimR * .75, .018, 32), steel, [faceX - side * .025, 0, 0], [0, 0, Math.PI / 2]);
    box(wg, [.035, .13, .06], brake, [faceX - side * .008, .015, rimR * .55], .009);
    const spokes = wheel.id === 'sport' ? 5 : 6;
    for (let i = 0; i < spokes; i++) {
      const angle = i * Math.PI * 2 / spokes;
      if (wheel.id === 'sport') {
        for (const offset of [-.09, .09]) {
          const a = angle + offset;
          beam(wg, [faceX + side * .02, .055 * Math.cos(angle), .055 * Math.sin(angle)], [faceX + side * .02, rimR * .9 * Math.cos(a), rimR * .9 * Math.sin(a)], .015, steel);
        }
      } else {
        const mesh = box(wg, [.025, rimR * .85, .085], steel, [faceX + side * .02, rimR * .48 * Math.cos(angle), rimR * .48 * Math.sin(angle)], .012);
        mesh.rotation.x = angle;
      }
    }
    add(wg, new T.CylinderGeometry(.055, .055, .035, 20), steel, [faceX + side * .035, 0, 0], [0, 0, Math.PI / 2]);
    add(wg, new T.CylinderGeometry(.025, .025, .038, 16), black, [faceX + side * .04, 0, 0], [0, 0, Math.PI / 2]);
  }
  // Model units are metres, grounded at y=0 for true-to-size AR placement.
  group.traverse(object => {
    if (!object.geometry) return;
    object.geometry.deleteAttribute('uv');
    const original = object.geometry;
    object.geometry = mergeVertices(original);
    original.dispose();
  });
  group.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(group);
  const size = bounds.getSize(new T.Vector3());
  group.scale.y = H / size.y;
  group.scale.z = L / size.z;
  group.position.y = -bounds.min.y * group.scale.y;
  group.updateMatrixWorld(true);
  return group;
}

const exporter = new GLTFExporter();
let count = 0;
for (const car of cars) {
  for (const color of colors) for (const wheel of wheels) for (const roof of roofs) {
    const model = createCar(car, color, wheel, roof);
    const data = await exporter.parseAsync(model, { binary: true, onlyVisible: true });
    await writeFile(new URL(`${car.id}-${color.id}-${wheel.id}-${roof.id}.glb`, out), Buffer.from(data));
    model.traverse(o => o.geometry?.dispose());
    count++;
  }
  console.log(`Generated ${car.name}: 20 complete configurations`);
}
console.log(`${count} GLB models generated. All geometry is original and included locally.`);

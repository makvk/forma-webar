import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Vector3 } from 'three';
import { cars, colors, wheels, roofs } from '../src/data.js';
import { STORAGE_KEY, normalizeConfig, describeConfig, assetPath, modelPath, configKey, configURL, readURL, loadSaved, filterCars } from '../src/domain.js';

test('models, images and shared links stay inside the GitHub Pages base path', async () => {
  assert.equal(assetPath('images/s.webp', '/forma-webar/'), '/forma-webar/images/s.webp');
  assert.equal(assetPath('/images/s.webp', '/forma-webar'), '/forma-webar/images/s.webp');
  assert.equal(assetPath('images/s.webp', '/'), '/images/s.webp');
  assert.equal(modelPath({ car: 'x' }, '/forma-webar/'), '/forma-webar/models/x-pearl-aero-standard.glb');
  const config = normalizeConfig({ car: 'gt', color: 'blue', wheels: 'sport', roof: 'panorama' });
  const url = new URL(configURL(config, 'https://makvk.github.io/forma-webar/?old=1#catalog'));
  assert.equal(url.pathname, '/forma-webar/');
  assert.deepEqual(readURL(url.href), config);
  for (const car of cars) {
    const path = modelPath({ car: car.id }, '/forma-webar/');
    await access(new URL(`../public/${path.slice('/forma-webar/'.length)}`, import.meta.url));
  }
});

test('all 60 configurations have unique assets, correct totals, and round-trip links', async () => {
  const keys = new Set();
  for (const car of cars) for (const color of colors) for (const wheel of wheels) for (const roof of roofs) {
    const config = { car: car.id, color: color.id, wheels: wheel.id, roof: roof.id };
    const result = describeConfig(config);
    assert.equal(result.total, car.price + color.price + wheel.price + roof.price);
    assert.deepEqual(readURL(configURL(config, 'https://forma.example/?junk=1#catalog')), config);
    const key = configKey(config);
    assert(!keys.has(key)); keys.add(key);
    await access(new URL(`../public${modelPath(config)}`, import.meta.url));
  }
  assert.equal(keys.size, 60);
});

test('untrusted URL values cannot select arbitrary model paths or affect pricing', () => {
  const input = { car: '../../secret', color: '<script>', wheels: 'free', roof: null, price: -1 };
  assert.deepEqual(normalizeConfig(input), { car: 's', color: 'sage', wheels: 'aero', roof: 'standard' });
  assert.equal(describeConfig(input).total, 3490000);
  assert.equal(modelPath(input), '/models/s-sage-aero-standard.glb');
});

test('saved configurations recover from corrupted, unavailable, duplicate and oversized storage', () => {
  const storage = raw => ({ getItem: key => { assert.equal(key, STORAGE_KEY); return raw; } });
  assert.deepEqual(loadSaved(storage('not JSON')), []);
  assert.deepEqual(loadSaved(storage('{}')), []);
  assert.deepEqual(loadSaved({ getItem() { throw new Error('denied'); } }), []);
  assert.deepEqual(loadSaved(storage('[null,{},1,"hi",{"car":"x"},{"car":"x"}]')), [normalizeConfig({ car: 'x' })]);
  const all = [];
  for (const car of cars) for (const color of colors) for (const wheel of wheels) for (const roof of roofs) all.push({ car: car.id, color: color.id, wheels: wheel.id, roof: roof.id });
  assert.equal(loadSaved(storage(JSON.stringify(all))).length, 30);
});

test('catalog combines body, budget and search filters and sorts correctly', () => {
  assert.deepEqual(filterCars({ type: 'suv' }).map(c => c.id), ['x']);
  assert.deepEqual(filterCars({ type: 'suv', maxPrice: 4000000 }), []);
  assert.deepEqual(filterCars({ search: '  forma gt  ' }).map(c => c.id), ['gt']);
  assert.deepEqual(filterCars({ search: 'КРОССОВЕР' }).map(c => c.id), ['x']);
  assert.deepEqual(filterCars({ maxPrice: 5000000, sort: 'price-desc' }).map(c => c.id), ['x', 's']);
  assert.deepEqual(filterCars({ sort: 'range' }).map(c => c.id), ['s', 'x', 'gt']);
});

test('GLB assets are valid, grounded, and sized in metres for AR', async () => {
  for (const car of cars) {
    const path = new URL(`../public${modelPath({ car: car.id })}`, import.meta.url);
    const buffer = await readFile(path);
    assert.equal(buffer.toString('ascii', 0, 4), 'glTF');
    assert.equal(buffer.readUInt32LE(4), 2);
    assert.equal(buffer.readUInt32LE(8), buffer.length);
    const length = buffer.readUInt32LE(12);
    const gltf = JSON.parse(buffer.toString('utf8', 20, 20 + length));
    assert(gltf.meshes.length > 50);
    assert(gltf.materials.some(m => m.name === 'Body paint'));
    assert(!gltf.images?.length, 'assets must not depend on external textures');
    assert(gltf.accessors.every(a => !a.min || a.min.every(Number.isFinite)));
    const model = await new GLTFLoader().parseAsync(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength), '');
    const bounds = new Box3().setFromObject(model.scene);
    const size = bounds.getSize(new Vector3());
    assert(Math.abs(size.z - car.length) < .001, 'length must match the vehicle dimensions');
    assert(Math.abs(size.y - car.height) < .001, 'height must match the vehicle dimensions');
    assert(Math.abs(bounds.min.y) < .0001, 'wheels must touch the ground');
  }
});

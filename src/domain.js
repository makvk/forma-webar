import { cars, colors, wheels, roofs } from './data.js';

export const STORAGE_KEY = 'forma.configurations.v1';
export const rubles = (value) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(value);
export const findCar = (id) => cars.find((car) => car.id === id) || cars[0];
export function normalizeConfig(input = {}) {
  const car = findCar(input.car);
  return {
    car: car.id,
    color: colors.some((item) => item.id === input.color) ? input.color : car.defaultColor,
    wheels: wheels.some((item) => item.id === input.wheels) ? input.wheels : 'aero',
    roof: roofs.some((item) => item.id === input.roof) ? input.roof : 'standard',
  };
}
export function describeConfig(input) {
  const config = normalizeConfig(input);
  const car = findCar(config.car);
  const color = colors.find((item) => item.id === config.color);
  const wheel = wheels.find((item) => item.id === config.wheels);
  const roof = roofs.find((item) => item.id === config.roof);
  return { config, car, color, wheel, roof, total: car.price + color.price + wheel.price + roof.price };
}
export function assetPath(path, base = import.meta.env?.BASE_URL ?? '/') {
  return `${base.replace(/\/?$/, '/')}${path.replace(/^\/+/, '')}`;
}
export function modelPath(input, base) {
  const c = normalizeConfig(input);
  return assetPath(`models/${c.car}-${c.color}-${c.wheels}-${c.roof}.glb`, base);
}
export function configKey(input) {
  const c = normalizeConfig(input);
  return `${c.car}-${c.color}-${c.wheels}-${c.roof}`;
}
export function configURL(input, base) {
  const url = new URL(base);
  url.search = new URLSearchParams(normalizeConfig(input)).toString();
  url.hash = 'configure';
  return url.href;
}
export function readURL(url) {
  return normalizeConfig(Object.fromEntries(new URL(url).searchParams));
}
export function loadSaved(storage) {
  try {
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    return raw.filter((v) => v && typeof v === 'object' && typeof v.car === 'string')
      .map(normalizeConfig).filter((c) => {
        const key = configKey(c);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).slice(0, 30);
  } catch { return []; }
}
export function filterCars({ type = 'all', search = '', maxPrice = Infinity, sort = 'default' } = {}) {
  const query = search.trim().toLocaleLowerCase('ru');
  const result = cars.filter((c) => (type === 'all' || c.kind === type) && c.price <= Number(maxPrice)
    && `${c.name} ${c.type} ${c.tagline}`.toLocaleLowerCase('ru').includes(query));
  if (sort === 'price-asc') result.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') result.sort((a, b) => b.price - a.price);
  if (sort === 'range') result.sort((a, b) => b.range - a.range);
  return result;
}

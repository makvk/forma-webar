import { cars, colors, wheels, roofs } from './data.js';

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

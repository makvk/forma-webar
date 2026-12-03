export const cars = [
  { id: 's', name: 'FORMA S', tagline: 'Новый ритм города', type: 'Седан', kind: 'sedan', description: 'Чистые линии, спокойная мощность и пространство для повседневных открытий.', price: 3490000, range: 520, power: 280, acceleration: 5.9, drive: 'Задний', seats: 5, length: 4.68, width: 1.86, height: 1.44, battery: 78, badge: 'Выбор для города', defaultColor: 'sage' },
  { id: 'x', name: 'FORMA X', tagline: 'Больше пространства для жизни', type: 'Кроссовер', kind: 'suv', description: 'Выше посадка. Шире горизонт. Универсальный электрокроссовер для города и путешествий.', price: 4290000, range: 480, power: 360, acceleration: 5.2, drive: 'Полный', seats: 5, length: 4.82, width: 1.96, height: 1.70, battery: 86, badge: 'Для больших планов', defaultColor: 'pearl' },
  { id: 'gt', name: 'FORMA GT', tagline: 'Следуйте за ощущениями', type: 'Купе', kind: 'coupe', description: 'Низкий силуэт, выразительные пропорции и электрическая динамика без компромиссов.', price: 5690000, range: 450, power: 510, acceleration: 3.6, drive: 'Полный', seats: 2, length: 4.54, width: 1.92, height: 1.26, battery: 82, badge: 'Характер в каждой линии', defaultColor: 'ember' },
];

export const colors = [
  { id: 'sage', name: 'Серебристый шалфей', hex: '#a4b8af', price: 0 },
  { id: 'pearl', name: 'Жемчужный белый', hex: '#e9e9e4', price: 45000 },
  { id: 'graphite', name: 'Глубокий графит', hex: '#343b40', price: 45000 },
  { id: 'blue', name: 'Атлантический синий', hex: '#366079', price: 65000 },
  { id: 'ember', name: 'Медный закат', hex: '#b55b40', price: 65000 },
];

export const wheels = [
  { id: 'aero', name: 'Aero', size: '19″', price: 0, description: 'Аэродинамические' },
  { id: 'sport', name: 'Sport', size: '21″', price: 120000, description: 'Пять двойных спиц' },
];

export const roofs = [
  { id: 'standard', name: 'В цвет кузова', price: 0 },
  { id: 'panorama', name: 'Панорамная', price: 90000 },
];

import '@google/model-viewer';
import QRCode from 'qrcode';
import './style.css';
import { cars, colors, wheels, roofs } from './data.js';
import { rubles, normalizeConfig, describeConfig, modelPath, configKey, configURL, readURL } from './domain.js';
import { icon, logo, carOutline } from './icons.js';

const app = document.querySelector('#app');
const modalRoot = document.querySelector('#modal-root');
const state = {
  config: readURL(location.href),
  rotating: false, dark: false, loading: true, modelError: false,
};
let toastTimer;
let previousFocus;
const escape = (text) => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const optionPrice = (price) => price ? `+ ${rubles(price)}` : 'Включено';
const currentViewer = () => document.querySelector('#car-viewer');
const defaultOrbit = () => `35deg 72deg ${matchMedia('(max-width: 760px)').matches ? '108%' : '82%'}`;

function toast(message) {
  const el = document.querySelector('#toast');
  el.textContent = message; el.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 4000);
}
function syncURL() {
  history.replaceState(null, '', `${location.pathname}?${new URLSearchParams(state.config)}#configure`);
}
function render() {
  app.innerHTML = `
    <header class="header"><div class="header-inner">
      <a class="brand" href="#configure" aria-label="FORMA - главная">${logo}<span>FORMA<span class="brand-dot">®</span></span></a>
      <button class="button button-outline ar-help" data-action="how-ar">${icon('scan')} Как работает AR</button>
    </div></header>
    <main id="main" tabindex="-1">${configurePage()}</main>
    <footer class="footer"><a class="brand footer-brand" href="#configure">${logo}<span>FORMA</span></a><p>Автомобиль начинается с вашего выбора.</p><span>Учебный WebAR-проект · 2026</span><button class="text-button" data-action="about">О проекте</button></footer>`;
  bindViewer();
}
function configurePage() {
  const { car } = describeConfig(state.config);
  return `<section class="page-heading"><div><div class="eyebrow"><span class="eyebrow-line"></span>НОВЫЙ ВЗГЛЯД НА ВЫБОР АВТОМОБИЛЯ</div><h1>Ваш автомобиль.<br><span>Ваше пространство.</span></h1></div><p>Выберите характер. Добавьте детали.<br>Примерьте автомобиль к своей жизни в AR.</p></section>
    <section class="configurator" aria-label="Конфигуратор автомобиля">
      <div class="model-switcher" role="group" aria-label="Выбор модели">${modelTabs()}</div>
      <div class="workspace">
        <div class="studio-column">
          <div class="studio ${state.dark ? 'night' : ''}">
            <div class="scene-heading"><div><span class="model-type">${car.type} · Электромобиль</span><h2 id="scene-car-name">${car.name}</h2><p id="scene-tagline">${car.tagline}</p></div><span class="view-badge">${icon('cube')} Интерактивный 3D</span></div>
            <span class="studio-watermark" aria-hidden="true">FORMA</span>
            <model-viewer id="car-viewer" src="${modelPath(state.config)}" alt="${escape(modelAlt())}" camera-controls touch-action="pan-y" ar ar-modes="webxr scene-viewer quick-look" ar-scale="fixed" ar-placement="floor" xr-environment environment-image="neutral" shadow-intensity="1.25" shadow-softness=".8" exposure="1.05" camera-orbit="${defaultOrbit()}" field-of-view="28deg" min-camera-orbit="auto 20deg 60%" max-camera-orbit="auto 87deg 180%" interaction-prompt="none" tone-mapping="neutral" loading="eager" reveal="auto">
              <button slot="ar-button" class="native-ar-button" data-action="ar">${icon('scan')} Посмотреть в AR</button>
              <div slot="progress-bar" class="model-progress"><span></span></div>
              <div class="ar-guidance" slot="ar-prompt">Медленно перемещайте телефон, чтобы найти поверхность</div>
            </model-viewer>
            <div class="viewer-error" id="viewer-error" hidden><span>${icon('info')}</span><h3>Модель не загрузилась</h3><p>Проверьте подключение и повторите попытку.</p><button class="button button-dark" data-action="retry-model">Повторить</button></div>
            <div class="scene-bottom"><span class="rotate-hint">${icon('rotate')} Вращайте, чтобы рассмотреть</span><div class="viewer-tools"><button class="icon-button" data-action="rotate" aria-label="${state.rotating ? 'Остановить вращение' : 'Включить вращение'}" aria-pressed="${state.rotating}" title="Автовращение">${icon(state.rotating ? 'pause' : 'play')}</button><button class="icon-button" data-action="light" aria-label="Темная студия" aria-pressed="${state.dark}" title="Сменить фон студии">${icon(state.dark ? 'sun' : 'moon')}</button><button class="icon-button" data-action="camera-reset" aria-label="Сбросить ракурс" title="Сбросить ракурс">${icon('reset')}</button><button class="icon-button" data-action="fullscreen" aria-label="На весь экран" title="На весь экран">${icon('expand')}</button></div></div>
          </div>
          <div class="spec-strip" id="spec-strip">${specStrip(car)}</div>
          <div class="ar-banner"><span class="ar-banner-icon">${icon('scan')}</span><div><h3>Не просто представить. Увидеть.</h3><p>Разместите автомобиль рядом с собой в реальном масштабе.</p></div><button class="button button-light" data-action="ar">${icon('phone')} Смотреть в AR</button></div>
        </div>
        <aside class="configuration-panel" aria-label="Параметры конфигурации"><div id="configuration-controls">${configurationControls()}</div></aside>
      </div>
    </section>
    <section class="details-section"><div class="details-intro"><span class="eyebrow">ПРОДУМАНО ДО ДЕТАЛЕЙ</span><h2>Ближе к вашему<br>идеальному автомобилю.</h2><p>Внешность, возможности и технологии.<br>Все важное перед вами.</p></div><div class="details-content" id="details-content">${detailTable(car)}</div></section>`;
}
function modelAlt() {
  const { car, color, wheel, roof } = describeConfig(state.config);
  return `${car.name}, ${color.name}, диски ${wheel.name} ${wheel.size}, крыша ${roof.name}. Интерактивная 3D-модель: используйте мышь, касания или клавиши стрелок для вращения.`;
}
function modelTabs() {
  return cars.map(c => `<button class="model-tab ${c.id === state.config.car ? 'selected' : ''}" data-action="car" data-value="${c.id}" aria-pressed="${c.id === state.config.car}">${carOutline(c.id, colors.find(x => x.id === c.defaultColor).hex)}<span><strong>${c.name}</strong><small>${c.type}</small></span><span class="tab-price">от ${rubles(c.price)}</span>${c.id === state.config.car ? `<span class="tab-check">${icon('check')}</span>` : ''}</button>`).join('');
}
function specStrip(car) {
  return `<div>${icon('road')}<span><strong>${car.range}<small> км</small></strong><span>Запас хода</span></span></div><div>${icon('gauge')}<span><strong>${String(car.acceleration).replace('.', ',')}<small> с</small></strong><span>Разгон до 100 км/ч</span></span></div><div>${icon('bolt')}<span><strong>${car.power}<small> л. с.</small></strong><span>Мощность</span></span></div><button class="text-button" data-action="specs">Все характеристики ${icon('info')}</button>`;
}
function configurationControls() {
  const { car, color, wheel, roof, total } = describeConfig(state.config);
  return `<div class="panel-heading"><div><span class="eyebrow">ВАША КОНФИГУРАЦИЯ</span><h2>Сделайте его своим</h2></div><button class="icon-button reset-config" data-action="reset" aria-label="Сбросить конфигурацию" title="Сбросить конфигурацию">${icon('reset')}</button></div>
    <fieldset class="option-section"><legend>Цвет кузова</legend><div class="option-caption"><span>${color.name}</span><span>${optionPrice(color.price)}</span></div><div class="color-options" role="group" aria-label="Цвет кузова">${colors.map(c => `<button class="color-swatch ${c.id === color.id ? 'selected' : ''}" style="--swatch:${c.hex}" data-action="color" data-value="${c.id}" aria-label="${c.name}, ${optionPrice(c.price)}" aria-pressed="${c.id === color.id}" title="${c.name}">${c.id === color.id ? icon('check') : ''}</button>`).join('')}</div></fieldset>
    <fieldset class="option-section"><legend>Колесные диски</legend><div class="wheel-options">${wheels.map(w => `<button class="wheel-option ${w.id === wheel.id ? 'selected' : ''}" data-action="wheels" data-value="${w.id}" aria-pressed="${w.id === wheel.id}"><span class="wheel-visual ${w.id}"><span></span></span><strong>${w.name} ${w.size}</strong><small>${optionPrice(w.price)}</small>${w.id === wheel.id ? `<span class="option-tick">${icon('check')}</span>` : ''}</button>`).join('')}</div></fieldset>
    <fieldset class="option-section roof-section"><legend>Крыша</legend><div class="roof-options">${roofs.map(r => `<button class="roof-option ${r.id === roof.id ? 'selected' : ''}" data-action="roof" data-value="${r.id}" aria-pressed="${r.id === roof.id}"><span class="radio-indicator">${r.id === roof.id ? '<span></span>' : ''}</span><span><strong>${r.name}</strong><small>${optionPrice(r.price)}</small></span>${r.id === 'panorama' ? icon('sun') : ''}</button>`).join('')}</div></fieldset>
    <div class="price-summary"><span>Стоимость конфигурации</span><div class="total-price" aria-live="polite">${rubles(total)}</div><button class="price-details text-button" data-action="price">Что входит в стоимость ${icon('info')}</button></div>
    <div class="secondary-actions"><button class="button button-outline" data-action="share">${icon('share')} Поделиться</button><button class="button button-outline" data-action="export">${icon('download')} Скачать</button></div>
    <p class="panel-footnote">Концептуальные модели. Стоимость и характеристики приведены для демонстрации.</p>`;
}
function detailTable(car) {
  const rows = [['Тип кузова', car.type], ['Привод', car.drive], ['Аккумулятор', `${car.battery} кВт·ч`], ['Количество мест', car.seats], ['Длина × ширина × высота', `${car.length.toFixed(2)} × ${car.width.toFixed(2)} × ${car.height.toFixed(2)} м`]];
  return `<dl class="spec-table">${rows.map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}
function bindViewer() {
  const viewer = currentViewer();
  state.loading = true; state.modelError = false;
  updateArButton();
  viewer.addEventListener('load', () => {
    state.loading = false; state.modelError = false;
    viewer.querySelector('.model-progress').hidden = true;
    document.querySelector('#viewer-error').hidden = true;
    updateArButton();
  });
  viewer.addEventListener('error', () => {
    state.loading = false; state.modelError = true;
    viewer.querySelector('.model-progress').hidden = true;
    document.querySelector('#viewer-error').hidden = false;
    updateArButton();
  });
  viewer.addEventListener('progress', event => {
    const bar = viewer.querySelector('.model-progress span');
    if (bar) bar.style.width = `${event.detail.totalProgress * 100}%`;
  });
  viewer.addEventListener('ar-status', event => {
    if (event.detail.status === 'failed') toast('AR не запустилась. Проверьте поддержку устройства и разрешение камеры.');
  });
  viewer.addEventListener('ar-tracking', event => {
    if (event.detail.status === 'not-tracking') toast('Направьте камеру на освещенную ровную поверхность.');
  });
  viewer.autoRotate = state.rotating;
}
function updateArButton() {
  document.querySelectorAll('.ar-banner [data-action="ar"]').forEach(button => {
    button.disabled = state.loading || state.modelError;
    button.innerHTML = `${icon('phone')}${state.modelError ? 'Модель недоступна' : state.loading ? 'Загрузка модели…' : 'Смотреть в AR'}`;
  });
}
function updateConfiguration(patch) {
  const focusAction = document.activeElement?.dataset?.action;
  const focusValue = document.activeElement?.dataset?.value;
  state.config = normalizeConfig({ ...state.config, ...patch });
  const { car } = describeConfig(state.config);
  syncURL();
  document.querySelector('.model-switcher').innerHTML = modelTabs();
  document.querySelector('#configuration-controls').innerHTML = configurationControls();
  document.querySelector('#scene-car-name').textContent = car.name;
  document.querySelector('.model-type').textContent = `${car.type} · Электромобиль`;
  document.querySelector('#scene-tagline').textContent = car.tagline;
  document.querySelector('#spec-strip').innerHTML = specStrip(car);
  document.querySelector('#details-content').innerHTML = detailTable(car);
  const viewer = currentViewer();
  if (viewer.getAttribute('src') !== modelPath(state.config)) {
    state.loading = true; state.modelError = false;
    viewer.querySelector('.model-progress').hidden = false;
    document.querySelector('#viewer-error').hidden = true;
    viewer.setAttribute('src', modelPath(state.config));
  }
  viewer.setAttribute('alt', modelAlt());
  updateArButton();
  if (focusAction) {
    const candidates = [...document.querySelectorAll('[data-action]')];
    candidates.find(el => el.dataset.action === focusAction && el.dataset.value === focusValue)?.focus({ preventScroll: true });
  }
}
function openModal(content, titleId = 'modal-title') {
  previousFocus = document.activeElement;
  modalRoot.innerHTML = `<dialog class="modal" aria-labelledby="${titleId}"><button class="icon-button modal-close" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>${content}</dialog>`;
  const dialog = modalRoot.querySelector('dialog');
  dialog.showModal();
  dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeModal(); } });
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeModal(); });
}
function closeModal() { modalRoot.querySelector('dialog')?.close(); modalRoot.innerHTML = ''; previousFocus?.focus?.(); }
async function shareModal(ar = false) {
  const url = configURL(state.config, location.href);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  openModal(`<span class="modal-icon">${icon(ar ? 'scan' : 'share')}</span><span class="eyebrow">${ar ? 'АВТОМОБИЛЬ В ВАШЕМ ПРОСТРАНСТВЕ' : 'ВАШ ВЫБОР В ОДНОЙ ССЫЛКЕ'}</span><h2 id="modal-title">${ar ? 'Продолжите на смартфоне' : 'Поделитесь конфигурацией'}</h2><p>${ar ? 'Откройте эту конфигурацию в Safari на iPhone или Chrome на совместимом Android. Нажмите «Смотреть в AR» и найдите ровную поверхность.' : 'Цвет, диски и крыша уже включены в ссылку. Отсканируйте QR-код или отправьте ее себе.'}</p><div class="qr-container"><canvas id="share-qr" aria-label="QR-код ссылки на текущую конфигурацию"></canvas></div>${local ? '<p class="local-notice">Сейчас открыт локальный адрес компьютера. Для AR на телефоне используйте опубликованную HTTPS-версию приложения.</p>' : ''}<label class="share-link-label">Ссылка на конфигурацию<input class="share-link" readonly value="${escape(url)}" aria-label="Ссылка на конфигурацию"></label><button class="button button-dark full-width" data-action="copy-link">${icon('share')} Скопировать ссылку</button><button class="text-button modal-help" data-action="how-ar">Какие устройства поддерживаются?</button>`);
  const canvas = document.querySelector('#share-qr');
  try { await QRCode.toCanvas(canvas, url, { width: 200, margin: 1, color: { dark: '#17211e', light: '#ffffff' }, errorCorrectionLevel: 'M' }); }
  catch { if (canvas?.isConnected) canvas.parentElement.innerHTML = '<p>Используйте ссылку ниже.</p>'; }
}
function howAR() {
  openModal(`<span class="modal-icon">${icon('scan')}</span><span class="eyebrow">ПРИМЕРЬТЕ АВТОМОБИЛЬ К СВОЕЙ ЖИЗНИ</span><h2 id="modal-title">Ваше пространство.<br>Новый автомобиль.</h2><p>Дополненная реальность показывает выбранную конфигурацию через камеру смартфона в масштабе 1:1.</p><ol class="ar-steps"><li><span>${icon('cube')}</span><div><strong>Создайте свой автомобиль</strong><p>Выберите модель, цвет, диски и крышу.</p></div></li><li><span>${icon('phone')}</span><div><strong>Откройте AR на смартфоне</strong><p>Нажмите «Смотреть в AR» и разрешите доступ к камере, если браузер его запросит.</p></div></li><li><span>${icon('scan')}</span><div><strong>Найдите свободное место</strong><p>Направьте камеру на хорошо освещенную ровную поверхность и разместите автомобиль.</p></div></li></ol><div class="compatibility-note"><strong>Поддержка устройств</strong><p>iPhone / iPad: Safari с AR Quick Look. Android: Chrome на устройстве с поддержкой ARCore. При отсутствии поддержки доступен интерактивный 3D-просмотр. Для AR нужен HTTPS.</p></div><button class="button button-dark full-width" data-action="dismiss-help">Понятно, начнем</button>`);
}
async function launchAR() {
  const viewer = currentViewer();
  if (!viewer || state.loading || state.modelError) return;
  if (!window.isSecureContext || !viewer.canActivateAR) { await shareModal(true); return; }
  try { await viewer.activateAR(); }
  catch { toast('Не удалось запустить AR. Попробуйте Safari на iPhone или Chrome на совместимом Android.'); }
}
function priceModal() {
  const { car, color, wheel, roof, total } = describeConfig(state.config);
  openModal(`<span class="eyebrow">ПРОЗРАЧНО ДО ПОСЛЕДНЕЙ ДЕТАЛИ</span><h2 id="modal-title">Ваша конфигурация</h2><dl class="spec-table price-table">${[[car.name, rubles(car.price)], [color.name, optionPrice(color.price)], [`Диски ${wheel.name} ${wheel.size}`, optionPrice(wheel.price)], [`Крыша: ${roof.name.toLowerCase()}`, optionPrice(roof.price)]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}<div class="price-total"><dt>Итого</dt><dd>${rubles(total)}</dd></div></dl><p>Это учебный конфигуратор. Указанная стоимость иллюстрирует работу конфигуратора и не является предложением о продаже.</p><button class="button button-dark full-width" data-action="close-modal">Продолжить настройку</button>`);
}
function exportConfiguration() {
  const { config, car, color, wheel, roof, total } = describeConfig(state.config);
  const text = `FORMA - Ваша конфигурация\n\nМодель: ${car.name}\nКузов: ${car.type}\nЦвет: ${color.name}\nДиски: ${wheel.name} ${wheel.size}\nКрыша: ${roof.name}\n\nБазовая стоимость: ${rubles(car.price)}\nДоплата за цвет: ${rubles(color.price)}\nДоплата за диски: ${rubles(wheel.price)}\nДоплата за крышу: ${rubles(roof.price)}\nИтого: ${rubles(total)}\n\nЗапас хода: ${car.range} км\nМощность: ${car.power} л. с.\nРазгон 0-100 км/ч: ${car.acceleration} с\nГабариты: ${car.length} × ${car.width} × ${car.height} м\n\nОткрыть конфигурацию:\n${configURL(config, location.href)}\n\nУчебный проект. Модели, характеристики и стоимость являются демонстрационными.\n`;
  const url = URL.createObjectURL(new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = `FORMA-${configKey(config)}.txt`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Конфигурация скачана');
}

document.addEventListener('click', async event => {
  if (event.target.closest('.skip-link')) { event.preventDefault(); const main = document.querySelector('#main'); main.focus(); main.scrollIntoView(); return; }
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const { action, value } = button.dataset;
  if (action === 'car') updateConfiguration(normalizeConfig({ car: value }));
  if (['color', 'wheels', 'roof'].includes(action)) updateConfiguration({ [action]: value });
  if (action === 'reset') { updateConfiguration(normalizeConfig({ car: state.config.car })); toast('Настройки модели сброшены'); }
  if (action === 'how-ar') howAR();
  if (action === 'close-modal' || action === 'dismiss-help') closeModal();
  if (action === 'share') await shareModal();
  if (action === 'copy-link') {
    const input = document.querySelector('.share-link');
    try { await navigator.clipboard.writeText(input.value); toast('Ссылка скопирована'); button.innerHTML = `${icon('check')} Ссылка скопирована`; }
    catch { input.focus(); input.select(); toast('Выделенная ссылка готова к копированию'); }
  }
  if (action === 'ar') await launchAR();
  if (action === 'price') priceModal();
  if (action === 'export') exportConfiguration();
  if (action === 'specs') document.querySelector('.details-section').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  if (action === 'rotate') {
    state.rotating = !state.rotating; currentViewer().autoRotate = state.rotating;
    button.setAttribute('aria-pressed', state.rotating); button.setAttribute('aria-label', state.rotating ? 'Остановить вращение' : 'Включить вращение'); button.innerHTML = icon(state.rotating ? 'pause' : 'play');
  }
  if (action === 'light') {
    state.dark = !state.dark; document.querySelector('.studio').classList.toggle('night', state.dark);
    button.setAttribute('aria-pressed', state.dark); button.setAttribute('aria-label', state.dark ? 'Светлая студия' : 'Темная студия'); button.innerHTML = icon(state.dark ? 'sun' : 'moon');
  }
  if (action === 'camera-reset') { currentViewer().cameraOrbit = defaultOrbit(); currentViewer().fieldOfView = '28deg'; currentViewer().jumpCameraToGoal(); toast('Ракурс сброшен'); }
  if (action === 'fullscreen') {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.querySelector('.studio').requestFullscreen) await document.querySelector('.studio').requestFullscreen();
      else { document.querySelector('.studio').classList.toggle('expanded'); button.setAttribute('aria-pressed', document.querySelector('.studio').classList.contains('expanded')); }
    } catch { toast('Полноэкранный режим недоступен в этом браузере'); }
  }
  if (action === 'retry-model') {
    state.loading = true; state.modelError = false; document.querySelector('#viewer-error').hidden = true; updateArButton();
    currentViewer().querySelector('.model-progress').hidden = false;
    currentViewer().src = `${modelPath(state.config)}?retry=${Date.now()}`;
  }
  if (action === 'about') openModal(`<span class="modal-icon">${logo}</span><h2 id="modal-title">Пространство для выбора</h2><p>FORMA - учебный конфигуратор автомобилей с WebAR. Здесь можно рассмотреть концептуальные автомобили в 3D, выбрать оформление и разместить модель в дополненной реальности.</p><p>Все три автомобиля и их 3D-модели созданы для проекта. Характеристики и цены демонстрационные.</p><button class="button button-dark full-width" data-action="close-modal">Вернуться к автомобилю</button>`);
});
window.addEventListener('hashchange', () => {
  state.config = readURL(location.href);
  syncURL(); render(); window.scrollTo({ top: 0, behavior: 'instant' });
});
document.addEventListener('keydown', event => { if (event.key === 'Escape') document.querySelector('.studio.expanded')?.classList.remove('expanded'); });
syncURL(); render();

matchMedia('(max-width: 760px)').addEventListener('change', () => { const viewer = currentViewer(); if (viewer) viewer.cameraOrbit = defaultOrbit(); });

// Подключение на каждой странице: data.js, затем main.js, оба с defer.
// Пустые блоки [data-braces], [data-services], [data-doctors], [data-cases].
// Для каталогов можно добавить data-limit либо внешние поля
// [data-service-search], [data-service-filter], [data-doctor-search], [data-doctor-filter].
// Кнопка [data-book] принимает data-doctor и data-service с полными названиями.
// Меню: [data-burger] и [data-nav]. Вопросы: details или [data-faq-toggle] перед ответом.
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const themeKey = 'aura-dental:accent';
  const rubles = new Intl.NumberFormat('ru-RU', {
    style: 'currency', currency: 'RUB', maximumFractionDigits: 0
  });
  const widgets = [];
  let theme = LIGATURE_COLORS[0];

  function setTheme(accent, save = false) {
    theme = LIGATURE_COLORS.find(item => item.accent === accent) || LIGATURE_COLORS[0];
    const style = document.documentElement.style;
    style.setProperty('--accent', theme.accent);
    style.setProperty('--accent-hover', theme.hover);
    style.setProperty('--accent-soft', theme.soft);
    if (save) {
      try { localStorage.setItem(themeKey, theme.accent); } catch { /* Хранилище недоступно */ }
    }
    widgets.forEach(refresh => refresh());
  }

  function restoreTheme() {
    try { setTheme(localStorage.getItem(themeKey)); } catch { setTheme(); }
  }
  restoreTheme();
  window.addEventListener('storage', event => {
    if (event.key === themeKey || event.key === null) restoreTheme();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) restoreTheme(); });

  function setupNav() {
    const nav = $('[data-nav]');
    const burger = $('[data-burger]');
    if (!nav) return;
    const path = url => url.pathname.replace(/\/index\.html$/, '/');
    function highlight() {
      const current = new URL(location.href);
      const links = all('a[href]', nav);
      const matching = links.filter(link => link.origin === current.origin && path(link) === path(current));
      const active = matching.find(link => link.hash === current.hash) || matching.find(link => !link.hash);
      links.forEach(link => link.removeAttribute('aria-current'));
      if (active) active.setAttribute('aria-current', active.hash ? 'location' : 'page');
    }
    highlight();
    window.addEventListener('hashchange', highlight);
    if (!burger) return;
    nav.id ||= 'main-nav';
    burger.setAttribute('aria-controls', nav.id);
    function toggle(open) {
      nav.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    }
    toggle(false);
    burger.addEventListener('click', () => toggle(!nav.classList.contains('is-open')));
    document.addEventListener('click', event => {
      if (!burger.contains(event.target) && (!nav.contains(event.target) || event.target.closest('a,button'))) toggle(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        toggle(false);
        burger.focus();
      }
    });
    matchMedia('(min-width: 1000px)').addEventListener('change', () => toggle(false));
  }

  function setupFaq(button, index) {
    const panel = document.getElementById(button.getAttribute('aria-controls')) || button.nextElementSibling;
    if (!panel) return;
    panel.id ||= 'faq-answer-' + index;
    button.setAttribute('aria-controls', panel.id);
    const expand = open => {
      button.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
    };
    expand(button.getAttribute('aria-expanded') === 'true');
    button.addEventListener('click', () => expand(panel.hidden));
  }

  // Шаблоны карточек используют только локальные данные из data.js.
  const bookingButton = label => '<button class="btn" type="button" data-book>' + label + '</button>';
  function serviceCard(item) {
    return `<article class="card service">
      <span class="tag">${item.category}</span>
      <h3>${item.title}</h3><p>${item.description}</p>
      <div class="card-meta"><strong>${rubles.format(item.price)}</strong><span>${item.duration}</span></div>
      ${bookingButton('Записаться')}</article>`;
  }
  function doctorCard(item) {
    const initials = item.name.split(' ').map(word => word[0]).join('');
    return `<article class="card doctor">
      <div class="image-placeholder"><span aria-hidden="true">${initials}</span>
      <img loading="lazy" src="${item.photo}" alt="${item.name}"></div>
      <span class="tag">${item.role}</span><h3>${item.name}</h3><p>${item.education}</p>
      <div class="card-meta">Стаж — ${item.experience}</div>
      ${bookingButton('Записаться к врачу')}</article>`;
  }

  const normalize = value => String(value).toLowerCase().replaceAll('ё', 'е').trim();
  // Поисковые подсказки для каталога, без постановки диагноза.
  const symptomTerms = [
    [/кариес|пульпит|перелечивание/i, 'зубная боль болит зуб ноет зубы болят острая боль ночью дырка в зубе'],
    [/кариес|клиновидный/i, 'чувствительность зубов чувствительные зубы реакция на холодное и горячее'],
    [/реставрация|виниры|вкладка|коронка/i, 'скол зуба откололся сломался зуб трещина повреждение эмали'],
    [/установка импланта|протезирование/i, 'нет зуба отсутствует зуб потеря зубов не хватает зуба'],
    [/брекеты|элайнеры|пластинка|трейнер/i, 'неровные кривые зубы неправильный прикус щель между зубами скученность'],
    [/гигиена/i, 'зубной камень налет на зубах кровоточат десны запах изо рта чистка'],
    [/отбеливание/i, 'желтые зубы потемнел зуб потемнение эмали пятна'],
    [/мудрости/i, 'болит зуб мудрости восьмерка']
  ];
  function catalog(root, type, data, card) {
    const service = type === 'service';
    const limit = Number(root.dataset.limit);
    let search = $('[data-' + type + '-search]');
    let filter = $('[data-' + type + '-filter]');
    if (!limit && (!search || !filter)) {
      const bar = document.createElement('div');
      bar.className = 'toolbar';
      if (!search) {
        bar.innerHTML = `<label>Поиск<input type="search" placeholder="${service ? 'Название услуги' : 'Имя или специальность'}" data-${type}-search></label>`;
        search = $('input', bar);
      }
      if (!filter) {
        bar.insertAdjacentHTML('beforeend', `<label>Направление<select data-${type}-filter></select></label>`);
        filter = $('select', bar);
      }
      root.before(bar);
    }
    if (filter && filter.tagName === 'SELECT') {
      const selected = filter.value;
      const categories = [...new Set(data.map(item => item.category))];
      filter.replaceChildren(new Option('Все направления', ''), ...categories.map(name => new Option(name, name)));
      if (categories.includes(selected)) filter.value = selected;
    }
    const buttons = all(service ? '[data-category]' : '[data-specialty]');
    if (buttons.length && filter) {
      const current = new URLSearchParams(location.search).get('category') || '';
      filter.value = buttons.find(button => button.value === current)?.value || '';
      buttons.forEach(button => button.addEventListener('click', () => {
        filter.value = button.value;
        const url = new URL(location.href);
        if (button.value) url.searchParams.set('category', button.value);
        else url.searchParams.delete('category');
        if (location.protocol !== 'file:') history.replaceState(null, '', url);
        filter.dispatchEvent(new Event('change'));
      }));
    }
    function render() {
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.value === filter.value)));
      const terms = normalize(search?.value || '').split(/\s+/);
      const results = data.filter(item => {
        if (filter?.value && filter.value !== item.category) return false;
        const aliases = service ? symptomTerms.filter(([pattern]) => pattern.test(item.title)).map(([, words]) => words) : [];
        const text = normalize([...Object.values(item), ...aliases].join(' '));
        return terms.every(term => text.includes(term));
      }).slice(0, limit > 0 ? limit : data.length);
      root.innerHTML = results.map(card).join('') || '<p class="empty" role="status">Ничего не найдено. Измените запрос или выберите другое направление.</p>';
      all('[data-book]', root).forEach((button, index) => {
        const name = service ? results[index].title : results[index].name;
        button.dataset[type] = name;
        button.setAttribute('aria-label', button.textContent + ' — ' + name);
      });
    }
    search?.addEventListener('input', render);
    filter?.addEventListener('change', render);
    render();
  }

  function cases(root) {
    root.innerHTML = CASES_DATA.map(item => `<article class="card">
      <div class="comparison">
        <div class="image-placeholder"><img loading="lazy" src="${item.after}" alt="После лечения"></div>
        <div class="image-placeholder before"><img loading="lazy" src="${item.before}" alt="До лечения"></div>
        <span class="caption">До</span><span class="caption right">После</span>
        <span class="divider"></span>
        <input type="range" min="0" max="100" value="50" aria-label="Сравнить до и после лечения — ${item.title}">
      </div>
      <h3>${item.title}</h3><p>${item.description}</p>
      <div class="card-meta">${item.doctor}<span>${item.duration}</span></div>
    </article>`).join('');
    all('input', root).forEach(range => {
      const update = () => {
        range.parentElement.style.setProperty('--split', range.value + '%');
        range.setAttribute('aria-valuetext', 'До лечения — ' + range.value + '%');
      };
      range.addEventListener('input', update);
      update();
    });
  }

  function booking() {
    const dialog = $('dialog[data-booking]') || document.createElement('dialog');
    dialog.lang = 'ru';
    dialog.setAttribute('aria-labelledby', 'booking-heading');
    if (!dialog.isConnected) dialog.innerHTML = `<button class="close" type="button" aria-label="Закрыть">×</button>
      <form novalidate>
        <h2 id="booking-heading">Запись на приём</h2>
        <label>Как к вам обращаться<input name="patient" autocomplete="name" maxlength="80" required></label>
        <label>Телефон<input type="tel" name="phone" autocomplete="tel" placeholder="+7 (999) 123-45-67" maxlength="24" required></label>
        <label>Услуга<select name="service"><option value="">Нужна консультация</option></select></label>
        <label>Врач<select name="doctor"><option value="">Любой специалист</option></select></label>
        <p class="error" id="booking-error" role="alert"></p>
        <small>Демонстрационная форма. Данные не отправляются в клинику.</small>
        <button class="btn" type="submit">Проверить заявку</button>
      </form>
      <div class="confirmation" hidden>
        <h2 tabindex="-1" id="booking-result">Заявка заполнена</h2>
        <p>Проверка пройдена. Данные остались на этом устройстве. Для записи свяжитесь с клиникой.</p>
        <button type="button" class="btn">Закрыть</button>
      </div>`;
    if (!dialog.isConnected) document.body.append(dialog);
    bindBooking(dialog);
    const inline = $('[data-inline-booking]');
    if (inline) bindBooking(inline);
  }

  function bindBooking(dialog) {
    const form = $('form', dialog);
    const { patient, phone, service, doctor } = form.elements;
    const result = $('.confirmation', dialog);
    const error = $('.error', form);
    SERVICES_DATA.forEach(item => service.add(new Option(item.title, item.title)));
    DOCTORS_DATA.forEach(item => doctor.add(new Option(item.name, item.name)));
    const compatible = name => !service.value || !name ||
      DOCTORS_DATA.find(item => item.name === name)?.category ===
      SERVICES_DATA.find(item => item.title === service.value)?.category;
    function syncDoctors() {
      for (const option of doctor.options) option.disabled = !compatible(option.value);
      if (!compatible(doctor.value)) doctor.value = '';
    }
    service.addEventListener('change', syncDoctors);
    function clearError() {
      error.textContent = '';
      for (const input of [patient, phone]) {
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-describedby');
      }
    }
    function invalid(input, message) {
      error.textContent = message;
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
      input.focus();
    }
    form.addEventListener('input', clearError);
    form.addEventListener('submit', submit);
    if (!dialog.matches('dialog')) {
      $('.btn', result).onclick = () => {
        result.hidden = true;
        form.hidden = false;
        patient.focus();
      };
      return;
    }
    document.addEventListener('click', event => {
      const trigger = event.target.closest('[data-book]');
      if (!trigger) return;
      event.preventDefault();
      form.reset();
      clearError();
      form.hidden = false;
      result.hidden = true;
      dialog.setAttribute('aria-labelledby', 'booking-heading');
      service.value = trigger.dataset.service || '';
      doctor.value = trigger.dataset.doctor || '';
      syncDoctors();
      dialog.showModal();
      patient.focus();
    });
    $('.close', dialog).onclick = $('.btn', result).onclick = () => dialog.close();
    dialog.addEventListener('close', () => form.reset());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    function submit(event) {
      event.preventDefault();
      clearError();
      if (!patient.value.trim()) return invalid(patient, 'Укажите ваше имя.');
      const number = phone.value.trim().replace(/[\s()–-]/g, '');
      if (!/^(?:\+?7|8)?[3489]\d{9}$/.test(number)) {
        return invalid(phone, 'Введите российский номер телефона, например +7 (999) 123-45-67.');
      }
      form.hidden = true;
      result.hidden = false;
      if (dialog.matches('dialog')) dialog.setAttribute('aria-labelledby', 'booking-result');
      $('h2', result).focus();
    }
  }

  // Проекция двух зубных дуг с сортировкой по глубине.
  function drawArch(ctx, angle) {
    const turn = angle * Math.PI / 180;
    const points = [];
    for (const row of [-1, 1]) {
      for (let i = -6.5; i <= 6.5; i++) {
        const a = i * .285;
        const radius = row < 0 ? 231 : 219;
        const x = radius * Math.sin(a);
        const z = 290 * Math.cos(a) - 103;
        const normal = Math.atan2(290 * Math.sin(a), radius * Math.cos(a)) + turn;
        points.push({
          x: x * Math.cos(turn) + z * Math.sin(turn),
          z: z * Math.cos(turn) - x * Math.sin(turn),
          row, face: Math.cos(normal), i,
          width: .286 * Math.hypot(radius * Math.cos(a), 290 * Math.sin(a))
        });
      }
    }
    ctx.setTransform(2, 0, 0, 2, 720, 360);
    ctx.clearRect(-360, -180, 720, 360);
    const xs = points.map(p => p.x);
    const center = (Math.min(...xs) + Math.max(...xs)) / 2;
    const metal = ['#64748b', '#f8fafc', '#94a3b8', '#e2e8f0', '#475569'];
    function gradient(x, y, w, h, colors) {
      const paint = ctx.createLinearGradient(x, y, x + w, y + h);
      colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
      return paint;
    }
    function box(x, y, w, h, r, paint) {
      ctx.fillStyle = paint;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
    }
    for (const p of points.sort((a,b) => a.z - b.z)) {
      ctx.save();
      const depth = 1 + p.z / 1700;
      const w = Math.hypot(p.width * p.face, 56 * Math.sqrt(1 - p.face ** 2));
      const h = (p.row < 0 ? 89 : 76) - Math.abs(p.i) * 2;
      ctx.translate((p.x - center) * 1.08, p.z * .19 + p.row * 3);
      ctx.scale(depth, -p.row * depth);
      box(-w * .56, h - 26, w * 1.12, 42, 18, gradient(0,h-26,0,42,['#d89994','#efbbb5','#f7d1cc']));
      ctx.shadowColor = 'rgba(38,54,76,.22)';
      ctx.shadowBlur = 10;
      box(-w/2, 0, w, h, [10,10,23,23], gradient(-w/2,0,w,0,['#c1cbd2','#f8fafc','#fffefa','#f9f6ec','#b4c0c9']));
      ctx.shadowBlur = 0;
      box(-w/2, 0, w, h, [10,10,23,23], gradient(0,0,0,h,['#c5dae466','#ffffff00','#b995782b']));
      if (p.face > .04) {
        ctx.translate(0,h * .48);
        const reach = w * .57;
        box(-reach,-2.5,reach*2,5,2,gradient(0,-2.5,0,5,metal));
        ctx.scale(p.face,1);
        ctx.shadowColor = 'rgba(15,23,42,.35)';
        ctx.shadowBlur = 6;
        box(-17,-17,34,34,7,gradient(-17,-17,34,34,metal));
        ctx.shadowBlur = 0;
        box(-16,-16,32,32,9,theme.hover);
        box(-15,-15,30,29,8,theme.accent);
        for (const y of [-12,3]) {
          box(-11,y,22,9,3,gradient(-11,0,22,0,metal));
        }
        box(-19,-2,38,4,1,gradient(0,-2,0,4,metal));
        box(-15,-8,4,16,2,theme.accent);
        box(11,-8,4,16,2,theme.accent);
        box(-10,13,19,1.5,1,theme.soft);
      }
      ctx.restore();
    }
  }

  function braces(root) {
    root.innerHTML = `<div class="stage">
        <canvas role="img" aria-label="Объёмная модель зубов с брекетами"></canvas>
      </div>
      <div class="spin-control">
        <button type="button" class="spin-reset" title="Вид спереди" aria-label="Вернуть вид спереди">↺</button>
        <input type="range" min="0" max="360" value="0" aria-label="Поворот модели в градусах">
        <output>0°</output>
      </div>
      <small>Вращайте модель пальцем или мышью</small>
      <div>Цвет лигатур · <strong data-color-name></strong></div>
      <div class="palette" role="group" aria-label="Цвет лигатур и оформления"></div>`;
    const stage = $('.stage', root);
    let canvas = $('canvas', stage);
    const range = $('input', root);
    const output = $('output', root);
    let render;
    function setup() {
      try { render = window.createDentalModel?.(canvas); }
      catch (error) { console.warn('Не удалось создать трёхмерную модель', error); }
      if (!render) {
        const fallback = canvas.cloneNode();
        canvas.replaceWith(fallback);
        canvas = fallback;
        canvas.width = 1440;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');
        render = yaw => drawArch(ctx, yaw);
        canvas.style.objectFit = 'contain';
      }
    }
    setup();
    const palette = $('.palette', root);
    const buttons = LIGATURE_COLORS.map(color => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'swatch';
      button.title = color.name;
      button.setAttribute('aria-label', color.name);
      button.style.setProperty('--swatch', color.accent);
      button.onclick = () => setTheme(color.accent, true);
      palette.append(button);
      return button;
    });
    let frame = 0, yaw = -14, pitch = 5, speed = 0, last = 0, drag;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const wrap = degrees => (degrees % 360 + 360) % 360;
    function draw(now) {
      frame = 0;
      if (speed) {
        const elapsed = Math.min(42,now-last);
        yaw += elapsed * speed;
        speed *= Math.exp(-elapsed / 245);
        if (Math.abs(speed) < .003) speed = 0;
        last = now;
      }
      range.value = yaw === 360 ? 360 : Math.round(wrap(yaw));
      output.value = range.value + '°';
      range.setAttribute('aria-valuetext', output.value);
      render(yaw,pitch,theme.accent);
      if (speed) schedule();
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function refresh() {
      $('[data-color-name]', root).textContent = theme.name;
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.title === theme.name)));
      schedule();
    }
    widgets.push(refresh);
    refresh();
    new ResizeObserver(schedule).observe(stage);
    canvas.addEventListener('webglcontextlost', event => event.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => { setup(); schedule(); });
    range.addEventListener('input', () => {
      speed = 0;
      yaw = Number(range.value);
      schedule();
    });
    $('.spin-reset',root).onclick = () => {
      yaw = speed = pitch = 0;
      schedule();
    };
    stage.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      speed = 0;
      stage.setPointerCapture(event.pointerId);
      drag = { id:event.pointerId, x:event.clientX, y:event.clientY, time:event.timeStamp, velocity:0 };
    });
    stage.addEventListener('pointermove', event => {
      if (event.pointerId !== drag?.id) return;
      const delta = (event.clientX - drag.x) * 235 / stage.clientWidth;
      yaw += delta;
      pitch = Math.max(-18,Math.min(18,pitch + (event.clientY-drag.y)*.17));
      drag.velocity = .4*drag.velocity + .6*delta / Math.max(8,event.timeStamp-drag.time);
      drag.x = event.clientX;
      drag.y = event.clientY;
      drag.time = event.timeStamp;
      schedule();
    });
    stage.addEventListener('pointerup', event => {
      if (event.pointerId !== drag?.id) return;
      if (!reduced.matches && event.timeStamp-drag.time < 80) {
        speed = Math.max(-.55,Math.min(.55,drag.velocity));
        last = performance.now();
        schedule();
      }
      drag = null;
    });
    stage.addEventListener('lostpointercapture', () => { drag = null; });
  }

  function init() {
    const maxDialog = $('#max-contact');
    if (maxDialog) {
      all('[data-max]').forEach(link => link.addEventListener('click', event => {
        event.preventDefault();
        maxDialog.showModal();
      }));
      $('[data-copy]', maxDialog).onclick = async event => {
        const button = event.currentTarget;
        try {
          await navigator.clipboard.writeText(button.dataset.copy);
          button.textContent = 'Номер скопирован';
        } catch {
          button.textContent = 'Выделите и скопируйте номер выше';
        }
      };
    }
    document.documentElement.lang = 'ru';
    document.addEventListener('error', event => {
      if (event.target.matches?.('.image-placeholder img')) event.target.hidden = true;
    }, true);
    setupNav();
    all('[data-faq-toggle]').forEach(setupFaq);
    booking();
    all('[data-services]').forEach(root => catalog(root, 'service', SERVICES_DATA, serviceCard));
    all('[data-doctors]').forEach(root => catalog(root, 'doctor', DOCTORS_DATA, doctorCard));
    all('[data-cases]').forEach(cases);
    all('[data-braces]').forEach(braces);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

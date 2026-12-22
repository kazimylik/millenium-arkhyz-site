/* ---------- помощники ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const img = id => 'media/' + id + '.jpg';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rub = n => n.toLocaleString('ru-RU') + ' ₽';
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const nights = (a, b) => { const o = []; for (let d = a; d < b; d = add(d, 1)) o.push(d); return o; };
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const MGEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const fmt = s => day(s).getDate() + ' ' + MGEN[day(s).getMonth()];
const plural = (n, a, b, c) => { const x = n % 10, y = n % 100; return x === 1 && y !== 11 ? a : x > 1 && x < 5 && (y < 12 || y > 14) ? b : c; };
const nText = n => n + ' ' + plural(n, 'ночь', 'ночи', 'ночей');
const gText = n => n + ' ' + plural(n, 'гость', 'гостя', 'гостей');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TODAY = iso(new Date());
const LAST = (() => { const d = day(TODAY); return iso(new Date(d.getFullYear(), d.getMonth() + SITE.horizonMonths + 1, 0)); })();
const cabin = id => CABINS.find(c => c.id === id);

/* ---------- цены и занятость ---------- */
function season(s) {
  const md = s.slice(5);
  if (md >= '12-28' || md <= '01-10') return 3;
  if (md >= '12-15' || md <= '03-31' || (md >= '05-01' && md <= '05-10') || (md >= '07-01' && md <= '08-31')) return 2;
  if (md.startsWith('04') || md.startsWith('10') || md.startsWith('11')) return 0;
  return 1;
}
/* дороже ночи с пятницы на субботу и с субботы на воскресенье */
const weekend = s => [5, 6].includes(day(s).getDay());
function price(c, s) {
  const p = c.price[season(s)];
  return weekend(s) ? Math.round(p * (1 + SITE.weekendPct / 100) / 500) * 500 : p;
}
/* занятые ночи для демо: по две брони в месяц. На рабочем сайте сюда подключаются календари Авито и Суточно.ру */
const BUSY = {};
CABINS.forEach((c, ci) => {
  const set = BUSY[c.id] = new Set(), t = day(TODAY);
  for (let m = 0; m <= SITE.horizonMonths; m++) [[(m * 5 + ci * 6) % 12 + 2, 2 + (m + ci) % 2], [(m * 3 + ci * 5) % 10 + 17, 2 + (m + ci) % 3]]
    .forEach(([d, len]) => { for (let i = 0; i < len; i++) set.add(iso(new Date(t.getFullYear(), t.getMonth() + m, d + i))); });
});
const isFree = (c, s) => s >= TODAY && s <= LAST && !BUSY[c.id].has(s);
const canBook = (c, a, b) => !!a && !!b && b > a && nights(a, b).every(n => isFree(c, n));
function quote(c, a, b) {
  const list = nights(a, b), groups = new Map(); let gross = 0;
  list.forEach(n => { const p = price(c, n); gross += p; groups.set(p, (groups.get(p) || 0) + 1); });
  const disc = list.length >= SITE.discount.nights ? Math.round(gross * SITE.discount.pct / 100) : 0;
  const promo = S.promo ? Math.round(gross * SITE.promo[S.promo] / 100) : 0, stay = gross - disc - promo;
  const extra = EXTRAS.filter(x => S.extras.has(x.id) && x.p).reduce((s, x) => s + x.p, 0);
  return { n: list.length, groups: [...groups], disc, promo, stay, total: stay + extra, pre: Math.round(stay * SITE.prepay / 100) };
}

/* ---------- состояние ---------- */
const S = { cabin: 'shale', lock: false, from: null, to: null, guests: 2, off: 0, step: 'pick', extras: new Set(), promo: '', promoErr: '', pay: 'СБП', f: {} };
const lastOff = SITE.horizonMonths - 1;
{ const d = day(TODAY); if (new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() < 5) S.off = 1; }

/* ---------- гирлянда ---------- */
const lit = () => document.documentElement.dataset.light === 'on';
let garlandLamps = [];
function drawGarland() {
  const box = $('#garland'); if (!box) return;
  const w = box.clientWidth, groups = Math.max(1, Math.round(w / 245));
  const n = Math.max(3, Math.round(w / groups / 39));
  const frag = document.createDocumentFragment();
  garlandLamps = [];
  for (let group = 0; group < groups; group++) {
    const loop = document.createElement('span');
    loop.className = 'festoon-loop';
    for (let k = 1; k <= n; k++) {
      const t = k / (n + 1);
      const lamp = document.createElement('i');
      lamp.className = 'festoon-lamp';
      lamp.style.left = (t * 100) + '%';
      lamp.style.top = (13 * Math.sqrt(1 - (2*t - 1)**2)) + 'px';
      loop.appendChild(lamp);
      garlandLamps.push(lamp);
    }
    frag.appendChild(loop);
  }
  box.replaceChildren(frag);
  paintGarland();
}
function paintGarland() {
  const y = window.scrollY;
  const phase = y / 71;
  garlandLamps.forEach((lamp,i) => {
    // Smooth reverseable warm-light wave that follows the page's actual scroll position.
    const level = y < 8 ? 0 : calm ? .68 : Math.pow(Math.max(0,Math.sin(i*.48-phase)),1.6);
    lamp.style.setProperty('--glow-level',level.toFixed(3));
    lamp.classList.toggle('is-lit',level > .16);
  });
}
let manualLight = null, glowTick = false, decoObserver;
function syncLight() {
  const b = $('#light'); if (b) { b.setAttribute('aria-pressed', lit()); $('span', b).textContent = lit() ? 'Приглушить свет' : 'Зажечь огни'; }
  $('meta[name=theme-color]').content = '#163027';
}
function setLight(on) {
  if (on) document.documentElement.dataset.light = 'on'; else delete document.documentElement.dataset.light;
  syncLight();
}
function toggleLight() { manualLight = !lit(); setLight(manualLight); }
function scrollGlow() {
  if (glowTick) return;
  glowTick = true;
  requestAnimationFrame(() => {
    glowTick = false;
    document.documentElement.toggleAttribute('data-scrolled',window.scrollY > 40);
    paintGarland();
    if (manualLight === null) {
      const night = $('.evening-photo');
      const on = !!night && night.getBoundingClientRect().top < window.innerHeight * .74;
      if (lit() !== on) setLight(on);
    }
    const progress = document.documentElement.scrollHeight - window.innerHeight;
    document.documentElement.style.setProperty('--reading', progress > 0 ? Math.min(1,window.scrollY/progress) : 0);
  });
}
window.addEventListener('scroll', scrollGlow, {passive:true});
function decorate() {
  if (decoObserver) decoObserver.disconnect();
  const targets = $$('.intro-figure,.cabin,.evening-photo,.wellness-photos,.place-visual');
  decoObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if(e.isIntersecting) {
        e.target.classList.add('glowing');
        decoObserver.unobserve(e.target);
      }
    });
  }, {rootMargin:'0px 0px -8% 0px',threshold:.12});
  targets.forEach(section => decoObserver.observe(section));
  scrollGlow();
}

/* ---------- календарь ---------- */
const canEnd = (c, d) => !!S.from && !S.to && d > S.from && canBook(c, S.from, d);
function calendar() {
  const c = cabin(S.cabin), t = day(TODAY);
  const months = [0, 1].map(i => {
    const first = new Date(t.getFullYear(), t.getMonth() + S.off + i, 1), y = first.getFullYear(), m = first.getMonth();
    let cells = '<i></i>'.repeat((first.getDay() + 6) % 7);
    for (let n = 1; n <= new Date(y, m + 1, 0).getDate(); n++) {
      const d = iso(new Date(y, m, n)), past = d < TODAY, free = isFree(c, d), end = canEnd(c, d), p = price(c, d);
      const cls = ['d', weekend(d) ? 'we' : '', !past && !free && !end ? 'busy' : '', d === S.from ? 'from' : '', d === S.to ? 'to' : '', S.to && d > S.from && d < S.to ? 'mid' : ''].join(' ');
      const note = past ? '' : free ? (p / 1000).toLocaleString('ru-RU') + ' т' : end ? 'выезд' : 'занято';
      cells += '<button type="button" class="' + cls + '" data-day="' + d + '"' + (free || end ? '' : ' disabled') + (d === S.from || d === S.to ? ' aria-pressed="true"' : '') +
        ' aria-label="' + fmt(d) + (past ? '' : free ? ', ' + rub(p) + ' за ночь' : end ? ', только выезд' : ', занято') + '"><b>' + n + '</b><small>' + note + '</small></button>';
    }
    return '<div class="month"><h4>' + MONTHS[m] + ' ' + y + '</h4><div class="week" aria-hidden="true">' + ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map(x => '<span>' + x + '</span>').join('') + '</div><div class="days">' + cells + '</div></div>';
  }).join('');
  const hint = !S.from ? 'Выберите дату заезда' : !S.to ? 'Теперь дату выезда' : fmt(S.from) + ' – ' + fmt(S.to) + ', ' + nText(nights(S.from, S.to).length);
  return '<div class="cal-top"><button type="button" class="round" data-act="prev" aria-label="Предыдущий месяц"' + (S.off <= 0 ? ' disabled' : '') + '>‹</button><p aria-live="polite">' + hint +
    (S.from ? ' <button type="button" class="link" data-act="clear">Сбросить</button>' : '') + '</p><button type="button" class="round" data-act="next" aria-label="Следующий месяц"' + (S.off >= lastOff ? ' disabled' : '') + '>›</button></div><div class="months">' + months +
    '</div><p class="fine">Под числом цена за ночь в тысячах рублей. Ночи на субботу и воскресенье дороже.</p>';
}

/* ---------- расчёт и форма ---------- */
function stepper(max) {
  return '<div class="guests"><span>' + gText(S.guests) + '</span><span><button type="button" class="round" data-act="less" aria-label="Меньше гостей"' + (S.guests < 2 ? ' disabled' : '') + '>−</button><button type="button" class="round" data-act="more" aria-label="Больше гостей"' + (S.guests >= max ? ' disabled' : '') + '>+</button></span></div>';
}
function bill(q) {
  const row = (a, b, k) => '<div' + (k ? ' class="' + k + '"' : '') + '><dt>' + a + '</dt><dd>' + b + '</dd></div>';
  return '<dl class="bill">' + q.groups.map(([p, n]) => row(nText(n) + ' по ' + rub(p), rub(p * n))).join('') +
    (q.disc ? row('Скидка ' + SITE.discount.pct + '% за ' + SITE.discount.nights + ' ночи и больше', '−' + rub(q.disc), 'good') : '') +
    (q.promo ? row('Промокод ' + esc(S.promo), '−' + rub(q.promo), 'good') : '') +
    EXTRAS.filter(x => S.extras.has(x.id)).map(x => row(x.t, x.p ? rub(x.p) : 'уточним')).join('') +
    row('Итого', rub(q.total), 'sum') + row('Предоплата ' + SITE.prepay + '% за проживание', rub(q.pre)) + '</dl>';
}
function message(q) {
  const x = EXTRAS.filter(e => S.extras.has(e.id)).map(e => e.t);
  return ['Новая бронь с сайта', 'Домик: ' + cabin(S.cabin).name, 'Заезд: ' + fmt(S.from) + ', выезд: ' + fmt(S.to) + ' (' + nText(q.n) + ')', 'Гостей: ' + S.guests,
    'Итого: ' + rub(q.total) + ', предоплата: ' + rub(q.pre) + ' (' + S.pay + ')', x.length ? 'Добавить: ' + x.join(', ') : '', 'Имя: ' + S.f.name, 'Телефон: ' + S.f.tel, S.f.note ? 'Комментарий: ' + S.f.note : ''].filter(Boolean).join('\n');
}
function summary() {
  const c = cabin(S.cabin), q = canBook(c, S.from, S.to) ? quote(c, S.from, S.to) : null;
  if (S.step === 'done' && q) return '<div class="done"><h3>' + (SITE.demo ? 'Пример готовой заявки' : 'Заявка готова') + '</h3><p>' + (SITE.demo ? 'Так её увидит администратор. Это концепт: домик не забронирован, данные никуда не отправлены.' : 'Отправьте сообщение в WhatsApp, и мы подтвердим даты.') + '</p><pre class="bubble">' + esc(message(q)) + '</pre>' +
    (SITE.demo ? '' : '<a class="btn wide" target="_blank" rel="noopener" href="' + SITE.wa + '?text=' + encodeURIComponent(message(q)) + '">Открыть WhatsApp</a>') + '<button type="button" class="btn ghost wide" data-act="again">Новое бронирование</button></div>';
  const head = '<h3>' + c.name + '</h3><p class="fine">' + c.area + ' м², до ' + c.max + ' гостей</p><div class="pair"><div><small>Заезд с ' + SITE.checkIn + '</small><b>' + (S.from ? fmt(S.from) : 'не выбран') + '</b></div><div><small>Выезд до ' + SITE.checkOut + '</small><b>' + (S.to ? fmt(S.to) : 'не выбран') + '</b></div></div>';
  if (S.step === 'form' && q) return head + bill(q) + '<form id="form"><label>Имя<input name="name" required autocomplete="name" value="' + esc(S.f.name || '') + '"></label><label>Телефон<input name="tel" type="tel" required autocomplete="tel" placeholder="+7 (___) ___-__-__" value="' + esc(S.f.tel || '') + '"></label><label>Комментарий<textarea name="note" rows="2">' + esc(S.f.note || '') + '</textarea></label>' +
    '<fieldset><legend>Чем внести предоплату</legend>' + ['СБП', 'Картой'].map(p => '<label class="opt"><input type="radio" name="pay" value="' + p + '"' + (S.pay === p ? ' checked' : '') + '>' + p + '</label>').join('') + '</fieldset>' +
    '<label class="opt"><input type="checkbox" name="ok" required' + (S.f.ok ? ' checked' : '') + '>Согласен на обработку персональных данных</label>' + (SITE.demo ? '<p class="fine">Это концепт: бронь не создаётся, введённые данные никуда не уходят.</p>' : '') + '<button class="btn wide">Забронировать</button><button type="button" class="btn ghost wide" data-act="back">Изменить даты</button></form>';
  return head + stepper(c.max) + (q ? '<fieldset class="ex"><legend>Добавить к отдыху</legend>' + EXTRAS.map(x => '<label class="opt"><input type="checkbox" data-extra="' + x.id + '"' + (S.extras.has(x.id) ? ' checked' : '') + '><span>' + x.t + '<small>' + (x.p ? rub(x.p) + ' ' + x.u : 'цену назовёт администратор') + '</small></span></label>').join('') + '</fieldset>' + bill(q) +
    (S.promo ? '<p class="fine">Промокод применён. <button type="button" class="link" data-act="nopromo">Убрать</button></p>' : '<div class="promo"><input id="promo" aria-label="Промокод" placeholder="Промокод" autocomplete="off"><button type="button" class="btn ghost" data-act="promo">Применить</button></div>' + (S.promoErr ? '<p class="err" role="alert">' + S.promoErr + '</p>' : '')) +
    '<button type="button" class="btn wide" data-act="form">Перейти к оформлению</button>' : '<p class="empty">Отметьте в календаре день заезда и день выезда, и здесь появится стоимость.</p>');
}
function widget() {
  return (S.lock ? '' : '<div class="pick" role="group" aria-label="Домик">' + CABINS.map(c => '<button type="button" data-cabin="' + c.id + '" aria-pressed="' + (c.id === S.cabin) + '"><img src="' + img(c.photos[0][0]) + '" alt=""><span><b>' + c.name + '</b>до ' + c.max + ' гостей</span></button>').join('') + '</div>') +
    '<div class="bk"><div class="cal">' + calendar() + '</div><aside class="sum">' + summary() + '</aside></div>';
}
/* перерисовка не должна сбивать фокус у тех, кто работает с клавиатуры */
const KEYS = ['data-day', 'data-act', 'data-cabin', 'data-extra', 'data-add'];
function refresh() {
  const el = document.activeElement, k = el && KEYS.find(a => el.hasAttribute && el.hasAttribute(a)), sel = k && '[' + k + '="' + el.getAttribute(k) + '"]';
  const box = $('#bk'); if (box) box.innerHTML = widget();
  $$('[data-offer]').forEach(e => { e.innerHTML = offer(cabin(e.dataset.offer)); });
  $$('[data-add]').forEach(b => { const on = S.extras.has(b.dataset.add); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Добавлено к брони' : 'Добавить к брони'; });
  if (sel) { const n = $(sel); if (n) n.focus({ preventScroll: true }); }
}
const reset = () => { S.from = S.to = null; S.step = 'pick'; };

/* ---------- страницы ---------- */
const minPrice = c => Math.min(...c.price);
/* если даты уже выбраны, карточка сразу отвечает: свободен домик или занят */
function offer(c) {
  if (S.from && S.to) {
    if (S.guests > c.max) return '<b class="no">Мест меньше, чем гостей</b><small>домик вмещает до ' + c.max + '</small>';
    if (!canBook(c, S.from, S.to)) return '<b class="no">Занят на ваши даты</b><small>' + fmt(S.from) + ' – ' + fmt(S.to) + '</small>';
    const q = quote(c, S.from, S.to); return '<b>' + rub(q.stay) + '</b><small>свободен, ' + nText(q.n) + '</small>';
  }
  return '<b>от ' + rub(minPrice(c)) + '</b><small>за ночь</small>';
}
function cabinCard(c) {
  const shot = c.photos[0];
  return `<article class="cabin ${c.id}"><a class="shots" href="#dom/${c.id}" aria-label="${c.name}: фото и описание"><img src="${img(shot[0])}" alt="${shot[1]}" loading="lazy"><span class="photo-link">Смотреть домик</span></a><div class="txt"><h3><a href="#dom/${c.id}">${c.name}</a></h3><ul class="spec"><li>${c.area} м²</li><li>до ${c.max} гостей</li></ul><p>${c.lead}</p><div class="buy"><div class="offer" data-offer="${c.id}">${offer(c)}</div><button type="button" class="btn ghost" data-choose="${c.id}">Выбрать даты</button></div></div></article>`;
}
const bookingBlock = title => '<section class="sec" id="booking"><div class="in"><h2>' + title + '</h2><p class="lead">Стоимость считается сразу. Чем дольше отдых, тем выгоднее: от ' + SITE.discount.nights + ' ночей скидка ' + SITE.discount.pct + '%.</p><div class="shell" id="bk"></div><p class="fine">Цены, занятые даты, скидка и предоплата здесь показаны для примера.</p></div></section>';

function reviewsBlock() {
  return '<section class="sec" id="reviews"><div class="in rev-top"><h2>Почему сюда возвращаются</h2><div class="rate"><a href="' + SITE.yandex + '" target="_blank" rel="noopener"><b>4,9</b><span>Яндекс Карты<small>88 оценок</small></span></a><div><b>9,8</b><span>101Hotels, из 10<small>17 отзывов</small></span></div></div></div>' +
    '<div class="line" id="line" tabindex="0" role="group" aria-label="Отзывы гостей, лента листается">' + REVIEWS.map(r => '<div class="hang"><article><img src="' + img(r.p) + '" alt="" loading="lazy"><h3>' + r.h + '</h3><p>' + r.t + '</p><footer>' + r.n + '<small>' + r.s + '</small></footer></article></div>').join('') + '</div>' +
    '<div class="in rev-foot"><p class="fine">Отзывы кратко пересказаны, полный текст на указанных площадках. На карточках фото базы.</p><div class="rev-nav"><button type="button" class="round" data-rev="-1" aria-label="Предыдущие отзывы">‹</button><button type="button" class="round" data-rev="1" aria-label="Следующие отзывы">›</button></div></div></section>';
}
/* стрелки гаснут на краях ленты и прячутся, если всё поместилось */
function syncLine() {
  const l = $('#line'); if (!l) return; const max = l.scrollWidth - l.clientWidth, [a, b] = $$('[data-rev]');
  a.disabled = l.scrollLeft < 4; b.disabled = l.scrollLeft > max - 4; a.parentElement.hidden = max < 4;
}
function home() {
  const opts = [1, 2, 3, 4, 5, 6].map(n => '<option value="' + n + '"' + (n === S.guests ? ' selected' : '') + '>' + gText(n) + '</option>').join('');
  return `<section class="hero" id="home">
    <div class="hero-pic"><img class="day" src="media/hero-forest.png" alt="Хвойный лес и горная долина в мягком вечернем свете — атмосферная визуализация" fetchpriority="high"></div>
    <div class="hero-content in"><div class="hero-txt">
      <p class="hero-location">Карачаево-Черкесия <span></span> Архыз</p>
      <h1>Уединение<br>среди сосен.</h1>
      <p class="hero-sub">Деревянные домики в сердце гор. Своя веранда, чистый воздух и время только для себя.</p>
      <a class="btn hero-cta" href="#home" data-to="cabins">Найти свой домик</a>
    </div></div>
    <span class="image-note">Атмосферная визуализация</span>
    <form class="search" id="search"><label>Заезд<input type="date" name="from" min="${TODAY}" max="${LAST}" value="${S.from || ''}" required></label><label>Выезд<input type="date" name="to" min="${add(TODAY,1)}" max="${LAST}" value="${S.to || ''}" required></label><label>Гости<select name="guests">${opts}</select></label><button class="btn">Проверить даты</button><p class="err" id="search-err" role="alert" hidden></p></form>
  </section>
  <section class="intro sec" id="intro"><div class="in">
    <div class="intro-head"><h2>Ближе к природе.<br>Дальше от суеты.</h2><p class="lead">Millenium — отдых в тихой части Архыза у подножия горы. Здесь можно проснуться среди сосен, провести день в горах и вернуться в тепло своего дома.</p></div>
    <div class="intro-gallery">
      <figure class="intro-figure forest-figure"><img src="media/forest.jpg" loading="lazy" alt="Дорога среди высоких сосен"><figcaption>Сосновый лес</figcaption></figure>
      <figure class="intro-figure cabin-figure"><img src="media/dusk.jpg" loading="lazy" alt="Деревянные домики с тёплыми огнями"><figcaption>Вечер на веранде</figcaption></figure>
      <figure class="intro-figure terrace-figure"><img src="media/shale-1.jpg" loading="lazy" alt="Крытая веранда домика"><figcaption>Пространство для себя</figcaption></figure>
    </div>
    <div class="stay-notes"><span>Отдельные домики</span><span>Своя кухня и веранда</span><span>Мангал у каждого домика</span><span>Баня и сибирский чан</span></div>
  </div></section>
  <section class="sec stay" id="cabins"><div class="in"><div class="section-head"><h2>Ваш дом в горах</h2><p class="lead">Три варианта для отдыха вдвоём, с семьёй или друзьями.</p></div><div class="cabins">${CABINS.map(cabinCard).join('')}</div></div></section>
  <section class="evening" id="evening">
    <div class="evening-main">
      <figure class="evening-photo"><img class="evening-dim" src="media/night-wide.jpg" alt="Домики Millenium вечером" loading="lazy"><img class="evening-bright" src="media/night-wide.jpg" alt="" loading="lazy"><div class="evening-caption"><span class="scene-lamp" aria-hidden="true"></span>Вечер на территории Millenium</div></figure>
      <div class="evening-copy"><p class="eyebrow">После дня в горах</p><h2>Когда загораются<br>огни.</h2><p class="lead">Прогреться в бане или чане, посидеть у костра и услышать, как стихает лес. Для детей на территории — качели и батут.</p><button type="button" id="light" class="light" aria-pressed="false"><i aria-hidden="true"></i><span>Зажечь огни</span></button></div>
    </div>
    <div class="in wellness"><div class="wellness-photos"><figure><img src="media/banya-1.jpg" alt="Парная с деревянными полками" loading="lazy"><figcaption>Баня на дровах</figcaption></figure><figure><img src="media/fire.jpg" alt="Костровая зона с креслами среди сосен" loading="lazy"><figcaption>Вечера у костра</figcaption></figure></div>
    <ul class="wellness-list">${EXTRAS.map(x=>`<li><div><h3>${x.t}</h3><p>${x.x}</p></div><div class="eve-buy"><b>${x.p ? rub(x.p):'По запросу'}</b><button type="button" class="btn ghost" data-add="${x.id}" aria-pressed="false">Добавить к брони</button></div></li>`).join('')}</ul></div>
  </section>
  ${bookingBlock('Запланируйте свой отдых')}
  <section class="sec surroundings" id="place"><div class="in place"><div class="place-copy"><p class="eyebrow">Окрестности</p><h2>Лес, горы<br>и тишина.</h2><p class="lead">В стороне от главной улицы, но недалеко от привычной инфраструктуры. По утрам здесь можно увидеть белок, а до магазинов дойти пешком.</p><dl class="near">${NEAR.map(n=>`<div><dt>${n[0]}</dt><dd>${n[1]}</dd></div>`).join('')}</dl></div><div class="place-visual"><figure class="place-landscape"><img src="media/valley.jpg" alt="Горная долина Архыза" loading="lazy"><figcaption class="landscape-caption">Горы Архыза</figcaption><div class="locator-mark" aria-hidden="true"></div></figure><figure class="place-small"><img src="media/yard.jpg" alt="Домики и мангал среди леса" loading="lazy"><figcaption>Территория Millenium</figcaption></figure></div></div></section>
  ${reviewsBlock()}
  <section class="sec" id="faq"><div class="in faq"><div><p class="eyebrow">Информация для гостей</p><h2>Перед поездкой</h2></div><div>${FAQ.map(f=>`<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}</div></div></section>
  <section class="sec" id="contacts"><div class="in contacts"><div><h2>До встречи<br>в Архызе.</h2><p>${SITE.address}</p><a class="tel" href="tel:${SITE.tel}">${SITE.phone}</a><p>Администратор на связи круглосуточно.</p><div class="btns"><a class="btn" href="${SITE.wa}" target="_blank" rel="noopener">WhatsApp</a><a class="btn ghost" href="${SITE.tg}" target="_blank" rel="noopener">Telegram</a></div></div><iframe title="Millenium на карте" loading="lazy" src="https://yandex.ru/map-widget/v1/?ll=${SITE.ll}&z=16&ol=biz&oid=${SITE.org}"></iframe></div></section>`;
}
function cabinPage(c) {
  return '<section class="sec page"><div class="in"><a class="link" href="#home" data-to="cabins">Все домики</a><h1>' + c.name + '</h1><p class="lead">' + c.text + '</p><div class="gal' + (c.photos.length < 5 ? ' few' : '') + '">' + c.photos.map((p, i) => i < 5 ? '<button type="button" data-photo="' + i + '" aria-label="Открыть фото: ' + p[1] + '"><img src="' + img(p[0]) + '" alt="' + p[1] + '">' + (i === 4 && c.photos.length > 5 ? '<span>Все ' + c.photos.length + ' фото</span>' : '') + '</button>' : '').join('') + '</div>' +
    '<div class="about"><dl class="near"><div><dt>Площадь</dt><dd>' + c.area + ' м²</dd></div><div><dt>Вместимость</dt><dd>до ' + c.max + ' гостей</dd></div><div><dt>Комнаты</dt><dd>' + c.rooms + '</dd></div><div><dt>Спальные места</dt><dd>' + c.beds + '</dd></div></dl><ul class="inside">' + INSIDE.map(x => '<li>' + x + '</li>').join('') + '</ul></div></div></section>' + bookingBlock('Когда приедете?') +
    '<section class="sec"><div class="in"><h2>Другие домики</h2><div class="cabins two">' + CABINS.filter(x => x !== c).map(x => cabinCard(x).replace('cabin shale', 'cabin')).join('') + '</div></div></section>';
}
let pending = null;
const scrollToId = (id, smooth) => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: smooth && !calm ? 'smooth' : 'auto' }); };
function render() {
  const m = /^#dom\/(\w+)/.exec(location.hash), c = m && cabin(m[1]);
  S.lock = !!c;
  document.documentElement.dataset.page = c ? "detail" : "home";
  if (c) choose(c.id);
  $('#app').innerHTML = c ? cabinPage(c) : home();
  document.title = c ? c.name + ' · Millenium, Архыз' : 'Millenium — уединение среди сосен';
  refresh(); drawGarland(); syncLight(); watchFab(); syncLine(); decorate();
  if ($('#line')) $('#line').addEventListener('scroll', syncLine, { passive: true });
  if (pending) { const id = pending; pending = null; requestAnimationFrame(() => scrollToId(id)); } else scrollTo(0, 0);
}
function go(id) { if (/^#dom\//.test(location.hash) && !(S.lock && id === 'booking')) { pending = id; location.hash = 'home'; } else scrollToId(id, true); }
/* выбор домика: даты сохраняем, если он на них свободен */
function choose(id) { const c = cabin(id); S.cabin = id; S.guests = Math.min(S.guests, c.max); S.step = 'pick'; if (S.from && !(S.to ? canBook(c, S.from, S.to) : isFree(c, S.from))) reset(); }
let io;
function watchFab() {
  if (io) io.disconnect(); const seen = new Set();
  io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); $('#fab').classList.toggle('away', seen.size > 0); });
  ['.hero', '#booking'].map(s => $(s)).filter(Boolean).forEach(e => io.observe(e));
}

/* ---------- просмотр фото ---------- */
let lbI = 0;
function lightbox() {
  const p = cabin(S.cabin).photos, d = $('#lb');
  d.innerHTML = '<figure><img src="' + img(p[lbI][0]) + '" alt="' + p[lbI][1] + '"><figcaption>' + p[lbI][1] + ', ' + (lbI + 1) + ' из ' + p.length + '</figcaption></figure><button type="button" class="round prev" data-lb="-1" aria-label="Предыдущее фото">‹</button><button type="button" class="round next" data-lb="1" aria-label="Следующее фото">›</button><button type="button" class="round close" data-lb="0" aria-label="Закрыть">×</button>';
  if (!d.open) d.showModal();
}
const lbMove = n => { const len = cabin(S.cabin).photos.length; lbI = (lbI + n + len) % len; lightbox(); };
$('#lb').addEventListener('keydown', e => { if (e.key === 'ArrowRight') lbMove(1); if (e.key === 'ArrowLeft') lbMove(-1); });

/* ---------- телефон ---------- */
const digits = v => { let d = v.replace(/\D/g, ''); if (/^[78]/.test(d)) d = d.slice(1); return d.slice(0, 10); };
function maskTel(el) {
  const n = digits(el.value);
  el.value = n ? '+7 (' + n.slice(0, 3) + (n.length > 3 ? ') ' + n.slice(3, 6) : '') + (n.length > 6 ? '-' + n.slice(6, 8) : '') + (n.length > 8 ? '-' + n.slice(8) : '') : el.value.startsWith('+') ? '+7' : '';
  el.setCustomValidity(/^[3-9]\d{9}$/.test(n) ? '' : 'Введите номер полностью: +7 и 10 цифр');
}

/* ---------- события ---------- */
function setMenu(open) { $('#nav').classList.toggle('open', open); $('#burger').setAttribute('aria-expanded', open); $('#burger').textContent = open ? 'Закрыть' : 'Меню'; }
const ACT = {
  prev() { S.off--; }, next() { S.off++; }, clear() { reset(); }, less() { S.guests--; }, more() { S.guests++; },
  form() { S.step = 'form'; }, back() { S.step = 'pick'; }, nopromo() { S.promo = ''; },
  again() { reset(); S.extras.clear(); S.promo = ''; },
  promo() { const v = $('#promo').value.trim().toUpperCase(); if (Object.hasOwn(SITE.promo, v)) { S.promo = v; S.promoErr = ''; } else S.promoErr = v ? 'Такого промокода нет. Проверьте написание.' : 'Введите промокод.'; }
};
const saveForm = () => { const f = $('#form'); if (f) S.f = { name: f.elements.name.value.trim(), tel: f.elements.tel.value, note: f.elements.note.value.trim(), ok: f.elements.ok.checked }; };
document.addEventListener('click', e => {
  if (e.target.id === 'lb') { e.target.close(); return; }
  const t = e.target.closest('button,a'); if (!t) return; const d = t.dataset;
  if (t.id === 'light') return toggleLight();
  if (t.id === 'burger') return setMenu(!$('#nav').classList.contains('open'));
  if (d.to) { e.preventDefault(); setMenu(false); return go(d.to); }
  if (d.lb !== undefined) return +d.lb ? lbMove(+d.lb) : $('#lb').close();
  if (d.rev) { const l = $('#line'); l.scrollBy({ left: d.rev * l.firstElementChild.offsetWidth, behavior: calm ? 'auto' : 'smooth' }); return; }
  if (d.photo !== undefined) { lbI = +d.photo; return lightbox(); }
  if (d.choose) { choose(d.choose); refresh(); if (S.lock) { pending = 'booking'; location.hash = 'dom/' + d.choose; } else scrollToId('booking', true); return; }
  if (d.add) { S.extras.has(d.add) ? S.extras.delete(d.add) : S.extras.add(d.add); return refresh(); }
  if (d.day) {
    const c = cabin(S.cabin);
    if (canEnd(c, d.day)) S.to = d.day; else if (isFree(c, d.day)) { S.from = d.day; S.to = null; }
    S.step = 'pick'; return refresh();
  }
  if (d.cabin) { choose(d.cabin); return refresh(); }
  if (d.act) { saveForm(); ACT[d.act](); refresh(); if (d.act === 'form') { $('.sum').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); $('#form [name=name]').focus({ preventScroll: true }); } }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.extra) { t.checked ? S.extras.add(t.dataset.extra) : S.extras.delete(t.dataset.extra); refresh(); }
  if (t.name === 'pay') S.pay = t.value;
  if (t.name === 'from' && t.value) { const to = t.form.elements.to; to.min = add(t.value, 1); if (!to.value || to.value <= t.value) to.value = add(t.value, 2); }
});
document.addEventListener('input', e => { if (e.target.name === 'tel') maskTel(e.target); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'promo') { e.preventDefault(); $('[data-act=promo]').click(); } if (e.key === 'Escape') setMenu(false); });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'form') { saveForm(); S.step = 'done'; refresh(); $('.sum').scrollIntoView({ block: 'nearest' }); return; }
  if (f.id === 'search') {
    const a = f.elements.from.value, b = f.elements.to.value, err = $('#search-err');
    err.hidden = b > a; if (b <= a) { err.textContent = 'Дата выезда должна быть позже заезда.'; return; }
    S.from = a; S.to = b; S.guests = +f.elements.guests.value; S.step = 'pick';
    const t = day(TODAY), x = day(a); S.off = Math.min(lastOff, (x.getFullYear() - t.getFullYear()) * 12 + x.getMonth() - t.getMonth());
    const ok = CABINS.find(c => c.max >= S.guests && canBook(c, a, b));
    if (ok) { S.cabin = ok.id; refresh(); scrollToId('cabins', true); }
    else { reset(); refresh(); err.hidden = false; err.textContent = 'На эти даты всё занято. Попробуйте сдвинуть заезд на день-два.'; }
  }
});
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { drawGarland(); syncLine(); }, 120); });
addEventListener('hashchange', render);
render();

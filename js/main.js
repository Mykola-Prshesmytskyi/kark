// Запуск, екран дня, імпорт, налаштування.
import { S, save, setting, status, sync, listen, isBlank, backup, restore, wipe } from './store.js';
import * as P from './program.js';
import { $, A, F, views, go, back, render, here, sheet, closeSheet, esc, f, day, long, many, say, empty, head, icon, weekdays, toast, copyText } from './ui.js';
import * as tg from './tg.js';
import { tickRest } from './gym.js';
import './past.js';
import { tickTimer, block } from './life.js';
import { PROMPT, report } from './ai.js';

const active = () => S.program && !S.program.empty;
let loading = tg.cloud && isBlank();

// ---- день
function words(t, pl) {
  if (S.live) return ['watch', `«${esc(S.live.title)}» ще триває.`];
  const w = P.week(t), d = pl.training[0];
  if (S.program.start > t) return ['watch', `Програма стартує ${long(S.program.start)}.`];
  if (S.program.weeks && w > S.program.weeks) return ['record', 'Програму пройдено. Скопіюй звіт для АІ й закинь наступну.'];
  if (d) {
    if (S.workouts.some(x => x.date === t && x.day === d.id)) return ['watch', 'Зал закрито. Відпочивай.'];
    const m = P.missed(), lim = S.program.reminders?.missed_days || 2;
    if (m >= lim) return ['caw', `Пропущено ${many(m, 'тренування', 'тренування', 'тренувань')}. ${esc(d.title)} чекає.`];
    const e = d.exercises[0], s = P.suggest(e, d.id);
    if (!s.w) return ['watch', `Сьогодні ${esc(d.title)}. Починай.`];
    return ['watch', `${esc(e.title)}: сьогодні ${f(s.w)}.${s.last ? ` Минулого разу ${f(P.top(s.last.sets))} на ${Math.max(...s.last.sets.filter(x => x.w === P.top(s.last.sets)).map(x => x.r))}.` : ''}`];
  }
  if (pl.cardio[0]) return ['watch', `Сьогодні ${esc(pl.cardio[0].title.toLowerCase())}, ${P.minutes(pl.cardio[0])} хв.`];
  return ['sleep', 'Сьогодні не тягаєш.'];
}
views.today = ({ d }) => {
  const now = P.iso(), t = d || now, set = `<button class="icb" data-a="go" data-v="settings" aria-label="Налаштування">${icon('set')}</button>`;
  if (loading) return head('Карк') + '<p class="mut">Дістаю твої дані з Telegram…</p>';
  if (!active()) return head('Карк', '', set) + empty('Порожньо', 'Скопіюй промпт, віддай його АІшці, а готовий JSON закинь сюди.', '<button class="btn" data-a="go" data-v="import">Закинути програму</button><button class="btn q" data-a="prompt">Скопіювати промпт для АІ</button><button class="btn q" data-a="demo">Спробувати на прикладі</button>');
  const pl = P.plan(t), m = P.monday(t), w = P.week(t), [pose, text] = words(now, P.plan(now)), past = t <= now, on = t === now ? '' : `data-d="${t}"`, extra = S.workouts.filter(x => x.date === t && !pl.training.some(k => k.id === x.day));
  const read = S.pages.filter(x => x.date === t).reduce((a, x) => a + x.n, 0), bk = S.books.find(b => b.status === 'reading');
  const rows = [
    ...pl.training.map(x => { const ok = S.workouts.some(k => k.date === t && k.day === x.id); return `<button class="row" data-a="go" data-v="day" data-id="${esc(x.id)}" ${on}><i class="ck ${ok ? 'on' : ''}"></i><span class="g"><b>${esc(x.title)}</b><small>${many(x.exercises.length, 'вправа', 'вправи', 'вправ')}, близько ${P.estimate(x)} хв</small></span></button>`; }),
    ...extra.map(x => `<button class="row" data-a="go" data-v="entry" data-id="${x.id}"><i class="ck on"></i><span class="g"><b>${esc(x.title)}</b><small>${many(x.ex.length, 'вправа', 'вправи', 'вправ')}, поза розкладом</small></span></button>`),
    ...pl.cardio.map(x => `<button class="row" data-a="go" data-v="cardio" data-id="${esc(x.id)}" ${on}><i class="ck ${S.cardio.some(k => k.date === t && k.sid === x.id) ? 'on' : ''}"></i><span class="g"><b>${esc(x.title)}</b><small>${P.KIND[x.kind]}, ${P.minutes(x)} хв</small></span></button>`),
    ...pl.language.map(x => block(x, t)),
    ...(pl.pages && past ? [`<button class="row" data-a="page" ${on}><i class="ck ${read >= pl.pages ? 'on' : ''}"></i><span class="g"><b>Читати ${many(pl.pages, 'сторінку', 'сторінки', 'сторінок')}</b><small>${read ? `є ${read}. ` : ''}${bk ? esc(bk.title) : 'обери книгу'}</small></span></button>`] : [])];
  const undone = pl.training.find(x => !S.workouts.some(k => k.date === t && k.day === x.id)), short = s => s.length > 16 ? 'тренування' : s;
  const next = t === now && pl.training.find(x => !S.workouts.some(k => k.date === t && k.day === x.id));
  return head(`${P.DAY[P.wd(t)]}, ${long(t)}`, '', set)
    + `<div class="wn"><button data-a="week" data-n="-7" aria-label="Минулий тиждень">${icon('prev')}</button><span>${w < 1 ? 'До старту програми' : S.program.weeks && w <= S.program.weeks ? `Тиждень ${w} з ${S.program.weeks}` : `Тиждень ${w}`}</span><button data-a="week" data-n="7" aria-label="Наступний тиждень">${icon('next')}</button></div>`
    + `<div class="wk">${P.DAYS.map((k, i) => { const s = P.shift(m, i), q = P.plan(s), z = q.training.length ? 'sq' : q.cardio.length ? 'ci' : 'li', ok = S.workouts.some(x => x.date === s) || S.cardio.some(x => x.date === s); return `<button data-a="pickDay" data-d="${s}" ${s === t ? 'aria-current="date"' : ''} aria-label="${P.DAY[k]}, ${long(s)}${ok ? ', зроблено' : ''}">${P.SHORT[i]}<i class="${z} ${ok ? 'ok' : ''}"></i></button>`; }).join('')}</div>`
    + (t === now ? say(pose, text) : '') + `<section>${rows.join('') || '<p class="mut">На цей день нічого не заплановано.</p>'}</section>`
    + (t < now ? `${undone ? '' : `<button class="btn q" data-a="past" data-d="${t}" ${pl.training.length ? 'data-day=""' : ''}>Записати ${pl.training.length || extra.length ? 'ще одне ' : ''}тренування</button>`}<button class="btn q" data-a="pickDay" data-d="${now}">До сьогодні</button>` : '')
    + (S.live ? `<div class="foot"><button class="btn" data-a="go" data-v="${S.live.kind === 'gym' ? 'work' : 'timer'}">Повернутися до «${esc(S.live.title)}»</button></div>`
      : next ? `<div class="foot"><button class="btn" data-a="startDay" data-id="${esc(next.id)}">Почати ${esc(short(next.title))}</button></div>`
      : undone && t < now ? `<div class="foot"><button class="btn" data-a="past" data-day="${esc(undone.id)}" data-d="${t}">Записати, що зробив</button></div>`
        : S.program.weeks && w > S.program.weeks && t === now ? '<div class="foot"><button class="btn" data-a="report">Звіт для АІ</button><button class="btn q" data-a="go" data-v="import">Закинути нову програму</button></div>' : '');
};
A.week = ({ n }) => A.pickDay({ d: P.shift(here().p.d || P.iso(), +n) });
A.pickDay = ({ d }) => { here().p = d === P.iso() ? {} : { d }; tg.hit(); render(); };

// ---- імпорт
let draft = '', res = null;
views.import = () => head('Програма', 'JSON від АІ: зал, кардіо, мова, книги. Разом або окремо.')
  + (res ? preview() : `<section><label class="btn file">Вибрати файл<input type="file" id="file"></label><label>Або встав текст<textarea id="json" rows="7" spellcheck="false" placeholder='{ "format": "kark/1", … }'>${esc(draft)}</textarea></label><button class="btn q" data-a="check">Перевірити текст</button></section>
  <section><h2>Ще нема файлу?</h2><p>Скопіюй промпт, допиши про себе й віддай будь-якій АІшці.</p><button class="btn q" data-a="prompt">Промпт для всієї програми</button><button class="btn q" data-a="langai">План тільки для мови</button>${S.workouts.length ? '<button class="btn q" data-a="report">Звіт для АІ за 4 тижні</button>' : ''}</section>`);
views.import.after = () => {
  $('#file')?.addEventListener('change', async e => { const x = e.target.files[0]; if (!x) return; if (x.size > 5e6) return toast('Файл завеликий'); load(await x.text()); });
  $('#json')?.addEventListener('input', e => { draft = e.target.value; });
};
function load(t) { draft = t; res = P.parse(t); tg.hit(res.errors.length ? 'heavy' : 'medium'); render(); $('#view').scrollTop = 0; }
A.check = () => { const t = $('#json').value; if (!t.trim()) return toast('Спершу встав текст'); load(t); };
A.again = () => { res = null; render(); };
A.errCopy = () => copyText('Застосунок не прийняв твій JSON. Виправ і віддай увесь файл ще раз, тільки JSON:\n' + res.errors.map(e => '- ' + e).join('\n'));
function preview() {
  if (res.errors.length) return `<div class="bad"><h2>Файл не підходить</h2><ul>${res.errors.slice(0, 8).map(e => `<li>${esc(e)}</li>`).join('')}</ul>${res.errors.length > 8 ? `<p>І ще ${res.errors.length - 8}.</p>` : ''}</div><p class="mut">Нічого не змінено. Віддай помилки АІшці, вона виправить.</p><button class="btn" data-a="errCopy">Скопіювати помилки для АІ</button><button class="btn q" data-a="again">Спробувати ще раз</button>`;
  if (res.backup) { const b = res.backup, n = (b.workouts || []).length; return `<section><div class="row"><span class="g"><b>Резервна копія</b><small>${b.made ? day(P.iso(new Date(b.made))) + ', ' : ''}${many(n, 'тренування', 'тренування', 'тренувань')}, ${many((b.books || []).length, 'книга', 'книги', 'книг')}, ${many((b.notes || []).length, 'нотатка', 'нотатки', 'нотаток')}</small></span></div></section><p class="mut">Записи додадуться до наявних. Якщо запис є в обох місцях, лишиться новіший.</p><button class="btn" data-a="restore">Відновити</button><button class="btn q" data-a="again">Скасувати</button>`; }
  const p = res.program, x = p.training?.days.flatMap(d => d.exercises) || [], r = [];
  if (p.training) r.push(['Тренування', `${many(p.training.days.length, 'день', 'дні', 'днів')}, ${many(x.length, 'вправа', 'вправи', 'вправ')}, ${many(x.reduce((a, e) => a + e.alternatives.length, 0), 'заміна', 'заміни', 'замін')}`]);
  if (p.cardio) r.push(['Кардіо', `${many(p.cardio.sessions.length, 'сесія', 'сесії', 'сесій')} на тиждень`]);
  if (p.language) r.push(['Мова', `${esc(p.language.title)}, ${Object.values(p.language.week).flat().reduce((a, b) => a + b.minutes, 0)} хв на тиждень`]);
  if (p.books) r.push(['Книги', `у черзі ${p.books.queue.length}${p.books.year_goal ? `, ціль на рік ${p.books.year_goal}` : ''}`]);
  if (p.reminders) r.push(['Нагадування', Object.entries(RN).filter(([k]) => p.reminders[k]).map(([k, n]) => `${n.toLowerCase()} ${p.reminders[k]}`).join(', ') || 'без часу']);
  const known = new Set(x.filter(e => P.history(e.id).length).map(e => e.id)).size, kept = active() ? [['training', 'тренування'], ['cardio', 'кардіо'], ['language', 'мова'], ['books', 'книги']].filter(([k]) => S.program[k] && !p[k]).map(k => k[1]) : [];
  return `<h2>${esc(p.title)}</h2><p class="mut">${p.start ? 'з ' + long(p.start) : 'зі сьогодні'}${p.weeks ? ', ' + many(p.weeks, 'тиждень', 'тижні', 'тижнів') : ''}</p><section>${r.map(([a, b]) => `<div class="row"><i class="ck on"></i><span class="g"><b>${a}</b><small>${b}</small></span></div>`).join('')}</section>`
    + (known ? `<p class="hint">${many(known, 'вправа', 'вправи', 'вправ')} уже є в історії, графік продовжиться.</p>` : '') + (kept.length ? `<p class="hint">Не зміниться: ${kept.join(', ')}.</p>` : '')
    + '<div class="foot"><button class="btn" data-a="install">Почати програму</button><button class="btn q" data-a="again">Вибрати інший файл</button></div>';
}
A.install = async () => { if (S.live && !await tg.confirmBox('Зараз триває тренування. Замінити програму й кинути його?')) return; if (S.live) { S.live = null; tg.guardClose(false); tg.awake(false); } P.install(res.program); const rem = res.program.reminders; res = null; draft = ''; tg.hit('heavy'); go('today'); toast(rem ? 'Програму завантажено. Час нагадувань додай у календар у налаштуваннях.' : 'Програму завантажено'); };
A.restore = () => { restore(res.backup); res = null; draft = ''; go('today'); toast('Дані відновлено'); };
A.prompt = () => copyText(PROMPT, 'Промпт скопійовано. Допиши про себе й віддай АІшці.');
A.report = () => copyText(report(), 'Звіт скопійовано. Віддай його АІшці.');
A.demo = async () => { try { const r = await fetch('example.json'); const t = await r.text(), j = JSON.parse(t); j.start = P.monday(P.iso()); go('import'); load(JSON.stringify(j)); } catch { toast('Не вдалося відкрити приклад'); } };

// ---- нагадування через календар телефону: чистий GitHub Pages сам писати не вміє
const RN = { training: 'Зал', cardio: 'Кардіо', language: 'Мова', books: 'Книги' };
const BY = { mon: 'MO', tue: 'TU', wed: 'WE', thu: 'TH', fri: 'FR', sat: 'SA', sun: 'SU' };
export function events() {
  const p = S.program, R = p?.reminders || {}, o = [], add = (time, title, days, note) => { if (time && days.length) o.push({ t: time, s: title, d: P.DAYS.filter(d => days.includes(d)).map(d => BY[d]), n: note || '' }); };
  for (const d of p?.training?.days || []) add(R.training, 'Карк: ' + d.title, d.weekdays, d.exercises.map(e => e.title).join(', '));
  for (const c of p?.cardio?.sessions || []) add(R.cardio, 'Карк: ' + c.title, c.weekdays, P.minutes(c) + ' хв');
  const g = {}; for (const [d, l] of Object.entries(p?.language?.week || {})) if (l.length) (g[l.map(b => `${P.SKILL[b.skill].toLowerCase()} ${b.minutes} хв`).join(', ')] ??= []).push(d);
  for (const [k, d] of Object.entries(g)) add(R.language, `Карк: ${p.language.title}, ${k}`, d);
  if (p?.books) add(R.books, p.books.pages_per_day ? `Карк: прочитати ${p.books.pages_per_day} сторінок` : 'Карк: почитати', P.DAYS);
  return o;
}
A.calendar = () => {
  const e = events(); if (!e.length) return toast('У програмі нема часу нагадувань');
  const from = S.program.start > P.iso() ? S.program.start : P.iso(), to = S.program.weeks ? P.shift(P.monday(S.program.start), S.program.weeks * 7 - 1) : P.shift(from, 365);
  const b = new TextEncoder().encode(JSON.stringify({ f: from, u: to < from ? P.shift(from, 56) : to, e }));
  tg.openLink(new URL('remind.html', location.href).href.split(/[?#]/)[0] + '#' + btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''));
};

// ---- налаштування
views.settings = () => {
  const R = S.program?.reminders || {}, e = active() ? events() : [], BD = Object.fromEntries(Object.entries(BY).map(([a, b]) => [b, a]));
  return head('Налаштування')
    + `<section><h2>Програма</h2><button class="btn" data-a="go" data-v="import">Закинути JSON</button><button class="btn q" data-a="prompt">Скопіювати промпт для АІ</button>${S.workouts.length || S.study.length || S.cardio.length ? '<button class="btn q" data-a="report">Звіт для АІ за 4 тижні</button>' : ''}${S.prev ? `<button class="btn q" data-a="undo">Повернути «${esc(S.prev.title)}»</button>` : ''}</section>`
    + `<section><h2>Сигнал після відпочинку</h2><button class="row" data-a="sound" role="switch" aria-checked="${S.set.sound}"><i class="ck ${S.set.sound ? 'on' : ''}"></i><span class="g"><b>Каркати вголос</b><small>Вібрація є і без звуку</small></span></button><button class="btn q" data-a="test">Перевірити сигнал</button><p class="mut">Сигнал спрацює, поки застосунок відкритий на екрані. Під час тренування Карк просить телефон не гасити екран.</p></section>`
    + `<section><h2>Нагадування</h2>${e.length ? e.map(x => `<div class="row"><span class="g"><b>${esc(x.s.replace('Карк: ', ''))}</b><small>${x.d.length === 7 ? 'щодня' : weekdays(x.d.map(d => BD[d]))}</small></span><span class="num">${x.t}</span></div>`).join('') + '<button class="btn q" data-a="calendar">Додати в календар телефону</button><p class="mut">Нагадає календар, навіть коли Telegram закритий. Після зміни програми додай ще раз, а старі події видали.</p>' : '<p class="mut">Час задається в JSON, у розділі reminders.</p>'}</section>`
    + `<section><h2>Гриф</h2><div class="chips" role="group" aria-label="Вага грифа">${[20, 15, 10].map(k => `<button data-a="barw" data-k="${k}" aria-pressed="${S.set.bar === k}">${k} кг</button>`).join('')}</div></section>`
    + `<section><h2>Дані</h2><p class="${status.bad || status.full ? 'err' : 'mut'}" id="sync">${esc(status.full ? 'Пам’ять пристрою заповнена, нові записи не зберігаються' : status.text)}</p>${tg.cloud ? '<button class="btn q" data-a="sync">Синхронізувати зараз</button>' : ''}<button class="btn q" data-a="backup">Скопіювати резервну копію</button><p class="mut">Щоб відновити, встав копію туди ж, куди й програму.</p><button class="btn q dg" data-a="wipe">Стерти все</button></section>`;
};
A.sound = () => { setting('sound', !S.set.sound); tg.arm(); render(); };
A.test = () => { tg.arm(); tg.ring(); if (S.set.sound) tg.caw(3); };
A.barw = ({ k }) => { setting('bar', +k); render(); };
A.sync = async () => { toast('Синхронізую…'); await sync(); render(); toast(status.bad ? 'Не вдалося' : 'Готово'); };
A.backup = () => copyText(backup(), 'Копію скопійовано. Збережи її, наприклад, в «Обране».');
A.undo = async () => { if (await tg.confirmBox(`Повернути «${S.prev.title}»? Історія лишиться.`)) { P.undoInstall(); go('today'); } };
A.wipe = async () => { if (await tg.confirmBox('Стерти програму, історію, книги й нотатки на всіх пристроях?') && await tg.confirmBox('Точно? Повернути можна буде тільки з резервної копії.')) { wipe(); tg.awake(false); tg.guardClose(false); go('today'); } };

// ---- запуск
listen(k => {
  if (k === 'status') { const s = $('#sync'); if (s) { s.textContent = status.text; s.className = status.bad ? 'err' : 'mut'; } return; }
  // не перемальовуємо екран, поки людина друкує
  if (!$('#view').contains(document.activeElement) || !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) render();
});
tg.start(back, () => { if (here().v !== 'settings') go('settings'); });
render();
if (S.live) { tg.guardClose(true); if (S.live.kind === 'gym') go('work'); else go('timer'); }
if (tg.cloud) sync().finally(() => { if (loading) { loading = false; render(); } });
let today = P.iso();
setInterval(() => { tickRest(); tickTimer(); if (P.iso() !== today) { today = P.iso(); if (here().v === 'today') render(); } }, 250);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tickRest(); tickTimer(); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

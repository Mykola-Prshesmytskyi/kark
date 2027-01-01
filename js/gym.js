// Зал: програма, тренування, відпочинок, прогрес.
import { S, save, put, drop, uid } from './store.js';
import * as P from './program.js';
import { $, A, F, views, go, back, swap, render, sheet, closeSheet, esc, f, val, mm, day, many, crow, reps, weekdays, head, empty, plates, plateText, field, toast, here } from './ui.js';
import * as tg from './tg.js';

const dayBy = id => S.program?.training?.days.find(d => d.id === id);
const L = () => S.live?.kind === 'gym' ? S.live : null;
const STEP = { barbell: 2.5, dumbbell: 1, belt: 1.25, machine: 2.5, cable: 2.5, bodyweight: 1.25 };
const kg = (e, w) => w ? f(w) + ' кг' : e === 'bodyweight' || e === 'belt' ? 'своя вага' : f(w) + ' кг';

// ---- вкладка
views.gym = () => {
  const T = S.program?.training, C = S.program?.cardio, ids = [...new Set(P.sorted().reverse().flatMap(w => w.ex.map(e => e.id)))];
  const w = P.week();
  return head(T ? esc(T.title) : 'Зал', T && w ? (w < 1 ? 'Ще не стартувала' : S.program.weeks ? `Тиждень ${Math.min(w, S.program.weeks)} з ${S.program.weeks}` : `Тиждень ${w}`) : '')
    + (L() ? `<button class="btn" data-a="go" data-v="work">Повернутися до «${esc(L().title)}»</button>` : '')
    + (!T && !C ? empty('Програми ще нема', 'Закинь JSON з тренуваннями, і тут з’являться дні та вправи.', '<button class="btn" data-a="go" data-v="import">Закинути програму</button>') : '')
    + (T ? `<section>${T.days.map(d => { const last = P.sorted().filter(x => x.day === d.id).at(-1); return `<button class="row" data-a="go" data-v="day" data-id="${esc(d.id)}"><span class="wd">${weekdays(d.weekdays)}</span><span class="g"><b>${esc(d.title)}</b><small>${many(d.exercises.length, 'вправа', 'вправи', 'вправ')}, близько ${P.estimate(d)} хв${last ? ', було ' + day(last.date) : ''}</small></span></button>`; }).join('')}</section>` : '')
    + (C ? `<section><h2>${esc(C.title)}</h2>${C.sessions.map(c => `<button class="row" data-a="go" data-v="cardio" data-id="${esc(c.id)}"><span class="wd">${weekdays(c.weekdays)}</span><span class="g"><b>${esc(c.title)}</b><small>${P.KIND[c.kind]}, ${P.minutes(c)} хв${c.pulse ? ', пульс ' + esc(c.pulse) : ''}</small></span></button>`).join('')}</section>` : '')
    + (ids.length ? `<section><h2>Прогрес</h2>${ids.map(id => { const h = P.history(id), a = P.top(h[0].sets), b = P.top(h.at(-1).sets); return `<button class="row" data-a="go" data-v="prog" data-id="${esc(id)}"><span class="g"><b>${esc(P.name(id))}</b><small>${many(h.length, 'тренування', 'тренування', 'тренувань')}</small></span><span class="num">${b ? f(b) + ' кг' : Math.max(...h.at(-1).sets.map(s => s.r)) + ' повт.'}${b > a ? `<em>+${f(b - a)}</em>` : ''}</span></button>`; }).join('')}</section>` : '')
    + (S.workouts.length || S.cardio.length ? '<button class="btn q" data-a="go" data-v="log">Журнал тренувань</button>' : '');
};

views.day = ({ id }) => {
  const d = dayBy(id); if (!d) return empty('Дня вже нема', 'Програму змінили.');
  return head(esc(d.title), `${weekdays(d.weekdays)}, близько ${P.estimate(d)} хв`)
    + `<section>${d.exercises.map(e => { const s = P.suggest(e); return `<div class="row"><span class="g"><b>${esc(e.title)}</b><small>${e.sets} × ${reps(e)}, перерва ${mm(e.rest)}${e.alternatives.length ? `<br>або ${e.alternatives.map(a => esc(a.title)).join(', ')}` : ''}</small></span><span class="num">${kg(e.equipment, s.w)}${s.up ? `<em>+${f(s.up)}</em>` : ''}</span></div>`; }).join('')}</section>`
    + `<div class="foot"><button class="btn" data-a="startDay" data-id="${esc(d.id)}">Почати ${esc(d.title)}</button></div>`;
};

A.startDay = async ({ id }) => {
  tg.arm();
  if (S.live) {
    if (S.live.kind === 'gym' && S.live.day === id) return go('work');
    if (!await tg.confirmBox(`«${S.live.title}» ще триває. Кинути його без збереження?`)) return;
  }
  const d = dayBy(id); if (!d) return;
  S.live = { kind: 'gym', day: id, title: d.title, start: Date.now(), date: P.iso(), i: 0, rest: null, items: d.exercises.map(e => ({ slot: e.id, pick: e.id, w: null, r: null, sets: [] })) };
  save(); tg.hit('medium'); tg.guardClose(true); go('work');
};

// ---- тренування
function cur(i = L().i) {
  const l = L(), it = l.items[i], e = dayBy(l.day)?.exercises.find(x => x.id === it.slot);
  const v = e && [e, ...e.alternatives].find(x => x.id === it.pick) || e;
  if (!v) return null;
  const s = P.suggest(v);
  return { it, e, v, s, w: it.w ?? s.w, r: it.r ?? (v.hi ?? 10), n: it.sets.length };
}
const left = () => L().items.findIndex((x, i) => { const c = cur(i); return c && c.n < c.v.sets; });

views.work = () => {
  const l = L(); if (!l) return empty('Тренування не йде', 'Обери день на вкладці «Зал».');
  tg.awake(true);
  const c = cur(); if (!c) return empty('Програму змінили', 'Цього дня в ній уже нема.', '<button class="btn" data-a="finish">Зберегти те, що є</button>');
  if (l.rest) return restView(l, c);
  const { it, v, e, s, w, r, n } = c, notes = S.notes.filter(x => x.link === 'ex:' + v.id);
  const lastOne = left() < 0;
  return `<div class="steps" role="group" aria-label="Вправи">${l.items.map((x, i) => { const k = cur(i); return `<button data-a="jump" data-i="${i}" class="${i === l.i ? 'on' : ''}" aria-label="${esc(k?.v.title)}, ${k?.n} з ${k?.v.sets}"><i style="width:${k ? Math.min(100, k.n / k.v.sets * 100) : 0}%"></i></button>`; }).join('')}</div>`
    + head(esc(v.title), `${v.sets} × ${reps(v)}${s.last ? `, минулого разу ${last(s.last.sets, v)}` : ''}`)
    + `<div class="two">${e.alternatives.length ? '<button class="tog" data-a="alts">Замінити</button>' : ''}<button class="tog" data-a="more">Ще</button></div>`
    + (v.id !== e.id ? `<p class="mut">Замість «${esc(e.title)}»</p>` : '')
    + (v.note ? `<p class="hint">${esc(v.note)}</p>` : '') + notes.map(x => `<p class="hint">${esc(x.text)}</p>`).join('')
    + (v.equipment === 'barbell' ? plates(w) : '')
    + `<div class="stp"><button data-a="w" data-d="-1" aria-label="Менша вага">−</button><label><span class="in"><input id="w" style="width:${wide(f(w))}" inputmode="decimal" value="${f(w)}" aria-label="Вага, кг"><span>кг</span></span><small>${v.equipment === 'barbell' ? plateText(w) : P.EQ[v.equipment]}${s.up && it.w === null ? `, +${f(s.up)} до минулого разу` : ''}</small></label><button data-a="w" data-d="1" aria-label="Більша вага">+</button></div>`
    + `<div class="stp sm"><button data-a="r" data-d="-1" aria-label="Менше повторів">−</button><label><span class="in"><input id="r" style="width:${wide(r)}" inputmode="numeric" value="${r}" aria-label="${v.unit === 'sec' ? 'Секунди' : 'Повтори'}"><span>${v.unit === 'sec' ? 'с' : 'разів'}</span></span></label><button data-a="r" data-d="1" aria-label="Більше повторів">+</button></div>`
    + `<div class="sets">${Array.from({ length: Math.max(v.sets, n) }, (_, i) => { const x = it.sets[i]; return x ? `<button class="st" data-a="editSet" data-i="${i}"><span>${x.id !== v.id ? esc(P.name(x.id)) : 'Підхід ' + (i + 1)}</span><span>${f(x.w)} × ${x.r}</span><i class="ck on"></i></button>` : `<div class="st ${i === n ? 'now' : ''}"><span>Підхід ${i + 1}</span><span>${i === n ? f(w) + ' × ' + r : ''}</span><i class="ck"></i></div>`; }).join('')}</div>`
    + `<div class="foot">${n < v.sets ? `<button class="btn" data-a="closeSet">Закрити підхід ${n + 1}</button>` : lastOne ? '<button class="btn" data-a="finish">Завершити тренування</button><button class="btn q" data-a="closeSet">Ще один підхід</button>' : '<button class="btn" data-a="nextEx">Наступна вправа</button><button class="btn q" data-a="closeSet">Ще один підхід</button>'}</div>`;
};
const last = (sets, v) => { const w = P.top(sets), same = sets.every(s => s.w === w); return same ? `${w ? f(w) + ' × ' : ''}${sets.map(s => s.r).join(', ')}` : sets.map(s => f(s.w) + '×' + s.r).join(', '); };
const wide = s => Math.max(1, String(s).length) + .4 + 'ch';
views.work.after = () => {
  for (const k of ['w', 'r']) $('#' + k)?.addEventListener('input', e => { e.target.style.width = wide(e.target.value); });
  for (const k of ['w', 'r']) $('#' + k)?.addEventListener('change', e => { const n = val(e.target.value), it = cur().it; if (n !== null && n >= 0 && n <= 1000) it[k] = k === 'r' ? Math.round(n) : n; save(); render(); });
};

// значення з поля ще могло не зберегтися, якщо кнопку натиснули одразу після набору
const grab = () => { const c = cur(); for (const k of ['w', 'r']) { const n = val($('#' + k)?.value); if (n !== null && n >= 0 && n <= 1000 && n !== Math.round(c[k] * 100) / 100) c.it[k] = k === 'r' ? Math.round(n) : n; } };
A.w = ({ d }) => { grab(); const c = cur(), st = STEP[c.v.equipment]; c.it.w = Math.max(0, Math.round((c.w + d * st) * 100) / 100); tg.hit(); save(); render(); };
A.r = ({ d }) => { grab(); const c = cur(); c.it.r = Math.max(0, c.r + d * (c.v.unit === 'sec' ? 5 : 1)); tg.hit(); save(); render(); };
A.jump = ({ i }) => { L().i = +i; save(); tg.hit(); render(); };
A.nextEx = () => { const i = left(); if (i >= 0) L().i = i; save(); render(); $('#view').scrollTop = 0; };

A.closeSet = () => {
  tg.arm(); grab();
  const l = L(), c = cur();
  if (!c.r) return toast('Постав хоча б один повтор');
  c.it.sets.push({ id: c.v.id, w: c.w, r: c.r, t: Date.now() });
  c.it.w = c.w; c.it.r = null;
  tg.hit('heavy');
  const done = c.it.sets.length >= c.v.sets, nx = left();
  if (done && nx >= 0) l.i = nx;
  if (c.v.rest && !(done && nx < 0)) l.rest = { until: Date.now() + c.v.rest * 1000, total: c.v.rest, warn: false, rang: false };
  save(); render(); $('#view').scrollTop = 0;
};
A.editSet = ({ i }) => { const x = cur().it.sets[i]; sheet(`<h2>Підхід ${+i + 1}</h2><form data-f="set" data-i="${i}">${field('w', 'Вага, кг', f(x.w), 'inputmode="decimal"')}${field('r', 'Повтори', x.r, 'inputmode="numeric"')}<button class="btn">Зберегти</button><button type="button" class="btn q" data-a="delSet" data-i="${i}">Видалити підхід</button></form>`); };
F.set = (v, { i }) => { const x = cur().it.sets[i], w = val(v.w), r = val(v.r); if (w === null || w < 0 || !r || r < 0) return toast('Перевір вагу й повтори'); x.w = w; x.r = Math.round(r); save(); closeSheet(); render(); };
A.delSet = ({ i }) => { cur().it.sets.splice(i, 1); save(); closeSheet(); render(); };

A.alts = () => {
  const { e, it } = cur();
  sheet(`<h2>Чим замінити</h2>${[e, ...e.alternatives].map(a => `<button class="opt ${a.id === it.pick ? 'on' : ''}" data-a="pick" data-id="${esc(a.id)}"><span class="g"><b>${esc(a.title)}</b><small>${a.id === e.id ? 'за програмою' : `${a.sets} × ${reps(a)}, ${P.EQ[a.equipment]}`}</small></span><span class="num">${kg(a.equipment, P.suggest(a).w)}</span></button>`).join('')}<p class="mut">Наступного разу програма знову поставить «${esc(e.title)}».</p>`);
};
A.pick = ({ id }) => { const { it } = cur(); Object.assign(it, { pick: id, w: null, r: null }); save(); tg.hit('medium'); closeSheet(); render(); };
A.more = () => { const { v } = cur(); sheet(`<h2>${esc(v.title)}</h2><button class="btn q" data-a="go" data-v="prog" data-id="${esc(v.id)}">Прогрес у цій вправі</button><button class="btn q" data-a="note" data-link="ex:${esc(v.id)}">Нотатка до вправи</button><button class="btn q" data-a="finish">Завершити зараз</button><button class="btn q" data-a="quit">Кинути без збереження</button>`); };
A.quit = async () => { if (!await tg.confirmBox('Кинути тренування? Закриті підходи не збережуться.')) return; end(); go('gym'); };
function end() { S.live = null; save(); tg.awake(false); tg.guardClose(false); }

// ---- відпочинок
function restView(l, c) {
  const o = (l.rest.until - Date.now()) / 1000, over = o <= 0;
  const what = `<div class="row"><span class="g"><b>${esc(c.v.title)}</b><small>Підхід ${c.n + 1} з ${c.v.sets}${c.v.equipment === 'barbell' ? '<br>' + plateText(c.w) : ''}</small></span><span class="num">${c.w ? f(c.w) + ' × ' : ''}${c.r}</span></div>`;
  return over
    ? `<div class="pora">${crow('caw', 'Ворон каркає')}</div><div class="num huge">ПОРА</div>${what}<p class="mut">Відпочинок ${mm(l.rest.total)} вийшов<span id="over"></span></p><div class="foot"><button class="btn" data-a="unrest">${c.v.equipment === 'barbell' ? 'До штанги' : 'До роботи'}</button></div>`
    : head('Відпочинок') + `<div class="num huge tm" id="rest" role="timer">${mm(o)}</div><div class="mt"><i id="restbar" style="width:${o / l.rest.total * 100}%"></i></div>${what}${c.v.equipment === 'barbell' ? plates(c.w) : ''}<div class="foot"><div class="two"><button class="btn q" data-a="rest" data-d="-30">−30 с</button><button class="btn q" data-a="rest" data-d="30">+30 с</button></div><button class="btn" data-a="unrest">Пропустити</button></div>`;
}
A.unrest = () => { L().rest = null; save(); tg.hit('medium'); render(); };
A.rest = ({ d }) => { const r = L().rest; r.until += d * 1000; r.total = Math.max(1, r.total + +d); if (r.until - Date.now() > 10500) r.warn = false; save(); tg.hit(); tickRest(); render(); };

export function tickRest() {
  const r = L()?.rest; if (!r) return;
  const o = (r.until - Date.now()) / 1000;
  if (o <= 10 && o > 0 && !r.warn) { r.warn = true; tg.hit('medium'); navigator.vibrate?.(120); save(); }
  if (o <= 0 && !r.rang) {
    r.rang = true; r.warn = true; save();
    tg.ring(); if (S.set.sound) tg.caw(3);
    if (here().v !== 'work') go('work'); else render();
    return;
  }
  if (here().v !== 'work') return;
  if (o > 0) { const t = $('#rest'); if (t) { t.textContent = mm(o); $('#restbar').style.width = Math.min(100, o / r.total * 100) + '%'; } }
  else if ($('#over')) $('#over').textContent = o < -5 ? `, минуло ще ${mm(-o)}` : '';
}

// ---- завершення
A.finish = async () => {
  const l = L(); if (!l) return;
  closeSheet();
  const sets = l.items.flatMap(x => x.sets.map(s => ({ ...s, slot: x.slot })));
  if (!sets.length) { if (await tg.confirmBox('Нема жодного підходу. Закрити тренування?')) { end(); go('gym'); } return; }
  if (left() >= 0 && !await tg.confirmBox('Не всі підходи зроблені. Завершити?')) return;
  const ex = [];
  for (const s of sets) { let e = ex.find(x => x.id === s.id && x.for === s.slot); if (!e) ex.push(e = { id: s.id, for: s.slot, sets: [] }); e.sets.push({ w: s.w, r: s.r, t: s.t }); }
  const pr = ex.filter(e => P.top(e.sets) > 0).flatMap(e => { const h = P.history(e.id); if (!h.length) return []; const w = Math.max(...h.map(x => P.top(x.sets))), b = Math.max(...h.map(x => P.best(x.sets))); return P.top(e.sets) > w || P.best(e.sets) > b + .01 ? [e.id] : []; });
  const w = put('workouts', { id: uid(), date: l.date, day: l.day, title: l.title, start: l.start, end: Math.max(...sets.map(s => s.t)), ex, ...(pr.length && { pr }) });
  end(); swap('done', { id: w.id });
  tg.hit('heavy'); if (pr.length) { setTimeout(() => tg.hit('heavy'), 180); if (S.set.sound) tg.caw(1); }
};
const body = w => w.ex.map(e => `<div class="row"><span class="g"><b>${esc(P.name(e.id))}</b><small>${last(e.sets)}${e.for !== e.id ? `<br>замість «${esc(P.name(e.for))}»` : ''}</small></span>${w.pr?.includes(e.id) ? '<span class="tag y">рекорд</span>' : ''}</div>`).join('');
const sum = w => `${many(w.ex.reduce((a, e) => a + e.sets.length, 0), 'підхід', 'підходи', 'підходів')}, ${Math.max(1, Math.round((w.end - w.start) / 6e4))} хв, ${f(Math.round(w.ex.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.w * s.r, 0), 0) / 100) / 10)} т`;
views.done = ({ id }) => {
  const w = S.workouts.find(x => x.id === id); if (!w) return empty('Запису нема', 'Його видалили.');
  const e = w.ex.find(x => x.id === w.pr?.[0]), s = e && e.sets.reduce((a, b) => P.orm(b) > P.orm(a) ? b : a);
  return `<div class="pora">${crow(e ? 'record' : 'watch')}</div>` + head(e ? 'Новий рекорд' : 'Закрито', e ? `${esc(P.name(e.id))}: ${f(s.w)} кг на ${s.r}` : esc(w.title)) + `<p>${sum(w)}</p>` + `<section>${body(w)}</section><div class="foot"><button class="btn" data-a="tab" data-v="today">Готово</button></div>`;
};

// ---- журнал
views.log = () => {
  const l = [...S.workouts.map(w => [w.start, `<button class="row" data-a="go" data-v="entry" data-id="${w.id}"><span class="g"><b>${esc(w.title)}</b><small>${day(w.date)}, ${sum(w)}</small></span>${w.pr ? '<span class="tag y">рекорд</span>' : ''}</button>`]),
    ...S.cardio.map(c => [c.start || P.date(c.date).getTime(), `<button class="row" data-a="centry" data-id="${c.id}"><span class="g"><b>${esc(c.title)}</b><small>${day(c.date)}, ${f(c.min)} хв${c.km ? ', ' + f(c.km) + ' км' : ''}${c.pulse ? ', пульс ' + c.pulse : ''}</small></span></button>`])].sort((a, b) => b[0] - a[0]);
  return head('Журнал') + `<section>${l.map(x => x[1]).join('') || '<p class="mut">Порожньо.</p>'}</section>`;
};
views.entry = ({ id }) => { const w = S.workouts.find(x => x.id === id); return w ? head(esc(w.title), `${day(w.date)}, ${sum(w)}`) + `<section>${body(w)}</section><button class="btn q" data-a="delWork" data-id="${id}">Видалити запис</button>` : empty('Запису нема', 'Його видалили.'); };
A.delWork = async ({ id }) => { if (await tg.confirmBox('Видалити це тренування з історії?')) { drop('workouts', id); back(); } };
A.centry = ({ id }) => { const c = S.cardio.find(x => x.id === id); sheet(`<h2>${esc(c.title)}</h2><p>${day(c.date)}, ${f(c.min)} хв${c.km ? ', ' + f(c.km) + ' км' : ''}${c.pulse ? ', пульс ' + c.pulse : ''}${c.rpe ? ', важкість ' + c.rpe : ''}</p><button class="btn q" data-a="delCardio" data-id="${id}">Видалити запис</button>`); };
A.delCardio = ({ id }) => { drop('cardio', id); closeSheet(); render(); };

// ---- прогрес у вазі
views.prog = ({ id }) => {
  const h = P.history(id); if (!h.length) return head(esc(P.name(id))) + '<p class="mut">Тут з’явиться графік після першого тренування з цією вправою.</p>';
  const wt = h.some(x => P.top(x.sets) > 0), v = h.map(x => wt ? P.top(x.sets) : Math.max(...x.sets.map(s => s.r))), d = v.at(-1) - v[0], u = wt ? ' кг' : ' повт.';
  const main = S.program?.training?.days.flatMap(x => x.exercises).find(e => e.id === id || e.alternatives.some(a => a.id === id));
  const rel = main ? [main, ...main.alternatives].filter(e => e.id !== id && P.history(e.id).length) : [];
  return head(esc(P.name(id))) + `<div><div class="num mid">${d > 0 ? '+' : d < 0 ? '−' : ''}${f(Math.abs(d))}${u}</div><p class="mut">${wt ? 'робоча вага' : 'повтори'} з ${P.date(h[0].date).toLocaleDateString('uk', { day: 'numeric', month: 'long' })}${wt ? `, розрахунковий максимум ${f(Math.round(Math.max(...h.map(x => P.best(x.sets)))))} кг` : ''}</p></div>`
    + `<div class="ln"><p class="mut" id="ro"></p><svg id="ch" role="img" aria-label="${f(v[0])}${u} на початку, ${f(v.at(-1))}${u} зараз"></svg></div>`
    + (rel.length ? `<div class="chips">${rel.map(e => `<button data-a="go" data-v="prog" data-id="${esc(e.id)}">${esc(e.title)}</button>`).join('')}</div>` : '')
    + `<section>${h.slice(-12).reverse().map((x, i, a) => { const p = h[h.indexOf(x) - 1], g = p && wt ? P.top(x.sets) - P.top(p.sets) : 0; return `<button class="row" data-a="go" data-v="entry" data-id="${x.id}"><span class="g"><b>${day(x.date)}</b><small>${last(x.sets)}</small></span>${g ? `<span class="tag">${g > 0 ? '+' : '−'}${f(Math.abs(g))}</span>` : ''}</button>`; }).join('')}</section>`;
};
views.prog.after = ({ id }) => {
  const s = $('#ch'); if (!s) return;
  const h = P.history(id), wt = h.some(x => P.top(x.sets) > 0), D = h.map(x => [x.date, wt ? P.top(x.sets) : Math.max(...x.sets.map(q => q.r))]), u = wt ? ' кг' : ' повт.';
  let k = D.length - 1;
  const lo0 = Math.min(...D.map(d => d[1])), hi0 = Math.max(...D.map(d => d[1])), st = [1, 2, 5, 10, 20, 50, 100].find(x => (hi0 - lo0) / x <= 3) || 200, lo = Math.floor(lo0 / st) * st - (lo0 === hi0 ? st : 0), hi = Math.max(lo + st * 2, Math.ceil(hi0 / st) * st);
  const t0 = P.date(D[0][0]), span = Math.max(1, P.date(D.at(-1)[0]) - t0);
  const draw = () => {
    const W = s.clientWidth, H = 190; if (!W) return;
    const x = i => D.length < 2 ? (W + 30) / 2 : 36 + (P.date(D[i][0]) - t0) / span * (W - 50), y = v => 14 + (hi - v) / (hi - lo) * (H - 46);
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    let g = ''; for (let v = lo; v <= hi; v += st) g += `<path class="gr" d="M36 ${y(v)}H${W}"/><text x="0" y="${y(v) + 5}">${f(v)}</text>`;
    s.innerHTML = g + `<path class="cu" d="M${x(k)} 10V${H - 32}"/><path class="li" d="M${D.map((d, i) => x(i) + ' ' + y(d[1])).join('L')}"/><circle cx="${x(k)}" cy="${y(D[k][1])}" r="6"/><text x="36" y="${H - 8}">${day(D[0][0])}</text>${D.length > 1 ? `<text x="${W}" y="${H - 8}" text-anchor="end">${day(D.at(-1)[0])}</text>` : ''}`;
    $('#ro').textContent = `${day(D[k][0])}: ${f(D[k][1])}${u}`;
  };
  s.onpointermove = s.onpointerdown = e => { const r = s.getBoundingClientRect(), q = (e.clientX - r.left - 36) / (r.width - 50) * span; let b = 0; D.forEach((d, i) => { if (Math.abs(P.date(d[0]) - t0 - q) < Math.abs(P.date(D[b][0]) - t0 - q)) b = i; }); k = b; draw(); };
  s.onpointerleave = () => { k = D.length - 1; draw(); };
  draw();
};

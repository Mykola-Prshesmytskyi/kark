// Зал: програма, тренування, відпочинок, прогрес.
import { S, save, put, drop, uid } from './store.js';
import * as P from './program.js';
import { $, A, F, views, go, back, swap, render, sheet, closeSheet, esc, f, val, mm, day, many, crow, reps, weekdays, head, empty, field, toast, here, fx, icon } from './ui.js';
import * as tg from './tg.js';
import { gear, gearText, step, kind, own } from './gear.js';
import { LIB, libId, alike } from './library.js';

export const dayBy = id => S.program?.training?.days.find(d => d.id === id);
const L = () => S.live?.kind === 'gym' ? S.live : null;
const kg = (e, w) => w ? f(w) + ' кг' : own(e) ? 'своя' : '—';
const named = id => ({ equipment: 'machine', title: id, ...S.names[id], id });
export const pic = v => `<span class="th">${icon('g-' + kind(v))}</span>`;
const muscles = v => LIB[libId(v)]?.[2] || '';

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

const short = t => t.length > 16 ? 'тренування' : t;
views.day = ({ id, d: on }) => {
  const d = dayBy(id); if (!d) return empty('Дня вже нема', 'Програму змінили.');
  const now = P.iso(), t = on || now, done = S.workouts.find(w => w.date === t && w.day === id);
  const note = `<button class="btn ${t < now ? '' : 'q'}" data-a="past" data-day="${esc(id)}" data-d="${t}">${t < now ? 'Записати, що зробив' : 'Вже зробив, просто записати'}</button>`;
  return head(esc(d.title), `${on ? day(on) : weekdays(d.weekdays)}, близько ${P.estimate(d)} хв`)
    + (done ? `<button class="row" data-a="go" data-v="entry" data-id="${done.id}"><i class="ck on"></i><span class="g"><b>Записано</b><small>${sum(done)}</small></span></button>` : '')
    + `<section>${d.exercises.map(e => { const s = P.suggest(e, id), n = P.variants(e).length - 1; return `<button class="row ex" data-a="go" data-v="ex" data-id="${esc(e.id)}" data-day="${esc(id)}">${pic(e)}<span class="g"><b>${esc(e.title)}</b><small>${e.sets} × ${reps(e)}, перерва ${mm(e.rest)}${n ? `, ${many(n, 'заміна', 'заміни', 'замін').replace(' ', '\u00a0')}` : ''}</small></span><span class="num">${kg(e, s.w)}${s.up ? `<em>+${f(s.up)}</em>` : ''}</span></button>`; }).join('')}</section>`
    + `<div class="foot">${done ? '' : t < now ? note : `<button class="btn" data-a="startDay" data-id="${esc(d.id)}">Почати ${esc(short(d.title))}</button>${t === now ? note : ''}`}</div>`;
};

// перемикач варіантів: видно, чим можна замінити, і скільки там ваги
const strip = (e, pick, d) => `<div class="varw"><div class="vars" role="group" aria-label="Варіанти вправи">${P.variants(e).map(a => `<button class="vr ${a.id === pick ? 'on' : ''}" data-a="pick" data-id="${esc(a.id)}" aria-pressed="${a.id === pick}">${pic(a)}<span><b>${esc(a.title)}</b><small>${P.suggest(a, d).w ? kg(a, P.suggest(a, d).w) : own(a) ? 'своя вага' : 'вагу підбереш'}</small></span></button>`).join('')}</div><button class="vr add" data-a="addAlt" aria-label="Додати свою заміну">${icon('add')}</button></div>`;
const center = () => { const s = $('.vars'), o = s?.querySelector('.on'); if (o) s.scrollLeft = o.offsetLeft - (s.clientWidth - o.offsetWidth) / 2; };
const lastText = (s, v) => s.last ? last(s.last.sets, v) : P.prior(v) ? last(P.prior(v)) : '';
// «Минуле 80x6/6/6» уже видно під назвою, у підказці воно зайве
const tip = v => P.prior(v) ? (v.note || '').replace(/^\s*(минул|останн|попередн)\S*\s*:?\s*[\d.,xх×*\/ ]+\.?\s*/i, '') : v.note;
const plan = (v, s) => { const t = lastText(s, v); return `${v.sets} × ${reps(v)}${t ? `, минулого разу ${t}` : ''}`; };

const exBy = (id, d) => dayBy(d)?.exercises.find(e => e.id === id);
// яку вправу зараз міняємо: у тренуванні або на її сторінці
const slot = () => here().v === 'work' ? { e: cur().e, pick: cur().it.pick, day: L().day } : { e: exBy(here().p.id, here().p.day), pick: here().p.pick || here().p.id, day: here().p.day };
views.ex = ({ id, day: d, pick }) => {
  const e = exBy(id, d); if (!e) return empty('Вправи вже нема', 'Програму змінили.');
  const v = P.variants(e).find(x => x.id === pick) || e, s = P.suggest(v, d), n = S.notes.filter(x => x.link === 'ex:' + v.id);
  return head(esc(v.title), `${plan(v, s)}${muscles(v) ? `<br>${muscles(v)}` : ''}`) + strip(e, v.id, d) + gear(v, s.w, v.hi ?? 10)
    + (tip(v) ? `<p class="hint">${esc(tip(v))}</p>` : '') + n.map(x => `<p class="hint">${esc(x.text)}</p>`).join('')
    + `<div class="row"><span class="g"><b>Наступна вага</b><small>${gearText(v, s.w)}</small></span><span class="num">${kg(v, s.w)}${s.up ? `<em>+${f(s.up)}</em>` : ''}</span></div>`
    + `<button class="btn q" data-a="go" data-v="prog" data-id="${esc(v.id)}">Прогрес</button><button class="btn q" data-a="note" data-link="ex:${esc(v.id)}">Нотатка до вправи</button>${v.own ? `<button class="btn q dg" data-a="delAlt" data-id="${v.own}">Прибрати цю заміну</button>` : ''}`;
};
views.ex.after = center;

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
  const l = L(), it = l.items[i], e = it.ex || exBy(it.slot, l.day);
  const v = e && P.variants(e).find(x => x.id === it.pick) || e;
  if (!v) return null;
  const s = P.suggest(v, l.day);
  return { it, e, v, s, w: it.w ?? s.w, r: it.r ?? (v.hi ?? 10), n: it.sets.length };
}
const left = () => L().items.findIndex((x, i) => { const c = cur(i); return c && c.n < c.v.sets; });

views.work = () => {
  const l = L(); if (!l) return empty('Тренування не йде', 'Обери день на вкладці «Зал».');
  tg.awake(true);
  const c = cur(); if (!c) return empty('Програму змінили', 'Цього дня в ній уже нема.', '<button class="btn" data-a="finish">Зберегти те, що є</button>');
  if (l.rest) return restView(l, c);
  const { it, v, e, s, w, r, n } = c, notes = S.notes.filter(x => x.link === 'ex:' + v.id), hint = [tip(v), ...notes.map(x => x.text)].filter(Boolean).join('\n');
  const lastOne = left() < 0, sec = v.unit === 'sec', bare = own(v) && !w && !it.belt, mixed = it.sets.filter(x => x.id !== v.id);
  return `<div class="steps" role="group" aria-label="Вправи">${l.items.map((x, i) => { const k = cur(i); return `<button data-a="jump" data-i="${i}" class="${i === l.i ? 'on' : ''}" aria-label="${esc(k?.v.title)}, ${k?.n} з ${k?.v.sets}"><i style="width:${k ? Math.min(100, k.n / k.v.sets * 100) : 0}%"></i></button>`; }).join('')}</div>`
    + head(esc(v.title), plan(v, s), `<button class="icb" data-a="more" aria-label="Ще дії">${icon('more')}</button>`) + strip(e, v.id, l.day)
    + (hint ? `<button class="hint cl" data-a="unclamp">${esc(hint)}</button>` : '')
    + gear(v, w, r)
    + (bare ? '' : `<div class="stp"><button data-a="w" data-d="-1" aria-label="Менша вага">−</button><label><span class="in"><input id="w" style="width:${wide(f(w))}" inputmode="decimal" value="${f(w)}" aria-label="Вага, кг"><span>кг</span></span><small>${gearText(v, w)}${s.up && it.w === null ? `, +${f(s.up)} до минулого разу` : ''}</small></label><button data-a="w" data-d="1" aria-label="Більша вага">+</button></div>`)
    + `<div class="stp ${bare ? '' : 'sm'}"><button data-a="r" data-d="-1" aria-label="Менше повторів">−</button><label><span class="in"><input id="r" style="width:${wide(r)}" inputmode="numeric" value="${r}" aria-label="${sec ? 'Секунди' : 'Повтори'}"><span>${sec ? 'с' : 'разів'}</span></span>${bare ? '<small>своя вага</small>' : ''}</label><button data-a="r" data-d="1" aria-label="Більше повторів">+</button></div>`
    + (bare ? '<button class="tog mid0" data-a="belt">Додати вагу</button>' : '')
    + `<div class="sets">${Array.from({ length: Math.max(v.sets, n) }, (_, i) => { const x = it.sets[i]; return x ? `<button class="st ok ${fx.set === i ? 'new' : ''}" data-a="editSet" data-i="${i}" aria-label="Підхід ${i + 1}, зроблено ${f(x.w)} на ${x.r}"><small>${i + 1}</small><b>${setText(x)}</b></button>` : `<div class="st ${i === n ? 'now' : ''}"><small>${i + 1}</small><b>${i === n ? setText({ w, r }) : ''}</b></div>`; }).join('')}</div>`
    + (mixed.length ? `<p class="mut">${[...new Set(mixed.map(x => x.id))].map(id => `${esc(P.name(id))}: ${many(mixed.filter(x => x.id === id).length, 'підхід', 'підходи', 'підходів')}`).join(', ')}</p>` : '')
    + `<div class="foot">${n < v.sets ? `<button class="btn" data-a="closeSet">Закрити підхід ${n + 1}</button>` : lastOne ? '<button class="btn" data-a="finish">Завершити тренування</button><button class="btn q" data-a="closeSet">Ще один підхід</button>' : '<button class="btn" data-a="nextEx">Наступна вправа</button><button class="btn q" data-a="closeSet">Ще один підхід</button>'}</div>`;
};
const setText = x => x.w ? `${f(x.w)}×${x.r}` : `${x.r}`;
export const last = (sets, v) => { const w = P.top(sets), same = sets.every(s => s.w === w); return same ? `${w ? f(w) + ' × ' : ''}${sets.map(s => s.r).join(', ')}` : sets.map(s => f(s.w) + '×' + s.r).join(', '); };
const wide = s => Math.max(1, String(s).length) + .4 + 'ch';
views.work.after = () => {
  center();
  for (const k of ['w', 'r']) $('#' + k)?.addEventListener('input', e => { e.target.style.width = wide(e.target.value); });
  for (const k of ['w', 'r']) $('#' + k)?.addEventListener('change', e => { const n = val(e.target.value), it = cur().it; if (n !== null && n >= 0 && n <= 1000) it[k] = k === 'r' ? Math.round(n) : n; save(); render(); });
};

// значення з поля ще могло не зберегтися, якщо кнопку натиснули одразу після набору
const grab = () => { const c = cur(); for (const k of ['w', 'r']) { if (!$('#' + k)) continue; const n = val($('#' + k).value); if (n !== null && n >= 0 && n <= 1000 && n !== Math.round(c[k] * 100) / 100) c.it[k] = k === 'r' ? Math.round(n) : n; } };
A.w = ({ d }) => { grab(); const c = cur(), st = step(c.v, c.w - (d < 0 ? .01 : 0)); c.it.w = Math.max(0, Math.round((c.w + d * st) * 100) / 100); tg.hit(); save(); render(); };
A.r = ({ d }) => { grab(); const c = cur(); c.it.r = Math.max(0, c.r + d * (c.v.unit === 'sec' ? 5 : 1)); tg.hit(); save(); render(); };
A.unclamp = (_, b) => b.classList.toggle('cl');
A.belt = () => { grab(); const c = cur(); c.it.belt = true; c.it.w = step(c.v); tg.hit(); save(); render(); };
A.jump = ({ i }) => { fx.dir = +i - L().i; L().i = +i; save(); tg.hit(); render(); };
A.nextEx = () => { const i = left(); fx.dir = 1; if (i >= 0) L().i = i; save(); render(); $('#view').scrollTop = 0; };

A.closeSet = () => {
  tg.arm(); grab();
  const l = L(), c = cur();
  if (!c.r) return toast('Постав хоча б один повтор');
  if (!c.w && !own(c.v) && !c.it.zero) { c.it.zero = true; return toast('Вага 0 кг. Постав свою або натисни ще раз, якщо так і є.'); }
  c.it.sets.push({ id: c.v.id, w: c.w, r: c.r, t: Date.now() });
  c.it.w = c.w; c.it.r = null; fx.set = c.it.sets.length - 1;
  tg.hit('heavy');
  const done = c.it.sets.length >= c.v.sets, nx = left();
  if (done && nx >= 0) { l.i = nx; delete fx.set; }
  if (c.v.rest && !(done && nx < 0)) l.rest = { until: Date.now() + c.v.rest * 1000, total: c.v.rest, warn: false, rang: false };
  save(); render(); $('#view').scrollTop = 0;
};
A.editSet = ({ i }) => { const x = cur().it.sets[i]; sheet(`<h2>Підхід ${+i + 1}</h2><form data-f="set" data-i="${i}">${field('w', 'Вага, кг', f(x.w), 'inputmode="decimal"')}${field('r', 'Повтори', x.r, 'inputmode="numeric"')}<button class="btn">Зберегти</button><button type="button" class="btn q" data-a="delSet" data-i="${i}">Видалити підхід</button></form>`); };
F.set = (v, { i }) => { const x = cur().it.sets[i], w = val(v.w), r = val(v.r); if (w === null || w < 0 || !r || r < 0) return toast('Перевір вагу й повтори'); x.w = w; x.r = Math.round(r); save(); closeSheet(); render(); };
A.delSet = ({ i }) => { cur().it.sets.splice(i, 1); save(); closeSheet(); render(); };

A.pick = ({ id }) => {
  const { e, pick } = slot(); if (id === pick) return;
  const l = P.variants(e).map(x => x.id); fx.dir = l.indexOf(id) - l.indexOf(pick) || 1;
  if (here().v === 'work') { const { it } = cur(); Object.assign(it, { pick: id, w: null, r: null, belt: false, zero: false }); save(); } else here().p.pick = id;
  tg.hit('medium'); closeSheet(); render();
};

// ---- вибір вправи: схожі, з програми, з бібліотеки або зовсім своя
let pickCb = null, pickFrom = null;
const known = m => { const [title, eq] = LIB[m], id = Object.keys(S.names).find(k => libId(named(k)) === m && (S.names[k].equipment === eq || eq === 'belt')); return id ? named(id) : { id: m, title, equipment: eq, unit: m === 'plank' ? 'sec' : 'rep' }; };
function found(q) {
  const from = pickFrom, no = new Set(from ? P.variants(from).map(x => x.id) : []), seen = new Set(), o = [], t = q.trim().toLowerCase();
  const push = x => { if (no.has(x.id) || seen.has(x.id) || t && !`${x.title} ${P.EQN[x.equipment]} ${muscles(x)}`.toLowerCase().includes(t)) return; seen.add(x.id); o.push(x); };
  if (from) alike(libId(from)).slice(0, t ? 99 : 8).forEach(m => push(known(m)));
  if (t || !from) { for (const id in S.names) push(named(id)); for (const m in LIB) push(known(m)); }
  const row = x => `<button class="opt" data-a="take" data-id="${esc(x.id)}" data-t="${esc(x.title)}" data-eq="${x.equipment}" data-u="${x.unit || 'rep'}">${pic(x)}<span class="g"><b>${esc(x.title)}</b><small>${P.EQN[x.equipment]}${muscles(x) ? `, ${muscles(x)}` : ''}</small></span></button>`;
  return o.slice(0, 40).map(row).join('') || (t ? '' : '<p class="mut">Почни писати назву, і я пошукаю.</p>');
}
export function picker(title, from, cb) {
  pickFrom = from; pickCb = cb;
  sheet(`<h2>${title}</h2><label>Пошук<input id="q" placeholder="жим, гантелі, спина" autocomplete="off"></label><div class="found">${found('')}</div><button class="btn q" data-a="ownEx">Вписати свою назву</button>`);
  $('#q').addEventListener('input', e => { $('.found').innerHTML = found(e.target.value); });
}
A.take = ({ id, t, eq, u }) => pickCb({ id, title: t, equipment: eq, unit: u });
A.ownEx = () => { const q = $('#q')?.value || ''; sheet(`<h2>Своя вправа</h2><form data-f="ownEx">${field('t', 'Назва', q, 'required autofocus')}<label>З чим<select name="eq">${Object.entries(P.EQN).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label><button class="btn">Додати</button></form>`); };
F.ownEx = v => { const t = v.t.trim(); if (!t) return toast('Впиши назву'); const k = Object.keys(S.names).find(i => S.names[i].title.toLowerCase() === t.toLowerCase()); pickCb(k ? { id: k, ...S.names[k] } : { id: 'own-' + uid(), title: t, equipment: v.eq, unit: 'rep' }); };
A.addAlt = () => { const { e } = slot(); picker('Чим замінити', e, x => { P.addAlt(e, x); A.pick({ id: x.id }); closeSheet(); toast('Додано. Ця заміна лишиться й на наступні рази.'); }); };
A.delAlt = ({ id }) => { const a = S.alts.find(x => x.id === id); drop('alts', id); if (here().v === 'work') { const { it } = cur(); if (it.pick === a?.ex.id) Object.assign(it, { pick: it.slot, w: null, r: null }); save(); } else delete here().p.pick; closeSheet(); render(); };
A.addEx = () => picker('Додати вправу', null, x => { const l = L(), ex = { sets: 3, lo: 8, hi: 12, rest: 90, add: 0, weight: null, alternatives: [], ...x }; S.names[x.id] ??= { title: x.title, equipment: x.equipment, unit: x.unit }; l.items.push({ slot: x.id, pick: x.id, ex, w: null, r: null, sets: [] }); l.i = l.items.length - 1; fx.dir = 1; save(); closeSheet(); render(); $('#view').scrollTop = 0; });
A.more = () => { const { v } = cur(); sheet(`<h2>${esc(v.title)}</h2><button class="btn q" data-a="go" data-v="prog" data-id="${esc(v.id)}">Прогрес у цій вправі</button><button class="btn q" data-a="note" data-link="ex:${esc(v.id)}">Нотатка до вправи</button><button class="btn q" data-a="addEx">Додати ще одну вправу</button>${v.own ? `<button class="btn q" data-a="delAlt" data-id="${v.own}">Прибрати цю заміну</button>` : ''}<button class="btn q" data-a="finish">Завершити зараз</button><button class="btn q" data-a="quit">Кинути без збереження</button>`); };
A.quit = async () => { if (!await tg.confirmBox('Кинути тренування? Закриті підходи не збережуться.')) return; end(); go('gym'); };
function end() { S.live = null; save(); tg.awake(false); tg.guardClose(false); }

// ---- відпочинок
function restView(l, c) {
  const o = (l.rest.until - Date.now()) / 1000, over = o <= 0, t = `Підхід ${c.n + 1} з ${c.v.sets}`, num = c.w ? `${f(c.w)} × ${c.r}` : `${c.r} ${c.v.unit === 'sec' ? 'с' : 'разів'}`;
  const row = `<div class="row">${pic(c.v)}<span class="g"><b>${esc(c.v.title)}</b><small>${t}<br>${gearText(c.v, c.w)}</small></span><span class="num">${num}</span></div>`;
  return over
    ? `<div class="pora"><span class="beak">${crow('caw', 'Ворон каркає')}${crow('watch')}</span></div><div class="num huge">ПОРА</div>${row}<p class="mut">Відпочинок ${mm(l.rest.total)} вийшов<span id="over"></span></p><div class="foot"><button class="btn" data-a="unrest">${c.v.equipment === 'barbell' ? 'До штанги' : 'До роботи'}</button></div>`
    : head('Відпочинок') + `<div class="num huge tm" id="rest" role="timer">${mm(o)}</div><div class="mt"><i id="restbar" style="width:${o / l.rest.total * 100}%"></i></div>${row}${gear(c.v, c.w, c.r)}<div class="foot"><div class="two"><button class="btn q" data-a="rest" data-d="-30">−30 с</button><button class="btn q" data-a="rest" data-d="30">+30 с</button></div><button class="btn" data-a="unrest">Пропустити</button></div>`;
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
  const ex = group(sets), pr = records(ex, l.start);
  const w = put('workouts', { id: uid(), date: l.date, day: l.day, title: l.title, start: l.start, end: Math.max(...sets.map(s => s.t)), ex, ...(pr.length && { pr }) });
  end(); swap('done', { id: w.id });
  tg.hit('heavy'); if (pr.length) { setTimeout(() => tg.hit('heavy'), 180); if (S.set.sound) tg.caw(1); }
};
export function group(sets) { const ex = []; for (const s of sets) { let e = ex.find(x => x.id === s.id && x.for === s.slot); if (!e) ex.push(e = { id: s.id, for: s.slot, sets: [] }); e.sets.push({ w: s.w, r: s.r, ...(s.t && { t: s.t }) }); } return ex; }
// рекорд рахуємо лише проти того, що було раніше за це тренування
export const records = (ex, start, skip) => ex.filter(e => P.top(e.sets) > 0).flatMap(e => { const h = P.history(e.id).filter(x => x.start < start && x.id !== skip); if (!h.length) return []; const w = Math.max(...h.map(x => P.top(x.sets))), b = Math.max(...h.map(x => P.best(x.sets))); return P.top(e.sets) > w || P.best(e.sets) > b + .01 ? [e.id] : []; });
const body = w => w.ex.map(e => `<div class="row ex">${pic(named(e.id))}<span class="g"><b>${esc(P.name(e.id))}</b><small>${last(e.sets)}${e.for !== e.id ? `<br>замість «${esc(P.name(e.for))}»` : ''}</small></span>${w.pr?.includes(e.id) ? '<span class="tag y">рекорд</span>' : ''}</div>`).join('');
export const sum = w => `${many(w.ex.reduce((a, e) => a + e.sets.length, 0), 'підхід', 'підходи', 'підходів')}, ${Math.max(1, Math.round((w.end - w.start) / 6e4))} хв, ${f(Math.round(w.ex.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.w * s.r, 0), 0) / 100) / 10)} т`;
views.done = ({ id }) => {
  const w = S.workouts.find(x => x.id === id); if (!w) return empty('Запису нема', 'Його видалили.');
  const e = w.ex.find(x => x.id === w.pr?.[0]), s = e && e.sets.reduce((a, b) => P.orm(b) > P.orm(a) ? b : a);
  return `<div class="pora ${e ? 'win' : 'still'}">${crow(e ? 'record' : 'watch')}${e ? '<i></i>'.repeat(9) : ''}</div>` + head(e ? 'Новий рекорд' : 'Закрито', e ? `${esc(P.name(e.id))}: ${f(s.w)} кг на ${s.r}` : esc(w.title)) + `<p>${sum(w)}</p>` + `<section>${body(w)}</section><div class="foot"><button class="btn" data-a="tab" data-v="today">Готово</button></div>`;
};

// ---- журнал
views.log = () => {
  const l = [...S.workouts.map(w => [w.start, `<button class="row" data-a="go" data-v="entry" data-id="${w.id}"><span class="g"><b>${esc(w.title)}</b><small>${day(w.date)}, ${sum(w)}</small></span>${w.pr ? '<span class="tag y">рекорд</span>' : ''}</button>`]),
    ...S.cardio.map(c => [c.start || P.date(c.date).getTime(), `<button class="row" data-a="centry" data-id="${c.id}"><span class="g"><b>${esc(c.title)}</b><small>${day(c.date)}, ${f(c.min)} хв${c.km ? ', ' + f(c.km) + ' км' : ''}${c.pulse ? ', пульс ' + c.pulse : ''}</small></span></button>`])].sort((a, b) => b[0] - a[0]);
  return head('Журнал') + `<button class="btn q" data-a="past" data-d="${P.iso()}">Записати минуле тренування</button><section>${l.map(x => x[1]).join('') || '<p class="mut">Порожньо.</p>'}</section>`;
};
views.entry = ({ id }) => { const w = S.workouts.find(x => x.id === id); return w ? head(esc(w.title), `${day(w.date)}, ${sum(w)}`) + `<section>${body(w)}</section><button class="btn q" data-a="past" data-id="${id}">Змінити</button><button class="btn q dg" data-a="delWork" data-id="${id}">Видалити запис</button>` : empty('Запису нема', 'Його видалили.'); };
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
    s.innerHTML = g + `<path class="cu" d="M${x(k)} 10V${H - 32}"/><path class="li" pathLength="1" d="M${D.map((d, i) => x(i) + ' ' + y(d[1])).join('L')}"/><circle cx="${x(k)}" cy="${y(D[k][1])}" r="6"/><text x="36" y="${H - 8}">${day(D[0][0])}</text>${D.length > 1 ? `<text x="${W}" y="${H - 8}" text-anchor="end">${day(D.at(-1)[0])}</text>` : ''}`;
    $('#ro').textContent = `${day(D[k][0])}: ${f(D[k][1])}${u}`;
  };
  s.onpointermove = s.onpointerdown = e => { const r = s.getBoundingClientRect(), q = (e.clientX - r.left - 36) / (r.width - 50) * span; let b = 0; D.forEach((d, i) => { if (Math.abs(P.date(d[0]) - t0 - q) < Math.abs(P.date(D[b][0]) - t0 - q)) b = i; }); k = b; draw(); };
  s.onpointerleave = () => { k = D.length - 1; draw(); };
  draw();
};

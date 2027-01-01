// Запис тренування заднім числом і правка вже записаного.
import { S, save, put, uid } from './store.js';
import * as P from './program.js';
import { $, A, views, go, back, render, sheet, closeSheet, esc, f, val, long, many, head, empty, toast } from './ui.js';
import * as tg from './tg.js';
import { dayBy, last, pic, picker, group, records } from './gym.js';

const E = () => S.edit;
const slotOf = it => dayBy(E().day)?.exercises.find(x => x.id === it.slot) || null;
const named = it => ({ equipment: 'machine', title: it.id, ...S.names[it.id], id: it.id });

// заготовка: цифри з «Минуле …» у програмі, інакше вага з програми й верхня межа повторів
function blank(e, day) {
  const p = P.prior(e), w = e.weight ?? P.suggest(e, day).w, free = e.equipment === 'bodyweight' || e.equipment === 'belt';
  return { slot: e.id, id: e.id, on: !!p || w > 0 || free, sets: p || Array.from({ length: e.sets }, () => ({ w, r: e.hi ?? 10 })) };
}
const fill = day => dayBy(day)?.exercises.map(e => blank(e, day)) || [];
const guess = date => dayFor(date)?.id || null;
const dayFor = date => S.program?.training?.days.find(d => d.weekdays.includes(P.wd(date)));

A.past = ({ id, day, d }) => {
  const w = id && S.workouts.find(x => x.id === id) || day && S.workouts.find(x => x.date === d && x.day === day);
  const date = d || P.iso(), dd = day === undefined ? guess(date) : day || null, key = w ? w.id : `${date}/${dd}`;
  if (E()?.key !== key) S.edit = w
    ? { key, id: w.id, date: w.date, day: w.day, min: Math.max(1, Math.round((w.end - w.start) / 6e4)), items: w.ex.map(e => ({ slot: e.for, id: e.id, on: true, sets: e.sets.map(s => ({ ...s })) })) }
    : { key, date, day: dd, min: dayBy(dd) ? P.estimate(dayBy(dd)) : 60, items: fill(dd) };
  save(); go('past');
};

const text = it => it.sets.length ? last(it.sets) : 'без підходів';
views.past = () => {
  const e = E(); if (!e) return empty('Нема що записувати', 'Обери минулий день на вкладці «День».');
  const T = S.program?.training?.days || [], n = e.items.filter(x => x.on && x.sets.length), known = !e.id && e.items.some(it => { const x = slotOf(it); return x && P.prior(x); });
  return head(e.id ? 'Правка тренування' : 'Що було в залі', long(e.date))
    + `<div class="duo"><label>Дата<input type="date" id="pd" value="${e.date}" max="${P.iso()}"></label><label>День програми<select id="pday">${T.map(d => `<option value="${esc(d.id)}" ${d.id === e.day ? 'selected' : ''}>${esc(d.title)}</option>`).join('')}<option value="" ${dayBy(e.day) ? '' : 'selected'}>Без програми</option></select></label></div>`
    + (known ? '<p class="hint">Цифри взято з «Минуле» у твоїй програмі. Тицьни вправу, щоб виправити.</p>' : e.items.length ? '<p class="mut">Тицьни вправу, щоб поставити вагу й повтори. Зайві зніми галочкою.</p>' : '')
    + `<section>${e.items.map((it, i) => `<div class="row"><button class="ckb" data-a="pOn" data-i="${i}" role="checkbox" aria-checked="${it.on}" aria-label="${esc(P.name(it.id))}"><i class="ck ${it.on ? 'on' : ''}"></i></button><button class="g ${it.on ? '' : 'off'}" data-a="pOpen" data-i="${i}"><b>${esc(P.name(it.id))}</b><small>${text(it)}${it.slot !== it.id ? `<br>замість «${esc(P.name(it.slot))}»` : ''}</small></button>${pic(named(it))}</div>`).join('')}<button class="btn q" data-a="pAdd">Додати вправу</button></section>`
    + `<label>Скільки тривало, хв<input id="pmin" inputmode="numeric" value="${e.min}"></label>`
    + `<div class="foot"><button class="btn" data-a="pSave">Зберегти ${n.length ? many(n.length, 'вправу', 'вправи', 'вправ') : ''}</button><button class="btn q dg" data-a="pDrop">Не зберігати</button></div>`;
};
views.past.after = () => {
  $('#pd')?.addEventListener('change', ev => { const v = ev.target.value, e = E(); if (!v || v > P.iso()) { toast('Ця дата ще не настала'); return render(); } e.date = v; const d = dayFor(v); if (!e.id && d && d.id !== e.day && !e.touched) { e.day = d.id; e.items = fill(d.id); e.min = P.estimate(d); } save(); render(); });
  $('#pday')?.addEventListener('change', async ev => { const e = E(), v = ev.target.value || null; if (e.touched && !await tg.confirmBox('Список вправ зміниться на інший день. Поставити?')) return render(); e.day = v; e.items = fill(v); e.touched = false; if (dayBy(v)) e.min = P.estimate(dayBy(v)); save(); render(); });
  $('#pmin')?.addEventListener('change', ev => { const n = val(ev.target.value); if (n > 0 && n <= 600) E().min = Math.round(n); save(); render(); });
};
A.pOn = ({ i }) => { const it = E().items[i]; it.on = !it.on; E().touched = true; save(); tg.hit(); render(); };
A.pDrop = () => { S.edit = null; save(); back(); };
A.pAdd = () => picker('Додати вправу', null, x => { S.names[x.id] ??= { title: x.title, equipment: x.equipment, unit: x.unit }; const s = P.suggest({ id: x.id, weight: null, equipment: x.equipment }).w, e = E(); e.items.push({ slot: x.id, id: x.id, on: true, sets: [1, 2, 3].map(() => ({ w: s, r: 10 })) }); e.touched = true; save(); A.pOpen({ i: e.items.length - 1 }); render(); });

// ---- одна вправа: підходи рядками
A.pOpen = ({ i }) => {
  const it = E().items[i], slot = slotOf(it), v = slot ? P.variants(slot) : [], lone = it.sets.length < 2;
  sheet(`<h2>${esc(P.name(it.id))}</h2>${v.length > 1 ? `<div class="chips">${v.map(a => `<button data-a="pPick" data-i="${i}" data-id="${esc(a.id)}" aria-pressed="${a.id === it.id}">${esc(a.title)}</button>`).join('')}</div>` : ''}
  <div class="tb"><span></span><span>кг</span><span>${S.names[it.id]?.unit === 'sec' ? 'секунди' : 'повтори'}</span><span></span>${it.sets.map((s, n) => `<b>${n + 1}</b><input inputmode="decimal" value="${f(s.w)}" data-k="w" data-n="${n}" aria-label="Підхід ${n + 1}, вага"><input inputmode="numeric" value="${s.r}" data-k="r" data-n="${n}" aria-label="Підхід ${n + 1}, повтори"><button class="x" data-a="pCut" data-i="${i}" data-n="${n}" ${lone ? 'disabled' : ''} aria-label="Прибрати підхід ${n + 1}">−</button>`).join('')}</div>
  <button class="btn q" data-a="pMore" data-i="${i}">Ще підхід</button><button class="btn" data-a="pOk">Готово</button>`);
  for (const x of document.querySelectorAll('.tb input')) { x.addEventListener('focus', () => x.select()); x.addEventListener('change', () => edit(it, x)); }
};
function edit(it, x) {
  const { k, n } = x.dataset, v = val(x.value), s = it.sets[n];
  if (v === null || v < 0 || v > 1000) { x.value = f(s[k]); return toast('Тут потрібне число'); }
  const was = s[k], nv = k === 'r' ? Math.round(v) : v;
  // змінив вагу в першому підході, а далі була така сама: міняємо й далі
  if (k === 'w') for (let j = +n; j < it.sets.length && it.sets[j].w === was; j++) { it.sets[j].w = nv; const y = document.querySelector(`.tb input[data-k=w][data-n="${j}"]`); if (y) y.value = f(nv); } else s.r = nv;
  it.on = true; E().touched = true; save(); render();
}
// поле могло ще не віддати значення, якщо кнопку натиснули одразу
const flush = () => { const x = document.activeElement; if (x?.closest?.('.tb')) x.blur(); };
A.pPick = ({ i, id }) => { const it = E().items[i], a = P.variants(slotOf(it)).find(x => x.id === id); if (id === it.id) return; const p = P.prior(a), w = a.weight ?? P.suggest(a, E().day).w; it.id = id; it.sets = p || Array.from({ length: a.sets }, () => ({ w, r: a.hi ?? 10 })); it.on = true; E().touched = true; save(); tg.hit('medium'); A.pOpen({ i }); render(); };
A.pMore = ({ i }) => { flush(); const it = E().items[i]; it.sets.push({ w: it.sets.at(-1)?.w ?? 0, r: it.sets.at(-1)?.r ?? 10 }); it.on = true; E().touched = true; save(); tg.hit(); A.pOpen({ i }); render(); };
A.pCut = ({ i, n }) => { flush(); const it = E().items[i]; it.sets.splice(n, 1); E().touched = true; save(); tg.hit(); A.pOpen({ i }); render(); };
A.pOk = () => { flush(); closeSheet(); };

A.pSave = () => {
  const e = E(), m = val($('#pmin')?.value); if (m > 0 && m <= 600) e.min = Math.round(m);
  const sets = e.items.filter(x => x.on).flatMap(x => x.sets.filter(s => s.r > 0).map(s => ({ ...s, id: x.id, slot: x.slot })));
  if (!sets.length) return toast('Постав хоча б один підхід');
  const old = e.id && S.workouts.find(w => w.id === e.id), at = P.date(e.date); at.setHours(18, 0, 0, 0);
  const start = old && old.date === e.date ? old.start : e.date === P.iso() ? Date.now() - e.min * 6e4 : +at, ex = group(sets), pr = records(ex, start, e.id);
  put('workouts', { id: e.id || uid(), date: e.date, day: e.day, title: dayBy(e.day)?.title || (old && old.day === e.day ? old.title : 'Тренування'), start, end: start + e.min * 6e4, ex, ...(pr.length && { pr }) });
  S.edit = null; save(); tg.hit('heavy'); go('today', e.date === P.iso() ? {} : { d: e.date }); toast('Записано');
};

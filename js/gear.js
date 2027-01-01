// Снаряд на екрані. Міняється вага, і міняється снаряд: млинці, диски гантелей, штир у стеку, млинці на поясі, повтори зі своєю вагою.
import { S, setting } from './store.js';
import { side } from './program.js';
import { A, esc, f, disks, plateText, sheet, closeSheet, render } from './ui.js';
import { libId } from './library.js';
import * as tg from './tg.js';

const ONE = ['one-arm-dumbbell-row', 'goblet-squat', 'dumbbell-triceps-extension'];
const LOADED = ['incline-hammer-press', 'smith-machine-squat', 'hack-squat', 'leg-press', 'machine-hip-thrust', 'seated-calf-raise', 'leg-press-calf-raise'];
const cfg = v => S.set.gear?.[v.id] || {};
export const barOf = v => cfg(v).bar ?? S.set.bar;
// тренажер буває зі стеком плиток або з млинцями; здогад можна виправити дотиком
export const kind = v => v.equipment === 'machine' ? cfg(v).k || (LOADED.includes(libId(v)) ? 'plates' : 'stack') : v.equipment;
const stacked = k => k === 'stack' || k === 'cable';
const cell = v => cfg(v).s || 5;
const single = v => ONE.includes(libId(v));
const r2 = n => Math.round(n * 100) / 100;
export const own = v => v.equipment === 'bodyweight' || v.equipment === 'belt';

export const step = (v, w = 0) => {
  const k = kind(v);
  if (k === 'barbell' || k === 'plates') return 2.5;
  if (k === 'dumbbell') return cfg(v).s || v.add || (w < 10 ? 1 : 2);
  return stacked(k) ? v.add || cell(v) : v.add || 2.5;
};

export function gearText(v, w) {
  const k = kind(v);
  if (k === 'barbell') return plateText(w, barOf(v));
  if (!w) return own(v) ? 'своя вага' : 'підбери вагу із запасом 2 повтори';
  if (k === 'plates') return plateText(w, 0);
  if (k === 'dumbbell') return single(v) ? 'одна гантель' : `дві по ${f(w)}, разом ${f(w * 2)} кг`;
  if (stacked(k)) { const c = cell(v), n = Math.floor(w / c + 1e-9), r = r2(w - n * c); return n ? `штир на ${f(n * c)}${r ? `, ще ${f(r)} зверху` : ''}` : `${f(w)} зверху, без штиря`; }
  return `своя вага і ${side(w * 2, 0).plates.map(f).join(' + ') || f(w)} на пояс`;
}

// що стояло минулого разу: нове заїжджає, решта стоїть на місці
let prev = {};
const same = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
// диски гантелі з одного боку
const coins = w => { let r = w / 2; const o = []; for (const p of [2.5, 1, .5]) while (r >= p - 1e-9 && o.length < 16) { o.push(p); r -= p; } return o; };
const COIN = { 2.5: ['y', 72, 6], 1: ['w', 54, 5], .5: ['b', 42, 4] };

export function gear(v, w, r = 0) {
  const k = kind(v), old = prev.id === v.id ? prev : null, sm = !!(own(v) && !w);
  const now = { id: v.id, w, r, p: [] }, tap = (c, html) => `<button class="gear ${c} ${old ? '' : 'swap'}" data-a="gear" data-id="${esc(v.id)}" data-eq="${v.equipment}" aria-label="Снаряд: ${gearText(v, w)}. Налаштувати">${html}</button>`;
  const grow = p => { now.p = p; const i = old ? same(p, old.p) : p.length; prev = now; return i; };
  if (sm) {
    // своя вага: кожен повтор додає блок, рамка показує ціль
    const q = v.unit === 'sec' ? 5 : 1, n = Math.ceil(r / q), hi = Math.ceil((v.hi || r) / q), lo = Math.ceil((v.lo || 1) / q), was = old ? Math.ceil(old.r / q) : n; prev = now;
    return `<div class="gear reps ${old ? '' : 'swap'}" aria-hidden="true">${Array.from({ length: Math.min(60, Math.max(n, hi)) }, (_, i) => `<i class="${i < n ? 'on' : ''} ${i >= lo - 1 && i < hi ? 'aim' : ''} ${i >= was && i < n ? 'in' : ''}" style="--n:${i - was}"></i>`).join('')}</div>`;
  }
  if (k === 'barbell' || k === 'plates') {
    const p = side(w, k === 'plates' ? 0 : barOf(v)).plates, i = grow(p), smith = libId(v) === 'smith-machine-squat';
    return tap(k, `<span class="bar">${k === 'barbell' ? '<i class="sl"></i>' : smith ? '<i class="sl"></i><i class="rail"></i><i class="sl end"></i>' : '<i class="frame"></i><i class="sl end"></i>'}<i class="co"></i>${disks(p, i)}<i class="sl end"></i></span>`);
  }
  if (k === 'dumbbell') {
    const p = coins(w), i = grow(p), half = c => `<span class="${c}">${p.map((x, j) => `<i class="${COIN[x][0]} ${j >= i ? 'in' : ''}" style="height:${COIN[x][1]}%;width:${COIN[x][2]}px;--n:${j - i}"></i>`).join('')}</span>`, db = `<span class="db">${half('l')}<u></u>${half('r')}</span>`;
    return tap(k, single(v) ? db : db + db);
  }
  if (stacked(k)) {
    // стек їде, штир стоїть посередині: жовте піднімаєш, темне лишається
    const c = cell(v), n = Math.floor(w / c + 1e-9), rest = r2(w - n * c), o = old ? Math.floor(old.w / c + 1e-9) : n, added = rest && (!old || r2(old.w - o * c) !== rest); prev = now;
    const drum = `<span class="drum ${n !== o ? 'mv' : ''}" style="--n:${n};--o:${o}"><span class="roll">${Array.from({ length: Math.max(n, o) + 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}">${f((i + 1) * c)}</i>`).join('')}</span><u></u>${rest ? `<em class="${added ? 'in' : ''}">+${f(rest)}</em>` : ''}</span>`;
    return tap(k, k === 'cable' ? `${drum}<span class="rope ${n !== o ? 'mv' : ''}"><i></i><i></i><b></b></span>` : drum);
  }
  const p = side(w * 2, 0).plates, i = grow(p);
  return tap('belt', `<span class="hang"><i class="strap"></i><i class="chain"></i>${p.map((x, j) => `<i class="dp ${x >= 20 ? 'y' : x >= 10 ? 'w' : 'b'} ${j >= i ? 'in' : ''}" style="width:${46 + x * 4}px;--n:${j - i}"></i>`).join('')}</span>`);
}

// ---- дотик до снаряда: чим саме він навантажений
const opt = (on, t, d) => `<button class="opt ${on ? 'on' : ''}" data-a="gearSet" ${Object.entries(d).map(([k, x]) => `data-${k}="${esc(x)}"`).join(' ')}><span class="g"><b>${t}</b></span></button>`;
A.gear = ({ id, eq }) => {
  if (eq === 'belt' || eq === 'bodyweight') return;
  const v = { ...S.names[id], id, equipment: eq }, c = cfg(v), k = kind(v);
  const [t, l] = eq === 'barbell' ? ['Який гриф', [20, 15, 10, 7.5].map(b => opt(barOf(v) === b, `${f(b)} кг`, { id, bar: b }))]
    : eq === 'dumbbell' ? ['Крок гантелей у залі', [1, 2, 2.5].map(s => opt(c.s === s, `${f(s)} кг`, { id, s }))]
      : ['Чим навантажений', [...[5, 7.5, 10].map(s => opt(stacked(k) && cell(v) === s, `Стек, плитка ${f(s)} кг`, { id, k: 'stack', s })), ...(eq === 'machine' ? [opt(k === 'plates', 'Млинці', { id, k: 'plates' })] : [])]];
  sheet(`<h2>${t}</h2>${l.join('')}<p class="mut">Запам’ятаю для цієї вправи.</p>`);
};
A.gearSet = ({ id, bar, s, k }) => { setting('gear', { ...S.set.gear, [id]: { ...S.set.gear?.[id], ...(bar && { bar: +bar }), ...(s && { s: +s }), ...(k && { k }) } }); prev = {}; tg.hit('medium'); closeSheet(); render(); };

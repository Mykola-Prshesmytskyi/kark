// Спільне для екранів: навігація, дії, шторка, дрібні деталі.
import { S } from './store.js';
import { side, SHORT, DAYS, wd, date } from './program.js';
import * as tg from './tg.js';

export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
export const f = n => String(Math.round(n * 100) / 100).replace('.', ',');
export const val = s => { const n = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
export const mm = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const day = s => date(s).toLocaleDateString('uk', { day: 'numeric', month: 'short' }).replace('.', '');
export const long = s => date(s).toLocaleDateString('uk', { day: 'numeric', month: 'long' });
export const many = (n, a, b, c) => { const x = n % 100, y = n % 10; return `${f(n)} ${x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c}`; };
export const icon = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const crow = (s, alt = '') => `<img class="crow" src="crow/${s}-head.svg" alt="${alt}">`;
export const reps = e => (e.hi === null ? 'макс' : e.lo === e.hi ? e.hi : e.lo + '–' + e.hi) + (e.unit === 'sec' ? ' с' : '');
export const weekdays = l => l.map(d => SHORT[DAYS.indexOf(d)]).join(', ');
export const say = (pose, text) => `<div class="say">${crow(pose)}<p>${text}</p></div>`;
export const empty = (title, text, btn = '') => `<div class="empty">${crow('sleep')}<h2>${title}</h2><p>${text}</p>${btn}</div>`;
export const head = (t, sub = '', right = '') => `<header class="hd"><div><h1>${t}</h1>${sub ? `<p class="mut">${sub}</p>` : ''}</div>${right}</header>`;

const H = { 25: [100, 20, 'y'], 20: [100, 18, 'w'], 15: [84, 16, 'b'], 10: [70, 14, 'b2'], 5: [54, 11, 'w'], 2.5: [42, 9, 'b'], 1.25: [32, 7, 'b2'] };
export const disks = (p, from = p.length) => p.map((x, i) => `<i class="pl ${H[x][2]} ${i >= from ? 'in' : ''}" style="height:${H[x][0]}%;width:${H[x][1]}px;--n:${i - from}"></i>`).join('');
export function plateText(kg, bar = S.set.bar) {
  if (kg < bar) return `менше за гриф ${f(bar)} кг`;
  const { plates: p, rest } = side(kg, bar);
  return (p.length ? p.map(f).join(' + ') + ' на сторону' : bar ? 'порожній гриф' : 'без млинців') + (rest ? `, ще ${f(rest)} нема чим` : '');
}
// одноразові ефекти: їх ставить дія, а найближче перемальовування показує й забуває
export const fx = {};

// ---- навігація
export const views = {};
export const TABS = [['today', 'День'], ['gym', 'Зал'], ['books', 'Книги'], ['lang', 'Мова'], ['notes', 'Нотатки']];
const stack = [{ v: 'today', p: {} }];
export const here = () => stack.at(-1);
export function go(v, p = {}) {
  closeSheet(); fx.nav = 1;
  if (TABS.some(t => t[0] === v)) stack.length = 0;
  stack.push({ v, p }); render(); $('#view').scrollTop = 0;
}
export function back() {
  if (!$('#sheet').hidden) return closeSheet();
  fx.nav = -1;
  if (stack.length > 1) stack.pop(); else if (here().v !== 'today') stack[0] = { v: 'today', p: {} };
  render(); $('#view').scrollTop = 0;
}
export function swap(v, p = {}) { fx.nav = 1; stack.pop(); stack.push({ v, p }); render(); $('#view').scrollTop = 0; }
export function render() {
  const { v, p } = here(), tab = TABS.find(t => t[0] === v);
  const box = $('#view');
  box.innerHTML = (stack.length > 1 && !tg.inTg ? '<button class="bk" data-a="back">Назад</button>' : '') + views[v](p);
  box.className = 'v-' + v + (fx.nav ? fx.nav > 0 ? ' nav' : ' nav bw' : '');
  $('#tabs').hidden = !tab;
  $('#tabs').innerHTML = TABS.map(([k, n]) => `<button data-a="tab" data-v="${k}" ${k === v ? 'aria-current="page"' : ''}>${icon(k)}${n}</button>`).join('');
  tg.back(stack.length > 1 || !$('#sheet').hidden);
  views[v].after?.(p);
  for (const k in fx) delete fx[k];
}

// ---- шторка знизу
let opener;
export function sheet(html) {
  opener = document.activeElement;
  const s = $('#sheet'); s.innerHTML = `<button class="scrim" data-a="close" aria-label="Закрити"></button><div class="pane" role="dialog" aria-modal="true">${html}</div>`;
  s.hidden = false; tg.back(true);
  s.querySelector('[autofocus]')?.focus();
}
export function closeSheet() {
  const s = $('#sheet'); if (s.hidden) return;
  s.hidden = true; s.innerHTML = ''; tg.back(stack.length > 1);
  if (opener?.isConnected) opener.focus({ preventScroll: true });
}
let tt;
export function toast(t) { const b = $('#toast'); b.textContent = t; b.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => b.classList.remove('on'), 2600); }
export async function copyText(t, done = 'Скопійовано') { toast(await tg.copy(t) ? done : 'Не вдалося скопіювати. Спробуй відкрити в браузері.'); }

// ---- поля
export const field = (n, label, v = '', o = '') => `<label>${label}<input name="${n}" value="${esc(v)}" autocomplete="off" ${o}></label>`;
export const area = (n, label, v = '', o = '') => `<label>${label}<textarea name="${n}" rows="3" ${o}>${esc(v)}</textarea></label>`;

// ---- дії: кнопка з data-a="ім'я", форма з data-f="ім'я"
export const A = { back, close: closeSheet, tab: d => { tg.hit(); go(d.v); }, go: d => go(d.v, { ...d }) };
export const F = {};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a]?.(b.dataset, b); });
document.addEventListener('submit', e => { e.preventDefault(); F[e.target.dataset.f]?.(Object.fromEntries(new FormData(e.target)), e.target.dataset); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') back(); });

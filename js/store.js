// Дані: одразу в пам'ять телефону, потім копія в хмару Telegram.
import { cloud } from './tg.js';

const KEY = 'kark';
export const LOGS = ['workouts', 'cardio', 'study', 'pages'];
const LISTS = ['books', 'ideas', 'notes', 'alts'];
const ALL = [...LOGS, ...LISTS, 'words'];

const blank = () => ({ v: 1, program: null, prev: null, names: {}, del: {}, set: { u: 0, sound: true, bar: 20 }, live: null, edit: null, seen: {}, ...Object.fromEntries(ALL.map(k => [k, []])) });
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export const S = Object.assign(blank(), read(KEY, {}));
export const isBlank = () => !S.program && ALL.every(k => !S[k].length);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const status = { text: cloud ? 'Ще не синхронізовано' : 'Відкрито не в Telegram, дані лише на цьому пристрої', bad: false, full: false };
let onChange = () => {};
export const listen = f => { onChange = f; };

function write() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); status.full = false; } catch { status.full = true; }
}
let timer;
export function save() {
  write();
  if (cloud) { clearTimeout(timer); timer = setTimeout(sync, 2500); }
}
export function put(list, rec) {
  rec.id ??= uid(); rec.u = Date.now();
  const i = S[list].findIndex(r => r.id === rec.id);
  if (i < 0) S[list].push(rec); else S[list][i] = rec;
  save(); return rec;
}
export function drop(list, id) {
  S[list] = S[list].filter(r => r.id !== id);
  S.del[id] = Date.now(); save();
}
export function setting(k, v) { S.set = { ...S.set, [k]: v, u: Date.now() }; save(); }
export function wipe() {
  const now = Date.now(), del = { ...S.del };
  for (const k of ALL) for (const r of S[k]) del[r.id] = now;
  Object.assign(S, blank(), { del, seen: S.seen, program: { u: now, empty: true }, set: { ...S.set, u: now } });
  save();
}

// ---- злиття двох копій: новіший запис перемагає, видалене не воскресає
const newer = (a, b) => !a ? b ?? null : !b ? a : (b.u || 0) > (a.u || 0) ? b : a;
export function merge(r) {
  for (const [id, t] of Object.entries(r.del || {})) S.del[id] = Math.max(S.del[id] || 0, t);
  for (const k of ALL) {
    const m = new Map(S[k].map(x => [x.id, x]));
    for (const x of r[k] || []) m.set(x.id, newer(m.get(x.id), x));
    S[k] = [...m.values()].filter(x => !(S.del[x.id] >= x.u)).sort((a, b) => a.id < b.id ? -1 : 1);
  }
  S.program = newer(S.program, r.program); S.prev = newer(S.prev, r.prev); S.set = newer(S.set, r.set);
  S.names = { ...r.names, ...S.names };
}

// ---- хмара: основне окремо, журнали пачками по місяцях
const sorted = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1));
const byId = l => [...l].sort((a, b) => a.id < b.id ? -1 : 1);
export function split() {
  const docs = { core: { program: S.program, prev: S.prev, names: sorted(S.names), set: S.set, del: sorted(S.del), ...Object.fromEntries(LISTS.map(k => [k, byId(S[k])])) } };
  if (S.words.length) docs.words = { words: byId(S.words) };   // окремо, бо список довгий і росте
  for (const k of LOGS) for (const r of byId(S[k])) ((docs['log-' + r.date.slice(0, 7)] ??= {})[k] ??= []).push(r);
  return docs;
}
const hash = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = a * 33 ^ c; b = b * 31 ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pipe = (u, t) => new Response(new Blob([u]).stream().pipeThrough(t)).arrayBuffer().then(b => new Uint8Array(b));
export async function pack(s) {
  const u = new TextEncoder().encode(s);
  return window.CompressionStream ? 'z' + b64(await pipe(u, new CompressionStream('deflate'))) : 'u' + b64(u);
}
export async function unpack(s) {
  const u = un64(s.slice(1));
  return new TextDecoder().decode(s[0] === 'z' ? await pipe(u, new DecompressionStream('deflate')) : u);
}

const CH = 4000;
const keys = (d, m) => Array.from({ length: m.n }, (_, i) => `${d}_${m.s}_${i}`);
let busy = null, queued = null;
export function sync(c = cloud) {
  if (!c) return Promise.resolve();
  clearTimeout(timer); timer = 0;
  if (!busy) return once(c);
  return queued ??= busy.then(() => { queued = null; return once(c); });   // зміни, що з'явилися під час роботи
}
function once(c) {
  return busy = run(c).then(() => { status.bad = false; status.text = 'Копія в Telegram: ' + new Date().toLocaleTimeString('uk', { hour: '2-digit', minute: '2-digit' }); },
    e => { status.bad = true; status.text = 'Копія в Telegram не вдалася: ' + e.message; })
    .finally(() => { busy = null; onChange('status'); });
}
async function run(c) {
  // seen лежить разом із даними: інакше друге вікно могло б затерти чужі зміни старою копією
  const man = JSON.parse(await c.get('man') || '{}'), seen = S.seen;
  let pulled = false;
  for (const [d, m] of Object.entries(man)) {
    if (seen[d] === m.h) continue;
    const k = keys(d, m), got = await c.many(k);
    merge(JSON.parse(await unpack(k.map(x => got[x]).join(''))));
    seen[d] = m.h; pulled = true;
  }
  if (pulled) { write(); onChange('data'); }
  const old = [], next = { ...man };
  for (const [d, doc] of Object.entries(split())) {
    const s = JSON.stringify(doc), h = hash(s);
    if (man[d]?.h === h) continue;
    // пишемо в інший слот: якщо зв'язок обірветься, стара копія лишиться цілою
    const p = await pack(s), m = { h, n: Math.ceil(p.length / CH), s: man[d]?.s === 'a' ? 'b' : 'a' };
    await Promise.all(keys(d, m).map((k, i) => c.set(k, p.slice(i * CH, (i + 1) * CH))));
    if (man[d]) old.push(...keys(d, man[d]));
    next[d] = m; seen[d] = h;
  }
  for (const d of Object.keys(man)) if (d !== 'core' && !(d in split())) { old.push(...keys(d, man[d])); delete next[d]; delete seen[d]; }
  if (JSON.stringify(next) !== JSON.stringify(man)) await c.set('man', JSON.stringify(next));
  write();
  if (old.length) await c.del(old).catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { write(); if (timer) sync(); } });

export const backup = () => JSON.stringify({ format: 'kark-backup/1', made: new Date().toISOString(), ...split().core, words: S.words, ...Object.fromEntries(LOGS.map(k => [k, S[k]])) });
export function restore(b) {
  // чого зараз нема, те повертаємо як новий запис, навіть якщо його колись видалили
  const now = Date.now() + 1, c = { ...b, del: {} };
  for (const k of ALL) { const have = new Set(S[k].map(r => r.id)); c[k] = (b[k] || []).filter(r => r?.id).map(r => have.has(r.id) ? r : { ...r, u: now }); }
  if (c.program && (!S.program || S.program.empty)) c.program = { ...c.program, u: now };
  merge(c); save();
}

// Формат kark/1: перевірка файлу, розклад, підбір ваги.
import { S, save, put, uid } from './store.js';

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const DAY = { mon: 'Понеділок', tue: 'Вівторок', wed: 'Середа', thu: 'Четвер', fri: 'П’ятниця', sat: 'Субота', sun: 'Неділя' };
export const SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
export const SKILL = { vocab: 'Слова', grammar: 'Граматика', listening: 'Слухання', reading: 'Читання', speaking: 'Розмова', writing: 'Письмо' };
export const KIND = { run: 'Біг', bike: 'Велосипед', row: 'Гребля', rope: 'Скакалка', walk: 'Ходьба', swim: 'Плавання', other: 'Кардіо' };
export const EQ = { barbell: 'разом із грифом', dumbbell: 'одна гантель', belt: 'вага на поясі', machine: 'вага на тренажері', cable: 'вага на блоці', bodyweight: 'додаткова вага' };

export const EQN = { barbell: 'штанга', dumbbell: 'гантелі', machine: 'тренажер', cable: 'блок', bodyweight: 'своя вага', belt: 'своя вага з поясом' };

// ---- дати
export const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const date = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const shift = (s, n) => { const d = date(s); d.setDate(d.getDate() + n); return iso(d); };
export const wd = s => DAYS[(date(s).getDay() + 6) % 7];
export const monday = s => shift(s, -DAYS.indexOf(wd(s)));
export const gap = (a, b) => Math.round((date(b) - date(a)) / 864e5);
export const week = (s = iso()) => S.program?.start ? Math.floor(gap(monday(S.program.start), monday(s)) / 7) + 1 : null;

// ---- розбір файлу
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const show = v => v === undefined ? 'нічого' : JSON.stringify(v)?.slice(0, 40);

export function parse(text) {
  const E = [], err = s => { E.push(s); };
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) return { errors: ['Тут нема JSON. Він має починатися з { і закінчуватися на }.'] };
  let j;
  try { j = JSON.parse(text.slice(a, b + 1)); } catch (e) { return { errors: ['JSON зламаний, найчастіше через зайву або пропущену кому. Браузер каже: ' + e.message] }; }
  if (j.format === 'kark-backup/1') return { errors: [], backup: j };
  if (j.format !== undefined && j.format !== 'kark/1') return { errors: [`format має бути "kark/1", а там ${show(j.format)}.`] };

  const str = (o, k, where, must = true) => {
    if (typeof o[k] === 'string' && o[k].trim()) return o[k].trim();
    if (must || o[k] != null) err(`${where}: ${k} має бути текстом, а там ${show(o[k])}.`);
  };
  const days = (v, where) => {
    const l = (Array.isArray(v) ? v : [v]);
    if (v == null || !l.length || l.some(d => !DAYS.includes(d))) { err(`${where}: weekday має бути одним із ${DAYS.join(', ')}, а там ${show(v)}.`); return []; }
    return l;
  };
  const list = (v, where, what) => { if (Array.isArray(v) && v.length) return v; err(`${where}: ${what} має бути непорожнім списком.`); return []; };
  const uniq = (l, where) => { const s = new Set(); for (const x of l) if (x.id) { if (s.has(x.id)) err(`${where}: id "${x.id}" повторюється.`); s.add(x.id); } };
  const reps = (v, where) => {
    if (num(v, 1, 1000)) return { lo: v, hi: v };
    if (typeof v === 'string') {
      const m = v.trim().match(/^(\d+)(?:\s*[-–—]\s*(\d+))?$/);
      if (m) { const lo = +m[1], hi = +(m[2] || m[1]); if (lo >= 1 && hi >= lo) return { lo, hi }; }
      if (/^(max|amrap)$/i.test(v.trim())) return { lo: 1, hi: null };
    }
    err(`${where}: reps має бути числом або "8-10", а там ${show(v)}.`); return { lo: 1, hi: 1 };
  };
  const exercise = (x, where, base) => {
    if (!isObj(x)) { err(`${where}: має бути об’єктом.`); return {}; }
    const title = str(x, 'title', where), w = title ? `${where} «${title}»` : where;
    const o = { id: str(x, 'id', w), title };
    o.equipment = x.equipment ?? base?.equipment ?? 'machine';
    if (!EQ[o.equipment]) err(`${w}: equipment має бути одним із ${Object.keys(EQ).join(', ')}, а там ${show(x.equipment)}.`);
    o.sets = x.sets ?? base?.sets; if (!num(o.sets, 1, 30) || o.sets % 1) err(`${w}: sets має бути цілим числом, а там ${show(x.sets)}.`);
    Object.assign(o, x.reps === undefined && base ? { lo: base.lo, hi: base.hi } : reps(x.reps, w));
    o.weight = x.weight ?? null; if (o.weight !== null && !num(o.weight, 0, 1000)) err(`${w}: weight має бути числом у кг або null, а там ${show(x.weight)}.`);
    o.rest = x.rest ?? base?.rest ?? 90; if (!num(o.rest, 0, 1800)) err(`${w}: rest це секунди, число від 0 до 1800, а там ${show(x.rest)}.`);
    o.unit = (x.unit ?? base?.unit) === 'sec' ? 'sec' : 'rep';
    const p = x.progress ?? base?.progress; o.add = isObj(p) && num(p.add, 0, 100) ? p.add : base?.add || 0;
    if (x.progress != null && !(isObj(x.progress) && num(x.progress.add, 0, 100))) err(`${w}: progress має виглядати як {"when":"all_top","add":2.5}.`);
    if (x.note) o.note = String(x.note);
    if (x.anim != null) o.anim = String(x.anim);
    if (x.last != null) { if (typeof x.last === 'string' && readSets(x.last)) o.last = x.last; else err(`${w}: last має виглядати як "80x6/6/6", а там ${show(x.last)}.`); }
    return o;
  };

  const p = {};
  if (isObj(j.training)) {
    const T = j.training, W = 'training', rest = T.rest ?? 90;
    if (!num(rest, 0, 1800)) err(`training: rest це секунди, число від 0 до 1800, а там ${show(T.rest)}.`);
    p.training = {
      id: T.id || 'training', title: str(T, 'title', W, false) || 'Тренування', days: list(T.days, W, 'days').map((d, i) => {
        if (!isObj(d)) { err(`training: день ${i + 1} має бути об’єктом.`); return { exercises: [], weekdays: [] }; }
        const t = str(d, 'title', `training, день ${i + 1}`) || `День ${i + 1}`;
        const ex = list(d.exercises, t, 'exercises').map((x, n) => {
          const w = `${t}, вправа ${n + 1}`, o = exercise(x, w, { rest, sets: x?.sets });
          o.alternatives = (x?.alternatives == null ? [] : Array.isArray(x.alternatives) ? x.alternatives : (err(`${w}: alternatives має бути списком.`), [])).map((y, m) => exercise(y, `${w}, заміна ${m + 1}`, o));
          uniq([o, ...o.alternatives], w); return o;
        });
        uniq(ex, t);
        return { id: d.id || 'day-' + (i + 1), title: t, weekdays: days(d.weekday, t), exercises: ex };
      })
    };
    uniq(p.training.days, 'training.days');
  }
  if (isObj(j.cardio)) p.cardio = {
    title: str(j.cardio, 'title', 'cardio', false) || 'Кардіо', sessions: list(j.cardio.sessions, 'cardio', 'sessions').map((c, i) => {
      if (!isObj(c)) { err(`cardio: сесія ${i + 1} має бути об’єктом.`); return {}; }
      const t = str(c, 'title', `cardio, сесія ${i + 1}`) || `Сесія ${i + 1}`, w = `Кардіо «${t}»`, o = { id: c.id || 'cardio-' + (i + 1), title: t, weekdays: days(c.weekday, w), kind: KIND[c.kind] ? c.kind : 'other' };
      if (c.pulse != null) o.pulse = String(c.pulse);
      if (c.note) o.note = String(c.note);
      if (isObj(c.intervals)) {
        const v = c.intervals; o.intervals = { warmup: v.warmup ?? 0, rounds: v.rounds, work: v.work, rest: v.rest ?? 0, cooldown: v.cooldown ?? 0 };
        if (!num(v.rounds, 1, 200) || v.rounds % 1 || !num(v.work, 1, 7200) || ['warmup', 'rest', 'cooldown'].some(k => !num(o.intervals[k], 0, 7200))) err(`${w}: intervals потребує rounds і work, а warmup, rest і cooldown у секундах.`);
      } else if (num(c.minutes, 1, 1000)) o.minutes = c.minutes;
      else err(`${w}: потрібні minutes або intervals.`);
      return o;
    })
  };
  if (p.cardio) uniq(p.cardio.sessions, 'cardio.sessions');
  if (isObj(j.language)) {
    const L = j.language, wk = {};
    if (!isObj(L.week)) err('language: week має бути об’єктом із днями mon…sun.');
    else for (const [d, l] of Object.entries(L.week)) {
      if (!DAYS.includes(d)) { err(`language.week: нема такого дня "${d}".`); continue; }
      if (!Array.isArray(l)) { err(`language.week.${d} має бути списком.`); continue; }
      wk[d] = l.map((x, i) => {
        if (!SKILL[x?.skill]) err(`Мова, ${DAY[d].toLowerCase()}, блок ${i + 1}: skill має бути одним із ${Object.keys(SKILL).join(', ')}, а там ${show(x?.skill)}.`);
        if (!num(x?.minutes, 1, 600)) err(`Мова, ${DAY[d].toLowerCase()}, блок ${i + 1}: minutes має бути числом, а там ${show(x?.minutes)}.`);
        return { skill: x?.skill, minutes: x?.minutes, ...(Array.isArray(x?.note) ? x.note.length && { note: x.note.map(String) } : x?.note && { note: String(x.note) }) };
      });
    }
    p.language = { title: str(L, 'title', 'language', false) || 'Мова', level: L.level ? String(L.level) : '', goal: L.goal ? String(L.goal) : '', week: wk };
  }
  if (isObj(j.books)) {
    const B = j.books;
    for (const k of ['year_goal', 'pages_per_day']) if (B[k] != null && !num(B[k], 1, 5000)) err(`books: ${k} має бути числом, а там ${show(B[k])}.`);
    if (B.queue != null && !Array.isArray(B.queue)) err('books: queue має бути списком.');
    p.books = { year_goal: B.year_goal ?? null, pages_per_day: B.pages_per_day ?? null, queue: (Array.isArray(B.queue) ? B.queue : []).map((x, i) => ({ title: str(x || {}, 'title', `Книга ${i + 1}`), author: x?.author ? String(x.author) : '', pages: num(x?.pages, 1, 20000) ? x.pages : null })) };
  }
  if (isObj(j.reminders)) {
    p.reminders = {};
    for (const k of ['training', 'cardio', 'language', 'books']) if (j.reminders[k] != null) {
      if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(j.reminders[k])) err(`reminders: ${k} має бути часом "17:30", а там ${show(j.reminders[k])}.`);
      else p.reminders[k] = j.reminders[k].padStart(5, '0');
    }
    if (num(j.reminders.missed_days, 1, 60)) p.reminders.missed_days = j.reminders.missed_days;
  }
  if (!E.length && !Object.keys(p).length) err('У файлі нема жодного розділу: training, cardio, language або books.');
  if (j.start != null) { if (typeof j.start === 'string' && /^\d{4}-\d\d-\d\d$/.test(j.start) && iso(date(j.start)) === j.start) p.start = j.start; else err(`start має бути датою "2027-03-01", а там ${show(j.start)}.`); }
  if (j.weeks != null) { if (num(j.weeks, 1, 104) && j.weeks % 1 === 0) p.weeks = j.weeks; else err(`weeks має бути цілим числом тижнів, а там ${show(j.weeks)}.`); }
  p.title = typeof j.title === 'string' ? j.title : 'Програма';
  return E.length ? { errors: E } : { errors: [], program: p };
}

// ---- встановлення: міняються тільки ті розділи, які є у файлі
export function install(p) {
  const old = S.program?.empty ? null : S.program, now = Date.now(), n = { ...old, at: { ...old?.at } };
  for (const k of ['training', 'cardio', 'language', 'books', 'reminders']) if (p[k]) { n[k] = k === 'reminders' && !p.training ? { ...old?.reminders, ...p.reminders } : p[k]; n.at[k] = now; }
  if (p.training || !old) { n.title = p.title; n.start = p.start || iso(); n.weeks = p.weeks || null; }
  n.u = now; delete n.empty;
  if (old) S.prev = { ...old, u: now };
  S.program = n;
  for (const d of p.training?.days || []) for (const x of d.exercises) for (const e of [x, ...x.alternatives]) S.names[e.id] = { title: e.title, equipment: e.equipment, unit: e.unit, ...(e.anim && { anim: e.anim }) };
  const have = new Set(S.books.map(b => b.title.toLowerCase()));
  for (const b of p.books?.queue || []) if (!have.has(b.title.toLowerCase())) { have.add(b.title.toLowerCase()); put('books', { id: uid(), title: b.title, author: b.author, pages: b.pages, page: 0, status: 'queue' }); }
  save();
}
export function undoInstall() { const p = S.prev; if (!p) return; S.prev = { ...S.program, u: Date.now() }; S.program = { ...p, u: Date.now() }; save(); }

// ---- план на день
// note мови буває списком: рядок на кожен тиждень. Завантажив під кінець тижня, то перший тиждень почнеться з понеділка.
function lesson(b, s) {
  if (!Array.isArray(b.note)) return b;
  const t = iso(new Date(S.program.at?.language || Date.now())), m = shift(monday(t), DAYS.indexOf(wd(t)) > 3 ? 7 : 0), i = Math.floor(gap(m, monday(s)) / 7);
  return { ...b, note: b.note[Math.max(0, i) % b.note.length] };
}
export const has = k => !!S.program?.[k];
export function plan(s) {
  const d = wd(s), P = S.program || {};
  return {
    training: P.training?.days.filter(x => x.weekdays.includes(d)) || [],
    cardio: P.cardio?.sessions.filter(x => x.weekdays.includes(d)) || [],
    language: (P.language?.week[d] || []).map(b => lesson(b, s)), pages: P.books?.pages_per_day || 0,
  };
}
export const minutes = c => c.minutes ?? Math.round((c.intervals.warmup + c.intervals.rounds * (c.intervals.work + c.intervals.rest) + c.intervals.cooldown) / 60);
export const studied = (from, to, skill) => S.study.filter(x => x.date >= from && x.date <= to && (!skill || x.skill === skill)).reduce((a, x) => a + x.min, 0);
export const estimate = d => Math.max(5, Math.round(d.exercises.reduce((a, e) => a + e.sets * (45 + e.rest), 0) / 300) * 5);

// ---- «80x6/6/6» або «45x15/50x15»: вага, повтори по підходах
const X = '[xх×*]', N = '\\d+(?:[.,]\\d+)?', SETS = new RegExp(`${N}\\s*${X}\\s*${N}(?:\\s*/\\s*(?:${N}\\s*${X}\\s*)?${N})*`, 'i');
export function readSets(t) {
  const m = String(t ?? '').match(SETS); if (!m) return null;
  const nn = s => parseFloat(s.replace(',', '.')); let w = 0;
  const l = m[0].split('/').map(s => { const p = s.trim().split(new RegExp(X, 'i')); if (p[1] !== undefined) w = nn(p[0]); return { w, r: Math.floor(nn(p.at(-1))) }; }).filter(s => s.r > 0 && s.r <= 1000 && s.w <= 1000);
  return l.length ? l.slice(0, 30) : null;
}
// що було до застосунку: поле last або «Минуле 80x6/6/6» у нотатці вправи
export const prior = e => readSets(e.last) || readSets(e.note?.match(/(?:минул|останн|попередн)\S*\s*:?\s*(\d.*)/i)?.[1]);

// ---- заміни: з програми і додані власноруч
export const variants = e => { const l = [e, ...(e.alternatives || [])], have = new Set(l.map(x => x.id)); for (const a of S.alts) if (a.slot === e.id && !have.has(a.ex.id)) { have.add(a.ex.id); l.push({ sets: e.sets, lo: e.lo, hi: e.hi, rest: e.rest, unit: e.unit, add: 0, weight: null, ...a.ex, own: a.id }); } return l; };
export function addAlt(slot, ex) {
  S.names[ex.id] ??= { title: ex.title, equipment: ex.equipment, unit: ex.unit || 'rep' };
  if (!variants(slot).some(x => x.id === ex.id)) put('alts', { id: uid(), slot: slot.id, ex }); else save();
}

// ---- історія вправи
export const sorted = () => [...S.workouts].sort((a, b) => a.start - b.start);
export function history(id) {
  return sorted().flatMap(w => { const sets = w.ex.filter(e => e.id === id).flatMap(e => e.sets); return sets.length ? [{ id: w.id, date: w.date, day: w.day, start: w.start, sets }] : []; });
}
export const top = sets => Math.max(...sets.map(s => s.w));
export const orm = s => s.r <= 1 ? s.w : s.w * (1 + s.r / 30);
export const best = sets => Math.max(...sets.map(orm));
export const name = id => S.names[id]?.title || id;

// Робоча вага: остання з історії, плюс надбавка, якщо всі підходи на верхній межі.
// Щойно завантажена програма важливіша за історію: її вагу вже порахувала АІ.
// Та сама вправа у важкий і легкий день має різну вагу, тому спершу дивимось історію цього дня.
export function suggest(e, day) {
  const all = history(e.id), same = day ? all.filter(x => x.day === day) : all, h = same.at(-1), any = h || all.at(-1);
  if (!h || (e.weight !== null && (S.program?.at?.training || 0) > h.start)) return { w: e.weight ?? (any ? top(any.sets) : e.equipment === 'barbell' ? S.set.bar : 0), up: 0, last: any };
  const w = top(h.sets), work = h.sets.filter(s => s.w === w), full = e.hi && e.add && work.length >= e.sets && work.every(s => s.r >= e.hi);
  return { w: w + (full ? e.add : 0), up: full ? e.add : 0, last: h };
}
export const PL = [25, 20, 15, 10, 5, 2.5, 1.25];
export function side(kg, bar = S.set.bar) {
  let r = (kg - bar) / 2; const o = [];
  for (const p of PL) while (r >= p - 1e-9) { o.push(p); r -= p; }
  return { plates: o, rest: Math.max(0, Math.round(r * 200) / 100) };
}
export function missed() {
  // скільки запланованих тренувань поспіль пропущено до сьогодні
  if (!has('training')) return 0;
  let n = 0;
  for (let i = 1, s = iso(); i <= 21; i++) {
    const d = shift(s, -i); if (d < S.program.start) break;
    if (S.workouts.some(w => w.date === d)) break;
    if (plan(d).training.length) n++;
  }
  return n;
}

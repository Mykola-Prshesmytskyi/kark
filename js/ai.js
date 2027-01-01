// Тексти для АІ: промпт із форматом і звіт за чотири тижні.
import { S } from './store.js';
import * as P from './program.js';

const RULES = `Правила формату kark/1:
1. Верхній рівень: format="kark/1", title, start (РРРР-ММ-ДД, понеділок), weeks.
2. Розділи: training, cardio, language, books, reminders. Непотрібні пропусти.
3. id англійською через дефіс. Та сама вправа завжди має той самий id.
4. weekday: mon, tue, wed, thu, fri, sat, sun. Можна список: ["mon","thu"].
5. training: { id, title, rest, days: [{ id, title, weekday, exercises: [...] }] }
6. Вправа: id, title, equipment, sets, reps ("6-8", 10 або "max"), weight (кг), rest, note.
   equipment: barbell, dumbbell, machine, cable, belt, bodyweight.
   Для dumbbell вага однієї гантелі, для barbell разом із грифом.
   Бери звичні назви для id: barbell-bench-press, lat-pulldown, leg-extension.
   last: "80x6/6/6" — вага й повтори минулого разу, якщо я їх написав.
   Не знаєш вагу — став null. Вправа на час: "unit": "sec", reps у секундах.
   rest — перерва між підходами в секундах. training.rest діє для всіх вправ,
   rest у вправі або в заміні перекриває його. Важкі базові 150–240, дрібні 60–90.
7. До кожної базової вправи додай alternatives: 1–3 заміни з тими самими полями,
   своєю вагою й повторами. Чого не вкажеш, візьметься з основної вправи.
8. progress: {"when":"all_top","add":2.5} — додати вагу, коли всі підходи
   зроблені на верхній межі повторів.
9. cardio: { title, sessions: [{ id, title, weekday, kind, pulse, minutes }] }
   kind: run, bike, row, rope, walk, swim, other. Замість minutes можна
   intervals: { warmup, rounds, work, rest, cooldown }, час у секундах.
10. language: { title, level, goal, week: { mon: [{ skill, minutes, note }], ... } }
    skill: vocab, grammar, listening, reading, speaking, writing.
11. books: { year_goal, pages_per_day, queue: [{ title, author, pages }] }
12. reminders: час "ГГ:ХХ" для training, cardio, language, books
    і missed_days — через скільки пропущених тренувань нагадати.`;

export const PROMPT = `Склади мені програму й віддай ТІЛЬКИ JSON, без пояснень.

Про мене:
- ціль: [сила / маса / схуднення / витривалість]
- стаж і робочі ваги: [жим 80×8, присід 100×6 …]
- днів на тиждень і обладнання: [4 дні, звичайний зал]
- болить або не можна: [плече, коліно, нічого]
- кардіо: [2 рази, біг і велосипед]
- мова: [яка, який рівень зараз, який хочу, скільки годин на тиждень]
- книги: [скільки на рік, теми]
- о котрій нагадувати: [зал 17:30, мова 08:30, книги 22:00]

${RULES}`;

const sets = l => l.map(s => `${s.w}×${s.r}`).join(', ');
export function report() {
  const to = P.iso(), from = P.shift(to, -27), p = S.program || {}, o = [], within = l => l.filter(x => x.date >= from && x.date <= to).sort((a, b) => a.date < b.date ? -1 : 1);
  o.push(`Це мій звіт за 4 тижні, ${from} — ${to}. Проаналізуй його й склади наступну програму. Віддай ТІЛЬКИ JSON у форматі kark/1, без пояснень. Зберігай ті самі id вправ.`, '');
  if (p.title) o.push(`Поточна програма: ${p.title}, тиждень ${P.week()}${p.weeks ? ' з ' + p.weeks : ''}.`);
  const W = within(S.workouts), by = {};
  for (const w of W) for (const e of w.ex) (by[e.id] ??= []).push(`  ${w.date}: ${sets(e.sets)}${e.for !== e.id ? ` (замість ${e.for})` : ''}`);
  let plan = 0; for (let i = 0; i < 28; i++) { const d = P.shift(from, i); if (!p.start || d >= p.start) plan += P.plan(d).training.length; }
  o.push('', `ТРЕНУВАННЯ: ${W.length}${plan ? ` із ${plan} запланованих` : ''}. Вага в кг × повтори.`);
  for (const [id, l] of Object.entries(by)) o.push(`${P.name(id)} [${id}]`, ...l);
  const C = within(S.cardio);
  if (C.length) o.push('', 'КАРДІО:', ...C.map(c => `  ${c.date} ${c.title}: ${c.min} хв${c.km ? `, ${c.km} км` : ''}${c.pulse ? `, пульс ${c.pulse}` : ''}${c.rpe ? `, важкість ${c.rpe}/10` : ''}`));
  const sk = {}; for (const s of within(S.study)) sk[s.skill] = (sk[s.skill] || 0) + s.min;
  if (p.language || Object.keys(sk).length) { const pl = {}; for (const b of Object.values(p.language?.week || {}).flat()) pl[b.skill] = (pl[b.skill] || 0) + b.minutes * 4; o.push('', `МОВА${p.language ? `: ${p.language.title} ${p.language.level} → ${p.language.goal}` : ''}, хвилин за 4 тижні:`, ...[...new Set([...Object.keys(pl), ...Object.keys(sk)])].map(k => `  ${k}: ${sk[k] || 0}${pl[k] ? ` із ${pl[k]}` : ''}`)); }
  const B = S.books.filter(b => b.status !== 'queue');
  if (B.length) o.push('', 'КНИГИ:', ...B.filter(b => b.status === 'reading' || b.doneAt >= from).map(b => `  ${b.title}: ${b.status === 'done' ? 'прочитано ' + b.doneAt : 'читаю, с. ' + (b.page || 0)}`));
  const N = S.notes.filter(n => n.link?.startsWith('ex:') && n.date >= from);
  if (N.length) o.push('', 'НОТАТКИ ДО ВПРАВ:', ...N.map(n => `  ${P.name(n.link.slice(3))}: ${n.text.replace(/\n/g, ' ')}`));
  return o.join('\n') + '\n\nЩо змінити: [допиши свої побажання]\n\n' + RULES;
}

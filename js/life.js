// Кардіо, мова, книги, нотатки.
import { S, save, put, drop, uid } from './store.js';
import * as P from './program.js';
import { $, A, F, views, go, back, swap, render, sheet, closeSheet, esc, f, val, mm, day, long, many, head, empty, icon, field, area, toast, here, copyText } from './ui.js';
import * as tg from './tg.js';
import { word, latest } from './learn.js';

// ================= таймер кардіо й мови
const TL = () => S.live?.kind === 'time' ? S.live : null;
const spent = l => ((l.paused || Date.now()) - l.start) / 1000;
function phases(c) {
  if (!c.intervals) return [{ t: 'work', d: c.minutes * 60, n: 0 }];
  const v = c.intervals, o = []; if (v.warmup) o.push({ t: 'warm', d: v.warmup });
  for (let i = 1; i <= v.rounds; i++) { o.push({ t: 'work', d: v.work, n: i }); if (v.rest && i < v.rounds) o.push({ t: 'rest', d: v.rest, n: i }); }
  if (v.cooldown || v.rest) o.push({ t: 'cool', d: v.cooldown || v.rest });
  return o;
}
const PH = { warm: 'Розминка', work: 'Швидко', rest: 'Легко', cool: 'Заминка' };
function at(l) { let e = spent(l), i = 0; const p = l.ph; while (i < p.length && e >= p[i].d) { e -= p[i].d; i++; } return i < p.length ? { i, left: p[i].d - e, p: p[i] } : { i, left: 0, over: e }; }

async function begin(x) {
  tg.arm();
  if (S.live && !await tg.confirmBox(`«${S.live.title}» ще триває. Кинути його без збереження?`)) return;
  S.live = { kind: 'time', start: Date.now(), paused: 0, seen: 0, date: P.iso(), ...x }; save(); tg.hit('medium'); tg.guardClose(true); go('timer');
}
function end() { S.live = null; save(); tg.awake(false); tg.guardClose(false); }

const ses = id => S.program?.cardio?.sessions.find(c => c.id === id);
views.cardio = ({ id, d }) => {
  const c = ses(id); if (!c) return empty('Сесії вже нема', 'Програму змінили.');
  const v = c.intervals, h = S.cardio.filter(x => x.sid === id).sort((a, b) => a.date < b.date ? 1 : -1);
  return head(esc(c.title), `${P.KIND[c.kind]}, ${P.minutes(c)} хв${c.pulse ? ', пульс ' + esc(c.pulse) : ''}`) + (c.note ? `<p class="hint">${esc(c.note)}</p>` : '')
    + (v ? `<section>${[v.warmup && ['Розминка', mm(v.warmup)], ['Швидко', `${v.rounds} × ${mm(v.work)}`], v.rest && ['Легко між раундами', mm(v.rest)], v.cooldown && ['Заминка', mm(v.cooldown)]].filter(Boolean).map(x => `<div class="row"><span class="g"><b>${x[0]}</b></span><span class="num">${x[1]}</span></div>`).join('')}</section>` : '')
    + (h.length ? `<section><h2>Минулі рази</h2>${h.slice(0, 8).map(x => `<button class="row" data-a="centry" data-id="${x.id}"><span class="g"><b>${day(x.date)}</b><small>${f(x.min)} хв${x.pulse ? ', пульс ' + x.pulse : ''}${x.rpe ? ', важкість ' + x.rpe : ''}</small></span>${x.km ? `<span class="num">${f(x.km)} км</span>` : ''}</button>`).join('')}</section>` : '')
    + `<div class="foot">${d && d < P.iso() ? `<button class="btn" data-a="cSave" data-id="${esc(id)}" data-d="${d}">Записати за ${day(d)}</button>` : `<button class="btn" data-a="cStart" data-id="${esc(id)}">Почати</button><button class="btn q" data-a="cSave" data-id="${esc(id)}">Записати без таймера</button>`}</div>`;
};
A.cStart = ({ id }) => { const c = ses(id); begin({ sid: id, title: c.title, ph: phases(c), sport: c.kind }); };
A.lStart = ({ skill, min, note }) => begin({ skill, title: P.SKILL[skill], ph: [{ t: 'work', d: min * 60, n: 0 }], note: note || '' });

views.timer = () => {
  const l = TL(); if (!l) return empty('Таймер не йде', 'Запусти його з кардіо або з мови.');
  tg.awake(!l.paused);
  const a = at(l), rounds = l.ph.filter(p => p.t === 'work').length, nx = l.ph[a.i + 1];
  const name = !a.p ? 'Час вийшов' : !a.p.n ? (l.ph.length > 1 ? PH[a.p.t] : l.title) : `${PH[a.p.t]}, раунд ${a.p.n} з ${rounds}`;
  return head(esc(l.title), l.note ? esc(l.note) : '')
    + `<div class="clock ${a.p && (a.p.t === 'work' || l.ph.length === 1) ? 'hot' : ''}"><b>${esc(name)}</b><div class="num huge" id="tm" role="timer">${a.p ? mm(a.left) : '+' + mm(a.over)}</div><span>${nx ? `Далі ${PH[nx.t].toLowerCase()}, ${mm(nx.d)}` : 'Усього <span id="all">' + mm(spent(l)) + '</span>'}</span></div>`
    + (l.ph.length > 1 ? `<div class="rnd" aria-hidden="true">${l.ph.map((p, i) => `<i class="${p.t} ${i < a.i ? 'd' : i === a.i ? 'n' : ''}"></i>`).join('')}</div>` : '')
    + `<div class="foot"><button class="btn" data-a="pause">${l.paused ? 'Продовжити' : 'Пауза'}</button><div class="two"><button class="btn q" data-a="tDone">Завершити</button><button class="btn q" data-a="tQuit">Кинути</button></div></div>`;
};
A.pause = () => { const l = TL(); tg.arm(); if (l.paused) { l.start += Date.now() - l.paused; l.paused = 0; } else l.paused = Date.now(); save(); tg.hit('medium'); render(); };
A.tQuit = async () => { if (await tg.confirmBox('Кинути без збереження?')) { end(); back(); } };
A.tDone = () => {
  const l = TL(), min = Math.max(1, Math.round(spent(l) / 60));
  if (!l.paused) { l.paused = Date.now(); save(); render(); }
  if (l.skill) { put('study', { date: l.date, skill: l.skill, min, ...(l.note && { note: l.note }) }); end(); go('lang'); toast(`Записано: ${P.SKILL[l.skill].toLowerCase()}, ${min} хв`); }
  else cForm(l.sid, l.title, min);
};
export function tickTimer() {
  const l = TL(); if (!l || l.paused) return;
  const a = at(l);
  if (a.i !== l.seen) { l.seen = a.i; save(); tg.ring(); if (S.set.sound) tg.caw(a.p?.t === 'work' ? 2 : a.p ? 1 : 3); if (here().v !== 'timer') go('timer'); else render(); return; }
  if (here().v !== 'timer') return;
  const t = $('#tm'); if (t) t.textContent = a.p ? mm(a.left) : '+' + mm(a.over);
  if ($('#all')) $('#all').textContent = mm(spent(l));
}

const when = d => `<label>Дата<input type="date" name="date" value="${d || P.iso()}" max="${P.iso()}" required></label>`;
const okDate = d => d && d <= P.iso() ? d : P.iso();
function cForm(id, title, min, d) {
  sheet(`<h2>${esc(title)}</h2><form data-f="cardio" data-id="${esc(id)}" data-t="${esc(title)}">${TL() ? '' : when(d)}${field('min', 'Хвилини', f(min), 'inputmode="decimal" required')}${field('km', 'Дистанція, км', '', 'inputmode="decimal"')}${field('pulse', 'Середній пульс', '', 'inputmode="numeric"')}${field('rpe', 'Важкість від 1 до 10', '', 'inputmode="numeric"')}<button class="btn">Зберегти</button></form>`);
}
A.cSave = ({ id, d }) => { const c = ses(id); cForm(id, c.title, P.minutes(c), d); };
F.cardio = (v, { id, t }) => {
  const min = val(v.min), rpe = val(v.rpe), l = TL();
  if (!min || min < 0) return toast('Вкажи хвилини');
  if (rpe !== null && (rpe < 1 || rpe > 10)) return toast('Важкість має бути від 1 до 10');
  const own = l && l.sid === id;
  const date = own ? l.date : okDate(v.date), now = date === P.iso();
  put('cardio', { date, sid: id, title: t, min, km: val(v.km), pulse: val(v.pulse), rpe, start: own ? l.start : now ? Date.now() : +P.date(date) + 7 * 36e5 });
  if (own) end();
  closeSheet(); tg.hit('heavy'); go('today', now ? {} : { d: date }); toast('Кардіо записано');
};

// ================= мова
views.lang = () => {
  const L = S.program?.language, t = P.iso(), m = P.monday(t), e = P.shift(m, 6);
  if (!L) return head('Мова') + empty('Плану ще нема', 'Дай відповідь на кілька питань, і я складу промпт для АІ. Її відповідь закинеш сюди.', '<button class="btn" data-a="langai">Скласти план з АІ</button><button class="btn q" data-a="go" data-v="import">Вже маю JSON</button><button class="btn q" data-a="lAdd">Записати час</button>') + mine() + recent();
  const pl = {}; for (const b of Object.values(L.week).flat()) pl[b.skill] = (pl[b.skill] || 0) + b.minutes;
  for (const s of S.study) if (s.date >= m && s.date <= e) pl[s.skill] ??= 0;
  const all = Object.values(pl).reduce((a, b) => a + b, 0), done = P.studied(m, e), today = P.plan(t).language, nx = today.find(b => P.studied(t, t, b.skill) < b.minutes);
  return head(esc(L.title) + (L.level || L.goal ? ` ${esc([L.level, L.goal].filter(Boolean).join(' → '))}` : ''), `${P.DAY[P.wd(t)]}, ${long(t)}`)
    + `<div><span class="num mid">${done}</span> з ${all} хв за тиждень</div>`
    + `<div class="skills">${Object.entries(pl).map(([k, v]) => { const d = P.studied(m, e, k); return `<div class="mt"><p><span>${P.SKILL[k]}</span><span class="mut">${v ? `${d} з ${v} хв` : d + ' хв'}</span></p><s><i style="width:${v ? Math.min(100, d / v * 100) : 100}%"></i></s></div>`; }).join('')}</div>`
    + `<section><h2>Сьогодні</h2>${today.map(b => block(b, t)).join('') || '<p class="mut">За планом сьогодні вихідний.</p>'}<button class="btn q" data-a="lAdd">Записати час вручну</button></section>` + mine() + recent() + '<button class="btn q" data-a="langai">Новий план з АІ</button>'
    + (nx ? `<div class="foot"><button class="btn" data-a="lStart" data-skill="${nx.skill}" data-min="${nx.minutes}" data-note="${esc(nx.note)}">Почати: ${P.SKILL[nx.skill].toLowerCase()}, ${nx.minutes} хв</button></div>` : '');
};
export const block = (b, d) => { const ok = P.studied(d, d, b.skill) >= b.minutes; return `<div class="row"><button class="ckb" data-a="lCheck" data-skill="${b.skill}" data-min="${b.minutes}" data-d="${d}" role="checkbox" aria-checked="${ok}" aria-label="${P.SKILL[b.skill]}, ${b.minutes} хв"><i class="ck ${ok ? 'on' : ''}"></i></button><button class="g" data-a="${d === P.iso() ? 'lStart' : 'lCheck'}" data-d="${d}" data-skill="${b.skill}" data-min="${b.minutes}" data-note="${esc(b.note)}"><b>${P.SKILL[b.skill]}</b><small>${esc(S.program.language.title)}, ${b.minutes} хв${b.note ? `<br>${esc(b.note)}` : ''}</small></button></div>`; };
A.lCheck = ({ skill, min, d }) => {
  if (d > P.iso()) return toast('Цей день ще не настав');
  const was = P.studied(d, d, skill);
  if (was >= +min) { const own = S.study.filter(x => x.date === d && x.skill === skill && x.auto); if (!own.length) return toast('Час записано вручну, його видно на вкладці «Мова»'); own.forEach(x => drop('study', x.id)); }
  else put('study', { date: d, skill, min: min - was, auto: true });
  tg.hit('medium'); render();
};
const mine = () => `<section><h2>Слова</h2>${latest('', 3).map(w => word(w)).join('')}<button class="btn q" data-a="${S.words.length ? 'go" data-v="words' : 'word'}">${S.words.length ? `Усі слова, ${S.words.length}` : 'Записати слово'}</button></section>`;
const recent = () => { const l = [...S.study].sort((a, b) => b.date < a.date ? -1 : b.date > a.date ? 1 : b.u - a.u).slice(0, 6); return l.length ? `<section><h2>Записи</h2>${l.map(x => `<button class="row" data-a="lDel" data-id="${x.id}"><span class="g"><b>${P.SKILL[x.skill]}</b><small>${day(x.date)}${x.note ? ', ' + esc(x.note) : ''}</small></span><span class="num">${x.min} хв</span></button>`).join('')}</section>` : ''; };
A.lDel = ({ id }) => { const x = S.study.find(s => s.id === id); sheet(`<h2>${P.SKILL[x.skill]}, ${x.min} хв</h2><p>${long(x.date)}${x.note ? '. ' + esc(x.note) : ''}</p><button class="btn q" data-a="lDrop" data-id="${id}">Видалити запис</button>`); };
A.lDrop = ({ id }) => { drop('study', id); closeSheet(); render(); };
A.lAdd = () => sheet(`<h2>Записати час</h2><form data-f="study"><label>Навичка<select name="skill">${Object.entries(P.SKILL).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>${when()}${field('min', 'Хвилини', '', 'inputmode="numeric" required')}${field('note', 'Що робив')}<button class="btn">Зберегти</button></form>`);
F.study = v => { const m = Math.round(val(v.min)); if (!m || m < 1 || m > 1440) return toast('Вкажи хвилини'); put('study', { date: okDate(v.date), skill: v.skill, min: m, ...(v.note.trim() && { note: v.note.trim() }) }); closeSheet(); render(); };

// ================= книги
const yr = () => P.iso().slice(0, 4);
const book = id => S.books.find(b => b.id === id);
const tint = ['', 'w', 'g', 'y'];
views.books = () => {
  const done = S.books.filter(b => b.status === 'done' && b.doneAt?.startsWith(yr())).sort((a, b) => a.doneAt < b.doneAt ? -1 : 1), goal = S.program?.books?.year_goal;
  const now = S.books.filter(b => b.status === 'reading'), q = S.books.filter(b => b.status === 'queue'), old = S.books.filter(b => b.status === 'done').sort((a, b) => a.doneAt < b.doneAt ? 1 : -1);
  const need = goal ? goal * (P.gap(yr() + '-01-01', P.iso()) + 1) / 365 : 0, lag = Math.floor(need) - done.length;
  return `<div class="cnt"><span class="num huge">${done.length}</span><p>${goal ? `з ${goal} за ${yr()} рік<br><span class="mut">${lag > 0 ? `відстаєш на ${many(lag, 'книгу', 'книги', 'книг')}` : 'йдеш за планом'}</span>` : `за ${yr()} рік`}</p></div>`
    + (done.length ? `<div class="shelf" aria-hidden="true">${done.slice(-30).map((b, i) => `<i class="${tint[i % 4]}" style="height:${62 + (b.title.length * 7) % 34}%"></i>`).join('')}</div>` : '')
    + (now.length ? `<section><h2>Читаю</h2>${now.map(b => `<div class="row"><button class="g" data-a="go" data-v="book" data-id="${b.id}"><b>${esc(b.title)}</b><small>${esc(b.author)}${b.author ? ', ' : ''}с. ${b.page || 0}${b.pages ? ' з ' + b.pages : ''}</small>${b.pages ? `<s><i style="width:${Math.min(100, b.page / b.pages * 100)}%"></i></s>` : ''}</button><button class="tog" data-a="page" data-id="${b.id}">Сторінка</button></div>`).join('')}</section>` : '')
    + (q.length ? `<section><h2>Черга</h2>${q.map(b => `<div class="row"><button class="g" data-a="go" data-v="book" data-id="${b.id}"><b>${esc(b.title)}</b><small>${esc(b.author)}</small></button><button class="tog" data-a="bRead" data-id="${b.id}">Почати</button></div>`).join('')}</section>` : '')
    + `<button class="btn ${now.length ? 'q' : ''}" data-a="bEdit">Додати книгу</button>`
    + (S.ideas.length ? `<section><h2>Останні ідеї</h2>${[...S.ideas].sort((a, b) => b.u - a.u).slice(0, 3).map(idea).join('')}</section>` : '')
    + (S.words.length ? `<section><h2>Нові слова</h2>${latest('', 3).map(w => word(w)).join('')}<button class="btn q" data-a="go" data-v="words">Усі слова, ${S.words.length}</button></section>` : '')
    + (old.length ? `<section><h2>Прочитані</h2>${old.map(b => `<button class="row" data-a="go" data-v="book" data-id="${b.id}"><span class="g"><b>${esc(b.title)}</b><small>${esc(b.author)}${b.author ? ', ' : ''}${day(b.doneAt)} ${b.doneAt.slice(0, 4)}</small></span><span class="mut">${many(S.ideas.filter(i => i.book === b.id).length, 'ідея', 'ідеї', 'ідей')}</span></button>`).join('')}</section>` : '')
    + (S.books.length ? '' : '<p class="mut">Додай книгу, яку читаєш зараз, або закинь чергу у JSON.</p>')
    + (now.length ? '<div class="foot"><div class="two"><button class="btn" data-a="idea">+ Ідея</button><button class="btn" data-a="word">+ Слово</button></div></div>' : '');
};
const idea = i => `<button class="qt" data-a="idea" data-id="${i.id}"><span>${esc(i.text)}</span>${i.act ? `<b>Що роблю: ${esc(i.act)}</b>` : ''}<small>${esc(book(i.book)?.title || 'Без книги')}${i.page ? ', с. ' + i.page : ''}</small></button>`;
views.book = ({ id }) => {
  const b = book(id); if (!b) return empty('Книги нема', 'Її видалили.');
  const l = S.ideas.filter(i => i.book === id).sort((x, y) => (x.page || 0) - (y.page || 0));
  return head(esc(b.title), esc(b.author), `<button class="tog" data-a="bEdit" data-id="${id}">Змінити</button>`)
    + (b.status === 'done' ? `<p>Прочитано ${long(b.doneAt)} ${b.doneAt.slice(0, 4)}</p>` : b.status === 'reading' ? `<div class="mt"><p><span>Сторінка ${b.page || 0}${b.pages ? ' з ' + b.pages : ''}</span></p>${b.pages ? `<s><i style="width:${Math.min(100, b.page / b.pages * 100)}%"></i></s>` : ''}</div>` : '')
    + `<section><h2>Що дала книга</h2>${l.map(idea).join('') || '<p class="mut">Ще нічого не записано.</p>'}</section>`
    + `<section><h2>Нові слова</h2>${latest(id).map(w => word(w, false)).join('') || '<p class="mut">Незнайомі слова з цієї книги будуть тут.</p>'}</section>`
    + `<div class="foot"><div class="two"><button class="btn" data-a="idea" data-book="${id}">+ Ідея</button><button class="btn" data-a="word" data-book="${id}">+ Слово</button></div>${b.status === 'reading' ? `<div class="two"><button class="btn q" data-a="page" data-id="${id}">Сторінка</button><button class="btn q" data-a="bDone" data-id="${id}">Прочитав</button></div>` : b.status === 'queue' ? `<button class="btn q" data-a="bRead" data-id="${id}">Почати читати</button>` : ''}</div>`;
};
A.bRead = ({ id }) => { put('books', { ...book(id), status: 'reading', page: book(id).page || 0 }); tg.hit('medium'); render(); };
A.bDone = ({ id }) => { const b = book(id); if (b.pages && b.page < b.pages) put('pages', { date: P.iso(), book: id, n: b.pages - b.page }); put('books', { ...b, status: 'done', doneAt: P.iso(), page: b.pages || b.page }); tg.hit('heavy'); closeSheet(); render(); toast('Прочитано. Запиши, що взяв з книги.'); };
A.page = ({ id, d }) => { const b = id ? book(id) : S.books.find(x => x.status === 'reading'); if (!b) return go('books'); sheet(`<h2>${esc(b.title)}</h2><form data-f="page" data-id="${b.id}" data-d="${d || ''}">${field('p', 'На якій ти сторінці', b.page || '', 'inputmode="numeric" required autofocus')}<button class="btn">Зберегти</button><button type="button" class="btn q" data-a="bDone" data-id="${b.id}">Дочитав до кінця</button></form>`); };
F.page = (v, { id, d }) => { const b = book(id), p = Math.round(val(v.p)); if (!(p >= 0) || (b.pages && p > b.pages)) return toast(b.pages ? `У книзі ${b.pages} сторінок` : 'Вкажи номер сторінки'); if (p > (b.page || 0)) put('pages', { date: d || P.iso(), book: id, n: p - (b.page || 0) }); put('books', { ...b, page: p }); closeSheet(); render(); };
A.bEdit = ({ id }) => { const b = id ? book(id) : {}; sheet(`<h2>${id ? 'Змінити книгу' : 'Нова книга'}</h2><form data-f="book" data-id="${id || ''}">${field('title', 'Назва', b.title, 'required')}${field('author', 'Автор', b.author)}${field('pages', 'Сторінок', b.pages || '', 'inputmode="numeric"')}${id ? `<button class="btn">Зберегти</button><button type="button" class="btn q" data-a="bDel" data-id="${id}">Видалити книгу</button>` : '<button class="btn">Зберегти</button>'}<label>Статус<select name="status">${[['reading', 'Читаю'], ['queue', 'У черзі'], ['done', 'Прочитав']].map(([k, n]) => `<option value="${k}" ${k === (b.status || 'reading') ? 'selected' : ''}>${n}</option>`).join('')}</select></label></form>`); };
F.book = (v, { id }) => { const b = id ? book(id) : { id: uid(), page: 0 }; if (!v.title.trim()) return toast('Вкажи назву'); put('books', { ...b, title: v.title.trim(), author: v.author.trim(), pages: Math.round(val(v.pages)) || null, status: v.status, doneAt: v.status === 'done' ? b.doneAt || P.iso() : null }); closeSheet(); render(); };
A.bDel = async ({ id }) => { if (!await tg.confirmBox(S.words.some(w => w.book === id) ? 'Видалити книгу разом з ідеями? Слова лишаться.' : 'Видалити книгу разом з ідеями?')) return; S.ideas.filter(i => i.book === id).forEach(i => drop('ideas', i.id)); drop('books', id); closeSheet(); go('books'); };
A.idea = ({ id, book: bk }) => {
  const i = id ? S.ideas.find(x => x.id === id) : { book: bk || S.books.find(b => b.status === 'reading')?.id };
  sheet(`<h2>${id ? 'Ідея' : 'Нова ідея'}</h2><form data-f="idea" data-id="${id || ''}"><label>Книга<select name="book">${S.books.map(b => `<option value="${b.id}" ${b.id === i.book ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}</select></label>${area('text', 'Думка', i.text, 'required')}${area('act', 'Що роблю з цим', i.act)}${field('page', 'Сторінка', i.page || '', 'inputmode="numeric"')}<button class="btn">Зберегти</button>${id ? `<button type="button" class="btn q" data-a="iDel" data-id="${id}">Видалити</button>` : ''}</form>`);
};
F.idea = (v, { id }) => { if (!v.text.trim()) return toast('Запиши думку'); put('ideas', { ...(id ? S.ideas.find(x => x.id === id) : { id: uid(), date: P.iso() }), book: v.book, text: v.text.trim(), act: v.act.trim(), page: Math.round(val(v.page)) || null }); closeSheet(); render(); };
A.iDel = ({ id }) => { drop('ideas', id); closeSheet(); render(); };

// ================= нотатки
let query = '';
const link = l => !l ? 'Без теми' : l === 'lang' ? S.program?.language?.title || 'Мова' : l.startsWith('ex:') ? P.name(l.slice(3)) : book(l.slice(3))?.title || 'Книга';
const notes = () => { const q = query.trim().toLowerCase(), l = [...S.notes].sort((a, b) => b.u - a.u).filter(n => !q || (n.text + ' ' + link(n.link)).toLowerCase().includes(q)); return l.map(n => { const [a, ...b] = n.text.split('\n'); return `<button class="row" data-a="note" data-id="${n.id}"><span class="g"><span class="tag">${esc(link(n.link))}</span><b>${esc(a)}</b>${b.length ? `<small>${esc(b.join(' ').slice(0, 140))}</small>` : ''}<small>${day(n.date)}</small></span></button>`; }).join('') || `<p class="mut">${q ? 'Нічого не знайшлося.' : 'Порожньо. Запиши першу думку.'}</p>`; };
views.notes = () => head('Нотатки') + (S.notes.length ? `<input id="q" type="search" placeholder="Пошук" aria-label="Пошук у нотатках" value="${esc(query)}">` : '') + `<section id="nl">${notes()}</section><div class="foot"><button class="btn" data-a="note">Нова нотатка</button></div>`;
views.notes.after = () => $('#q')?.addEventListener('input', e => { query = e.target.value; $('#nl').innerHTML = notes(); });
A.note = ({ id, link: to }) => {
  const n = id ? S.notes.find(x => x.id === id) : { link: to || '' }, ex = Object.entries(S.names).sort((a, b) => a[1].title.localeCompare(b[1].title, 'uk')), o = (v, t) => `<option value="${esc(v)}" ${v === n.link ? 'selected' : ''}>${esc(t)}</option>`;
  sheet(`<h2>${id ? 'Нотатка' : 'Нова нотатка'}</h2><form data-f="note" data-id="${id || ''}">${area('text', 'Текст', n.text, 'required autofocus')}<label>До чого<select name="link">${o('', 'Без теми')}${o('lang', 'Мова')}${ex.length ? `<optgroup label="Вправи">${ex.map(([k, x]) => o('ex:' + k, x.title)).join('')}</optgroup>` : ''}${S.books.length ? `<optgroup label="Книги">${S.books.map(b => o('bk:' + b.id, b.title)).join('')}</optgroup>` : ''}</select></label><p class="mut">Нотатка до вправи сама з’явиться на екрані цієї вправи.</p><button class="btn">Зберегти</button>${id ? `<div class="two"><button type="button" class="btn q" data-a="nCopy" data-id="${id}">Копіювати</button><button type="button" class="btn q" data-a="nDel" data-id="${id}">Видалити</button></div>` : ''}</form>`);
};
F.note = (v, { id }) => { if (!v.text.trim()) return toast('Нотатка порожня'); put('notes', { ...(id ? S.notes.find(x => x.id === id) : { id: uid(), date: P.iso() }), text: v.text.trim(), link: v.link }); closeSheet(); render(); };
A.nDel = ({ id }) => { drop('notes', id); closeSheet(); render(); };
A.nCopy = ({ id }) => copyText(S.notes.find(x => x.id === id).text);

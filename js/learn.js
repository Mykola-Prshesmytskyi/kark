// Слова з книг і анкета, яка сама складає промпт для плану мови.
import { S, put, drop, setting, uid } from './store.js';
import * as P from './program.js';
import { $, A, F, views, go, here, render, sheet, closeSheet, esc, val, many, head, field, area, toast } from './ui.js';
import * as tg from './tg.js';
import { langPrompt, LEVELS, WHY } from './ai.js';

// ================= слова
const book = id => S.books.find(b => b.id === id);
export const latest = (id, n = 999) => S.words.filter(w => !id || w.book === id).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at).slice(0, n);
export const word = (w, src = true) => `<button class="row word" data-a="word" data-id="${w.id}"><span class="g"><b>${esc(w.word)}</b><span class="${w.mean ? '' : 'err'}">${esc(w.mean) || 'допиши значення'}</span>${w.ex ? `<small>${esc(w.ex)}</small>` : ''}${src && book(w.book) ? `<small>${esc(book(w.book).title)}${w.page ? ', с. ' + w.page : ''}</small>` : !src && w.page ? `<small>с. ${w.page}</small>` : ''}</span></button>`;

// нижчі поля, щоб клавіатура не закривала форму
const low = s => s.replace('rows="3"', 'rows="2"');
A.word = ({ id, book: bk }) => {
  const w = id ? S.words.find(x => x.id === id) : { book: bk || S.books.find(b => b.status === 'reading')?.id };
  sheet(`<h2>${id ? 'Слово' : 'Нове слово'}</h2><form data-f="word" data-id="${id || ''}">${field('word', 'Слово або вираз', w.word, `required ${id ? '' : 'autofocus'} autocapitalize="off"`)}${low(area('mean', 'Що означає', w.mean))}${low(area('ex', 'Речення з книги, якщо хочеш', w.ex))}<div class="duo"><label>Книга<select name="book"><option value="">Без книги</option>${S.books.map(b => `<option value="${b.id}" ${b.id === w.book ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}</select></label>${field('page', 'Сторінка', w.page || '', 'inputmode="numeric"')}</div><button class="btn">Зберегти</button>${id ? `<button type="button" class="btn q" data-a="wDel" data-id="${id}">Видалити слово</button>` : '<button type="button" class="btn q" data-a="wNext">Зберегти й записати ще</button>'}</form>`);
};
function keep(v, id) {
  const t = v.word.trim(), old = id ? S.words.find(x => x.id === id) : { id: uid(), date: P.iso(), at: Date.now() };
  if (!t) return toast('Впиши слово');
  const twin = S.words.find(x => x.id !== id && x.word.toLowerCase() === t.toLowerCase());
  if (twin) return toast(`Таке вже є${twin.mean ? ': ' + twin.mean : ''}`);
  tg.hit('medium');
  return put('words', { ...old, word: t, mean: v.mean.trim(), ex: v.ex.trim(), book: v.book || null, page: Math.round(val(v.page)) || null });
}
F.word = (v, { id }) => { if (!keep(v, id)) return; closeSheet(); render(); };
A.wNext = (_, b) => { const w = keep(Object.fromEntries(new FormData(b.form))); if (!w) return; render(); A.word({ book: w.book }); if (w.page) $('#sheet [name=page]').value = w.page; toast('Записано. Давай наступне.'); };
A.wDel = ({ id }) => { drop('words', id); closeSheet(); render(); };

const rows = q => { const t = q.trim().toLowerCase(), l = latest().filter(w => !t || `${w.word} ${w.mean} ${w.ex}`.toLowerCase().includes(t)); return l.map(w => word(w)).join('') || `<p class="mut">${S.words.length ? 'Нічого не знайшлось.' : 'Читаєш і бачиш незнайоме слово? Запиши його сюди, а значення можна дописати потім.'}</p>`; };
views.words = () => head('Мої слова', S.words.length ? many(S.words.length, 'слово', 'слова', 'слів') : '')
  + (S.words.length > 6 ? '<label>Пошук<input id="wq" autocomplete="off" autocapitalize="off"></label>' : '')
  + `<section id="wl">${rows('')}</section><div class="foot"><button class="btn" data-a="word">Записати слово</button></div>`;
views.words.after = () => $('#wq')?.addEventListener('input', e => { $('#wl').innerHTML = rows(e.target.value); });

// ================= анкета для плану мови
const LANGS = ['Англійська', 'Польська', 'Німецька', 'Іспанська', 'Французька'];
const MIN = [15, 30, 45, 60, 90];
let form = null, copied = false, stuck = false;
function start() {
  const L = S.program?.language, known = L && LANGS.find(x => L.title.toLowerCase().startsWith(x.toLowerCase())), lv = s => LEVELS.find(x => x === String(s || '').toUpperCase());
  return { lang: known || L?.title || '', other: !!L && !known, from: lv(L?.level) || '', to: lv(L?.goal) || '', why: [], days: ['mon', 'wed', 'fri'], min: 30, weak: [], time: S.program?.reminders?.language || '', more: '', ...S.set.lform };
}
const chips = (k, l, many) => `<div class="chips" role="group">${l.map(([v, n]) => `<button data-a="lf" data-k="${k}" data-v="${esc(v)}" ${many ? 'data-m="1"' : ''} aria-pressed="${many ? form[k].includes(v) : form[k] === v}">${n}</button>`).join('')}</div>`;
const same = l => l.map(x => [x, x]);
views.langai = () => {
  form ??= start();
  return head('План мови з АІ', 'Відповідай дотиками, а промпт складеться сам.')
    + `<section><h2>Яка мова</h2><div class="chips" role="group">${LANGS.map(x => `<button data-a="lf" data-k="lang" data-v="${x}" aria-pressed="${!form.other && form.lang === x}">${x}</button>`).join('')}<button data-a="lfOther" aria-pressed="${!!form.other}">Інша</button></div>${form.other ? `<input id="lfl" value="${esc(form.lang)}" placeholder="Назва мови" aria-label="Назва мови" autocomplete="off">` : ''}</section>`
    + `<section><h2>Рівень зараз</h2>${chips('from', [['0', 'З нуля'], ...same(LEVELS.slice(0, 5))])}<p class="mut">A1 кілька фраз, A2 прості розмови, B1 розумію основне, B2 говорю вільно з помилками, C1 майже як рідна.</p></section>`
    + `<section><h2>Який хочу</h2>${chips('to', same(LEVELS))}</section>`
    + `<section><h2>Навіщо</h2>${chips('why', same(WHY), 1)}</section>`
    + `<section><h2>Коли</h2>${chips('days', P.DAYS.map((d, i) => [d, P.SHORT[i]]), 1)}</section>`
    + `<section><h2>Хвилин на день</h2><div class="chips" role="group">${MIN.map(m => `<button data-a="lf" data-k="min" data-v="${m}" aria-pressed="${form.min === m}">${m}</button>`).join('')}</div></section>`
    + `<section><h2>Що дається найгірше</h2>${chips('weak', Object.entries(P.SKILL), 1)}</section>`
    + `<section><h2>Ще щось</h2><label>Нагадувати о<input type="time" id="lft" value="${esc(form.time)}"></label><label>Своїми словами, якщо хочеш<textarea id="lfm" rows="3" placeholder="Дивлюсь серіали, у середу репетитор, граматику не люблю">${esc(form.more)}</textarea></label></section>`
    + (copied ? `<section><h2>Що далі</h2><div class="row"><span class="num">1</span><span class="g">Відкрий ChatGPT, Claude або Gemini, встав промпт і надішли.</span></div><div class="row"><span class="num">2</span><span class="g">Скопіюй усю відповідь, вона починається з {</span></div><div class="row"><span class="num">3</span><span class="g">Повернись сюди й встав її.</span></div><details ${stuck ? 'open' : ''}><summary>Подивитися промпт</summary>${stuck ? '<p class="mut">Сам не скопіювався. Натисни на текст, він виділиться, і вибери «Копіювати».</p>' : ''}<textarea id="lfp" rows="10" readonly>${esc(langPrompt(form))}</textarea></details></section>` : '')
    + `<div class="foot">${copied ? '<button class="btn" data-a="go" data-v="import">Вставити відповідь АІ</button><button class="btn q" data-a="lfCopy">Скопіювати промпт ще раз</button>' : '<button class="btn" data-a="lfCopy">Скопіювати промпт</button>'}</div>`;
};
views.langai.after = () => {
  const on = (id, k) => $(id)?.addEventListener('input', e => { form[k] = e.target.value; remember(); });
  $('#lfp')?.addEventListener('click', e => e.target.select());
  on('#lfl', 'lang'); on('#lft', 'time'); on('#lfm', 'more');
};
const remember = () => setting('lform', { ...form });
const redraw = () => { const y = $('#view').scrollTop; render(); $('#view').scrollTop = y; };
A.lf = ({ k, v, m }) => {
  if (m) form[k] = form[k].includes(v) ? form[k].filter(x => x !== v) : [...form[k], v]; else form[k] = k === 'min' ? +v : v;
  if (k === 'lang') form.other = false;
  copied = false; remember(); tg.hit(); redraw();
};
A.lfOther = () => { form.other = true; form.lang = ''; copied = false; remember(); redraw(); $('#lfl')?.focus(); };
A.langai = () => { form = null; copied = false; go('langai'); };
A.lfCopy = async () => {
  const miss = !form.lang.trim() ? 'Обери мову' : !form.from ? 'Обери рівень зараз' : !form.to ? 'Обери, який рівень хочеш' : !form.days.length ? 'Обери хоча б один день' : '';
  if (miss) return toast(miss);
  const now = ['0', ...LEVELS].indexOf(form.from), goal = ['0', ...LEVELS].indexOf(form.to);
  if (goal <= now) return toast('Бажаний рівень має бути вищим за теперішній');
  stuck = !await tg.copy(langPrompt(form)); copied = true; toast(stuck ? 'Скопіюй текст промпту вручну' : 'Промпт скопійовано');
  if (here().v === 'langai') { render(); $('#view').scrollTop = 1e6; }
};

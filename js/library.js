// Бібліотека вправ: назва, снаряд, м'язи. Звідси беруться схожі заміни й здогад, як тренажер навантажений.
export const LIB = {
  'barbell-bench-press': ['Жим штанги лежачи', 'barbell', 'груди, трицепс'],
  'dumbbell-bench-press': ['Жим гантелей лежачи', 'dumbbell', 'груди, трицепс'],
  'incline-barbell-bench-press': ['Жим штанги під нахилом', 'barbell', 'верх грудей, плечі'],
  'incline-dumbbell-bench-press': ['Жим гантелей під нахилом', 'dumbbell', 'верх грудей, плечі'],
  'machine-chest-press': ['Жим у тренажері сидячи', 'machine', 'груди, трицепс'],
  'incline-hammer-press': ['Жим у хамері під нахилом', 'machine', 'верх грудей, плечі'],
  'pec-deck': ['Бабочка на груди', 'machine', 'груди'],
  'cable-chest-fly': ['Зведення рук у кросовері', 'cable', 'груди'],
  'dumbbell-fly': ['Розведення гантелей лежачи', 'dumbbell', 'груди'],
  'push-up': ['Віджимання', 'bodyweight', 'груди, трицепс'],
  'dips': ['Бруси', 'belt', 'груди, трицепс'],
  'overhead-press': ['Жим штанги стоячи', 'barbell', 'плечі, трицепс'],
  'dumbbell-shoulder-press': ['Жим гантелей сидячи', 'dumbbell', 'плечі, трицепс'],
  'machine-shoulder-press': ['Жим у тренажері на плечі', 'machine', 'плечі, трицепс'],
  'dumbbell-lateral-raise': ['Махи гантелями в сторони', 'dumbbell', 'середня дельта'],
  'cable-lateral-raise': ['Махи в сторони на блоці', 'cable', 'середня дельта'],
  'machine-lateral-raise': ['Махи в тренажері', 'machine', 'середня дельта'],
  'front-raise': ['Підйом рук уперед', 'dumbbell', 'передня дельта'],
  'reverse-pec-deck': ['Зворотна бабочка', 'machine', 'задня дельта'],
  'cable-rear-delt-fly': ['Розведення в кросовері на задню дельту', 'cable', 'задня дельта'],
  'bent-over-lateral-raise': ['Розведення гантелей у нахилі', 'dumbbell', 'задня дельта'],
  'face-pull': ['Тяга каната до обличчя', 'cable', 'задня дельта'],
  'shrug': ['Шраги', 'dumbbell', 'трапеції'],
  'upright-row': ['Тяга до підборіддя', 'barbell', 'плечі, трапеції'],
  'lat-pulldown': ['Тяга верхнього блока', 'cable', 'спина, біцепс'],
  'reverse-grip-lat-pulldown': ['Тяга верхнього блока зворотним хватом', 'cable', 'спина, біцепс'],
  'pull-up': ['Підтягування', 'belt', 'спина, біцепс'],
  'chin-up': ['Підтягування зворотним хватом', 'belt', 'спина, біцепс'],
  'seated-cable-row': ['Тяга блока до живота', 'cable', 'спина, біцепс'],
  'chest-supported-row': ['Тяга з упором грудьми', 'machine', 'спина, біцепс'],
  'one-arm-dumbbell-row': ['Тяга гантелі однією рукою', 'dumbbell', 'спина, біцепс'],
  'barbell-row': ['Тяга штанги в нахилі', 'barbell', 'спина, біцепс'],
  't-bar-row': ['Тяга Т-грифа', 'barbell', 'спина, біцепс'],
  'deadlift': ['Станова тяга', 'barbell', 'спина, сідниці, ноги'],
  'hyperextension': ['Гіперекстензія', 'bodyweight', 'поперек, сідниці'],
  'dumbbell-biceps-curl': ['Підйом гантелей на біцепс', 'dumbbell', 'біцепс'],
  'dumbbell-hammer-curl': ['Молотки', 'dumbbell', 'біцепс, передпліччя'],
  'barbell-curl': ['Підйом штанги на біцепс', 'barbell', 'біцепс'],
  'cable-curl': ['Згинання рук на блоці', 'cable', 'біцепс'],
  'machine-biceps-curl': ['Біцепс у тренажері', 'machine', 'біцепс'],
  'cable-triceps-pushdown': ['Розгинання рук на блоці', 'cable', 'трицепс'],
  'overhead-cable-triceps-extension': ['Розгинання рук з-за голови на блоці', 'cable', 'трицепс'],
  'skull-crusher': ['Французький жим лежачи', 'barbell', 'трицепс'],
  'dumbbell-triceps-extension': ['Розгинання гантелі з-за голови', 'dumbbell', 'трицепс'],
  'barbell-back-squat': ['Присідання зі штангою', 'barbell', 'квадрицепс, сідниці'],
  'front-squat': ['Фронтальні присідання', 'barbell', 'квадрицепс'],
  'goblet-squat': ['Присідання з гантеллю', 'dumbbell', 'квадрицепс, сідниці'],
  'smith-machine-squat': ['Присідання в Сміті', 'machine', 'квадрицепс, сідниці'],
  'hack-squat': ['Присідання в тренажері під 45°', 'machine', 'квадрицепс, сідниці'],
  'leg-press': ['Жим ногами', 'machine', 'квадрицепс, сідниці'],
  'leg-extension': ['Розгинання ніг', 'machine', 'квадрицепс'],
  'seated-leg-curl': ['Згинання ніг сидячи', 'machine', 'задня поверхня стегна'],
  'lying-leg-curl': ['Згинання ніг лежачи', 'machine', 'задня поверхня стегна'],
  'romanian-deadlift': ['Румунська тяга зі штангою', 'barbell', 'задня поверхня стегна, сідниці'],
  'dumbbell-romanian-deadlift': ['Румунська тяга з гантелями', 'dumbbell', 'задня поверхня стегна, сідниці'],
  'bulgarian-split-squat': ['Болгарські присідання', 'dumbbell', 'квадрицепс, сідниці'],
  'lunge': ['Випади', 'dumbbell', 'квадрицепс, сідниці'],
  'hip-thrust': ['Сідничний міст зі штангою', 'barbell', 'сідниці'],
  'machine-hip-thrust': ['Сідничний міст у тренажері', 'machine', 'сідниці'],
  'hip-adduction': ['Зведення ніг', 'machine', 'внутрішня поверхня стегна'],
  'hip-abduction': ['Розведення ніг', 'machine', 'сідниці, зовнішня поверхня'],
  'standing-calf-raise': ['Підйом на носки стоячи', 'machine', 'литки'],
  'seated-calf-raise': ['Литки сидячи', 'machine', 'литки'],
  'leg-press-calf-raise': ['Литки в жимі ногами', 'machine', 'литки'],
  'hanging-leg-raise': ['Підйом ніг у висі', 'bodyweight', 'прес'],
  'crunch': ['Скручування', 'bodyweight', 'прес'],
  'machine-crunch': ['Скручування в тренажері', 'machine', 'прес'],
  'cable-crunch': ['Скручування на блоці', 'cable', 'прес'],
  'plank': ['Планка', 'bodyweight', 'прес'],
  'russian-twist': ['Скручування сидячи', 'bodyweight', 'косі м’язи'],
};

// ---- яка це вправа з бібліотеки
const ALIAS = { 'bench-press': 'barbell-bench-press', 'flat-dumbbell-bench-press': 'dumbbell-bench-press', 'db-bench-press': 'dumbbell-bench-press', 'chest-press': 'machine-chest-press', 'weighted-dips': 'dips', 'seated-row': 'seated-cable-row', 'cable-row': 'seated-cable-row', 'db-shoulder-press': 'dumbbell-shoulder-press', 'back-squat': 'barbell-back-squat', 'squat': 'barbell-back-squat', 'incline-db-press': 'incline-dumbbell-bench-press', 'dumbbell-bulgarian-split-squat': 'bulgarian-split-squat', 'barbell-hip-thrust': 'hip-thrust', 'forty-five-degree-machine-squat': 'hack-squat', 'machine-abdominal-crunch': 'machine-crunch', 'bodyweight-leg-raise': 'hanging-leg-raise', 'leg-raise': 'hanging-leg-raise', 'machine-hip-adduction': 'hip-adduction', 'machine-hip-abduction': 'hip-abduction', 'standing-machine-calf-raise': 'standing-calf-raise', 'calf-raise': 'standing-calf-raise', 'hammer-curl': 'dumbbell-hammer-curl', 'triceps-pushdown': 'cable-triceps-pushdown', 'pushdown': 'cable-triceps-pushdown', 'lateral-raise': 'dumbbell-lateral-raise', 'rdl': 'romanian-deadlift', 'rear-delt-fly': 'bent-over-lateral-raise' };
// слова з назви українською та id англійською; перше правило, що збіглося, перемагає
const has = (...r) => s => r.every(x => x.test(s));
const DB = /dumbbell|\bdb\b|гантел|гир|kettlebell/, CB = /cable|блок|кросовер|crossover|трос/, MC = /machine|тренаж|хамер|hammer|lever/, BB = /barbell|штанг|гриф/, INC = /inclin|нахил|кутом|похил/;
const RULES = [
  [has(/hack|гак|45.*присід|присід.*45|forty-five/), 'hack-squat'], [has(/smith|сміт/, /squat|присід/), 'smith-machine-squat'], [has(/bulgar|болгар|split/), 'bulgarian-split-squat'], [has(/lunge|випад|step-?up|зашаг/), 'lunge'],
  [has(/goblet|гоблет/), 'goblet-squat'], [has(/front.*squat|фронтальн.*присід/), 'front-squat'], [has(/leg-?press|жим.*ног/, /calf|литк|носк/), 'leg-press-calf-raise'], [has(/leg-?press|жим.*ног/), 'leg-press'], [has(/squat|присід/, DB), 'goblet-squat'], [has(/squat|присід/, MC), 'hack-squat'], [has(/squat|присід/), 'barbell-back-squat'],
  [has(/thrust|міст|bridge/, MC), 'machine-hip-thrust'], [has(/thrust|міст|bridge/), 'hip-thrust'], [has(/romanian|румун|stiff|прямих ног|rdl|good-?morning/, DB), 'dumbbell-romanian-deadlift'], [has(/romanian|румун|stiff|прямих ног|rdl|good-?morning/), 'romanian-deadlift'], [has(/deadlift|станов/), 'deadlift'], [has(/hyperext|back-extension|гіперекст/), 'hyperextension'],
  [has(/adduct|зведення ніг/), 'hip-adduction'], [has(/abduct|розведення ніг/), 'hip-abduction'], [has(/leg-extension|розгинання ніг/), 'leg-extension'], [has(/(leg|ham).*curl|згинання ніг/, /lying|prone|лежач/), 'lying-leg-curl'], [has(/(leg|ham).*curl|згинання ніг/), 'seated-leg-curl'],
  [has(/calf|литк|носк/, /seated|сидяч/), 'seated-calf-raise'], [has(/calf|литк|носк/), 'standing-calf-raise'],
  [has(/leg-?raise|knee-?raise|підйом (ніг|колін)/), 'hanging-leg-raise'], [has(/plank|планк/), 'plank'], [has(/twist|косі/), 'russian-twist'], [has(/crunch|скручуван|прес\b|abdominal|sit-?up/, CB), 'cable-crunch'], [has(/crunch|скручуван|abdominal/, MC), 'machine-crunch'], [has(/crunch|скручуван|abdominal|sit-?up/), 'crunch'],
  [has(/face-?pull|до обличчя/), 'face-pull'], [has(/rear|задн.*дельт|reverse-(fly|pec)|зворотн.*(бабоч|метел)/, CB), 'cable-rear-delt-fly'], [has(/rear|задн.*дельт|reverse-(fly|pec)|зворотн.*(бабоч|метел)/, DB), 'bent-over-lateral-raise'], [has(/rear|задн.*дельт|reverse-(fly|pec)|зворотн.*(бабоч|метел)/), 'reverse-pec-deck'],
  [has(/pec-?deck|бабоч|метел/), 'pec-deck'], [has(/lateral|махи|в сторон/, CB), 'cable-lateral-raise'], [has(/lateral|махи|в сторон/, MC), 'machine-lateral-raise'], [has(/lateral|махи|в сторон/), 'dumbbell-lateral-raise'], [has(/front-raise|підйом.*(уперед|перед собою)/), 'front-raise'],
  [has(/fly|зведення рук|розведення/, DB), 'dumbbell-fly'], [has(/fly|зведення рук|crossover/), 'cable-chest-fly'], [has(/shrug|шраг/), 'shrug'], [has(/upright|до підборіддя|протяжк/), 'upright-row'],
  [has(/chin-?up|підтягув.*зворот/), 'chin-up'], [has(/pull-?up|підтягув/), 'pull-up'], [has(/pull-?down|верхн.*блок|вертикальн.*тяг|тяг.*вертикальн/, /reverse|зворотн/), 'reverse-grip-lat-pulldown'], [has(/pull-?down|верхн.*блок|вертикальн.*тяг|тяг.*вертикальн/), 'lat-pulldown'],
  [has(/t-?bar|т-гриф/), 't-bar-row'], [has(/row|тяг/, /chest-support|упор|machine|тренаж|хамер/), 'chest-supported-row'], [has(/row|тяг/, DB), 'one-arm-dumbbell-row'], [has(/row|тяг/, BB), 'barbell-row'], [has(/\brow\b|seated-row|тяг/), 'seated-cable-row'],
  [has(/dips?\b|брус/), 'dips'], [has(/push-?up|віджим/), 'push-up'], [has(/skull|француз/), 'skull-crusher'], [has(/triceps|трицепс|розгинання рук/, /overhead|голов/, DB), 'dumbbell-triceps-extension'], [has(/triceps|трицепс|розгинання рук/, /overhead|голов/), 'overhead-cable-triceps-extension'], [has(/triceps|трицепс|розгинання рук/, DB), 'dumbbell-triceps-extension'], [has(/triceps|трицепс|pushdown|розгинання рук/), 'cable-triceps-pushdown'],
  [has(/hammer-curl|молот/), 'dumbbell-hammer-curl'], [has(/curl|біцепс|згинання рук/, MC), 'machine-biceps-curl'], [has(/curl|біцепс|згинання рук/, /preacher|скотт/), 'machine-biceps-curl'], [has(/curl|біцепс|згинання рук/, CB), 'cable-curl'], [has(/curl|біцепс|згинання рук/, DB), 'dumbbell-biceps-curl'], [has(/curl|біцепс|згинання рук/), 'barbell-curl'],
  [has(/press|жим/, /overhead|shoulder|military|стоячи|плеч|армійськ|арнольд|arnold/, MC), 'machine-shoulder-press'], [has(/press|жим/, /overhead|shoulder|military|стоячи|сидячи|плеч|армійськ|арнольд|arnold/, DB), 'dumbbell-shoulder-press'], [has(/press|жим/, /overhead|shoulder|military|стоячи|плеч|армійськ/), 'overhead-press'],
  [has(/press|жим/, INC, MC), 'incline-hammer-press'], [has(/press|жим/, INC, DB), 'incline-dumbbell-bench-press'], [has(/press|жим/, INC), 'incline-barbell-bench-press'], [has(/press|жим/, MC), 'machine-chest-press'], [has(/press|жим/, DB), 'dumbbell-bench-press'], [has(/press|жим/), 'barbell-bench-press'],
];
const memo = new Map();
export function libId(e) {
  if (!e) return null; if (LIB[e.id]) return e.id; if (ALIAS[e.id]) return ALIAS[e.id];
  const k = `${e.id} ${e.title} ${e.equipment}`.toLowerCase(); if (!memo.has(k)) memo.set(k, RULES.find(r => r[0](k))?.[1] || null);
  return memo.get(k);
}
// схожі вправи для заміни: ті самі м'язи, спершу з тим самим головним
export const alike = id => {
  if (!LIB[id]) return [];
  const a = LIB[id][2].split(', '), score = v => v[2].split(', ').reduce((s, x, i) => s + (a.includes(x) ? (!i && x === a[0] ? 3 : 1) : 0), 0);
  return Object.entries(LIB).filter(([k]) => k !== id).map(([k, v]) => [k, score(v)]).filter(x => x[1]).sort((x, y) => y[1] - x[1]).map(x => x[0]);
};

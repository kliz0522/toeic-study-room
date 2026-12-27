import {isQuizVocabulary,quizMeaning,validVocabularyPrompt} from './question-quality.mjs';
export const QUIZ_SIZE = 20;
export const quizSize = (mode, existingTotal) => mode === 'listening' ? 10 : mode==='cloze' ? (existingTotal===25?25:10) : QUIZ_SIZE;
export const isMode = mode => ['vocabulary', 'grammar', 'listening','cloze'].includes(mode);
export const listeningOptions = ['A', 'B', 'C'];
export const RECENT_QUIZZES = 12;
const key = value => value.trim().toLowerCase();

function questionKey(mode, question) {
  if(mode==='cloze')return question.id;
  return mode === 'listening' ? question.id
    : mode === 'grammar' ? 'stem:' + key(question.prompt)
    : 'word:' + key(question.prompt) + ':' + key(question.answer);
}

function questionHistory(state, mode, now) {
  if (state.questionHistory?.[mode]) return Object.fromEntries(Object.entries(state.questionHistory[mode]).map(([id, record]) => [id, {
    ...record, elapsedRounds: record.round === undefined
      ? state.history.filter(score => score.mode === mode && Date.parse(score.at) > record.at).length
      : state.history.filter(score => score.mode === mode).length - record.round,
  }]));
  const at = Date.parse(state.history.find(score => score.mode === mode)?.at ?? '');
  if (!Number.isFinite(at)) return {};
  return Object.fromEntries((state.recentQuestions?.[mode] ?? []).flat().map(id => [id, { at, misses: 0, elapsedRounds: 0 }]));
}

function questionAvailability(history, id, group, now) {
  const record = Object.hasOwn(history, id) ? history[id] :
    group !== id && Object.hasOwn(history, group) ? history[group] : undefined;
  if (!record) return 'fresh';
  return (record.elapsedRounds ?? 0) > 10 ? 'fresh' : 'waiting';
}

export function rememberQuizQuestions(state, quiz, now = Date.now()) {
  state.questionHistory ??= {};
  const history = Object.fromEntries(Object.entries(questionHistory(state, quiz.mode, now))
    .map(([id, { elapsedRounds, ...record }]) => [id, record]));
  for (const question of quiz.questions) {
    const id = questionKey(quiz.mode, question);
    history[id] = { at: now, round: state.history.filter(score => score.mode === quiz.mode).length + 1,
      misses: Object.hasOwn(history, id) ? history[id].misses : 0 };
  }
  state.questionHistory[quiz.mode] = history;
}

function notEnoughQuestions(mode, available) {
  return Object.assign(new Error('Not enough questions outside the repeat window'), {
    code: 'QUESTION_COOLDOWN', available, required: quizSize(mode),
  });
}

export function buildGroups(vocabulary) {
  const owners = new Map();
  const parents = new Map(vocabulary.map(word => [word.id, word.id]));
  const find = id => {
    const parent = parents.get(id);
    if (parent === id) return id;
    const root = find(parent);
    parents.set(id, root);
    return root;
  };
  for (const word of vocabulary) {
    for (const form of [word.id, ...(word.family??[]).map(([related]) => key(related))]) {
      if (owners.has(form)) {
        const roots = [find(owners.get(form)), find(word.id)].sort();
        parents.set(roots[1], roots[0]);
      } else owners.set(form, word.id);
    }
  }
  return new Map(vocabulary.map(word => [word.id, find(word.id)]));
}

export function parseGrammar(text, vocabulary) {
  const ids = new Set(vocabulary.map(word => word.id));
  const stems = new Set();
  return text.trim().split(/\r?\n/).map(line => {
    const [wordId, prompt, answer, distractors, explanation, translation = '', details] = line.split('|');
    const options = [answer, ...distractors.split('~')];
    if (!ids.has(wordId) || !prompt.includes('___') || !explanation || stems.has(prompt) ||
        options.some(option => !option) || new Set(options.map(key)).size !== 5 || options.length !== 5) {
      throw new Error(`Invalid grammar question: ${line}`);
    }
    stems.add(prompt);
    const glossary = details ? JSON.parse(details) : {};
    if (!glossary || typeof glossary !== 'object' || Array.isArray(glossary) ||
        Object.values(glossary).some(entry => !entry || typeof entry.part !== 'string' || !entry.part ||
          typeof entry.meaning !== 'string' || !entry.meaning || !Array.isArray(entry.synonyms) ||
          entry.synonyms.some(synonym => typeof synonym !== 'string' || !synonym))) {
      throw new Error('Invalid grammar glossary.');
    }
    return { wordId, prompt, answer, options, explanation, translation, glossary };
  });
}

export function emptyState() {
  return { version: 1, words: {}, groups: {}, history: [], active: null };
}

export function weight(state, wordId, group) {
  const word = state.words[wordId] ?? {};
  const errors = state.groups[group]?.streak ?? 0;
  const base = Math.max(0.55, 0.9 ** (word.correct ?? 0));
  return base + (word.star ? .35 : 0) + Math.min(errors, 3) * .22;
}

function shuffle(values, rng) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function makeListeningQuiz(state, bank, rng = Math.random, voiceFor = () => undefined, answerFor = id => bank[id].answer, now = Date.now()) {
  const ids = shuffle(Object.keys(bank), rng);
  const difficulty = new Map(ids.map(id=>{
    const {prompt='',options=[]}=bank[id];
    const clause=/\b(unless|although|instead|already|until|if|but|since|before|after|would|could)\b/i;
    return [id,rng()*100+prompt.length+options.join(' ').length/3+(clause.test([prompt,...options].join(' '))?30:0)];
  }));
  ids.sort((a,b)=>difficulty.get(b)-difficulty.get(a));
  const history = questionHistory(state, 'listening', now);
  const status = id => questionAvailability(history, id, id, now);
  const selected = ids.filter(id => status(id) === 'fresh')
    .slice(0, quizSize('listening'));
  const repeatFallback=selected.length<quizSize('listening');
  if(repeatFallback)selected.push(...ids.filter(id=>!selected.includes(id)).sort((a,b)=>(history[a]?.at??0)-(history[b]?.at??0)).slice(0,quizSize('listening')-selected.length));
  if (selected.length < quizSize('listening')) throw notEnoughQuestions('listening', selected.length);
  const questions = selected
    .map(id => {
      const audio = voiceFor(id);
      return { id, group: 'listen:' + id, answer: answerFor(id), options: [...listeningOptions], ...(audio ? { audio } : {}) };
    });
  return { mode: 'listening', questions: shuffle(questions, rng), index: 0, answers: [], repeatFallback };
}

function sampleQuestion(pool, state, groups, rng) {
  const weights = pool.map(item => weight(state, item.wordId, groups.get(item.wordId)) +
    (item.study?.ids.some(id => id !== item.wordId && state.words[id]?.star) ? .12 : 0));
  let target = rng() * weights.reduce((total, value) => total + value, 0);
  for (let i = 0; i < pool.length; i++) {
    target -= weights[i];
    if (target < 0) return i;
  }
  return pool.length - 1;
}

const meaningCache=new Map();
const meaningParts = meaning => {
 if(meaningCache.has(meaning))return meaningCache.get(meaning);
 const parts=meaning.split(/[；;、，,／/：:\n]/).map(value=>value.replace(/[（(].*?[）)]/g,'').replace(/[\s。…⋯]/g,'')).filter(Boolean);
 meaningCache.set(meaning,parts);return parts;
};

const relatedMeanings = [
  ['補助', '資助', '津貼', '補貼', '補助金'],
  ['分配', '分發', '發放', '配發', '派發'],
  ['期望', '預期', '預料', '預測'],
  ['保存', '保留', '留存', '保管', '維持'],
  ['職員', '員工', '人員', '雇員', '僱員'],
  ['修改', '改變', '變更', '更改', '調整'],
  ['調查', '研究', '探查'],
  ['結合', '合併', '融合', '整合'],
  ['查核', '查證', '證實', '確認', '核實', '驗證'],
  ['立刻', '即刻', '馬上', '迅速', '快速'],
  ['熟練', '精通', '擅長'],
  ['應該','應當','必須','必需','需要','必要','一定要'],
  ['可以','可能','也許','或許','能夠','有可能'],
  ['不能','不得','禁止','不可','不允許'],
  ['實施','實行','執行','施行'],
  ['足夠','充足','充分','充裕'],
  ['減少','降低','縮減','減低'],
  ['增加','提升','提高','增長'],
  ['顯著','明顯','顯而易見'],
  ['取消','撤銷','廢除'],
  ['延後','推遲','延遲','延期','暫緩'],
  ['永久','長期','持久'],
  ['用……製成','由某材料製成','由……製成','用材料製成','由材料製成'],
];
const meaningFamilies = new Map(relatedMeanings.flatMap((group, index) => group.map(part => [part, index])));
const coreMeaning = part => part.replace(/^使/, '').replace(/(?:性|的|地)$/, '');

export function meaningsOverlap(left, right) {
  return meaningParts(left).some(raw => meaningParts(right).some(other => {
    if (raw === other) return true;
    const a = coreMeaning(raw);
    const b = coreMeaning(other);
    if (a.length < 2 || b.length < 2) return false;
    if (a === b) return true;
    if (meaningFamilies.has(a) && meaningFamilies.get(a) === meaningFamilies.get(b)) return true;
    const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
    return shorter.length >= 2 && longer.length <= shorter.length + 2 && longer.includes(shorter);
  }));
}

export function vocabularyConfusable(a,b){
 const norm=value=>value.split(/[（(]/)[0].trim().toLowerCase();
 return /^(?:be )?made (?:of|with|from|out of)$/.test(norm(a.word))&&/^(?:be )?made (?:of|with|from|out of)$/.test(norm(b.word))||meaningsOverlap(a.meaning,b.meaning)||(a.synonyms??[]).some(s=>norm(s)===norm(b.word))||
  (b.synonyms??[]).some(s=>norm(s)===norm(a.word));
}

function wordQuestion(word, vocabulary, groups, rng, reverse = false) {
  const sameGroup = groups.get(word.id);
  const basePart = word.part.split('／')[0];
  const alternatives = [];
  const eligible = shuffle(vocabulary, rng)
    .filter(other => groups.get(other.id) !== sameGroup)
    .sort((a, b) => Number(b.part === basePart) - Number(a.part === basePart));
  for (const other of eligible) {
    if (vocabularyConfusable(word, other) ||
        alternatives.some(entry => vocabularyConfusable(entry, other))) continue;
    alternatives.push(other);
    if (alternatives.length === 3) break;
  }
  if (alternatives.length !== 3) throw new Error('Not enough distinct meanings');
  const choices = shuffle([word, ...alternatives], rng);
  if (reverse) return { wordId: word.id, prompt: word.meaning, answer: word.word,
    personalEntry:word, personalLookup: true, options: choices.map(entry => entry.word), optionMeanings:choices.map(entry=>entry.meaning),optionWords:choices.map(entry=>entry.word) };
  return { wordId: word.id, prompt: word.word, answer: word.meaning,
    personalEntry:word, options: choices.map(entry => entry.meaning), optionWords: choices.map(entry => entry.word) };
}

export function makeQuiz(mode, state, vocabulary, grammar, groups, rng = Math.random, now = Date.now()) {
  const words = new Map([...vocabulary, ...Object.values(state.custom ?? {})].map(word => [word.id, word]));
  for (const [id, word] of Object.entries(state.lexicon ?? {})) {
    if (state.words[id]?.star && word.part !== '待查' && !words.has(id)) words.set(id, word);
  }
  for(const [id,word] of words)if(mode==='vocabulary')words.set(id,{...word,meaning:quizMeaning(word.meaning)});
  const available = [...words.values()].filter(word=>mode!=='vocabulary'||isQuizVocabulary(word));
  const groupIds = mode==='vocabulary'?buildGroups(available):new Map(groups);
  for (const id of words.keys()) if (!groupIds.has(id)) groupIds.set(id, id);
  let pool = mode === 'grammar' ? grammar.filter(isSentenceQuestion) : available.flatMap(word =>
    [{wordId:word.id,prompt:word.word,answer:word.meaning,basic:true},
     {wordId:word.id,prompt:word.meaning,answer:word.word,basic:true,personalLookup:true}]);
  // 同一回合的中英雙向題與別名共用同一識別碼。

  const identity = item => mode === 'vocabulary'
    ? key(words.get(item.wordId)?.word ?? item.wordId).replace(/\s+/g, ' ')
    : key(item.prompt).replace(/\s+/g, ' ');
  const originalPool=[...pool],usedKeys=new Set();
  const history = questionHistory(state, mode, now);
  const customIds = new Set(Object.keys(state.custom ?? {}));
  const questions = [];
  let personalCount = 0;
  let repeatFallback=false;
  while (questions.length < QUIZ_SIZE) {
    pool=pool.filter(q=>!usedKeys.has(identity(q)));
    if(!pool.length)pool=originalPool.filter(q=>!usedKeys.has(identity(q)));
    if(!pool.length){usedKeys.clear();pool=[...originalPool];repeatFallback=true;}
    const groupOf = item => groupIds.get(item.wordId);
    const availability = item => questionAvailability(history, questionKey(mode, item), groupOf(item), now);
    const fresh = pool.filter(item => availability(item) === 'fresh');
    const freshPersonal = fresh.filter(item => customIds.has(item.wordId));
    let candidates = personalCount < 4 && freshPersonal.length ? freshPersonal : fresh;
    if(!candidates.length&&pool.length){repeatFallback=true;candidates=[...pool].sort((a,b)=>(history[questionKey(mode,a)]?.at??0)-(history[questionKey(mode,b)]?.at??0));candidates=candidates.slice(0,Math.max(QUIZ_SIZE,candidates.length/3));}
    if (!candidates.length) throw notEnoughQuestions(mode, questions.length);
    const item = candidates[sampleQuestion(candidates, state, groupIds, rng)];
    usedKeys.add(identity(item));
    const group = groupOf(item);
    if (customIds.has(item.wordId)) personalCount++;
    pool = pool.filter(other => groupIds.get(other.wordId) !== group && (!item.pattern || item.pattern !== other.pattern));
    const question = mode === 'grammar' ? {
      wordId: item.wordId, prompt: item.prompt, answer: item.answer,
      options: shuffle([item.answer, ...shuffle(item.options.filter(option => option !== item.answer), rng).slice(0, 3)], rng), explanation: item.explanation,
    } : item.basic ? wordQuestion(words.get(item.wordId),available,groupIds,rng,!!item.personalLookup) : item.vocabularyPrompt ? (()=>{
      const order=shuffle(item.options.map((_,i)=>i),rng);
      return {...item,options:order.map(i=>item.options[i]),
        ...(item.optionWords?{optionWords:order.map(i=>item.optionWords[i])}:{}),
        ...(item.optionMeanings?{optionMeanings:order.map(i=>item.optionMeanings[i])}:{})};
    })() : item;
    questions.push({ ...question, group });
  }
  // 題量不足時優先選剩餘數最多的詞，盡量避免連續重複。


  const buckets=new Map();
  for(const question of shuffle(questions,rng)){
    const id=identity(question);
    if(!buckets.has(id))buckets.set(id,[]);
    buckets.get(id).push(question);
  }
  const ordered=[];let previous;
  while(ordered.length<questions.length){
    const entries=[...buckets].filter(([id,list])=>list.length&&id!==previous)
      .sort((a,b)=>b[1].length-a[1].length);
    const next=entries[0]??[...buckets].find(([,list])=>list.length);
    ordered.push(next[1].pop());previous=next[0];
  }
  return { mode, questions: ordered, index: 0, answers: [], repeatFallback };
}

export function replacePendingVocabularyQuestions(state, grammar, groups, rng = Math.random) {
  const quiz = state.active;
  if (quiz?.mode !== 'grammar') return false;

  const isVocabularyQuestion = question => !isSentenceQuestion(question);
  const pending = quiz.questions.map((question, index) => index >= quiz.answers.length && isVocabularyQuestion(question));
  const replacementCount = pending.filter(Boolean).length;
  if (!replacementCount) return false;

  const retained = quiz.questions.filter((_, index) => !pending[index]);
  const usedGroups = new Set(retained.map(question => groups.get(question.wordId) ?? question.group));
  const usedPrompts = new Set(retained.map(question => question.prompt));
  const history = questionHistory(state, 'grammar', Date.now());
  const groupOf = question => groups.get(question.wordId) ?? question.wordId;
  const candidates = shuffle(grammar.filter(isSentenceQuestion), rng).filter(q =>
    questionAvailability(history, questionKey('grammar',q), groupOf(q), Date.now()) === 'fresh');
  const replacements = [];
  for (const question of candidates) {
    const group = groupOf(question);
    if (usedGroups.has(group) || usedPrompts.has(question.prompt)) continue;
    const { wordId, prompt, answer, options, explanation } = question;
    replacements.push({ wordId, group, prompt, answer, options: shuffle([answer, ...shuffle(options.filter(option => option !== answer), rng).slice(0, 3)], rng), explanation });
    usedGroups.add(group);
    usedPrompts.add(prompt);
    if (replacements.length === replacementCount) break;
  }
  if (replacements.length !== replacementCount) return false;
  let next = 0;
  quiz.questions = quiz.questions.map((question, index) => pending[index] ? replacements[next++] : question);
  return true;
}

export function replaceUnfairVocabularyQuestions(state,vocabulary,groups,rng=Math.random){
 const quiz=state.active;if(quiz?.mode!=='vocabulary')return false;
 const eligible=[...new Map([...vocabulary,...Object.values(state.custom??{})].filter(isQuizVocabulary).map(w=>[w.id,w])).values()],byId=new Map(eligible.map(w=>[w.id,w]));
 const byWord=new Map(eligible.map(w=>[key(w.word),w]));
 const needsReplacement=q=>{
  if(!byId.has(q.wordId)||!validVocabularyPrompt(q))return true;
  const choices=q.options.map((option,i)=>byWord.get(key(q.personalLookup||q.vocabularyPrompt?option:q.optionWords?.[i]??''))??
    eligible.find(w=>w.meaning===option));
  return choices.some(w=>!w)||choices.some((w,i)=>choices.some((other,j)=>j>i&&vocabularyConfusable(w,other)));
 };
 const pending=quiz.questions.map((q,i)=>i>=quiz.answers.length&&needsReplacement(q));
 if(!pending.some(Boolean))return false;
 const fresh=makeQuiz('vocabulary',state,eligible,[],groups,rng).questions;
 let n=0;quiz.questions=quiz.questions.map((q,i)=>pending[i]?fresh[n++]:q);
 return true;
}

export function isSentenceQuestion(question) {
  return !question.personalLookup && /___/.test(question.prompt) &&
    !/^\s*(?:choose|select|what|which).*(?:form meaning|中文|詞性|meaning「)/i.test(question.prompt) &&
    !/[「」]/.test(question.prompt) && (question.prompt.match(/[A-Za-z]+/g) ?? []).length >= 4;
}

export function wordStats(state, wordId) {
  return state.words[wordId] ??= { star: false, correct: 0, wrong: 0 };
}

export function recordAnswer(state, option) {
  const quiz = state.active;
  if (!quiz || quiz.answers.length !== quiz.index) return false;
  const question = quiz.questions[quiz.index];
  if (!question.options.includes(option)) return false;
  const id = questionKey(quiz.mode, question);
  if (!Object.hasOwn(state.questionHistory?.[quiz.mode] ?? {}, id)) rememberQuizQuestions(state, quiz);
  const record = state.questionHistory[quiz.mode][id];
  record.misses = option === question.answer ? 0 : record.misses + 1;
  if (quiz.mode === 'listening'||quiz.mode==='cloze') {
    quiz.answers.push({ option, correct: option === question.answer });
    return true;
  }
  const word = wordStats(state, question.wordId);
  const group = state.groups[question.group] ??= { wrong: 0, streak: 0 };
  const correct = option === question.answer;
  quiz.answers.push({ option, correct });
  if (correct) {
    word.correct++;
    group.streak = 0;
  } else {
    word.wrong++;
    group.wrong++;
    group.streak++;
  }
  return true;
}

export function completeQuiz(state, date = new Date()) {
  const quiz = state.active;
  if (!quiz || quiz.answers.length !== quizSize(quiz.mode,quiz.questions.length)) return null;
  const correct = quiz.answers.filter(answer => answer.correct).length;
  const score = { mode: quiz.mode, at: date.toISOString(), correct, total: quiz.questions.length };
  state.history.unshift(score);
  rememberQuestions(state, quiz);
  state.active = null;
  return { ...score, mistakes: quiz.questions.flatMap((question, index) =>
    quiz.answers[index].correct ? [] : [{ ...question, selected: quiz.answers[index].option }]) };
}

export function skipQuiz(state) {
  if (state.active?.answers.length) rememberQuestions(state, state.active);
  state.active = null;
}

function rememberQuestions(state, quiz) {
  state.recentQuestions ??= {};
  const previous = state.recentQuestions[quiz.mode] ?? [];
  const groups = quiz.questions.slice(0, quiz.answers.length).map(question => quiz.mode === 'listening' ? question.id : question.group);
  state.recentQuestions[quiz.mode] = [groups, ...previous].slice(0, RECENT_QUIZZES);
}

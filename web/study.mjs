export const termKey = value => value.normalize('NFKC').replace(/’/g, "'").trim().replace(/\s+/g, ' ').toLowerCase();
// 只列出示範題庫使用的詞形。新題可在題目內提供專屬詞義。
const forms = [
  ['名詞', 'invoice invoices allocation reliability revision revisions promptness'],
  ['形容詞', 'reliable efficient accurate prompt'],
  ['副詞', 'reliably promptly accurately more_accurately most_accurately'],
  ['動詞原形', 'allocate revise rely be negotiate inspect choose maintain submit'],
  ['第三人稱單數', 'allocates negotiates inspects chooses maintains submits reimburses'],
  ['過去式／過去分詞', 'invoiced allocated negotiated revised submitted inspected maintained chosen'],
  ['現在分詞／動名詞', 'invoicing allocating relying revising negotiating prompting inspecting choosing maintaining reimbursing being'],
  ['介系詞', 'during despite among beside for by on at of near between because_of'],
  ['連接詞', 'before whether since until because'],
  ['關係詞', 'whose who whom which what where'],
  ['代名詞', 'we us ours ourselves'],
  ['所有格', 'our'],
  ['比較級', 'earlier more more_early'],
  ['最高級', 'earliest most most_early most_accurate'],
  ['副詞', 'early much very as'],
  ['動詞', 'are is has prompts'],
  ['過去式被動語態', 'was_revised was_submitted'],
  ['被動語態', 'be_inspected']
];
const labels = new Map(forms.flatMap(([part, words]) =>
  words.split(' ').map(word => [word.replaceAll('_', ' '), part])));

export function grammarForm(option) {
  const word = termKey(option);
  if (word.startsWith('to ')) return '不定詞';
  if (word.startsWith('will ')) return '未來式';
  if (word.startsWith('has ')) return '現在完成式';
  return labels.get(word);
}

const pattern = /[A-Za-z]+(?:[-'’][A-Za-z]+)*/g;

export function studyNote(note, resolve) {
  const words = [...note.matchAll(/[\p{Script=Latin}]+(?:[-'’][\p{Script=Latin}]+)*/gu)];
  const segments = [];
  let previous = 0;
  for (let i = 0; i < words.length; i++) {
    const start = words[i].index;
    let end = start + words[i][0].length;
    let entry = resolve(words[i][0]);
    let last = i;
    let nextEnd = end;
    for (let j = i + 1; j < Math.min(i + 9, words.length); j++) {
      const next = words[j];
      if (!/^[ \t]+$/.test(note.slice(nextEnd, next.index))) break;
      nextEnd = next.index + next[0].length;
      const phrase = resolve(note.slice(start, nextEnd));
      if (phrase) {
        entry = phrase;
        end = nextEnd;
        last = j;
      }
    }
    if (start > previous) segments.push({ text: note.slice(previous, start) });
    segments.push({ text: note.slice(start, end), entry });
    previous = end;
    i = last;
  }
  if (previous < note.length) segments.push({ text: note.slice(previous) });
  return segments;
}

export function studyForQuestion(question, vocabulary, lexicon) {
  const sentence = question.prompt.replace('___', question.answer);
  const custom = question.glossary ?? {};
  const words = [...sentence.matchAll(pattern)];
  const phrases = new Map();
  const ids = new Set();
  const resolve = text => {
    const id = termKey(text);
    const exact = vocabulary.get(id);
    const entry = Object.hasOwn(custom, id) ? { id, word: id, ...custom[id] } : lexicon.get(id);
    if (entry) return exact ? { ...entry, id: exact.id, word: exact.word } : entry;
    if (exact) return { id: exact.id, word: exact.word, part: exact.part, meaning: exact.meaning, synonyms: [] };
    return null;
  };
  let previous = 0;
  const segments = [];
  for (const [i, match] of words.entries()) {
    if (match.index > previous) segments.push({ text: sentence.slice(previous, match.index) });
    const entry = resolve(match[0]);
    segments.push({ text: match[0], entry });
    if (entry) ids.add(entry.id);
    previous = match.index + match[0].length;
    for (let count = 2; count <= Math.min(7, words.length - i); count++) {
      const next = words[i + count - 1];
      const text = sentence.slice(match.index, next.index + next[0].length);
      if (!/^[\w'’ -]+$/.test(text)) break;
      const phrase = resolve(text);
      if (!phrase || phrases.has(phrase.id)) continue;
      ids.add(phrase.id);
      phrases.set(phrase.id, { text, entry: phrase });
    }
  }
  if (previous < sentence.length) segments.push({ text: sentence.slice(previous) });
  return { translation: question.translation, segments, phrases: [...phrases.values()], ids: [...ids] };
}

export function starTerms(state, vocabulary) {
  return Object.entries(state.words).filter(([, stat]) => stat.star)
    .map(([id]) => state.lexicon?.[id] ?? vocabulary.get(id)).filter(Boolean)
    .sort((a, b) => a.word.localeCompare(b.word, 'en'));
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {vocabulary, grammar, listening, passages} from '../web/bank.mjs';
import {parseGrammar, buildGroups, emptyState, makeQuiz, makeListeningQuiz, recordAnswer, completeQuiz, skipQuiz} from '../web/quiz.mjs';
import {makeClozeQuiz, validClozeQuestion} from '../web/cloze.mjs';

import {grammarForm} from '../web/study.mjs';

const rules = parseGrammar(grammar,vocabulary);
const groups = buildGroups(vocabulary);

test('題庫識別碼與答案完整', () => {
  assert.equal(new Set(vocabulary.map(word => word.id)).size, vocabulary.length);
  for (const word of vocabulary) assert.ok(word.part && word.meaning && word.translation);
  for (const q of rules) assert.ok(q.options.every(grammarForm));
  for (const passage of passages) {
    assert.equal(passage.questions.length,5);
    for (const q of passage.questions) assert.ok(q.options.includes(q.answer));
  }
  for (const q of Object.values(listening)) {
    assert.equal(q.options.length,3);
    assert.ok(['A','B','C'].includes(q.answer));
  }
});

for (const mode of ['vocabulary','grammar','cloze','listening']) {
  test(mode + ' 題數、作答鎖定、計分與歷史紀錄', () => {
    const state = emptyState();
    const quiz = mode === 'cloze' ? makeClozeQuiz(state,vocabulary)
      : mode === 'listening' ? makeListeningQuiz(state,listening)
      : makeQuiz(mode,state,vocabulary,rules,groups);
    state.active = quiz;
    const total = ['vocabulary','grammar'].includes(mode) ? 20 : 10;
    assert.equal(quiz.questions.length,total);
    assert.equal(new Set(quiz.questions.map(q => q.prompt ?? q.id)).size,total);
    assert.equal(completeQuiz(state),null);
    for (const [i,q] of quiz.questions.entries()) {
      quiz.index = i;
      if (mode === 'cloze') assert.ok(validClozeQuestion(q));
      assert.ok(q.options.includes(q.answer));
      assert.ok(recordAnswer(state,q.answer));
      assert.equal(recordAnswer(state,q.options[0]),false);
    }
    assert.equal(completeQuiz(state).correct,total);
    assert.equal(completeQuiz(state),null);
    assert.equal(state.history.length,1);
  });
}

test('跳過的測驗不計入歷史', () => {
  const state = emptyState();
  state.active = makeListeningQuiz(state,listening);
  recordAnswer(state,state.active.questions[0].answer);
  skipQuiz(state);
  assert.equal(state.history.length,0);
  assert.equal(state.active,null);
});

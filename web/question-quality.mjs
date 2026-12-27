const elementaryWords=new Set(`a an the i me my mine myself we us our ours ourselves you your yours yourself yourselves he him his himself she her hers herself it its itself they them their theirs themselves this that these those am is are was were be been being do does did done doing have has had having can could may might shall should will would must ought need dare to of in on at by for from with as into onto upon over under up down out off about through during before after since until till than and or but if because although though while when where who whom whose which what why how whether not no yes very too so such just also only even both either neither each every all any some many much few little other another something anything everything nothing someone anyone everyone nobody somebody anybody everybody now then here there today tomorrow yesterday one two three four five six seven eight nine ten first second third`.split(/\s+/));
const elementaryPhrases=new Set(['at least','a few','a little','more than','less than','as well','there is','there are']);
export function isQuizVocabulary(entry){
 if(!entry?.word||!entry.meaning||!entry.part||/待查|待確認/.test(entry.part))return false;
 const word=entry.word.trim().toLowerCase();
 if(elementaryWords.has(word)||elementaryPhrases.has(word))return false;
 if(!word.includes(' ')&&/代名詞|代詞|所有格|冠詞|介系詞|介詞|連接詞|助動詞|情態|數詞|序數/.test(entry.part))return false;
 return true;
}

export function vocabularyRationale(entry,question){
 const direction=question.personalLookup?'中文題幹對應的英文':'英文題幹對應的中文';
 const rule=/副詞/.test(entry.part)?'此詞作副詞，常用來修飾動詞、形容詞或其他副詞。':/形容詞/.test(entry.part)?'此詞作形容詞，用來描述人、事物的性質或狀態。':/動詞/.test(entry.part)?'此詞包含動詞用法，表示動作或狀態；實際形式需配合句型與時態。':/名詞/.test(entry.part)?'此詞包含名詞用法，表示人物、事物、概念或活動。':'此片語需按整組字的意思理解。';
 return `${direction}是「${question.answer}」。${entry.word}（${entry.part}）在本題採「${entry.meaning}」的意思。${cleanStudyNote(entry.detail)||rule}`;
}

export function cleanStudyNote(value=''){
 return value.replace(/原(?:本)?筆記(?:中)?(?:拼為|記為|記錄為|寫為|寫作|拼作|為)[^。\n]*(?:。|\n|$)/g,'').trim();
}
export function quizMeaning(value=''){
 return value.split(/[；;\n]/).filter(clause=>!/[A-Za-z]/.test(clause)).join('；').trim();
}
export function validVocabularyPrompt(question){
 return question.personalLookup
  ? /[\u3400-\u9fff]/.test(question.prompt)&&!/[A-Za-z]/.test(question.prompt)
  : /[A-Za-z]/.test(question.prompt)&&!/[\u3400-\u9fff]/.test(question.prompt);
}

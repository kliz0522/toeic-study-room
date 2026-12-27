import { passages as clozePassages } from './bank.mjs';
export { clozePassages };
const clozeShuffle=(values,rng)=>{const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export function makeClozeQuiz(state,universe=[],rng=Math.random){
 const records=state.questionHistory?.cloze??{};
 const rounds=state.history.filter(s=>s.mode==='cloze').length;
 const recent=p=>p.questions.some((_,i)=>{const r=records[p.id+'-'+(i+1)];return r&&(rounds-(r.round??rounds)<=10);});
 const personal=new Set(Object.values(state.custom??{}).map(w=>w.word.toLowerCase()));
 const priority=p=>p.questions.slice(0,4).some(q=>personal.has(q.answer.toLowerCase()))?1:0;
 const fresh=clozeShuffle(clozePassages.filter(p=>!recent(p)),rng).sort((a,b)=>priority(b)-priority(a));
 const chosen=fresh.slice(0,2),repeatFallback=chosen.length<2;
 if(repeatFallback)chosen.push(...clozeShuffle(clozePassages.filter(p=>!chosen.includes(p)),rng).sort((a,b)=>(records[a.id+'-1']?.at??0)-(records[b.id+'-1']?.at??0)).slice(0,2-chosen.length));
 if(chosen.length!==2)throw new Error('The cloze bank requires at least two passages.');
 return {mode:'cloze',index:0,answers:[],repeatFallback,questions:chosen.flatMap((p,articleIndex)=>p.questions.map((q,i)=>({
   id:p.id+'-'+(i+1),group:'cloze:'+p.id,passageId:p.id,articleIndex,blank:i+1,title:p.title,genre:p.genre,
   passage:p.text,passageTranslation:p.translation,prompt:p.title+' · 空格 '+(i+1),answer:q.answer,
   options:clozeShuffle(q.options,rng),explanation:q.explanation,translation:q.translation,kind:q.kind,
   // 保留本機詞庫中的詞條資訊。
   target:universe.find(w=>w.word.toLowerCase()===q.answer.toLowerCase())??null,
 })))};
}
export function validClozeQuestion(q){
 if(!q||typeof q!=='object'||!Number.isInteger(q.blank)||q.blank<1||q.blank>5)return false;
 const p=clozePassages.find(p=>p.id===q.passageId);
 const item=p?.questions[q.blank-1];
 return !!item&&q.id===p.id+'-'+q.blank&&q.group==='cloze:'+p.id&&q.passage===p.text&&q.answer===item.answer&&
   q.options?.length===4&&new Set(q.options).size===4&&q.options.every(o=>item.options.includes(o));
}

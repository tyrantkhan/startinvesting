// Asks the search a few hundred questions from data/search-test.txt and checks where they land. Run it after changing the pages or data/search-questions.json:
//   node build.mjs && node scripts/search-test.mjs
import fs from 'node:fs';
import {openModel,openIndex,learn,find} from '../src/find.js';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),x=openIndex(read('docs/search.json')),sets=[];
for(const l of fs.readFileSync('data/search-test.txt','utf8').split('\n').slice(2)){
  if(l.startsWith('# '))sets.push([l.slice(2),[]]);
  else if(l){const [q,to]=l.split(' | ');sets.at(-1)[1].push([q,to.split(' ')])}
}
const good=(r,to)=>[r,...r.more].some(({page,id})=>to.some(t=>t===page+(id&&'#'+id)||t===page+'*'||x.companies.includes(page)&&t==='company#'+id));
function score(name,say){
  for(const [title,list] of sets){
    let one=0,three=0;const missed=[];
    for(const [q,to] of list){const r=find(q,x),at=r.findIndex(r=>good(r,to))+1;if(at===1)one++;if(at&&at<4)three++;else missed.push(`    "${q}" went to ${r.slice(0,3).map(r=>r.page+(r.id&&'#'+r.id)).join(', ')||'nothing'}`)}
    console.log(`${name}. ${title}: ${one} of ${list.length} right first time, ${three} in the first three.`);if(say&&missed.length)console.log(missed.join('\n'));
  }
}
score('By word only');learn(x,openModel(read('docs/search-model.json')));score('By word and meaning',true);

// What happens inside the search box. app.js makes the box and loads this file the first time it's opened. The searching itself is in find.js.
import {openIndex,openModel,learn,find,words,stem} from './find.js';
const load=f=>fetch(f).then(r=>r.ok?r.json():Promise.reject(Error(f)));
const TRY=['What if I quit my job?','Is it too late to start?','Money for a new baby','I sell my art','Can they stop me from buying?','I need it back in two years'];
const el=(tag,props,...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
const link=r=>r.page+'.html'+(r.id&&'#'+r.id);
// The sentence, with the words you typed marked.
function marked(text,keys){
  const out=[];let from=0;
  for(const m of text.matchAll(/[\p{L}\d]+(?:\([kb]\))?/gu))if(words(m[0]).some(w=>keys.includes(stem(w)))){out.push(text.slice(from,m.index),el('mark',{},m[0]));from=m.index+m[0].length}
  return [...out,text.slice(from)];
}
function row(r,keys){
  const step=r.more.length,body=[el('small',{},step?'Step by step':(r.id?r.name:r.part)||'Page'),el('b',{},r.id?r.h:r.name),el('span',{},...marked(r.text,keys))];
  return step?el('li',{},...body,el('p',{},...[r,...r.more].map(c=>el('a',{href:link(c)},c.name)))):el('li',{},el('a',{href:link(r)},...body));
}
export function start(box){
  const input=box.querySelector('input'),list=box.querySelector('.found'),say=box.querySelector('[role=status]');
  let x,shown;
  const show=(...kids)=>{list.replaceChildren(...kids);list.scrollTop=0},line=(...t)=>el('p',{},...t);
  function draw(){
    const q=input.value.trim();if(q===shown)return;shown=q;
    try{sessionStorage.setItem('asked',q)}catch{}
    if(!q){say.textContent='';return show(line('For example'),...TRY.map(t=>el('button',{type:'button',className:'eg',onclick(){input.value=t;input.focus();draw()}},t)))}
    if(!x){shown=null;return}
    const r=find(q,x),top=r[0]?.score||0,near=top>(x.m?.85:.3),some=near||x.m&&top>.3;
    say.textContent=near?`${r.length} result${r.length>1?'s':''}`:'No close match';
    show(...(near?r.fixed?[line('Showing results for ',el('b',{},r.fixed))]:[]:[line(some?'Nothing here is a close match. These are the nearest.':'Nothing here matches that. Try saying it another way.')]),...(some?[el('ol',{className:'hits'},...r.slice(0,near?6:3).map(h=>row(h,r.keys)))]:[]));
  }
  const again=()=>{shown=null;draw()};
  // The index is small and comes first, so words match right away. The part that understands meaning is about 1 MB, and follows.
  load('search.json').then(d=>{x=openIndex(d);again();
    return (navigator.connection?.saveData?Promise.reject():load('search-model.json')).then(m=>learn(x,openModel(m))).catch(()=>{x.alone=true}).then(()=>{if(input.value.trim())again()});
  }).catch(()=>{if(!x)show(line('Search didn\'t load. Check your connection, then reload the page.'))});
  input.addEventListener('input',draw);
  box.querySelector('form').addEventListener('submit',e=>{e.preventDefault();list.querySelector('a')?.click()});
  box.addEventListener('keydown',e=>{
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
    const all=[input,...list.querySelectorAll('a,button')],i=all.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1);
    e.preventDefault();all[Math.min(Math.max(i,0),all.length-1)].focus();
  });
  list.addEventListener('touchmove',()=>input.blur(),{passive:true}); // puts the phone's keyboard away
  try{if(!input.value)input.value=sessionStorage.getItem('asked')||''}catch{}
  input.select();draw();
}

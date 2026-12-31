// What happens inside the search box. app.js makes the box and loads this file the first time it's opened. The searching itself is in find.js.
import {openIndex,openModel,learn,find,words,stem} from './find.js?v=f4c14c20';
const load=f=>fetch(f).then(r=>r.ok?r.json():Promise.reject(Error(f)));
const TRY=['What if I quit my job?','Is it too late to start?','Money for a new baby','I sell my art','Can they stop me from buying?','I need it back in two years'];
const el=(tag,props,...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n},line=(...t)=>el('p',{},...t);
const last={get:()=>{try{return sessionStorage.getItem('asked')}catch{return null}},set:q=>{try{sessionStorage.setItem('asked',q)}catch{}}};
// A result on the page you're already on is only a jump, so it doesn't load the page again.
const here=document.querySelector('base')?'':(location.pathname.split('/').pop()||'index').replace(/\.html$/,'');
const link=r=>r.page===here?'#'+r.id:r.page+'.html'+(r.id&&'#'+r.id);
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
export function start(box,reveal){
  const input=box.querySelector('input'),list=box.querySelector('.found'),say=box.querySelector('[role=status]');
  // x: the index. lost: it couldn't be loaded. good: what's showing answers what's typed. busy: you're using the list, so leave it alone. box.go: you pressed Enter.
  let x,lost,shown,timer,good=false,busy=false;
  const show=(...kids)=>{clearTimeout(timer);list.replaceChildren(...kids);list.scrollTop=0;good=busy=false};
  const chip=t=>el('button',{type:'button',className:'eg',onclick(){input.value=t;matchMedia('(hover:hover)').matches?input.focus():input.blur();draw()}},t); // on a phone, this puts the keyboard away
  const examples=()=>{const l=last.get();show(line('For example'),...TRY.map(chip),...(l?[line('Your last search'),chip(l)]:[]));say.textContent=''};
  function draw(again){
    const q=input.value.trim();if(q===shown&&!again)return;
    if(shown!==undefined&&q!==shown)box.go=false;shown=q;clearTimeout(timer);
    if(!q)return examples();
    if(lost)return show(line('Search didn\'t load. Check your connection, then reload the page.'));
    const r=x?find(q,x):[],top=r[0]?.score||0,ready=x&&(x.m||x.alone);
    if(x&&!r.keys.length)return examples();
    if(top>(x?.m?.85:.3)){
      show(...(r.fixed?[line('Showing results for ',el('b',{},r.fixed))]:[]),el('ol',{className:'hits'},...r.map(h=>row(h,r.keys))));
      say.textContent=`${r.length} result${r.length>1?'s':''}`;good=true;if(box.go)list.querySelector('.hits a').click();return;
    }
    // Nothing good yet. Wait for a pause before saying so, because you may be halfway through a word.
    good=false;
    timer=setTimeout(()=>{
      if(!ready)return show(line('One moment…'));
      show(line(top>.3?'Nothing here is a close match. These are the nearest.':'Nothing here matches that. Try saying it another way.'),...(top>.3?[el('ol',{className:'hits'},...r.slice(0,3).map(h=>row(h,r.keys)))]:[]));say.textContent='No close match';
    },box.go?0:500);
  }
  const arrived=()=>{if(!good||!busy)draw(true)};
  // The index is small and comes first, so words match right away. The part that understands meaning is about 1 MB, and follows.
  load('search.json?v=304632b3').then(d=>{x=openIndex(d);arrived();
    return (navigator.connection?.saveData?Promise.reject():load('search-model.json?v=a61bc28a')).then(m=>learn(x,openModel(m))).catch(()=>{x.alone=true}).then(arrived);
  },()=>{lost=true;draw(true)});
  input.addEventListener('input',()=>draw());
  box.querySelector('form').addEventListener('submit',()=>{box.go=true;draw(true)});
  box.addEventListener('keydown',e=>{
    const all=[input,...list.querySelectorAll('a,button')],i=all.indexOf(document.activeElement);
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();box.classList.add('keys');all[Math.min(Math.max(i+(e.key==='ArrowDown'?1:-1),0),all.length-1)].focus()}
    else if(i>0&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&(e.key.length===1&&!(e.key===' '&&all[i].matches('button'))||e.key==='Backspace'))input.focus(); // keep typing from anywhere in the list
  });
  box.addEventListener('pointermove',()=>box.classList.remove('keys'));
  for(const e of ['pointermove','pointerdown','wheel','focusin'])list.addEventListener(e,()=>{busy=true},{passive:true});
  list.addEventListener('touchmove',()=>input.blur(),{passive:true}); // scrolling puts the phone's keyboard away
  list.addEventListener('click',e=>{const a=e.target.closest('.hits a');if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){box.go=false;last.set(input.value.trim());box.close();if(a.getAttribute('href')[0]==='#')setTimeout(reveal)}});
  box.addEventListener('close',()=>{if(input.value.trim())last.set(input.value.trim())});
  draw(true);
}

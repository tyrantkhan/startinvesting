// The search engine. search.js runs it in the browser, and scripts/search-test.mjs runs it in Node. Nothing here touches the page.
// Every section of the site is scored in two ways, and the scores are added up:
//   By meaning. A table turns each word into a list of numbers, so "quit" sits close to "left my job".
//   By word. How many of the words you typed are there, or a close relative of them.

// What the table can't know: names and initials, in words it does know.
const SPELL={hysa:'high yield savings account',hysas:'high yield savings accounts',voo:'us index fund',spym:'us index fund',splg:'us index fund',swppx:'us index fund',vti:'us index fund',ivv:'us index fund',spy:'us index fund',vxus:'world index fund',swisx:'world index fund',bnd:'bond fund',swagx:'bond fund',schd:'dividend fund',vym:'dividend fund',drip:'reinvest dividends',dca:'invest gradually',rmd:'required withdrawals retirement',rmds:'required withdrawals retirement',utma:'custodial account child',ugma:'custodial account child',sep:'self employed retirement',hsa:'health savings account',fsa:'health spending account',ein:'business tax number',tsp:'federal worker retirement plan',ira:'retirement account',iras:'retirement accounts',roth:'roth tax free retirement','401k':'job retirement plan','401ks':'job retirement plans','403b':'teacher nonprofit retirement plan','457b':'government worker retirement plan','529':'college savings plan','529s':'college savings plans',irs:'government tax agency',hr:'human resources department',obamacare:'health insurance marketplace',freelancer:'freelance self employed',freelancers:'freelance self employed',paycheck:'salary',paychecks:'salary',crypto:'digital currency',bitcoin:'digital currency',ethereum:'digital currency'};
const STOP=new Set('a an and are as at be been but by can could did do does for from had has have how i if in into is it its just me my of on or our should so some than that the their them then there these they this to too up was we were what when where which who why will with would you your am im ive id dont doesnt didnt isnt arent cant wont whats hows get got go going want need like really actually please tell about any all also not no out one two three s t m ll ve re d'.split(' '));

const clean=t=>t.toLowerCase().replace(/[’‘]/g,"'").replace(/\b(401|403|457)[\s-]*(?:\(\s*([kb])\s*\)|([kb])(?=s?\b))/g,(m,a,b,c)=>a+(b||c)).replace(/\bs\s*(?:&|and|n)\s*p(?=\b|\d)\s*/g,'sp ').replace(/(\d),(?=\d{3})/g,'$1').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export const words=t=>clean(t).match(/[a-z0-9]+/g)||[];
// Cut endings off, so "taxes" meets "tax" and "investing" meets "invest".
export const stem=w=>w.length<4||/\d/.test(w)?w:w.replace(/ies$/,'y').replace(/(ss|sh|ch|x)es$/,'$1').replace(/([^s])s$/,'$1').replace(/(..[^aeiou])(ing|ed)$/,'$1').replace(/(.)\1$/,'$1').replace(/(...)e$/,'$1');
const stems=t=>new Set(words(t).filter(w=>!STOP.has(w)).map(stem));

const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
const dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s};
const unit=v=>{const n=Math.sqrt(dot(v,v))||1;return v.map(x=>x/n)};

// The table: each word has one byte for its size, and half a byte for each of its numbers.
export function openModel({dim,words:list,most,size,rows}){
  const row=new Map(list.split(' ').map((w,i)=>[w,i])),z=bytes(size),r=bytes(rows),seen=new Map();
  const add=(v,i)=>{const k=(z[i]/255)**2*most/7;for(let d=0;d<dim;d++){const b=r[i*dim/2+(d>>1)];v[d]+=k*((d&1?b>>4:b&15)-8)}};
  // A word the table doesn't have: try it without its ending, then break it into the longest pieces the table does have.
  const look=w=>{
    if(row.has(w))return [row.get(w)];
    for(const t of [w.replace(/s$/,''),w.replace(/ies$/,'y'),w.replace(/(er|ed|ing)s?$/,''),w.replace(/(er|ed|ing)s?$/,'e')])if(t.length>3&&row.has(t))return [row.get(t)];
    const out=[];for(let i=0;i<w.length;){let j=w.length;while(j>i&&!row.has((i?'##':'')+w.slice(i,j)))j--;if(j===i)return [];out.push(row.get((i?'##':'')+w.slice(i,j)));i=j}return out;
  };
  const word=w=>{if(!seen.has(w)){const v=new Float32Array(dim);for(const p of(Object.hasOwn(SPELL,w)?SPELL[w].split(' '):[w]))for(const i of look(p))add(v,i);seen.set(w,v)}return seen.get(w)};
  // One list of numbers for a whole piece of text: its words added together.
  const place=t=>{const v=new Float32Array(dim);for(const w of words(t)){const u=word(w);for(let d=0;d<dim;d++)v[d]+=u[d]}return unit(v)};
  return {has:w=>row.has(w),word:w=>unit(word(w)),place};
}

// The index: pages [file, name, section], spots [page, id, heading], bits [spot, text] and asks [spots, a question they answer].
export function openIndex({companies,pages,spots,bits,asks}){
  const list=spots.map(([p,id,h])=>({page:pages[p][0],name:pages[p][1],part:pages[p][2],id,h,p,bits:[],has:new Map()})),seen=new Map(),forms=new Map(),said=new Set();
  const note=(s,t,k)=>{for(const w of stems(t))s.has.set(w,Math.max(s.has.get(w)||0,k))};
  const read=t=>{for(const w of words(t))if(!STOP.has(w)){said.add(w);const f=forms.get(stem(w))||new Map();f.set(w,(f.get(w)||0)+1);forms.set(stem(w),f)}};
  for(const s of list){note(s,s.name+' '+s.h,1.2);read(s.name+' '+s.h)}
  for(const [i,t] of bits){list[i].bits.push(t);note(list[i],t,1);read(t)}
  for(const [to,t] of asks){for(const i of to)note(list[i],t,1.1);read(t)}
  for(const s of list)for(const w of s.has.keys())seen.set(w,(seen.get(w)||0)+1);
  // Every word on the site gets a number, in its most common spelling.
  const all=[...seen.keys()],at=new Map(all.map((w,i)=>[w,i])),plain=all.map(w=>[...forms.get(w)].sort((a,b)=>b[1]-a[1])[0][0]);
  for(const s of list){s.at=Int32Array.from(s.has.keys(),w=>at.get(w));s.k=Float32Array.from(s.has.values())}
  return {companies,pages:pages.length,spots:list,asks,at,plain,said,often:all.map(w=>seen.get(w)),rare:w=>Math.log(1+list.length/(1+(seen.get(stem(w))||0)))};
}
// Once the table has arrived, give every sentence, question and word on the site its place.
export function learn(x,m){
  for(const s of x.spots)s.places=s.bits.map(t=>m.place(`${s.name}. ${s.h}. ${t}`));
  x.places=x.asks.map(a=>m.place(a[1]));x.near=x.plain.map(m.word);x.m=m;x.like=new Map();
}

// Is b one or two slips away from a? Swapped letters count as one.
function slip(a,b,max){
  if(Math.abs(a.length-b.length)>max)return false;
  let q,p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const c=[i];
    for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]),i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]?q[j-2]+1:9);
    if(Math.min(...c)>max)return false;q=p;p=c;
  }
  return p[b.length]<=max;
}
// Finish a half-typed last word, and fix slips like "dividens" and "vangaurd".
function mend(q,x){
  const list=words(q).slice(0,40),half=/[a-z0-9]$/i.test(q),best=f=>{let b=-1;x.plain.forEach((w,i)=>{if(f(w)&&(b<0||x.often[i]>x.often[b]))b=i});return x.plain[b]};let fixed=false;
  const out=list.map((w,i)=>{
    if(STOP.has(w)||x.said.has(w))return w;
    const last=half&&i===list.length-1,end=last&&w.length>2&&best(p=>p.startsWith(w));if(end)return end;
    if(last&&(w.length<3||i&&w.length<5&&!x.m?.has(w)))return ''; // the start of a word: wait for the rest
    if(x.at.has(stem(w))||w.length<4||/\d/.test(w)||(x.m?x.m.has(w):!x.alone))return w; // alone: the table couldn't be loaded
    const f=best(p=>p.length>3&&slip(w,p,1))||w.length>8&&best(p=>p.length>6&&p[0]===w[0]&&slip(w,p,2));if(f)fixed=true;return f||w;
  });
  return {list:out.filter(Boolean),fixed};
}

export const MIX={ask:.8,second:.15,text:.3,word:.8,near:.7,from:.35,page:.4};
export function find(q,x,n=6,k=MIX){
  const {list,fixed}=mend(q,x),N=x.spots.length,score=new Float32Array(N),keys=[...new Set(list.filter(w=>!STOP.has(w)))];
  if(!keys.length)return Object.assign([],{keys}); // nothing to go on yet, like "how do I"
  // By word.
  let total=0;
  for(const w of keys){
    const g=x.rare(w),own=x.at.get(stem(w));total+=g;
    let like=x.like?.get(w);
    if(!like){like=new Float32Array(x.plain.length);if(x.m){const v=x.m.word(w);x.near.forEach((u,i)=>like[i]=Math.max(0,(dot(v,u)-k.from)/(1-k.from))*k.near)}if(own!==undefined)like[own]=1;x.like?.set(w,like)}
    x.spots.forEach((s,i)=>{let b=0;for(let j=0;j<s.at.length;j++){const c=like[s.at[j]]*s.k[j];if(c>b)b=c}score[i]+=g*b});
  }
  // By meaning: the closest question, a little of the second closest, and the closest sentence.
  const v=x.m?.place(list.join(' ')),one=new Float32Array(N),two=new Float32Array(N);
  if(v){
    x.asks.forEach(([to],i)=>{const c=dot(v,x.places[i]);for(const s of to)if(c>one[s]){two[s]=one[s];one[s]=c}else if(c>two[s])two[s]=c});
    x.spots.forEach(s=>s.close=s.places.map(p=>dot(v,p)));
  }
  x.spots.forEach((s,i)=>{score[i]=k.word*(total?score[i]/total:0)+k.ask*((1-k.second)*one[i]+k.second*two[i])+k.text*Math.max(0,...(v?s.close:[]))});
  // A page where several sections fit gets a lift. A page whose name is what you typed comes first.
  const pages=Array.from({length:x.pages},()=>[]),typed=[...new Set(keys.map(stem))];
  x.spots.forEach((s,i)=>pages[s.p].push(score[i]));
  const lift=pages.map(l=>l.sort((a,b)=>b-a).slice(0,4).reduce((a,b)=>a+b,0)/4*k.page);
  x.spots.forEach((s,i)=>{score[i]+=lift[s.p];if(!s.id&&typed.length){const t=stems(s.name);if(t.size===typed.length&&typed.every(w=>t.has(w)))score[i]+=1}});
  // The best few, with no more than two from one page. A step that's the same at every company is one result, unless you named the company.
  const out=[],used={},same=new Set(),named=x.companies.filter(c=>typed.includes(stem(c)));
  for(const i of [...score.keys()].sort((a,b)=>score[b]-score[a])){
    const s=x.spots[i],step=s.id&&x.companies.includes(s.page);
    if(out.length>=n||score[i]<.5*(out[0]?.score||0))break;
    if(step&&(same.has(s.h)||named.length&&!named.includes(s.page))||(used[s.page]=(used[s.page]||0)+1)>2)continue;
    const r={page:s.page,name:s.name,part:s.part,id:s.id,h:s.h,text:pick(s,keys,x),score:score[i],more:[]};out.push(r);
    if(!step)continue;
    same.add(s.h);
    const all=x.companies.filter(c=>!named.length||named.includes(c)).map(c=>x.spots.find(t=>t.page===c&&t.id&&t.h===s.h)).filter(Boolean);
    if(all.length>1)Object.assign(r,{page:all[0].page,name:all[0].name,id:all[0].id,more:all.slice(1).map(({page,name,id})=>({page,name,id})),text:s.bits.find(t=>all.every(c=>c.bits.includes(t)))||''}); // a sentence that's true at all of them
  }
  return Object.assign(out,{fixed:fixed&&list.join(' '),keys:typed});
}
// The sentence to show: the one with the most of your words in it, not counting ones that are everywhere, like "money". Then the closest in meaning.
function pick(s,keys,x){
  let best='',top=-1;
  s.bits.forEach((t,i)=>{const has=stems(t),c=keys.reduce((a,w)=>a+(has.has(stem(w))&&x.rare(w)>1.8?x.rare(w):0),0)*.3+(s.close?.[i]||0)-(i&&.12);if(c>top){top=c;best=t}});
  return best;
}

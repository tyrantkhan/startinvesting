// Gives every heading its own link, then turns the finished pages into docs/search.json. Imported by build.mjs.
import fs from 'node:fs';

const NAMED={amp:'&',lt:'<',gt:'>',quot:'"',nbsp:' '};
export const plain=h=>h.replace(/<\/h\d>/g,'. ').replace(/<\/?(a|b|em|i|sup)\b[^>]*>/g,(m,t)=>t==='b'?' ':'').replace(/<[^>]+>/g,' ').replace(/&(\w+);/g,(m,n)=>NAMED[n]??m).replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n)).replace(/\s+/g,' ').replace(/ ([.,?!])/g,'$1').replace(/([.?!:])\.(?= |$)/g,'$1').trim();
const slug=t=>plain(t).toLowerCase().replace(/['’]/g,'').replace(/[()]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,48).replace(/-$/,'');

// Headings, questions, definitions and at-a-glance rows each get an id, so a search result can point right at them.
export function anchors(html){
  const used=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])),id=t=>{let s=slug(t)||'part',i=2;const b=s;while(used.has(s))s=`${b}-${i++}`;used.add(s);return ` id="${s}"`};
  return html
    .replace(/<(h2|h3|summary)([^>]*)>([\s\S]*?)<\/\1>/g,(m,tag,at,t)=>/\bid=/.test(at)||!plain(t)?m:`<${tag}${at}${id(t)}>${t}</${tag}>`)
    .replace(/<li class="card"><b>([\s\S]*?)<\/b>/g,(m,t)=>`<li class="card"${id(t)}><b>${t}</b>`)
    .replace(/<table><tbody>[\s\S]*?<\/tbody>/g,t=>t.replace(/<tr><th>([\s\S]*?)<\/th>/g,(m,h)=>`<tr${id(h)}><th>${h}</th>`));
}

// Take out pictures, controls and lists drawn as pictures, with everything inside them.
const PICTURE=/<(\w+)[^>]*\bclass="(?:moments|jars|fam|crowd|key|ctl|plot|yrs|pick|row|f|say)\b[^"]*"[^>]*>|<(form|output|script|svg|select|label|button)\b[^>]*>/;
function strip(h){
  for(let m;(m=h.match(PICTURE));){
    const tag=m[1]||m[2],re=new RegExp(`<(/?)${tag}\\b[^>]*>`,'g');re.lastIndex=m.index;
    let depth=0,end=h.length,t;while((t=re.exec(h)))if((depth+=t[1]?-1:1)===0){end=re.lastIndex;break}
    h=h.slice(0,m.index)+h.slice(end);
  }
  // a link tacked on the end, like "See the order", says nothing about the section itself
  return h.replace(/<a class="card"[\s\S]*?<\/a>/g,'').replace(/([.?!)]|<p>|<p [^>]*>)\s*<a [^>]*>[^<]*(?<![.?!])<\/a>(?=\s*<\/(?:p|td|li)>)/g,'$1').replace(/<p[^>]*>Last checked[^<]*<\/p>/g,'');
}
// Cut a finished page into spots (a heading with its own link) and bits (a sentence or two under it).
function cut(html){
  const main=strip(html.match(/<main>([\s\S]*)<\/main>/)[1]),out=[];
  let now=null,head=[];const start=(id,h)=>out.push(now={id,h:plain(h).replace(/\.$/,''),bits:[]}),aside=(id,h,t)=>{const back=now;start(id,h);now.bits.push(['p',plain(t)]);now=back};
  const re=/<(h1|h2|h3|summary)([^>]*)>([\s\S]*?)<\/\1>|<li class="card" id="([^"]+)"><b>([\s\S]*?)<\/b>([\s\S]*?)<\/li>|<tr id="([^"]+)"><th>([\s\S]*?)<\/th>([\s\S]*?)<\/tr>|<thead>([\s\S]*?)<\/thead>|<tr[^>]*>([\s\S]*?)<\/tr>|<(p|li)\b[^>]*>([\s\S]*?)<\/\12>/g;
  for(const m of main.matchAll(re)){
    if(m[1])start(m[1]==='h1'?'':(m[2].match(/id="([^"]+)"/)||[])[1]||'',m[3]);
    else if(m[4])aside(m[4],m[5],m[6]);
    else if(m[7])aside(m[7],m[8],m[9]);
    else if(m[10]!==undefined)head=[...m[10].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map(h=>plain(h[1]));
    else if(m[11]!==undefined){const c=[...m[11].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map(h=>plain(h[1]));if(c.length>1)now?.bits.push(['tr',c[0]+': '+c.slice(1).map((t,i)=>head[i+1]?`${head[i+1]}: ${t}`:t).join('. ')])}
    else if(plain(m[13]).length>2)now?.bits.push([m[12],plain(m[13])]);
  }
  // The same heading twice on a page is the back door copy of a step. One is enough, and the page shows the right one.
  const seen=new Set(),spots=out.filter(s=>s.h!=='Where this came from'&&!seen.has(s.h)&&seen.add(s.h));
  // join scraps to the bit before them, if it's the same kind of thing
  for(const s of spots)s.bits=s.bits.reduce((a,[k,b])=>{const l=a.at(-1);if(l&&l[0]===k&&(b.length<50||l[1].length<50)&&l[1].length+b.length<260)l[1]+=(/[.?!:]$/.test(l[1])?' ':'. ')+b;else a.push([k,b]);return a},[]).map(b=>b[1].slice(0,400));
  return spots.filter(s=>s.bits.length||s.id==='');
}

// files: [file, name, section] for every page. Earlier pages win a tie. companies: the ids of the company guides.
// data/search-questions.json lists everyday ways to ask for each section. "company" there stands for all of the company guides, and {name} for the company's name.
export default function build(files,companies){
  const pages=[],spots=[],bits=[],asks=[],where=new Map(),lost=[],said=JSON.parse(fs.readFileSync('data/search-questions.json','utf8'));
  for(const [file,...name] of files){
    pages.push([file,...name]);
    for(const s of cut(fs.readFileSync(`docs/${file}.html`,'utf8'))){where.set(file+(s.id&&'#'+s.id),spots.length);for(const b of s.bits)bits.push([spots.length,b]);spots.push([pages.length-1,s.id,s.h])}
  }
  for(const [to,list] of Object.entries(said)){
    const all=/^company(#|$)/.test(to)?companies.map(c=>c+to.slice(7)):[to],at=all.map(a=>where.get(a));
    lost.push(...all.filter((a,i)=>at[i]===undefined));
    for(const q of list)if(q.includes('{name}'))at.forEach(a=>asks.push([[a],q.replace('{name}',pages[spots[a]?.[0]]?.[1])]));else asks.push([at,q]);
  }
  if(lost.length)throw Error('data/search-questions.json points at places that no longer exist. Headings make the links, so a new heading needs a new line there:\n  '+lost.join('\n  '));
  // one record to a line, so a small edit is a small change in git
  const rows=l=>'[\n'+l.map(r=>JSON.stringify(r)).join(',\n')+'\n]';
  return `{"companies":${JSON.stringify(companies)},\n"pages":${rows(pages)},\n"spots":${rows(spots)},\n"bits":${rows(bits)},\n"asks":${rows(asks)}}\n`;
}

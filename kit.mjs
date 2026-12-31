// Drawings and page parts shared by build.mjs, pages.mjs and accounts.mjs.
export const usd=n=>'$'+Math.round(n).toLocaleString('en-US');
export const near=(n,to=1000)=>usd(Math.round(n/to)*to);
export const f='font-family="Gabarito,Figtree,sans-serif" font-weight="800"';
export const INK='#1b1530',BLUE=['#2c3fdb','#1d2cab'],YEL=['#ffd04f','#e8b32c'],RED=['#ff5436','#d93c20'],WHITE=['#fff','#dcd5e6'];

// Page parts
export const dots=n=>`<div class="dots" role="img" aria-label="${n} of 100 dots filled">${Array.from({length:100},(_,i)=>`<i${i<n?'':' class="x"'}></i>`).join('')}</div>`;
export const src=a=>`<section class="band"><div class="in"><h3>Where this came from</h3><ul style="margin-top:12px;padding-left:20px">${a.map(([n,u])=>`<li><a href="${u}">${n}</a></li>`).join('')}</ul></div></section>`;
export const hero=(c,t,p,pic='')=>`<section class="band ${c}"><div class="in${pic?' two mid':''}"><div><h1>${t}</h1><p>${p}</p></div>${pic}</div></section>`;
export const st=(n,t,p)=>`<article class="st" style="grid-template-columns:72px minmax(0,1fr)"><div class="num">${n}</div><div><h3>${t}</h3>${p}</div></article>`;
export const faq=(a,t='More questions')=>`<section class="band"><div class="in"><h2>${t}</h2><div style="margin-top:26px">${a.map(([q,p])=>`<details><summary>${q}</summary>${p}</details>`).join('')}</div></div></section>`;
export const table=(head,rows,cls='')=>`<table${cls&&` class="${cls}"`}>${head?`<thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead>`:''}<tbody>${rows.map(([a,...b])=>!b.length?`<tr class="grp"><th colspan="${head.length}">${a}</th></tr>`:`<tr><th>${a}</th>${b.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

// Charts. Red is what you put in, blue is growth, pink is loss.
export const PUT=['var(--red)','What you put in'],GREW=['var(--blue)','Growth'],LOST=['var(--pink)','Loss'];
export const key=(...k)=>`<p class="key">${k.map(([c,t])=>`<span><i style="background:${c}"></i>${t}</span>`).join('')}</p>`;
export const strip=(t,v,put,worth,max,bg)=>`<p class="row"><span>${t}</span><b>${v}</b></p><div class="sb" style="width:${(worth/max*100).toFixed(1)}%"><i style="width:${(put/worth*100).toFixed(1)}%;border-color:${bg}"></i></div>`;

// A coin with a bite out of it (centre 30,30, radius 27): cover the corner, then draw the bitten edge.
export const BIG=17,SMALL=9,SOME=12;
const bite=(r,bg)=>{
  if(!r)return '';
  const D=Math.hypot(24,20),ux=24/D,uy=-20/D,a=(27*27-r*r+D*D)/(2*D),h=Math.sqrt(27*27-a*a),mx=30+a*ux,my=30+a*uy,n=v=>v.toFixed(1);
  return `<circle cx="54" cy="10" r="${r}" fill="${bg}"/><path d="M${n(mx+h*uy)} ${n(my-h*ux)}A${r} ${r} 0 0 0 ${n(mx-h*uy)} ${n(my+h*ux)}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
};
export const face=(b,bg='#fff')=>`<circle cx="30" cy="30" r="27" fill="#ffd04f" stroke="${INK}" stroke-width="4"/><text x="28" y="41" text-anchor="middle" ${f} font-size="31" fill="${INK}">$</text>${bite(b,bg)}`;
export const coin=(b,bg)=>`<svg viewBox="0 0 60 60" aria-hidden="true">${face(b,bg)}</svg>`;
// When an account is taxed: going in, while it grows, coming out.
const MOMENTS=['Goes in','Grows','Comes out'];
export const TAXED={roth:[[BIG,'Taxed'],[0,'No tax'],[0,'No tax']],later:[[0,'No tax'],[0,'No tax'],[BIG,'Taxed']],along:[[BIG,'Taxed'],[SMALL,'A bit of tax'],[SOME,'Growth taxed']],never:[[0,'No tax'],[0,'No tax'],[0,'No tax']]};
export const moments=(kind,bg='#fff')=>`<ul class="moments">${TAXED[kind].map(([b,t],i)=>`<li>${coin(b,bg)}<span>${MOMENTS[i]}<b>${t}</b></span></li>`).join('')}</ul>`;

// Jars and other drawings
export const text=(x,y,s,t,c=INK)=>`<text x="${x}" y="${y}" text-anchor="middle" ${f} font-size="${s}" fill="${c}">${t}</text>`;
export const draw=(w,h,label,b)=>`<svg class="art" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${b}</svg>`;
export const jug=(x,y,w,h,[c,d],t='',s=26,lid=INK)=>`<g transform="translate(${x} ${y})">${lid?`<path d="M${w*.12} 0h${w*.76}v${h*.11}H${w*.12}z" fill="${lid}"/>`:''}<path d="M0 ${h*.14}h${w}v${h*.86}H0z" fill="${c}"/><path d="M${w*.87} ${h*.14}h${w*.13}v${h*.86}h-${w*.13}z" fill="${d}"/>${t?`<path d="M${w*.09} ${h*.42}h${w*.69}v${h*.3}H${w*.09}z" fill="#fff"/>${text(w*.435,h*.57+s*.36,s,t)}`:''}</g>`;
export const cash=(x,y,r=30,t='$',c='#ffd04f')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${INK}" stroke-width="5"/>${text(x,y+r*.37,r*1.08,t)}`;
export const arrow=(d,x,y,r,c=INK)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="7"/><path transform="translate(${x} ${y}) rotate(${r})" d="M-14 -4h28L0 16z" fill="${c}"/>`;

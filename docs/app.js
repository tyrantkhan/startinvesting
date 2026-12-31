const $=i=>document.getElementById(i),usd=n=>'$'+Math.round(n).toLocaleString('en-US');
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
// Income check. Limits: IRS, tax years 2026 and 2027.
const LIMITS={s:{2026:[153000,168000],2027:[158000,173000]},j:{2026:[242000,252000],2027:[250000,260000]},m:{2026:[0,10000],2027:[0,10000]}};
export function route(old,income,status,year,limit=7500){
  const [a,b]=LIMITS[status][year];
  if(income>=b)return old?'stop':'back';
  if(income>a)return old?'part':'back';
  return 'front';
}
// The Account types menu: close it with Escape, by clicking away, or by moving on with the keyboard.
const menu=document.querySelector('.menu');
if(menu){
  addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.firstElementChild.focus()}});
  addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.open=false});
  menu.addEventListener('focusout',e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget))menu.open=false});
  menu.addEventListener('click',e=>{if(e.target.closest('.panel a'))menu.open=false});
}
// Arriving at a link inside something closed: open it, and show the right door on a company guide.
function reveal(behavior){
  const id=decodeURIComponent(location.hash.slice(1)),el=id&&$(id),twin=el&&$(id+'-2');if(!el)return;
  if($('back')?.contains(el)){if(!$('d-back').checked)$('d-back').click()}
  else if($('front')?.contains(el)&&$('d-back').checked){if(twin&&$('back').contains(twin)){location.replace('#'+twin.id);twin.scrollIntoView({behavior});return}$('d-front').click()}
  const d=el.closest('details:not(.menu)');if(d)d.open=true;
  el.scrollIntoView({behavior});
}
addEventListener('hashchange',()=>reveal('auto'));
// A box that opens over the page. Close it with its button, with Escape, or by clicking outside it.
function box(name,label,html){
  const d=Object.assign(document.createElement('dialog'),{className:name,innerHTML:html});let out;d.setAttribute('aria-label',label);document.body.append(d);
  // Only a click that starts and ends outside counts, so dragging to select text doesn't close it.
  const outside=e=>{const r=d.getBoundingClientRect();return e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};
  d.addEventListener('pointerdown',e=>{out=outside(e)});
  d.addEventListener('click',e=>{if(e.target.closest('form button')||out&&outside(e))d.close()});
  d.addEventListener('submit',e=>e.preventDefault());return d;
}
// Search. The box opens at once and always empty, and the engine loads the first time.
let ask;
function search(){
  if(ask?.open)return ask.close();
  if(!ask){
    ask=box('ask','Search','<form>'+document.querySelector('[data-find] svg').outerHTML+'<input placeholder="Ask in your own words" aria-label="What do you want to know?" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button type="button">Close</button></form><div class="found"></div><p class="note">Search runs on your own device. What you type isn\'t sent anywhere.</p><p class="away" role="status"></p>');
    ask.addEventListener('submit',()=>{ask.go=true}); // Enter, even if the engine isn't here yet
    import('./search.js?v=780e63fa').then(m=>m.start(ask,()=>reveal('auto')),()=>{ask.querySelector('.found').innerHTML='<p>Search didn\'t load. Check your connection, then reload the page.</p>'});
  }
  const i=ask.querySelector('input');i.value='';i.dispatchEvent(new Event('input'));ask.showModal();i.focus();
}
for(const b of document.querySelectorAll('[data-find]')){
  b.addEventListener('click',search);
  b.addEventListener('keydown',e=>{if(e.key.length===1&&e.key!==' '&&!e.metaKey&&!e.ctrlKey&&!e.altKey)search()}); // it looks like a box, so typing on it works too
}
addEventListener('keydown',e=>{
  const k=e.key==='k'&&(e.metaKey||e.ctrlKey),slash=e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest?.('input,select,textarea,dialog,[data-find]');
  if(k||slash){e.preventDefault();search()}
});
// The tip jar opens Ko-fi's own panel on the page. Nothing loads from Ko-fi until someone clicks, and the link still works without this.
const jar=document.querySelector('.tip');let tips;
jar?.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey)return;
  e.preventDefault();
  if(!tips){
    document.addEventListener('securitypolicyviolation',e=>{if(e.blockedURI.startsWith('https://ko-fi.com'))tips.querySelector('iframe')?.replaceWith(Object.assign(document.createElement('p'),{textContent:'The tip panel can\'t load here, but the link below works.'}))});
    tips=box('ask tips','Tip jar',`<form><h2>Tip jar</h2><button type="button">Close</button></form><iframe src="${jar.href}/?hidefeed=true&widget=true&embed=true&preview=true" title="Tip jar, run by Ko-fi"></iframe><p class="note">Ko-fi runs this part. <a href="${jar.href}">Open it there instead</a></p>`);
  }
  tips.showModal();
});
if($('income')){
  const draw=()=>{
    const old=$('old-yes').checked,ans=old||$('old-no').checked,raw=$('income').value,st=$('status').value,yr=$('year').value,[a,b]=LIMITS[st][yr],s=$('say');
    s.className='say';let h='Answer both and your door appears here',t='Nothing you type leaves this page.';
    if(ans&&raw!==''&&+raw>=0){
      const r=route(old,+raw,st,yr);put('door',r==='back'?'back':'front');
      if(r==='front'){h='Use the front door';t='You can put money straight into a Roth IRA. It\'s the simplest way.'}
      if(r==='back'){h='Use the back door';t=+raw>=b?`At ${usd(b)} and up, you can't put money straight into a Roth. Going through a Traditional IRA works at any income.`:`Between ${usd(a)} and ${usd(b)}, the amount you can put straight in shrinks. The back door lets you put in the full amount.`}
      if(r==='part'){h='Front door, smaller amount';t=`Between ${usd(a)} and ${usd(b)}, the amount shrinks. Your tax software can work out yours. Avoid the back door for now, because your old IRA could make it taxable.`}
      if(r==='stop'){h='Stop and get help first';t='Your income rules out the front door, and an old IRA can turn the back door into a real tax bill. If the old IRA might be in your name, look first. Then ask a tax pro, or ask your 401(k) at work if the old IRA can move there.';s.classList.add('stop')}
      if(st==='m')t+=' If you lived apart from your spouse all year, the single limits apply.';
      $('next').hidden=r==='stop';
    }else $('next').hidden=true;
    $('sayh').textContent=h;$('sayt').textContent=t;
  };
  for(const i of['old-no','old-yes','income','status','year'])$(i).addEventListener('input',draw);draw();
}
if($('d-front')){
  const hash=location.hash.slice(1),want=['front','back'].includes(hash)?hash:get('door')||'front';$('d-'+want).checked=true;
  const draw=()=>{const f=$('d-front').checked;$('front').hidden=!f;$('back').hidden=f};
  for(const i of['d-front','d-back'])$(i).addEventListener('change',()=>{put('door',$('d-front').checked?'front':'back');draw()});draw();
}
if($('dots')){
  // Dots for US companies, the rest of the world, and bonds.
  const MIX={'mix-100':[100,0,0],'mix-90':[90,10,0],'mix-70':[70,10,20]};
  const draw=()=>{
    const [us,world,bonds]=MIX[Object.keys(MIX).find(i=>$(i).checked)];
    $('dots').innerHTML=Array.from({length:100},(_,i)=>`<i${i<us?'':i<us+world?' class="x"':' class="b"'}></i>`).join('');
    $('n-us').textContent=us;$('n-world').textContent=world;$('n-bonds').textContent=bonds;
    $('k-world').hidden=!world;$('k-bonds').hidden=!bonds;
  };
  for(const i in MIX)$(i).addEventListener('change',draw);draw();
}
if($('crowd')){
  // Ten people with $8,000 each after a 20% drop. 30% of the fund is growth, so selling to pay the people who leave passes gains on to the rest.
  const draw=()=>{
    const n=+$('left').value,etf=$('k-etf').checked,gain=etf?0:8000*.3*n/(10-n),bill=gain*.15;
    $('ln').textContent=n;$('left').setAttribute('aria-valuetext',n+' of 10 sell');
    [...$('crowd').children].forEach((p,i)=>{const gone=i>=10-n;p.className=gone?'gone':bill?'bill':'';p.lastChild.textContent=gone?'Sold':usd(bill)});
    $('csh').textContent='You stayed. Tax bill: '+usd(bill);
    $('cst').textContent='Your $10,000 is now $8,000, '+(bill?`and the fund passes ${usd(gain)} of gains on to you.`:n?'but the fund didn\'t have to sell anything.':'but nobody sold, so the fund didn\'t have to either.');
  };
  for(const i of['left','k-mf','k-etf'])$(i).addEventListener('input',draw);draw();
}
if($('spend')){
  // Steady pay: 1 month in checking and 3 in savings. Up and down: 2 and 6.
  const draw=()=>{
    const m=+$('spend').value,months=$('pay-up').checked?[2,6]:[1,3];
    $('sv').textContent=usd(m);$('spend').setAttribute('aria-valuetext',usd(m)+' a month');
    ['j1','j2'].forEach((id,i)=>{const n=months[i];$(id).innerHTML='<i></i>'.repeat(n);$(id+'v').textContent=usd(m*n);$(id+'m').textContent=n+(n>1?' months':' month')+' of costs'});
    $('jt').textContent=usd(m*(months[0]+months[1]));
  };
  for(const i of['spend','pay-steady','pay-up'])$(i).addEventListener('input',draw);draw();
}
if($('profit')){
  // What fits in a SEP and a Solo 401(k) in 2027. The same sum is in accounts.mjs.
  const JOB=25500,TOTAL=75000,hundred=n=>usd(Math.round(n/100)*100);
  const sum=p=>{const net=p-p*.9235*.153/2,boss=Math.min(net*.2,TOTAL);return [boss,Math.min(JOB,net-boss,TOTAL-boss)]};
  const [b,w]=sum(+$('profit').max),max=b+w;
  const draw=()=>{
    const p=+$('profit').value,[boss,worker]=sum(p),all=boss+worker;
    $('pv').textContent=usd(p);$('profit').setAttribute('aria-valuetext',usd(p)+' of profit');
    $('sepv').textContent=hundred(boss);$('solov').textContent=hundred(all);
    $('sepb').style.width=boss/max*100+'%';$('solob').style.width=all/max*100+'%';$('solob').firstChild.style.width=worker/all*100+'%';
  };
  $('profit').addEventListener('input',draw);draw();
}
if($('vs')){
  // $10,000 of pay, before tax, that grows four times over. Only the two tax rates matter.
  const pick=n=>+document.querySelector(`input[name=${n}]:checked`).value,END=40000;
  const draw=()=>{
    const now=pick('now'),later=pick('later'),roth=END*(1-now/100),pre=END*(1-later/100),d=Math.abs(pre-roth);
    $('vr').textContent=usd(roth);$('vp').textContent=usd(pre);$('vrt').style.width=now+'%';$('vpt').style.width=later+'%';
    $('vs').textContent=!d?'It\'s a tie':`${pre>roth?'Pre-tax':'Roth'} leaves you ${usd(d)} more`;
    $('vst').textContent=!d?'Same tax rate, same result. When you pay doesn\'t matter.':pre>roth?'Your rate is lower later, so it pays to wait.':'Your rate is higher later, so it pays to get the tax over with now.';
  };
  document.querySelectorAll('input[name=now],input[name=later]').forEach(e=>e.addEventListener('change',draw));draw();
}
if($('when')){
  // Everything is worked out for $10 a day. k is how many times that the reader puts in.
  const {start,path}=JSON.parse($('peakdata').textContent),n=path.length-1,max=560000,to=(x,u)=>Math.round(x/u)*u;let k=1;
  const month=i=>new Date(Date.UTC(start,i,15)).toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
  const show=i=>{
    const [p,w]=path[i],put=Math.round(p*k),worth=to(w*k,w*k<1e3?1:10),g=worth-put,up=g>=0,key=$('rgt').firstChild;
    $('rd').textContent=month(i);$('rp').textContent=usd(put);$('rg').textContent=usd(Math.abs(g));$('rw').textContent=usd(worth);
    key.style.background=up?'var(--blue)':'var(--pink)';$('rgt').lastChild.textContent=up?'It grew by':'It was down by';
    $('at').style.left=i/n*100+'%';$('atw').style.bottom=w/max*100+'%';$('atp').style.bottom=p/max*100+'%';
    $('when').setAttribute('aria-valuetext',`${month(i)}: put in ${usd(put)}, worth about ${usd(worth)}`);
  };
  const pick=e=>{const b=$('peak').getBoundingClientRect();return Math.max(0,Math.min(n,Math.round((e.clientX-b.left)/b.width*n)))};
  $('when').addEventListener('input',()=>show(+$('when').value));
  // Hovering previews a month; a click, tap or drag keeps it.
  $('peak').addEventListener('pointerdown',e=>{$('when').value=pick(e);show(pick(e))});
  $('peak').addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.buttons)$('when').value=pick(e);show(pick(e))});
  $('peak').addEventListener('pointerleave',()=>show(+$('when').value));
  // The amount. pages.mjs marks what follows it: data-each is the amount, data-sum a total for $10, and data-top the height of a chart.
  const day=$('day'),all=q=>document.querySelectorAll(q),RUNGS=[1,2,3,4,5,6,7,8,9,10,12,15,20,25,30,40,50,75,100,150,200,300,400,500,750,1000],MOST=RUNGS.at(-1);let now=10;
  const cash=x=>x%1?'$'+x.toFixed(2):usd(x),about=(v,top=1e3)=>usd(to(v,Math.min(top,v<1e3?10:v<1e4?100:1e3)));
  const set=x=>{
    now=x;k=x/10;
    for(const e of all('[data-each]'))e.textContent=cash(x);
    for(const e of all('[data-sum]'))e.textContent=about(e.dataset.sum*k,+e.dataset.to);
    for(const e of all('[data-top]')){
      // Two or three lines at round numbers, clear of the top.
      const top=e.dataset.top*k,ten=10**Math.floor(Math.log10(top)),gap=[5,2.5,2,1,.5,.25].map(s=>s*ten).find(s=>top*.96/s>=2);
      let lines='';for(let t=gap;t<top*.96;t+=gap)lines+=`<div class="tick" style="bottom:${t/top*100}%"><span>${usd(t)}</span></div>`;
      for(const t of e.querySelectorAll('.tick'))t.remove();
      e.insertAdjacentHTML('afterbegin',lines);
    }
    const [put,worth]=path[n],year=x*365,limit=+$('fits').dataset.limit,mo=year/12;
    $('peak').querySelector('svg').setAttribute('aria-label',`Chart: ${usd(put*k)} put in over 25 years grows to about ${about(worth*k)}`);
    $('month').textContent=usd(to(mo,10**(Math.floor(Math.log10(mo))-1)));
    $('fits').textContent=`${cash(x)} a day is ${usd(year)} a year. `+(year<=limit?`That fits inside the ${usd(limit)} a year you can put in a Roth IRA.`:`A Roth IRA takes up to ${usd(limit)} of that. The rest can go in your job's 401(k) or a regular account.`);
    show(+$('when').value);
  };
  const fit=()=>{day.style.width=Math.max(1,day.value.length)+'ch'},write=x=>{day.value=x%1?x.toFixed(2):x;fit()};
  const step=up=>{const x=up?RUNGS.find(r=>r>now):RUNGS.filter(r=>r<now).pop();if(x){write(x);set(x)}};
  day.addEventListener('input',()=>{
    const t=day.value.replace(/,(?=\d{0,2}$)/,'.').replace(/[^\d.]/g,''),x=Math.round(parseFloat(t)*100)/100;
    if(x>MOST){write(MOST);set(MOST)}else{fit();if(x>0)set(x)} // half-typed or empty: wait
  });
  day.addEventListener('change',()=>write(now));
  day.addEventListener('click',()=>day.select()); // so typing replaces it
  day.addEventListener('keydown',e=>{if(e.key==='Enter')day.blur();if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();step(e.key==='ArrowUp')}});
  $('less').addEventListener('click',()=>step(false));$('more').addEventListener('click',()=>step(true));
  write(10);show(+$('when').value);
}
reveal('instant');

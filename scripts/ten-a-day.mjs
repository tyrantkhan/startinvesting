// Works out "$10 a day" from Robert Shiller's monthly S&P 500 data.
// Get the CSV from https://github.com/datasets/s-and-p-500 (data/data.csv), then:
//   node scripts/ten-a-day.mjs path/to/data.csv
import fs from 'node:fs';
const PER=10,START=2002,END=2026;
let last=0;
const D=fs.readFileSync(process.argv[2],'utf8').trim().split(/\r?\n/).slice(1).map(l=>{
  const [date,p,d,,cpi]=l.split(','),[y,m]=date.split('-').map(Number);
  last=d?+d:last;                       // newest dividends arrive late: carry the last one forward
  return {y,m,p:+p,d:last,cpi:+cpi,days:new Date(Date.UTC(y,m,0)).getUTCDate()};
});
const at=(y,m)=>D.findIndex(r=>r.y===y&&r.m===m);
// Each month's money goes in at that month's average price. Dividends buy more.
// real: the daily amount rises with prices, and everything is in the final month's money.
function run(y0,y1,{fee=0,real=false}={}){
  const a=at(y0,1),b=at(y1,12);let put=0,worth=0;const path=[];
  for(let i=a;i<=b;i++){
    if(i>a)worth*=(D[i].p+D[i].d/12)/D[i-1].p*(1-fee/12);
    const x=PER*D[i].days;
    worth+=real?x*D[i].cpi/D[b].cpi:x;put+=x;
    path.push([put,worth]);
  }
  return path;
}
// The same money in a regular account: dividends taxed each year, growth taxed when sold.
function regular(y0,y1,rate){
  const a=at(y0,1),b=at(y1,12);let worth=0,taxedAlready=0;
  for(let i=a;i<=b;i++){
    if(i>a){const div=worth*D[i].d/12/D[i-1].p*(1-rate);worth=worth*D[i].p/D[i-1].p+div;taxedAlready+=div}
    const x=PER*D[i].days;worth+=x;taxedAlready+=x;
  }
  return Math.round(worth-(worth-taxedAlready)*rate);
}
// Mixes with bonds, set back to the same split each year. Yearly total returns, in percent.
// Stocks: slickcharts.com/sp500/returns. Bonds (US aggregate): upmyinterest.com and the AGG fund. 2026 runs to December 29.
const STOCKS={2002:-22.10,2003:28.68,2004:10.88,2005:4.91,2006:15.79,2007:5.49,2008:-37,2009:26.46,2010:15.06,2011:2.11,2012:16,2013:32.39,2014:13.69,2015:1.38,2016:11.96,2017:21.83,2018:-4.38,2019:31.49,2020:18.40,2021:28.71,2022:-18.11,2023:26.29,2024:25.02,2025:17.88,2026:9.25};
const BONDS={2002:10.3,2003:4.1,2004:4.3,2005:2.4,2006:4.3,2007:7,2008:5.2,2009:5.9,2010:6.5,2011:7.8,2012:4.2,2013:-2,2014:6,2015:.5,2016:2.6,2017:3.5,2018:0,2019:8.7,2020:7.5,2021:-1.5,2022:-13,2023:5.5,2024:1.3,2025:7.2,2026:-.6};
function mix(bonds){
  const got=y=>(1-bonds)*STOCKS[y]+bonds*BONDS[y];let worth=0;
  for(let y=START;y<=END;y++){
    const g=1+got(y)/100,days=(Date.UTC(y+1,0)-Date.UTC(y,0))/864e5;worth*=g;
    for(let m=0;m<12;m++)worth+=PER*days/12*g**((11.5-m)/12); // money arrives evenly through the year
  }
  return {bonds:bonds*100,worth:Math.round(worth),in2008:+got(2008).toFixed(1)};
}
const main=run(START,END),end=main.at(-1),r=Math.round;
const grown=(y0,y1)=>{ // what money put in during y0..y1 had become by the end
  let put=0,w=0;const b=at(END,12);
  for(let i=at(y0,1);i<=at(y1,12);i++){let v=PER*D[i].days;put+=v;for(let j=i+1;j<=b;j++)v*=(D[j].p+D[j].d/12)/D[j-1].p;w+=v}
  return [put,r(w)];
};
const stretches=n=>{const o=[];for(let y=1926;y+n-1<=END;y++){const p=run(y,y+n-1,{real:true}).at(-1);o.push({from:y,to:y+n-1,put:p[0],worth:r(p[1])})}return o};
// One $1,000 gift left alone for n years, in the money of the year it went in. For the Trump account page.
const gift=n=>{const o=[];for(let y=1926;y+n-1<=END;y++){const a=at(y,1),b=at(y+n-1,12);let w=1000;for(let i=a+1;i<=b;i++)w*=(D[i].p+D[i].d/12)/D[i-1].p;o.push({from:y,to:y+n-1,worth:r(w*D[a].cpi/D[b].cpi)})}return o};
const sum=(list,o=[...list].sort((a,b)=>a.worth-b.worth),k=o.length/2)=>({count:o.length,worst:o[0],middle:r((o[Math.ceil(k)-1].worth+o[Math.floor(k)].worth)/2),best:o.at(-1)});
const s30=stretches(30),by=[...s30].sort((a,b)=>a.worth-b.worth),k=by.length/2;
const s25=stretches(25),mine=s25.find(s=>s.from===START);
const today=main.reduce((t,_,i)=>{const q=D[at(START,1)+i];return t+PER*q.days*D.at(-1).cpi/q.cpi},0);
const out={start:START,end:END,path:main.map(([p,w])=>[p,r(w)]),
  fee:r(end[1]-run(START,END,{fee:.0003}).at(-1)[1]),putToday:r(today),prices:+(D.at(-1).cpi/D[at(START,1)].cpi).toFixed(3),
  regular15:regular(START,END,.15),mixes:[mix(0),mix(.2),mix(.4)],
  first:grown(START,START+4),lastFive:grown(END-4,END),
  worse25:+(s25.filter(s=>s.worth<mine.worth).length/(s25.length-1)).toFixed(3),
  thirty:{count:s30.length,lost:s30.filter(s=>s.worth<s.put).length,worst:by[0],middle:r((by[Math.ceil(k)-1].worth+by[Math.floor(k)].worth)/2),best:by.at(-1),latest:s30.at(-1)},
  gift18:sum(gift(18))};
fs.writeFileSync('data/ten-a-day.json',JSON.stringify(out)+'\n');
console.log({...out,path:`${out.path.length} months, ends ${out.path.at(-1)}`,mar2009:out.path[86],lastBehind:out.path.findLastIndex(([p,w])=>w<p)});

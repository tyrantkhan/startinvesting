// Shrinks potion-base-8M, a table that turns words into numbers, from 30 MB to about 1 MB. You only need this to change its size.
//   npm pack counterparts-model-potion && tar xzf counterparts-model-potion-*.tgz
//   node scripts/search-model.mjs package
// The table is by MinishLab, MIT licensed: https://huggingface.co/minishlab/potion-base-8M
import fs from 'node:fs';
const [dir,dims=96,most=20000,out='data/search-model.json']=process.argv.slice(2),K=+dims;
const file=fs.readFileSync(`${dir}/model.safetensors`),skip=8+Number(file.readBigUInt64LE(0)),[N,D]=JSON.parse(file.subarray(8,skip)).embeddings.shape;
const E=new Float32Array(file.buffer.slice(file.byteOffset+skip,file.byteOffset+skip+N*D*4)),vocab=fs.readFileSync(`${dir}/vocab.txt`,'utf8').split('\n').slice(0,N);
// Plain letters and digits only, because the search drops everything else. Common words come first in the list, so cutting it short loses the rare ones.
const plain=vocab.map((w,i)=>[w,i]).filter(([w])=>/^(##)?[a-z0-9]+$/.test(w)),keep=plain.filter(([w],i)=>i<+most||w.startsWith('##'));
// Fewer numbers per word: keep the K directions that hold the most (principal components, by Jacobi's method).
const C=Array.from({length:D},()=>new Float64Array(D));
for(const [,i] of plain)for(let a=0;a<D;a++){const x=E[i*D+a];for(let b=a;b<D;b++)C[a][b]+=x*E[i*D+b]}
for(let a=0;a<D;a++)for(let b=0;b<a;b++)C[a][b]=C[b][a];
const V=Array.from({length:D},(_,i)=>{const r=new Float64Array(D);r[i]=1;return r});
for(let sweep=0;sweep<12;sweep++)for(let p=0;p<D;p++)for(let q=p+1;q<D;q++){
  if(Math.abs(C[p][q])<1e-9)continue;
  const th=(C[q][q]-C[p][p])/(2*C[p][q]),t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
  for(let k=0;k<D;k++){const x=C[k][p],y=C[k][q];C[k][p]=c*x-s*y;C[k][q]=s*x+c*y}
  for(let k=0;k<D;k++){const x=C[p][k],y=C[q][k];C[p][k]=c*x-s*y;C[q][k]=s*x+c*y}
  for(let k=0;k<D;k++){const x=V[k][p],y=V[k][q];V[k][p]=c*x-s*y;V[k][q]=s*x+c*y}
}
const order=[...Array(D).keys()].sort((a,b)=>C[b][b]-C[a][a]).slice(0,K);
// Half a byte per number, from -7 to 7, and one byte per word for its size.
const vecs=keep.map(([,i])=>order.map(c=>{let s=0;for(let d=0;d<D;d++)s+=E[i*D+d]*V[d][c];return s})),sizes=vecs.map(v=>Math.max(...v.map(Math.abs))||1e-9),top=Math.max(...sizes);
const rows=new Uint8Array(keep.length*K/2),size=new Uint8Array(keep.length);
vecs.forEach((v,r)=>{size[r]=Math.max(1,Math.round(Math.sqrt(sizes[r]/top)*255));v.forEach((x,d)=>rows[r*K/2+(d>>1)]|=(Math.round(x/sizes[r]*7)+8)<<(d&1?4:0))});
const b64=a=>Buffer.from(a).toString('base64');
fs.writeFileSync(out,JSON.stringify({about:'potion-base-8M by MinishLab, made smaller for this site by scripts/search-model.mjs. https://huggingface.co/minishlab/potion-base-8M',license:fs.readFileSync(`${dir}/LICENSE`,'utf8').split('\n---')[0].trim(),dim:K,words:keep.map(k=>k[0]).join(' '),most:top,size:b64(size),rows:b64(rows)})+'\n');
console.log(`${keep.length} words, ${K} numbers each, ${(fs.statSync(out).size/1e6).toFixed(2)} MB`);

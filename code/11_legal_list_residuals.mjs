// Net falls in approved positions compared with the lists of the laws, item by item. Usage: node code/11_legal_list_residuals.mjs
import fs from 'node:fs';
const cache={};const mes=m=>cache[m]??=(()=>{const o=new Map(),n=new Map();for(const l of fs.readFileSync(`data/panel/${m}.jsonl`,'utf8').trim().split('\n')){const x=JSON.parse(l),k=+x.ORGAO+'|'+ +x.CARGO;o.set(k,(o.get(k)||0)+(+x.APROVADA||0));n.set(k,x.NOME_ORGAO+' / '+x.NOME_CARGO)}return{o,n}})();
const csv=f=>fs.readFileSync('legal_lists/'+f,'utf8').trim().split('\n').slice(1).map(l=>l.split(';'));
const compara=(nome,L,pares)=>{let tot=0,sai=0;const R=[];for(const [k,q] of L){tot+=q;let d=0;for(const [a,b] of pares)d+=(mes(a).o.get(k)||0)-(mes(b).o.get(k)||0);sai+=d;if(d!==q)R.push([k,q,d,q-d,mes(pares[0][0]).n.get(k)||'?'])}console.log('##',nome,'list',tot,'net fall',sai,'residual',tot-sai,'items that differ',R.length,'of',L.length);const g={};for(const r of R){const s=r[3]>0?'below the list':'above the list';g[s]=(g[s]||0)+r[3]}console.log(g);R.sort((a,b)=>Math.abs(b[3])-Math.abs(a[3])).slice(0,14).forEach(r=>console.log('  ',r.join(' ; ')))};
compara('Law 14,724',csv('law_14724_annex_VII.csv').map(([o,c,q])=>[o+'|'+c,+q]),[['202401','202402']]);
const C=csv('law_15141_annex_CCCX.csv').map(([o,c,q])=>[o+'|'+c,+q]);
compara('Law 15,141, art. 193, Aug 2025',C,[['202507','202508']]);compara('same, Aug 2025 and Oct 2026',C,[['202507','202508'],['202609','202610']]);
compara('Law 15,141, art. 131, Nov 2026',csv('law_15141_annex_CCXXVII_table_I.csv').map(([o,c,q])=>[o+'|'+c,+q]),[['202610','202611']]);

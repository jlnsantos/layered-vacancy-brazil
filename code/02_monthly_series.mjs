// Monthly aggregate series of approved, allocated, filled and vacant positions and of the two layers
// (APROV_NAO_DISTR = approved but not allocated; DISTR_NAO_OCUP = allocated but unfilled), with checks of the
// identity VAGA = APROVADA - OCUPADA and of the hierarchy OCUPADA <= DISTRIBUIDA <= APROVADA.
// Writes outputs/serie_mensal.csv. Usage: node code/02_monthly_series.mjs
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'data/panel';
const comps = fs.readdirSync(DIR).filter(f => /^\d{6}\.jsonl$/.test(f)).map(f => f.slice(0, 6)).sort();
const linhas = [];
let total = 0, totalAte202608 = 0, inconsist = [], vagaErr = 0;
for (const c of comps) {
  const a = { competencia: c, registros: 0, APROVADA: 0, DISTRIBUIDA: 0, OCUPADA: 0, VAGA: 0 };
  for (const l of fs.readFileSync(path.join(DIR, c + '.jsonl'), 'utf8').split('\n')) {
    if (!l) continue;
    const r = JSON.parse(l);
    a.registros++;
    for (const k of ['APROVADA', 'DISTRIBUIDA', 'OCUPADA', 'VAGA']) a[k] += Number(r[k] || 0);
    if (Number(r.VAGA) !== Number(r.APROVADA) - Number(r.OCUPADA)) vagaErr++;
    if (!(Number(r.OCUPADA) <= Number(r.DISTRIBUIDA) && Number(r.DISTRIBUIDA) <= Number(r.APROVADA))) inconsist.push([c, r.ORGAO, r.CARGO, r.APROVADA, r.DISTRIBUIDA, r.OCUPADA]);
  }
  a.APROV_NAO_DISTR = a.APROVADA - a.DISTRIBUIDA;
  a.DISTR_NAO_OCUP = a.DISTRIBUIDA - a.OCUPADA;
  a.TX_DISTRIBUICAO = +(100 * a.DISTRIBUIDA / a.APROVADA).toFixed(2);
  a.TX_OCUP_DISTR = +(100 * a.OCUPADA / a.DISTRIBUIDA).toFixed(2);
  a.TX_OCUP_APROV = +(100 * a.OCUPADA / a.APROVADA).toFixed(2);
  total += a.registros; if (c <= '202608') totalAte202608 += a.registros;
  linhas.push(a);
}
const cols = Object.keys(linhas[0]);
fs.mkdirSync('outputs', { recursive: true });
fs.writeFileSync('outputs/serie_mensal.csv', [cols.join(';'), ...linhas.map(o => cols.map(k => o[k]).join(';'))].join('\n'));

const by = Object.fromEntries(linhas.map(o => [o.competencia, o]));
const pct = (a, b) => (100 * (b - a) / a).toFixed(2);
function compara(i, f) {
  console.log(`\n${i} x ${f}`);
  for (const k of ['APROVADA', 'DISTRIBUIDA', 'OCUPADA', 'VAGA', 'APROV_NAO_DISTR', 'DISTR_NAO_OCUP'])
    console.log(k.padEnd(16), by[i][k], '->', by[f][k], ' var%', pct(by[i][k], by[f][k]));
  for (const k of ['TX_DISTRIBUICAO', 'TX_OCUP_DISTR', 'TX_OCUP_APROV']) console.log(k.padEnd(16), by[i][k], '->', by[f][k]);
}
console.log('competências:', comps.length, '| registros total:', total, '| até 202608:', totalAte202608);
console.log('VAGA != APROVADA-OCUPADA:', vagaErr, '| hierarquia violada:', inconsist.length, JSON.stringify(inconsist.slice(0, 5)));
compara('202108', '202608');
compara('202108', '202611');
compara('202605', '202606');

// Prints, from outputs/serie_mensal.csv only, the series-level figures reported in Sections 4.1 and 4.2 and in
// Table 2: values at both ends, range of official vacancy, change in each layer, the intervals with an absolute
// change of at least 3,000 allocated positions and the concentration of change in the eight largest intervals.
// Usage: node code/07_manuscript_numbers.mjs
import fs from 'node:fs';
const L = fs.readFileSync('outputs/serie_mensal.csv', 'utf8').trim().split('\n');
const h = L[0].split(';');
const d = L.slice(1).map(l => { const r = l.split(';'); const o = {}; h.forEach((k, i) => { o[k] = i ? Number(r[i]) : r[i]; }); return o; });
const f = n => n.toLocaleString('en-US');
const a = d[0], z = d.at(-1);
console.log(`months ${d.length} (${a.competencia} to ${z.competencia}), records ${f(d.reduce((s, r) => s + r.registros, 0))}`);
for (const k of ['APROVADA', 'DISTRIBUIDA', 'OCUPADA', 'VAGA', 'APROV_NAO_DISTR', 'DISTR_NAO_OCUP'])
  console.log(`${k.padEnd(16)} ${f(a[k]).padStart(9)} -> ${f(z[k]).padStart(9)}  change ${f(z[k] - a[k]).padStart(8)} (${(100 * (z[k] - a[k]) / a[k]).toFixed(1)}%)`);
const mn = d.reduce((m, r) => r.VAGA < m.VAGA ? r : m), mx = d.reduce((m, r) => r.VAGA > m.VAGA ? r : m);
console.log(`official vacancy range ${f(mn.VAGA)} (${mn.competencia}) to ${f(mx.VAGA)} (${mx.competencia})`);
const iv = [];
for (let i = 1; i < d.length; i++) {
  const p = d[i - 1], q = d[i];
  iv.push({ de: p.competencia, para: q.competencia, AP: q.APROVADA - p.APROVADA, DI: q.DISTRIBUIDA - p.DISTRIBUIDA,
    OC: q.OCUPADA - p.OCUPADA, AND: q.APROV_NAO_DISTR - p.APROV_NAO_DISTR, DNO: q.DISTR_NAO_OCUP - p.DISTR_NAO_OCUP });
}
const big = iv.filter(x => Math.abs(x.DI) >= 3000);
console.log(`\nintervals ${iv.length}; with |change in allocated| >= 3,000: ${big.length}`);
console.log('from    to      approved allocated filled  appr-not-alloc alloc-unfilled');
for (const x of big) console.log(x.de, x.para, ...['AP', 'DI', 'OC', 'AND', 'DNO'].map(k => f(x[k]).padStart(9)));
const sum = (arr, k) => arr.reduce((s, x) => s + x[k], 0);
const rest = iv.filter(x => !big.includes(x));
console.log(`sum of these ${big.length}`, ...['AP', 'DI', 'OC', 'AND', 'DNO'].map(k => f(sum(big, k))));
console.log(`other ${rest.length}    `, ...['AP', 'DI', 'OC', 'AND', 'DNO'].map(k => f(sum(rest, k))));
const abs = k => iv.reduce((s, x) => s + Math.abs(x[k]), 0);
const top8 = k => [...iv].sort((p, q) => Math.abs(q[k]) - Math.abs(p[k])).slice(0, 8).reduce((s, x) => s + Math.abs(x[k]), 0);
for (const [k, nome] of [['DI', 'allocated'], ['OC', 'filled']])
  console.log(`absolute change in ${nome}: total ${f(abs(k))}, eight largest intervals ${f(top8(k))} (${(100 * top8(k) / abs(k)).toFixed(1)}%)`);
console.log(`largest monthly change in filled positions ${f(Math.max(...iv.map(x => Math.abs(x.OC))))}`);

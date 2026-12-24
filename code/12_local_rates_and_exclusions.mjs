// Occupancy by organization around the two ordinances that withdrew positions from universities (Section 4.3), and results without
// the tax and customs career and without the two education positions created in 2025 and 2026 (Section 4.1). Usage: node code/12_local_rates_and_exclusions.mjs
// Writes outputs/occupancy_by_institution.csv and outputs/sensitivity_exclusions.csv.
import fs from 'node:fs';
const files = fs.readdirSync('data/panel').filter(f => /^\d{6}\.jsonl$/.test(f)).sort(), month = files.map(f => f.slice(0, 6));
const raw = files.map(f => fs.readFileSync('data/panel/' + f, 'utf8').trim().split('\n').map(l => { const x = JSON.parse(l); return { o: +x.ORGAO, n: x.NOME_ORGAO, c: +x.CARGO, p: x.PLANO_CARREIRA || '', v: [+x.APROVADA || 0, +x.DISTRIBUIDA || 0, +x.OCUPADA || 0] }; }));
// 1. technical and administrative career in education, by organization, ministry (15000) left out; an organization enters when it has allocated positions of the career in both months
const career = /Cargos T.cnico-Administrativos em Educa/i, MINISTRY = 15000;
const byOrg = m => { const M = new Map(); for (const x of raw[month.indexOf(m)]) { if (x.o === MINISTRY || !career.test(x.p)) continue; const z = M.get(x.o) || { n: x.n, v: [0, 0, 0] }; x.v.forEach((y, j) => z.v[j] += y); M.set(x.o, z); } return M; };
const out = ['ordinance;organization;name;positions_listed;approved_before;allocated_before;filled_before;approved_after;allocated_after;filled_after;rate_change_points'];
for (const [act, file, annex, a, b] of [['1084', 'ordinance_1084_annexes_I_IV.csv', /^(I|IV)$/, '202410', '202411'], ['782', 'ordinance_782_annexes_I_II.csv', /^I$/, '202511', '202512']]) {
  const listed = new Map(); for (const l of fs.readFileSync('legal_lists/' + file, 'utf8').trim().split('\n').slice(1)) { const [x, o, , q] = l.split(';'); if (annex.test(x)) listed.set(+o, (listed.get(+o) || 0) + +q); }
  const A = byOrg(a), B = byOrg(b);
  for (const [name, test] of [['listed', o => listed.has(o)], ['not listed', o => !listed.has(o)]]) {
    let n = 0, up = 0, without = 0; const d = [];
    for (const [o, x] of A) { const y = B.get(o); if (!test(o) || !y || !x.v[1] || !y.v[1]) continue; const r = 100 * (y.v[2] / y.v[1] - x.v[2] / x.v[1]); n++; d.push(r); if (r > 0) { up++; if (y.v[2] <= x.v[2]) without++; } out.push([act, o, x.n, listed.get(o) || 0, ...x.v, ...y.v, r.toFixed(3)].join(';')); }
    d.sort((x, y) => x - y); console.log(`ordinance ${act}, ${a} to ${b}, ${name}: organizations ${n}, rate rose ${up}, rose without more filled positions ${without}, median ${((d[(d.length - 1) >> 1] + d[d.length >> 1]) / 2).toFixed(2)} points`);
  }
}
fs.writeFileSync('outputs/occupancy_by_institution.csv', out.join('\n') + '\n');
// 2. exclusions, for the end points and the other windows
const tax = x => /^Carreira Tribut.ria e Aduaneira/i.test(x.p), edu = x => x.c === 643001 || x.c === 644001;
const avg = L => [0, 1, 2].map(j => L.reduce((s, x) => s + x[j], 0) / L.length);
const res = ['excluded;window;approved_first;allocated_first;filled_first;approved_last;allocated_last;filled_last;change_vacancy;change_not_allocated;unallocated_share_first;unallocated_share_last;occupancy_allocated_first;occupancy_allocated_last;occupancy_approved_first;occupancy_approved_last'];
for (const [name, keep] of [['none', () => true], ['tax and customs career', x => !tax(x)], ['two education positions', x => !edu(x)], ['both', x => !tax(x) && !edu(x)]]) {
  const s = raw.map(r => r.reduce((t, x) => keep(x) ? t.map((y, j) => y + x.v[j]) : t, [0, 0, 0]));
  for (const [w, p, q] of [['Aug 2021 to Nov 2026', s[0], s.at(-1)], ['Nov 2021 to Nov 2026', s[month.indexOf('202111')], s.at(-1)], ...[3, 6, 12].map(k => [`means of the first and last ${k} months`, avg(s.slice(0, k)), avg(s.slice(-k))])]) {
    const f = x => x.toFixed(1); res.push([name, w, ...p.map(f), ...q.map(f), f(q[0] - q[2] - p[0] + p[2]), f(q[0] - q[1] - p[0] + p[1]), ...[p, q].map(([a, d, o]) => f(100 * (a - d) / (a - o))), ...[p, q].map(x => f(100 * x[2] / x[1])), ...[p, q].map(x => f(100 * x[2] / x[0]))].join(';'));
  }
}
fs.writeFileSync('outputs/sensitivity_exclusions.csv', res.join('\n') + '\n'); console.log(res.join('\n'));
// 3. the same eight intervals in the two series
const S = raw.map(r => r.reduce((t, x) => t.map((y, j) => y + x.v[j]), [0, 0, 0])), D = S.slice(1).map((x, i) => x.map((y, j) => Math.abs(y - S[i][j]))), big = D.filter(x => x[1] >= 3000), t = (L, j) => L.reduce((s, x) => s + x[j], 0);
console.log(`intervals with 3,000 or more allocated positions: ${big.length}; allocated ${t(big, 1)} of ${t(D, 1)}; filled ${t(big, 2)} of ${t(D, 2)} (${(100 * t(big, 2) / t(D, 2)).toFixed(1)}%)`);
// 4. records that break the hierarchy filled <= allocated <= approved
raw.forEach((r, i) => r.forEach(x => { if (x.v[2] > x.v[1] || x.v[1] > x.v[0]) console.log('hierarchy broken', month[i], x.o, x.n, x.c, x.v.join(' ')); }));

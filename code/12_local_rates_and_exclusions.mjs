// Occupancy by organization around the two ordinances that withdrew positions from universities (Section 4.3), and results without
// the tax and customs career and without the two education positions created in 2025 and 2026 (Section 4.1). Usage: node code/12_local_rates_and_exclusions.mjs
// Writes outputs/occupancy_by_institution.csv, outputs/occupancy_rises_by_interval.csv and outputs/sensitivity_exclusions.csv.
import fs from 'node:fs';
const files = fs.readdirSync('data/panel').filter(f => /^\d{6}\.jsonl$/.test(f)).sort(), month = files.map(f => f.slice(0, 6));
const raw = files.map(f => fs.readFileSync('data/panel/' + f, 'utf8').trim().split('\n').map(l => { const x = JSON.parse(l); return { o: +x.ORGAO, n: x.NOME_ORGAO, c: +x.CARGO, p: x.PLANO_CARREIRA || '', v: [+x.APROVADA || 0, +x.DISTRIBUIDA || 0, +x.OCUPADA || 0] }; }));
// 1. technical and administrative career in education, by organization, ministry (15000) left out; an organization enters when it has allocated positions of the career in both months
const career = /Cargos T.cnico-Administrativos em Educa/i, MINISTRY = 15000;
const byOrg = m => { const M = new Map(); for (const x of raw[month.indexOf(m)]) { if (x.o === MINISTRY || !career.test(x.p)) continue; const z = M.get(x.o) || { n: x.n, v: [0, 0, 0] }; x.v.forEach((y, j) => z.v[j] += y); M.set(x.o, z); } return M; };
// The group is defined by the list of outgoing positions, whether or not the organization also receives positions. The net balance of the act uses the codes of the
// career (prefix 701). A "rise" below means a higher rate with no net increase in filled positions, which requires a fall in allocated positions.
const median = a => { a = [...a].sort((x, y) => x - y); return a.length ? (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2 : NaN; };
const read = (file, annexes, codes) => { const M = new Map(); for (const l of fs.readFileSync('legal_lists/' + file, 'utf8').trim().split('\n').slice(1)) { const [x, o, c, q] = l.split(';'); if (annexes.includes(x) && codes.test(c)) M.set(+o, (M.get(+o) || 0) + +q); } return M; };
const add = (A, B) => { const M = new Map(A); for (const [o, q] of B) M.set(o, (M.get(o) || 0) + q); return M; };
const F4 = 'ordinance_1084_annexes_I_IV.csv', F23 = 'ordinance_1084_annexes_II_III.csv', F7 = 'ordinance_782_annexes_I_II.csv';
const acts = [['1084', '202410', '202411', c => read(F4, ['I', 'IV'], c), c => read(F23, ['II', 'III'], c)], ['782', '202511', '202512', c => read(F7, ['I'], c), c => read(F7, ['II'], c)]];
const all = month.map(byOrg), step = (A, B, o) => { const x = A.get(o)?.v, y = B.get(o)?.v; if (!x || !y || !x[1] || !y[1]) return null; const d = 100 * (y[2] / y[1] - x[2] / x[1]); return { x, y, r: 100 * x[2] / x[1], d, up: d > 1e-9, rise: d > 1e-9 && y[2] <= x[2] }; };
const out = ['ordinance;organization;name;group;positions_out;positions_in;career_out;career_in;status;approved_before;allocated_before;filled_before;approved_after;allocated_after;filled_after;rate_before;rate_change_points;rate_rose;rose_with_no_net_increase_in_filled;initial_rate_band'];
const band = r => r < 95 ? 'below 95' : r < 97 ? '95 to below 97' : '97 and above'; // unrounded rates
const sum = ['ordinance;window;group;comparisons;rate_rose;rose_with_no_net_increase_in_filled;share_percent;median_initial_rate;mean_of_monthly_shares_percent'];
const arrivals = ['ordinance;organization;position;positions_in;approved_change;allocated_change;filled_change'];
const other = ['ordinance;interval_end;group;organizations_compared;rises_with_no_net_increase_in_filled'], groups = [];
for (const [act, a, b, outgoing, incoming] of acts) {
  const O = outgoing(/./), I = incoming(/./), o7 = outgoing(/^701/), i7 = incoming(/^701/), A = byOrg(a), B = byOrg(b), L = [], N = []; groups.push(O);
  for (const o of new Set([...A.keys(), ...B.keys(), ...O.keys(), ...I.keys()])) {
    const z = step(A, B, o), g = O.has(o) ? 'listed' : 'other', q = [O.get(o) || 0, I.get(o) || 0, o7.get(o) || 0, i7.get(o) || 0], v = m => m.get(o)?.v || ['', '', ''];
    if (z) (O.has(o) ? L : N).push({ o, net: q[2] - q[3], inn: q[1], ...z });
    out.push([act, o, (A.get(o) || B.get(o))?.n || '', g, ...q, z ? 'compared' : 'no allocated positions of the career in one of the months', ...v(A), ...v(B), z ? z.r.toFixed(3) : '', z ? z.d.toFixed(3) : '', z ? +z.up : '', z ? +z.rise : '', z ? band(z.r) : ''].join(';'));
  }
  const p = (t, S) => { sum.push([act, `${a} to ${b}`, t, S.length, S.filter(x => x.up).length, S.filter(x => x.rise).length, S.length ? (100 * S.filter(x => x.rise).length / S.length).toFixed(1) : '', S.length ? median(S.map(x => x.r)).toFixed(1) : '', ''].join(';')); console.log(`ordinance ${act}, ${t}: organizations ${S.length}, rate rose ${S.filter(x => x.up).length}, rose with no net increase in filled ${S.filter(x => x.rise).length}, median initial rate ${median(S.map(x => x.r)).toFixed(1)}, median change ${median(S.map(x => x.d)).toFixed(2)} points`); };
  p('listed', L); p('other', N); p('listed, net loss of career positions in the act', L.filter(x => x.net > 0)); p('listed, no net loss in the act', L.filter(x => x.net <= 0)); p('other, received positions', N.filter(x => x.inn)); 
  for (const [lo, hi] of [[0, 95], [95, 97], [97, 101]]) for (const [t, S] of [['listed', L], ['other', N]]) p(`${t}, initial rate from ${lo} to below ${hi}`, S.filter(x => x.r >= lo && x.r < hi));
  // the same organizations in the other intervals of the series
  for (const [t, S] of [['listed', L], ['other', N]]) { let n = 0, w = 0, up = 0; const m = []; for (let k = 1; k < month.length; k++) { const Z = S.map(x => step(all[k - 1], all[k], x.o)).filter(Boolean), c = Z.filter(x => x.rise).length; other.push([act, month[k], t, Z.length, c].join(';')); if (month[k] !== '202411' && month[k] !== '202512') { n += Z.length; w += c; up += Z.filter(x => x.up).length; m.push(c / Z.length); } } sum.push([act, 'other 61 intervals', t, n, up, w, (100 * w / n).toFixed(1), '', (100 * m.reduce((s, x) => s + x, 0) / m.length).toFixed(1)].join(';')); console.log(`ordinance ${act}, ${t}, other 61 intervals: ${w} of ${n} (${(100 * w / n).toFixed(1)}%)`); }
  // positions of the career received, in the organization and position combinations that the act lists only as incoming
  const byCode = (file, annexes) => { const M = new Map(); for (const l of fs.readFileSync('legal_lists/' + file, 'utf8').trim().split('\n').slice(1)) { const [x, o, c, q] = l.split(';'); if (annexes.includes(x) && /^701/.test(c)) M.set(+o + ';' + +c, (M.get(+o + ';' + +c) || 0) + +q); } return M; };
  const stock = m => { const M = new Map(); for (const x of raw[month.indexOf(m)]) { const z = M.get(x.o + ';' + x.c) || [0, 0, 0]; x.v.forEach((y, j) => z[j] += y); M.set(x.o + ';' + x.c, z); } return M; };
  const goes = act === '1084' ? byCode(F4, ['I', 'IV']) : byCode(F7, ['I']), comes = act === '1084' ? byCode(F23, ['II', 'III']) : byCode(F7, ['II']), P = stock(a), Q = stock(b), tot = [0, 0, 0, 0]; let rows = 0;
  for (const [k, q] of comes) if (!goes.has(k)) { const x = P.get(k) || [0, 0, 0], y = Q.get(k) || [0, 0, 0], r = [q, ...y.map((w, j) => w - x[j])]; r.forEach((w, j) => tot[j] += w); rows++; arrivals.push([act, k, ...r].join(';')); }
  console.log(`ordinance ${act}, combinations listed only as incoming ${rows}, positions ${tot[0]}, change in approved ${tot[1]}, allocated ${tot[2]}, filled ${tot[3]}`);
}
console.log('universities listed in both ordinances', [...groups[0].keys()].filter(o => groups[1].has(o)).length, 'distinct', new Set([...groups[0].keys(), ...groups[1].keys()]).size);
fs.writeFileSync('outputs/occupancy_by_institution.csv', out.join('\n') + '\n'); fs.writeFileSync('outputs/occupancy_rises_by_interval.csv', other.join('\n') + '\n');
fs.writeFileSync('outputs/occupancy_summary_by_group.csv', sum.join('\n') + '\n'); fs.writeFileSync('outputs/incoming_positions.csv', arrivals.join('\n') + '\n');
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

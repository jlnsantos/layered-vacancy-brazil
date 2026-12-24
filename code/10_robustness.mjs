// Robustness checks reported in Sections 4.1, 4.2 and 4.4. Usage: node code/10_robustness.mjs
// Writes outputs/transfers_by_code.csv (quantities behind the 39,653 and 61,095) and outputs/recoding_2025.csv.
import fs from 'node:fs';
const files = fs.readdirSync('data/panel').filter(f => /^\d{6}\.jsonl$/.test(f)).sort();
const raw = files.map(f => fs.readFileSync('data/panel/' + f, 'utf8').trim().split('\n').map(l => { const x = JSON.parse(l); return { o: +x.ORGAO, c: +x.CARGO, i: /ABIN\b/.test(x.PLANO_CARREIRA || ''), e: x.CARGO_EM_EXTINCAO === 'S', v: [+x.APROVADA || 0, +x.DISTRIBUIDA || 0, +x.OCUPADA || 0] }; }));
const month = files.map(f => f.slice(0, 6));
const S = raw.map((r, i) => { const [a, d, o] = r.reduce((t, x) => t.map((y, j) => y + x.v[j]), [0, 0, 0]); return { m: month[i], a, d, o, v: a - o, n: a - d, u: d - o, od: 100 * o / d, oa: 100 * o / a }; });
const p = S[0], q = S.at(-1), avg = (L, k) => L.reduce((t, x) => t + x[k], 0) / L.length;
const line = (A, B, name) => console.log(name, ['v', 'n', 'u'].map(k => Math.round(avg(B, k) - avg(A, k))).join(' '), ['od', 'oa'].map(k => (avg(B, k) - avg(A, k)).toFixed(2)).join(' '));
console.log('window | vacancy, not allocated, unfilled | occupancy of allocated, of approved (points)');
line([p], [q], 'end points'); line([S.find(x => x.m === '202111')], [q], 'Nov 2021 to Nov 2026'); for (const k of [3, 6, 12]) line(S.slice(0, k), S.slice(-k), 'mean of ' + k + ' months');
console.log('decomposition of the occupancy rate, filled', (50 * (q.o - p.o) * (1 / p.d + 1 / q.d)).toFixed(2), 'allocated', (50 * (p.o + q.o) * (1 / q.d - 1 / p.d)).toFixed(2));
const dd = S.slice(1).map((x, i) => Math.abs(x.d - S[i].d)), T = dd.reduce((a, b) => a + b);
for (const l of [2000, 3000, 4000, 5000]) { const L = dd.filter(x => x >= l); console.log('threshold', l, 'intervals', L.length, 'share', (100 * L.reduce((a, b) => a + b) / T).toFixed(1)); }
// career plan of the intelligence agency, which the data dictionary says is excluded and the files list
const tot = r => r.reduce((t, x) => t.map((y, j) => y + x.v[j]), [0, 0, 0]);
for (const i of [0, 1, raw.length - 1]) { const [a, d, o] = tot(raw[i].filter(x => !x.i)); console.log('intelligence agency plan', month[i], tot(raw[i].filter(x => x.i)).join(' '), '| record without it: vacancy', a - o, 'filled', o, 'unallocated share', (100 * (a - d) / (a - o)).toFixed(1), 'occupancy', (100 * o / d).toFixed(1), (100 * o / a).toFixed(1)); }
// transfers by code, with entries taken from other months as a reference
const P = raw.map(r => { const m = new Map(); for (const x of r) { if (!m.has(x.c)) m.set(x.c, new Map()); const v = m.get(x.c).get(x.o) || [0, 0]; v[0] += x.v[0]; v[1] += x.v[1]; m.get(x.c).set(x.o, v); } return m; });
const I = []; for (let i = 1; i < P.length; i++) { const m = new Map(); let net = 0; for (const c of new Set([...P[i - 1].keys(), ...P[i].keys()])) { const A = P[i - 1].get(c) || new Map(), B = P[i].get(c) || new Map(); let d = 0, left = 0, entered = 0, where = 0; for (const o of new Set([...A.keys(), ...B.keys()])) { const a = A.get(o) || [0, 0], b = B.get(o) || [0, 0], x = b[0] - a[0], y = b[1] - a[1]; d += y; if (x < 0) { left -= x; if (y < 0) where += Math.min(-x, -y); } else entered += x; } net += d; m.set(c, { d, left, entered, where }); } I.push({ net, m }); }
const big = I.map((x, i) => i).filter(i => Math.abs(I[i].net) >= 3000); let gross = 0; const out = ['from;to;position;fall_in_allocated;approved_left;approved_entered;allocated_lost_where_approved_left;match'];
for (const i of big) for (const [c, x] of I[i].m) if (x.d < 0) { gross -= x.d; out.push([month[i], month[i + 1], c, -x.d, x.left, x.entered, x.where, Math.min(x.left, x.entered, -x.d, x.where)].join(';')); }
fs.writeFileSync('outputs/transfers_by_code.csv', out.join('\n') + '\n');
// an interval enters a shifted comparison only when the shifted month exists, in the numerator and in the denominator
for (const k of [-6, -3, -2, -1, 0, 1, 2, 3, 6]) { let s = 0, zero = 0, gross = 0, used = 0; for (const i of big) { const J = I[i + k]; if (!J) continue; used++; for (const x of I[i].m.values()) if (x.d < 0) { gross -= x.d; zero += Math.min(x.left, x.entered, -x.d, x.where); } for (const [c, x] of I[i].m) if (x.d < 0) { const e = J.m.get(c); if (e) s += k ? Math.min(x.where, e.entered, -x.d) : Math.min(x.left, x.entered, -x.d, x.where); } } console.log('entries taken from month', k, '| intervals', used, '| matched', s, 'of', gross, (100 * s / gross).toFixed(1) + '%', '| same month, same intervals', (100 * zero / gross).toFixed(1) + '%'); }
// extinction flag
const flag = r => { const m = new Map(); for (const x of r) { const e = m.get(x.c) || { all: true, some: false, o: 0 }; e.all = e.all && x.e; e.some = e.some || x.e; e.o += x.v[2]; m.set(x.c, e); } return m; };
const a = flag(raw[0]), z = flag(raw.at(-1)); const sum = f => { let n = 0, i = 0, j = 0; for (const c of new Set([...a.keys(), ...z.keys()])) if (f(a.get(c), z.get(c))) { n++; i += a.get(c)?.o || 0; j += z.get(c)?.o || 0; } return `codes ${n}, filled ${i} to ${j}, change ${j - i}`; };
console.log('flag at both ends:', sum((x, y) => x?.all && y?.all)); console.log('flag in the first month:', sum(x => x?.all)); console.log('only in the last file:', sum(x => !x)); console.log('only in the first file:', sum((x, y) => !y)); console.log('codes with mixed flags:', sum((x, y) => (x && x.some && !x.all) || (y && y.some && !y.all)));
// the same comparison by position code (used in Section 4.4) and by organization and position code
for (const [name, key] of [['position code', x => x.c], ['organization and position code', x => x.o + '|' + x.c]]) { const g = r => { const m = new Map(); for (const x of r) { const e = m.get(key(x)) || { all: true, o: 0 }; e.all = e.all && x.e; e.o += x.v[2]; m.set(key(x), e); } return m; }; const A = g(raw[0]), Z = g(raw.at(-1)); let n = 0, i = 0, j = 0, i1 = 0, j1 = 0; for (const [k, x] of A) if (x.all) { i1 += x.o; j1 += Z.get(k)?.o || 0; if (Z.get(k)?.all) { n++; i += x.o; j += Z.get(k).o; } } console.log('extinction by', name, '| flagged at both ends', n, i, j, j - i, '| flagged in the first month', i1, j1, j1 - i1); }
// recoding of 2025
const by = m => { const o = new Map(); for (const x of raw[month.indexOf(m)]) { const v = o.get(x.c) || [0, 0, 0]; x.v.forEach((y, j) => v[j] += y); o.set(x.c, v); } return o; };
const rec = ['from;to;position;change_approved;change_allocated;change_filled']; for (const [f, t] of [['202503', '202504'], ['202505', '202506'], ['202507', '202508']]) { const A = by(f), B = by(t); for (const c of new Set([...A.keys(), ...B.keys()])) { const d = (B.get(c) || [0, 0, 0]).map((y, j) => y - (A.get(c) || [0, 0, 0])[j]); if (Math.abs(d[0]) >= 100) rec.push([f, t, c, ...d].join(';')); } }
fs.writeFileSync('outputs/recoding_2025.csv', rec.join('\n') + '\n'); console.log('wrote outputs/transfers_by_code.csv', out.length - 1, 'and outputs/recoding_2025.csv', rec.length - 1);

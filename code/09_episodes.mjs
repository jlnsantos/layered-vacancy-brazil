// Reproduces the episodes of Table 3, the comparison between legal lists and the record (Section 4.3) and the change in
// filled positions by codes designated for extinction (Section 4.4). Reads data/panel and legal_lists.
// Usage: node code/09_episodes.mjs
import fs from 'node:fs';
const cache = {};
const month = c => cache[c] ??= fs.readFileSync(`data/panel/${c}.jsonl`, 'utf8').trim().split('\n').map(l => {
  const x = JSON.parse(l);
  return { o: +x.ORGAO, c: +x.CARGO, plan: x.PLANO_CARREIRA || '', ext: x.CARGO_EM_EXTINCAO === 'S', v: [+x.APROVADA || 0, +x.DISTRIBUIDA || 0, +x.OCUPADA || 0] };
});
const sum = (c, f) => month(c).filter(f).reduce((s, r) => s.map((y, i) => y + r.v[i]), [0, 0, 0]);
const diff = (a, b, f) => { const p = sum(a, f), q = sum(b, f); return q.map((y, i) => y - p[i]); };
const list = f => fs.readFileSync('legal_lists/' + f, 'utf8').trim().split('\n').slice(1).map(l => l.split(';'));
const show = (t, v) => console.log(t.padEnd(66), 'approved', v[0], 'allocated', v[1], 'filled', v[2]);

show('Oct-Dec 2023, tax and customs career', diff('202310', '202312', r => /TRIBUT.*ADUANEIRA/i.test(r.plan)));

const law23 = new Map(list('law_14724_annex_VII.csv').map(([o, c, q]) => [o + '|' + c, +q]));
show('Jan-Feb 2024, combinations of Law 14,724, Annex VII', diff('202401', '202402', r => law23.has(r.o + '|' + r.c)));
let match = 0;
for (const [k, q] of law23) { const d = diff('202401', '202402', r => r.o + '|' + r.c === k)[0]; if (d < 0 && Math.abs(d + q) <= 2) match++; }
console.log(`  combinations ${law23.size}, positions ${[...law23.values()].reduce((a, b) => a + b, 0)}, fall within two positions of the law ${match}`);

const ord = list('ordinance_1084_annexes_I_IV.csv'), iv = ord.filter(x => x[0] === 'IV');
const codesIV = new Set(iv.map(x => +x[2]));
show('Oct-Nov 2024, position codes of Ordinance 1,084, Annex IV', diff('202410', '202411', r => codesIV.has(r.c)));
console.log(`  positions moved to the ministry ${ord.reduce((a, x) => a + +x[3], 0)}, Annex IV ${iv.reduce((a, x) => a + +x[3], 0)}`);
const law25 = new Map(list('law_15141_annex_CCXXVII_table_I.csv').map(([o, c, q]) => [o + '|' + c, +q]));
console.log(`  Law 15,141, Table I: positions ${[...law25.values()].reduce((a, b) => a + b, 0)}, covering ${iv.reduce((a, [, o, c, q]) => a + Math.min(+q, law25.get(o + '|' + c) || 0), 0)} of the Annex IV positions (same organization and code)`);

show('May-Jun 2026, four education positions of Law 15,367', diff('202605', '202606', r => [705001, 707001, 643001, 644001].includes(r.c)));
show('Sep-Oct 2026, two positions in the defence organizations', diff('202609', '202610', r => [40115, 16000, 21000, 70000].includes(r.o) && [481004, 481334].includes(r.c)));
const codes25 = new Set([...law25.keys()].map(k => +k.split('|')[1]));
show('Oct-Nov 2026, codes of Law 15,141, Table I', diff('202610', '202611', r => codes25.has(r.c)));
show('Oct-Nov 2026, education technician and analyst', diff('202610', '202611', r => [643001, 644001].includes(r.c)));

const flagged = c => { const m = new Map(); for (const r of month(c)) m.set(r.c, (m.get(r.c) ?? true) && r.ext); return m; };
const a = flagged('202108'), z = flagged('202611'), ext = r => a.get(r.c) && z.get(r.c);
const e0 = sum('202108', ext)[2], e1 = sum('202611', ext)[2], t0 = sum('202108', () => true)[2], t1 = sum('202611', () => true)[2];
console.log(`Codes designated for extinction at both ends: filled ${e0} (${(100 * e0 / t0).toFixed(1)}%) to ${e1} (${(100 * e1 / t1).toFixed(1)}%), change ${e1 - e0}; all other codes ${(t1 - e1) - (t0 - e0)}`);

// Ordinance 782 of 18 November 2025 and the codes of Law 15,141, Annex CCXXVII, Table III
const III = new Set(list('law_15141_annex_CCXXVII_table_III_codes.csv').map(x => +x[0])), o782 = list('ordinance_782_annexes_I_II.csv').filter(x => x[0] === 'I');
show('Nov-Dec 2025, position codes of Table III', diff('202511', '202512', r => III.has(r.c)));
show('  organizations other than the ministry (15000)', diff('202511', '202512', r => III.has(r.c) && r.o !== 15000));
const l782 = o782.filter(x => III.has(+x[2])); let m782 = 0;
for (const [, o, c, n] of l782) if (diff('202511', '202512', r => r.o === +o && r.c === +c)[0] === -n) m782++;
console.log(`  Ordinance 782, Annex I: positions ${o782.reduce((s, x) => s + +x[3], 0)}, in Table III codes ${l782.reduce((s, x) => s + +x[3], 0)}, combinations ${l782.length}, equal to the list ${m782}`);

// Law 14,724, combinations whose code changed in the record before the positions left it
show('Apr-May 2024, Ministry of the Environment (40211), six codes', diff('202404', '202405', r => r.o === 40211 && [428001, 428002, 428004, 428005, 428006, 445100].includes(r.c)));
show('Oct-Nov 2024, indigenous affairs technician (630001)', diff('202410', '202411', r => r.c === 630001));
// Law 15,367, Annex XIX
for (const [t, o, c] of [['physicians, Ministry of Health', 25000, 650001], ['technicians, health insurance agency', 36208, 441018], ['specialists, health surveillance agency', 36207, 441010], ['specialists, health insurance agency', 36208, 441005]]) show('May-Jun 2026, ' + t, diff('202605', '202606', r => r.o === o && r.c === c));
// Executive technical analyst (Law 15,367, article 8) and positions of Law 15,141, article 193, that left in August 2025 are described in the text
for (const m of ['202604', '202608']) show(m + ', executive technical analyst (665001)', sum(m, r => r.c === 665001));

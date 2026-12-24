// For each pair of consecutive months, measures how much of the fall in allocated positions coincided with approved
// positions of the same code leaving one organization code and entering another (Section 4.2). Writes
// outputs/transfers_between_organizations.csv and prints the totals for the intervals of Table 2 and for the others.
// Usage: node code/08_transfers.mjs
import fs from 'node:fs';
const files = fs.readdirSync('data/panel').filter(f => /^\d{6}\.jsonl$/.test(f)).sort();
const read = f => {
  const m = new Map();
  for (const l of fs.readFileSync('data/panel/' + f, 'utf8').trim().split('\n')) {
    const x = JSON.parse(l), c = String(+x.CARGO), o = +x.ORGAO;
    if (!m.has(c)) m.set(c, new Map());
    const v = m.get(c).get(o) || [0, 0];
    v[0] += +x.APROVADA || 0; v[1] += +x.DISTRIBUIDA || 0;
    m.get(c).set(o, v);
  }
  return m;
};
const total = { table2: { n: 0, net: 0, gross: 0, passed: 0 }, others: { n: 0, net: 0, gross: 0, passed: 0 } };
const out = ['from;to;net_change_allocated;gross_fall_by_code;fall_with_transfer'];
let prev = read(files[0]);
for (let i = 1; i < files.length; i++) {
  const cur = read(files[i]);
  let net = 0, gross = 0, passed = 0;
  for (const c of new Set([...prev.keys(), ...cur.keys()])) {
    const a = prev.get(c) || new Map(), b = cur.get(c) || new Map();
    let d = 0, left = 0, entered = 0, lostWhereLeft = 0;
    for (const o of new Set([...a.keys(), ...b.keys()])) {
      const p = a.get(o) || [0, 0], q = b.get(o) || [0, 0];
      const dApproved = q[0] - p[0], dAllocated = q[1] - p[1];
      d += dAllocated;
      if (dApproved < 0) { left -= dApproved; if (dAllocated < 0) lostWhereLeft += Math.min(-dApproved, -dAllocated); }
      else entered += dApproved;
    }
    net += d;
    if (d < 0) { gross -= d; passed += Math.min(left, entered, -d, lostWhereLeft); }
  }
  out.push([files[i - 1].slice(0, 6), files[i].slice(0, 6), net, gross, passed].join(';'));
  const t = Math.abs(net) >= 3000 ? total.table2 : total.others;
  t.n++; t.net += net; t.gross += gross; t.passed += passed;
  prev = cur;
}
fs.writeFileSync('outputs/transfers_between_organizations.csv', out.join('\n') + '\n');
for (const [k, t] of Object.entries(total))
  console.log(k, 'intervals', t.n, 'net change', t.net, 'gross fall by code', t.gross, 'with transfer', t.passed, (100 * t.passed / t.gross).toFixed(1) + '%');

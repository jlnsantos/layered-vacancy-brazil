// Analyses by career plan and by positions flagged as in extinction: coverage of plans,
// filled positions in extinction at both ends, gross loss position by position within each plan, and layers
// by plan at both ends. Writes outputs/camadas_por_plano_<start>_<end>.csv.
// Losses are counted by organization and position, so a change of organization code counts as a loss. Section 4.4 uses 09_episodes.mjs.
// Usage: node code/04_career_plans.mjs 202108 202611
import fs from 'node:fs';
const [INI, FIM] = process.argv.slice(2);
const comps = fs.readdirSync('data/panel').filter(f => /^\d{6}\.jsonl$/.test(f)).map(f => f.slice(0, 6)).sort().filter(c => c <= FIM);
const norm = x => (x == null || String(x).trim() === '') ? null
  : String(x).trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\u2013\u2014\uFFFD]/g, '-').replace(/\s+/g, ' ');
const ler = c => fs.readFileSync(`data/panel/${c}.jsonl`, 'utf8').split('\n').filter(Boolean).map(JSON.parse);

// Cobertura dos planos ao longo de toda a série até FIM
const cobertura = new Map();
let semPlano = 0, total = 0;
for (const c of comps) for (const r of ler(c)) {
  total++;
  const p = norm(r.PLANO_CARREIRA);
  if (!p) { semPlano++; continue; }
  const o = cobertura.get(p) || { min: c, max: c };
  if (c < o.min) o.min = c; if (c > o.max) o.max = c;
  cobertura.set(p, o);
}
const comparaveis = [...cobertura].filter(([, o]) => o.min === INI && o.max === FIM).map(([p]) => p);
console.log(`registros ${total}, sem plano ${semPlano} (${(100 * semPlano / total).toFixed(3)}%), planos textuais ${cobertura.size}, presentes em ${INI} e ${FIM}: ${comparaveis.length}`);

// Extinção consistente (S nos dois extremos), chave órgão||cargo
const A = ler(INI), B = ler(FIM);
const flag = rows => { const m = new Map(); for (const r of rows) { const k = `${Number(r.ORGAO)}||${Number(r.CARGO)}`; if (!m.has(k)) m.set(k, String(r.CARGO_EM_EXTINCAO ?? 'NAN').trim().toUpperCase()); } return m; };
const fA = flag(A), fB = flag(B);
const chaves = new Set([...fA.keys(), ...fB.keys()]);
const consist = new Set([...chaves].filter(k => fA.get(k) === 'S' && fB.get(k) === 'S'));
const mudou = [...chaves].filter(k => fA.has(k) && fB.has(k) && fA.get(k) !== fB.get(k)).length;
console.log(`chaves ${chaves.size}, extinção consistente ${consist.size}, mudaram S/N ${mudou}`);

// Ocupação em extinção consistente nos extremos
const somaOcup = (rows, filtro) => rows.reduce((s, r) => s + (filtro(r) ? +r.OCUPADA || 0 : 0), 0);
for (const [c, rows] of [[INI, A], [FIM, B]]) {
  const t = somaOcup(rows, () => true), e = somaOcup(rows, r => consist.has(`${Number(r.ORGAO)}||${Number(r.CARGO)}`));
  console.log(`${c} ocupada ${t}, em extinção consistente ${e} (${(100 * e / t).toFixed(2)}%)`);
}

// Perda bruta cargo a cargo dentro de cada plano (célula 15)
const cw = new Map();
for (const [c, rows] of [[INI, A], [FIM, B]]) for (const r of rows) {
  const p = norm(r.PLANO_CARREIRA); if (!p) continue;
  const k = `${p}##${Number(r.ORGAO)}||${Number(r.CARGO)}`;
  const o = cw.get(k) || { p, chave: `${Number(r.ORGAO)}||${Number(r.CARGO)}`, ini: 0, fim: 0 };
  if (c === INI) o.ini += +r.OCUPADA || 0; else o.fim += +r.OCUPADA || 0;
  cw.set(k, o);
}
const porPlano = new Map();
for (const o of cw.values()) {
  const perda = Math.max(0, o.ini - o.fim);
  const pp = porPlano.get(o.p) || { perda: 0, perdaExt: 0 };
  pp.perda += perda; if (consist.has(o.chave)) pp.perdaExt += perda;
  porPlano.set(o.p, pp);
}
const comPerda = [...porPlano].filter(([, o]) => o.perda > 0);
const n50 = comPerda.filter(([, o]) => o.perdaExt / o.perda >= 0.5).length;
console.log(`planos com perda bruta ${comPerda.length}; >=50% em extinção consistente ${n50} (${(100 * n50 / comPerda.length).toFixed(2)}%)`);
const perdaTot = comPerda.reduce((s, [, o]) => s + o.perda, 0), perdaExt = comPerda.reduce((s, [, o]) => s + o.perdaExt, 0);
console.log(`perda bruta total ${perdaTot}, em extinção consistente ${perdaExt} (${(100 * perdaExt / perdaTot).toFixed(2)}%)`);

// Camadas por plano nos extremos
const camadas = rows => { const m = new Map(); for (const r of rows) { const p = norm(r.PLANO_CARREIRA) || '(SEM PLANO)'; const o = m.get(p) || { ap: 0, di: 0, oc: 0 }; o.ap += +r.APROVADA || 0; o.di += +r.DISTRIBUIDA || 0; o.oc += +r.OCUPADA || 0; m.set(p, o); } return m; };
const cA = camadas(A), cB = camadas(B);
const lin = [];
for (const p of new Set([...cA.keys(), ...cB.keys()])) {
  const x = cA.get(p) || { ap: 0, di: 0, oc: 0 }, y = cB.get(p) || { ap: 0, di: 0, oc: 0 };
  lin.push({ p, dAND: (y.ap - y.di) - (x.ap - x.di), dDNO: (y.di - y.oc) - (x.di - x.oc), dOC: y.oc - x.oc, dVAGA: (y.ap - y.oc) - (x.ap - x.oc), comparavel: comparaveis.includes(p) });
}
const comp = lin.filter(o => o.comparavel);
const opostos = comp.filter(o => o.dAND > 0 && o.dDNO < 0).length;
console.log(`planos comparáveis com AND subindo e DNO caindo: ${opostos} de ${comp.length}`);
const cols = ['p', 'dAND', 'dDNO', 'dOC', 'dVAGA', 'comparavel'];
fs.writeFileSync(`outputs/camadas_por_plano_${INI}_${FIM}.csv`, [cols.join(';'), ...lin.sort((a, b) => b.dAND - a.dAND).map(o => cols.map(k => o[k]).join(';'))].join('\n'));
console.log('\nmaiores contribuições ao aumento de aprovadas e não distribuídas:');
for (const o of lin.slice(0, 8)) console.log(o.dAND, o.dDNO, o.dOC, o.p.slice(0, 90));
console.log('\nmaiores quedas de distribuídas e não ocupadas:');
for (const o of [...lin].sort((a, b) => a.dDNO - b.dDNO).slice(0, 8)) console.log(o.dAND, o.dDNO, o.dOC, o.p.slice(0, 90));

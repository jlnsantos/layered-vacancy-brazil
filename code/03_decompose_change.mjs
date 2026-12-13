// Decomposes the change between two reference months by organization, career plan and position code.
// Usage: node code/03_decompose_change.mjs 202503 202504 [indicator=APROVADA] [n=15]
import fs from 'node:fs';
const [a, b, ind = 'APROVADA', nTop = '15'] = process.argv.slice(2);
const ler = c => fs.readFileSync(`data/panel/${c}.jsonl`, 'utf8').split('\n').filter(Boolean).map(JSON.parse);
const A = ler(a), B = ler(b);
function agrega(rows, chave) {
  const m = new Map();
  for (const r of rows) {
    const k = chave(r);
    const o = m.get(k) || { APROVADA: 0, DISTRIBUIDA: 0, OCUPADA: 0 };
    o.APROVADA += +r.APROVADA || 0; o.DISTRIBUIDA += +r.DISTRIBUIDA || 0; o.OCUPADA += +r.OCUPADA || 0;
    m.set(k, o);
  }
  return m;
}
const chaves = {
  orgao: r => `${r.ORGAO} ${r.SIGLA_ORGAO || r.NOME_ORGAO}`,
  carreira: r => (r.PLANO_CARREIRA || '(sem plano)').trim(),
  cargo: r => `${r.CARGO} ${r.NOME_CARGO} | ${(r.PLANO_CARREIRA || '').slice(0, 50)}`,
};
for (const [nome, f] of Object.entries(chaves)) {
  const mA = agrega(A, f), mB = agrega(B, f);
  const ks = new Set([...mA.keys(), ...mB.keys()]);
  const z = { APROVADA: 0, DISTRIBUIDA: 0, OCUPADA: 0 };
  const d = [...ks].map(k => {
    const x = mA.get(k) || z, y = mB.get(k) || z;
    return { k, dA: y.APROVADA - x.APROVADA, dD: y.DISTRIBUIDA - x.DISTRIBUIDA, dO: y.OCUPADA - x.OCUPADA, novo: !mA.has(k), sumiu: !mB.has(k) };
  });
  const campo = { APROVADA: 'dA', DISTRIBUIDA: 'dD', OCUPADA: 'dO' }[ind];
  d.sort((p, q) => Math.abs(q[campo]) - Math.abs(p[campo]));
  const tot = d.reduce((s, o) => s + o[campo], 0);
  console.log(`\n== ${a} -> ${b} por ${nome} | ${ind} total ${tot}`);
  for (const o of d.slice(0, +nTop)) console.log(`${String(o.dA).padStart(7)} ${String(o.dD).padStart(7)} ${String(o.dO).padStart(7)} ${o.novo ? 'NOVO ' : ''}${o.sumiu ? 'SUMIU ' : ''}${o.k}`);
}

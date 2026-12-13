// Monthly series of the layers for career plans whose name contains the given text (Table 3 episodes).
// Usage: node code/05_plan_series.mjs "TRIBUTARIA E ADUANEIRA" [--saltos]
import fs from 'node:fs';
const [alvo, opt] = process.argv.slice(2);
const norm = x => String(x ?? '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
const comps = fs.readdirSync('data/panel').filter(f => /^\d{6}\.jsonl$/.test(f)).map(f => f.slice(0, 6)).sort();
let ant = null;
for (const c of comps) {
  const o = { ap: 0, di: 0, oc: 0 };
  for (const l of fs.readFileSync(`data/panel/${c}.jsonl`, 'utf8').split('\n')) {
    if (!l) continue; const r = JSON.parse(l);
    if (!norm(r.PLANO_CARREIRA).includes(alvo)) continue;
    o.ap += +r.APROVADA || 0; o.di += +r.DISTRIBUIDA || 0; o.oc += +r.OCUPADA || 0;
  }
  const s = `${c} AP ${o.ap} DI ${o.di} OC ${o.oc} AND ${o.ap - o.di} DNO ${o.di - o.oc}`;
  if (opt !== '--saltos' || !ant || Math.abs((o.di - o.oc) - (ant.di - ant.oc)) > 500 || Math.abs((o.ap - o.di) - (ant.ap - ant.di)) > 500) console.log(s);
  ant = o;
}

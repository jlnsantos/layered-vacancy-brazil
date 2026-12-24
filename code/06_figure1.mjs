// Figure 1: official vacancy and its two layers, month by month, drawn as SVG from outputs/serie_mensal.csv.
// Usage: node code/06_figure1.mjs outputs/figure1.svg
import fs from 'node:fs';

const saida = process.argv[2] || 'outputs/figura1.svg';
const L = fs.readFileSync('outputs/serie_mensal.csv', 'utf8').trim().split('\n');
const h = L[0].split(';');
const col = n => h.indexOf(n);
const dados = L.slice(1).map(l => l.split(';')).map(r => ({
  c: r[0], VAGA: +r[col('VAGA')], AND: +r[col('APROV_NAO_DISTR')], ANF: +r[col('DISTR_NAO_OCUP')],
}));

// eixo de meses contínuo de 202108 a 202611, com lacunas nos meses ausentes
const meses = [];
for (let a = 2021, m = 8; a < 2026 || (a === 2026 && m <= 11); m++) {
  if (m > 12) { m = 1; a++; }
  if (a === 2026 && m > 11) break;
  meses.push(`${a}${String(m).padStart(2, '0')}`);
}
const porMes = new Map(dados.map(d => [d.c, d]));

const W = 1600, H = 900, ml = 150, mr = 360, mt = 60, mb = 120;
const pw = W - ml - mr, ph = H - mt - mb;
const ymax = 300000;
const x = i => ml + (i / (meses.length - 1)) * pw;
const y = v => mt + ph - (v / ymax) * ph;

const series = [
  { k: 'VAGA', nome: 'Official vacancy', cor: '#3d3d3d', dash: '' },
  { k: 'AND', nome: 'Approved but not allocated', cor: '#257de0', dash: '' },
  { k: 'ANF', nome: 'Allocated but unfilled', cor: '#f47230', dash: '14 8' },
];

const fonte = 'font-family="Arial, Helvetica, sans-serif"';
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
svg += `<rect width="${W}" height="${H}" fill="#ffffff"/>`;

// grade e eixo y
for (let v = 0; v <= ymax; v += 50000) {
  svg += `<line x1="${ml}" x2="${ml + pw}" y1="${y(v)}" y2="${y(v)}" stroke="#e3e3e3" stroke-width="1.5"/>`;
  svg += `<text x="${ml - 16}" y="${y(v) + 9}" text-anchor="end" font-size="26" fill="#555" ${fonte}>${(v / 1000).toFixed(0)}</text>`;
}
svg += `<text transform="translate(44 ${mt + ph / 2}) rotate(-90)" text-anchor="middle" font-size="26" fill="#333" ${fonte}>Positions (thousands)</text>`;

// eixo x, rótulo em cada janeiro e no primeiro e último mês
meses.forEach((c, i) => {
  const jan = c.endsWith('01');
  if ((jan && i > 6) || i === 0 || i === meses.length - 1) {
    svg += `<line x1="${x(i)}" x2="${x(i)}" y1="${mt + ph}" y2="${mt + ph + 10}" stroke="#777" stroke-width="1.5"/>`;
    const mesNome = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+c.slice(4) - 1];
    svg += `<text x="${x(i)}" y="${mt + ph + 44}" text-anchor="middle" font-size="26" fill="#555" ${fonte}>${mesNome} ${c.slice(0, 4)}</text>`;
  }
});
svg += `<line x1="${ml}" x2="${ml + pw}" y1="${mt + ph}" y2="${mt + ph}" stroke="#777" stroke-width="2"/>`;

// faixa2025: recodificação de abril e maio de 2025
{ const a = x(meses.indexOf('202504')) - pw / 126, b = x(meses.indexOf('202505')) + pw / 126;
  svg += `<rect x="${a}" y="${mt}" width="${b - a}" height="${ph}" fill="#ececec"/><text x="${a - 12}" y="${mt + 26}" text-anchor="end" font-size="24" fill="#333" ${fonte}>Apparent recoding, Apr and May 2025</text>`; }

// linhas, quebradas nos meses ausentes
for (const s of series) {
  let d = '', aberto = false;
  meses.forEach((c, i) => {
    const p = porMes.get(c);
    if (!p) { aberto = false; return; }
    d += `${aberto ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p[s.k]).toFixed(1)} `;
    aberto = true;
  });
  svg += `<path d="${d}" fill="none" stroke="${s.cor}" stroke-width="4" stroke-dasharray="${s.dash}" stroke-linejoin="round"/>`;
  // rótulo direto no fim
  const ult = porMes.get(meses[meses.length - 1]);
  svg += `<text x="${ml + pw + 18}" y="${y(ult[s.k]) + 9}" font-size="25" fill="#222" ${fonte}>${s.nome}</text>`;
}

// marcas dos meses ausentes
meses.forEach((c, i) => {
  if (!porMes.has(c)) {
    svg += `<line x1="${x(i)}" x2="${x(i)}" y1="${mt}" y2="${mt + ph}" stroke="#9c9c9c" stroke-width="1.5" stroke-dasharray="4 6"/>`;
  }
});
if (meses.some(c => !porMes.has(c))) svg += `<text x="${ml}" y="${H - 22}" font-size="24" fill="#555" ${fonte}>Dotted vertical lines mark months without a file.</text>`;
svg += '</svg>';

fs.writeFileSync(saida, svg);
console.log('gravado', saida, 'meses', meses.length, 'com dado', dados.length);

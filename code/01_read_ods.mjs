// Reads the monthly OpenDocument files of "Cargos Vagos e Vacâncias" (SGP/MGI) and writes, for each
// reference month, the detailed organization by position sheet as JSON Lines, plus a schema record per file
// (file name, SHA-256, sheets, header, record count) in data/panel/_esquema.json.
// Usage: node code/01_read_ods.mjs data/panel <file1.ods> <file2.ods> ...
// Source files are not modified. Only content.xml is extracted, to a temporary folder.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const [outDir, ...files] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const TAR = process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : 'bsdtar';

const ent = s => s
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/&amp;/g, '&');

function cellValue(attrs, inner) {
  const t = /office:value-type="([^"]+)"/.exec(attrs);
  if (t && (t[1] === 'float' || t[1] === 'percentage' || t[1] === 'currency')) {
    const v = /office:value="([^"]+)"/.exec(attrs);
    if (v) return Number(v[1]);
  }
  if (!inner) return null;
  const parts = [];
  const re = /<text:p[^>]*>([\s\S]*?)<\/text:p>/g;
  let m;
  while ((m = re.exec(inner))) parts.push(m[1].replace(/<text:s[^>]*\/>/g, ' ').replace(/<[^>]+>/g, ''));
  const s = ent(parts.join('\n')).trim();
  return s === '' ? null : s;
}

function parseTables(xml) {
  const tables = [];
  const reT = /<table:table [^>]*table:name="([^"]*)"[^>]*>([\s\S]*?)<\/table:table>/g;
  let mt;
  while ((mt = reT.exec(xml))) {
    const name = ent(mt[1]);
    const body = mt[2];
    const rows = [];
    const reR = /<table:table-row([^>]*?)(\/>|>([\s\S]*?)<\/table:table-row>)/g;
    let mr;
    while ((mr = reR.exec(body))) {
      const rowRep = +((/table:number-rows-repeated="(\d+)"/.exec(mr[1]) || [])[1] || 1);
      const inner = mr[3] || '';
      const cells = [];
      const reC = /<table:(?:covered-)?table-cell([^>]*?)(\/>|>([\s\S]*?)<\/table:(?:covered-)?table-cell>)/g;
      let mc;
      while ((mc = reC.exec(inner))) {
        const rep = +((/table:number-columns-repeated="(\d+)"/.exec(mc[1]) || [])[1] || 1);
        const v = cellValue(mc[1], mc[3]);
        for (let k = 0; k < Math.min(rep, 64); k++) cells.push(v);
      }
      while (cells.length && cells[cells.length - 1] === null) cells.pop();
      if (cells.length === 0) continue; // linhas vazias (inclusive as repetidas de preenchimento)
      for (let k = 0; k < Math.min(rowRep, 1); k++) rows.push(cells);
    }
    tables.push({ name, rows });
  }
  return tables;
}

const esquema = [];
for (const f of files) {
  const comp = (/(20\d{4})/.exec(path.basename(f)) || [])[1];
  const sha = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ods-'));
  execFileSync(TAR, ['-xf', f, '-C', tmp, 'content.xml']);
  const xml = fs.readFileSync(path.join(tmp, 'content.xml'), 'utf8');
  fs.rmSync(tmp, { recursive: true, force: true });
  const tables = parseTables(xml);
  // A aba detalhada é a que tem coluna de cargo; identificar pelo cabeçalho, não pelo nome.
  const det = tables.find(t => t.rows[0] && t.rows[0].some(c => typeof c === 'string' && /^CARGO$|NOME_CARGO/i.test(c)));
  const info = { competencia: comp, arquivo: path.basename(f), sha256: sha,
    abas: tables.map(t => ({ nome: t.name, linhas: t.rows.length - 1, colunas: t.rows[0] ? t.rows[0].length : 0 })) };
  if (!det) { info.erro = 'aba detalhada não encontrada'; esquema.push(info); console.log(comp, 'ERRO', JSON.stringify(info.abas)); continue; }
  const head = det.rows[0].map(c => String(c).trim().toUpperCase());
  info.aba_detalhada = det.name; info.cabecalho = head;
  const out = fs.createWriteStream(path.join(outDir, `${comp}.jsonl`));
  let n = 0;
  for (const r of det.rows.slice(1)) {
    const o = {};
    head.forEach((h, i) => { o[h] = r[i] === undefined ? null : r[i]; });
    out.write(JSON.stringify(o) + '\n'); n++;
  }
  out.end();
  info.registros = n;
  esquema.push(info);
  console.log(comp, 'OK', n, 'registros |', det.name, '|', head.length, 'colunas');
}
fs.writeFileSync(path.join(outDir, '_esquema.json'), JSON.stringify(esquema, null, 1));

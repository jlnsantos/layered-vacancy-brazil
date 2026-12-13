// Reads the monthly files published as Excel workbooks (June and December 2024) and writes the same
// JSON Lines and schema record as 01_read_ods.mjs, so that they enter the series without separate treatment.
// Usage: node code/01b_read_xlsx.mjs data/panel_xlsx <file1.xlsx> <file2.xlsx>
// (then copy the .jsonl files to data/panel and append the schema records to data/panel/_esquema.json).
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
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/&amp;/g, '&');

const colIndex = ref => {
  const letters = /^([A-Z]+)/.exec(ref)[1];
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

const esquema = [];
for (const f of files) {
  const comp = (/(20\d{4})/.exec(path.basename(f)) || [])[1];
  const sha = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'xlsx-'));
  execFileSync(TAR, ['-xf', f, '-C', tmp]);
  const rd = p => fs.existsSync(path.join(tmp, p)) ? fs.readFileSync(path.join(tmp, p), 'utf8') : '';
  const shared = [];
  for (const m of rd('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)) {
    shared.push(ent([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join('')));
  }
  const rels = new Map([...rd('xl/_rels/workbook.xml.rels').matchAll(/<Relationship [^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map(m => [m[1], m[2]]));
  const sheets = [...rd('xl/workbook.xml').matchAll(/<sheet [^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g)]
    .map(m => ({ name: ent(m[1]), file: 'xl/' + rels.get(m[2]).replace(/^\/?xl\//, '') }));
  const tables = sheets.map(s => {
    const xml = rd(s.file);
    const rows = [];
    for (const mr of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells = [];
      for (const mc of mr[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = (/r="([A-Z]+\d+)"/.exec(mc[1]) || [])[1];
        const t = (/t="([^"]+)"/.exec(mc[1]) || [])[1];
        const inner = mc[2] || '';
        let v = null;
        if (t === 's') v = shared[+(/<v>([^<]*)<\/v>/.exec(inner) || [])[1]] ?? null;
        else if (t === 'inlineStr') v = ent([...inner.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join(''));
        else if (t === 'str') v = ent((/<v>([^<]*)<\/v>/.exec(inner) || [])[1] ?? '');
        else { const x = (/<v>([^<]*)<\/v>/.exec(inner) || [])[1]; v = x === undefined ? null : Number(x); }
        if (typeof v === 'string') { v = v.trim(); if (v === '') v = null; }
        if (ref) cells[colIndex(ref)] = v; else cells.push(v);
      }
      for (let i = 0; i < cells.length; i++) if (cells[i] === undefined) cells[i] = null;
      while (cells.length && cells[cells.length - 1] === null) cells.pop();
      if (cells.length) rows.push(cells);
    }
    return { name: s.name, rows };
  });
  fs.rmSync(tmp, { recursive: true, force: true });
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

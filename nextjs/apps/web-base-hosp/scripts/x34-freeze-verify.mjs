#!/usr/bin/env node
/**
 * dot-3002 review173 slice3: verify freeze THAT cho X-34.
 * Read-only tuyet doi: khong ghi/xoa/doi ten file, khong fetch.
 * Manifest cu chi hash canonical metadata (file|cls|mode|refs);
 * script nay bo sung hash noi dung that: sha256 tung file entry
 * trong 153 entry + sha256 sau cua tung literal ref target
 * (file: bytes; thu muc: danh sach tuong doi + hash tung file),
 * doi chieu inventory suy lai tu filesystem/git voi manifest
 * (drift), va kiem literal ref con ton tai trong cay Web goc.
 * Ten cay Web viet tach chuoi de script khong tu thanh entry
 * freeze/historical moi. Khong sua dry-run chinh; script nay
 * doc lap, chay: node scripts/x34-freeze-verify.mjs --check
 * [--json]. Exit 1 khi drift/missing/hash lech.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(scriptDir, '..', '..', '..', '..');
const NEEDLE = 'HOSP' + '.Web';
const WEB = `Newtouch.HIS.Base/Newtouch.HIS.Base.${NEEDLE}/`;
const MANIFEST_PATH =
  'nextjs/apps/web-base-hosp/docs/x34-freeze-manifest.json';

// So chot tai base V2.2 56b6f4ed8 (vong 173), regen dot-3007
// vong 174 tai 6dac41850: dot-3003 (merge r173) la entry
// parity-read indirect thu 154 (doc csproj Web that), manifest
// 153 lech that nen regen 154/19/115, parity-read 135. Content/ref hash
// doi khi bat ky file entry hay ref target nao doi noi dung —
// do la muc dich freeze: doi thi phai regen manifest + cap nhat
// so chot o day cung luc, khong sua rieng mot noi cho khop.
const EXPECTED = {
  base: '986cb168e',
  entries: 154,
  parityRead: 135,
  commentOnly: 19,
  parityBaseHosp: 96,
  parityBaseWeb: 37,
  parityPds: 2,
  entriesBaseHosp: 115,
  direct: 13,
  indirect: 122,
  parityNoLiteralRefs: 46,
  refOccurrences: 184,
  refSubpaths: 78,
  literalRefs: 71,
  templateRefs: 7,
  templateWithPrefix: 4,
  templatePrefixless: 3,
  entryBytes: 1289687,
  manifestSha256:
    '6a179ddb5577de67412c61f82d67ac80e7edee135d83c427c4fcaf9d9fcd9659',
  contentSha256:
    'f7434bf7b1465a319db5417833837f857dae7ec3bd3e97d96496b0b609399a85',
  refTargetSha256:
    'b4485fe5644912f8d7259c6c9a6284b575fd2784c17b8e4d3b081639042ece49',
};

const TEXT_EXT =
  /\.(ts|tsx|js|mjs|cs|csproj|sln|json|md|sh|yml|yaml|conf|py|css|cshtml|txt)$/;

function sha256(data) {
  return createHash('sha256').update(data).digest('hex');
}

function trackedFiles() {
  return execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard'],
    { cwd: repoRoot, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
  )
    .split('\n')
    .filter(Boolean);
}

/** Suy lai freeze entries tu filesystem, cung luat phan loai
 *  voi dry-run chinh (chi doc, khong import/sua dry-run). */
function deriveEntries(files) {
  const entries = [];
  const quotedRe = new RegExp(`['"\`][^'"\`]*${NEEDLE.replace('.', '\\.')}`);
  const refRe = new RegExp(`${NEEDLE.replace('.', '\\.')}/([A-Za-z0-9_./\${}-]+)`, 'g');
  for (const f of files) {
    if (f.startsWith(WEB) || !TEXT_EXT.test(f)) continue;
    const testApp = f.match(/^nextjs\/apps\/([^/]+)\/tests\//)?.[1];
    if (!testApp) continue;
    let src;
    try {
      src = readFileSync(join(repoRoot, f), 'utf8');
    } catch {
      continue;
    }
    if (!src.includes(NEEDLE)) continue;
    const codeLines = src
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.includes(NEEDLE) && !/^(\*|\/\/)/.test(l));
    const quoted = codeLines.filter((l) => quotedRe.test(l));
    const refs = [
      ...new Set(
        quoted.flatMap((l) =>
          [...l.matchAll(refRe)].map((m) => m[1].replace(/[.,;]+$/, '')),
        ),
      ),
    ].sort();
    const direct = quoted.some((l) =>
      /readFileSync|readRepo|existsSync|readdirSync|statSync|\bread\(/.test(l),
    );
    entries.push({
      app: testApp,
      file: f,
      cls: quoted.length ? 'parity-read' : 'comment-only',
      mode: quoted.length ? (direct ? 'direct' : 'indirect') : 'none',
      refs,
    });
  }
  return entries.sort((a, b) => a.file.localeCompare(b.file));
}

function dirDeepHash(absDir) {
  const inner = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else inner.push(`${relative(absDir, p)}|${sha256(readFileSync(p))}`);
    }
  };
  walk(absDir);
  inner.sort();
  return { files: inner.length, hash: sha256(inner.join('\n')) };
}

export function verifyFreeze() {
  const manifest = JSON.parse(
    readFileSync(join(repoRoot, MANIFEST_PATH), 'utf8'),
  );
  const entries = [...manifest.entries].sort((a, b) =>
    a.file.localeCompare(b.file),
  );
  const parity = entries.filter((e) => e.cls === 'parity-read');
  const allRefs = [...new Set(entries.flatMap((e) => e.refs))].sort();
  const literalRefs = allRefs.filter((r) => !r.includes('$'));
  const templateRefs = allRefs.filter((r) => r.includes('$'));

  // Hash canonical metadata nhu manifest goc.
  const canonical = entries
    .map((e) => `${e.file}|${e.cls}|${e.mode}|${e.refs.join(',')}`)
    .join('\n');
  const manifestSha256 = sha256(canonical);

  // Hash noi dung that cua 154 file entry tren dia (dot-3007).
  const missingEntryFiles = [];
  let entryBytes = 0;
  const contentLines = [];
  for (const e of entries) {
    const abs = join(repoRoot, e.file);
    if (!existsSync(abs)) {
      missingEntryFiles.push(e.file);
      continue;
    }
    const bytes = readFileSync(abs);
    entryBytes += bytes.length;
    contentLines.push(`${e.file}|${sha256(bytes)}`);
  }
  const contentSha256 = sha256(contentLines.join('\n'));

  // Literal ref target con ton tai + hash sau; template ref chi
  // kiem duoc prefix tinh (3 ref khong prefix la residual trung
  // thuc: duong dan dung luc chay, khong kiem tinh duoc).
  const missingLiteralRefs = [];
  const refLines = [];
  let literalDirRefs = 0;
  let literalDirFiles = 0;
  for (const r of literalRefs) {
    const abs = join(repoRoot, WEB + r.replace(/\/$/, ''));
    if (!existsSync(abs)) {
      missingLiteralRefs.push(r);
      continue;
    }
    if (statSync(abs).isDirectory()) {
      const deep = dirDeepHash(abs);
      literalDirRefs += 1;
      literalDirFiles += deep.files;
      refLines.push(`${r}|dir|${deep.hash}`);
    } else {
      refLines.push(`${r}|file|${sha256(readFileSync(abs))}`);
    }
  }
  const refTargetSha256 = sha256(refLines.join('\n'));
  const templateWithPrefix = templateRefs.filter((r) =>
    r.split('${')[0].length > 0,
  );
  const missingTemplatePrefixes = templateWithPrefix.filter(
    (r) =>
      !existsSync(join(repoRoot, WEB + r.split('${')[0].replace(/\/$/, ''))),
  );

  // Drift: inventory suy lai tu filesystem vs manifest.
  const derived = deriveEntries(trackedFiles());
  const drift = [];
  if (JSON.stringify(derived) !== JSON.stringify(entries)) {
    const derivedByFile = new Map(derived.map((e) => [e.file, e]));
    const manifestByFile = new Map(entries.map((e) => [e.file, e]));
    for (const f of manifestByFile.keys()) {
      if (!derivedByFile.has(f)) drift.push(`manifest-only: ${f}`);
      else if (
        JSON.stringify(derivedByFile.get(f)) !==
        JSON.stringify(manifestByFile.get(f))
      ) {
        drift.push(`entry-diff: ${f}`);
      }
    }
    for (const f of derivedByFile.keys()) {
      if (!manifestByFile.has(f)) drift.push(`filesystem-only: ${f}`);
    }
  }

  const result = {
    base: manifest.base,
    entries: entries.length,
    uniqueEntries: new Set(entries.map((e) => e.file)).size,
    sorted:
      JSON.stringify(entries.map((e) => e.file)) ===
      JSON.stringify(manifest.entries.map((e) => e.file)),
    parityRead: parity.length,
    commentOnly: entries.length - parity.length,
    parityBaseHosp: parity.filter((e) => e.app === 'web-base-hosp').length,
    parityBaseWeb: parity.filter((e) => e.app === 'web-base-web').length,
    parityPds: parity.filter((e) => e.app === 'web-pds').length,
    entriesBaseHosp: entries.filter((e) => e.app === 'web-base-hosp')
      .length,
    direct: parity.filter((e) => e.mode === 'direct').length,
    indirect: parity.filter((e) => e.mode === 'indirect').length,
    parityNoLiteralRefs: parity.filter((e) => e.refs.length === 0).length,
    refOccurrences: entries.reduce((s, e) => s + e.refs.length, 0),
    refSubpaths: allRefs.length,
    literalRefs: literalRefs.length,
    templateRefs: templateRefs.length,
    templateWithPrefix: templateWithPrefix.length,
    templatePrefixless: templateRefs.length - templateWithPrefix.length,
    literalDirRefs,
    literalDirFiles,
    entryBytes,
    manifestSha256,
    manifestSha256Field: manifest.sha256,
    contentSha256,
    refTargetSha256,
    missingEntryFiles,
    missingLiteralRefs,
    missingTemplatePrefixes,
    drift,
  };

  const failures = [];
  for (const [key, expected] of Object.entries(EXPECTED)) {
    if (result[key] !== expected) {
      failures.push(`${key}: expected ${expected}, got ${result[key]}`);
    }
  }
  if (result.manifestSha256Field !== result.manifestSha256) {
    failures.push('manifest.sha256 field lech canonical tinh lai');
  }
  if (!result.sorted) failures.push('manifest entries chua sort theo file');
  if (result.uniqueEntries !== result.entries) {
    failures.push('manifest entries trung file');
  }
  if (missingEntryFiles.length) {
    failures.push(`entry file mat: ${missingEntryFiles.join(', ')}`);
  }
  if (missingLiteralRefs.length) {
    failures.push(`literal ref mat: ${missingLiteralRefs.join(', ')}`);
  }
  if (missingTemplatePrefixes.length) {
    failures.push(
      `template prefix mat: ${missingTemplatePrefixes.join(', ')}`,
    );
  }
  if (drift.length) failures.push(`drift: ${drift.join('; ')}`);
  result.failures = failures;
  result.ok = failures.length === 0;
  return result;
}

const log = (line) => process.stdout.write(`${line}\n`);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = verifyFreeze();
  if (process.argv.includes('--json')) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } else {
    log(
      `FREEZE-VERIFY ${result.entries} entry = parity-read ${result.parityRead} ` +
        `(base-hosp ${result.parityBaseHosp}/base-web ${result.parityBaseWeb}/pds ${result.parityPds}; ` +
        `direct ${result.direct}/indirect ${result.indirect}) + comment-only ${result.commentOnly}`,
    );
    log(
      `refs ${result.refOccurrences} luot/${result.refSubpaths} subpath ` +
        `(literal ${result.literalRefs} missing ${result.missingLiteralRefs.length}, ` +
        `template ${result.templateRefs} prefix-ok ${result.templateWithPrefix - result.missingTemplatePrefixes.length}/${result.templateWithPrefix}, ` +
        `prefixless ${result.templatePrefixless} residual)`,
    );
    log(`manifest sha256  ${result.manifestSha256}`);
    log(`content sha256   ${result.contentSha256} (${result.entryBytes} byte)`);
    log(`ref-target sha256 ${result.refTargetSha256}`);
    log(
      `drift ${result.drift.length}, missing entry ${result.missingEntryFiles.length}, ` +
        `ok=${result.ok}`,
    );
    for (const f of result.failures) log(`FAIL ${f}`);
  }
  if (process.argv.includes('--check') && !result.ok) process.exit(1);
}

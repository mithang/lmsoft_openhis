#!/usr/bin/env node
/**
 * dot-3002 review173 slice3: verify freeze THAT cho X-34.
 * Read-only tuyet doi: khong ghi/xoa/doi ten file, khong fetch.
 * Manifest cu chi hash canonical metadata (file|cls|mode|refs);
 * script nay bo sung hash noi dung that: sha256 tung file entry
 * trong 115 entry + sha256 sau cua tung literal ref target
 * (file: bytes; thu muc: danh sach tuong doi + hash tung file),
 * doi chieu inventory suy lai tu filesystem/git voi manifest
 * (drift), va kiem literal ref con ton tai trong cay Web goc.
 * dot-3017 hau-xoa: union r174 manifest 115 sau freeze snapshot dot-3016 (parity base-hosp 0, con 39 base-web/pds); union dot-3017 hau-xoa;
 * cay Web absent thi manifest la archive tu-khop = PASS
 * (khong doi literal ref/content hash cua test da freeze
 * rewrite), truoc xoa van verify day du nhu cu.
 * dot-3021 slice1 hau-xoa (base 3345d69db): freeze 39
 * base-web/pds sang snapshot xong — hau-xoa khong con
 * bo qua drift mu: derived parity-read phai ve 0 va moi
 * literal ref archive phai ton tai trong snapshot
 * fixtures/x34-web-snapshot, thieu la FAIL. Manifest
 * 115 giu lam archive lich su, drift archive-vs-derived
 * chi bao cao, khong FAIL.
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
const SNAPSHOT =
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/';

// So chot regen dot-3016 (base 2cd7ce9de): 96 parity-read
// base-hosp + count-inventory da freeze sang snapshot fixture
// fixtures/x34-web-snapshot, parity base-hosp con 0; manifest
// 115 = 39 parity-read (base-web 37 + pds 2) + 76 comment-only. Content/ref hash
// doi khi bat ky file entry hay ref target nao doi noi dung —
// do la muc dich freeze: doi thi phai regen manifest + cap nhat
// so chot o day cung luc, khong sua rieng mot noi cho khop.
const EXPECTED = {
  base: '986cb168e',
  entries: 115,
  parityRead: 39,
  commentOnly: 76,
  parityBaseHosp: 0,
  parityBaseWeb: 37,
  parityPds: 2,
  entriesBaseHosp: 76,
  direct: 1,
  indirect: 38,
  parityNoLiteralRefs: 0,
  refOccurrences: 64,
  refSubpaths: 30,
  literalRefs: 29,
  templateRefs: 1,
  templateWithPrefix: 1,
  templatePrefixless: 0,
  entryBytes: 899998,
  manifestSha256:
    '2dbdc66e46ace2912a9a22aa16b45d52b541d61eff57fe0dc9d34e0b3a7ec73a',
  // dot-3021: 39 file freeze rewrite sang snapshot (+448
  // byte) nen content hash regen cung luc, khong sua rieng.
  contentSha256:
    '054a233aedb5e6729e3269b62a9e48513ed00a88c8a16ae2e229d39c6280fbd6',
  refTargetSha256:
    'f7536d437e6b7662cb8e2c3efb8c29bc819eba3a7c0613b1709ca6bba654b82c',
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

  // Hash noi dung that cua 115 file entry tren dia (dot-3007).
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
  // dot-3021: hau-xoa literal ref archive phai song trong
  // snapshot (noi 39 test da freeze doc), khong chi vang
  // mat o cay goc.
  const snapshotMissingLiteralRefs = literalRefs.filter(
    (r) => !existsSync(join(repoRoot, SNAPSHOT + r.replace(/\/$/, ''))),
  );
  const snapshotMissingTemplatePrefixes = templateWithPrefix.filter(
    (r) =>
      !existsSync(
        join(repoRoot, SNAPSHOT + r.split('${')[0].replace(/\/$/, '')),
      ),
  );

  // Drift: inventory suy lai tu filesystem vs manifest.
  const tracked = trackedFiles();
  const postDelete = !tracked.some((f) => f.startsWith(WEB));
  const derived = deriveEntries(tracked);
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
    snapshotMissingLiteralRefs,
    snapshotMissingTemplatePrefixes,
    derivedEntries: derived.length,
    derivedParityRead: derived.filter((e) => e.cls === 'parity-read')
      .length,
    derivedCommentOnly: derived.filter((e) => e.cls === 'comment-only')
      .length,
    drift,
    postDelete,
    state: postDelete ? 'post-delete' : 'pre-delete',
  };

  const failures = [];
  for (const [key, expected] of Object.entries(EXPECTED)) {
    // Hau-xoa: content/entryBytes/ref-target hash khong con
    // neo (test freeze rewrite + cay Web absent dung ky vong).
    if (
      postDelete &&
      ['entryBytes', 'contentSha256', 'refTargetSha256'].includes(key)
    ) {
      continue;
    }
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
  if (missingEntryFiles.length && !postDelete) {
    failures.push(`entry file mat: ${missingEntryFiles.join(', ')}`);
  }
  if (missingLiteralRefs.length && !postDelete) {
    failures.push(`literal ref mat: ${missingLiteralRefs.join(', ')}`);
  }
  if (missingTemplatePrefixes.length && !postDelete) {
    failures.push(
      `template prefix mat: ${missingTemplatePrefixes.join(', ')}`,
    );
  }
  if (drift.length && !postDelete) {
    failures.push(`drift: ${drift.join('; ')}`);
  }
  // dot-3021: hau-xoa freeze xong thi derived parity-read
  // ve 0 + ref archive song trong snapshot; con parity-read
  // doc cay da xoa la FAIL, khong PASS gia archive.
  if (postDelete && result.derivedParityRead !== 0) {
    failures.push(
      `derivedParityRead hau-xoa: expected 0, got ${result.derivedParityRead}`,
    );
  }
  if (postDelete && snapshotMissingLiteralRefs.length) {
    failures.push(
      `snapshot thieu literal ref: ${snapshotMissingLiteralRefs.join(', ')}`,
    );
  }
  if (postDelete && snapshotMissingTemplatePrefixes.length) {
    failures.push(
      `snapshot thieu template prefix: ${snapshotMissingTemplatePrefixes.join(', ')}`,
    );
  }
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
      `derived ${result.derivedEntries} entry = parity-read ${result.derivedParityRead} + comment-only ${result.derivedCommentOnly}; ` +
        `snapshot literal missing ${result.snapshotMissingLiteralRefs.length}, template prefix missing ${result.snapshotMissingTemplatePrefixes.length}`,
    );
    log(
      `state ${result.state}, drift archive-vs-derived ${result.drift.length}, missing entry ${result.missingEntryFiles.length}, ` +
        `ok=${result.ok}`,
    );
    for (const f of result.failures) log(`FAIL ${f}`);
  }
  if (process.argv.includes('--check') && !result.ok) process.exit(1);
}

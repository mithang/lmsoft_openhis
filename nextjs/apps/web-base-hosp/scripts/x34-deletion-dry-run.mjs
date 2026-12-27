#!/usr/bin/env node
/**
 * dot-2903 review160 slice4 X-34: dry-run inventory xóa Web MVC
 * Newtouch.HIS.Base.HOSP.Web (5233). CHỈ ĐỌC: git ls-files + đọc
 * file tracked, in phân loại DELETE/REPOINT/FREEZE/KEEP/HISTORICAL
 * + blocker. Không xóa/sửa/ghi file, không DB/login/mạng.
 *
 * Chạy: node scripts/x34-deletion-dry-run.mjs [--json] [--check]
 *       [--freeze] [--checklist]
 * --check: exit 1 nếu số đếm/hash lệch EXPECTED hoặc manifest
 * đóng băng docs/x34-freeze-manifest.json lệch inventory thật
 * (cập nhật docs/test-deploy-matrix.md + EXPECTED + manifest
 * cùng lúc, không sửa riêng script cho khớp). --freeze in
 * manifest 152 test (parity-read/comment-only) dạng JSON.
 * --checklist in checklist parent verify 461/461 trước xóa.
 * Mặc định exit 0 (dry-run). dot-2910 r161: đính chính r160 —
 * 152 test nhắc HOSP.Web nhưng chỉ 134 parity-read (path literal
 * trong code: direct 13 + indirect qua const/list/helper 121),
 * 18 comment-only không vỡ khi xóa.
 * Xóa thật chỉ parent làm khi ma trận 461/461 + parent verify
 * (luật 2026-12-22); script này không có chế độ xóa.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const WEB = 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/';
const API = 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/';
const INFRA = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/';
const BASEWEB = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Web/';
const NEEDLE = 'HOSP.Web';

/** Số chốt tại base V2.2 986cb168e + chính slice dot-2910. */
export const EXPECTED = {
  webFiles: 309,
  apiFiles: 38,
  infraFiles: 348,
  baseWebFiles: 138,
  freezeTestsBaseHosp: 113,
  freezeTestsBaseWeb: 37,
  freezeTestsPds: 2,
  freezeParityRead: 134,
  freezeParityBaseHosp: 95,
  freezeParityBaseWeb: 37,
  freezeParityPds: 2,
  freezeDirect: 13,
  freezeIndirect: 121,
  freezeCommentOnly: 18,
  freezeRefSubpaths: 78,
  freezeLiteralRefsMissing: 0,
  projectRefsToWeb: 0,
};

/** Hash canonical của manifest đóng băng (file|cls|mode|refs). */
export const FREEZE_MANIFEST_SHA256 =
  '04ec3a5e875bb8dad11041c0570c7523324660711175cc2def6f1b216a5018c6';
export const FREEZE_MANIFEST_PATH =
  'nextjs/apps/web-base-hosp/docs/x34-freeze-manifest.json';

/** Checklist parent verify trước lệnh xóa (chi tiết §r161). */
export const PARENT_CHECKLIST = [
  'ma trận review-100 hiệu dụng 461/461 PASS + 77 signed-off, parent tự verify từng mục PARTIAL cũ đã đóng bằng bằng chứng live, không đếm vòng hình thức',
  'live-check desktop+mobile sau login: chức năng/nghiệp vụ/giao diện/session idle không timeout, 0 POST ghi ngoài ZZFAKE đảo ngược được',
  'freeze xong: 134 test parity-read + count-inventory.mjs không còn đọc cây Web (fixture snapshot hoặc assert nguồn Next), thử vắng Web trong worktree parent: unit 3 app PASS, ENOENT=0; 18 comment-only giữ nguyên',
  'legacy route /Login/UALogin phía Next có mặt hoặc tile SSO đã đổi; URL production Next đã quyết',
  'repoint SSO SiteBaseHospWebHost + menu DB Sys_Application.Host/Sys_ShortcutMenu (backup + rollback SQL riêng) + web-sso tile + mobile dotNetPort',
  'xóa cây Web 309 file + 7 ref DELETE; giữ API 38/Infra 348/Base.Web 138/AppId newtouch.base.web/Next 3533',
  'verify hậu-xóa: dry-run --check số chốt mới, grep ref sống=0, build API + sln Base, API run probe, docker compose config không còn basehosp, Next targeted + /api/health',
  'ZZFAKE=0 trước production; rollback = revert commit xóa + khôi phục menu DB từ backup',
];

const DELETE_REFS = [
  ['Newtouch.HIS.Base/Newtouch.HIS.Base.sln', '{09F67705-2AE3-4ECD-9556-37E430771A7A}'],
  ['docker-compose.yml', 'basehosp:'],
  ['run-base-hosp.sh', '5233'],
  ['run-hosp-stg.sh', 'HOSP.Web'],
  ['setup.sh', '5233'],
  ['scripts/redesign/sync-assets.sh', 'HOSP.Web'],
  ['DOCKER-SETUP.md', 'basehosp'],
];
const REPOINT_REFS = [
  ['Newtouch.HIS.SSO/HIS.SSO/appsettings.json', 'SiteBaseHospWebHost'],
  ['nextjs/apps/web-sso/src/app/page.tsx', '127.0.0.1:5233'],
  ['nextjs/apps/mobile/src/features/base/module.ts', 'dotNetPort: 5233'],
  ['proxy/nginx.conf', 'Base HOSP 5233'],
];
const KEEP_REFS = [
  // AppId newtouch.base.web VẪN sống trong Next BFF (menu/notice/login)
  // — không gỡ đăng ký app/menu DB khi xóa Web.
  ['nextjs/apps/web-base-hosp/src/lib/env.ts', "'newtouch.base.web'"],
  ['nextjs/apps/web-base-hosp/src/app/api/thong-bao/route.ts', "'newtouch.base.web'"],
  ['Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Conf/BusinessConfig.cs', 'SiteBaseHospWebHost'],
  [API + 'Newtouch.HIS.Base.HOSP.API.csproj', 'Newtouch.HIS.Base.Infrastructure.csproj'],
  ['nextjs/apps/web-base-hosp/scripts/count-inventory.mjs', NEEDLE],
];

function trackedFiles(repoRoot) {
  // --others: file mới chưa commit (chính lock test slice này) vẫn đếm,
  // để dry-run trước commit khớp trạng thái sau commit/CI.
  return execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  })
    .split('\n')
    .filter(Boolean);
}

const TEXT_EXT = /\.(ts|tsx|js|mjs|cs|csproj|sln|json|md|sh|yml|yaml|conf|py|css|cshtml|txt)$/;

function freezeSummary(files, entries, read) {
  entries.sort((a, b) => a.file.localeCompare(b.file));
  const parity = entries.filter((e) => e.cls === 'parity-read');
  const allRefs = [...new Set(entries.flatMap((e) => e.refs))].sort();
  // Literal ref (file hoặc thư mục Views/Views/Staff) phải tồn
  // tại trong cây Web tracked; template ${...} không kiểm ở đây.
  const literalMissing = allRefs
    .filter((r) => !r.includes('$'))
    .filter((r) => {
      const target = WEB + r.replace(/\/$/, '');
      return !files.some((f) => f === target || f.startsWith(target + '/'));
    });
  const canonical = entries
    .map((e) => `${e.file}|${e.cls}|${e.mode}|${e.refs.join(',')}`)
    .join('\n');
  const manifestSha256 = createHash('sha256').update(canonical).digest('hex');
  let manifestMatches = false;
  try {
    const frozen = JSON.parse(read(FREEZE_MANIFEST_PATH));
    manifestMatches =
      JSON.stringify(frozen.entries) === JSON.stringify(entries) &&
      frozen.sha256 === manifestSha256;
  } catch {
    manifestMatches = false;
  }
  return {
    freezeParityRead: parity.length,
    freezeParityBaseHosp: parity.filter((e) => e.app === 'web-base-hosp').length,
    freezeParityBaseWeb: parity.filter((e) => e.app === 'web-base-web').length,
    freezeParityPds: parity.filter((e) => e.app === 'web-pds').length,
    freezeDirect: parity.filter((e) => e.mode === 'direct').length,
    freezeIndirect: parity.filter((e) => e.mode === 'indirect').length,
    freezeCommentOnly: entries.length - parity.length,
    freezeRefSubpaths: allRefs.length,
    freezeLiteralRefsMissing: literalMissing.length,
    freezeManifestSha256: manifestSha256,
    freezeManifestMatches: manifestMatches,
    freezeEntries: entries,
  };
}

export function collectInventory(repoRoot) {
  const files = trackedFiles(repoRoot);
  const read = (rel) => {
    try {
      return readFileSync(join(repoRoot, rel), 'utf8');
    } catch {
      return '';
    }
  };
  const under = (prefix) => files.filter((f) => f.startsWith(prefix)).length;

  // Test đọc trực tiếp file gốc HOSP.Web: xóa Web là các test này vỡ
  // (readRepo ENOENT) — phải đóng băng fixture/gỡ parity-read TRƯỚC.
  const freeze = { 'web-base-hosp': 0, 'web-base-web': 0, 'web-pds': 0, other: 0 };
  const freezeEntries = [];
  let historical = 0;
  const known = new Set([
    ...DELETE_REFS.map(([f]) => f),
    ...REPOINT_REFS.map(([f]) => f),
    ...KEEP_REFS.map(([f]) => f),
    FREEZE_MANIFEST_PATH,
  ]);
  for (const f of files) {
    if (f.startsWith(WEB) || !TEXT_EXT.test(f)) continue;
    const src = read(f);
    if (!src.includes(NEEDLE) && !src.includes(':5233')) continue;
    const testApp = f.match(/^nextjs\/apps\/([^/]+)\/tests\//)?.[1];
    if (testApp && src.includes(NEEDLE)) {
      freeze[testApp in freeze ? testApp : 'other'] += 1;
      // parity-read: path literal HOSP.Web trong dòng code (không
      // phải comment) — direct nếu fs-call cùng dòng, indirect
      // nếu qua const/list/helper readRepo. comment-only: chỉ
      // nhắc trong comment, xóa Web không làm test vỡ.
      const codeLines = src
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.includes(NEEDLE) && !/^(\*|\/\/)/.test(l));
      const quoted = codeLines.filter((l) =>
        /['"`][^'"`]*HOSP\.Web/.test(l),
      );
      const refs = [
        ...new Set(
          quoted.flatMap((l) =>
            [...l.matchAll(/HOSP\.Web\/([A-Za-z0-9_./${}-]+)/g)].map(
              (m) => m[1].replace(/[.,;]+$/, ''),
            ),
          ),
        ),
      ].sort();
      const direct = quoted.some((l) =>
        /readFileSync|readRepo|existsSync|readdirSync|statSync|\bread\(/.test(l),
      );
      freezeEntries.push({
        app: testApp,
        file: f,
        cls: quoted.length ? 'parity-read' : 'comment-only',
        mode: quoted.length ? (direct ? 'direct' : 'indirect') : 'none',
        refs,
      });
    } else if (!known.has(f)) {
      historical += 1; // comment parity, docs, script/shot lịch sử
    }
  }

  // Không project nào ProjectReference tới Web (chỉ sln + docker).
  const projectRefsToWeb = files
    .filter((f) => f.endsWith('.csproj'))
    .filter((f) => read(f).includes('HOSP.Web.csproj')).length;

  const checkRefs = (refs) =>
    refs.map(([file, needle]) => ({ file, needle, present: read(file).includes(needle) }));

  const legacy = read('nextjs/apps/web-base-hosp/src/lib/legacy-route-redirects.ts');
  return {
    webFiles: under(WEB),
    apiFiles: under(API),
    infraFiles: under(INFRA),
    baseWebFiles: under(BASEWEB),
    freezeTestsBaseHosp: freeze['web-base-hosp'],
    freezeTestsBaseWeb: freeze['web-base-web'],
    freezeTestsPds: freeze['web-pds'],
    freezeTestsOther: freeze.other,
    ...freezeSummary(files, freezeEntries, read),
    historicalRefs: historical,
    projectRefsToWeb,
    deleteRefs: checkRefs(DELETE_REFS),
    repointRefs: checkRefs(REPOINT_REFS),
    keepRefs: checkRefs(KEEP_REFS),
    blockers: [
      'ma trận review-100 chưa 461/461 + parent verify (gate xóa)',
      ...(legacy.includes("'/Login/UALogin'")
        ? []
        : ['Next chưa có legacy route /Login/UALogin — repoint SSO tile sẽ 404']),
      'freeze test parity-read HOSP.Web + count-inventory.mjs trước khi xóa',
      'URL production Next + menu DB (Sys_Application.Host/Sys_ShortcutMenu) parent repoint',
    ],
  };
}

const log = (...args) => process.stdout.write(`${args.join(' ')}\n`);

function main() {
  const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
  const repoRoot = join(appRoot, '..', '..', '..');
  const inv = collectInventory(repoRoot);
  const drift = Object.entries(EXPECTED)
    .filter(([k, v]) => inv[k] !== v)
    .map(([k, v]) => `${k}: expected ${v}, got ${inv[k]}`);
  const missing = [...inv.deleteRefs, ...inv.repointRefs, ...inv.keepRefs]
    .filter((r) => !r.present)
    .map((r) => `missing ref ${r.file} :: ${r.needle}`);
  if (inv.freezeManifestSha256 !== FREEZE_MANIFEST_SHA256) {
    drift.push(`freezeManifestSha256: expected ${FREEZE_MANIFEST_SHA256}, got ${inv.freezeManifestSha256}`);
  }
  if (!inv.freezeManifestMatches) {
    drift.push(`freeze manifest ${FREEZE_MANIFEST_PATH} lệch inventory thật`);
  }

  if (process.argv.includes('--freeze')) {
    // Một entry một dòng: manifest review được bằng diff.
    log('{');
    log('  "base": "986cb168e",');
    log(`  "sha256": "${inv.freezeManifestSha256}",`);
    log('  "entries": [');
    inv.freezeEntries.forEach((e, i) =>
      log(`    ${JSON.stringify(e)}${i + 1 < inv.freezeEntries.length ? ',' : ''}`),
    );
    log('  ]');
    log('}');
  } else if (process.argv.includes('--checklist')) {
    log('X-34 checklist parent verify 461/461 trước xóa (KHÔNG xóa gì)');
    PARENT_CHECKLIST.forEach((item, i) => log(`${i + 1}. [ ] ${item}`));
  } else if (process.argv.includes('--json')) {
    const { freezeEntries, ...summary } = inv;
    void freezeEntries;
    log(JSON.stringify({ ...summary, parentChecklist: PARENT_CHECKLIST, drift, missing }, null, 2));
  } else {
    log('X-34 dry-run (read-only, KHÔNG xóa gì)');
    log(`DELETE  Web tree ${inv.webFiles} file + ${inv.deleteRefs.length} ref (sln/docker/launcher/setup/sync-assets)`);
    log(`REPOINT ${inv.repointRefs.length} ref (SSO host, web-sso tile, mobile port, nginx comment)`);
    log(
      `FREEZE  152 test nhắc HOSP.Web = parity-read ${inv.freezeParityRead} (base-hosp ${inv.freezeParityBaseHosp} + base-web ${inv.freezeParityBaseWeb} + pds ${inv.freezeParityPds}; direct ${inv.freezeDirect}/indirect ${inv.freezeIndirect}, ${inv.freezeRefSubpaths} subpath) + comment-only ${inv.freezeCommentOnly} + count-inventory.mjs; manifest ${inv.freezeManifestMatches ? 'khớp' : 'LỆCH'}`,
    );
    log(`KEEP    API ${inv.apiFiles} / Infra ${inv.infraFiles} / Base.Web ${inv.baseWebFiles} file, AppId newtouch.base.web trong Next BFF`);
    log(`HISTORICAL comment/docs/script cũ: ${inv.historicalRefs} file (không chặn xóa)`);
    log(`ProjectReference tới Web: ${inv.projectRefsToWeb}`);
    for (const b of inv.blockers) log(`BLOCKER ${b}`);
    for (const d of [...drift, ...missing]) log(`DRIFT   ${d}`);
  }
  if (process.argv.includes('--check') && (drift.length || missing.length)) {
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();

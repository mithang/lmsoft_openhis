#!/usr/bin/env node
/**
 * dot-2903 review160 slice4 X-34: dry-run inventory xóa Web MVC
 * Newtouch.HIS.Base.HOSP.Web (5233). CHỈ ĐỌC: git ls-files + đọc
 * file tracked, in phân loại DELETE/REPOINT/FREEZE/KEEP/HISTORICAL
 * + blocker. Không xóa/sửa/ghi file, không DB/login/mạng.
 *
 * Chạy: node scripts/x34-deletion-dry-run.mjs [--json] [--check]
 * --check: exit 1 nếu số đếm lệch EXPECTED (inventory drift —
 * cập nhật docs/test-deploy-matrix.md §r160 + EXPECTED cùng lúc,
 * không sửa riêng script cho khớp). Mặc định exit 0 (dry-run).
 * Xóa thật chỉ parent làm khi ma trận 461/461 + parent verify
 * (luật 2026-12-22); script này không có chế độ xóa.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const WEB = 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/';
const API = 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/';
const INFRA = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/';
const BASEWEB = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Web/';
const NEEDLE = 'HOSP.Web';

/** Số chốt tại base V2.2 079103f3a + chính slice dot-2903. */
export const EXPECTED = {
  webFiles: 309,
  apiFiles: 38,
  infraFiles: 348,
  baseWebFiles: 138,
  freezeTestsBaseHosp: 113,
  freezeTestsBaseWeb: 37,
  freezeTestsPds: 2,
  projectRefsToWeb: 0,
};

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
  let historical = 0;
  const known = new Set([
    ...DELETE_REFS.map(([f]) => f),
    ...REPOINT_REFS.map(([f]) => f),
    ...KEEP_REFS.map(([f]) => f),
  ]);
  for (const f of files) {
    if (f.startsWith(WEB) || !TEXT_EXT.test(f)) continue;
    const src = read(f);
    if (!src.includes(NEEDLE) && !src.includes(':5233')) continue;
    const testApp = f.match(/^nextjs\/apps\/([^/]+)\/tests\//)?.[1];
    if (testApp && src.includes(NEEDLE)) {
      freeze[testApp in freeze ? testApp : 'other'] += 1;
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

  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({ ...inv, drift, missing }, null, 2));
  } else {
    console.log('X-34 dry-run (read-only, KHÔNG xóa gì)');
    console.log(`DELETE  Web tree ${inv.webFiles} file + ${inv.deleteRefs.length} ref (sln/docker/launcher/setup/sync-assets)`);
    console.log(`REPOINT ${inv.repointRefs.length} ref (SSO host, web-sso tile, mobile port, nginx comment)`);
    console.log(
      `FREEZE  test parity-read HOSP.Web: base-hosp ${inv.freezeTestsBaseHosp} + base-web ${inv.freezeTestsBaseWeb} + pds ${inv.freezeTestsPds} + count-inventory.mjs`,
    );
    console.log(`KEEP    API ${inv.apiFiles} / Infra ${inv.infraFiles} / Base.Web ${inv.baseWebFiles} file, AppId newtouch.base.web trong Next BFF`);
    console.log(`HISTORICAL comment/docs/script cũ: ${inv.historicalRefs} file (không chặn xóa)`);
    console.log(`ProjectReference tới Web: ${inv.projectRefsToWeb}`);
    for (const b of inv.blockers) console.log(`BLOCKER ${b}`);
    for (const d of [...drift, ...missing]) console.log(`DRIFT   ${d}`);
  }
  if (process.argv.includes('--check') && (drift.length || missing.length)) {
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();

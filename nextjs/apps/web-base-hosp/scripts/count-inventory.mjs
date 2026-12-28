#!/usr/bin/env node
/**
 * dot-2534 review79 (X-29/X-30): recount định nghĩa đếm ma trận 538
 * từ code thật và đối chiếu hằng số chốt trong
 * src/lib/inventory-count.ts. Chạy: pnpm count:inventory (hoặc
 * node scripts/count-inventory.mjs). In JSON; exit 1 nếu bất kỳ số
 * nào lệch — khi đó sửa code/docs/hằng số cùng lúc, không sửa riêng
 * script cho khớp. Chỉ đọc file, không login/DB/mạng.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = join(appRoot, '..', '..', '..');
// dot-3016 X-34 freeze: doc snapshot fixture thay cay Web goc
// (xoa MVC khong lam count:inventory ENOENT; hash khoa o
// fixtures/x34-web-snapshot-manifest.json).
const webRoot = join(appRoot, 'fixtures/x34-web-snapshot');

function walk(dir, pred, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, pred, out);
    else if (pred(entry.name)) out.push(full);
  }
  return out;
}

// Hằng số chốt: parse từ inventory-count.ts để script và code không
// có hai nguồn số riêng.
const lib = readFileSync(join(appRoot, 'src/lib/inventory-count.ts'), 'utf8');
const num = (key) => {
  const m = new RegExp(`${key}:\\s*(\\d+)`).exec(lib);
  if (!m) throw new Error(`thiếu hằng số ${key} trong inventory-count.ts`);
  return Number(m[1]);
};
const expected = {
  matrixTotal: num('matrixTotal'),
  actionRows: num('actionRows'),
  crossCutting: num('crossCutting'),
  declaredSignatures: num('declaredSignatures'),
  inheritedActions: num('inheritedActions'),
  rawSignatures: num('rawSignatures'),
  iactionJsonSignatures: num('iactionJsonSignatures'),
  controllerFiles: num('controllerFiles'),
  pages: num('pages'),
  bffRoutes: num('bffRoutes'),
  allowlistRead: num('allowlistRead'),
  allowlistWrite: num('allowlistWrite'),
  allowlistTotal: num('allowlistTotal'),
};

// Recount signature .NET: public method mọi return type, unique
// class+action (mirror Areas↔Controllers trùng thì gộp một).
const files = walk(webRoot, (n) => n.endsWith('Controller.cs'));
const raw = [];
for (const file of files) {
  const src = readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
  const cls = /class\s+(\w+Controller)\b/.exec(src)?.[1] ?? '';
  const re =
    /public\s+(?:virtual\s+|override\s+|async\s+|static\s+|sealed\s+|new\s+)*([\w<>[\],]+(?:\s*,\s*[\w<>[\]]+)*)\s+(\w+)\s*\([^)]*\)\s*\{/g;
  for (const m of src.matchAll(re)) {
    if (m[2] !== cls) raw.push([cls, m[2], m[1].trim()]);
  }
}
const unique = new Set(raw.map(([c, a]) => `${c}/${a}`));
const iaj = new Set(
  raw
    .filter(([, , r]) => r === 'IActionResult' || r === 'JsonResult')
    .map(([c, a]) => `${c}/${a}`),
);

// Recount Next.js: page/route đếm file; allowlist đếm khóa trong
// BASE_READ_ACTIONS/BASE_WRITE_ACTIONS của src/lib/base-actions.ts.
const pages = walk(join(appRoot, 'src/app'), (n) => n === 'page.tsx').length;
const bffRoutes = walk(join(appRoot, 'src/app'), (n) => n === 'route.ts').length;
const baseActions = readFileSync(
  join(appRoot, 'src/lib/base-actions.ts'),
  'utf8',
);
const countKeys = (name) => {
  const start = baseActions.indexOf(`export const ${name}`);
  const end = baseActions.indexOf('\n};', start);
  if (start < 0 || end < 0) throw new Error(`không thấy ${name}`);
  return [
    ...baseActions.slice(start, end).matchAll(/^\s{2}'([A-Za-z0-9_]+)':/gm),
  ].length;
};
const allowlistRead = countKeys('BASE_READ_ACTIONS');
const allowlistWrite = countKeys('BASE_WRITE_ACTIONS');

const actual = {
  matrixTotal: expected.actionRows + expected.crossCutting,
  actionRows: unique.size + expected.inheritedActions,
  crossCutting: expected.crossCutting,
  declaredSignatures: unique.size,
  inheritedActions: expected.inheritedActions,
  rawSignatures: raw.length,
  iactionJsonSignatures: iaj.size,
  controllerFiles: files.length,
  pages,
  bffRoutes,
  allowlistRead,
  allowlistWrite,
  allowlistTotal: allowlistRead + allowlistWrite,
};

const mismatches = Object.keys(expected).filter(
  (k) => expected[k] !== actual[k],
);
process.stdout.write(
  `${JSON.stringify({ expected, actual, ok: mismatches.length === 0 }, null, 2)}\n`,
);
if (mismatches.length > 0) {
  process.stderr.write(`LỆCH SỐ ĐẾM: ${mismatches.join(', ')}\n`);
  process.exit(1);
}

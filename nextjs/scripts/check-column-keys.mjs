#!/usr/bin/env node
/**
 * check-column-keys.mjs — guard hồi quy pattern "column key tiếng Việt /
 * có dấu cách" (đề xuất W95/W106, dot-1301).
 *
 * Bối cảnh: nhiều vòng sửa cột trống vì key đọc dữ liệu bị dịch sang
 * tiếng Việt, ví dụ { key: 'mã tài khoản', label: 'Tài khoản' } trong khi
 * JSON API trả key nguyên văn 'Account' (dictionary key từ r.GetName(i),
 * Newtonsoft không camelCase). row[key] không tồn tại -> cột luôn trống,
 * không lỗi runtime, build vẫn xanh. Guard này chặn pattern đó ở CI.
 *
 * Quét: nextjs/apps/*\/src/**\/*.{ts,tsx} (loại trừ shots/tests/e2e/
 * __tests__/node_modules/.next và file *.test.* / *.spec.*).
 * Bắt literal: key: / field: / rowKey: / paramKey: (kể cả dạng quoted
 * "key": trong JSON-in-JSX) với giá trị chuỗi chứa dấu cách (whitespace)
 * hoặc ký tự ngoài ASCII. paramKey cùng lớp lỗi (row[paramKey]) nên
 * quét thêm; hiện tại 0 hit. KHÔNG quét name: vì name: còn là nhãn/
 * tiêu đề hiển thị tiếng Việt hợp lệ ở khắp nơi.
 *
 * Không bắt: giá trị động (biến, hàm rowKey: (r) => ..., template có
 * ${...}), dòng comment thuần (//, *), label/title hiển thị.
 *
 * Allowlist: trường hợp field: là text tài liệu hiển thị chứ không phải
 * key đọc dữ liệu phải khai trong ALLOWLIST dưới đây kèm lý do, hoặc
 * gắn marker `column-key-guard: allow` trên cùng dòng / dòng ngay trên.
 *
 * Dùng:
 *   node nextjs/scripts/check-column-keys.mjs [nextjsRoot]
 * nextjsRoot mặc định: thư mục cha của scripts/ (tức nextjs/). Truyền
 * tham số khi chạy từ worktree sparse trỏ vào cây đầy đủ khác.
 * Exit 0 = sạch, 1 = có hit (in file:dòng), 2 = lỗi dùng/thiếu thư mục.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const nextjsRoot = resolve(process.argv[2] ?? join(scriptDir, '..'));
const appsDir = join(nextjsRoot, 'apps');

/**
 * File được phép chứa field:/key: dạng text hiển thị (không đọc row[...]).
 * Khớp theo hậu tố đường dẫn tương đối từ nextjsRoot, dùng dấu '/'.
 */
const ALLOWLIST = [
  {
    suffix: 'apps/web-sett/src/lib/staff-handbook.ts',
    reason:
      'field: là nhãn tài liệu sổ tay dạng "mjzbz (loại khám ngoại trú)", ' +
      'hiển thị cho người đọc, không dùng làm key đọc dữ liệu API.',
  },
];

const SKIP_DIRS = new Set([
  'node_modules',
  '.next',
  'shots',
  'tests',
  'e2e',
  '__tests__',
]);
const SKIP_FILE = /\.(test|spec)\.[tj]sx?$/;
const SOURCE_FILE = /\.[tj]sx?$/;

// key:/field:/rowKey:/paramKey: + literal chuỗi '...' | "..." | `...`
// (template chứa ${...} bị loại ở bước kiểm tra giá trị).
const LITERAL_RE =
  /(?<![\w$.-])["']?(key|field|rowKey|paramKey)["']?\s*:\s*(['"`])((?:\\.|(?!\2)[^\\])*)\2/g;

function isBadKey(value) {
  if (value.includes('${')) return false; // template động, không phải literal
  // Dấu cách / whitespace hoặc bất kỳ ký tự ngoài ASCII (tiếng Việt có dấu,
  // CJK...) đều không thể là tên cột/alias API thật trong hệ này.
  return /\s/.test(value) || /[^\x00-\x7f]/.test(value);
}

function collectFiles(dir, out) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) collectFiles(full, out);
    } else if (entry.isFile() && SOURCE_FILE.test(entry.name) && !SKIP_FILE.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

let appNames;
try {
  appNames = readdirSync(appsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
} catch {
  console.error(`check-column-keys: không thấy thư mục apps tại ${appsDir}`);
  console.error('Truyền nextjsRoot đúng: node check-column-keys.mjs <nextjsRoot>');
  process.exit(2);
}

const hits = [];
let scannedFiles = 0;
let scannedLiterals = 0;
let allowlisted = 0;

for (const app of appNames) {
  const srcDir = join(appsDir, app, 'src');
  try {
    if (!statSync(srcDir).isDirectory()) continue;
  } catch {
    continue; // app không có src (vd mobile dùng cấu trúc khác) — bỏ qua
  }
  for (const file of collectFiles(srcDir, [])) {
    scannedFiles += 1;
    const rel = relative(nextjsRoot, file).split('\\').join('/');
    const allow = ALLOWLIST.find((a) => rel.endsWith(a.suffix));
    const text = readFileSync(file, 'utf8');
    const lines = text.split('\n');
    for (const match of text.matchAll(LITERAL_RE)) {
      scannedLiterals += 1;
      const [, prop, , value] = match;
      if (!isBadKey(value)) continue;
      const lineNo = text.slice(0, match.index).split('\n').length;
      const line = lines[lineNo - 1] ?? '';
      const prevLine = lines[lineNo - 2] ?? '';
      const trimmed = line.trimStart();
      if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue; // comment
      if (line.includes('column-key-guard: allow') || prevLine.includes('column-key-guard: allow')) {
        allowlisted += 1;
        continue;
      }
      if (allow) {
        allowlisted += 1;
        continue;
      }
      hits.push({ rel, lineNo, prop, value });
    }
  }
}

if (hits.length > 0) {
  console.error(
    `check-column-keys: FAIL — ${hits.length} literal key chứa dấu cách/ký tự ngoài ASCII ` +
      `(quét ${scannedFiles} file, ${scannedLiterals} literal, allowlist ${allowlisted}):`,
  );
  for (const h of hits) {
    console.error(`  ${h.rel}:${h.lineNo}: ${h.prop}: '${h.value}'`);
  }
  console.error(
    'Key đọc dữ liệu phải khớp nguyên văn tên cột/alias API trả về ' +
      '(vd Account), không dịch sang tiếng Việt. Nhãn hiển thị để ở label/title. ' +
      'Nếu đây là text tài liệu không đọc dữ liệu, khai ALLOWLIST trong ' +
      'scripts/check-column-keys.mjs kèm lý do hoặc gắn marker ' +
      '"column-key-guard: allow".',
  );
  process.exit(1);
}

console.log(
  `check-column-keys: OK — 0 hit (quét ${scannedFiles} file, ` +
    `${scannedLiterals} literal key/field/rowKey/paramKey, allowlist ${allowlisted}).`,
);

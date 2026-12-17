import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const APPS = [
  'web-sso', 'web-sett', 'web-cis', 'web-pds', 'web-herp', 'web-emr',
  'web-mrms', 'web-or', 'web-mrqc', 'web-base-hosp', 'web-base-web',
];
// Thuật ngữ chuẩn được giữ trong ngoặc nhãn.
const KEEP = new Set([
  'API', 'BHYT', 'ICD', 'DRG', 'KPI', 'SSRS', 'LIS', 'PACS', 'DCSoft', 'MicroPay',
  'Echarts', 'Email', 'Fax', 'WeChat', 'Menu', 'Portal', 'SSO', 'BFF', 'BaseAPI',
  'Herp', 'QC', 'YY', 'Kiosk', 'BASY', 'HIS', 'URL', 'IP',
]);
// Nhãn một từ tiếng Việt hợp lệ (không phải mã trường).
const VI_WORDS = new Set(['Khoa', 'Chung', 'Khu', 'Nam', 'Cha', 'Kho']);
const PROP = /\b(label|header|placeholder|caption)\s*[:=]\s*(['"])((?:(?!\2).)*)\2/g;
const FIELD_CALL = /\bfield\('([^']*)'/g;
const JSX_LABEL = /^\s*[A-ZÀ-ỸĐ][^<{=;.]*\(([a-z][A-Za-z0-9]*)\)\s*$/gm;

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return files(p);
    if (e.name === 'Shell.tsx') return [];
    return e.name.endsWith('.ts') || e.name.endsWith('.tsx') ? [p] : [];
  });
}

describe('dot-262 nhãn trường/header cột', () => {
  it('nhãn form/header 11 cổng không còn hậu tố mã trường hay mã trần', () => {
    const bad: string[] = [];
    for (const app of APPS) {
      for (const file of files(join(process.cwd(), '..', app, 'src'))) {
        const src = readFileSync(file, 'utf8');
        for (const m of src.matchAll(PROP)) {
          const v = m[3].trim();
          for (const paren of v.matchAll(/\(([^)]*)\)/g)) {
            const inner = paren[1].trim();
            if (/^[A-Za-z][A-Za-z0-9_]*$/.test(inner) && !KEEP.has(inner)) {
              bad.push(`${app} ${file} ${v}`);
            }
          }
          if (/^[A-Za-z][A-Za-z0-9_]*$/.test(v) && !KEEP.has(v) && !VI_WORDS.has(v)) {
            bad.push(`${app} ${file} ${v}`);
          }
          if (/^(Id|ID)\b/.test(v)) bad.push(`${app} ${file} ${v}`);
        }
        for (const m of src.matchAll(FIELD_CALL)) {
          for (const paren of m[1].matchAll(/\(([^)]*)\)/g)) {
            const inner = paren[1].trim();
            if (/^[A-Za-z][A-Za-z0-9_]*$/.test(inner) && !KEEP.has(inner)) {
              bad.push(`${app} ${file} field ${m[1]}`);
            }
          }
        }
        for (const m of file.endsWith('.tsx') ? src.matchAll(JSX_LABEL) : []) {
          bad.push(`${app} ${file} jsx (${m[1]})`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('fieldLabel dùng chung có nhãn tiếng Việt cho trường phổ biến', () => {
    const src = readFileSync(
      join(process.cwd(), '..', '..', 'packages', 'i18n', 'src', 'field-labels.ts'),
      'utf8',
    );
    expect(src).toContain('export function fieldLabel');
    expect(src).toContain("'Trường dữ liệu'");
    for (const key of ['jsnm', 'patid', 'zyh', 'xm', 'CreateTime', 'CreatorCode']) {
      expect(src).toContain(`"${key}"`);
    }
  });
});

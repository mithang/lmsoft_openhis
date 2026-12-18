import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const APPS = [
  'web-sso', 'web-sett', 'web-cis', 'web-pds', 'web-herp', 'web-emr',
  'web-mrms', 'web-or', 'web-mrqc', 'web-base-hosp', 'web-base-web',
];
// Hậu tố ngoặc là thuật ngữ chuẩn/tên sản phẩm — được giữ.
const KEEP_PAREN = new Set([
  'SSO', 'BFF', 'BaseAPI', 'Herp', 'MicroPay', 'MicroPay đọc', 'Echarts',
  'BASY', 'BHYT', 'KPI', 'API', 'JWT', 'SSRS', 'DRG', 'ICD', 'LIS', 'PACS',
  'QC', 'YY', 'DCSoft',
]);
// Chuỗi có ký tự ngoài ASCII (tiếng Việt có dấu) — tránh regex ký tự điều khiển.
const hasNonAscii = (s: string) => [...s].some((ch) => ch.charCodeAt(0) > 127);
const BANNED = [
  'Khám bệnh (Encounter)',
  'Module hệ thống',
  'Map mã lỗi',
  'Sys_Items — từ điển dùng chung',
  'Role đang giữ',
  'Session đang mở',
  'dashboard này không có gì',
  "status: 'HARD-BAN'",
];

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return tsxFiles(p);
    return e.name.endsWith('.tsx') && e.name !== 'Shell.tsx' ? [p] : [];
  });
}

function headingStrings(src: string): string[] {
  const out: string[] = [];
  for (const line of src.split('\n')) {
    const t = line.trim();
    if (t.startsWith('*') || t.startsWith('//')) continue;
    const h = line.match(/<h[123][^>]*>([^<{\n]+)<\/h[123]>/);
    if (h) out.push(h[1].trim());
    for (const m of line.matchAll(/(?<![A-Za-z])(?:title|heading|caption)\s*[:=]\s*(?:\{\s*)?(["'])([^"']+)\1/g)) {
      out.push(m[2]);
    }
  }
  return out;
}

describe('dot-260 tiêu đề trang tiếng Anh', () => {
  it('title/heading/caption 11 cổng không còn hậu tố identifier gốc', () => {
    for (const app of APPS) {
      const files = tsxFiles(join(process.cwd(), '..', app, 'src'));
      for (const file of files) {
        const src = readFileSync(file, 'utf8');
        for (const banned of BANNED) {
          expect(src, `${file} còn ${banned}`).not.toContain(banned);
        }
        for (const s of headingStrings(src)) {
          const m = s.match(/^(.*\S)\s*\(([^)]+)\)\s*$/);
          if (!m || s.length >= 95) continue;
          const par = m[2].trim().replace(/\s+(gốc|đọc)$/, '');
          if (KEEP_PAREN.has(par) || hasNonAscii(par)) continue;
          expect(
            par,
            `${file}: title còn hậu tố identifier "${s}"`,
          ).not.toMatch(/[A-Z][a-z]+[A-Z]|Sys_|\/|_|btn[A-Z]/);
        }
      }
    }
  });

  it('tiêu đề tiếng Việt thay thế hiện diện', () => {
    const cis = readFileSync(
      join(process.cwd(), '..', 'web-cis/src/app/kham-benh/page.tsx'),
      'utf8',
    );
    expect(cis).toContain('>Khám bệnh</h1>');
    const emr = readFileSync(
      join(process.cwd(), '..', 'web-emr/src/app/module/page.tsx'),
      'utf8',
    );
    expect(emr).toContain('>Mô-đun hệ thống</h1>');
    const baseWeb = readFileSync(
      join(process.cwd(), '..', 'web-base-web/src/app/du-lieu-co-ban/ma-loi/page.tsx'),
      'utf8',
    );
    expect(baseWeb).toContain('title="Đối chiếu mã lỗi"');
  });
});

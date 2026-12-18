import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const ALL = [
  'web-sso', 'web-sett', 'web-cis', 'web-pds', 'web-herp', 'web-emr',
  'web-mrms', 'web-or', 'web-mrqc', 'web-base-hosp', 'web-base-web',
];

describe('dot-408 in/xuất dữ liệu', () => {
  it('11/11 cổng CSS in ẩn thanh người dùng mobile (lg:hidden trong Shell)', () => {
    for (const app of ALL) {
      const css = readFileSync(join(apps, app, 'src/app/globals.css'), 'utf8');
      const print = css.slice(css.indexOf('@media print'));
      // Khổ in hẹp hơn breakpoint lg: lg:hidden vẫn hiện khi in nếu không ẩn.
      expect(print, app).toContain('.lg\\:hidden');
      // Danh sách ẩn cũ (dot-320/350/379) giữ nguyên.
      for (const sel of [
        'aside', 'button', 'input', 'select', 'textarea',
        'label:has(input)', 'label[for]', '.no-print',
      ]) {
        expect(print, `${app}:${sel}`).toContain(sel);
      }
      expect(print, app).toContain('display: none !important');
    }
  });

  it('Sett in khi chế độ tối (a11y-dark) ép chữ đen nền trắng; xuất file giữ nguyên', () => {
    const css = readFileSync(join(apps, 'web-sett/src/app/globals.css'), 'utf8');
    const print = css.slice(css.indexOf('@media print'), css.indexOf('Trợ năng #24'));
    expect(print).toContain('html.a11y-dark main *');
    expect(print).toContain('color: #000 !important');
    expect(print).toContain('background-color: #fff !important');
    const csv = readFileSync(join(apps, 'web-sett/src/lib/csv-export.ts'), 'utf8');
    expect(csv).toContain('URL.revokeObjectURL(url)');
    expect(csv).toContain('\\uFEFF');
    const route = readFileSync(join(apps, 'web-mrms/src/app/api/records/export/route.ts'), 'utf8');
    expect(route).toContain('451');
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const ALL = [
  'web-sso', 'web-sett', 'web-cis', 'web-pds', 'web-herp', 'web-emr',
  'web-mrms', 'web-or', 'web-mrqc', 'web-base-hosp', 'web-base-web',
];

describe('dot-379 in/xuất dữ liệu', () => {
  it('11/11 cổng CSS in ẩn cả nhãn của ô lọc/nhập (giới hạn dot-350)', () => {
    for (const app of ALL) {
      const css = readFileSync(join(apps, app, 'src/app/globals.css'), 'utf8');
      const print = css.slice(css.indexOf('@media print'));
      for (const sel of [
        'label:has(input)',
        'label:has(select)',
        'label:has(textarea)',
        'label[for]',
      ]) {
        expect(print, `${app}:${sel}`).toContain(sel);
      }
      // Ô điều khiển + khung điều hướng vẫn ẩn như dot-320/dot-350.
      for (const sel of ['aside', 'button', 'input', 'select', 'textarea', '.no-print']) {
        expect(print, `${app}:${sel}`).toContain(sel);
      }
      expect(print, app).toContain('display: none !important');
    }
  });

  it('xuất file thu hồi object URL; MRMS xuất CSV vẫn HARD-BAN 451', () => {
    const csv = readFileSync(join(apps, 'web-sett/src/lib/csv-export.ts'), 'utf8');
    expect(csv).toContain('URL.revokeObjectURL(url)');
    expect(csv).toContain('\\uFEFF');
    for (const app of ['web-base-hosp', 'web-base-web']) {
      const tools = readFileSync(join(apps, app, 'src/components/BaseDot160Tools.tsx'), 'utf8');
      expect(tools, app).toContain('URL.revokeObjectURL(url)');
    }
    const route = readFileSync(join(apps, 'web-mrms/src/app/api/records/export/route.ts'), 'utf8');
    expect(route).toContain('451');
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const ALL = [
  'web-sso', 'web-sett', 'web-cis', 'web-pds', 'web-herp', 'web-emr',
  'web-mrms', 'web-or', 'web-mrqc', 'web-base-hosp', 'web-base-web',
];

describe('dot-320 in/xuất dữ liệu', () => {
  it('11/11 cổng có CSS in ẩn menu/nút/form và panel chặn no-print', () => {
    for (const app of ALL) {
      const css = readFileSync(join(apps, app, 'src/app/globals.css'), 'utf8');
      expect(css, app).toContain('@media print');
      expect(css, app).toContain('.no-print');
      const panel = readFileSync(join(apps, app, 'src/components/BlockedPanel.tsx'), 'utf8');
      expect(panel, app).toContain('no-print mt-4');
    }
  });

  it('xuất file thu hồi object URL; MRMS xuất CSV vẫn HARD-BAN 451', () => {
    const csv = readFileSync(join(apps, 'web-sett/src/lib/csv-export.ts'), 'utf8');
    expect(csv).toContain('URL.revokeObjectURL(url)');
    for (const app of ['web-base-hosp', 'web-base-web']) {
      const tools = readFileSync(join(apps, app, 'src/components/BaseDot160Tools.tsx'), 'utf8');
      expect(tools, app).toContain('URL.revokeObjectURL(url)');
    }
    const route = readFileSync(join(apps, 'web-mrms/src/app/api/records/export/route.ts'), 'utf8');
    expect(route).toContain('451');
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { genericRowsToSection } from '@/lib/csv-export';

const apps = join(process.cwd(), '..');

describe('dot-288 in/xuất file', () => {
  it('EMR/MRMS có CSS in ẩn menu/nút/form và panel chặn no-print', () => {
    for (const app of ['web-emr', 'web-mrms']) {
      const css = readFileSync(join(apps, app, 'src/app/globals.css'), 'utf8');
      expect(css).toContain('@media print');
      expect(css).toContain('.no-print');
      const panel = readFileSync(join(apps, app, 'src/components/BlockedPanel.tsx'), 'utf8');
      expect(panel).toContain('no-print mt-4');
    }
    const page = readFileSync(
      join(apps, 'web-mrms/src/app/bao-cao/bao-cao/in-trang-dau/page.tsx'),
      'utf8',
    );
    expect(page).toContain('PrintButton');
  });

  it('CSV tổng quát: tiêu đề tiếng Việt, ngày ISO -> dd/MM/yyyy, số giữ nguyên', () => {
    const s = genericRowsToSection('X', [{ mzh: '1', ghsj: '2024-10-22T17:40:00', ghf: 15 }]);
    expect(s.headers).toEqual(['Số khám bệnh', 'Giờ đăng ký', 'Phí đăng ký']);
    expect(s.rows).toEqual([['1', '22/10/2024 17:40:00', 15]]);
  });
});

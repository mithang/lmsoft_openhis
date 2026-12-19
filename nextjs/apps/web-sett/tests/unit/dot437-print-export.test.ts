import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const ALL = [
  'web-sso', 'web-sett', 'web-cis', 'web-pds', 'web-herp', 'web-emr',
  'web-mrms', 'web-or', 'web-mrqc', 'web-base-hosp', 'web-base-web',
];

describe('dot-437 in/xuất dữ liệu', () => {
  it('11/11 cổng in bảng rộng vừa khổ giấy, đầu bảng lặp, dòng không tách trang', () => {
    for (const app of ALL) {
      const css = readFileSync(join(apps, app, 'src/app/globals.css'), 'utf8');
      const print = css.slice(css.indexOf('@media print'));
      // Bảng min-w-[860..1100px] vượt khổ in A4 (lề 16mm): cột phải bị cắt
      // nếu không bỏ min-width khi in.
      expect(print, app).toContain('min-width: 0 !important');
      expect(print, app).toContain('width: 100% !important');
      expect(print, app).toContain('display: table-header-group');
      expect(print, app).toContain('break-inside: avoid');
      expect(print, app).toContain('overflow-wrap: anywhere');
      expect(print, app).toContain('white-space: normal !important');
      expect(print, app).toContain('padding: 2pt 3pt !important');
      expect(print, app).toContain('font-size: 9.5pt');
      // Danh sách ẩn cũ (dot-320/350/379/408) giữ nguyên.
      for (const sel of [
        'aside', 'button', 'input', 'select', 'textarea',
        'label:has(input)', 'label[for]', '.lg\\:hidden', '.no-print',
      ]) {
        expect(print, `${app}:${sel}`).toContain(sel);
      }
    }
  });

  it('xuất file giữ nguyên: Sett CSV BOM/revoke, Base Excel revoke, MRMS 451', () => {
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

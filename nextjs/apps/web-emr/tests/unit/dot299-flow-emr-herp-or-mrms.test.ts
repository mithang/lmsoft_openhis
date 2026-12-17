import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-299 rà luồng EMR/Herp/OR/MRMS', () => {
  it('menu hệ thống EMR/OR không hiện identifier kỹ thuật', () => {
    for (const rel of ['src/components/RealMenu.tsx', '../web-or/src/components/RealMenu.tsx']) {
      const src = read(rel);
      expect(src).toContain('>Menu hệ thống</h2>');
      expect(src).not.toContain('Menu thật (BaseAPI)');
      expect(src).not.toContain('AppId {payload.appId}');
      expect(src).not.toContain('(HospAdmin)');
      expect(src).not.toContain('tới khi #62 xong');
      expect(src).not.toContain('dùng menu tĩnh phía trên');
    }
  });

  it('EMR bệnh án không hiện nhãn kỹ thuật ở mô tả trang', () => {
    const page = read('src/app/benh-an/page.tsx');
    expect(page).toContain('Danh sách bệnh nhân nội trú thật từ hệ thống gốc.');
    expect(page).not.toContain('Bản gốc (gốc .NET EMR)');
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

describe('dot-351 kiểm tra biểu mẫu', () => {
  it('PDS StockActionPanel: số âm/không hữu hạn bị chặn tiếng Việt trước xác nhận và POST', () => {
    const s = read('web-pds/src/components/StockActionPanel.tsx');
    expect(s).toContain('phải là số không âm');
    expect(s.indexOf('phải là số không âm')).toBeLessThan(s.indexOf('window.confirm'));
    expect(s.indexOf('phải là số không âm')).toBeLessThan(s.indexOf("fetch('/api/pds/parity'"));
    // Payload giữ nguyên khóa/giá trị số hợp lệ.
    expect(s).toContain('params[f.name] = n;');
    expect(s).toContain('endpoint: config.endpoint, params');
  });

  it('Base HOSP/Web tỉ lệ BHYT: mã trống và ô số trống bị chặn trước POST lưu', () => {
    for (const app of ['web-base-hosp', 'web-base-web']) {
      const s = read(`${app}/src/components/BaseDot160Tools.tsx`);
      expect(s, app).toContain('Vui lòng nhập Mã hạng mục phí trước khi lưu.');
      expect(s, app).toContain('không được để trống.');
      expect(s.indexOf('Vui lòng nhập Mã hạng mục phí'), app)
        .toBeLessThan(s.indexOf("bffPost('SysChargeItem_SaveYbblValue'"));
      expect(s.indexOf('không được để trống.'), app)
        .toBeLessThan(s.indexOf("bffPost('SysChargeItem_SaveYbblValue'"));
      // Kiểm 0–100 và payload gốc giữ nguyên.
      expect(s, app).toContain('v < 0 || v > 100');
      expect(s, app).toContain('entityList: rows');
    }
  });
});

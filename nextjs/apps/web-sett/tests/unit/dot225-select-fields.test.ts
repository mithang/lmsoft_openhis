import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-225: trường select cố định theo form gốc Sett (mjzbz/F_Type/mzzybz). */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-225 trường select Sett', () => {
  it('SettParityPanel render select từ options, giữ defaultValue', () => {
    const panel = read('src/components/SettParityPanel.tsx');
    expect(panel).toContain("'select'");
    expect(panel).toContain('options?: { value: string; label: string }[];');
    expect(panel).toContain("f.type === 'select'");
  });

  it('mjzbz là select EnumOutPatientType 1-12, mặc định 1, bắt buộc', () => {
    const t = read('src/app/dang-ky-ngoai-tru/page.tsx');
    expect(t).toContain("name: 'mjzbz', label: 'Loại khám ngoại trú', type: 'select', defaultValue: '1', required: true");
    for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']) {
      expect(t).toContain(`value: '${v}'`);
    }
  });

  it('F_Type là select true/false bắt buộc; mzzybz quyết toán ngày 0/1', () => {
    const t = read('src/app/bao-mat/page.tsx');
    expect(t).toContain("name: 'F_Type', label: 'Loại chính sách', type: 'select', required: true");
    expect(t).toContain("{ value: 'true', label: 'Cho phép truy cập' }");
    expect(t).toContain("{ value: 'false', label: 'Từ chối truy cập' }");
    const d = read('src/app/quyet-toan-ngay/page.tsx');
    expect(d).toContain("name: 'mzzybz', label: 'Loại quyết toán', type: 'select', defaultValue: '0'");
    expect(d).toContain("{ value: '0', label: 'Ngoại trú' }");
    expect(d).toContain("{ value: '1', label: 'Nội trú' }");
    const r = read('src/app/quyet-toan-ra-vien/page.tsx');
    expect(r).toContain("name: 'mzzybz', label: 'Loại quyết toán', type: 'select', required: true");
    expect(r).toContain("{ value: 'zy', label: 'Nội trú' }");
    expect(r).toContain("{ value: 'mz', label: 'Ngoại trú' }");
  });
});

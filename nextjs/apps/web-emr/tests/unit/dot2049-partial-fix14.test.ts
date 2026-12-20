import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2049 partial-fix14: text(v) hiển thị không còn String(v) thô
// ('[object Object]'/'true'/'Infinity'/trắng) — mẫu PDS dot-2029 /
// MRQC SsoAdminGrids dot-2047.
import { formatLocalDate, hospitalDateOffset, hospitalYearOffset } from '@/lib/local-date';
describe('dot-2049 partial-fix14 EMR', () => {
  it('Users/UserDetail/Staff/SsoAdminGrids/PatientFee text() có guard kiểu', () => {
    for (const f of [
      'src/app/nguoi-dung/UsersClient.tsx',
      'src/app/nguoi-dung/[account]/UserDetailClient.tsx',
      'src/app/nhan-vien/StaffClient.tsx',
      'src/components/PatientFeeViews.tsx',
    ]) expect(read(f)).toContain("typeof v === 'boolean'");
    expect(read('src/components/SsoAdminGrids.tsx')).not.toContain('JSON.stringify(v)'); // dot-2057
    expect(read('src/components/PatientFeeViews.tsx')).not.toContain("v === '' ? '—' : String(v)");
  });
  it('ngày bệnh viện ICT không phụ thuộc TZ máy', () => {
    // 2026-12-20T17:30Z = 2026-12-21 00:30 ICT (UTC còn 20/12).
    const d = new Date('2026-12-20T17:30:00Z');
    expect(formatLocalDate(d)).toBe('2026-12-21');
    expect(hospitalDateOffset(d, 1)).toBe('2026-12-22');
    expect(hospitalYearOffset(d, -1)).toBe('2025-12-21');
    // 29/02/2028 ICT kẹp 28/02/2027 như AddYears gốc.
    expect(hospitalYearOffset(new Date('2028-02-29T05:00:00Z'), -1)).toBe('2027-02-28');
  });
  it('Hljl mặc định qua offset ICT, không getter local', () => {
    const s = read('src/components/EmrNursingViews145.tsx');
    expect(s).toContain('hospitalYearOffset(new Date(), -1)');
    expect(s).not.toContain('setFullYear');
    expect(s).not.toContain('setDate(d.getDate()');
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { foundFlagConsistent } from '@/lib/text-normalize';

/**
 * dot-1816 CIS residual (stacked dot-1811 64a9df5b6, verify dot-1811
 * CONDITIONAL PASS không fix-forward): PatientRecord360Search gọi
 * cùng 2 endpoint treatment-info/inpatient-info như
 * TreatmentInfoSearch/InpatientInfoSearch dot-1811 nhưng bỏ qua cờ
 * `found` — found:false/'false'/thiếu kèm data vẫn hiện lượt khám/
 * hồ sơ nội trú (kéo theo banner), found:true không data lại báo
 * rỗng thay vì sai shape. Contract route: treatment found:false+[]
 * hoặc found:true+data dài >0; inpatient found:false+null hoặc
 * found:true+object. Áp foundFlagConsistent fail-closed như dot-1811.
 * Source-lock dot-1548/1597/1619/1631/1690 giữ nguyên văn.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1816 Patient360 found phải boolean thật và khớp data', () => {
  it('helper: chỉ true+có data / false+không data mới qua, sai kiểu fail-closed', () => {
    expect(foundFlagConsistent(true, true)).toBe(true);
    expect(foundFlagConsistent(false, false)).toBe(true);
    expect(foundFlagConsistent(true, false)).toBe(false);
    expect(foundFlagConsistent(false, true)).toBe(false);
    for (const bad of ['false', 'true', 1, 0, undefined, null, {}, []]) {
      expect(foundFlagConsistent(bad, true)).toBe(false);
      expect(foundFlagConsistent(bad, false)).toBe(false);
    }
  });

  it('fetchTreatment xét found theo dòng object thật, dùng lại rows đã lọc', () => {
    const p360 = src('components/PatientRecord360Search.tsx');
    expect(p360).toContain('found?: boolean; data?: TreatmentInfo[]');
    expect(p360).toContain(
      'const rows = Array.isArray(json?.data) ? objectRows<TreatmentInfo>(json.data) : null;',
    );
    expect(p360).toContain(
      'rows === null || !foundFlagConsistent(json.found, rows.length > 0)',
    );
    expect(p360).toContain("setTreatment({ status: 'found', error: null, data: rows })");
    // Không còn đường bỏ qua found: tính objectRows 2 lần trong nhánh cũ.
    expect(p360).not.toContain('objectRows<TreatmentInfo>(json.data).length === 0');
  });

  it('fetchInpatient xét found trước clause data vô hướng/mảng', () => {
    const p360 = src('components/PatientRecord360Search.tsx');
    expect(p360).toContain('found?: boolean; data?: InpatientBaseInfo | null');
    expect(p360).toContain('!foundFlagConsistent(json.found, json.data != null)');
    expect(p360).toContain(
      "(json.data != null && (typeof json.data !== 'object' || Array.isArray(json.data)))",
    );
    expect(p360).toContain("setInpatient({ status: 'empty', error: null, data: null })");
  });
});

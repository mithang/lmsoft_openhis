import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  displayText,
  errorText,
  firstNonBlank,
  reasonText,
  searchText,
} from '@/lib/text-normalize';
import { InpatientBaseInfoSchema } from '@/lib/cis-api';
import { calcInHospitalDays } from '@/lib/drg-group';
import { formatRoundingDate } from '@/lib/rounding-list';
import { outpRegTotalFee, sortOutpReg } from '@/lib/outp-reg';
import { normalizeMenuNode } from '@/lib/menu';
import { catalogCellText } from '@/components/CatalogClient';
import { adviceTime } from '@/components/DoctorAdviceSearch';
import { sexLabel } from '@/components/InpatientInfoSearch';
import type { OutpReg } from '@/lib/manage-api';

/**
 * dot-1640 residual chắc chắn (stacked dot-1631):
 * 1) E5 data null (xm sai) từng parse vỡ thành 502 thay found:false.
 * 2) Ô/tìm kiếm/lỗi: mảng [true,NaN] hiện 'true, NaN', search khớp
 *    giả 'true', msg object vỡ .trim(), reason object hiện thô.
 * 3) Ngày/giờ không tồn tại: sort 10:99 cuộn 11:39, rounding/DRG
 *    hậu tố rác + 25:99 thành ngày hợp lệ, adviceTime .123 không cắt.
 * 4) Patient360: đổi tab y lệnh ++seq chung kẹt loading tab khác;
 *    DRG 401/400 hiện empty như 404.
 * 5) DrugUsage 'Trang 5/2' + chép mã race; login/write Enter đúp;
 *    logout ok:false vẫn về /login; SSO URL query ghép sai đích.
 * 6) Filter bị bỏ qua im lặng: Encounter jzId, Patient mzh (gốc
 *    SelectPatientVisitList nhận kh); selector khu stale sau tải lại;
 *    workspace đổi slug giữ values/rows cũ; SSO expire treo adopt.
 * 7) JSON null/data sai shape ở DoctorAdvice/Inpatient/Treatment/
 *    Patient360/Dictionary/LIS-PACS; menu id/name số vỡ toàn menu.
 * KcApply wrong-portal giữ blocked không chạm, Shell không chạm.
 */

const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1640 E5 null + text/lỗi shape', () => {
  it('schema nullable đúng hợp đồng E5, dòng chuẩn không đổi', () => {
    expect(InpatientBaseInfoSchema.nullable().parse(null)).toBeNull();
    const row = InpatientBaseInfoSchema.parse({ zyh: '01000', xm: 'A Binh' });
    expect(row.zyh).toBe('01000');
    expect(src('lib/cis-api.ts')).toContain(
      'InpatientBaseInfoSchema.nullable()',
    );
  });

  it('display/search boolean + không hữu hạn', () => {
    expect(displayText([true, false, NaN, Infinity, ' KS01 '])).toBe(
      'Có, Không, KS01',
    );
    expect(displayText([NaN])).toBe('—');
    expect(catalogCellText([true, NaN], 'text')).toBe('Có');
    expect(searchText(true)).toBe('có');
    expect(searchText(false)).toBe('không');
    expect(searchText(NaN)).toBe('');
    expect(searchText(' Khoa  Noi ')).toBe('khoa noi');
  });

  it('firstNonBlank/errorText/reasonText không vỡ với object/số', () => {
    expect(firstNonBlank({ a: 1 }, 123, '  KS01 ')).toBe('KS01');
    expect(errorText('fallback', { a: 1 } as never)).toBe('fallback');
    expect(reasonText('fallback', { a: 1 })).toBe('fallback');
    expect(reasonText('fallback', new Error(' lỗi thật '))).toBe('lỗi thật');
  });
});

describe('dot-1640 ngày/giờ không tồn tại', () => {
  it('sortOutpReg giờ 10:99 xuống cuối, chuẩn không đổi', () => {
    const rows = [
      { ghrq: '2026-01-05 10:99' },
      { ghrq: '2026-01-05 11:00' },
      { ghrq: '2026-01-06 09:00' },
    ] as OutpReg[];
    expect(sortOutpReg(rows).map((r) => r.ghrq)).toEqual([
      '2026-01-06 09:00',
      '2026-01-05 11:00',
      '2026-01-05 10:99',
    ]);
  });

  it('formatRoundingDate hậu tố rác/giờ hỏng giữ nguyên văn', () => {
    expect(formatRoundingDate('2026-01-05abc')).toBe('2026-01-05abc');
    expect(formatRoundingDate('2026-01-05 25:99')).toBe('2026-01-05 25:99');
    expect(formatRoundingDate('2026-01-05 10:00:00')).toBe('05/01/2026');
    expect(formatRoundingDate('2026-01-05')).toBe('05/01/2026');
  });

  it('calcInHospitalDays ISO rác/giờ hỏng -> null, chuẩn không đổi', () => {
    const now = new Date(2026, 0, 10);
    expect(calcInHospitalDays('2026-01-05abc', now)).toBeNull();
    expect(calcInHospitalDays('2026-01-05 25:99', now)).toBeNull();
    expect(calcInHospitalDays('2026-01-05 10:00:00', now)).toBe(5);
  });

  it('adviceTime cắt mọi mili giây, sex số không vỡ', () => {
    expect(adviceTime('2026-01-05 10:00:00.123')).toBe('2026-01-05 10:00:00');
    expect(adviceTime('2026-01-05 10:00:00.000')).toBe('2026-01-05 10:00:00');
    expect(sexLabel(1)).toBe('Nam');
    expect(sexLabel(2)).toBe('Nữ');
  });

  it('outpRegTotalFee thành phần không hữu hạn coi như thiếu', () => {
    expect(
      outpRegTotalFee({ ghf: 100, zlf: NaN, ckf: Infinity, gbf: null }),
    ).toBe(100);
    expect(outpRegTotalFee({ ghf: 1, zlf: 2, ckf: 3, gbf: 4 })).toBe(10);
  });
});

describe('dot-1640 menu node kiểu số', () => {
  it('id/name số parse thành chuỗi, chuẩn không đổi', () => {
    const n = normalizeMenuNode({ id: 12, name: 34, parentId: null });
    expect(n.id).toBe('12');
    expect(n.name).toBe('34');
    expect(normalizeMenuNode({ id: 'a', name: 'Khoa' }).name).toBe('Khoa');
  });
});

describe('dot-1640 khóa tĩnh race/shape/filter', () => {
  it('Patient360 advice seq riêng + DRG chỉ 404 empty', () => {
    const s = src('components/PatientRecord360Search.tsx');
    expect(s).toContain('adviceSeqRef');
    expect(s).toContain('seqRef.current);');
    expect(s).not.toContain('fetchAdvice(searchedZyh, t, ++seqRef.current)');
    expect(s).toContain("if (res.status === 404) {");
    expect(s).not.toContain("res.status !== 502");
    expect(s).toContain('Array.isArray(json.result.messages)');
    expect(s).toContain('Array.isArray(json.input.zdList)');
  });

  it('JSON null/shape guard các search còn sót', () => {
    for (const f of [
      'components/DoctorAdviceSearch.tsx',
      'components/InpatientInfoSearch.tsx',
      'components/TreatmentInfoSearch.tsx',
      'components/DictionaryLookup.tsx',
      'components/LisPacsBrowser.tsx',
    ]) {
      const s = src(f);
      expect(s, f).toContain('res.json().catch(() => null)');
      expect(s, f).toContain('json?.');
    }
    // dot-2195: khóa cũ '!Array.isArray(json.data)' stale từ
    // dot-2189 — DoctorAdviceSearch chuyển kiểm payload sang
    // doctorAdvicePageState fail-closed (lib/doctor-advice-page.ts).
    expect(src('components/DoctorAdviceSearch.tsx')).toContain(
      'doctorAdvicePageState<DoctorAdvice>(json, t)',
    );
    expect(src('components/CatalogClient.tsx')).toContain(
      "typeof r === 'object' && !Array.isArray(r)",
    );
  });

  it('DrugUsage clamp trang + copy race; login/write guard; logout ok', () => {
    const drug = src('components/DrugUsageDictionary.tsx');
    expect(drug).toContain('setUsagePage(usageTotalPages)');
    expect(drug).toContain('setFormPage(formTotalPages)');
    expect(drug).toContain('copySeqRef');
    expect(drug).toContain('ta.remove()');
    expect(src('components/LoginForm.tsx')).toContain('submittingRef');
    expect(src('components/LoginForm.tsx')).toContain('!u.search');
    expect(src('components/CisWriteForm.tsx')).toContain('submittingRef');
    expect(src('components/LogoutButton.tsx')).toContain(
      'json?.ok !== true',
    );
  });

  it('filter jzId/mzh không bỏ qua im lặng, kh forward đúng gốc', () => {
    expect(src('components/EncounterSearch.tsx')).not.toContain('filters.jzId');
    expect(src('app/api/cis/encounter/route.ts')).toContain(
      "sp.get('jzId')",
    );
    const patient = src('components/PatientSearch.tsx');
    expect(patient).toContain('kh:');
    expect(patient).not.toContain('filters.mzh');
    const route = src('app/api/cis/patients/route.ts');
    expect(route).toContain('kh: kh || undefined');
    expect(route).toContain("sp.get('mzh')");
  });

  it('selector stale + workspace slug + SSO expire timeout', () => {
    expect(src('components/RoundingList.tsx')).toContain(
      '!wards.includes(ward)',
    );
    expect(src('components/WardBedClient.tsx')).toContain(
      'setSelectedArea(ALL_AREAS)',
    );
    expect(src('components/CisWorkspace.tsx')).toContain('setValues(defaults)');
    expect(src('lib/sso-adopt.ts')).toContain(
      'withTimeout(\n      redis.expire',
    );
  });
});

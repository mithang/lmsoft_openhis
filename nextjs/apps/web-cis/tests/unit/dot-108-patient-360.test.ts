import { describe, expect, it } from 'vitest';
import {
  DrgGroupResultSchema,
  DrgMedRecordSchema,
  type CenterDiag,
  type CenterPatient,
} from '@/lib/manage-api';
import {
  buildDrgRecordFromData,
  calcInHospitalDays,
  DrgRecordNotFoundError,
  parseAge,
} from '@/lib/drg-group';
import {
  buildPatientBanner,
  PATIENT_360_LIMITS,
  PATIENT_360_TABS,
} from '@/lib/patient-360';
import type { InpatientBaseInfo, TreatmentInfo } from '@/lib/cis-api';

/**
 * Unit dot-108 #116 — Hồ sơ bệnh nhân 360° (portal CIS).
 * Dữ liệu thật: hồ sơ 01000 từ probe-gate dot-108 (E4/E5/y-lenh/DRG đều
 * PASS sống 2026-12-13) + probe dot-86 (CenterPatInfo/Diaglist/nhóm DRG).
 * Chỉ lấy field cần cho logic — KHÔNG copy số giấy tờ (Sfzh/HealthCardNo)
 * vào fixture. Tên thuốc/chẩn đoán/trạng thái engine tiếng Trung giữ
 * nguyên văn, không dịch. Không gọi mạng, không login.
 */
const patient01000: Partial<CenterPatient> = {
  DeptCode: 'KS01',
  DeptName: 'Khoa Noi',
  BedCode: '0537',
  BedName: '01',
  Xm: 'A Binh',
  Sex: '1',
  Age: '25 tuoi',
  Ryrq: '2024-10-16 16:28:56.000',
  Cyrq: null,
  Zyh: '01000',
  Fylb: 'Tu chi tra',
  RyysGh: '000000',
};

const diag01000: CenterDiag[] = [
  { Zyh: '01000', ZdOrder: '1', ZdType: '1', Zddm: '0.001', Zdmc: 'Cho xac dinh', Zdrq: '2024-10-16 16:28:56.000', Zdys: 'Quan tri vien' },
];

const NOW = new Date(2026, 11, 13, 20, 0, 0); // 2026-12-13 (giờ địa phương, khớp probe)

describe('dot-108 — BFF DRG CIS: schema khớp kết quả engine thật hồ sơ 01000', () => {
  it('DrgGroupByMedRecord hồ sơ thật → 无法入组, mdc 0000/adrg 00/drg 0000', () => {
    const raw = {
      Index: '01000',
      status: '无法入组',
      messages: ['0.001 未知名称', '不符合所有MDC的入组条件，无法入组'],
      mdc: '0000',
      adrg: '00',
      drg: '0000',
      record: null,
    };
    const parsed = DrgGroupResultSchema.parse(raw);
    expect(parsed.drg).toBe('0000');
    expect(parsed.mdc).toBe('0000');
    expect(parsed.adrg).toBe('00');
    expect(parsed.status).toBe('无法入组');
    expect(parsed.messages).toHaveLength(2);
  });

  it('DrgMedRecordSchema chấp nhận record dựng từ hồ sơ 01000', () => {
    const record = buildDrgRecordFromData('01000', patient01000, diag01000, NOW);
    const parsed = DrgMedRecordSchema.parse(record);
    expect(parsed.Index).toBe('01000');
    expect(parsed.version).toBe('chs_drg_11');
  });
});

describe('dot-108 — dựng record DRG từ dữ liệu thật 8016', () => {
  it('hồ sơ 01000 → gender 1, age 25, dept KS01, 788 ngày nội trú, zdList [0.001]', () => {
    const record = buildDrgRecordFromData('01000', patient01000, diag01000, NOW);
    expect(record.gender).toBe('1');
    expect(record.age).toBe(25);
    expect(record.dept).toBe('KS01');
    expect(record.inHospitalTime).toBe(788);
    expect(record.leavingType).toBe('1');
    expect(record.zdList).toEqual(['0.001']);
    expect(record.ssList).toEqual([]);
    expect(record.ageDay).toBe(0);
    expect(record.weight).toBe(0);
  });

  it('parseAge: "25 tuoi" → 25; số → giữ nguyên; rỗng → null', () => {
    expect(parseAge('25 tuoi')).toBe(25);
    expect(parseAge(25)).toBe(25);
    expect(parseAge('')).toBeNull();
    expect(parseAge(null)).toBeNull();
  });

  it('calcInHospitalDays: 2024-10-16 → 2026-12-13 = 788; ngày tương lai → 0', () => {
    expect(calcInHospitalDays('2024-10-16 16:28:56.000', NOW)).toBe(788);
    expect(calcInHospitalDays('2027-01-01 00:00:00', NOW)).toBe(0);
    expect(calcInHospitalDays(null, NOW)).toBeNull();
    expect(calcInHospitalDays('khong-phai-ngay', NOW)).toBeNull();
  });

  it('thiếu bệnh nhân / thiếu chẩn đoán / thiếu khoa / thiếu tuổi → DrgRecordNotFoundError', () => {
    expect(() => buildDrgRecordFromData('99999', undefined, diag01000, NOW)).toThrow(DrgRecordNotFoundError);
    expect(() => buildDrgRecordFromData('01000', patient01000, [], NOW)).toThrow(DrgRecordNotFoundError);
    expect(() => buildDrgRecordFromData('01000', { ...patient01000, DeptCode: '' }, diag01000, NOW)).toThrow(
      DrgRecordNotFoundError,
    );
    expect(() => buildDrgRecordFromData('01000', { ...patient01000, Age: '' }, diag01000, NOW)).toThrow(
      DrgRecordNotFoundError,
    );
  });

  it('zdList sắp theo ZdOrder, bỏ dòng không có Zddm', () => {
    const diags: Partial<CenterDiag>[] = [
      { Zyh: '01000', ZdOrder: '2', Zddm: 'K80.302' },
      { Zyh: '01000', ZdOrder: '1', Zddm: '0.001' },
      { Zyh: '01000', ZdOrder: '3', Zddm: '   ' },
    ];
    const record = buildDrgRecordFromData('01000', patient01000, diags, NOW);
    expect(record.zdList).toEqual(['0.001', 'K80.302']);
  });
});

describe('dot-108 — banner + tab hồ sơ 360°', () => {
  const treatmentRow = {
    mzh: '2410221410001',
    xm: 'A Binh',
    ghksmc: 'Khoa Noi',
    ghsj: '2024-10-22 14:10:00',
  } as TreatmentInfo;
  const inpatientRow = {
    zyh: '01000',
    xm: 'A Binh',
    DeptCode: 'KS01',
    BedCode: '0537',
    ryrq: '2024-10-16 16:28:56',
  } as InpatientBaseInfo;

  it('cả E4 + E5 → banner tên A Binh, khoa nội trú KS01, nguồn both', () => {
    const banner = buildPatientBanner(treatmentRow, inpatientRow);
    expect(banner).not.toBeNull();
    expect(banner?.name).toBe('A Binh');
    expect(banner?.dept).toBe('KS01');
    expect(banner?.date).toBe('2024-10-16 16:28:56');
    expect(banner?.source).toBe('both');
  });

  it('chỉ E4 → banner lấy khoa khám + ngày khám, nguồn treatment', () => {
    const banner = buildPatientBanner(treatmentRow, null);
    expect(banner?.dept).toBe('Khoa Noi');
    expect(banner?.date).toBe('2024-10-22 14:10:00');
    expect(banner?.source).toBe('treatment');
  });

  it('không có E4/E5 → không banner (không hiện banner giả)', () => {
    expect(buildPatientBanner(null, null)).toBeNull();
  });

  it('đủ 5 tab đúng thứ tự: Lượt khám / Nội trú / Y lệnh / Nhóm DRG / Xét nghiệm', () => {
    expect(PATIENT_360_TABS.map((t) => t.label)).toEqual([
      'Lượt khám',
      'Nội trú',
      'Y lệnh',
      'Nhóm DRG',
      'Xét nghiệm',
    ]);
    expect(PATIENT_360_TABS.map((t) => t.id)).toEqual(['treatment', 'inpatient', 'advice', 'drg', 'lab']);
  });

  it('giới hạn thật ghi đủ: LIS chưa có báo cáo, đơn thuốc #88, PACS bản tạm, DRG chỉ mã, không tuổi/cân nặng/dị ứng', () => {
    const joined = PATIENT_360_LIMITS.join('\n');
    expect(joined).toContain('Chưa có báo cáo xét nghiệm');
    expect(joined).toContain('Trang chỉ đọc');
    expect(joined).toContain('bản tạm');
    expect(joined).toContain('chỉ có mã');
    expect(joined).toContain('chưa có dữ liệu');
    expect(joined).toContain('không hiện thông báo giả');
  });
});

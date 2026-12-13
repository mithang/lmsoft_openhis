import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { DrgGroupResultSchema, DrgMedRecordSchema } from '@/lib/manage-api';
import {
  buildDrgRecordFromData,
  calcInHospitalDays,
  DrgRecordNotFoundError,
  parseAge,
  VENDOR_EXAMPLE_RECORD,
} from '@/lib/drg-group';
import type { CenterDiag, CenterPatient } from '@/lib/manage-api';

/**
 * Unit dot-86 #90 — Nhóm DRG qua DRGGrouper 8016.
 * - Schema parse đúng raw JSON probe (fixture copy từ hidden_files/dot-86-probe/,
 *   đã kiểm tra eyJ=0 — không token/không secret).
 * - Logic thuần dựng record (parse age, tính inHospitalTime, zdList theo
 *   ZdOrder, lỗi khi thiếu BN/chẩn đoán) — không gọi mạng, không login.
 */
const FIXTURES = path.resolve(__dirname, '../fixtures/dot86-probe');

function loadFixture(name: string) {
  return JSON.parse(fs.readFileSync(path.join(FIXTURES, name), 'utf-8')) as {
    response: { BusData: { code: number; data: unknown } };
  };
}

const patient01000: CenterPatient = {
  DeptCode: 'KS01',
  DeptName: 'Khoa Noi',
  BedCode: '0537',
  BedName: '01',
  Xm: 'A Binh',
  Sex: '1',
  Age: '25 tuoi',
  Ryrq: '2024-10-16 16:28:56.000',
  Cyrq: null,
  HealthCardNo: '142726200001010001',
  Zyh: '01000',
  Fylb: 'Tu chi tra',
  TotalFee: null,
  RyysGh: '000000',
  Zyys: null,
  Zzys1: null,
  Zrys: null,
  Sfzh: '142726200001010001',
  Csrq: null,
  Csd: null,
  Lxrxm: null,
  Lxrdh: null,
  Lxrdz: null,
  Gzdwjdz: null,
  Bazt: null,
  Ylzh: '',
  Sbkh: '',
};

const diag01000: CenterDiag[] = [
  { Zyh: '01000', ZdOrder: '1', ZdType: '1', Zddm: '0.001', Zdmc: 'Cho xac dinh', Zdrq: '2024-10-16 16:28:56.000', Zdys: 'Quan tri vien' },
];

describe('drg-group.ts — schema khớp raw JSON probe dot-86', () => {
  it('90-group-real.json: hồ sơ thật 01000 → 无法入组, mdc 0000/adrg 00/drg 0000', () => {
    const f = loadFixture('90-group-real.json');
    expect(f.response.BusData.code).toBe(10000);
    const parsed = DrgGroupResultSchema.parse(f.response.BusData.data);
    expect(parsed.Index).toBe('01000');
    expect(parsed.status).toBe('无法入组');
    expect(parsed.mdc).toBe('0000');
    expect(parsed.adrg).toBe('00');
    expect(parsed.drg).toBe('0000');
    expect(parsed.messages).toEqual(['0.001 未知名称', '不符合所有MDC的入组条件，无法入组']);
    expect(parsed.record).toBeNull();
  });

  it('90-group-example.json: ví dụ vendor 22058878 → 分组成功, MDCH/HC1/HC15, 14 messages', () => {
    const f = loadFixture('90-group-example.json');
    const parsed = DrgGroupResultSchema.parse(f.response.BusData.data);
    expect(parsed.Index).toBe('22058878');
    expect(parsed.status).toBe('分组成功');
    expect(parsed.mdc).toBe('MDCH');
    expect(parsed.adrg).toBe('HC1');
    expect(parsed.drg).toBe('HC15');
    expect(parsed.messages).toHaveLength(14);
    expect(parsed.messages[13]).toContain('HC15');
  });

  it('90-grouplist.json: batch 2 dòng, đúng thứ tự 01000 → 0000, 22058878 → HC15', () => {
    const f = loadFixture('90-grouplist.json');
    const data = f.response.BusData.data as unknown[];
    expect(data).toHaveLength(2);
    const parsed = data.map((d) => DrgGroupResultSchema.parse(d));
    expect(parsed[0]?.drg).toBe('0000');
    expect(parsed[1]?.drg).toBe('HC15');
  });

  it('VENDOR_EXAMPLE_RECORD khớp đúng payload probe (không đổi lệch)', () => {
    const parsed = DrgMedRecordSchema.parse(VENDOR_EXAMPLE_RECORD);
    expect(parsed.Index).toBe('22058878');
    expect(parsed.gender).toBe('2');
    expect(parsed.age).toBe(88);
    expect(parsed.ageDay).toBe(32460);
    expect(parsed.dept).toBe('13040503');
    expect(parsed.inHospitalTime).toBe(94);
    expect(parsed.zdList).toEqual(['K80.302', 'K80.305', 'K83.109', 'K72.905', 'Z90.408', 'E14.900x001']);
    expect(parsed.ssList).toEqual(['51.8803', '51.8701', '54.5100x005', '45.1301']);
    expect(parsed.version).toBe('chs_drg_11');
  });
});

describe('drg-group.ts — logic thuần dựng record', () => {
  it('parseAge: "25 tuoi" → 25, số giữ nguyên, chuỗi không số → null', () => {
    expect(parseAge('25 tuoi')).toBe(25);
    expect(parseAge('88')).toBe(88);
    expect(parseAge(26)).toBe(26);
    expect(parseAge(null)).toBeNull();
    expect(parseAge('khong ro')).toBeNull();
  });

  it('calcInHospitalDays: 2024-10-16 → 2026-12-13 = 788 ngày; tương lai → 0', () => {
    expect(calcInHospitalDays('2024-10-16 16:28:56.000', new Date('2026-12-13T12:00:00'))).toBe(788);
    expect(calcInHospitalDays('2026-12-20 00:00:00', new Date('2026-12-13T12:00:00'))).toBe(0);
    expect(calcInHospitalDays(null, new Date())).toBeNull();
    expect(calcInHospitalDays('khong-phai-ngay', new Date())).toBeNull();
  });

  it('buildDrgRecordFromData: hồ sơ 01000 dựng đúng record (age 25 từ "25 tuoi", zdList [0.001])', () => {
    const rec = buildDrgRecordFromData('01000', patient01000, diag01000, new Date('2026-12-13T12:00:00'));
    expect(rec.Index).toBe('01000');
    expect(rec.gender).toBe('1');
    expect(rec.age).toBe(25);
    expect(rec.dept).toBe('KS01');
    expect(rec.inHospitalTime).toBe(788);
    expect(rec.leavingType).toBe('1');
    expect(rec.zdList).toEqual(['0.001']);
    expect(rec.ssList).toEqual([]);
    expect(rec.ageDay).toBe(0);
    expect(rec.weight).toBe(0);
    expect(rec.version).toBe('chs_drg_11');
  });

  it('buildDrgRecordFromData: zdList sắp xếp theo ZdOrder (số), bỏ Zddm trống', () => {
    const diags: CenterDiag[] = [
      { Zyh: '01000', ZdOrder: '2', ZdType: '1', Zddm: 'K80.302', Zdmc: null, Zdrq: null, Zdys: null },
      { Zyh: '01000', ZdOrder: '1', ZdType: '1', Zddm: 'K83.109', Zdmc: null, Zdrq: null, Zdys: null },
      { Zyh: '01000', ZdOrder: '3', ZdType: '1', Zddm: '  ', Zdmc: null, Zdrq: null, Zdys: null },
    ];
    const rec = buildDrgRecordFromData('01000', patient01000, diags, new Date('2026-12-13T12:00:00'));
    expect(rec.zdList).toEqual(['K83.109', 'K80.302']);
  });

  it('buildDrgRecordFromData: thiếu BN → DrgRecordNotFoundError (BFF trả 404)', () => {
    expect(() => buildDrgRecordFromData('99999', undefined, diag01000, new Date())).toThrow(DrgRecordNotFoundError);
    expect(() => buildDrgRecordFromData('99999', undefined, diag01000, new Date())).toThrow(/Không tìm thấy hồ sơ/);
  });

  it('buildDrgRecordFromData: không có chẩn đoán → DrgRecordNotFoundError', () => {
    expect(() => buildDrgRecordFromData('01000', patient01000, [], new Date())).toThrow(DrgRecordNotFoundError);
    expect(() => buildDrgRecordFromData('01000', patient01000, [], new Date())).toThrow(/không có chẩn đoán/);
  });

  it('buildDrgRecordFromData: Age không parse được / DeptCode trống / Ryrq trống → lỗi rõ ràng', () => {
    expect(() => buildDrgRecordFromData('01000', { ...patient01000, Age: 'khong ro' }, diag01000, new Date())).toThrow(/tuổi/);
    expect(() => buildDrgRecordFromData('01000', { ...patient01000, DeptCode: '' }, diag01000, new Date())).toThrow(/mã khoa/);
    expect(() => buildDrgRecordFromData('01000', { ...patient01000, Ryrq: null }, diag01000, new Date())).toThrow(/ngày vào viện/);
  });
});

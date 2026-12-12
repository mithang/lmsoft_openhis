import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import { z } from 'zod';
import {
  ChargeCategorySchema,
  ChargeItemPageSchema,
  formatManageTimestamp,
  MedicinePageSchema,
  MedicineSchema,
} from '@/lib/manage-api';

/**
 * Unit test dot-62 — parse đúng mẫu raw JSON probe thật (/tmp/dot62-probe/).
 * Chỉ parse `BusData.data` (ApiClient đã unwrap envelope + check code 10000
 * ở tầng client). Không gọi mạng, không login.
 * Số liệu kỳ vọng lấy từ báo cáo probe dot-62 (§3):
 * nhóm 57, thuốc total 300, hạng mục total 23949, nhóm 04 total 16560,
 * chi tiết ypCode 00001904-1 = Aspirin; vật tư total 0 (DỪNG, không build).
 */

function probeData(file: string): unknown {
  const json = JSON.parse(fs.readFileSync(`/tmp/dot62-probe/${file}`, 'utf8')) as {
    BusData: { code: number; data: unknown };
  };
  expect(json.BusData.code).toBe(10000);
  return json.BusData.data;
}

describe('dot-62 — parse raw JSON probe WebAPI.Manage 8016', () => {
  it('ep1 GetChargeCategory: 57 nhóm, dòng đầu dlCode=104', () => {
    const rows = z.array(ChargeCategorySchema).parse(probeData('ep1-charge-category.json'));
    expect(rows).toHaveLength(57);
    expect(rows[0]?.dlCode).toBe('104');
    expect(rows[0]?.dlmc).toBe('Phi xet nghiem');
    expect(rows[0]?.dlId).toBe(2700);
  });

  it('ep2 GetMedicineList: 300 thuốc, dòng đầu Aspirin 00001904-1', () => {
    const rows = z.array(MedicineSchema).parse(probeData('ep2-medicine-list.json'));
    expect(rows).toHaveLength(300);
    expect(rows[0]?.ypCode).toBe('00001904-1');
    expect(rows[0]?.ypmc).toBe('Aspirin Vien bao tan o ruot');
    expect(rows[0]?.lsj).toBeCloseTo(6.968);
    expect(rows[0]?.pfj).toBeCloseTo(5.36);
    expect(rows[0]?.ybdm).toBe('XB01ACA056A012010501271');
    expect(rows[0]?.zt).toBe('1');
  });

  it('ep2b GetMedicineList ypdm=00001904-1: đúng 1 dòng (đường chi tiết thuốc)', () => {
    const rows = z.array(MedicineSchema).parse(probeData('ep2b-medicine-by-ypdm.json'));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.ypCode).toBe('00001904-1');
  });

  it('ep3 GetMedicinePage: total 300, 5 dòng/trang', () => {
    const page = MedicinePageSchema.parse(probeData('ep3-medicine-page.json'));
    expect(page.total).toBe(300);
    expect(page.rows).toHaveLength(5);
    expect(page.rows[0]?.ypCode).toBe('00001904-1');
  });

  it('ep3b GetMedicinePage keyword=00001904-1: total 1 (tìm theo mã chạy)', () => {
    const page = MedicinePageSchema.parse(probeData('ep3b-medicine-page-kw.json'));
    expect(page.total).toBe(1);
    expect(page.rows).toHaveLength(1);
  });

  it('ep5 GetChargeItemPage: total 23949, dòng đầu sfxmCode=20240613', () => {
    const page = ChargeItemPageSchema.parse(probeData('ep5-chargeitem-page.json'));
    expect(page.total).toBe(23949);
    expect(page.rows).toHaveLength(5);
    expect(page.rows[0]?.sfxmCode).toBe('20240613');
    expect(page.rows[0]?.dj).toBe(1.0);
    expect(page.rows[0]?.sfdlCode).toBe('04');
  });

  it('ep5b GetChargeItemPage code=04: total 16560 (lọc theo nhóm chạy)', () => {
    const page = ChargeItemPageSchema.parse(probeData('ep5b-chargeitem-page-code.json'));
    expect(page.total).toBe(16560);
    expect(page.rows.every((r) => r.sfdlCode === '04')).toBe(true);
  });

  it('ep7 GetMaterialItemPage: total 0 — vật tư DỪNG, không build', () => {
    const page = ChargeItemPageSchema.parse(probeData('ep7-material-page.json'));
    expect(page.total).toBe(0);
    expect(page.rows).toHaveLength(0);
  });

  it('formatManageTimestamp đúng format yyyy-MM-dd HH:mm:ss', () => {
    expect(formatManageTimestamp(new Date(2026, 11, 13, 3, 40, 5))).toBe('2026-12-13 03:40:05');
  });
});

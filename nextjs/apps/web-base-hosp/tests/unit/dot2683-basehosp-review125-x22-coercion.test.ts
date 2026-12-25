import { describe, expect, it } from 'vitest';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateSysChargeItemSubmit } from '@/lib/common-library-submit';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validateStaffSubmit } from '@/lib/staff-submit';
import { validateSysChargeItemAuditWrite } from '@/lib/sys-charge-item-audit-submit';
import { validatePharmacyWriteStrict } from '@/lib/pharmacy-write-strict';
import { validateSysWardBedSubmit } from '@/lib/sys-ward-bed-submit';

/**
 * dot-2683 review125 slice5 X-22/X-23: audit coercion ngày/số/
 * bool trong *-submit*.ts + *strict*.ts (trừ staff-export/
 * notice/session/base-api/base-bff). Lỗ tại base ab890e1df:
 * (1) Birthday staff chỉ kiểm ngày thật, giờ/phút/giây/offset
 * 99:99 qua được regex rồi Ent DateTime bind lỗi/ép lặng;
 * (2) decimal chuỗi >29 chữ số ý nghĩa (tràn decimal .NET,
 * tiền lệ project-submit isDecimalText) qua tier1/strict rồi
 * Number() mất chính xác / String() ra '1e+30' gửi upstream;
 * số JSON dạng mũ (1e21/1e-7) cũng thành chuỗi mũ;
 * (3) clearableText/scalar số JSON dạng mũ thành mã '1e+21'.
 * Khóa thêm hành vi đã đúng: ngày không thật, thập phân vào
 * int, bool lạ, fullwidth, khoảng trắng nội bộ fail-closed;
 * padding trim (kể cả NBSP/U+3000) nhất quán.
 */

const staff = (extra: Record<string, unknown>) => ({
  entity: {
    gh: 'NV01',
    Name: 'Nguyen Van A',
    py: 'NVA',
    zjlx: '1',
    Gender: 'true',
    ...extra,
  },
});

const chargeItem = (extra: Record<string, unknown>) => ({
  entity: {
    sfxmmc: 'Kham benh',
    sfxmCode: 'KB01',
    py: 'KB',
    zfxz: '1',
    jjcl: '2',
    dj: '50000',
    dw: 'Lan',
    sfdlCode: '01',
    ybbz: '1',
    mzzybz: '0',
    ...extra,
  },
});

const wardBed = (extra: Record<string, unknown>) => ({
  entity: {
    bqCode: 'BQ1',
    bfCode: 'P101',
    cwCode: 'G1',
    cwmc: 'Giuong 1',
    cwlx: '1',
    cwdj: '1',
    zt: '1',
    ...extra,
  },
});

const HUGE = '9'.repeat(40);
const PRECISE = '0.' + '1'.repeat(35);

describe('dot-2683 X-22/X-23 coercion ngay/so/bool', () => {
  it('Birthday: ngay khong that + gio/offset khong that bi chan', () => {
    for (const bad of [
      '2026-02-30',
      '2025-02-29',
      '2026-13-01',
      '2026-00-10',
      '1990-01-01T99:99:99',
      '1990-01-01 24:00',
      '1990-01-01T23:60',
      '1990-01-01T23:59:60',
      '1990-01-01T10:00:00+99:99',
      '1990-01-01T10:00:00+14:60',
      '１９９０-０１-０１',
      '1990/01/01',
    ]) {
      expect(validateStaffSubmit(staff({ Birthday: bad }))).toBe(
        'Trường Ngày sinh không hợp lệ',
      );
    }
    for (const ok of [
      '2024-02-29',
      '1990-01-01',
      '1990-01-01T23:59:59',
      '1990-01-01 10:00',
      '1990-01-01T10:00:00.123Z',
      '1990-01-01T10:00:00+07:00',
      ' 1990-01-01 ',
    ]) {
      expect(validateStaffSubmit(staff({ Birthday: ok }))).toBeNull();
    }
  });

  it('decimal tran 29 chu so / so mu bi chan tier1 + strict', () => {
    expect(validateSysChargeItemSubmit(chargeItem({ dj: HUGE }))).not.toBeNull();
    expect(
      validateSysChargeItemSubmit(chargeItem({ dj: PRECISE })),
    ).not.toBeNull();
    expect(validateSysChargeItemSubmit(chargeItem({ dj: 1e21 }))).not.toBeNull();
    expect(validateSysChargeItemSubmit(chargeItem({ dj: 1e-7 }))).not.toBeNull();
    expect(validateSysChargeItemSubmit(chargeItem({ dj: '1e5' }))).not.toBeNull();
    expect(validateSysChargeItemSubmit(chargeItem({ dj: '５００' }))).not.toBeNull();
    expect(validateSysChargeItemSubmit(chargeItem({ dj: '-5' }))).not.toBeNull();
    expect(validateSysChargeItemSubmit(chargeItem({ dj: ' 50000.50 ' }))).toBeNull();
    expect(validateSysChargeItemSubmit(chargeItem({ dj: 50000.5 }))).toBeNull();

    const core = (dj: unknown) => ({
      entity: { ...chargeItem({}).entity, dj },
    });
    expect(validateCoreSubmitStrict('SysChargeItem_SubmitForm', core(HUGE))).not.toBeNull();
    expect(validateCoreSubmitStrict('SysChargeItem_SubmitForm', core(1e21))).not.toBeNull();
    expect(validateCoreSubmitStrict('SysChargeItem_SubmitForm', core('50000'))).toBeNull();

    const catalog = (cwf: unknown) => ({
      entity: { ...wardBed({}).entity, cwf },
    });
    expect(
      validateCatalogSubmitStrict('SysWardBed_SubmitForm', catalog(HUGE)),
    ).not.toBeNull();
    expect(
      validateCatalogSubmitStrict('SysWardBed_SubmitForm', catalog('100.5')),
    ).toBeNull();

    expect(validateSysWardBedSubmit(wardBed({ cwf: HUGE }))).not.toBeNull();
    expect(validateSysWardBedSubmit(wardBed({ cwf: 1e21 }))).not.toBeNull();
    expect(validateSysWardBedSubmit(wardBed({ cwf: '100.5' }))).toBeNull();

    const kss = (jlfwBegin: unknown) => ({
      entity: { kssLevel1TypeId: '3', jlfwBegin },
    });
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', kss(HUGE)),
    ).not.toBeNull();
    expect(
      validatePharmacyWriteStrict('SysMedicine_SubmitKssForm', kss('0.5')),
    ).toBeNull();
  });

  it('ti le BHYT decimal qua chinh xac bi chan, 0..100 thuong qua', () => {
    const ybbl = (zfbl: unknown) => ({
      xmbm: 'KB01',
      xmmc: 'Kham benh',
      entityList: [{ xzId: '1', xzmc: 'BHYT', zfbl, fyxe: '0', cxbl: '0' }],
    });
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', ybbl(PRECISE)),
    ).not.toBeNull();
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', ybbl('80.5')),
    ).toBeNull();
  });

  it('clearableText so mu thanh ma rac bi chan, so thuong qua', () => {
    expect(validateSysChargeItemSubmit(chargeItem({ gg: 1e21 }))).not.toBeNull();
    expect(validateSysChargeItemSubmit(chargeItem({ gg: 123 }))).toBeNull();
    expect(validateSysChargeItemSubmit(chargeItem({ gg: '123' }))).toBeNull();
  });

  it('int/bool: thap phan vao int, bool la, fullwidth fail-closed', () => {
    for (const bad of ['5.5', '5.0', '1e3', '0x10', '５', '5 5', '+5', 5.5]) {
      expect(validateStaffSubmit(staff({ px: bad }))).toBe(
        'Trường Thứ tự phải là số nguyên',
      );
    }
    expect(validateStaffSubmit(staff({ px: ' 5 ' }))).toBeNull();
    expect(validateStaffSubmit(staff({ px: '\u00a05\u3000' }))).toBeNull();
    expect(validateStaffSubmit(staff({ px: -3 }))).toBeNull();

    for (const bad of ['yes', '2', 'ｔｒｕｅ', 'true false', 2]) {
      expect(validateStaffSubmit(staff({ zt: bad }))).not.toBeNull();
    }
    for (const ok of ['1', '0', ' TRUE ', 'off', true, 1]) {
      expect(validateStaffSubmit(staff({ zt: ok }))).toBeNull();
    }
    expect(validateStaffSubmit(staff({ Gender: 'yes' }))).not.toBeNull();
    expect(validateStaffSubmit(staff({ Gender: ' FALSE ' }))).toBeNull();
  });
});

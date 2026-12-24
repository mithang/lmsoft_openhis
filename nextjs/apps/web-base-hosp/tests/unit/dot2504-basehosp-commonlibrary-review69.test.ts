import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  validateChargeCategorySubmit,
  validateSysChargeItemRead,
  validateSysChargeItemSubmit,
} from '../../src/lib/common-library-submit';
import { SysChargeItemGridRowSchema } from '../../src/lib/base-api';

/**
 * dot-2504 review69 slice1 CommonLibrary A035 ChargeItemForm +
 * A041 SysCommonChargeCategoryForm. Gốc: ChargeItemForm submit
 * /SysChargeItem/SubmitForm?keyValue (organizeId='*'), preload
 * /SysChargeItem/GetFormJson, lưới gridList4 keyword/sfdl/zt='';
 * SysCommonChargeCategoryForm submit /ChargeCategory/SubmitForm
 * ?orgId=*&keyValue, preload GetFormJson orgId='*'. HOSP.API
 * SysChargeItem_GetGridJson P(r,"sfdl")/P(r,"zt")/Keyword(r)
 * (keyword/keyWord/key ưu tiên lặng lẽ, P ép object/mảng/bool
 * thành chuỗi), GetFormJson KeyInt(r) thiếu khóa -> null giả;
 * submit Ent overlay + ApplyFlag + ForceIdentity (chỉ đóng
 * OrganizeId/CreatorCode/LastModifierCode) nên audit-date/
 * flCode/iswzsame/sfdlmc/fjmc client khai + khóa keyValue/id/
 * entity-id lệch nhau + trùng field khác hoa/thường đều lọt.
 * ChargeCategory đọc đã fail-closed dot-2496, submit required
 * dot-2457/2476 — slice này bổ sung đọc SysChargeItem + cắt
 * audit/identity/computed + khóa nhất quán cho cả 2 form +
 * typed cột VO lưới sfdlmc/isSynch (SQL a.* + b.dlmc sfdlmc +
 * case isSynch). Không ghi DB/login/upstream.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const chargeItem = () => ({
  entity: {
    sfxmmc: ' Khám bệnh ',
    sfxmCode: 'KB01',
    py: 'KB',
    zfxz: '1',
    jjcl: '2',
    dj: '50000',
    dw: 'Lần',
    sfdlCode: '01',
    ybbz: '1',
    mzzybz: '0',
  } as Record<string, unknown>,
});

const category = () => ({
  entity: {
    dlmc: 'Phí khám',
    dlCode: '01',
    py: 'PK',
    dllb: '2',
    fjCode: '1002',
    mzzybz: '0',
  } as Record<string, unknown>,
});

describe('dot-2504 A035 đọc SysChargeItem fail-closed', () => {
  it('lưới: keyword alias xung đột/zt lạ/sfdl lệch/page-rows rác bị chặn', () => {
    expect(
      validateSysChargeItemRead('SysChargeItem_GetGridJson', {
        keyword: 'khám',
        keyWord: 'xét nghiệm',
      }),
    ).not.toBeNull();
    expect(
      validateSysChargeItemRead('SysChargeItem_GetGridJson', { zt: '2' }),
    ).not.toBeNull();
    expect(
      validateSysChargeItemRead('SysChargeItem_GetGridJson', {
        sfdl: { code: '01' },
      }),
    ).not.toBeNull();
    expect(
      validateSysChargeItemRead('SysChargeItem_GetGridJson', { page: '0' }),
    ).not.toBeNull();
    expect(
      validateSysChargeItemRead('SysChargeItem_GetGridJson', { rows: 501 }),
    ).not.toBeNull();
    expect(
      validateSysChargeItemRead('SysChargeItem_GetGridJson', {
        keyword: ['khám'],
      }),
    ).not.toBeNull();
  });

  it('lưới hợp lệ: trim, chỉ giữ tham số gốc + orgScope BFF cấp', () => {
    const payload: Record<string, unknown> = {
      keyword: ' khám ',
      sfdl: ' 01 ',
      zt: '',
      page: '2',
      rows: '20',
      orgScope: '*',
      CreatorCode: 'gia-mao',
      la: 1,
    };
    expect(validateSysChargeItemRead('SysChargeItem_GetGridJson', payload)).toBeNull();
    expect(payload).toEqual({
      keyword: 'khám',
      sfdl: '01',
      page: 2,
      rows: 20,
      orgScope: '*',
    });
  });

  it('form: thiếu khóa/khóa 0/khóa xung đột bị chặn, hợp lệ chỉ giữ keyValue', () => {
    expect(validateSysChargeItemRead('SysChargeItem_GetFormJson', {})).not.toBeNull();
    expect(
      validateSysChargeItemRead('SysChargeItem_GetFormJson', { keyValue: 0 }),
    ).not.toBeNull();
    expect(
      validateSysChargeItemRead('SysChargeItem_GetFormJson', {
        keyValue: 5,
        id: 7,
      }),
    ).not.toBeNull();
    const payload: Record<string, unknown> = {
      keyValue: '5',
      id: 5,
      orgScope: '*',
      la: 'x',
    };
    expect(validateSysChargeItemRead('SysChargeItem_GetFormJson', payload)).toBeNull();
    expect(payload).toEqual({ keyValue: 5, orgScope: '*' });
  });
});

describe('dot-2504 A035/A041 submit cắt audit/identity + khóa nhất quán', () => {
  it('A035: audit/computed/field lạ bị cắt, required gốc giữ nguyên', () => {
    const payload = chargeItem() as Record<string, unknown>;
    Object.assign(payload.entity as object, {
      CreateTime: '2099-01-01',
      LastModifyTime: '2099-01-01',
      LastYBUploadTime: '2099-01-01',
      CreatorCode: 'gia-mao',
      LastModifierCode: 'gia-mao',
      OrganizeId: 'org-khac',
      flCode: '99',
      iswzsame: '1',
      sfdlmc: 'Tên giả',
      la: 'x',
    });
    payload.orgScope = '*';
    payload.laTop = 1;
    expect(validateSysChargeItemSubmit(payload)).toBeNull();
    const entity = payload.entity as Record<string, unknown>;
    for (const k of [
      'CreateTime',
      'LastModifyTime',
      'LastYBUploadTime',
      'CreatorCode',
      'LastModifierCode',
      'OrganizeId',
      'flCode',
      'iswzsame',
      'sfdlmc',
      'la',
    ]) {
      expect(entity).not.toHaveProperty(k);
    }
    expect(entity.sfxmmc).toBe('Khám bệnh');
    expect(payload).not.toHaveProperty('laTop');
    expect(payload.orgScope).toBe('*');
  });

  it('A035: khóa xung đột/entity-id lệch/khai khi tạo/trùng case lệch bị chặn', () => {
    expect(
      validateSysChargeItemSubmit({ ...chargeItem(), keyValue: 5, id: 7 }),
    ).not.toBeNull();
    const mismatch = chargeItem();
    mismatch.entity.sfxmId = 9;
    expect(
      validateSysChargeItemSubmit({ ...mismatch, keyValue: 5 }),
    ).not.toBeNull();
    const onCreate = chargeItem();
    onCreate.entity.sfxmId = 9;
    expect(validateSysChargeItemSubmit(onCreate)).not.toBeNull();
    const dup = chargeItem();
    dup.entity.SFXMMC = 'Tên khác';
    expect(validateSysChargeItemSubmit(dup)).not.toBeNull();
    const okEdit = chargeItem();
    okEdit.entity.sfxmId = 5;
    expect(validateSysChargeItemSubmit({ ...okEdit, keyValue: '5' })).toBeNull();
    // sfdlCode='13' JS gốc hiện trSSDJ + required ssdj khi tạo mới.
    const surgery = chargeItem();
    surgery.entity.sfdlCode = '13';
    expect(validateSysChargeItemSubmit(surgery)).not.toBeNull();
    surgery.entity.ssdj = '2';
    expect(validateSysChargeItemSubmit(surgery)).toBeNull();
  });

  it('A041: audit/fjmc/field lạ bị cắt, ParentId tự tham chiếu bị chặn', () => {
    const payload = category() as Record<string, unknown>;
    Object.assign(payload.entity as object, {
      CreateTime: '2099-01-01',
      LastModifyTime: '2099-01-01',
      CreatorCode: 'gia-mao',
      OrganizeId: 'org-khac',
      fjmc: 'Tên giả',
      la: 1,
    });
    payload.orgScope = '*';
    expect(validateChargeCategorySubmit(payload)).toBeNull();
    const entity = payload.entity as Record<string, unknown>;
    for (const k of ['CreateTime', 'LastModifyTime', 'CreatorCode', 'OrganizeId', 'fjmc', 'la']) {
      expect(entity).not.toHaveProperty(k);
    }
    const selfParent = category();
    selfParent.entity.ParentId = 5;
    expect(
      validateChargeCategorySubmit({ ...selfParent, keyValue: 5 }),
    ).not.toBeNull();
    const mismatch = category();
    mismatch.entity.dlId = 9;
    expect(
      validateChargeCategorySubmit({ ...mismatch, keyValue: 5 }),
    ).not.toBeNull();
    expect(
      validateChargeCategorySubmit({ ...category(), keyValue: 5, id: 7 }),
    ).not.toBeNull();
  });
});

describe('dot-2504 typed lưới + đăng ký BFF', () => {
  const row = {
    sfxmId: 1,
    sfxmCode: 'KB01',
    sfxmmc: 'Khám bệnh',
    sfdlCode: '01',
    badlCode: null,
    nbdlCode: null,
    OrganizeId: '*',
    py: 'KB',
    dw: 'Lần',
    dj: 50000,
    flCode: null,
    zfbl: 0,
    zfxz: '1',
    mzzybz: '0',
    ssbz: '1',
    tsbz: '0',
    sfbz: '1',
    ybdm: null,
    wjdm: null,
    CreatorCode: '000000',
    CreateTime: '2026-01-01T00:00:00',
    LastModifyTime: null,
    LastModifierCode: null,
    px: null,
    zt: '1',
    duration: null,
    bz: null,
    dwjls: 1,
    jjcl: 2,
    zxks: null,
    gg: null,
    LastYBUploadTime: null,
    ssdj: null,
    sqlx: null,
    ybbz: '1',
    xnhybdm: null,
    gjybdm: null,
    cxjje: null,
    pzwh: null,
    sccj: null,
    gjybmc: null,
    iswzsame: null,
    sfdlmc: 'Phí khám',
    isSynch: '2',
  };

  it('cột VO sfdlmc/isSynch typed fail-closed, dòng thật qua', () => {
    expect(SysChargeItemGridRowSchema.safeParse(row).success).toBe(true);
    expect(
      SysChargeItemGridRowSchema.safeParse({ ...row, sfdlmc: 1 }).success,
    ).toBe(false);
    expect(
      SysChargeItemGridRowSchema.safeParse({ ...row, isSynch: true }).success,
    ).toBe(false);
    expect(
      SysChargeItemGridRowSchema.safeParse({ ...row, sfdlmc: undefined })
        .success,
    ).toBe(false);
  });

  it('BFF đăng ký validator đọc + base-api đăng ký schema lưới', () => {
    const bff = read('src/lib/base-bff.ts');
    expect(bff).toContain('validateSysChargeItemRead');
    expect(bff).toContain("action === 'SysChargeItem_GetGridJson'");
    expect(bff).toContain("action === 'SysChargeItem_GetFormJson'");
    const api = read('src/lib/base-api.ts');
    expect(api).toContain('SysChargeItem_GetGridJson: SysChargeItemGridRowSchema');
  });
});

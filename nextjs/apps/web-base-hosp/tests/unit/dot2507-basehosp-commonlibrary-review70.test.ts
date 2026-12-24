import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  validateSysMedicalOrderFrequencyRead,
  validateSysMedicalOrderFrequencySubmit,
  validateSysMedicineRead,
  validateSysMedicineSubmit,
} from '../../src/lib/common-library-submit';

/**
 * dot-2507 review70 slice1 CommonLibrary A042
 * SysCommonMedicineAdd/A043 SysCommonStuffAdd (preload
 * /CommonLibrary/GetFormJson, lưới gridList1/3, submit
 * /SysMedicine/submitForm?keyValue OrganizeId='*' + p/ypCode)
 * + A044 SysMedicalOrderFrequencyForm (preload GetFormJson
 * yzpcId/orgId, lưới gridList5, submit SubmitForm?yzpcId).
 * HOSP.API: CommonLibrary_GetGridJson P zt/ypflCode/ypgg/ycmc/
 * dlCode/zxyfl + Keyword, SysMedicine_GetGridJson P zt/
 * ypflCode + Keyword, GetFormJson KeyInt thiếu khóa -> null
 * giả; submit Ent overlay + ForceIdentity (chỉ đóng
 * OrganizeId/Creator/LastModifier) nên audit-date/computed
 * sfdlMc/ypflMc/mryfmc/isSynch client khai, khóa keyValue/id/
 * entity.ypId lệch nhau (entity-id đơn độc còn giả sửa để
 * bypass required tạo mới), trùng field khác hoa/thường,
 * kcyjz/ybdj lệch dạng đều lọt. A044 đọc/submit đã khóa/enum
 * dot-2487 nhưng còn field lạ/audit/top-level rác + page/rows
 * ép thầm. Pattern guard dot-2504 A035/A041. Không DB/login.
 */

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const medicine = () => ({
  entity: {
    ypmc: ' Paracetamol ',
    py: 'PCM',
    dlCode: '01',
    ypCode: 'YP01',
    ypgg: '500mg',
    jldw: 'Viên',
    jl: '1',
    ybbz: '1',
    zfxz: '1',
    lsj: '1000',
    zycldw: 'Viên',
    mzcldw: 'Viên',
    bzdw: 'Hộp',
    jzlx: '1',
    jybz: '1',
    jx: '01',
    zycls: '1',
    mzcls: '1',
    bzs: '10',
    isKss: '0',
    kssId: '',
  } as Record<string, unknown>,
});

const frequency = () => ({
  entity: {
    yzpcmc: 'Mỗi ngày 3 lần',
    yzpcmcsm: 'mỗi ngày 3 lần',
    yzpcCode: 'QD3',
    zxcs: '3',
    zxzq: '1',
    zxzqdw: '1',
    zbz: '1',
    zxsj: '8-12-16',
  } as Record<string, unknown>,
});

describe('dot-2507 A042/A043 đọc thuốc/thư viện chung fail-closed', () => {
  it('lưới: keyword alias xung đột/zt/zxyfl lạ/object/page-rows rác chặn', () => {
    expect(
      validateSysMedicineRead('CommonLibrary_GetGridJson', {
        keyword: 'para',
        keyWord: 'amox',
      }),
    ).not.toBeNull();
    expect(
      validateSysMedicineRead('CommonLibrary_GetGridJson', { zt: '2' }),
    ).not.toBeNull();
    expect(
      validateSysMedicineRead('CommonLibrary_GetGridJson', { zxyfl: '02' }),
    ).not.toBeNull();
    expect(
      validateSysMedicineRead('CommonLibrary_GetGridJson', {
        dlCode: '18',
        zxyfl: '01',
      }),
    ).not.toBeNull();
    expect(
      validateSysMedicineRead('SysMedicine_GetGridJson', {
        ypflCode: { code: '01' },
      }),
    ).not.toBeNull();
    expect(
      validateSysMedicineRead('SysMedicine_GetGridJson', { page: '0' }),
    ).not.toBeNull();
    expect(
      validateSysMedicineRead('SysMedicine_GetGridJson', { rows: 501 }),
    ).not.toBeNull();
    expect(
      validateSysMedicineRead('CommonLibrary_GetGridJson', {
        keyword: ['para'],
      }),
    ).not.toBeNull();
  });

  it('lưới hợp lệ: trim, chỉ giữ tham số gốc + orgScope BFF cấp', () => {
    const payload: Record<string, unknown> = {
      keyword: ' para ',
      zt: '1',
      ypflCode: ' 01 ',
      ypgg: ' 500mg ',
      ycmc: ' Nhà máy A ',
      dlCode: '18',
      page: '2',
      rows: '20',
      orgScope: '*',
      CreatorCode: 'gia-mao',
      la: 1,
    };
    expect(validateSysMedicineRead('CommonLibrary_GetGridJson', payload)).toBeNull();
    expect(payload).toEqual({
      keyword: 'para',
      zt: '1',
      ypflCode: '01',
      ypgg: '500mg',
      ycmc: 'Nhà máy A',
      dlCode: '18',
      page: 2,
      rows: 20,
      orgScope: '*',
    });
    const normal: Record<string, unknown> = {
      keyword: 'para',
      zt: '',
      ypflCode: '01',
      dlCode: '18', // không phải tham số SysMedicine_GetGridJson
      page: 1,
      rows: 20,
    };
    expect(validateSysMedicineRead('SysMedicine_GetGridJson', normal)).toBeNull();
    expect(normal).toEqual({
      keyword: 'para',
      ypflCode: '01',
      page: 1,
      rows: 20,
    });
  });

  it('form: thiếu khóa/khóa 0/xung đột chặn, hợp lệ chỉ giữ keyValue', () => {
    expect(validateSysMedicineRead('CommonLibrary_GetFormJson', {})).not.toBeNull();
    expect(
      validateSysMedicineRead('SysMedicine_GetFormJson', { keyValue: 0 }),
    ).not.toBeNull();
    expect(
      validateSysMedicineRead('CommonLibrary_GetFormJson', {
        keyValue: 5,
        id: 9,
      }),
    ).not.toBeNull();
    const payload: Record<string, unknown> = {
      KeyValue: ' 5 ',
      orgScope: '*',
      la: 'x',
    };
    expect(validateSysMedicineRead('CommonLibrary_GetFormJson', payload)).toBeNull();
    expect(payload).toEqual({ keyValue: 5, orgScope: '*' });
  });

  it('BFF đăng ký validator đọc 4 action', () => {
    const bff = read('src/lib/base-bff.ts');
    expect(bff).toContain('validateSysMedicineRead');
    for (const a of [
      'SysMedicine_GetGridJson',
      'SysMedicine_GetFormJson',
      'CommonLibrary_GetGridJson',
      'CommonLibrary_GetFormJson',
    ]) {
      expect(bff).toContain(`action === '${a}'`);
    }
  });
});

describe('dot-2507 A042/A043 submit cắt audit/computed, khóa nhất quán', () => {
  it('hợp lệ: cắt audit/identity/computed/field lạ + top-level rác', () => {
    const payload: Record<string, unknown> = {
      ...medicine(),
      orgScope: '*',
      laTop: 'x',
    };
    Object.assign(payload.entity as Record<string, unknown>, {
      CreatorCode: 'gia-mao',
      CreateTime: '2000-01-01',
      LastModifierCode: 'gia-mao',
      LastModifyTime: '2000-01-01',
      LastYBUploadTime: '2000-01-01',
      OrganizeId: 'org-khac',
      TopOrganizeId: 'org-khac',
      sfdlMc: 'Nhóm giả',
      ypflMc: 'Phân loại giả',
      mryfmc: 'Cách dùng giả',
      isSynch: '1',
      ybdj: '999',
      la: 'x',
    });
    expect(validateSysMedicineSubmit(payload)).toBeNull();
    const entity = payload.entity as Record<string, unknown>;
    for (const k of [
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
      'LastYBUploadTime',
      'OrganizeId',
      'TopOrganizeId',
      'sfdlMc',
      'ypflMc',
      'mryfmc',
      'isSynch',
      'ybdj',
      'la',
    ]) {
      expect(entity).not.toHaveProperty(k);
    }
    expect(payload).not.toHaveProperty('laTop');
    expect(payload.orgScope).toBe('*');
    expect(entity.ypmc).toBe('Paracetamol');
  });

  it('khóa lệch/entity-id đơn độc/trùng field khác hoa-thường chặn', () => {
    // entity.ypId đơn độc giả sửa bypass required tạo mới.
    expect(
      validateSysMedicineSubmit({ entity: { ypId: 9, lsj: 1000 } }),
    ).not.toBeNull();
    expect(
      validateSysMedicineSubmit({
        keyValue: 5,
        entity: { ypId: 9, lsj: 1000 },
      }),
    ).not.toBeNull();
    expect(
      validateSysMedicineSubmit({
        keyValue: 5,
        id: 9,
        entity: { lsj: 1000 },
      }),
    ).not.toBeNull();
    const dup = medicine();
    (dup.entity as Record<string, unknown>).YPMC = 'Khác';
    expect(validateSysMedicineSubmit(dup)).not.toBeNull();
    // Sửa đúng khóa qua, vắng required giữ overlay cũ.
    const edit: Record<string, unknown> = {
      keyValue: '9',
      entity: { ypId: '9', lsj: 1200 },
    };
    expect(validateSysMedicineSubmit(edit)).toBeNull();
    expect(edit.keyValue).toBe(9);
  });

  it('kcyjz typed int, computed lệch dạng object/bool chặn', () => {
    const ok = medicine();
    (ok.entity as Record<string, unknown>).kcyjz = '10';
    expect(validateSysMedicineSubmit(ok)).toBeNull();
    expect((ok.entity as Record<string, unknown>).kcyjz).toBe(10);
    const bad = medicine();
    (bad.entity as Record<string, unknown>).kcyjz = { x: 1 };
    expect(validateSysMedicineSubmit(bad)).not.toBeNull();
    const bad2 = medicine();
    (bad2.entity as Record<string, unknown>).sfdlMc = { x: 1 };
    expect(validateSysMedicineSubmit(bad2)).not.toBeNull();
  });

  it('p/ypCode kèm gốc: ypCode lệch entity/object chặn, khớp qua', () => {
    expect(
      validateSysMedicineSubmit({ ...medicine(), ypCode: 'YP99' }),
    ).not.toBeNull();
    expect(
      validateSysMedicineSubmit({ ...medicine(), ypCode: { x: 1 } }),
    ).not.toBeNull();
    const ok: Record<string, unknown> = {
      ...medicine(),
      ypCode: ' YP01 ',
      p: ['KHO1'],
    };
    expect(validateSysMedicineSubmit(ok)).toBeNull();
    expect(ok.ypCode).toBe('YP01');
    expect(ok.p).toEqual(['KHO1']);
  });
});

describe('dot-2507 A044 tần suất đọc/submit fail-closed', () => {
  it('đọc lưới: keyword dài/page-rows rác chặn, hợp lệ chỉ giữ gốc', () => {
    expect(
      validateSysMedicalOrderFrequencyRead(
        'SysMedicalOrderFrequency_GetGridJson',
        { keyword: 'x'.repeat(201) },
      ),
    ).not.toBeNull();
    expect(
      validateSysMedicalOrderFrequencyRead(
        'SysMedicalOrderFrequency_GetGridJson',
        { page: 'abc' },
      ),
    ).not.toBeNull();
    const payload: Record<string, unknown> = {
      keyword: ' QD ',
      page: '1',
      rows: '20',
      orgScope: '*',
      la: 1,
    };
    expect(
      validateSysMedicalOrderFrequencyRead(
        'SysMedicalOrderFrequency_GetGridJson',
        payload,
      ),
    ).toBeNull();
    expect(payload).toEqual({
      keyword: 'QD',
      page: 1,
      rows: 20,
      orgScope: '*',
    });
  });

  it('đọc form/xóa: chỉ giữ keyValue, entity khóa lệch chặn', () => {
    const payload: Record<string, unknown> = {
      yzpcId: '5',
      entity: { yzpcId: 5 },
      la: 'x',
    };
    expect(
      validateSysMedicalOrderFrequencyRead(
        'SysMedicalOrderFrequency_DeleteForm',
        payload,
      ),
    ).toBeNull();
    expect(payload).toEqual({ keyValue: 5 });
    expect(
      validateSysMedicalOrderFrequencyRead(
        'SysMedicalOrderFrequency_GetFormJson',
        { keyValue: 5, entity: { yzpcId: 9 } },
      ),
    ).not.toBeNull();
  });

  it('submit: cắt audit/field lạ/top rác, trùng field lệch chặn', () => {
    const payload: Record<string, unknown> = {
      ...frequency(),
      orgScope: '*',
      laTop: 'x',
    };
    Object.assign(payload.entity as Record<string, unknown>, {
      CreatorCode: 'gia-mao',
      CreateTime: '2000-01-01',
      OrganizeId: 'org-khac',
      la: 'x',
    });
    expect(validateSysMedicalOrderFrequencySubmit(payload)).toBeNull();
    const entity = payload.entity as Record<string, unknown>;
    for (const k of ['CreatorCode', 'CreateTime', 'OrganizeId', 'la']) {
      expect(entity).not.toHaveProperty(k);
    }
    expect(payload).not.toHaveProperty('laTop');
    const dup = frequency();
    (dup.entity as Record<string, unknown>).YZPCMC = 'Khác';
    expect(validateSysMedicalOrderFrequencySubmit(dup)).not.toBeNull();
    // id đơn độc vẫn không phải khóa sửa (dot-2487 giữ nguyên).
    expect(
      validateSysMedicalOrderFrequencySubmit({
        id: 5,
        entity: { zxsj: '8-16' },
      }),
    ).not.toBeNull();
  });
});

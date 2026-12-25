import { describe, expect, it } from 'vitest';
import { isBadKeyText } from '@/lib/alias-guard';
import { validateAuthOrganizeWrite } from '@/lib/auth-organize-submit';
import { validateCatalogSubmitStrict } from '@/lib/catalog-submit-strict';
import { validateConsultWrite } from '@/lib/consult-submit';
import { validateCoreSubmitStrict } from '@/lib/core-submit-strict';
import { validateDeleteFormWrite } from '@/lib/delete-form-submit';
import { validateDeptUserWrite } from '@/lib/department-user-submit';
import { validateModuleButtonSubmit } from '@/lib/module-submit';
import { validateReportManagementWrite } from '@/lib/report-management-submit';
import { validateSysChargeItemAuditWrite } from '@/lib/sys-charge-item-audit-submit';

/**
 * dot-2706 review129 slice4 X-22/X-23: họ khóa/FK chứa ký tự
 * ẩn/fullwidth/bidi chưa hardened. isBadKeyText (alias-guard +
 * 2 bản sao core/catalog strict) chỉ chặn whitespace/phẩy/
 * control C0/zero-width 200B-200D/'&nbsp;', trong khi
 * audit-display dot-2702 đã coi fullwidth FF01-FF65/FFE0-FFEF
 * + bidi 202A-202E/2066-2069 là identity không thể tồn tại và
 * họ notice đã liệt kê tập ký tự ẩn đầy đủ (00AD/061C/180E/
 * 200E-200F/2060-206F/FE00-FE0F/FFA0/FFF9-FFFB/tag astral).
 * Mã 'ＫＳ０１'/'gh\u20601'/'role\u202e1' nhìn như mã thật
 * nhưng SQL CI không khớp FK thật nào: tạo quan hệ mồ côi/
 * bản ghi không selector nào tham chiếu nổi, hoặc khóa sửa
 * trỏ bản ghi không tồn tại. sys-charge-item-audit codeText
 * và module-submit strictId còn yếu hơn: chỉ /[\s,]/ nên cả
 * zero-width cũng lọt xzId/xmbm/ModuleId.
 * Planning/Review (senior tự approve): mở rộng đúng tập ký tự
 * ẩn/fullwidth/bidi vào isBadKeyText 3 bản + 2 chỗ /[\s,]/
 * thuần; không chặn dấu tiếng Việt/CJK/'*'/'-_.' trong mã
 * legacy, không chạm trường text/tên. Xóa-chủ-đích ''/[]
 * giữ nguyên như gốc.
 */

const HIDDEN = [
  'ＫＳ０１', // fullwidth
  'KS\u206001', // word joiner
  'KS\u00ad01', // soft hyphen
  'KS\u202e01', // bidi override
  'KS\u206601', // bidi isolate
  'KS\u061c01', // arabic letter mark
  'KS\u180e01', // mongolian vowel separator
  'KS\ufe0f01', // variation selector
  'KS\uffa001', // halfwidth filler
  'KS\u{e0041}01', // tag astral
  'KS\u008501', // C1 control
];

describe('dot-2706 X-22 khóa/FK ký tự ẩn/fullwidth/bidi', () => {
  it('isBadKeyText chặn tập ẩn/fullwidth, giữ mã legacy sạch', () => {
    for (const bad of HIDDEN) expect(isBadKeyText(bad)).toBe(true);
    for (const ok of ['KS01', 'BV-01_2.3', '*', 'Khoa01', 'MÃ01']) {
      expect(isBadKeyText(ok)).toBe(false);
    }
  });

  it('consult/auth-organize: FK fullwidth/ẩn bị chặn, xóa [] giữ', () => {
    expect(
      validateConsultWrite('Consult_CreateExpertConsult', {
        ksCode: 'ＫＳ０１',
        expert: 'gh1',
      }),
    ).not.toBeNull();
    expect(
      validateConsultWrite('Consult_CreateExpertConsult', {
        ksCode: 'KS01',
        expert: ['gh\u20601'],
      }),
    ).not.toBeNull();
    expect(
      validateConsultWrite('Consult_CreateExpertConsult', {
        ksCode: 'KS01',
        expert: 'gh1,gh2',
      }),
    ).toBeNull();
    const update = 'ModuleButton_UpdateAuthOrganizeList';
    expect(
      validateAuthOrganizeWrite(update, {
        keyValue: 'btn-1',
        orgList: ['ｏｒｇ1'],
      }),
    ).not.toBeNull();
    expect(
      validateAuthOrganizeWrite(update, {
        keyValue: 'btn\u00ad1',
        orgList: ['org-1'],
      }),
    ).not.toBeNull();
    // Xóa hết ủy quyền chủ đích [] tường minh vẫn qua như gốc.
    expect(
      validateAuthOrganizeWrite(update, { keyValue: 'btn-1', orgList: [] }),
    ).toBeNull();
  });

  it('delete-form/dept-user/report: khóa đích ẩn/fullwidth bị chặn', () => {
    expect(
      validateDeleteFormWrite('Role_DeleteForm', {
        keyValue: 'role\u202e1',
      }),
    ).not.toBeNull();
    expect(
      validateDeptUserWrite('User_DisabledAccount', { keyValue: 'ｕ-1' }),
    ).not.toBeNull();
    const detail = {
      entity: {
        ReportID: 7,
        HospitalCode: 'BV01',
        ReportName: 'Báo cáo',
        ReportCode: 'BC01',
        SystemCode: 'SYS01',
      },
    };
    expect(
      validateReportManagementWrite('ReportManagement_SubmitForm', {
        entity: { ...detail.entity, SystemCode: 'ＳＹＳ０１' },
      }),
    ).not.toBeNull();
    expect(
      validateReportManagementWrite('ReportManagement_SubmitForm', {
        entity: { ...detail.entity, ReportCode: 'BC\ufe0f01' },
      }),
    ).not.toBeNull();
    // HospitalCode '*' dữ liệu gốc + mã sạch vẫn qua.
    expect(
      validateReportManagementWrite('ReportManagement_SubmitForm', {
        entity: { ...detail.entity, HospitalCode: '*' },
      }),
    ).toBeNull();
  });

  it('core/catalog strict: FK entity fullwidth/ẩn bị chặn', () => {
    expect(
      validateCatalogSubmitStrict('SysDiagnosis_SubmitForm', {
        entity: { zdmc: 'Chan doan', icd10: 'Ａ０１' },
      }),
    ).not.toBeNull();
    expect(
      validateCatalogSubmitStrict('SysDiagnosis_SubmitForm', {
        entity: { zdmc: 'Chan doan', icd10: 'A01' },
      }),
    ).toBeNull();
    expect(
      validateCoreSubmitStrict('ModuleButton_SubmitForm', {
        entity: { ModuleId: 'mod\u20601', Code: 'BTN01', Name: 'Nut' },
      }),
    ).not.toBeNull();
  });

  it('charge-item-audit/module tier1: zero-width/fullwidth không lọt', () => {
    const row = {
      xzId: 'XZ01',
      xzmc: 'BHYT',
      zfbl: '20',
      fyxe: '0',
      cxbl: '0',
    };
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', {
        xmbm: 'KB01',
        xmmc: 'Kham benh',
        entityList: [{ ...row, xzId: 'XZ\u200b01' }],
      }),
    ).not.toBeNull();
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', {
        xmbm: 'ＫＢ０１',
        xmmc: 'Kham benh',
        entityList: [row],
      }),
    ).not.toBeNull();
    expect(
      validateSysChargeItemAuditWrite('SysChargeItem_SaveYbblValue', {
        xmbm: 'KB01',
        xmmc: 'Kham benh',
        entityList: [{ ...row }],
      }),
    ).toBeNull();
    expect(
      validateModuleButtonSubmit({
        entity: { ModuleId: 'ｍｏｄ1', Name: 'Nut', Code: 'BTN01' },
      }),
    ).not.toBeNull();
    expect(
      validateModuleButtonSubmit({
        keyValue: 'btn\u20601',
        entity: { ModuleId: 'mod1', Name: 'Nut', Code: 'BTN01' },
      }),
    ).not.toBeNull();
    expect(
      validateModuleButtonSubmit({
        entity: { ModuleId: 'mod1', Name: 'Nut', Code: 'BTN01' },
      }),
    ).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { validateAuthOrganizeWrite } from '@/lib/auth-organize-submit';
import { validateConsultWrite } from '@/lib/consult-submit';
import { validateDeleteFormWrite } from '@/lib/delete-form-submit';
import { validateDeptUserWrite } from '@/lib/department-user-submit';
import { validateReportManagementWrite } from '@/lib/report-management-submit';

/**
 * dot-2662 review121 slice3: X-22/X-23 residual dot-2659 —
 * họ validator riêng ngoài strict tier (ReportManagement 5 +
 * Consult 2 + AuthOrganize 6 + DeleteForm 11 + DeptUser 3 =
 * 27 action ghi) chưa áp guard alias gấp. matchingKeys chỉ
 * lower-case nên alias padded/fullwidth/zero-width bị cắt
 * lặng lẽ khi prune allowlist (hoặc lọt nguyên top-level
 * ReportManagement, backend P/Ent bỏ qua): ' orgList' cạnh
 * orgList=[] thành xóa sạch ủy quyền ModuleButton, ' Type'
 * =update mất thành Insert trùng báo cáo, alias khóa/đích
 * padded cạnh khóa thật lệch giá trị mơ hồ đích xóa/khóa
 * tài khoản/cờ BHYT, ' CreatorCode' biến mất. Mã FK/chuỗi
 * khóa nhận zero-width/control/'&nbsp;'/phẩy (gh mảng,
 * ksCode, org Id, mã hệ thống/báo cáo) thành FK không thể
 * tồn tại.
 *
 * Hợp lệ giữ nguyên: alias hoa/thường thật, audit đúng tên
 * cắt như cũ, mã sạch, orgList [] tường minh ModuleButton,
 * HospitalCode '*' dữ liệu gốc.
 */

describe('dot-2662 review121 X-22/X-23 alias họ validator riêng', () => {
  it('auth-organize: alias gấp keyValue/orgList/audit bị chặn', () => {
    const update = 'ModuleButton_UpdateAuthOrganizeList';
    expect(
      validateAuthOrganizeWrite(update, { keyValue: 'btn-1', orgList: [] }),
    ).toBeNull();
    // orgList padded cạnh [] tường minh: cắt lặng = xóa sạch
    // ủy quyền dù ý định giữ org-1.
    expect(
      validateAuthOrganizeWrite(update, {
        keyValue: 'btn-1',
        orgList: [],
        ' orgList': ['org-1'],
      }),
    ).not.toBeNull();
    expect(
      validateAuthOrganizeWrite('Application_AuthAllOrganize', {
        keyValue: 'app-1',
        'ｋeyValue': 'app-2',
      }),
    ).not.toBeNull();
    expect(
      validateAuthOrganizeWrite('Application_AuthAllOrganize', {
        keyValue: 'app-1',
        ' CreatorCode': '000000',
      }),
    ).not.toBeNull();
    // Audit đúng tên + alias hoa/thường thật qua/cắt như cũ.
    expect(
      validateAuthOrganizeWrite('Application_AuthAllOrganize', {
        KEYVALUE: 'app-1',
        CreatorCode: '000000',
      }),
    ).toBeNull();
    // Id tổ chức zero-width/nbsp không thể tồn tại.
    expect(
      validateAuthOrganizeWrite(update, {
        keyValue: 'btn-1',
        orgList: ['org\u200b1'],
      }),
    ).not.toBeNull();
    expect(
      validateAuthOrganizeWrite('Application_AuthAllOrganize', {
        keyValue: '&nbsp;',
      }),
    ).not.toBeNull();
  });

  it('consult: alias gấp expert/ksCode/zssl + mã phẩy/zero-width bị chặn', () => {
    expect(
      validateConsultWrite('Consult_CreateExpertConsult', {
        ksCode: 'KS01',
        expert: 'gh1,gh2',
      }),
    ).toBeNull();
    expect(
      validateConsultWrite('Consult_CreateExpertConsult', {
        ksCode: 'KS01',
        expert: 'gh1',
        ' expert': 'gh2',
      }),
    ).not.toBeNull();
    expect(
      validateConsultWrite('Consult_CreateNormalConsult', {
        ksCode: 'KS01',
        zssl: 3,
        'ｚssl': 5,
      }),
    ).not.toBeNull();
    // gh mảng chứa phẩy/zero-width: FK nhân viên không thể có.
    expect(
      validateConsultWrite('Consult_CreateExpertConsult', {
        ksCode: 'KS01',
        expert: ['gh1,gh2'],
      }),
    ).not.toBeNull();
    expect(
      validateConsultWrite('Consult_CreateExpertConsult', {
        ksCode: 'KS\u200b01',
        expert: 'gh1',
      }),
    ).not.toBeNull();
  });

  it('delete-form/dept-user: alias gấp đích + entity PK + uploadYB bị chặn', () => {
    expect(
      validateDeleteFormWrite('Role_DeleteForm', { keyValue: 'role-1' }),
    ).toBeNull();
    expect(
      validateDeleteFormWrite('Role_DeleteForm', {
        keyValue: 'role-1',
        ' keyValue': 'role-2',
      }),
    ).not.toBeNull();
    expect(
      validateDeleteFormWrite('Role_DeleteForm', {
        keyValue: 'role-1',
        entity: { Id: 'role-1', ' Id': 'role-2' },
      }),
    ).not.toBeNull();
    expect(
      validateDeleteFormWrite('SysWardBed_DeleteForm', {
        cwId: 7,
        ' cwId': 9,
      }),
    ).not.toBeNull();
    expect(
      validateDeleteFormWrite('Role_DeleteForm', {
        keyValue: 'role\u200b1',
      }),
    ).not.toBeNull();
    expect(
      validateDeptUserWrite('User_DisabledAccount', { keyValue: 'u-1' }),
    ).toBeNull();
    expect(
      validateDeptUserWrite('User_DisabledAccount', {
        keyValue: 'u-1',
        'ｋeyValue': 'u-2',
      }),
    ).not.toBeNull();
    // uploadYB padded lệch cạnh cờ thật: mơ hồ hạ/giữ cờ BHYT.
    expect(
      validateDeptUserWrite('Department_UpdateYbUpload', {
        id: 'dept-1',
        uploadYB: '1',
        ' uploadYB': '0',
      }),
    ).not.toBeNull();
    expect(
      validateDeptUserWrite('Department_UpdateYbUpload', {
        id: 'dept-1',
        uploadYB: '1',
      }),
    ).toBeNull();
  });

  it('report: alias gấp Type/entity-field/ReportId/Status + mã bẩn bị chặn', () => {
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
      validateReportManagementWrite(
        'ReportManagement_SubmitForm',
        structuredClone(detail),
      ),
    ).toBeNull();
    // ' Type'=update bị backend bỏ qua: sửa thành Insert trùng.
    expect(
      validateReportManagementWrite('ReportManagement_SubmitForm', {
        ...structuredClone(detail),
        ' Type': 'update',
      }),
    ).not.toBeNull();
    expect(
      validateReportManagementWrite('ReportManagement_SubmitForm', {
        entity: { ...detail.entity, ' ReportCode': 'BC02' },
      }),
    ).not.toBeNull();
    expect(
      validateReportManagementWrite('ReportManagement_ReportStopOrON', {
        ReportId: 7,
        ReportStatus: '1',
        ' ReportStatus': '0',
      }),
    ).not.toBeNull();
    expect(
      validateReportManagementWrite('ReportManagement_ReportDel', {
        ReportId: 7,
        ' ReportId': 9,
      }),
    ).not.toBeNull();
    // Mã hệ thống whitespace nội bộ/zero-width: khóa join cây
    // không thể tồn tại; HospitalCode '*' gốc vẫn qua.
    expect(
      validateReportManagementWrite('ReportManagement_SubmitForm', {
        entity: { ...detail.entity, SystemCode: 'SYS 01' },
      }),
    ).not.toBeNull();
    expect(
      validateReportManagementWrite('ReportManagement_SubmitForm', {
        entity: { ...detail.entity, HospitalCode: '*' },
      }),
    ).toBeNull();
  });
});

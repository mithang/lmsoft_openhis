import { describe, expect, it } from 'vitest';
import { validateDepartmentWardSubmit } from '@/lib/department-submit';
import { validateDosageUsageSubmit } from '@/lib/dosage-tree';
import {
  validateProjectDeleteMl,
  validateProjectMlSubmit,
  validateProjectMxSubmit,
} from '@/lib/project-submit';
import { validateRoleUserSubmit } from '@/lib/role-submit';
import { validateStaffRelationSubmit } from '@/lib/staff-submit';
import { validateUserRelationSubmit } from '@/lib/user-submit';

/**
 * dot-2700 review128 slice4 X-22 coercion/FK residual sau
 * dot-2683/2688/2695. Planning/Review (senior tự approve):
 * quét split(',')/normalizeCodeList/seen mọi validator ghi,
 * đối chiếu lớp strict chạy trước từng action trong base-bff.
 * Họ relation-project-strict chỉ cắt top-level/field, nên
 * tier1 là lớp quyết định cho User_UpdateUserRole/
 * SubmitUserStaff/SubmitUserYfbm, Role_SubmitRoleUser,
 * Project_Insert/UpdateMl; họ staff/department/dosage strict
 * phía trước đã chặn mã rác/trùng CI nhưng tier1 lệch lớp
 * (tiền lệ dot-2695 sửa tier1 cho nhất quán 2 lớp).
 * Lỗ tại base: phần tử mảng chứa phẩy vỡ thành 2 FK khi join
 * csv, mã whitespace nội bộ/zero-width/control/'&nbsp;' là FK
 * không thể tồn tại (isBadKeyText dot-2656/2659/2665), mã số
 * JSON 0/âm ép chuỗi thành FK rác (relation strict dot-2659
 * chỉ nguyên dương), yfCode trùng khác hoa/thường qua tier1
 * dosage (SQL CI một FK, pharmacy strict đã chặn), entity sl
 * lệch phẳng ở chữ số sau double bị Number() gộp lặng
 * (dot-2688 alias decimal). Xóa hết chủ đích ''/[] giữ nguyên.
 */

describe('dot-2700 X-22 FK/coercion họ quan hệ tier1', () => {
  it('user relation: phẩy trong phần tử/mã rác/số không dương bị chặn', () => {
    const comma: Record<string, unknown> = {
      keyValue: 'USER1',
      roleList: ['ROLE01,ROLE02'],
    };
    expect(validateUserRelationSubmit(comma, 'roleList', 'vai trò')).not.toBeNull();
    const spaced: Record<string, unknown> = {
      userId: 'USER1',
      staffIds: 'NV 01,NV02',
    };
    expect(
      validateUserRelationSubmit(spaced, 'staffIds', 'nhân viên'),
    ).not.toBeNull();
    const zw: Record<string, unknown> = {
      userId: 'USER1',
      yfbmCode: ['YF\u200b01'],
    };
    expect(
      validateUserRelationSubmit(zw, 'yfbmCode', 'nhà thuốc'),
    ).not.toBeNull();
    for (const bad of [0, -5]) {
      const numeric: Record<string, unknown> = {
        keyValue: 'USER1',
        roleList: [bad],
      };
      expect(
        validateUserRelationSubmit(numeric, 'roleList', 'vai trò'),
      ).not.toBeNull();
    }
  });

  it('staff/department relation tier1 chặn mã rác như strict phía trước', () => {
    const staff: Record<string, unknown> = {
      keyValue: 'NV01',
      dutyList: ['DT01,DT02'],
    };
    expect(
      validateStaffRelationSubmit(staff, 'dutyList', 'vị trí nhân viên'),
    ).not.toBeNull();
    const staffNum: Record<string, unknown> = {
      keyValue: 'NV01',
      zsCode: [-1],
    };
    expect(
      validateStaffRelationSubmit(staffNum, 'zsCode', 'phòng khám'),
    ).not.toBeNull();
    const dept: Record<string, unknown> = {
      keyValue: 'KS01',
      wardList: 'BQ 01,BQ02',
    };
    expect(validateDepartmentWardSubmit(dept)).not.toBeNull();
  });

  it('role userList: roleId/First mã rác bị chặn', () => {
    const badRole: Record<string, unknown> = {
      roleId: 'ROLE 1',
      userList: [{ First: 'NV01', Second: 'ORG1' }],
    };
    expect(validateRoleUserSubmit(badRole, 'ORG1')).not.toBeNull();
    const badFirst: Record<string, unknown> = {
      roleId: 'ROLE1',
      userList: [{ First: 'NV,01', Second: 'ORG1' }],
    };
    expect(validateRoleUserSubmit(badFirst, 'ORG1')).not.toBeNull();
  });

  it('project: kmdm/sjkmdm mã rác + entity sl lệch sau double bị chặn', () => {
    const badCode: Record<string, unknown> = { kmmc: 'Du an', kmdm: 'KM 01' };
    expect(validateProjectMlSubmit(badCode, false)).not.toBeNull();
    const badParent: Record<string, unknown> = {
      kmmc: 'Du an',
      kmdm: 'KM01',
      sjkmdm: 'KM\u200b00',
    };
    expect(validateProjectMlSubmit(badParent, false)).not.toBeNull();
    const aliasDecimal: Record<string, unknown> = {
      kmmc: 'Du an',
      kmdm: 'KM01',
      sl: '1.0000000000000001',
      entity: { kmmc: 'Du an', kmdm: 'KM01', sl: '1' },
    };
    expect(validateProjectMlSubmit(aliasDecimal, false)).not.toBeNull();
    expect(
      validateProjectMxSubmit({ kmdm: 'KM 01', xmdm: '12' }),
    ).not.toBeNull();
    expect(validateProjectDeleteMl({ kmdm: 'KM,01' })).not.toBeNull();
  });

  it('dosage tier1: trùng CI/mã rác bị chặn như pharmacy strict', () => {
    const dupCi: Record<string, unknown> = {
      jxCode: 'JX01',
      yfCode: 'YF01,yf01',
    };
    expect(validateDosageUsageSubmit(dupCi)).not.toBeNull();
    const badCode: Record<string, unknown> = {
      jxCode: 'JX01',
      yfCode: ['YF 01'],
    };
    expect(validateDosageUsageSubmit(badCode)).not.toBeNull();
    const badJx: Record<string, unknown> = { jxCode: 'JX 01', yfCode: 'YF01' };
    expect(validateDosageUsageSubmit(badJx)).not.toBeNull();
  });

  it('hợp lệ/xóa hết chủ đích giữ nguyên', () => {
    const user: Record<string, unknown> = {
      keyValue: 'USER1',
      roleList: [101, 102],
    };
    expect(validateUserRelationSubmit(user, 'roleList', 'vai trò')).toBeNull();
    expect(user.roleList).toBe('101,102');
    const clear: Record<string, unknown> = { userId: 'USER1', staffIds: '' };
    expect(
      validateUserRelationSubmit(clear, 'staffIds', 'nhân viên'),
    ).toBeNull();
    expect(clear.staffIds).toBe('');
    const staff: Record<string, unknown> = {
      keyValue: 'NV01',
      wardList: 'BQ01,BQ02',
    };
    expect(
      validateStaffRelationSubmit(staff, 'wardList', 'khu bệnh'),
    ).toBeNull();
    const dept: Record<string, unknown> = { keyValue: 'KS01', wardList: '' };
    expect(validateDepartmentWardSubmit(dept)).toBeNull();
    const role: Record<string, unknown> = {
      roleId: 'ROLE1',
      userList: [{ First: 'NV01', Second: 'ORG1' }],
    };
    expect(validateRoleUserSubmit(role, 'ORG1')).toBeNull();
    const project: Record<string, unknown> = {
      kmmc: 'Du an',
      kmdm: 'KM01',
      sjkmdm: 'KM00',
      sl: '1.5',
      entity: { kmmc: 'Du an', kmdm: 'KM01', sjkmdm: 'KM00', sl: '1.50' },
    };
    expect(validateProjectMlSubmit(project, false)).toBeNull();
    expect(project.sl).toBe('1.5');
    const dosage: Record<string, unknown> = { jxCode: 'JX01', yfCode: '' };
    expect(validateDosageUsageSubmit(dosage)).toBeNull();
    expect(dosage.yfCode).toBe('');
  });
});

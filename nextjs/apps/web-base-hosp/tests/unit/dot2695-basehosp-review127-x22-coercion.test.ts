import { describe, expect, it } from 'vitest';
import { validateRoleSubmit, validateRoleUserSubmit } from '@/lib/role-submit';
import { validateSysMedicineAuthorityRelationUpdateAuthority } from '@/lib/sys-medicine-authority-submit';

/**
 * dot-2695 review127 slice5 X-22/X-23 residual sau dot-2683/2688:
 * danh sách FK trùng khác hoa/thường còn sót ở họ role/ủy quyền
 * thuốc tầng một. SQL collation CI coi 'MOD01'/'mod01' là một FK
 * (tiền lệ core/relation dot-2675, consult/staff/user/department
 * dot-2688 dedupe CI giữ đầu; empowerment p chặn CI), nhưng:
 * - Role_SubmitRoleUser userList trùng cặp First+Second khác
 *   hoa/thường lọt cả relation-project-strict (chỉ cắt field)
 *   lẫn tier1 (pair so đúng hoa/thường) -> Sys_UserRole trùng.
 * - Role_SubmitForm permissionIds tier1 dedupe đúng hoa/thường
 *   (core strict phía trước đã dedupe CI, tier1 lệch lớp).
 * - UpdateAuthority AuthorityList tier1 dedupe đúng hoa/thường
 *   (pharmacy strict phía trước đã dedupe CI, tier1 lệch lớp).
 * Xóa hết chủ đích (''/[]) giữ nguyên như gốc.
 */

describe('dot-2695 X-22 trùng CI FK role/ủy quyền', () => {
  it('userList trùng First khác hoa/thường bị chặn như trùng đúng tên', () => {
    const payload: Record<string, unknown> = {
      roleId: 'ROLE1',
      userList: [
        { First: 'NV01', Second: 'ORG1' },
        { First: 'nv01', Second: 'ORG1' },
      ],
    };
    expect(validateRoleUserSubmit(payload, 'ORG1')).not.toBeNull();
  });

  it('userList hợp lệ/xóa hết chủ đích vẫn qua', () => {
    const payload: Record<string, unknown> = {
      roleId: 'ROLE1',
      userList: [
        { First: 'NV01', Second: 'ORG1' },
        { First: 'NV02', Second: 'ORG1' },
      ],
    };
    expect(validateRoleUserSubmit(payload, 'ORG1')).toBeNull();
    expect(payload.userList).toEqual([
      { First: 'NV01', Second: 'ORG1' },
      { First: 'NV02', Second: 'ORG1' },
    ]);
    const clear: Record<string, unknown> = { roleId: 'ROLE1', userList: [] };
    expect(validateRoleUserSubmit(clear, 'ORG1')).toBeNull();
    expect(clear.userList).toEqual([]);
  });

  it('permissionIds dedupe CI giữ đầu (csv + mảng)', () => {
    const csv: Record<string, unknown> = {
      entity: { Name: 'Vai tro' },
      permissionIds: 'MOD01,mod01,MOD02',
    };
    expect(validateRoleSubmit(csv)).toBeNull();
    expect(csv.permissionIds).toBe('MOD01,MOD02');
    const arr: Record<string, unknown> = {
      entity: { Name: 'Vai tro' },
      permissionIds: ['MOD01', 'mod01', 'MOD02'],
    };
    expect(validateRoleSubmit(arr)).toBeNull();
    expect(arr.permissionIds).toBe('MOD01,MOD02');
  });

  it('permissionIds rỗng chủ đích/danh sách thường giữ nguyên', () => {
    const clear: Record<string, unknown> = {
      entity: { Name: 'Vai tro' },
      permissionIds: '',
    };
    expect(validateRoleSubmit(clear)).toBeNull();
    expect(clear.permissionIds).toBe('');
    const normal: Record<string, unknown> = {
      entity: { Name: 'Vai tro' },
      permissionIds: 'MOD01,MOD02',
    };
    expect(validateRoleSubmit(normal)).toBeNull();
    expect(normal.permissionIds).toBe('MOD01,MOD02');
  });

  it('AuthorityList dedupe CI giữ đầu, rỗng chủ đích giữ nguyên', () => {
    const payload: Record<string, unknown> = {
      gh: 'NV01',
      AuthorityList: 'QX01,qx01,QX02',
    };
    expect(
      validateSysMedicineAuthorityRelationUpdateAuthority(payload),
    ).toBeNull();
    expect(payload.AuthorityList).toBe('QX01,QX02');
    const clear: Record<string, unknown> = { gh: 'NV01', AuthorityList: '' };
    expect(
      validateSysMedicineAuthorityRelationUpdateAuthority(clear),
    ).toBeNull();
    expect(clear.AuthorityList).toBe('');
  });
});

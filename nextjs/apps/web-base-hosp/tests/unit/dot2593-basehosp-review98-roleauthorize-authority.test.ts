import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateRoleAuthorizeTreeRead } from '@/lib/role-permission';
import { validateRoleSubmit } from '@/lib/role-submit';
import {
  validateSysMedicineAuthorityRelationSubmit,
  validateSysMedicineAuthorityRelationUpdateAuthority,
} from '@/lib/sys-medicine-authority-submit';

/**
 * dot-2593 review98 slice3 (A437 RoleAuthorize/Index, A438
 * RoleAuthorize/Form kế thừa không view gốc; A289
 * SysMedicineAuthorityRelation/SubmitForm dead-at-origin):
 * - Lưu phân quyền đi Role_SubmitForm: validator cũ chỉ kiểm
 *   field đã biết, field lạ top/entity lọt lên Ent bỏ qua lặng
 *   lẽ (báo thành công mà không ghi), audit/identity client
 *   khai chỉ bị sanitize cắt chứ validator không cắt, Name/
 *   Code/Description/khóa/permissionIds không giới hạn độ dài
 *   hay số lượng (id rác dài/hàng loạt insert SysRoleAuthorize
 *   mồ côi). Chuẩn hoá allowlist gốc + cắt audit/identity +
 *   cap; vắng permissionIds vẫn chặn (không xóa quyền lặng),
 *   rỗng tường minh vẫn hợp lệ.
 * - Cây quyền GetPermissionTree: param lạ lọt upstream,
 *   roleId không giới hạn. Chỉ giữ roleId, cap 200.
 * - UpdateAuthority (flow thật của trang A289): field lạ,
 *   gh/id không giới hạn lọt; vắng AuthorityList vẫn chặn,
 *   rỗng tường minh = xóa hết chủ đích, keyword gốc (param
 *   không dùng) cắt thay vì chuyển upstream.
 * - A289 SubmitForm giữ chặn typed ở BFF; validator cổng
 *   hồi quy audit cắt + gh/qxId bắt buộc.
 * - UI phan-quyen: lưu khi bỏ tích hết xóa sạch quyền mà
 *   không hỏi xác nhận (trang quan hệ ủy quyền thuốc đã có
 *   confirm tương tự) + không hiện số quyền đã tích.
 * Không upstream/DB/login/ghi.
 */

const long = (n: number) => 'x'.repeat(n);

describe('dot2593 A437/A438 Role_SubmitForm allowlist/audit/cap', () => {
  it('hợp lệ: chuẩn hoá đúng khóa gốc, cắt audit/identity', () => {
    const payload: Record<string, unknown> = {
      keyValue: ' role-1 ',
      permissionIds: ' m1, m2 ,m1 ',
      OrganizeId: 'org-gia',
      CreatorCode: 'gia',
      entity: {
        Id: 'role-1',
        Name: ' Điều dưỡng ',
        Code: 'DD',
        px: '3',
        zt: 'true',
        Description: 'Mô tả',
        OrganizeId: '*',
        CreatorCode: 'gia',
        CreateTime: '2000-01-01',
        LastModifierCode: 'gia',
        LastModifyTime: '2000-01-01',
      },
    };
    expect(validateRoleSubmit(payload)).toBeNull();
    expect(payload).toEqual({
      keyValue: 'role-1',
      permissionIds: 'm1,m2',
      entity: {
        Id: 'role-1',
        Name: 'Điều dưỡng',
        Code: 'DD',
        px: 3,
        zt: 'true',
        Description: 'Mô tả',
      },
    });
  });

  it('vắng permissionIds chặn, rỗng tường minh hợp lệ (xóa chủ đích)', () => {
    expect(
      validateRoleSubmit({ keyValue: 'r1', entity: { Name: 'A' } }),
    ).not.toBeNull();
    expect(
      validateRoleSubmit({
        keyValue: 'r1',
        entity: { Name: 'A' },
        permissionIds: '',
      }),
    ).toBeNull();
  });

  it('field lạ top/entity chặn thay vì Ent bỏ qua lặng lẽ', () => {
    expect(
      validateRoleSubmit({
        entity: { Name: 'A' },
        permissionIds: '',
        keyword: 'x',
      }),
    ).not.toBeNull();
    expect(
      validateRoleSubmit({
        entity: { Name: 'A', permissionIds: 'm1' },
        permissionIds: '',
      }),
    ).not.toBeNull();
    expect(
      validateRoleSubmit({
        entity: { Name: 'A', Foo: 'x' },
        permissionIds: '',
      }),
    ).not.toBeNull();
  });

  it('cap độ dài khóa/tên/mã/mô tả/id quyền + số lượng quyền', () => {
    expect(
      validateRoleSubmit({
        keyValue: long(201),
        entity: { Name: 'A' },
        permissionIds: '',
      }),
    ).not.toBeNull();
    expect(
      validateRoleSubmit({ entity: { Name: long(201) }, permissionIds: '' }),
    ).not.toBeNull();
    expect(
      validateRoleSubmit({
        entity: { Name: 'A', Code: long(201) },
        permissionIds: '',
      }),
    ).not.toBeNull();
    expect(
      validateRoleSubmit({
        entity: { Name: 'A', Description: long(501) },
        permissionIds: '',
      }),
    ).not.toBeNull();
    expect(
      validateRoleSubmit({ entity: { Name: 'A' }, permissionIds: long(201) }),
    ).not.toBeNull();
    expect(
      validateRoleSubmit({
        entity: { Name: 'A' },
        permissionIds: Array.from({ length: 5001 }, (_, i) => `m${i}`).join(','),
      }),
    ).not.toBeNull();
  });
});

describe('dot2593 A437/A438 cây quyền chỉ giữ roleId', () => {
  it('param lạ bị cắt, roleId chuẩn hoá một khóa', () => {
    const payload: Record<string, unknown> = {
      RoleId: ' role-1 ',
      keyword: 'x',
      OrganizeId: 'org-gia',
    };
    expect(validateRoleAuthorizeTreeRead(payload)).toBeNull();
    expect(payload).toEqual({ roleId: 'role-1' });
  });

  it('roleId quá dài chặn (không thành cây checkstate 0 giả)', () => {
    expect(validateRoleAuthorizeTreeRead({ roleId: long(201) })).not.toBeNull();
    expect(validateRoleAuthorizeTreeRead({})).toBeNull();
  });
});

describe('dot2593 A289 UpdateAuthority + SubmitForm cổng', () => {
  it('hợp lệ: cắt keyword/audit, chuẩn hoá csv; rỗng tường minh hợp lệ', () => {
    const payload: Record<string, unknown> = {
      gh: ' NV01 ',
      AuthorityList: ' 1, q1 ,q1 ',
      keyword: 'x',
      OrganizeId: 'org-gia',
      CreatorCode: 'gia',
    };
    expect(
      validateSysMedicineAuthorityRelationUpdateAuthority(payload),
    ).toBeNull();
    expect(payload).toEqual({ gh: 'NV01', AuthorityList: '1,q1' });
    expect(
      validateSysMedicineAuthorityRelationUpdateAuthority({
        gh: 'NV01',
        AuthorityList: '',
      }),
    ).toBeNull();
  });

  it('vắng AuthorityList chặn, field lạ/cap chặn', () => {
    expect(
      validateSysMedicineAuthorityRelationUpdateAuthority({ gh: 'NV01' }),
    ).not.toBeNull();
    expect(
      validateSysMedicineAuthorityRelationUpdateAuthority({
        gh: 'NV01',
        AuthorityList: 'q1',
        Foo: 'x',
      }),
    ).not.toBeNull();
    expect(
      validateSysMedicineAuthorityRelationUpdateAuthority({
        gh: long(201),
        AuthorityList: '',
      }),
    ).not.toBeNull();
    expect(
      validateSysMedicineAuthorityRelationUpdateAuthority({
        gh: 'NV01',
        AuthorityList: long(201),
      }),
    ).not.toBeNull();
    expect(
      validateSysMedicineAuthorityRelationUpdateAuthority({
        gh: 'NV01',
        AuthorityList: Array.from({ length: 5001 }, (_, i) => `q${i}`).join(','),
      }),
    ).not.toBeNull();
  });

  it('A289 SubmitForm validator: audit cắt, gh/qxId bắt buộc', () => {
    const payload: Record<string, unknown> = {
      entity: {
        gh: 'NV01',
        qxId: 'q1',
        OrganizeId: 'org-gia',
        CreatorCode: 'gia',
        CreateTime: '2000-01-01',
      },
    };
    expect(validateSysMedicineAuthorityRelationSubmit(payload)).toBeNull();
    expect(payload).toEqual({ entity: { gh: 'NV01', qxId: 'q1' } });
    expect(
      validateSysMedicineAuthorityRelationSubmit({ entity: { gh: 'NV01' } }),
    ).not.toBeNull();
  });
});

describe('dot2593 UI phan-quyen xác nhận xóa hết + đếm quyền', () => {
  it('confirm khi bỏ tích hết và hiện số quyền đã tích', () => {
    const client = readFileSync(
      join(
        process.cwd(),
        'src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx',
      ),
      'utf8',
    );
    expect(client).toContain('xóa hết quyền');
    expect(client).toContain('window.confirm');
    expect(client).toContain('checked.length');
  });
});

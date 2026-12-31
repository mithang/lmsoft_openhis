import { describe, expect, it } from 'vitest';
import {
  authCheckstateMatches,
  buildUpdateAuthPayload,
  parseApplicationOptions,
  parseAuthOrgNodes,
  savedAuthCount,
  type AuthOrgNode,
} from '@/lib/app-org-auth';
import {
  ApplicationFormSchema,
  AuthOrgNodesSchema,
  OrganizeFormSchema,
} from '@/lib/base-api';
import { BaseApiRegAppRowsSchema, SysOrgVoRowsSchema } from '@/lib/baseapi';
import { SysOrgRowsSchema } from '@/lib/manage-api';
import { orgRowsState } from '@/lib/orgs';
import { regAppRowsState } from '@/lib/reg-apps';

/**
 * Vòng 19 S1 web-base-web — mở rộng chốt kiểu fail-closed cho dữ liệu
 * cơ sở/ứng dụng/ủy quyền (nối vòng 18 S1).
 * Quy trình 6 bước: Planning (rà spec gốc SysOrgIndexVo/SysOrgVo/
 * AuthAppVO/Node/SysApplicationEntity/SysOrganizeEntity và các guard
 * vòng 18 còn hở) → Review (đối chiếu dot-2132/2239/2245/2352/3372:
 * BFF đã typed fail-closed phía máy chủ nên dòng rác phía giao diện
 * là lệch hợp đồng, không lọc lặng thành tổng thiếu giả; giữ
 * []/0/null/mã trống thật, tên Infinity giữ nguyên văn) →
 * Development (dòng không phải đối tượng ở orgRowsState/
 * regAppRowsState thành lỗi; trùng appId/organizeId chốt tại BFF;
 * mã danh tính Infinity/NaN chặn ở ủy quyền + biểu mẫu cơ sở/ứng
 * dụng; payload/đối chiếu checkstate guard runtime) → Testing
 * (test này đỏ trước, xanh sau + test cũ liên quan + tsc phạm vi)
 * → Review (tiếng Việt hiển thị có dấu, không rỗng/tổng giả, không
 * chạm Shell/globals/HO71) → Publishing (commit nhánh riêng, không
 * merge/push; parent tích hợp).
 */

const app = {
  authId: 'a1',
  appId: 'MRQC',
  appName: 'Kiểm soát chất lượng',
  domain: '',
  host: '',
  authType: 2,
};

const node = {
  id: 'org-1',
  text: 'Bệnh viện A',
  value: 'BV01',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 0,
  hasChildren: false,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
};

describe('vòng 19 S1 orgRowsState/regAppRowsState dòng rác không lọc lặng', () => {
  it('rỗng thật, mã trống thật và trường rác thành chuỗi trống vẫn giữ nguyên', () => {
    expect(orgRowsState([])).toEqual([]);
    expect(regAppRowsState([])).toEqual([]);
    expect(
      orgRowsState([
        { organizeId: null, name: 'Bệnh viện demo' },
        { organizeId: {}, name: ['x'] },
      ]),
    ).toEqual([
      { organizeId: '', name: 'Bệnh viện demo' },
      { organizeId: '', name: '' },
    ]);
    expect(regAppRowsState([app])).toHaveLength(1);
  });

  it('dòng null/số/chuỗi/mảng/bool -> lỗi, không thành danh sách thiếu/rỗng giả', () => {
    for (const junk of [null, 5, 'x', [1], true, undefined]) {
      expect(orgRowsState([junk])).toBeNull();
      expect(regAppRowsState([junk])).toBeNull();
      expect(orgRowsState([{ organizeId: 'org-1', name: 'Bệnh viện A' }, junk])).toBeNull();
      expect(regAppRowsState([app, junk])).toBeNull();
    }
  });
});

describe('vòng 19 S1 chốt trùng danh tính tại BFF cơ sở/ứng dụng', () => {
  it('BaseApiRegAppRowsSchema trùng appId (kể cả khác khoảng trắng bao) -> fail-closed', () => {
    expect(
      BaseApiRegAppRowsSchema.safeParse([app, { ...app, authId: 'a2', appId: ' MRQC ' }])
        .success,
    ).toBe(false);
    expect(
      BaseApiRegAppRowsSchema.parse([app, { ...app, authId: 'a2', appId: 'CIS' }]),
    ).toHaveLength(2);
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
  });

  it('SysOrgVoRowsSchema trùng organizeId -> fail-closed, [] thật giữ nguyên', () => {
    // Vòng 61 S4: BaseAPI OrgList typed từng trường (organizeId
    // là Id khóa chính gán tay, topOrganizeId/name bắt buộc,
    // zt='1' đúng lọc service) nên mã null/trắng và dòng {}
    // fail; mã null thật chỉ còn ở đường Manage
    // SysOrg/GetOrgList ở test ngay dưới.
    const org = (organizeId: string, name: string) => ({
      topOrganizeId: 'top-1',
      organizeId,
      name,
      zt: '1',
    });
    expect(
      SysOrgVoRowsSchema.safeParse([
        org(' org-1 ', 'Bệnh viện A'),
        org('org-1', 'Bệnh viện B'),
      ]).success,
    ).toBe(false);
    expect(
      SysOrgVoRowsSchema.parse([org('org-1', 'Bệnh viện A')]),
    ).toHaveLength(1);
    for (const bad of [
      [{ ...org('org-1', 'Bệnh viện A'), organizeId: null }],
      [org('', 'Bệnh viện B')],
      [{}],
    ]) {
      expect(SysOrgVoRowsSchema.safeParse(bad).success).toBe(false);
    }
    expect(SysOrgVoRowsSchema.parse([])).toEqual([]);
  });

  it('SysOrgRowsSchema (SysOrg/GetOrgList) trùng OrganizeId -> fail-closed, null thật giữ nguyên', () => {
    expect(
      SysOrgRowsSchema.safeParse([
        { OrganizeId: 'org-1', Name: 'Bệnh viện A' },
        { OrganizeId: ' org-1', Name: 'Bệnh viện B' },
      ]).success,
    ).toBe(false);
    expect(
      SysOrgRowsSchema.parse([
        { OrganizeId: null, Name: 'Bệnh viện demo' },
        { OrganizeId: null, Name: 'Cơ sở chưa có mã' },
      ]),
    ).toHaveLength(2);
    expect(SysOrgRowsSchema.parse([])).toEqual([]);
    expect(SysOrgRowsSchema.safeParse([null]).success).toBe(false);
  });
});

describe('vòng 19 S1 mã danh tính Infinity/NaN ở ủy quyền và biểu mẫu', () => {
  it('parseApplicationOptions/parseAuthOrgNodes chặn mã Infinity/NaN, tên Infinity giữ nguyên', () => {
    for (const bad of ['Infinity', '-Infinity', '+NaN', ' NaN ']) {
      expect(parseApplicationOptions([{ Id: bad, Name: 'Cổng khám' }], 1)).toBeNull();
      expect(parseAuthOrgNodes([{ ...node, id: bad }], 1)).toBeNull();
    }
    expect(
      parseApplicationOptions([{ Id: 'app-1', Name: 'Infinity', Host: null, zt: '1' }], 1)?.[0]
        .name,
    ).toBe('Infinity');
    expect(parseAuthOrgNodes([{ ...node, text: 'Infinity' }], 1)?.[0].name).toBe('Infinity');
  });

  it('AuthOrgNodesSchema phía BFF chặn mã cơ sở Infinity/NaN', () => {
    for (const bad of ['Infinity', '-NaN']) {
      expect(AuthOrgNodesSchema.safeParse([{ ...node, id: bad }]).success).toBe(false);
    }
    expect(AuthOrgNodesSchema.parse([node])).toHaveLength(1);
    expect(AuthOrgNodesSchema.parse([])).toEqual([]);
  });

  it('ApplicationFormSchema/OrganizeFormSchema chặn Id Infinity/NaN', () => {
    const audit = {
      CreatorCode: null,
      CreateTime: '2024-03-28T15:11:22.477',
      LastModifyTime: null,
      LastModifierCode: null,
      zt: '1',
    };
    const application = { Id: 'app-1', Name: 'Cổng khám', Host: null, ...audit };
    expect(ApplicationFormSchema.parse(application).Id).toBe('app-1');
    expect(ApplicationFormSchema.safeParse({ ...application, Id: 'Infinity' }).success).toBe(
      false,
    );
    const organize = {
      Id: 'org-1',
      ParentId: null,
      TopOrganizeId: null,
      Name: 'Bệnh viện A',
      Code: 'BV01',
      ShortName: null,
      CategoryCode: null,
      ManagerCode: null,
      TelePhone: null,
      WeChat: null,
      Fax: null,
      Email: null,
      AreaId: null,
      Address: null,
      Description: null,
      gjjgdm: null,
      ybxzqhCode: null,
      ybxzqhName: null,
      px: null,
      ...audit,
    };
    expect(OrganizeFormSchema.parse(organize).Id).toBe('org-1');
    expect(OrganizeFormSchema.safeParse({ ...organize, Id: ' NaN ' }).success).toBe(false);
  });
});

describe('vòng 19 S1 payload và đối chiếu checkstate guard runtime', () => {
  const authNode = (id: string, checked: boolean): AuthOrgNode => ({
    id,
    name: `Cơ sở ${id}`,
    code: null,
    checked,
  });

  it('buildUpdateAuthPayload chặn kiểu runtime sai và mã Infinity/NaN', () => {
    expect(buildUpdateAuthPayload('app-1', ['org-1'])).toEqual({
      keyValue: 'app-1',
      orgList: ['org-1'],
    });
    expect(buildUpdateAuthPayload(5 as unknown as string, ['org-1'])).toBeNull();
    expect(buildUpdateAuthPayload(null as unknown as string, ['org-1'])).toBeNull();
    expect(buildUpdateAuthPayload('app-1', 'org-1' as unknown as string[])).toBeNull();
    expect(buildUpdateAuthPayload('Infinity', ['org-1'])).toBeNull();
    expect(buildUpdateAuthPayload('app-1', ['org-1', 'NaN'])).toBeNull();
    const sparse: string[] = [];
    sparse[1] = 'org-1';
    expect(buildUpdateAuthPayload('app-1', sparse)).toBeNull();
  });

  it('savedAuthCount chỉ đếm checked đúng boolean true', () => {
    const nodes = [
      authNode('org-1', true),
      { ...authNode('org-2', false), checked: 'yes' as unknown as boolean },
      { ...authNode('org-3', false), checked: 1 as unknown as boolean },
    ];
    expect(savedAuthCount(nodes)).toBe(1);
    expect(savedAuthCount([])).toBe(0);
  });

  it('authCheckstateMatches dữ liệu đọc lại rác/trùng/mã xấu -> lệch, không khớp giả', () => {
    const nodes = [authNode('org-1', true), authNode('org-2', false)];
    expect(authCheckstateMatches('Application_UpdateAuthOrganizeList', nodes, ['org-1'])).toBe(
      true,
    );
    expect(authCheckstateMatches('Application_AuthAllOrganize', nodes)).toBe(false);
    for (const badNodes of [
      [authNode('org-1', true), authNode(' org-1 ', true)],
      [authNode('*', true)],
      [authNode('Infinity', true)],
      [{ ...authNode('org-1', true), checked: 'yes' as unknown as boolean }],
      [null as unknown as AuthOrgNode],
    ]) {
      expect(authCheckstateMatches('Application_AuthAllOrganize', badNodes)).toBe(false);
      expect(
        authCheckstateMatches('Application_UpdateAuthOrganizeList', badNodes, ['org-1']),
      ).toBe(false);
    }
    for (const badList of [['*'], ['Infinity'], [5 as unknown as string], 'org-1']) {
      expect(
        authCheckstateMatches(
          'Application_UpdateAuthOrganizeList',
          nodes,
          badList as unknown as string[],
        ),
      ).toBe(false);
    }
  });
});

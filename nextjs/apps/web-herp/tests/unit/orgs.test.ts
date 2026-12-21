import { describe, expect, it } from 'vitest';
import { buildOrgsPayload, normalizeOrg, normalizeOrgList } from '@/lib/orgs';

/**
 * orgs.ts — mapping/parse OrgList + OperatorModel (dot-58 #63).
 * Dữ liệu thật đã probe 2026-12-13: OrgList trả [] (rỗng đúng), OperatorModel
 * organizeId = topOrganizeId = 6d5752a7-…, needChooseOrgFlag = false.
 * Test chỉ dùng dữ liệu mẫu theo đúng schema SysOrgVo/OperatorModel — không
 * bịa org demo vào code, không hardcode tên org demo.
 */

const DEMO_ORG_ID = '6d5752a7-234a-403e-aa1c-df8b45d3469f';

describe('normalizeOrg — 1 dòng SysOrgVo', () => {
  it('parse đủ field camelCase từ BaseAPI', () => {
    expect(
      normalizeOrg({
        organizeId: 'org-1',
        topOrganizeId: DEMO_ORG_ID,
        code: 'CS01',
        name: 'Cơ sở 1',
        parentId: DEMO_ORG_ID,
        zt: '1',
      }),
    ).toEqual({
      organizeId: 'org-1',
      topOrganizeId: DEMO_ORG_ID,
      code: 'CS01',
      name: 'Cơ sở 1',
      parentId: DEMO_ORG_ID,
      zt: '1',
    });
  });

  it('field thiếu → null, không vỡ', () => {
    expect(normalizeOrg({ organizeId: 'org-2' })).toEqual({
      organizeId: 'org-2',
      topOrganizeId: null,
      code: null,
      name: null,
      parentId: null,
      zt: null,
    });
  });

  it('organizeId số hữu hạn → chuỗi theo guard shared-types hiện hành (dot-2078)', () => {
    // Test cũ kỳ vọng bỏ dòng — stale từ trước guard coerce số→chuỗi;
    // spec/guard hiện hành giữ mã số thành chuỗi, không bịa/không bỏ.
    expect(normalizeOrg({ organizeId: 123 })).toEqual({
      organizeId: '123',
      topOrganizeId: null,
      code: null,
      name: null,
      parentId: null,
      zt: null,
    });
  });

  it('field nullable rác → null qua guard, dòng có danh tính vẫn giữ (dot-2243)', () => {
    expect(
      normalizeOrg({ organizeId: 'org-3', name: true, code: {}, zt: Infinity, parentId: [] }),
    ).toEqual({
      organizeId: 'org-3',
      topOrganizeId: null,
      code: null,
      name: null,
      parentId: null,
      zt: null,
    });
  });

  it('dòng rác không phải object → ném lỗi tường minh, không bỏ lặng (dot-2243)', () => {
    // Spec: List<SysOrgVo> phần tử luôn object từ Adapt entity.
    expect(() => normalizeOrg(null)).toThrow(/SysOrgVo/);
    expect(() => normalizeOrg('chuỗi')).toThrow(/SysOrgVo/);
    expect(() => normalizeOrg(123)).toThrow(/SysOrgVo/);
    expect(() => normalizeOrg([])).toThrow(/SysOrgVo/);
    expect(() => normalizeOrg(true)).toThrow(/SysOrgVo/);
  });

  it('thiếu danh tính organizeId → ném lỗi, không giữ dòng vô danh (dot-2243)', () => {
    // Spec: OrganizeId = Sys_Organize.Id khóa chính không nullable.
    expect(() => normalizeOrg({})).toThrow(/organizeId/);
    expect(() => normalizeOrg({ organizeId: null, name: 'Cơ sở vô danh' })).toThrow(/organizeId/);
    expect(() => normalizeOrg({ organizeId: '' })).toThrow(/organizeId/);
    expect(() => normalizeOrg({ organizeId: '   ' })).toThrow(/organizeId/);
    expect(() => normalizeOrg({ organizeId: true })).toThrow(/organizeId/);
    expect(() => normalizeOrg({ organizeId: {} })).toThrow(/organizeId/);
    expect(() => normalizeOrg({ organizeId: [] })).toThrow(/organizeId/);
    expect(() => normalizeOrg({ organizeId: Infinity })).toThrow(/organizeId/);
    expect(() => normalizeOrg({ organizeId: NaN })).toThrow(/organizeId/);
  });
});

describe('normalizeOrgList — danh sách OrgList thô', () => {
  it('rỗng đúng trên demo → []', () => {
    expect(normalizeOrgList([])).toEqual([]);
  });

  it('null / không phải mảng → ném lỗi, không giả thành rỗng (dot-2243)', () => {
    // Spec: BusResult<List<SysOrgVo>> không có nhánh Data=null.
    expect(() => normalizeOrgList(null)).toThrow(/mảng SysOrgVo/);
    expect(() => normalizeOrgList(undefined)).toThrow(/mảng SysOrgVo/);
    expect(() => normalizeOrgList({})).toThrow(/mảng SysOrgVo/);
    expect(() => normalizeOrgList('không phải mảng')).toThrow(/mảng SysOrgVo/);
    expect(() => normalizeOrgList(123)).toThrow(/mảng SysOrgVo/);
  });

  it('giữ mọi dòng hợp lệ, organizeId số coerce thành chuỗi theo guard', () => {
    expect(
      normalizeOrgList([
        { organizeId: 'org-1', name: 'Cơ sở 1', zt: '1' },
        { organizeId: 999 },
        { organizeId: 'org-2', name: 'Cơ sở 2', zt: '1' },
      ]),
    ).toEqual([
      { organizeId: 'org-1', topOrganizeId: null, code: null, name: 'Cơ sở 1', parentId: null, zt: '1' },
      { organizeId: '999', topOrganizeId: null, code: null, name: null, parentId: null, zt: null },
      { organizeId: 'org-2', topOrganizeId: null, code: null, name: 'Cơ sở 2', parentId: null, zt: '1' },
    ]);
  });

  it('1 dòng rác/thiếu danh tính lẫn trong danh sách → ném lỗi cả danh sách, không lọc lặng', () => {
    expect(() =>
      normalizeOrgList([{ organizeId: 'org-1', name: 'Cơ sở 1', zt: '1' }, null]),
    ).toThrow(/SysOrgVo/);
    expect(() =>
      normalizeOrgList([{ organizeId: 'org-1' }, { name: 'Cơ sở vô danh' }]),
    ).toThrow(/organizeId/);
  });
});

describe('buildOrgsPayload — ghép OperatorModel + OrgList', () => {
  it('trường hợp thật trên demo: org hiện tại = top, cờ false, orgs rỗng', () => {
    const payload = buildOrgsPayload(
      {
        userId: 'user-1',
        userCode: '000000',
        organizeId: DEMO_ORG_ID,
        topOrganizeId: DEMO_ORG_ID,
        needChooseOrgFlag: false,
      },
      [],
    );
    expect(payload).toEqual({
      currentOrganizeId: DEMO_ORG_ID,
      topOrganizeId: DEMO_ORG_ID,
      needChooseOrgFlag: false,
      orgs: [],
    });
  });

  it('thiếu organizeId → lấy topOrganizeId làm org hiện tại', () => {
    const payload = buildOrgsPayload({ userId: 'user-1', topOrganizeId: DEMO_ORG_ID }, []);
    expect(payload.currentOrganizeId).toBe(DEMO_ORG_ID);
    expect(payload.needChooseOrgFlag).toBe(false);
  });

  it('thiếu cả hai id → null, không bịa id', () => {
    const payload = buildOrgsPayload({ userId: 'user-1' }, []);
    expect(payload.currentOrganizeId).toBeNull();
    expect(payload.topOrganizeId).toBeNull();
  });

  it('needChooseOrgFlag true được giữ nguyên', () => {
    const payload = buildOrgsPayload(
      { userId: 'user-1', topOrganizeId: DEMO_ORG_ID, needChooseOrgFlag: true },
      [{ organizeId: 'org-1', name: 'Cơ sở 1', zt: '1' }],
    );
    expect(payload.needChooseOrgFlag).toBe(true);
    expect(payload.orgs).toHaveLength(1);
    expect(payload.orgs[0]?.name).toBe('Cơ sở 1');
  });

  it('OrgList lỗi/null → ném lỗi để caller hiện 502/panel lỗi, không giả rỗng (dot-2243)', () => {
    expect(() => buildOrgsPayload({ userId: 'user-1', topOrganizeId: DEMO_ORG_ID }, null)).toThrow(
      /mảng SysOrgVo/,
    );
    expect(() =>
      buildOrgsPayload({ userId: 'user-1', topOrganizeId: DEMO_ORG_ID }, [{ name: 'Vô danh' }]),
    ).toThrow(/organizeId/);
  });
});

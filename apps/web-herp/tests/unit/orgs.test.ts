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

  it('dòng sai định dạng → null (bỏ dòng, không vỡ cả danh sách)', () => {
    expect(normalizeOrg({ organizeId: 123 })).toBeNull();
    expect(normalizeOrg(null)).toBeNull();
    expect(normalizeOrg('chuỗi')).toBeNull();
  });
});

describe('normalizeOrgList — danh sách OrgList thô', () => {
  it('rỗng đúng trên demo → []', () => {
    expect(normalizeOrgList([])).toEqual([]);
  });

  it('null / không phải mảng → []', () => {
    expect(normalizeOrgList(null)).toEqual([]);
    expect(normalizeOrgList(undefined)).toEqual([]);
    expect(normalizeOrgList({})).toEqual([]);
    expect(normalizeOrgList('không phải mảng')).toEqual([]);
  });

  it('lọc dòng lỗi, giữ dòng đúng', () => {
    expect(
      normalizeOrgList([
        { organizeId: 'org-1', name: 'Cơ sở 1', zt: '1' },
        { organizeId: 999 },
        null,
        { organizeId: 'org-2', name: 'Cơ sở 2', zt: '1' },
      ]),
    ).toEqual([
      { organizeId: 'org-1', topOrganizeId: null, code: null, name: 'Cơ sở 1', parentId: null, zt: '1' },
      { organizeId: 'org-2', topOrganizeId: null, code: null, name: 'Cơ sở 2', parentId: null, zt: '1' },
    ]);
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

  it('OrgList lỗi/null → orgs [] chứ không ném lỗi ở tầng mapping', () => {
    expect(buildOrgsPayload({ userId: 'user-1', topOrganizeId: DEMO_ORG_ID }, null).orgs).toEqual([]);
  });
});

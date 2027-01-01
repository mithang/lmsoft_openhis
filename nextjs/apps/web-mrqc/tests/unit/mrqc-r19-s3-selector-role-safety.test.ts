import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Vòng 19 S3 — rà Selector/GetSysUserSelectorTree/UpdateUserRole
 * (vòng 18 S1+S2). Mock toàn bộ upstream, KHÔNG ghi DB thật; ghi
 * vai trò khi kiểm chứng trực tiếp chỉ trên tài khoản ZZFAKE và
 * dọn về tập rỗng (0 vai trò) được. Chốt mới:
 *  - Cây chọn người dùng fail-closed danh tính: nút người dùng
 *    thiếu StaffId/UserId, checkstate/cờ sai kiểu, trùng StaffId
 *    khác UserId đều lỗi; cùng nhân viên hai nút khử trùng kết quả.
 *  - Client chốt shape cây (selectorNodesOf) + chống phản hồi muộn.
 *  - BFF sso-admin chặn tham số của action khác bị bỏ qua im lặng.
 *  - Ghi vai trò: tài khoản đích mơ hồ (trùng khác mã/quá trần
 *    quét) 409 không ghi; baseHeldIds lệch tập hiện tại 409 không
 *    ghi; dọn ZZFAKE về 0 vai trò với tập gốc khớp vẫn qua.
 */
// Vòng 57 S1 (residual vòng 56): importOriginal giữ helper thật
// (isBlankIdentityText mà user-token/route vai-tro dùng cho guard
// operator/tổ chức), chỉ thay getSession/withSessionRefresh.
vi.mock('@/lib/session', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/lib/session')>();
  return {
    ...orig,
    getSession: vi.fn(),
    withSessionRefresh: (_req: unknown, res: unknown) => res,
  };
});
vi.mock('@/lib/users', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/lib/users')>();
  return { ...orig, fetchSysUserPage: vi.fn() };
});
vi.mock('@/lib/sso-admin', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/lib/sso-admin')>();
  return { ...orig, callSsoAdmin: vi.fn(), callSsoAdminUpdateUserRole: vi.fn() };
});

import { POST as ssoAdminPost } from '@/app/api/sso-admin/route';
import { GET, POST } from '@/app/api/nguoi-dung/[account]/vai-tro/route';
import { getSession } from '@/lib/session';
import { fetchSysUserPage } from '@/lib/users';
import { callSsoAdmin, callSsoAdminUpdateUserRole } from '@/lib/sso-admin';
import { checkBaseHeldSet, parseRoleOptions } from '@/lib/user-roles';
import {
  initialCheckedUserIds,
  normalizeSelectorTree,
  selectedSelectorUsers,
  selectorNodesOf,
  selectorResultText,
} from '@/lib/user-selector';

const mockedSession = vi.mocked(getSession);
const mockedPage = vi.mocked(fetchSysUserPage);
const mockedRead = vi.mocked(callSsoAdmin);
const mockedWrite = vi.mocked(callSsoAdminUpdateUserRole);

const OPERATOR = {
  userId: 'op-1', userCode: '000000', userName: '000000',
  topOrganizeId: 'org-1',
} as never;

const TREE = [
  { id: 'role-qc', text: 'Kiểm soát chất lượng', code: 'QC', selected: true, checkstate: 1 },
  { id: 'role-doc', text: 'Bác sĩ', code: 'BS', selected: false, checkstate: 0 },
];

const SELECTOR_RAW = [
  { id: 'staff-zzfake', parentId: 'd1', text: 'ZZFAKE', value: 'user-zzfake', Code: 'ZZFAKE01', showcheck: true, checkstate: 1, Ex3: 'org1' },
  { id: 'd1', parentId: 'org1', text: 'Khoa Nội', value: 'NOI', showcheck: false, isexpand: true, hasChildren: true },
  { id: 'org1', parentId: null, text: 'Bệnh viện Đa khoa', value: 'BV', showcheck: false, isexpand: true, hasChildren: true },
];

// Route vai-tro kiểu trả về gồm undefined (mẫu prep.response) nhưng
// runtime luôn trả Response — test dùng non-null assertion.
function roleReq(method: string, body?: unknown) {
  return new NextRequest('http://127.0.0.1:3020/api/nguoi-dung/zzfake01/vai-tro', {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
const params = { params: Promise.resolve({ account: 'zzfake01' }) };

function ssoReq(body: unknown) {
  return new NextRequest('http://127.0.0.1:3020/api/sso-admin', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedSession.mockReturnValue(OPERATOR);
  mockedPage.mockResolvedValue({
    rows: [{ account: 'zzfake01', id: 'user-zzfake', name: 'ZZFAKE', organizeId: 'org-1', topOrganizeId: 'org-1' }],
    total: 1, departmentFiltered: false,
  } as never);
  mockedRead.mockResolvedValue(TREE as never);
  mockedWrite.mockResolvedValue('Thao tác thành công (hiệu lực khi người dùng đăng nhập lại)' as never);
});

describe('normalizeSelectorTree fail-closed danh tính', () => {
  it('nút người dùng thiếu id/value, checkstate/cờ sai kiểu -> ném', () => {
    expect(() => normalizeSelectorTree([
      { id: '', parentId: 'd1', text: 'ZZFAKE', value: 'user-1', showcheck: true, checkstate: 0 },
    ])).toThrow();
    expect(() => normalizeSelectorTree([
      { id: 'staff-1', parentId: 'd1', text: 'ZZFAKE', value: null, showcheck: true, checkstate: 0 },
    ])).toThrow();
    expect(() => normalizeSelectorTree([
      { ...SELECTOR_RAW[0], checkstate: '1' },
    ])).toThrow();
    expect(() => normalizeSelectorTree([
      { ...SELECTOR_RAW[0], checkstate: 2 },
    ])).toThrow();
    expect(() => normalizeSelectorTree([
      { ...SELECTOR_RAW[0], showcheck: 'true' },
    ])).toThrow();
  });

  it('trùng StaffId khác UserId -> ném; cùng UserId khử trùng kết quả', () => {
    expect(() => normalizeSelectorTree([
      SELECTOR_RAW[0],
      { ...SELECTOR_RAW[0], parentId: 'd2', value: 'user-khac' },
    ])).toThrow();
    const nodes = normalizeSelectorTree([
      SELECTOR_RAW[0],
      { ...SELECTOR_RAW[0], parentId: 'd2' },
      SELECTOR_RAW[1],
      SELECTOR_RAW[2],
    ]);
    expect(initialCheckedUserIds(nodes)).toEqual(['staff-zzfake']);
    expect(selectedSelectorUsers(nodes, new Set(['staff-zzfake']))).toHaveLength(1);
    expect(selectorResultText(nodes, new Set(['staff-zzfake']), 'values')).toBe('user-zzfake');
  });

  it('selectorNodesOf phía client chặt shape + count + danh tính', () => {
    const nodes = normalizeSelectorTree(SELECTOR_RAW);
    expect(selectorNodesOf(nodes, 3)).toEqual(nodes);
    expect(selectorNodesOf(nodes, 2)).toBeNull();
    expect(selectorNodesOf([{ ...nodes[0], value: null }], 1)).toBeNull();
    expect(selectorNodesOf([{ ...nodes[0], checkstate: 2 }], 1)).toBeNull();
    expect(selectorNodesOf([{ ...nodes[0], userPassword: 'x' }], 1)).toBeNull();
    expect(selectorNodesOf([], 0)).toEqual([]);
  });
});

describe('checkBaseHeldSet', () => {
  it('khớp/lệch/sai kiểu; vai trò gốc không còn trong options là lệch', () => {
    const opts = parseRoleOptions(TREE)!;
    expect(checkBaseHeldSet(['role-qc'], opts)).toBe('match');
    expect(checkBaseHeldSet([], opts)).toBe('mismatch');
    expect(checkBaseHeldSet(['role-doc'], opts)).toBe('mismatch');
    expect(checkBaseHeldSet(['role-da-xoa'], opts)).toBe('mismatch');
    expect(checkBaseHeldSet(['role-qc', 'role-qc'], opts)).toBe('invalid');
    expect(checkBaseHeldSet([' role-qc '], opts)).toBe('invalid');
    expect(checkBaseHeldSet('role-qc', opts)).toBe('invalid');
  });
});

describe('BFF sso-admin chặn tham số chéo action', () => {
  it('cây chọn người dùng đúng tham số -> 200 kèm count', async () => {
    mockedRead.mockResolvedValue(SELECTOR_RAW as never);
    const res = await ssoAdminPost(ssoReq({
      action: 'GetSysUserSelectorTree', keyValue: 'role-qc',
      isShowEmpty: false, isExpand: true, isContansChildOrg: true,
    }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.count).toBe(3);
    expect(body.data[0]).toMatchObject({ id: 'staff-zzfake', value: 'user-zzfake', checkstate: 1 });
  });

  it('tham số của action khác -> 400, không gọi upstream', async () => {
    for (const body of [
      { action: 'GetSysLogGridJson', keyValue: 'role-qc' },
      { action: 'GetSysUserSelectorTree', keyword: 'zzfake' },
      { action: 'GetSysUserSelectorTree', targetUserId: 'user-zzfake' },
      { action: 'GetRoleList', targetUserId: 'user-zzfake', page: 2 },
      { action: 'GetRoleGridJson', isShowEmpty: true },
    ]) {
      const res = await ssoAdminPost(ssoReq(body));
      expect(res.status).toBe(400);
    }
    expect(mockedRead).not.toHaveBeenCalled();
  });
});

describe('ghi vai trò an toàn trên ZZFAKE, dọn về 0', () => {
  it('trùng tài khoản khác mã người dùng -> 409, không ghi', async () => {
    mockedPage.mockResolvedValue({
      rows: [
        { account: 'zzfake01', id: 'user-zzfake', name: 'ZZFAKE', organizeId: 'org-1', topOrganizeId: 'org-1' },
        { account: ' ZZFAKE01 ', id: 'user-khac', name: 'Người khác', organizeId: 'org-1', topOrganizeId: 'org-1' },
      ],
      total: 2, departmentFiltered: false,
    } as never);
    const res = (await POST(roleReq('POST', { roleIds: [], confirm: true }), params))!;
    expect(res.status).toBe(409);
    expect(mockedWrite).not.toHaveBeenCalled();
    expect((await GET(roleReq('GET'), params))!.status).toBe(409);
  });

  it('quá trần quét 1000 dòng khớp từ khóa -> 409, không ghi', async () => {
    mockedPage.mockImplementation((async (_op: never, opts: { offset: number }) => ({
      rows: Array.from({ length: 100 }, (_, i) => ({
        account: `khac${opts.offset + i}`, id: `user-${opts.offset + i}`, name: 'Khác',
      })),
      total: 1500, departmentFiltered: false,
    })) as never);
    const res = (await POST(roleReq('POST', { roleIds: [], confirm: true }), params))!;
    expect(res.status).toBe(409);
    expect(mockedWrite).not.toHaveBeenCalled();
  });

  it('baseHeldIds lệch tập hiện tại -> 409, không ghi; trùng -> 400', async () => {
    const mismatch = (await POST(
      roleReq('POST', { roleIds: [], confirm: true, baseHeldIds: [] }), params,
    ))!;
    expect(mismatch.status).toBe(409);
    const invalid = (await POST(
      roleReq('POST', { roleIds: [], confirm: true, baseHeldIds: ['role-qc', 'role-qc'] }), params,
    ))!;
    expect(invalid.status).toBe(400);
    expect(mockedWrite).not.toHaveBeenCalled();
  });

  it('dòng trùng do join cùng mã + tập gốc khớp: dọn về 0 vai trò', async () => {
    mockedPage.mockResolvedValue({
      rows: [
        { account: 'zzfake01', id: 'user-zzfake', name: 'ZZFAKE', organizeId: 'org-1', topOrganizeId: 'org-1' },
        { account: 'zzfake01', id: 'user-zzfake', name: 'ZZFAKE', organizeId: 'org-1', topOrganizeId: 'org-1' },
      ],
      total: 2, departmentFiltered: false,
    } as never);
    mockedRead
      .mockResolvedValueOnce(TREE as never)
      .mockResolvedValueOnce(TREE.map((r) => ({ ...r, selected: false, checkstate: 0 })) as never);
    const res = (await POST(
      roleReq('POST', { roleIds: [], confirm: true, baseHeldIds: ['role-qc'] }), params,
    ))!;
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual([]);
    expect(body.count).toBe(0);
    expect(mockedWrite).toHaveBeenCalledWith(OPERATOR, {
      targetUserId: 'user-zzfake', roleIds: [],
    });
  });

  it('UI nối chốt mới: selectorNodesOf/chống muộn + baseHeldIds', () => {
    const selector = readFileSync('src/app/nguoi-dung/chon/UserSelectorClient.tsx', 'utf8');
    expect(selector).toContain('selectorNodesOf(json.data, json.count)');
    expect(selector).toContain('seqRef');
    const detail = readFileSync('src/app/nguoi-dung/[account]/UserDetailClient.tsx', 'utf8');
    expect(detail).toContain('baseHeldIds: options.filter((o) => o.held).map((o) => o.id)');
  });
});

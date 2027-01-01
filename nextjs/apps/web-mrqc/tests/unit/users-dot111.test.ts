import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { ApiError } from '@his-next/api-client';
import {
  buildSysUserPageBody,
  DEPT_FILTER_FETCH_LIMIT,
  filterByDepartmentCode,
  isAdminOperator,
  resolveUserOrganizeId,
  resolveVendorSort,
  SysUserRowSchema,
  toPublicUser,
  usersError,
  usersOk,
  usersUnauthorized,
} from '@/lib/users';
import { createSession, SESSION_COOKIE } from '@/lib/session';
import { GET as listGET } from '@/app/api/nguoi-dung/route';
import { GET as detailGET } from '@/app/api/nguoi-dung/[account]/route';

/**
 * dot-111 — unit test tầng BFF bảng người dùng chỉ-đọc (#120, MRQC; copy mẫu dot-56 #61).
 *
 * Fixture: /tmp/dot56-probe-results.json chỉ ghi KIỂU field (probe đã lược
 * giá trị nhạy cảm), không ghi giá trị thật — nên 2 dòng mẫu dưới đây là
 * fixture TỔNG HỢP theo đúng shape 14 field probe (account demo 000000 +
 * tên/ghi chú đã biết từ demo; dòng 2 hoàn toàn giả). Dòng nào cũng ghi rõ
 * nguồn trong comment. Không có token/secret/mật khẩu thật trong file này.
 */

const DEMO_ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
const DEMO_TOP_ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f'; // live dot-111: topOrganizeId == organizeId ở dòng admin demo

const mockFetch = vi.hoisted(() => vi.fn());
vi.mock('@/lib/users', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/lib/users')>();
  return { ...mod, fetchSysUserPage: mockFetch };
});

/** Dòng 1: dòng thật của admin demo (probe live dot-111: name 'Quan tri vien' không dấu, locked=false, organizeName null, id b245a633-...). */
const rowAdmin = {
  gh: '000000',
  name: 'Quan tri vien',
  departmentCode: 'KS01',
  departmentName: 'Khoa Nội',
  organizeId: DEMO_ORG,
  organizeName: null,
  id: 'b245a633-1976-4dae-9153-58afed9d2b70',
  topOrganizeId: DEMO_TOP_ORG,
  account: '000000',
  languageType: null,
  userPassword: null,
  userSecretkey: null,
  locked: false,
  zt: '1',
};
/** Dòng 2: fixture tổng hợp (locked=null như 1 dòng probe đã gặp). */
const rowSynthetic = {
  gh: 'NV0001',
  name: 'Nguyễn Văn A',
  departmentCode: 'KS04',
  departmentName: 'Khoa Phụ sản',
  organizeId: DEMO_ORG,
  organizeName: null,
  id: '11111111-2222-3333-4444-555555555555',
  topOrganizeId: DEMO_TOP_ORG,
  account: 'NV0001',
  languageType: null,
  userPassword: null,
  userSecretkey: null,
  locked: null,
  zt: '1',
};

const operator = {
  userId: 'b245a633-1976-4dae-9153-58afed9d2b70',
  userCode: '000000',
  userName: '000000',
  topOrganizeId: DEMO_ORG,
};

function authedRequest(path: string): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest(`http://127.0.0.1:3020${path}`, {
    headers: { cookie: `${SESSION_COOKIE}=${id}` },
  });
}

describe('users.ts — schema parse đúng 14 field thật từ probe dot-56 (copy dot-111)', () => {
  it('SysUserRowSchema parse 2 dòng mẫu (locked=false và locked=null, organizeName/languageType null)', () => {
    for (const row of [rowAdmin, rowSynthetic]) {
      const parsed = SysUserRowSchema.parse(row);
      expect(parsed.account).toBe(row.account);
      expect(parsed.organizeName).toBeNull();
      expect(parsed.languageType).toBeNull();
    }
    expect(SysUserRowSchema.parse(rowAdmin).locked).toBe(false);
    expect(SysUserRowSchema.parse(rowSynthetic).locked).toBeNull();
  });

  it('toPublicUser fail-closed khi vendor trả userPassword/userSecretkey non-null (vòng 5 S4)', () => {
    // Hành vi cũ xóa thầm đã bị thay bằng rejectSecretFields
    // (mrqc-r5-s4 khóa throw); assertion dot-111 cập nhật theo.
    expect(() => toPublicUser({ ...rowAdmin, userPassword: 'HASH_BI_LO' })).toThrow();
    expect(() => toPublicUser({ ...rowAdmin, userSecretkey: 'SECRET_BI_LO' })).toThrow();
    const pub = toPublicUser(rowAdmin) as Record<string, unknown>;
    expect(pub['account']).toBe('000000');
    expect('userPassword' in pub).toBe(false);
    expect('userSecretkey' in pub).toBe(false);
  });

  it('schema lỏng: zt số vẫn parse (vendor lúc string lúc số)', () => {
    expect(SysUserRowSchema.parse({ ...rowAdmin, zt: 1 }).zt).toBe(1);
  });
});

describe('buildSysUserPageBody — đúng shape probe đã verify', () => {
  it('có AppId His.NextJS + OrganizeId session + Timestamp ISO8601', () => {
    const body = buildSysUserPageBody(DEMO_ORG, { offset: 0, limit: 10 });
    expect(body['AppId']).toBe('His.NextJS');
    expect(body['OrganizeId']).toBe(DEMO_ORG);
    expect(Number.isNaN(Date.parse(body['Timestamp'] as string))).toBe(false);
  });

  it('Data đúng shape vendor: offset/limit/sort/order/queryParams.keyword, không có search', () => {
    const body = buildSysUserPageBody(DEMO_ORG, {
      offset: 10,
      limit: 5,
      sort: 'account',
      order: 'desc',
      keyword: '000000',
    });
    expect(body['Data']).toEqual({
      offset: 10,
      limit: 5,
      sort: 'Account',
      order: 'desc',
      queryParams: { keyword: '000000' },
    });
    expect('search' in (body['Data'] as Record<string, unknown>)).toBe(false);
  });

  it('không keyword → queryParams rỗng (đúng body probe (a)/(b)/(d))', () => {
    const body = buildSysUserPageBody(DEMO_ORG, { offset: 0, limit: 10 });
    expect((body['Data'] as Record<string, unknown>)['queryParams']).toEqual({});
  });

  it('resolveVendorSort: map đúng tên property vendor, key lạ → Account', () => {
    expect(resolveVendorSort('account')).toBe('Account');
    expect(resolveVendorSort('name')).toBe('Name');
    expect(resolveVendorSort('departmentCode')).toBe('DepartmentCode');
    expect(resolveVendorSort('ten-la-khong-co')).toBe('Account');
    expect(resolveVendorSort(undefined)).toBe('Account');
  });

  it('DEPT_FILTER_FETCH_LIMIT = 1000 (lấy đủ trang lớn khi lọc khoa ở BFF)', () => {
    expect(DEPT_FILTER_FETCH_LIMIT).toBe(1000);
  });
});

describe('lọc org/khoa + kiểm tra admin', () => {
  it('resolveUserOrganizeId lấy topOrganizeId của session', () => {
    expect(resolveUserOrganizeId(operator)).toBe(DEMO_ORG);
    expect(resolveUserOrganizeId({ userCode: 'x' })).toBe('');
  });

  it('filterByDepartmentCode khớp chính xác, không phân biệt hoa/thường; dòng null dept bị loại', () => {
    const rows = [rowAdmin, rowSynthetic, { ...rowSynthetic, account: 'NV0002', departmentCode: null }];
    expect(filterByDepartmentCode(rows, 'ks01').map((r) => r.account)).toEqual(['000000']);
    expect(filterByDepartmentCode(rows, 'KS04').map((r) => r.account)).toEqual(['NV0001']);
    expect(filterByDepartmentCode(rows, 'KS99')).toEqual([]);
    expect(filterByDepartmentCode(rows, '')).toHaveLength(3);
  });

  it('isAdminOperator: session thường → false (login chỉ lưu danh tính, không có cờ role)', () => {
    expect(isAdminOperator(operator)).toBe(false);
    expect(isAdminOperator({ ...operator, isAdministrator: true })).toBe(true);
    expect(isAdminOperator({ ...operator, isRoot: true })).toBe(true);
    expect(isAdminOperator({ ...operator, isHospAdministrator: true })).toBe(true);
  });
});

describe('response chuẩn — hợp đồng với builder B', () => {
  it('usersOk: {ok, data, total, source.endpoint, orgFiltered}', async () => {
    const res = usersOk([toPublicUser(rowAdmin)], 7, { departmentFiltered: false });
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['ok']).toBe(true);
    expect(body['total']).toBe(7);
    expect(body['source']).toEqual({ endpoint: 'api/sysuser/GetSysUserPage' });
    expect(body['orgFiltered']).toBe(true);
    expect(body['departmentFiltered']).toBe(false);
  });

  it('usersUnauthorized: 401 kind AUTH', async () => {
    const res = usersUnauthorized();
    expect(res.status).toBe(401);
    expect(((await res.json()) as Record<string, unknown>)['kind']).toBe('AUTH');
  });

  it('usersError: ApiError 401 → 401 AUTH; lỗi upstream → 502 UPSTREAM', async () => {
    const auth = usersError(new ApiError('Xác thực token thất bại', { code: 40000, status: 401 }), 'danh sách người dùng');
    expect(auth.status).toBe(401);
    expect(((await auth.json()) as Record<string, unknown>)['kind']).toBe('AUTH');
    const up = usersError(new ApiError('HTTP 500', { code: 'HTTP_500', status: 500 }), 'danh sách người dùng');
    expect(up.status).toBe(502);
    const upBody = (await up.json()) as Record<string, unknown>;
    expect(upBody['kind']).toBe('UPSTREAM');
    expect(upBody['error']).toBe('Không tải được danh sách người dùng');
  });
});

describe('GET /api/nguoi-dung — route bảng user', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('401 khi chưa login (không cookie session)', async () => {
    const res = await listGET(new NextRequest('http://127.0.0.1:3020/api/nguoi-dung'));
    expect(res.status).toBe(401);
    expect(((await res.json()) as Record<string, unknown>)['kind']).toBe('AUTH');
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('200 + shape chuẩn, truyền đúng offset/limit/sort/order/keyword sang fetch', async () => {
    mockFetch.mockResolvedValue({
      rows: [toPublicUser(rowAdmin)],
      total: 7,
      departmentFiltered: false,
    });
    const res = await listGET(
      authedRequest('/api/nguoi-dung?keyword=000&offset=0&limit=10&sort=account&order=desc'),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['ok']).toBe(true);
    expect(body['total']).toBe(7);
    expect(body['source']).toEqual({ endpoint: 'api/sysuser/GetSysUserPage' });
    expect(mockFetch).toHaveBeenCalledWith(
      expect.objectContaining({ topOrganizeId: DEMO_ORG }),
      expect.objectContaining({ offset: 0, limit: 10, sort: 'account', order: 'desc', keyword: '000' }),
    );
    // Không để client truyền org: fetch chỉ nhận operator (org lấy từ session).
    const fetchArg = mockFetch.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(fetchArg['topOrganizeId']).toBe(DEMO_ORG);
  });

  it('departmentCode được truyền xuống fetch (BFF tự lọc khoa)', async () => {
    mockFetch.mockResolvedValue({ rows: [toPublicUser(rowAdmin)], total: 1, departmentFiltered: true });
    const res = await listGET(authedRequest('/api/nguoi-dung?departmentCode=KS01'));
    expect(res.status).toBe(200);
    expect(((await res.json()) as Record<string, unknown>)['departmentFiltered']).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ departmentCode: 'KS01' }),
    );
  });

  it('400 khi offset/limit không hợp lệ', async () => {
    const res = await listGET(authedRequest('/api/nguoi-dung?offset=-1&limit=0'));
    expect(res.status).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('502 kind UPSTREAM khi fetch lỗi', async () => {
    mockFetch.mockRejectedValue(new ApiError('HTTP 500', { code: 'HTTP_500', status: 500 }));
    const res = await listGET(authedRequest('/api/nguoi-dung'));
    expect(res.status).toBe(502);
    expect(((await res.json()) as Record<string, unknown>)['kind']).toBe('UPSTREAM');
  });
});

describe('GET /api/nguoi-dung/[account] — chi tiết 1 user', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('401 khi chưa login', async () => {
    const res = await detailGET(new NextRequest('http://127.0.0.1:3020/api/nguoi-dung/000000'), {
      params: Promise.resolve({ account: '000000' }),
    });
    expect(res.status).toBe(401);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('200 đúng 1 row khi keyword account khớp', async () => {
    mockFetch.mockResolvedValue({ rows: [toPublicUser(rowAdmin)], total: 1, departmentFiltered: false });
    const res = await detailGET(authedRequest('/api/nguoi-dung/000000'), {
      params: Promise.resolve({ account: '000000' }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect((body['data'] as Record<string, unknown>)['account']).toBe('000000');
    expect(body['source']).toEqual({ endpoint: 'api/sysuser/GetSysUserPage' });
    expect(mockFetch).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ keyword: '000000' }),
    );
  });

  it('404 khi keyword 0 dòng', async () => {
    mockFetch.mockResolvedValue({ rows: [], total: 0, departmentFiltered: false });
    const res = await detailGET(authedRequest('/api/nguoi-dung/ZZZ_KHONG_TON_TAI'), {
      params: Promise.resolve({ account: 'ZZZ_KHONG_TON_TAI' }),
    });
    expect(res.status).toBe(404);
    expect(((await res.json()) as Record<string, unknown>)['error']).toBe('Không tìm thấy người dùng');
  });

  it('404 khi keyword trả dòng khác account (khớp theo tên, không khớp account)', async () => {
    mockFetch.mockResolvedValue({ rows: [toPublicUser(rowSynthetic)], total: 1, departmentFiltered: false });
    const res = await detailGET(authedRequest('/api/nguoi-dung/000000'), {
      params: Promise.resolve({ account: '000000' }),
    });
    expect(res.status).toBe(404);
  });

  it('502 khi upstream lỗi', async () => {
    mockFetch.mockRejectedValue(new Error('Lỗi mạng'));
    const res = await detailGET(authedRequest('/api/nguoi-dung/000000'), {
      params: Promise.resolve({ account: '000000' }),
    });
    expect(res.status).toBe(502);
  });
});

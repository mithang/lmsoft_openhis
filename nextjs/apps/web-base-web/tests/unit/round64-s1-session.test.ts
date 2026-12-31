import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 64 S1 web-base-web, nền V2.2 9ff1892d7 — rà soát
 * session/CSRF/security trong src/lib (không merge/push,
 * parent tích hợp; không đụng Shell.tsx/globals.css).
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib + test này) → Review (đọc session/csrf/
 * sso-adopt/must-change/env/identity-sig và test S1 vòng
 * 55–63 để không trùng: vòng 55 gom biến thể hoa-thường ở
 * enrich MustChangePassword, vòng 56 ở normalizeOperator,
 * vòng 60–63 chốt danh tính phiên) → Development (test đỏ
 * trước, sửa tối thiểu fail-closed) → Testing (targeted
 * vitest + hồi quy vòng 55/63, tsc, không build, không đăng
 * nhập thật, không gọi upstream thật) → Review (đọc lại
 * diff, tiếng Việt đầy đủ dấu) → Publishing (chỉ commit
 * branch slice).
 *
 * Khuyết thật còn sót: getMenuList (lib/baseapi.ts) enrich
 * vai trò/cờ quyền qua BuildLoginStatusOpr khi phiên chưa có
 * roleIdList, nhưng chỉ đọc `camel ?? Pascal` cho từng
 * trường và không đối chiếu danh tính enrich với userId của
 * phiên. Payload enrich của người khác (lệch/cache/upstream
 * trả nhầm) vẫn cấp roleIdList/isRoot/isAdministrator của
 * người kia cho menu của phiên hiện hành; hai biến thể
 * hoa-thường lệch nhau ({isRoot:true, IsRoot:false},
 * {roleIdList:[], RoleIdList:['r-admin']}) thì biến thể
 * camel thắng lặng lẽ, kể cả biến thể passthrough viết hoa
 * toàn bộ (ISROOT) bị bỏ qua như không tồn tại — trái chốt
 * gom biến thể vòng 55/56 vì .NET bind không phân biệt
 * hoa-thường. Nay gom mọi khóa fold trùng của
 * userId/roleIdList/isRoot/isAdministrator: danh tính phải
 * khớp đúng userId phiên, biến thể phải nhất quán (cờ
 * vendor 1/0 như bool, danh sách so từng phần tử), lệch
 * nhau/sai kiểu là payload mơ hồ -> ném lỗi tường minh,
 * không xin menu bằng quyền không chứng minh được là của
 * phiên. [] thật, cờ false/0 thật và payload Pascal toàn
 * bộ nhất quán giữ nguyên.
 */

const mockPost = vi.hoisted(() => vi.fn());

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    post = mockPost;
  },
}));

vi.mock('../../src/lib/user-token', () => ({
  getServiceToken: vi.fn(async () => 'token-dich-vu-gia'),
}));

import { getMenuList } from '@/lib/baseapi';

const operator = { userId: 'u1', topOrganizeId: 'org1' };

/** Enrich trả payload cho sẵn; xin menu ghi lại body và trả [] thật. */
function stubUpstream(enriched: Record<string, unknown> | null) {
  const menuBodies: Array<Record<string, unknown>> = [];
  mockPost.mockImplementation(async (path: string, body: unknown) => {
    if (path === '/api/login/BuildLoginStatusOpr') return enriched;
    if (path === '/api/system/GetMenuList') {
      menuBodies.push(body as Record<string, unknown>);
      return [];
    }
    throw new Error(`Đường upstream không mong đợi: ${path}`);
  });
  return menuBodies;
}

beforeEach(() => {
  vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  mockPost.mockReset();
});

describe('vòng 64 S1 — enrich menu phải chứng minh đúng người của phiên', () => {
  it('enrich của người khác -> ném lỗi, không xin menu bằng vai trò/cờ của người kia', async () => {
    const menuBodies = stubUpstream({
      userId: 'u-admin',
      userCode: 'NVADMIN',
      roleIdList: ['r-admin'],
      isRoot: true,
      isAdministrator: true,
    });
    await expect(getMenuList(operator)).rejects.toThrow(
      'Không tìm thấy thông tin người dùng để lấy danh mục',
    );
    expect(menuBodies).toEqual([]);
  });

  it('biến thể cờ quyền lệch nhau -> payload mơ hồ, không để camel thắng lặng lẽ', async () => {
    const menuBodies = stubUpstream({
      userId: 'u1',
      userCode: 'NV01',
      roleIdList: [],
      isRoot: true,
      IsRoot: false,
    });
    await expect(getMenuList(operator)).rejects.toThrow(
      'Không tìm thấy thông tin người dùng để lấy danh mục',
    );
    expect(menuBodies).toEqual([]);
  });

  it('biến thể danh sách vai trò lệch nhau và biến thể viết hoa toàn bộ cũng phải nhất quán', async () => {
    const menuBodies = stubUpstream({
      userId: 'u1',
      userCode: 'NV01',
      roleIdList: [],
      RoleIdList: ['r-admin'],
    });
    await expect(getMenuList(operator)).rejects.toThrow(
      'Không tìm thấy thông tin người dùng để lấy danh mục',
    );
    expect(menuBodies).toEqual([]);

    const menuBodies2 = stubUpstream({
      userId: 'u1',
      userCode: 'NV01',
      roleIdList: [],
      isRoot: false,
      ISROOT: true,
    });
    await expect(getMenuList(operator)).rejects.toThrow(
      'Không tìm thấy thông tin người dùng để lấy danh mục',
    );
    expect(menuBodies2).toEqual([]);
  });

  it('khóa hành vi đúng: Pascal toàn bộ nhất quán, [] thật, cờ 0/false thật vẫn xin menu', async () => {
    const menuBodies = stubUpstream({
      UserId: ' u1 ',
      UserCode: 'NV01',
      RoleIdList: [],
      IsRoot: 0,
      IsAdministrator: false,
    });
    await expect(getMenuList(operator)).resolves.toEqual([]);
    expect(menuBodies).toHaveLength(1);
    const data = (menuBodies[0] as { Data: Record<string, unknown> }).Data;
    expect(data.RoleIdList).toEqual([]);
    expect(data.IsRoot).toBe(false);
    expect(data.IsAdministrator).toBe(false);
    expect(data.UserId).toBe('u1');
  });

  it('khóa hành vi đúng: biến thể nhất quán gồm cờ vendor 1 vẫn qua nguyên vẹn', async () => {
    const menuBodies = stubUpstream({
      userId: 'u1',
      UserId: 'u1',
      userCode: 'NV01',
      roleIdList: ['r1'],
      RoleIdList: ['r1'],
      isRoot: 1,
      IsRoot: true,
      isAdministrator: false,
      IsAdministrator: 0,
    });
    await expect(getMenuList(operator)).resolves.toEqual([]);
    expect(menuBodies).toHaveLength(1);
    const data = (menuBodies[0] as { Data: Record<string, unknown> }).Data;
    expect(data.RoleIdList).toEqual(['r1']);
    expect(data.IsRoot).toBe(true);
    expect(data.IsAdministrator).toBe(false);
  });
});

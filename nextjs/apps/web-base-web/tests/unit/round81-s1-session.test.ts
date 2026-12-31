import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { baseBffGet } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

/**
 * Vòng 81 S1 web-base-web, nền dff318a81 — họ trùng khóa còn
 * sót ở BFF: body POST trùng khóa đã invalid (json-body vòng
 * 70–72 S4), trùng biến thể pagination/appid/AuthCancelAll
 * đã chốt (vòng 80/14/16), nhưng query GET /api/base vẫn qua
 * Object.fromEntries(searchParams.entries()) nên trùng khóa
 * exact bị nuốt lặng theo khóa ghi sau thắng
 * (?keyValue=idA&keyValue=idB đọc bản ghi B, ?action=A&action=B
 * chạy B), còn trùng biến thể fold (?keyValue=idA&KeyValue=idB,
 * ?key-value=idA&keyValue=idB, ?action=A&Action=B) đi nguyên
 * hai khóa lên upstream nơi backend P()/bind không phân biệt
 * hoa-thường lấy khóa đầu tiên — cùng một yêu cầu, mỗi lớp
 * hiểu một giá trị, đúng dạng mơ hồ các vòng trước đã đóng ở
 * mọi bề mặt khác. Nay query GET có hai khóa gấp trùng theo
 * chuẩn fold đầy đủ vòng 78 (NFKC/toàn chiều, ký tự vô hình,
 * dấu phân cách, đồng dạng, dấu tổ hợp, leet) bị chặn 400
 * tường minh sau guard phiên/hạn chế đổi mật khẩu, không gọi
 * upstream. Khóa đơn giữ nguyên kể cả giá trị ''/'0'/'false'/
 * 'null' thật và khóa gần giống (page2, keyword2) không gấp
 * trùng; giao diện chỉ gửi Record<string,string> nên không
 * có đường hợp lệ nào gửi trùng khóa query.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib/base-bff.ts + test này, không merge/push,
 * không Shell.tsx) → Review (đối chiếu json-body trùng khóa
 * body, chốt trùng vòng 80/14/16, caller bffGet giao diện)
 * → Development (test đỏ trước, sửa tối thiểu) → Testing
 * (targeted vitest + hồi quy base-bff, tsc nếu RAM đủ) →
 * Review (đọc lại diff, tiếng Việt đầy đủ dấu) → Publishing
 * (chỉ commit branch slice, parent tích hợp).
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const operator = {
  userId: 'user-r81-s1',
  userCode: 'NV81S1',
  userName: 'Người kiểm vòng 81',
  organizeId: 'org-phien-r81',
  topOrganizeId: 'top-org-r81',
};

function authedRequest(path: string, op: typeof operator = operator): NextRequest {
  const { id } = createSession(op);
  return new NextRequest(`http://127.0.0.1:3538${path}`, {
    headers: { cookie: `${SESSION_COOKIE}=${id}` },
  });
}

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue([]);
});

describe('vòng 81 S1 — query GET /api/base trùng khóa fail-closed', () => {
  it('trùng exact action/keyValue/appid bị chặn 400, không gọi upstream', async () => {
    for (const path of [
      '/api/base?action=ClientsData_GetClientsDataJson&action=Role_GetRoleList',
      '/api/base?action=ClientsData_GetClientsDataJson&keyValue=id-a&keyValue=id-b',
      '/api/base?action=Organize_GetAuthOrganizeList&appid=app-a&appid=app-b',
      // Trùng exact cùng giá trị vẫn mơ hồ nguồn gốc như body POST.
      '/api/base?action=ClientsData_GetClientsDataJson&page=1&page=1',
    ]) {
      const res = await baseBffGet(authedRequest(path));
      expect(res.status, path).toBe(400);
      const body = (await res.json()) as { ok: boolean; error?: string };
      expect(body.ok, path).toBe(false);
      expect(body.error, path).toContain('trùng');
    }
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('trùng biến thể fold (hoa-thường/dấu phân cách/leet/vô hình/toàn chiều) bị chặn', async () => {
    for (const path of [
      '/api/base?action=ClientsData_GetClientsDataJson&keyValue=id-a&KeyValue=id-b',
      '/api/base?action=ClientsData_GetClientsDataJson&key-value=id-a&keyValue=id-b',
      '/api/base?action=ClientsData_GetClientsDataJson&keyV4lue=id-a&keyValue=id-b',
      '/api/base?action=ClientsData_GetClientsDataJson&key%E2%80%8BValue=id-a&keyValue=id-b',
      '/api/base?action=ClientsData_GetClientsDataJson&%EF%BD%8BeyValue=id-a&keyValue=id-b',
      '/api/base?action=ClientsData_GetClientsDataJson&Action=Role_GetRoleList',
      '/api/base?action=Organize_GetAuthOrganizeList&appid=app-a&appId=app-b',
    ]) {
      const res = await baseBffGet(authedRequest(path));
      expect(res.status, path).toBe(400);
    }
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('chưa đăng nhập trùng khóa vẫn 401 trước, phiên hạn chế vẫn 403 đổi mật khẩu', async () => {
    const unauth = await baseBffGet(
      new NextRequest(
        'http://127.0.0.1:3538/api/base?action=ClientsData_GetClientsDataJson&keyValue=a&keyValue=b',
      ),
    );
    expect(unauth.status).toBe(401);

    const restricted = await baseBffGet(
      authedRequest(
        '/api/base?action=ClientsData_GetClientsDataJson&keyValue=a&keyValue=b',
        { ...operator, mustChangePassword: true } as typeof operator,
      ),
    );
    expect(restricted.status).toBe(403);
    const body = (await restricted.json()) as { mustChangePassword?: boolean };
    expect(body.mustChangePassword).toBe(true);
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('khóa đơn giá trị thật rỗng/0/false/null và khóa gần giống giữ nguyên', async () => {
    const res = await baseBffGet(
      authedRequest(
        '/api/base?action=ClientsData_GetClientsDataJson&keyword=&zero=0' +
          '&flag=false&note=null&page=1&page2=2&keyword2=abc&rows=15',
      ),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
    const payload = mockCallBase.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.zero).toBe('0');
    expect(payload.flag).toBe('false');
    expect(payload.note).toBe('null');
    expect(payload.page2).toBe('2');
    expect(payload.keyword2).toBe('abc');
    expect(payload.page).toBe(1);
    expect(payload.rows).toBe(15);
  });

  it('biến thể trường cấm bị sanitize cắt (orgScope/OrganizeId) không tính trùng', async () => {
    const res = await baseBffGet(
      authedRequest(
        '/api/base?action=SysDiagnosis_GetGridJson&page=1&rows=15' +
          '&orgScope=*&OrgScope=org-khac&OrganizeId=org-khac&ORGANIZEID=org-khac-2',
      ),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
    const payload = mockCallBase.mock.calls[0][1] as Record<string, unknown>;
    expect(payload).not.toHaveProperty('orgScope');
    expect(payload).not.toHaveProperty('OrganizeId');
  });
});

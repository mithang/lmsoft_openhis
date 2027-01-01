import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSession, SESSION_COOKIE } from '@/lib/session';

/**
 * Vòng 61 S1 (residual vòng 60): GET /api/menu lấy
 * `operator.topOrganizeId ?? null` nên phiên thiếu
 * topOrganizeId (nhưng có organizeId thật, vd bản ghi SSO chỉ
 * mang mã cơ sở cấp dưới) hiện tổ chức null trên Shell dù
 * envelope/JWT user (normalizedUserOrganizeId vòng 12) đã lùi
 * organizeId — tổ chức hiển thị lệch tổ chức dữ liệu. Mã cấp
 * trên trắng/vô hình/bẩn giữa chuỗi cũng chặn mất organizeId
 * sạch, mã kẹp khoảng trắng trả nguyên văn. Nay route dùng
 * chung normalizedUserOrganizeId: topOrganizeId thật ->
 * organizeId thật (chuẩn hóa hai đầu, bẩn giữa chuỗi coi như
 * không hợp lệ); cả hai thiếu/trắng là phiên không dùng được
 * -> 401 fail-closed trước mọi gọi upstream, không gia hạn
 * cookie (mẫu vai-tro vòng 56), thay vì trả menu dưới tổ
 * chức demo của envelope dịch vụ kèm tổ chức null.
 * Workflow: Planning (đọc menu route + normalizedUserOrganizeId
 * + vai-tro vòng 56) -> Review (401 trước 400/upstream, không
 * nới lỏng guard/query/body) -> Development (chỉ menu route)
 * -> Testing (file này đỏ trước/xanh sau + regression họ
 * session/menu) -> Review -> Publishing (parent).
 */
vi.mock('@/lib/baseapi', () => ({
  getMenuListbyAppId: vi.fn(),
  getOrgList: vi.fn(),
}));

import { GET as getMenu } from '@/app/api/menu/route';
import { getMenuListbyAppId, getOrgList } from '@/lib/baseapi';

const BASE_OPERATOR = {
  userId: 'u-r61s1',
  userCode: '000000',
  userName: 'Quản trị',
  topOrganizeId: 'org-top-r61',
  organizeId: 'org-r61',
};
const MINUTE = 60_000;

describe('mrqc-r61-s1 menu: tổ chức phiên lùi organizeId, cả hai thiếu/trắng fail-closed', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.setSystemTime(Date.UTC(2027, 3, 11, 0, 0, 0));
    vi.mocked(getMenuListbyAppId).mockResolvedValue([] as never);
    vi.mocked(getOrgList).mockResolvedValue([
      { organizeId: 'org-con-r61', topOrganizeId: 'org-r61', name: 'Cơ sở con' },
      { organizeId: 'org-r61', topOrganizeId: 'org-r61', name: 'Bệnh viện mẫu' },
      { organizeId: 'org-top-r61', topOrganizeId: 'org-top-r61', name: 'Cơ sở cấp trên' },
    ] as never);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  function req(cookie: string, url = '/api/menu'): NextRequest {
    return new NextRequest(`http://127.0.0.1:3020${url}`, {
      headers: { cookie: `${SESSION_COOKIE}=${cookie}` },
    });
  }

  /** Mint phiên rồi nhảy tới phút 29 (qua throttle gia hạn). */
  function agedSessionId(operator: Record<string, unknown>): string {
    const s = createSession(operator as never);
    vi.setSystemTime(Date.now() + 29 * MINUTE);
    return s.id;
  }

  it('thiếu topOrganizeId (null/vắng) nhưng có organizeId thật: hiện tổ chức cấp dưới + tên khớp, không null', async () => {
    for (const topOrganizeId of [null, undefined]) {
      vi.clearAllMocks();
      const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId });
      const res = await getMenu(req(id));
      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toMatchObject({
        ok: true,
        data: {
          organization: { organizeId: 'org-r61', organizeName: 'Bệnh viện mẫu' },
        },
      });
    }
  });

  it('topOrganizeId trắng/vô hình/bẩn giữa chuỗi không chặn organizeId sạch', async () => {
    for (const topOrganizeId of ['', '   ', '\u200b', 'org\u200btop']) {
      vi.clearAllMocks();
      const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId });
      const res = await getMenu(req(id));
      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toMatchObject({
        ok: true,
        data: { organization: { organizeId: 'org-r61' } },
      });
    }
  });

  it('topOrganizeId thật thắng organizeId; mã kẹp khoảng trắng chuẩn hóa trước khi trả/khớp tên', async () => {
    const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId: '  org-top-r61  ' });
    const res = await getMenu(req(id));
    expect(res.status).toBe(200);
    expect(res.headers.get('Set-Cookie') ?? '').toContain('Max-Age=1800');
    await expect(res.json()).resolves.toMatchObject({
      ok: true,
      data: {
        organization: { organizeId: 'org-top-r61', organizeName: 'Cơ sở cấp trên' },
      },
    });
  });

  it('cả hai thiếu/trắng: 401 fail-closed không gia hạn, không gọi upstream, 401 trước 400 tham số lạ', async () => {
    for (const operator of [
      { ...BASE_OPERATOR, topOrganizeId: null, organizeId: null },
      { ...BASE_OPERATOR, topOrganizeId: '', organizeId: '   ' },
      { ...BASE_OPERATOR, topOrganizeId: '\u200b', organizeId: undefined },
    ]) {
      vi.clearAllMocks();
      const id = agedSessionId(operator);
      const res = await getMenu(req(id));
      expect(res.status).toBe(401);
      expect(res.headers.get('Set-Cookie')).toBeNull();
      await expect(res.json()).resolves.toMatchObject({
        ok: false,
        error: 'Phiên đăng nhập thiếu mã tổ chức, vui lòng đăng nhập lại',
      });
      expect(getMenuListbyAppId).not.toHaveBeenCalled();
      expect(getOrgList).not.toHaveBeenCalled();
    }

    const id = agedSessionId({ ...BASE_OPERATOR, topOrganizeId: null, organizeId: '' });
    const badQuery = await getMenu(req(id, '/api/menu?la=1'));
    expect(badQuery.status).toBe(401);
    expect(badQuery.headers.get('Set-Cookie')).toBeNull();
    expect(getMenuListbyAppId).not.toHaveBeenCalled();
  });

  it('có tổ chức nhưng OrgList không khớp: vẫn 200, organizeName null trung thực (dot-1851 giữ nguyên)', async () => {
    const id = agedSessionId({
      ...BASE_OPERATOR,
      topOrganizeId: null,
      organizeId: 'org-khong-co-trong-danh-sach',
    });
    const res = await getMenu(req(id));
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({
      ok: true,
      data: {
        organization: {
          organizeId: 'org-khong-co-trong-danh-sach',
          organizeName: null,
        },
      },
    });
  });
});

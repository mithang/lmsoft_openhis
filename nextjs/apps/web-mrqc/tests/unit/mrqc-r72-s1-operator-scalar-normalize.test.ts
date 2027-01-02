import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 72 S1 (residual vòng 68–71, residual 13 kiểm kê vòng 71):
 * danh sách mã danh tính đã chuẩn hóa tại cửa nạp phiên vòng 69
 * và mã người thao tác đường ghi đã chốt vòng 70–71, nhưng trường
 * danh tính VÔ HƯỚNG của operator vẫn vào snapshot phiên dạng thô
 * ở cả hai cửa nạp:
 * - normalizeOperator (adopt SSO): asStr giữ nguyên staffId/
 *   userName/departmentCode/topOrganizeId/organizeId/appId/
 *   departmentName/loginIPAddress kẹp đệm hai đầu, trắng toàn bộ
 *   và bẩn ký tự vô hình giữa chuỗi;
 * - switchOrgOperator: operator cơ sở đích được spread nguyên
 *   (chỉ organizeId/topOrganizeId + ba danh sách mã chuẩn hóa).
 * Consumer đầu tiên chỉ trim() (trang thông tin cá nhân khớp hồ
 * sơ theo userId/tài khoản, chọn cơ sở tra theo tài khoản, Shell
 * hiện mã/tên) không gỡ được đệm vô hình hai đầu nên khớp trượt
 * hồ sơ/cơ sở thật, còn mã phụ bẩn giữa chuỗi (staffId/khoa/app)
 * nằm trong snapshot như mã lookalike chờ consumer tin thẳng.
 * Nay chuẩn hóa ngay tại cửa nạp bằng cùng luật
 * normalizedIdentityText: trường phụ kẹp đệm thành sạch, trắng/
 * bẩn giữa chuỗi thành null fail-closed (không strip giữa chuỗi
 * gộp lookalike thành mã thật), khoảng trắng giữa tên và dấu
 * tiếng Việt dạng kết hợp giữ nguyên. Ba trường danh tính chính
 * userId/userCode/rygh chỉ bỏ đệm hai đầu + trắng thành null,
 * bẩn giữa chuỗi GIỮ NGUYÊN để chốt hasOperatorIdentity vòng
 * 15/17 vẫn từ chối cả phiên thay vì lặng lẽ bỏ trường bẩn rồi
 * mint phiên bằng trường còn lại. Mock toàn bộ AuthCenter/
 * BaseAPI, token giả ghép mảnh, không bí mật dạng thật.
 */
const state = vi.hoisted(() => ({
  switchResult: null as unknown,
}));

vi.mock('@his-next/api-client', () => {
  class ApiError extends Error {
    readonly code: number | string;
    constructor(message: string, opts: { code: number | string }) {
      super(message);
      this.name = 'ApiError';
      this.code = opts.code;
    }
  }
  return {
    ApiError,
    ApiClient: class {
      constructor(private opts: { baseUrl: string }) {}
      async post(
        path: string,
        _body: unknown,
        schema?: { parse: (v: unknown) => unknown },
      ): Promise<unknown> {
        if (path.startsWith('/api/Auth/')) {
          const payload = Buffer.from(
            JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }),
          ).toString('base64url');
          // Token giả ghép mảnh ngắn — không phải credential thật.
          const token = [['hea', 'der'].join(''), payload, ['si', 'g'].join('')].join('.');
          return { Token: token };
        }
        const copy =
          state.switchResult === undefined
            ? state.switchResult
            : JSON.parse(JSON.stringify(state.switchResult));
        return schema ? schema.parse(copy) : copy;
      }
    },
  };
});

import { switchOrgOperator } from '@/lib/baseapi';
import { getSession, hasOperatorIdentity } from '@/lib/session';
import { normalizeOperator, resolveSsoAdoptSession } from '@/lib/sso-adopt';

function redisOperator(partial: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    UserId: 'u-r72',
    StaffId: 'staff-r72',
    UserCode: 'acc-r72',
    rygh: 'RY-R72',
    UserName: 'Người dùng R72',
    DepartmentCode: 'K01',
    DepartmentName: 'Khoa Kiểm soát chất lượng',
    LoginIPAddress: '127.0.0.1',
    LoginIPAddressName: 'Máy trạm nội bộ',
    OrganizeId: 'org-r72',
    TopOrganizeId: 'org-top-r72',
    AppId: 'MRQC',
    ...partial,
  };
}

beforeAll(() => {
  vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r72');
});
afterAll(() => {
  vi.unstubAllEnvs();
});

describe('mrqc r72 s1 — trường danh tính vô hướng chuẩn hóa tại cửa nạp phiên', () => {
  it('normalizeOperator: đệm khoảng trắng/vô hình hai đầu bị bỏ ở mọi trường vô hướng', () => {
    const op = normalizeOperator(
      redisOperator({
        UserId: ' \u200bu-r72 ',
        StaffId: '\ufeffstaff-r72 ',
        UserCode: ' acc-r72\u200b',
        rygh: ' RY-R72 ',
        UserName: '  Người dùng R72  ',
        DepartmentCode: '\u200bK01 ',
        DepartmentName: ' Khoa Kiểm soát chất lượng ',
        LoginIPAddress: ' 127.0.0.1 ',
        LoginIPAddressName: ' Máy trạm nội bộ ',
        OrganizeId: '\u200borg-r72',
        TopOrganizeId: ' org-top-r72 ',
        AppId: ' MRQC ',
      }),
    );
    expect(op?.userId).toBe('u-r72');
    expect(op?.staffId).toBe('staff-r72');
    expect(op?.userCode).toBe('acc-r72');
    expect(op?.rygh).toBe('RY-R72');
    expect(op?.userName).toBe('Người dùng R72');
    expect(op?.departmentCode).toBe('K01');
    expect((op as Record<string, unknown> | null)?.departmentName).toBe(
      'Khoa Kiểm soát chất lượng',
    );
    expect(op?.loginIPAddress).toBe('127.0.0.1');
    expect(op?.loginIPAddressName).toBe('Máy trạm nội bộ');
    expect(op?.organizeId).toBe('org-r72');
    expect(op?.topOrganizeId).toBe('org-top-r72');
    expect(op?.appId).toBe('MRQC');
  });

  it('normalizeOperator: trường phụ trắng/bẩn giữa chuỗi thành null fail-closed, không strip gộp lookalike', () => {
    const op = normalizeOperator(
      redisOperator({
        StaffId: 'staff\u200br72',
        UserName: 'Người\u200bdùng R72',
        DepartmentCode: 'K\u200b01',
        DepartmentName: 'Khoa\u202eKiểm soát',
        LoginIPAddress: '127.0.0.\u200b1',
        LoginIPAddressName: '   ',
        OrganizeId: 'org\u200br72',
        TopOrganizeId: '\u200b',
        AppId: 'MR\u200bQC',
      }),
    );
    expect(op).not.toBeNull();
    expect(op?.staffId).toBeNull();
    expect(op?.userName).toBeNull();
    expect(op?.departmentCode).toBeNull();
    expect((op as Record<string, unknown> | null)?.departmentName).toBeNull();
    expect(op?.loginIPAddress).toBeNull();
    expect(op?.loginIPAddressName).toBeNull();
    expect(op?.organizeId).toBeNull();
    expect(op?.topOrganizeId).toBeNull();
    expect(op?.appId).toBeNull();
    // Danh tính chính sạch giữ nguyên để phiên vẫn mint được.
    expect(op?.userId).toBe('u-r72');
    expect(op?.userCode).toBe('acc-r72');
  });

  it('normalizeOperator: giá trị sạch giữ nguyên văn, dấu kết hợp và khoảng trắng giữa tên không đổi', () => {
    const combiningName = 'Nguye\u0302\u0303n Văn R72';
    const op = normalizeOperator(redisOperator({ UserName: combiningName }));
    expect(op?.userName).toBe(combiningName);
    expect(op?.staffId).toBe('staff-r72');
    expect(op?.departmentCode).toBe('K01');
    expect(op?.appId).toBe('MRQC');
  });

  it('normalizeOperator: userId/userCode/rygh bẩn giữa chuỗi giữ nguyên để chốt phiên từ chối cả phiên', async () => {
    for (const partial of [
      { UserId: ' u\u200br72 ', UserCode: 'acc-r72' },
      { UserId: 'u-r72', UserCode: 'acc\u200br72' },
      { rygh: 'RY\u200bR72' },
    ]) {
      const op = normalizeOperator(redisOperator(partial));
      expect(op).not.toBeNull();
      expect(hasOperatorIdentity(op)).toBe(false);
    }
    // Adopt bằng operator bẩn giữa chuỗi: về login, không mint
    // phiên bằng trường còn lại sạch.
    const raw = JSON.stringify(redisOperator({ UserId: 'u\u200br72' }));
    const resolved = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: '11111111-2222-4333-8444-555555555572',
      client: {
        get: vi.fn().mockResolvedValue(raw),
        expire: vi.fn().mockResolvedValue(1),
      },
    });
    expect(resolved.kind).toBe('login');
  });

  it('normalizeOperator: trường chính trắng toàn bộ thành null như vắng mặt', () => {
    const op = normalizeOperator(
      redisOperator({ UserId: '   ', UserCode: 'acc-r72', rygh: '\u200b' }),
    );
    expect(op?.userId).toBeNull();
    expect(op?.rygh).toBeNull();
    expect(hasOperatorIdentity(op)).toBe(true);
  });

  it('adopt SSO: snapshot phiên lưu trường vô hướng đã chuẩn hóa', async () => {
    const raw = JSON.stringify(
      redisOperator({
        UserId: ' \u200bu-r72 ',
        StaffId: 'staff\u200br72',
        DepartmentCode: ' K01 ',
        TopOrganizeId: ' org-top-r72 ',
      }),
    );
    const resolved = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: '11111111-2222-4333-8444-555555555573',
      client: {
        get: vi.fn().mockResolvedValue(raw),
        expire: vi.fn().mockResolvedValue(1),
      },
    });
    expect(resolved.kind).toBe('adopted');
    if (resolved.kind !== 'adopted') return;
    const stored = getSession(resolved.sessionId);
    expect(stored?.userId).toBe('u-r72');
    expect(stored?.staffId).toBeNull();
    expect(stored?.departmentCode).toBe('K01');
    expect(stored?.topOrganizeId).toBe('org-top-r72');
  });

  it('switchOrgOperator: operator cơ sở đích nạp vào phiên với trường vô hướng sạch, bẩn thành null', async () => {
    state.switchResult = {
      userId: ' u-r72 ',
      staffId: 'staff\u200br72',
      userCode: ' acc-r72 ',
      rygh: '\ufeffRY-R72',
      userName: '  Người dùng R72  ',
      departmentCode: ' K02 ',
      departmentName: ' Khoa đích ',
      loginIPAddress: '127.0.0.\u200b1',
      organizeId: 'org-dich-r72',
      topOrganizeId: 'org-top-r72',
      appId: 'MR\u200bQC',
    };
    const next = await switchOrgOperator(
      { userId: 'u-r72', organizeId: 'org-r72', topOrganizeId: 'org-top-r72' },
      'org-dich-r72',
    );
    expect(next.userId).toBe('u-r72');
    expect(next.staffId).toBeNull();
    expect(next.userCode).toBe('acc-r72');
    expect(next.rygh).toBe('RY-R72');
    expect(next.userName).toBe('Người dùng R72');
    expect(next.departmentCode).toBe('K02');
    expect((next as Record<string, unknown>).departmentName).toBe('Khoa đích');
    expect(next.loginIPAddress).toBeNull();
    expect(next.appId).toBeNull();
    expect(next.organizeId).toBe('org-dich-r72');
    expect(next.topOrganizeId).toBe('org-dich-r72');
  });

  it('switchOrgOperator: trường vắng mặt giữ nguyên undefined, null giữ nguyên null', async () => {
    state.switchResult = {
      userId: 'u-r72',
      userCode: null,
      staffId: null,
      organizeId: 'org-dich-r72',
      topOrganizeId: 'org-top-r72',
    };
    const next = await switchOrgOperator(
      { userId: 'u-r72', organizeId: 'org-r72', topOrganizeId: 'org-top-r72' },
      'org-dich-r72',
    );
    expect(next.userCode).toBeNull();
    expect(next.staffId).toBeNull();
    expect(next.departmentCode).toBeUndefined();
    expect(next.appId).toBeUndefined();
  });
});

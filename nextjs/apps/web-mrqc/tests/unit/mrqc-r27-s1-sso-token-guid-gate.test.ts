import { describe, expect, it, vi } from 'vitest';
import {
  SSO_SESSION_TTL_SECONDS,
  validateSsoToken,
} from '@/lib/sso-adopt';

/**
 * Vòng 27 S1 (session/security): token SSO thật luôn là GUID có
 * gạch nối — OperatorProvider.AddCurrent mint
 * `Guid.NewGuid().ToString()` rồi lưu operator JSON ở khóa Redis
 * `OHIS:<guid>`. Trước vòng này validateSsoToken nhận mọi chuỗi
 * cookie không rỗng làm hậu tố khóa `OHIS:<token>`, nên cookie tự
 * chế (endpoint nhận phiên không cần xác thực) trỏ được tới khóa
 * OHIS ngoài họ phiên trong cùng namespace Redis dùng chung:
 * `OHIS:Clinic:Token` (RedisKey.TokenOfOhClinic),
 * `OHIS:list:Token_WithUser_<app>_<userId>_<userCode>` (danh sách
 * token chống đa phiên), `OHIS:TreatedRoom:<orgId>`,
 * `OHIS:Org_<org>:SSOAuthUser...` (cache JWT AuthCenter). Khóa nào
 * chứa JSON giống operator đều được nhận phiên, và expire() còn
 * gia hạn TTL 30 phút cho khóa lạ đó. Mẫu web-base-web vòng 30 S5
 * đã đóng họ này; web-mrqc còn sót.
 *
 * Nay token sai dạng GUID bị từ chối như token hết hạn TRƯỚC khi
 * chạm Redis (không GET, không EXPIRE). GUID hoa/thường đều qua
 * cổng dạng nhưng tra khóa nguyên văn — khóa Redis phân biệt
 * hoa-thường nên bản viết khác tự trượt như phía .NET. Không
 * trim/không gỡ ngoặc: GUID thật không có khoảng trắng hay ngoặc
 * nhọn, chuẩn hóa sẽ mở lại đường trỏ khóa lạ.
 */
const GUID = 'b245a633-1976-4dae-9153-58afed9d2b70';

function operatorJson(): string {
  return JSON.stringify({
    UserId: 'user-r27',
    UserCode: 'acc-r27',
    UserName: 'Người dùng vòng 27',
    OrganizeId: 'org-r27',
    TopOrganizeId: 'org-r27',
    IsRoot: false,
  });
}

/** Fake Redis chứa operator JSON ở mọi khóa được hỏi. */
function fakeRedis() {
  return {
    get: vi.fn(async (_key: string) => operatorJson()),
    expire: vi.fn(async (_key: string, _seconds: number) => 1),
  };
}

describe('mrqc-r27-s1 cổng dạng GUID cho token SSO', () => {
  it.each([
    ['khóa token phòng khám', 'Clinic:Token'],
    [
      'khóa danh sách token chống đa phiên',
      'list:Token_WithUser_His.SSO_user-r27_acc-r27',
    ],
    ['khóa phòng khám từ xa', 'TreatedRoom:org-r27'],
    ['khóa cache JWT AuthCenter', 'Org_org-r27:SSOAuthUserWeb_His.NextJS_acc-r27'],
    ['chuỗi thường không phải GUID', 'not-a-guid'],
    ['GUID đệm khoảng trắng hai đầu', ` ${GUID} `],
    ['GUID không gạch nối', GUID.replaceAll('-', '')],
    ['GUID trong ngoặc nhọn', `{${GUID}}`],
    ['GUID kèm hậu tố khóa lạ', `${GUID}:Clinic:Token`],
  ])('từ chối %s trước khi chạm Redis', async (_label, token) => {
    const redis = fakeRedis();
    expect(await validateSsoToken(token, redis as never)).toBeNull();
    expect(redis.get).not.toHaveBeenCalled();
    expect(redis.expire).not.toHaveBeenCalled();
  });

  it('GUID thật vẫn nhận phiên và gia hạn đúng khóa OHIS:<guid>', async () => {
    const redis = fakeRedis();
    const operator = await validateSsoToken(GUID, redis as never);
    expect(operator?.userId).toBe('user-r27');
    expect(operator?.userCode).toBe('acc-r27');
    expect(redis.get).toHaveBeenCalledWith(`OHIS:${GUID}`);
    expect(redis.expire).toHaveBeenCalledWith(
      `OHIS:${GUID}`,
      SSO_SESSION_TTL_SECONDS,
    );
  });

  it('GUID viết hoa qua cổng dạng, tra khóa nguyên văn', async () => {
    const redis = fakeRedis();
    const upper = GUID.toUpperCase();
    const operator = await validateSsoToken(upper, redis as never);
    expect(operator?.userId).toBe('user-r27');
    expect(redis.get).toHaveBeenCalledWith(`OHIS:${upper}`);
  });

  it('phiên bị đá SIDELINED với GUID thật vẫn bị từ chối, không gia hạn', async () => {
    const redis = {
      get: vi.fn(async (_key: string) => 'SIDELINED'),
      expire: vi.fn(async (_key: string, _seconds: number) => 1),
    };
    expect(await validateSsoToken(GUID, redis as never)).toBeNull();
    expect(redis.expire).not.toHaveBeenCalled();
  });
});

import { describe, expect, it } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';
import { createSession, getSession, hasOperatorIdentity } from '@/lib/session';
import { validateSsoToken } from '@/lib/sso-adopt';

/**
 * Vòng 17 S1 (session/auth): residual họ ký tự vô hình giữa
 * chuỗi vòng 14–16. Chốt mint vòng 15 chỉ kiểm userId/userCode,
 * nhưng `rygh` (mã nhân viên) cũng là mã người vận hành: năm
 * route ghi (cai-dat, cham-diem, don-xin/phe-duyet, hang-muc,
 * tin-nhan/gui) dùng thẳng `operator.userCode ?? operator.rygh`
 * thô làm mã người tạo/phê duyệt gửi upstream. Operator SSO
 * userId sạch + rygh bẩn giữa chuỗi ('gh<ZWSP>1', bidi override)
 * vẫn qua validateSsoToken (còn được refresh TTL Redis) và mint
 * được phiên mang mã lookalike không khớp nhân viên thật —
 * phê duyệt/chấm điểm ghi attribution cho mã giả dạng.
 * Nay hasOperatorIdentity fail-closed khi rygh bẩn giữa chuỗi
 * (kể cả khi userId/userCode sạch, như luật vòng 15) hoặc sai
 * kiểu; trắng toàn bộ/null/thiếu giữ nguyên (rygh là trường
 * phụ, vắng mặt không chặn phiên một trường thật vòng 7).
 * KHÔNG strip giữa chuỗi: strip gộp hai mã chỉ khác ký tự vô
 * hình thành một. Dấu tiếng Việt dạng kết hợp (Mn) giữ nguyên.
 */
function operator(partial: Partial<OperatorModel>): OperatorModel {
  return partial as OperatorModel;
}

describe('mrqc-r17-s1 rygh bẩn ký tự vô hình giữa chuỗi: chốt mint/adopt fail-closed', () => {
  it('mint: rygh bẩn giữa chuỗi không mint được phiên dù userId/userCode sạch', () => {
    for (const rygh of ['gh\u200br17', 'gh\u202er17', 'gh\u0007r17', 'gh\ufe0fr17']) {
      const op = operator({ userId: 'uid-r17', userCode: 'acc-r17', rygh });
      expect(hasOperatorIdentity(op)).toBe(false);
      expect(() => createSession(op)).toThrow('không hợp lệ');
    }
  });

  it('mint: userCode vắng, rygh bẩn là mã vận hành dự phòng duy nhất vẫn fail-closed', () => {
    const op = operator({ userId: 'uid-r17', userCode: null, rygh: 'gh\ufeffr17' });
    expect(hasOperatorIdentity(op)).toBe(false);
    expect(() => createSession(op)).toThrow('không hợp lệ');
  });

  it('mint: rygh sai kiểu (số/object) bị chặn như userId/userCode vòng 7', () => {
    for (const rygh of [123, { code: 'gh-r17' }, ['gh-r17']] as unknown[]) {
      const op = operator({
        userId: 'uid-r17',
        rygh: rygh as OperatorModel['rygh'],
      });
      expect(hasOperatorIdentity(op)).toBe(false);
      expect(() => createSession(op)).toThrow('không hợp lệ');
    }
  });

  it('adopt: bản ghi Redis rygh bẩn giữa chuỗi bị từ chối, không refresh TTL', async () => {
    let expireCalls = 0;
    const fakeRedis = {
      get: async () =>
        JSON.stringify({ UserId: 'uid-r17', UserCode: 'acc-r17', rygh: 'gh\u200br17' }),
      expire: async () => {
        expireCalls += 1;
        return 1;
      },
    };
    await expect(
      validateSsoToken('44444444-5555-4666-8777-888888888888', fakeRedis as never),
    ).resolves.toBeNull();
    expect(expireCalls).toBe(0);
  });

  it('lành tính: rygh sạch/null/trắng toàn bộ/dấu kết hợp vẫn mint và đọc lại nguyên vẹn', () => {
    const clean = createSession(
      operator({ userId: 'uid-r17-ok', userCode: null, rygh: 'gh-r17-ok' }),
    );
    expect(getSession(clean.id)?.rygh).toBe('gh-r17-ok');

    for (const rygh of [null, undefined, ' \u200b\ufeff ']) {
      const s = createSession(operator({ userCode: 'acc-r17-ok', rygh }));
      expect(getSession(s.id)?.userCode).toBe('acc-r17-ok');
    }

    const combining = createSession(
      operator({ userCode: 'acc-r17-ok', rygh: 'Nguye\u0302\u0323n-r17' }),
    );
    expect(getSession(combining.id)?.rygh).toBe('Nguye\u0302\u0323n-r17');
  });
});

import { describe, expect, it } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  rotateSessionId,
  updateSessionOperator,
} from '@/lib/session';

/**
 * Vòng 85 S1 web-base-web, nền 905ab8600 — residual giá trị
 * danh tính của vòng 84 (biến thể giá trị mã) và chốt danh
 * tính trắng vòng 27/60/62: mọi chốt trắng ở biên phiên chỉ
 * dùng trim(), nên mã toàn ký tự điều khiển/định dạng vô hình
 * hoặc dấu tổ hợp đứng một mình (ZWSP U+200B, word joiner
 * U+2060, NUL, dấu sắc tổ hợp U+0301) không bị trim xóa và
 * được coi là mã người dùng thật. Cả hai trường vô hình thì
 * phiên trắng danh tính vẫn mint và qua guard; một trường
 * thật cạnh trường vô hình thì mã vô hình được lưu nguyên,
 * đầu xuôi chỉ trim (xin JWT theo userCode, ký identity)
 * hiểu nó là tài khoản thật thay vì trường vắng mặt. Nay mã
 * danh tính chỉ còn ký tự điều khiển/định dạng/biến thể/dấu
 * tổ hợp sau khi bỏ các ký tự đó và khoảng trắng là trắng
 * như khoảng trắng thường: cả hai trắng thì không mint/cập
 * nhật/xoay, một phía trắng thì chuẩn hóa thành null vắng
 * mặt (cập nhật/xoay kế thừa mã đã biết như vòng 62). Mã
 * thật '0'/'false'/'null', mã chứa ký tự vô hình kèm ký tự
 * thật, chữ tiếng Việt dạng tổ hợp, []/0/false/null thật ở
 * trường passthrough giữ nguyên; mã chứa vô hình vẫn khác
 * mã sạch khi đối chiếu cùng người (fail-closed như cũ).
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib/session.ts + test này, không merge/push,
 * không HO71, không Shell.tsx) → Review (đối chiếu chốt
 * trắng vòng 27/60/62 và đầu đọc trim ở user-token) →
 * Development (test đỏ trước, sửa tối thiểu) → Testing
 * (targeted vitest + hồi quy phiên, tsc nếu RAM đủ) →
 * Review (đọc lại diff, tiếng Việt đầy đủ dấu) →
 * Publishing (chỉ commit branch slice, parent tích hợp).
 */
describe('vòng 85 S1 — danh tính vô hình fail-closed ở biên phiên', () => {
  it('cả userId lẫn userCode toàn ký tự vô hình thì không mint', () => {
    for (const operator of [
      { userId: '\u200b', userCode: '\u2060' },
      { userId: '\u0000', userCode: ' \u200d\ufe0f ' },
      { userId: '\u0301', userCode: null },
      { userId: null, userCode: '\u00ad\u061c' },
    ]) {
      expect(
        () => createSession(operator as never),
        JSON.stringify(operator),
      ).toThrow('thiếu mã người dùng');
    }
  });

  it('một mã thật cạnh mã vô hình: mã vô hình thành null vắng mặt', () => {
    const onlyId = createSession({
      userId: 'u-85',
      userCode: '\u200b',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    } as never);
    const stored = getSession(onlyId.id);
    expect(stored?.userId).toBe('u-85');
    expect(stored?.userCode).toBeNull();
    expect(stored).toMatchObject({
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    });
    destroySession(onlyId.id);

    const onlyCode = createSession({
      userId: '\u2060',
      userCode: 'NV85',
    } as never);
    expect(getSession(onlyCode.id)?.userId).toBeNull();
    expect(getSession(onlyCode.id)?.userCode).toBe('NV85');
    destroySession(onlyCode.id);
  });

  it('cập nhật/xoay trình mã vô hình kế thừa mã đã biết, không xung đột', () => {
    const session = createSession({
      userId: 'u-85',
      userCode: 'NV85',
    } as never);
    expect(
      updateSessionOperator(session.id, {
        userId: 'u-85',
        userCode: '\u200b',
      } as never),
    ).toBe(true);
    expect(getSession(session.id)?.userCode).toBe('NV85');

    const rotated = rotateSessionId(session.id, {
      userId: '\u0000',
      userCode: 'NV85',
    } as never);
    expect(rotated).not.toBeNull();
    expect(getSession(rotated?.id)?.userId).toBe('u-85');
    expect(getSession(rotated?.id)?.userCode).toBe('NV85');
    destroySession(rotated?.id);
  });

  it('mã thật 0/false/null dạng chữ và chữ tổ hợp giữ nguyên', () => {
    for (const userCode of ['0', 'false', 'null', 'a\u0301']) {
      const session = createSession({ userId: null, userCode } as never);
      expect(getSession(session.id)?.userCode).toBe(userCode);
      destroySession(session.id);
    }
    // Ký tự vô hình kèm ký tự thật không phải mã trắng, và
    // vẫn khác mã sạch khi đối chiếu cùng người.
    const session = createSession({
      userId: 'u-85',
      userCode: 'NV85',
    } as never);
    expect(
      updateSessionOperator(session.id, {
        userId: 'u-85',
        userCode: 'NV\u200b85',
      } as never),
    ).toBe(false);
    expect(getSession(session.id)?.userCode).toBe('NV85');
    destroySession(session.id);
  });
});

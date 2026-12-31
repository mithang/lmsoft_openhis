import { describe, expect, it } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';
import {
  createSession,
  destroySession,
  getSession,
  rotateSessionId,
  updateSessionOperator,
} from '@/lib/session';

/**
 * Vòng 62 S1 web-base-web, nền V2.2 13a725242 — rà soát
 * session/auth (không merge/push, parent tích hợp).
 *
 * Quy trình: Planning (worktree/branch riêng, chỉ sửa
 * src/lib/session.ts + test vòng này) → Review (đọc
 * src/lib/session.ts, src/app/api/auth/** và khóa vòng 60 để
 * không lặp việc) → Development (test đỏ trước, sửa tối thiểu
 * fail-closed) → Testing (targeted vitest + hồi quy vòng
 * 32/35/60, tsc, không build, không đăng nhập thật, không ghi
 * DB) → Review (đọc lại diff, tiếng Việt đủ dấu, không chạm
 * giao diện) → Publishing (chỉ commit branch slice).
 *
 * Khuyết thật còn sót sau vòng 60: updateSessionOperator và
 * rotateSessionId chỉ từ chối khi một trường danh tính hai phía
 * đều không trắng mà khác nhau. Phiên mint chỉ có một trường
 * (chỉ userId hoặc chỉ userCode — hợp đồng UALogin cho phép,
 * vòng 60 giữ) mà operator mới chỉ trình trường còn lại của
 * người khác thì không trường nào đối chiếu được, nên không
 * mâu thuẫn và phiên bị thay/xoay sang danh tính người kia tại
 * chỗ, dù không có bằng chứng nào hai phía là cùng một người.
 * Nay cập nhật/xoay phải chứng minh cùng người bằng ít nhất
 * một trường chồng khớp không trắng (userId khớp userId hoặc
 * userCode khớp userCode, sau cắt khoảng trắng) và không trường
 * nào mâu thuẫn; bổ sung trường còn thiếu kèm trường khớp
 * (khóa vòng 35/60) và cùng danh tính đổi tên/cờ vẫn qua.
 */

describe('vòng 62 S1 — cập nhật/xoay phiên phải chứng minh cùng người', () => {
  it('phiên chỉ có userId, operator mới chỉ có userCode người khác -> từ chối, phiên cũ giữ nguyên', () => {
    const { id } = createSession({
      userId: 'user-r62-a',
      userName: 'Người kiểm vòng 62 A',
    } as OperatorModel);
    try {
      expect(
        updateSessionOperator(id, {
          userCode: 'NV62B',
          userName: 'Người kiểm vòng 62 B',
        } as OperatorModel),
      ).toBe(false);
      expect(
        rotateSessionId(id, {
          userCode: 'NV62B',
          userName: 'Người kiểm vòng 62 B',
        } as OperatorModel),
      ).toBeNull();
      const after = getSession(id);
      expect(after?.userId).toBe('user-r62-a');
      expect(after?.userCode).toBeUndefined();
      expect(after?.userName).toBe('Người kiểm vòng 62 A');
    } finally {
      destroySession(id);
    }
  });

  it('phiên chỉ có userCode, operator mới chỉ có userId người khác -> từ chối, phiên cũ giữ nguyên', () => {
    const { id } = createSession({
      userCode: 'NV62A',
      userName: 'Người kiểm vòng 62 A',
    } as OperatorModel);
    try {
      expect(
        updateSessionOperator(id, {
          userId: 'user-r62-b',
          userName: 'Người kiểm vòng 62 B',
        } as OperatorModel),
      ).toBe(false);
      expect(
        rotateSessionId(id, {
          userId: 'user-r62-b',
          userName: 'Người kiểm vòng 62 B',
        } as OperatorModel),
      ).toBeNull();
      const after = getSession(id);
      expect(after?.userId).toBeUndefined();
      expect(after?.userCode).toBe('NV62A');
      expect(after?.userName).toBe('Người kiểm vòng 62 A');
    } finally {
      destroySession(id);
    }
  });

  it('trường còn lại trắng/null cũng không phải bằng chứng cùng người', () => {
    const { id } = createSession({
      userId: 'user-r62-a',
      userCode: '   ',
      userName: 'Người kiểm vòng 62 A',
    } as OperatorModel);
    try {
      expect(
        updateSessionOperator(id, {
          userId: null,
          userCode: 'NV62B',
        } as unknown as OperatorModel),
      ).toBe(false);
      expect(getSession(id)?.userId).toBe('user-r62-a');
    } finally {
      destroySession(id);
    }
  });

  it('bổ sung trường thiếu kèm trường chồng khớp vẫn qua; xoay cùng người vẫn qua', () => {
    const onlyId = createSession({
      userId: 'user-r62-a',
      userName: 'Chỉ có id',
    } as OperatorModel);
    let rotatedId: string | undefined;
    try {
      // userId chồng khớp chứng minh cùng người, userCode là bổ sung.
      expect(
        updateSessionOperator(onlyId.id, {
          userId: '  user-r62-a  ',
          userCode: 'NV62A',
          userName: 'Đã bổ sung mã',
        } as OperatorModel),
      ).toBe(true);
      expect(getSession(onlyId.id)?.userCode).toBe('NV62A');

      const rotated = rotateSessionId(onlyId.id, {
        userCode: 'NV62A',
        userName: 'Tên sau xoay cùng người',
      } as OperatorModel);
      expect(rotated).not.toBeNull();
      rotatedId = rotated?.id;
      expect(getSession(onlyId.id)).toBeNull();
      expect(getSession(rotatedId)?.userCode).toBe('NV62A');
      expect(getSession(rotatedId)?.userName).toBe(
        'Tên sau xoay cùng người',
      );
    } finally {
      destroySession(onlyId.id);
      destroySession(rotatedId);
    }

    const onlyCode = createSession({
      userCode: 'NV62C',
      userName: 'Chỉ có mã',
    } as OperatorModel);
    try {
      expect(
        updateSessionOperator(onlyCode.id, {
          userId: 'user-r62-c',
          userCode: 'NV62C',
          userName: 'Đã bổ sung id',
        } as OperatorModel),
      ).toBe(true);
      expect(getSession(onlyCode.id)?.userId).toBe('user-r62-c');
    } finally {
      destroySession(onlyCode.id);
    }
  });

  it('hai bước một-trường không rửa được danh tính: trường đã biết không bị xóa', () => {
    const { id } = createSession({
      userId: 'user-r62-a',
      userCode: 'NV62A',
      userName: 'Người kiểm vòng 62 A',
    } as OperatorModel);
    try {
      // Cập nhật chỉ trình mã (khớp) vẫn qua như khóa vòng 35,
      // nhưng userId đã biết phải còn trong record.
      expect(
        updateSessionOperator(id, {
          userId: '',
          userCode: 'NV62A',
          userName: 'Tên mới theo mã',
        } as OperatorModel),
      ).toBe(true);
      expect(getSession(id)?.userId).toBe('user-r62-a');
      // Bước hai chỉ trình id người khác nay mâu thuẫn với id
      // còn giữ, không còn đường disjoint để đổi người.
      expect(
        updateSessionOperator(id, {
          userId: 'user-r62-b',
          userCode: '  ',
          userName: 'Người kiểm vòng 62 B',
        } as OperatorModel),
      ).toBe(false);
      expect(
        rotateSessionId(id, {
          userId: 'user-r62-b',
        } as OperatorModel),
      ).toBeNull();
      const after = getSession(id);
      expect(after?.userId).toBe('user-r62-a');
      expect(after?.userCode).toBe('NV62A');
      expect(after?.userName).toBe('Tên mới theo mã');
    } finally {
      destroySession(id);
    }
  });

  it('một trường khớp nhưng trường còn lại mâu thuẫn vẫn từ chối (khóa vòng 60)', () => {
    const { id } = createSession({
      userId: 'user-r62-a',
      userCode: 'NV62A',
      userName: 'Người kiểm vòng 62 A',
    } as OperatorModel);
    try {
      expect(
        updateSessionOperator(id, {
          userId: 'user-r62-a',
          userCode: 'NV62B',
        } as OperatorModel),
      ).toBe(false);
      expect(
        rotateSessionId(id, {
          userId: 'user-r62-b',
          userCode: 'NV62A',
        } as OperatorModel),
      ).toBeNull();
      const after = getSession(id);
      expect(after?.userId).toBe('user-r62-a');
      expect(after?.userCode).toBe('NV62A');
    } finally {
      destroySession(id);
    }
  });
});

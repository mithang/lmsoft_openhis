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
 * Vòng 60 S1 web-base-web, nền V2.2 b7d89f472 — rà soát
 * session/auth/CSRF/cookie/must-change (không merge/push,
 * parent tích hợp).
 *
 * Quy trình: (1) Planning — branch/worktree riêng, chỉ sửa
 * lib session/auth + test vòng này; (2) Review — đọc
 * lib/session, lib/csrf, lib/cookies, lib/must-change-password,
 * lib/env, lib/safe-next, lib/require-operator,
 * lib/identity-sig, lib/sso-adopt, lib/sso-home,
 * lib/personal-password, lib/user-token và test khóa vòng
 * 54–59 để không lặp việc; (3) Development — test đỏ trước,
 * sửa tối thiểu fail-closed trong lib/session.ts;
 * (4) Testing — targeted + hồi quy vòng 32/35/49/59 và
 * must-change, tsc targeted, không build, không đăng nhập
 * thật; (5) Review — đọc lại diff, tiếng Việt có dấu, mẫu 3
 * toàn màn hình không đổi (slice không chạm giao diện);
 * (6) Publishing — chỉ commit branch slice, không merge/push.
 *
 * Khuyết thật còn sót sau vòng 35/50: updateSessionOperator và
 * rotateSessionId chỉ kiểm operator mới có danh tính không
 * trắng, không đối chiếu với record phiên đang sống — đưa
 * operator của người khác vào là phiên hiện hành bị thay/xoay
 * sang danh tính người kia tại chỗ (đường tự đổi mật khẩu
 * clearMustChangeSession đi qua rotateSessionId cũng vậy),
 * trong khi đổi người đúng hợp đồng login/sso-adopt phải hủy
 * phiên cũ và mint phiên mới. Kèm theo, chốt danh tính chỉ cần
 * một trong userId/userCode là chuỗi không trắng nên trường
 * còn lại sai kiểu (số/object) vẫn được mint/cập nhật/xoay và
 * lưu vào store, đầu xuôi gọi .trim() trên danh tính là vỡ.
 * Nay: trường danh tính có mặt phải là chuỗi/null/thiếu và ít
 * nhất một trường không trắng; cập nhật/xoay bị từ chối khi
 * userId hoặc userCode hai phía đều không trắng mà khác nhau
 * (sau cắt khoảng trắng), phiên cũ giữ nguyên. Bổ sung trường
 * còn thiếu cho cùng một người (chỉ mã thêm id, chỉ id thêm mã,
 * khóa vòng 35) và cùng danh tính đổi tên/cờ vẫn qua như cũ.
 */

const operatorA = {
  userId: 'user-r60-a',
  userCode: 'NV60A',
  userName: 'Người kiểm vòng 60 A',
  organizeId: 'org-r60',
  topOrganizeId: 'top-org-r60',
} as OperatorModel;

const operatorB = {
  userId: 'user-r60-b',
  userCode: 'NV60B',
  userName: 'Người kiểm vòng 60 B',
  organizeId: 'org-r60',
  topOrganizeId: 'top-org-r60',
} as OperatorModel;

describe('vòng 60 S1 — cập nhật/xoay phiên không đổi sang người khác', () => {
  it('updateSessionOperator đưa người khác -> false, phiên cũ giữ nguyên danh tính', () => {
    const { id } = createSession(operatorA);
    try {
      expect(updateSessionOperator(id, operatorB)).toBe(false);
      // Chỉ một trường mâu thuẫn cũng đủ từ chối: cùng id khác mã,
      // cùng mã khác id, và chỉ trình một trường của người khác.
      expect(
        updateSessionOperator(id, { ...operatorA, userCode: 'NV60B' }),
      ).toBe(false);
      expect(
        updateSessionOperator(id, { ...operatorA, userId: 'user-r60-b' }),
      ).toBe(false);
      expect(
        updateSessionOperator(id, { userCode: 'NV60B' } as OperatorModel),
      ).toBe(false);
      expect(
        updateSessionOperator(id, { userId: 'user-r60-b' } as OperatorModel),
      ).toBe(false);
      const after = getSession(id);
      expect(after?.userId).toBe('user-r60-a');
      expect(after?.userCode).toBe('NV60A');
      expect(after?.userName).toBe('Người kiểm vòng 60 A');
    } finally {
      destroySession(id);
    }
  });

  it('rotateSessionId đưa người khác -> null, id cũ vẫn sống nguyên danh tính', () => {
    const { id } = createSession(operatorA);
    try {
      expect(rotateSessionId(id, operatorB)).toBeNull();
      expect(
        rotateSessionId(id, { ...operatorA, userCode: 'NV60B' }),
      ).toBeNull();
      expect(getSession(id)?.userCode).toBe('NV60A');
      expect(getSession(id)?.userId).toBe('user-r60-a');
    } finally {
      destroySession(id);
    }
  });

  it('cùng danh tính (kể cả khoảng trắng bao) cập nhật/xoay vẫn qua; bổ sung trường thiếu vẫn qua', () => {
    const { id } = createSession(operatorA);
    let rotatedId: string | undefined;
    try {
      expect(
        updateSessionOperator(id, {
          ...operatorA,
          userId: '  user-r60-a  ',
          userName: 'Tên mới cùng người',
        }),
      ).toBe(true);
      expect(getSession(id)?.userName).toBe('Tên mới cùng người');

      const rotated = rotateSessionId(id, {
        ...operatorA,
        userName: 'Tên sau xoay cùng người',
      });
      expect(rotated).not.toBeNull();
      rotatedId = rotated?.id;
      expect(getSession(id)).toBeNull();
      expect(getSession(rotatedId)?.userCode).toBe('NV60A');
    } finally {
      destroySession(id);
      destroySession(rotatedId);
    }

    // Phiên mint chỉ có mã: bổ sung id của cùng người qua được,
    // nhưng sau khi đã có id thì đổi id là mâu thuẫn.
    const onlyCode = createSession({
      userCode: 'NV60C',
      userName: 'Chỉ có mã',
    } as OperatorModel);
    try {
      expect(
        updateSessionOperator(onlyCode.id, {
          userId: 'user-r60-c',
          userCode: 'NV60C',
          userName: 'Đã bổ sung id',
        } as OperatorModel),
      ).toBe(true);
      expect(
        updateSessionOperator(onlyCode.id, {
          userId: 'user-r60-khac',
          userCode: 'NV60C',
        } as OperatorModel),
      ).toBe(false);
      expect(getSession(onlyCode.id)?.userId).toBe('user-r60-c');
    } finally {
      destroySession(onlyCode.id);
    }
  });
});

describe('vòng 60 S1 — trường danh tính sai kiểu không vào store', () => {
  it('createSession: một trường đúng, trường còn lại sai kiểu -> throw, không mint', () => {
    for (const bad of [
      { userId: 123, userCode: 'NV60A' },
      { userId: 'user-r60-a', userCode: 456 },
      { userId: { id: 'user-r60-a' }, userCode: 'NV60A' },
      { userId: 'user-r60-a', userCode: ['NV60A'] },
      { userId: true, userCode: 'NV60A' },
    ]) {
      expect(() =>
        createSession(bad as unknown as OperatorModel),
      ).toThrow(/thiếu mã người dùng/);
    }
    // null/thiếu ở một trường vẫn hợp lệ như hợp đồng UALogin gốc.
    const { id } = createSession({
      userId: null,
      userCode: 'NV60A',
    } as unknown as OperatorModel);
    try {
      expect(getSession(id)?.userCode).toBe('NV60A');
    } finally {
      destroySession(id);
    }
  });

  it('update/rotate: trường danh tính sai kiểu -> từ chối, phiên cũ giữ nguyên', () => {
    const { id } = createSession(operatorA);
    try {
      const bad = {
        ...operatorA,
        userId: 123,
      } as unknown as OperatorModel;
      expect(updateSessionOperator(id, bad)).toBe(false);
      expect(rotateSessionId(id, bad)).toBeNull();
      const after = getSession(id);
      expect(after?.userId).toBe('user-r60-a');
      expect(after?.userCode).toBe('NV60A');
    } finally {
      destroySession(id);
    }
  });
});

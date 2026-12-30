import { describe, expect, it } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';
import {
  createSession,
  destroySession,
  getSession,
  updateSessionOperator,
} from '@/lib/session';

/**
 * Vòng 35 S5 web-base-web, nền V2.2 cf14fefbf — review hồi quy
 * session trượt/CSRF/a11y/tiếng Việt/CJK trong src/lib +
 * src/middleware.ts. CSRF (vòng 29/30), tiếng Việt không dấu/CJK
 * toàn src (vòng 33 S5) và trượt/trần tuyệt đối (vòng 27/32) đã
 * có test khóa và chạy xanh trên nền; lỗi thật còn sót:
 * updateSessionOperator thay operator vô điều kiện trong khi
 * createSession (vòng 27) và rotateSessionId (vòng 32) đều chốt
 * danh tính thật. Operator trắng/sai kiểu đưa vào là phiên đang
 * sống bị xóa danh tính tại chỗ mà vẫn qua requireOperator (guard
 * trang không xét lại danh tính) và identitySig ký userCode
 * trắng. Nay cập nhật trắng danh tính bị từ chối, phiên cũ giữ
 * nguyên; cập nhật hợp lệ (chỉ userId hoặc chỉ userCode) vẫn qua
 * như hợp đồng UALogin gốc.
 */

const operator = {
  userId: 'user-r35-s5',
  userCode: 'NV35S5',
  userName: 'Người kiểm vòng 35 S5',
  organizeId: 'org-r35-s5',
  topOrganizeId: 'top-org-r35-s5',
} as OperatorModel;

describe('vòng 35 S5 — updateSessionOperator chốt danh tính như mint/xoay', () => {
  it('operator trắng cả userId lẫn userCode -> false, phiên cũ giữ nguyên danh tính', () => {
    const { id } = createSession(operator);
    try {
      const blank = {
        ...operator,
        userId: '   ',
        userCode: '',
        userName: 'Không danh tính',
      } as OperatorModel;
      expect(updateSessionOperator(id, blank)).toBe(false);
      const after = getSession(id);
      expect(after?.userId).toBe('user-r35-s5');
      expect(after?.userCode).toBe('NV35S5');
      expect(after?.userName).toBe('Người kiểm vòng 35 S5');
    } finally {
      destroySession(id);
    }
  });

  it('operator thiếu/sai kiểu danh tính (null, số, undefined) -> false, không xóa danh tính phiên', () => {
    const { id } = createSession(operator);
    try {
      for (const bad of [
        null,
        undefined,
        { ...operator, userId: 123, userCode: null },
        { userName: 'Chỉ có tên' },
      ]) {
        expect(
          updateSessionOperator(id, bad as unknown as OperatorModel),
        ).toBe(false);
      }
      expect(getSession(id)?.userCode).toBe('NV35S5');
    } finally {
      destroySession(id);
    }
  });

  it('cập nhật hợp lệ chỉ userCode hoặc chỉ userId vẫn qua, trượt như cũ', () => {
    const { id } = createSession(operator);
    try {
      const onlyCode = {
        ...operator,
        userId: '',
        userName: 'Tên mới theo mã',
      } as OperatorModel;
      expect(updateSessionOperator(id, onlyCode)).toBe(true);
      expect(getSession(id)?.userName).toBe('Tên mới theo mã');
      expect(getSession(id)?.userCode).toBe('NV35S5');

      const onlyId = {
        ...operator,
        userCode: '  ',
        userName: 'Tên mới theo id',
      } as OperatorModel;
      expect(updateSessionOperator(id, onlyId)).toBe(true);
      expect(getSession(id)?.userName).toBe('Tên mới theo id');
      expect(getSession(id)?.userId).toBe('user-r35-s5');
    } finally {
      destroySession(id);
    }
  });

  it('id lạ kèm operator hợp lệ vẫn false, không hồi sinh phiên', () => {
    expect(updateSessionOperator('khong-ton-tai-r35', operator)).toBe(false);
    expect(getSession('khong-ton-tai-r35')).toBeNull();
  });
});

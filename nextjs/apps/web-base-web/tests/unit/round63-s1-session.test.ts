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
 * Vòng 63 S1 web-base-web, nền V2.2 72e228fbf — rà soát
 * session/CSRF/identity (không merge/push, parent tích hợp).
 *
 * Quy trình: Planning (worktree/branch riêng, chỉ sửa
 * src/lib/session.ts + test/docs vòng này) → Review (đọc
 * src/lib/session.ts và test S1 vòng 54–62 để không trùng:
 * vòng 60 chốt trường danh tính sai kiểu và không đổi sang
 * người khác, vòng 62 chốt phải chứng minh cùng người) →
 * Development (test đỏ trước, sửa tối thiểu fail-closed) →
 * Testing (targeted vitest + hồi quy vòng 60/62, tsc, không
 * build, không đăng nhập thật, không ghi DB) → Review (đọc
 * lại diff, tiếng Việt đủ dấu) → Publishing (chỉ commit
 * branch slice).
 *
 * Khuyết thật còn sót: chốt danh tính đọc operator sống một
 * lần, bản sao lưu vào store đọc lại lần nữa. Danh tính chỉ
 * nằm trên prototype (kế thừa) qua được chốt mint nhưng
 * copyOperator chỉ chép thuộc tính riêng nên record trong
 * store trắng danh tính mà phiên vẫn mint — trái chốt vòng
 * 27 "phiên trắng danh tính không được mint", guard trang
 * chỉ xét phiên khác null. Getter danh tính đổi giá trị
 * giữa hai lần đọc cũng vậy: chốt thấy một người, store giữ
 * người khác (cập nhật/xoay qua chốt chứng minh cùng người
 * vòng 62 bằng giá trị đọc đầu, lưu giá trị đọc sau). Nay
 * chụp bản sao một lần rồi kiểm chứng đúng bản sao sẽ lưu:
 * giá trị đã kiểm chứng và giá trị trong store là một.
 */

describe('vòng 63 S1 — kiểm chứng đúng bản sao operator sẽ lưu vào store', () => {
  it('danh tính chỉ kế thừa từ prototype -> không mint phiên trắng danh tính', () => {
    const inheritedOnly = Object.create({
      userId: 'user-r63-ke-thua',
      userCode: 'NV63KT',
    }) as OperatorModel;
    let minted: { id: string } | undefined;
    try {
      minted = createSession(inheritedOnly);
    } catch {
      minted = undefined;
    }
    try {
      expect(minted).toBeUndefined();
    } finally {
      if (minted) destroySession(minted.id);
    }
  });

  it('getter danh tính đổi giá trị giữa các lần đọc: store giữ đúng giá trị đã qua chốt', () => {
    let reads = 0;
    const shifting = {
      get userId(): string {
        reads += 1;
        return reads === 1 ? 'user-r63-a' : 'user-r63-nguoi-khac';
      },
      userName: 'Người kiểm vòng 63 A',
    } as unknown as OperatorModel;
    const { id } = createSession(shifting);
    try {
      expect(getSession(id)?.userId).toBe('user-r63-a');
    } finally {
      destroySession(id);
    }
  });

  it('cập nhật/xoay: getter khớp ở lần đọc chốt, đổi người ở lần đọc lưu -> store không đổi danh tính', () => {
    const { id } = createSession({
      userId: 'user-r63-a',
      userCode: 'NV63A',
      userName: 'Người kiểm vòng 63 A',
    } as OperatorModel);
    let currentId = id;
    try {
      let updateReads = 0;
      const shiftingUpdate = {
        get userId(): string {
          updateReads += 1;
          return updateReads <= 2 ? 'user-r63-a' : 'user-r63-admin';
        },
        userName: 'Người kiểm vòng 63 A cập nhật',
      } as unknown as OperatorModel;
      expect(updateSessionOperator(currentId, shiftingUpdate)).toBe(true);
      expect(getSession(currentId)?.userId).toBe('user-r63-a');
      expect(getSession(currentId)?.userCode).toBe('NV63A');

      let rotateReads = 0;
      const shiftingRotate = {
        get userId(): string {
          rotateReads += 1;
          return rotateReads <= 2 ? 'user-r63-a' : 'user-r63-admin';
        },
        userName: 'Người kiểm vòng 63 A xoay',
      } as unknown as OperatorModel;
      const rotated = rotateSessionId(currentId, shiftingRotate);
      expect(rotated).not.toBeNull();
      currentId = rotated?.id ?? currentId;
      expect(getSession(currentId)?.userId).toBe('user-r63-a');
      expect(getSession(currentId)?.userCode).toBe('NV63A');
    } finally {
      destroySession(currentId);
    }
  });

  it('khóa hành vi đúng: danh tính riêng thật mint/cập nhật/xoay vẫn qua, []/0/null thật giữ nguyên', () => {
    const withOwnCode = Object.assign(
      Object.create({ userId: 'user-r63-ke-thua' }),
      {
        userCode: 'NV63A',
        userName: 'Người kiểm vòng 63 A',
        departmentCode: null,
        roleCodeList: [] as string[],
        loginCount: 0,
      },
    ) as OperatorModel;
    const { id } = createSession(withOwnCode);
    let currentId = id;
    try {
      const minted = getSession(currentId);
      expect(minted?.userCode).toBe('NV63A');
      expect(minted?.userId).toBeUndefined();
      expect(minted?.departmentCode).toBeNull();
      expect(minted?.roleCodeList).toEqual([]);
      expect(minted?.loginCount).toBe(0);

      expect(
        updateSessionOperator(currentId, {
          userCode: 'NV63A',
          userName: 'Người kiểm vòng 63 A cập nhật',
          departmentCode: null,
          roleCodeList: [],
          loginCount: 0,
        } as OperatorModel),
      ).toBe(true);
      const rotated = rotateSessionId(currentId, {
        userCode: 'NV63A',
        userName: 'Người kiểm vòng 63 A xoay',
      } as OperatorModel);
      expect(rotated).not.toBeNull();
      currentId = rotated?.id ?? currentId;
      expect(getSession(currentId)?.userCode).toBe('NV63A');
      expect(getSession(currentId)?.userName).toBe(
        'Người kiểm vòng 63 A xoay',
      );
    } finally {
      destroySession(currentId);
    }
  });
});

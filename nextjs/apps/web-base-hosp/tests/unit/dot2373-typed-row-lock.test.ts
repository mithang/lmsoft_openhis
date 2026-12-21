import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import {
  BASE_TYPED_ROW_ACTIONS,
  BaseRowSchema,
  baseRowSchemaForAction,
  callBase,
  type BaseCallContext,
} from '@/lib/base-api';

/**
 * dot-2373 (partial-fix325, verify365): khóa residual verify364 —
 * sau dot-2372 cả 52/52 action kind 'row' trong allowlist
 * (base-actions.ts) đã có schema typed trong BASE_TYPED_ROW_SCHEMAS
 * (base-api.ts), nhưng BaseRowSchema record lỏng vẫn là fallback
 * cho action ngoài bảng: thêm action 'row' mới vào allowlist mà
 * quên khai schema typed thì payload {} / sai kiểu vẫn qua BFF như
 * bản ghi thật, lặng lẽ tái mở residual đã đóng 11 vòng
 * dot-2362..2372. Nay (1) danh sách action 'row' của cả hai
 * allowlist phải bằng đúng danh sách typed (52, không trùng) và
 * mọi schema typed phải chặn {} (không lùi về record lỏng),
 * (2) action 'row' ngoài bảng typed bị chặn fail-closed
 * BAD_SCHEMA trước khi gọi upstream (không gửi token dịch vụ +
 * identity tới action chưa đối chiếu spec), kể cả tên prototype
 * (constructor/toString/__proto__ — Object.hasOwn, mẫu dot-522).
 * Thêm action 'row' hợp lệ sau này phải khai schema typed theo
 * spec .NET và cập nhật số 52 ở đây một cách có ý thức.
 */

const CTX: BaseCallContext = {
  identity: { userCode: '000000', userName: 'Quản trị' },
  organizeId: 'org-1',
};

function rowActions(): string[] {
  return [...Object.entries(BASE_READ_ACTIONS), ...Object.entries(BASE_WRITE_ACTIONS)]
    .filter(([, kind]) => kind === 'row')
    .map(([action]) => action);
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  process.env.HOSP_API_URL = 'http://127.0.0.1:5333';
  process.env.SVC_NEXTJS_ACCOUNT = 'svc-test';
  process.env.SVC_NEXTJS_PASSWORD = 'svc-pass';
  fetchMock = vi.fn(async (url: string) => ({
    ok: true,
    status: 200,
    json: async () =>
      String(url).includes('/api/Auth/GetToken')
        ? { code: 10000, sub_msg: null, data: { token: 'tok-test' } }
        : { code: 10000, sub_msg: null, data: {} },
  }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('dot-2373 khóa danh sách row = typed map', () => {
  it('52 action row của allowlist bằng đúng BASE_TYPED_ROW_ACTIONS, không trùng', () => {
    const rows = rowActions();
    expect(rows).toHaveLength(52);
    expect(new Set(rows).size).toBe(52);
    expect([...BASE_TYPED_ROW_ACTIONS].sort()).toEqual([...rows].sort());
    expect(new Set(BASE_TYPED_ROW_ACTIONS).size).toBe(BASE_TYPED_ROW_ACTIONS.length);
  });

  it('mọi action row dùng schema typed chặn {}, không phải BaseRowSchema lỏng', () => {
    for (const action of rowActions()) {
      const schema = baseRowSchemaForAction(action);
      expect(schema, action).not.toBe(BaseRowSchema);
      expect(schema.safeParse({}).success, action).toBe(false);
    }
  });

  it('action row ngoài bảng typed: schema chặn mọi payload, kể cả tên prototype', () => {
    for (const action of [
      'Future_GetFormJson',
      'constructor',
      'toString',
      '__proto__',
      'hasOwnProperty',
    ]) {
      const schema = baseRowSchemaForAction(action);
      expect(schema, action).not.toBe(BaseRowSchema);
      expect(schema.safeParse({}).success, action).toBe(false);
      expect(schema.safeParse({ Id: 'x-1' }).success, action).toBe(false);
    }
  });

  it('callBase row ngoài bảng typed reject BAD_SCHEMA trước upstream, fetch không được gọi', async () => {
    await expect(callBase('Future_GetFormJson', {}, CTX, 'row')).rejects.toThrowError(
      'Dữ liệu trả về không đúng định dạng',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

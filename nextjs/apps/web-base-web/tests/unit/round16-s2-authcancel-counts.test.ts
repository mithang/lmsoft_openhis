import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AuthOrgNodesSchema,
  baseAckSchemaForAction,
  baseRowsSchemaForAction,
} from '@/lib/base-api';
import {
  baseBffPost,
  validateAuthCancelAllPayload,
} from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

/**
 * Vòng 16 slice S2 web-base-web — AuthCancelAll LC-039 và số đếm
 * ủy quyền ở tầng BFF route/schema, quy trình ở
 * docs/round16-s2-workflow.md. Upstream callBase giả lập hoàn
 * toàn: không mạng, không cơ sở dữ liệu, không đăng nhập thật.
 *
 * Defect nền 146084352: BFF chuyển nguyên payload AuthCancelAll
 * xuống backend, nơi Key() = P("keyValue", "id") lấy khóa id dự
 * phòng khi keyValue trắng, ép số/mảng/bool thành chuỗi và lấy
 * khóa trùng khác hoa-thường đầu tiên — yêu cầu mơ hồ vẫn tới
 * được thao tác xóa toàn bộ ủy quyền. Schema kind rows chỉ kiểm
 * dòng là đối tượng nên checkstate (số đếm ủy quyền) chuỗi/lẻ/âm
 * và trùng mã cơ sở vẫn qua BFF; ack AuthCancelAll chỉ cần có
 * message chuỗi, trường số đếm bịa kèm theo vẫn thành công.
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const operator = {
  userId: 'user-r16-s2',
  userCode: 'NV16S2',
  userName: 'Người kiểm vòng 16 S2',
  organizeId: 'org-r16-s2',
  topOrganizeId: 'top-org-r16-s2',
};

function postJson(body: unknown): NextRequest {
  const { id } = createSession(operator);
  return new NextRequest('http://127.0.0.1:3538/api/base', {
    method: 'POST',
    headers: {
      cookie: `${SESSION_COOKIE}=${id}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

const ACTION = 'Application_AuthCancelAllOrganize';

beforeEach(() => {
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue({ result: { message: 'Thao tác thành công.' } });
});

describe('vòng 16 S2 — hợp đồng đầu vào AuthCancelAll LC-039', () => {
  it('hợp lệ: đúng một keyValue chuỗi, cắt khoảng trắng bao', () => {
    const payload: Record<string, unknown> = { keyValue: '  ZZFAKE-APP-A  ' };
    expect(validateAuthCancelAllPayload(payload)).toBeNull();
    expect(payload).toEqual({ keyValue: 'ZZFAKE-APP-A' });
    // Biến thể hoa-thường duy nhất cũng chuẩn hóa về keyValue.
    const variant: Record<string, unknown> = { KeyValue: 'ZZFAKE-APP-A' };
    expect(validateAuthCancelAllPayload(variant)).toBeNull();
    expect(variant).toEqual({ keyValue: 'ZZFAKE-APP-A' });
  });

  it('thiếu/trắng/không phải chuỗi/dấu * đều bị chặn', () => {
    for (const bad of [
      {},
      { keyValue: '' },
      { keyValue: '   ' },
      { keyValue: 123 },
      { keyValue: true },
      { keyValue: ['ZZFAKE-APP-A'] },
      { keyValue: { id: 'ZZFAKE-APP-A' } },
      { keyValue: '*' },
      { keyValue: ' * ' },
    ]) {
      expect(
        validateAuthCancelAllPayload({ ...bad }),
        JSON.stringify(bad),
      ).not.toBeNull();
    }
  });

  it('khóa id dự phòng, khóa trùng khác hoa-thường, trường lạ đều bị chặn', () => {
    for (const bad of [
      // Backend Key() lấy id khi keyValue trắng — không cho đường dự phòng.
      { keyValue: '', id: 'ZZFAKE-APP-B' },
      { id: 'ZZFAKE-APP-B' },
      // Hai khóa cùng nghĩa khác hoa-thường: backend lấy khóa đầu tiên.
      { keyValue: 'ZZFAKE-APP-A', KeyValue: 'ZZFAKE-APP-B' },
      { keyValue: 'ZZFAKE-APP-A', KEYVALUE: 'ZZFAKE-APP-A' },
      // Trường lạ ngoài hợp đồng gốc (chỉ keyValue).
      { keyValue: 'ZZFAKE-APP-A', orgList: ['ORG-1'] },
      { keyValue: 'ZZFAKE-APP-A', entity: { Id: 'ZZFAKE-APP-A' } },
      { keyValue: 'ZZFAKE-APP-A', page: 1, rows: 20 },
    ]) {
      expect(
        validateAuthCancelAllPayload({ ...bad }),
        JSON.stringify(bad),
      ).not.toBeNull();
    }
  });

  it('dispatch: payload mơ hồ trả 400 tiếng Việt có dấu, không gọi upstream', async () => {
    for (const body of [
      { action: ACTION },
      { action: ACTION, keyValue: '   ', id: 'ZZFAKE-APP-B' },
      { action: ACTION, keyValue: 'ZZFAKE-APP-A', KeyValue: 'ZZFAKE-APP-B' },
      { action: ACTION, keyValue: '*' },
      { action: ACTION, keyValue: 123 },
    ]) {
      const res = await baseBffPost(postJson(body));
      expect(res.status, JSON.stringify(body)).toBe(400);
      const json = (await res.json()) as { ok: boolean; error: string };
      expect(json.ok).toBe(false);
      expect(json.error).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
    }
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('dispatch: hợp lệ gọi upstream đúng một keyValue đã chuẩn hóa, count là 1 ack', async () => {
    const res = await baseBffPost(
      postJson({ action: ACTION, keyValue: '  ZZFAKE-APP-A  ' }),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
    expect(mockCallBase.mock.calls[0]?.[0]).toBe(ACTION);
    expect(mockCallBase.mock.calls[0]?.[1]).toEqual({ keyValue: 'ZZFAKE-APP-A' });
    expect(mockCallBase.mock.calls[0]?.[3]).toBe('ack');
    const json = (await res.json()) as {
      ok: boolean;
      count: number;
      data: { result: { message: string } };
    };
    expect(json.ok).toBe(true);
    // count của ack là 1 xác nhận ghi, không phải số dòng đã xóa —
    // số đếm ủy quyền sau hủy lấy từ lần đọc lại checkstate.
    expect(json.count).toBe(1);
    expect(json.data.result.message).toBe('Thao tác thành công.');
  });

  it('action ghi khác không bị chốt hợp đồng AuthCancelAll', async () => {
    const res = await baseBffPost(
      postJson({ action: 'Application_AuthAllOrganize', keyValue: 'ZZFAKE-APP-A', page: 1 }),
    );
    expect(res.status).toBe(200);
    expect(mockCallBase).toHaveBeenCalledTimes(1);
  });
});

/** Một dòng Node đúng hình BaseController.Node() nhánh Areas. */
function authNode(id: string, checkstate: unknown) {
  return {
    id,
    text: `Cơ sở ${id}`,
    value: `MA-${id}`,
    parentId: null,
    isexpand: true,
    complete: true,
    showcheck: true,
    checkstate,
    hasChildren: false,
    img: null,
    Ex1: null,
    Code: null,
    Ex3: null,
  };
}

describe('vòng 16 S2 — schema số đếm ủy quyền checkstate/count', () => {
  it('danh sách thật qua schema, số đã ủy quyền suy từ checkstate > 0', () => {
    const nodes = [authNode('ORG-1', 1), authNode('ORG-2', 0), authNode('ORG-3', 2)];
    const parsed = AuthOrgNodesSchema.safeParse(nodes);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toHaveLength(3);
      expect(parsed.data.filter((n) => n.checkstate > 0)).toHaveLength(2);
    }
    // Rỗng thật giữ nguyên.
    expect(AuthOrgNodesSchema.safeParse([]).success).toBe(true);
    // Schema chọn theo action đúng cho danh sách ủy quyền.
    expect(baseRowsSchemaForAction('Organize_GetAuthOrganizeList')).toBe(
      AuthOrgNodesSchema,
    );
  });

  it('checkstate không phải số nguyên không âm thì schema chặn', () => {
    for (const bad of ['1', '0', 1.5, -1, true, null, undefined, Number.NaN]) {
      expect(
        AuthOrgNodesSchema.safeParse([authNode('ORG-1', bad)]).success,
        String(bad),
      ).toBe(false);
    }
  });

  it('trùng mã cơ sở, mã trắng, mã * đều bị chặn để số đếm không lệch', () => {
    expect(
      AuthOrgNodesSchema.safeParse([authNode('ORG-1', 1), authNode('ORG-1', 0)])
        .success,
    ).toBe(false);
    expect(
      AuthOrgNodesSchema.safeParse([authNode('ORG-1', 1), authNode(' ORG-1 ', 0)])
        .success,
    ).toBe(false);
    expect(AuthOrgNodesSchema.safeParse([authNode('  ', 0)]).success).toBe(false);
    expect(AuthOrgNodesSchema.safeParse([authNode('*', 1)]).success).toBe(false);
  });

  it('lệch hình Node gốc (parentId/showcheck/thiếu trường) bị chặn', () => {
    const base = authNode('ORG-1', 1);
    for (const bad of [
      { ...base, parentId: 'ORG-CHA' },
      { ...base, showcheck: false },
      { ...base, complete: false },
      { ...base, hasChildren: true },
      { ...base, text: 123 },
      { id: 'ORG-1', checkstate: 1 },
      null,
      'ORG-1',
    ]) {
      expect(AuthOrgNodesSchema.safeParse([bad]).success).toBe(false);
    }
    // Không phải mảng cũng chặn, không thành rỗng giả.
    expect(AuthOrgNodesSchema.safeParse(null).success).toBe(false);
    expect(AuthOrgNodesSchema.safeParse({ rows: [] }).success).toBe(false);
  });
});

describe('vòng 16 S2 — schema ack AuthCancelAll LC-039', () => {
  it('ack đúng gốc qua schema và chuẩn hóa {result}', () => {
    const schema = baseAckSchemaForAction(ACTION);
    const parsed = schema.safeParse({ message: 'Thao tác thành công.' });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({ result: { message: 'Thao tác thành công.' } });
    }
  });

  it('thông điệp lạ, trường số đếm bịa, thiếu message đều bị chặn', () => {
    const schema = baseAckSchemaForAction(ACTION);
    for (const bad of [
      { message: 'Đã hủy 3 ủy quyền.' },
      { message: '' },
      { message: 'Thao tác thành công.', deletedCount: 3 },
      { message: 'Thao tác thành công.', count: 0 },
      {},
      { result: { message: 'Thao tác thành công.' } },
      null,
      true,
      'Thao tác thành công.',
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('action ack khác giữ schema cũ (message tự do, extra giữ nguyên)', () => {
    const schema = baseAckSchemaForAction('SysMedicine_SubmitKssForm');
    expect(schema.safeParse({ message: '', id: 7 }).success).toBe(true);
    expect(schema.safeParse({ message: 'Cảnh báo ủy quyền một phần' }).success).toBe(
      true,
    );
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiClient } from './client.js';
import { ApiError } from './errors.js';

const DataSchema = z.object({ Id: z.string() });
const silent = { warn: () => undefined, error: () => undefined };

function fakeRes(status: number, json: () => Promise<unknown>): Response {
  return { ok: status >= 200 && status < 300, status, json } as unknown as Response;
}
function stubFetch(res: Response) {
  const fetchMock = vi.fn(async () => res);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
function client(maxRetries = 1) {
  return new ApiClient({ baseUrl: 'http://api.local', maxRetries, logger: silent });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ApiClient.post envelope (dot-493)', () => {
  it('success hợp lệ giữ nguyên data (cả dạng bọc busData)', async () => {
    stubFetch(fakeRes(200, async () => ({ code: 10000, msg: '', sub_code: '', sub_msg: '', data: { Id: '1' } })));
    await expect(client().post('/x', {}, DataSchema)).resolves.toEqual({ Id: '1' });
    stubFetch(
      fakeRes(200, async () => ({ httpStatus: 200, message: 'OK', busData: { code: 10000, msg: '', data: { Id: '2' } } })),
    );
    await expect(client().post('/x', {}, DataSchema)).resolves.toEqual({ Id: '2' });
  });

  it('code 40004 msg=null: giữ nguyên sub_msg + sub_code, không retry lỗi nghiệp vụ', async () => {
    const fetchMock = stubFetch(
      fakeRes(200, async () => ({
        code: 40004,
        msg: null,
        sub_code: 'ORDER_CANCELLED',
        sub_msg: 'Đơn phẫu thuật đã bị hủy, không thể sắp xếp!',
        data: null,
      })),
    );
    const err = await client().post('/x', {}, DataSchema).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).message).toBe('Đơn phẫu thuật đã bị hủy, không thể sắp xếp!');
    expect((err as ApiError).code).toBe(40004);
    expect((err as ApiError).subCode).toBe('ORDER_CANCELLED');
    expect((err as ApiError).subMsg).toBe('Đơn phẫu thuật đã bị hủy, không thể sắp xếp!');
    expect((err as ApiError).retryable).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sub_msg trống thì message giữ sub_code; 40000 giữ message auth + subCode', async () => {
    stubFetch(fakeRes(200, async () => ({ code: 40004, msg: null, sub_code: 'TIMESTAMP_IS_REQUIRED', sub_msg: '  ', data: null })));
    await expect(client(0).post('/x', {}, DataSchema)).rejects.toThrow('TIMESTAMP_IS_REQUIRED');
    stubFetch(
      fakeRes(200, async () => ({ code: 40000, msg: null, sub_code: 'TOKEN_IS_EXPIRED', sub_msg: 'Token đã hết hạn', data: null })),
    );
    const err = await client(0).post('/x', {}, DataSchema).catch((e: unknown) => e);
    expect((err as ApiError).message).toContain('Phiên đăng nhập không hợp lệ');
    expect((err as ApiError).subCode).toBe('TOKEN_IS_EXPIRED');
    expect((err as ApiError).subMsg).toBe('Token đã hết hạn');
  });

  it('AjaxResult state=error (HTTP 200) fail-closed kèm message/code gốc', async () => {
    stubFetch(fakeRes(200, async () => ({ state: 'error', message: 'Chi tiết phiếu không được để trống', code: 'FAILOfEmpty', data: null })));
    const err = await client(0).post('/x', {}, DataSchema).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).message).toBe('Chi tiết phiếu không được để trống');
    expect((err as ApiError).code).toBe('FAILOfEmpty');
  });

  it('wrapper HttpStatus chuỗi số fail-closed; Message "OK" không che sub_msg', async () => {
    stubFetch(
      fakeRes(200, async () => ({
        HttpStatus: '401',
        Message: 'OK',
        BusData: { code: 40000, msg: null, sub_code: 'TOKEN_IS_REQUIRED', sub_msg: 'Token truy cập trống', data: null },
      })),
    );
    const err = await client(0).post('/x', {}, DataSchema).catch((e: unknown) => e);
    expect((err as ApiError).code).toBe('HTTP_401');
    expect((err as ApiError).status).toBe(401);
    expect((err as ApiError).message).toBe('Token truy cập trống');
    expect((err as ApiError).subCode).toBe('TOKEN_IS_REQUIRED');
  });

  it('HTTP lỗi giữ sub_msg/sub_code trong body; body không JSON thì HTTP_<status>', async () => {
    stubFetch(fakeRes(500, async () => ({ code: 20000, msg: null, sub_code: 'DB_DOWN', sub_msg: 'Không kết nối được CSDL', data: null })));
    const err = await client(0).post('/x', {}, DataSchema).catch((e: unknown) => e);
    expect((err as ApiError).message).toBe('Không kết nối được CSDL');
    expect((err as ApiError).code).toBe('HTTP_500');
    expect((err as ApiError).subCode).toBe('DB_DOWN');
    stubFetch({ ok: false, status: 404 } as unknown as Response);
    await expect(client(0).post('/x', {}, DataSchema)).rejects.toThrow('HTTP 404');
  });

  it('body 200 không phải JSON: BAD_SCHEMA, không retry POST như lỗi mạng', async () => {
    const fetchMock = stubFetch(
      fakeRes(200, async () => {
        throw new SyntaxError('Unexpected token < in JSON');
      }),
    );
    const err = await client().post('/x', {}, DataSchema).catch((e: unknown) => e);
    expect((err as ApiError).code).toBe('BAD_SCHEMA');
    expect((err as ApiError).retryable).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('ApiClient.getJson (dot-493)', () => {
  it('success giữ nguyên; body hỏng -> BAD_SCHEMA thay SyntaxError thô', async () => {
    stubFetch(fakeRes(200, async () => ({ Id: '9' })));
    await expect(client(0).getJson('/x', DataSchema)).resolves.toEqual({ Id: '9' });
    stubFetch(
      fakeRes(200, async () => {
        throw new SyntaxError('Unexpected end of JSON input');
      }),
    );
    const err = await client(0).getJson('/x', DataSchema).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe('BAD_SCHEMA');
  });
});

describe('dot-2081 ApiClient output-type (schema transform unknown -> boolean/string)', () => {
  it('post OperatorModelSchema: T là output (isRoot boolean, userId string|null), runtime fail-closed', async () => {
    const { OperatorModelSchema } = await import('@his-next/shared-types');
    stubFetch(fakeRes(200, async () => ({ code: 10000, msg: '', data: { userId: 'u1', isRoot: 1, isAdministrator: 'rác' } })));
    const op = await client(0).post('/api/login/BuildLoginStatusOpr', {}, OperatorModelSchema);
    // Khóa compile-time: hai dòng này đỏ tsc nếu T suy thành kiểu input (unknown).
    const isRoot: boolean | undefined = op.isRoot;
    const userId: string | null | undefined = op.userId;
    expect(isRoot).toBe(true);
    expect(userId).toBe('u1');
    expect(op.isAdministrator).toBe(false);
  });

  it('post khai rõ T + cast ZodType<T> (caller cũ dot-2074/2075) vẫn hợp lệ', async () => {
    stubFetch(fakeRes(200, async () => ({ code: 10000, msg: '', data: { Id: '7' } })));
    await expect(
      client(0).post<{ Id: string }>('/x', {}, DataSchema as z.ZodType<{ Id: string }>),
    ).resolves.toEqual({ Id: '7' });
  });

  it('getJson schema transform: T là output', async () => {
    const schema = z.object({ flag: z.unknown().transform((v) => v === 1) });
    stubFetch(fakeRes(200, async () => ({ flag: 1 })));
    const out = await client(0).getJson('/x', schema);
    const flag: boolean = out.flag;
    expect(flag).toBe(true);
  });
});

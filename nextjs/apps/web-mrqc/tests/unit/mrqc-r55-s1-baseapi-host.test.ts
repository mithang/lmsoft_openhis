import { afterAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 55 S1 (session/token, residual vòng 52): client BaseAPI là
 * ApiClient duy nhất chưa khóa theo host hiện tại — client
 * AuthCenter (vòng 42), Manage/MRQC/EMR và Redis SSO (vòng 52)
 * đã khóa, riêng baseApi() còn singleton `??=` giữ baseUrl lần
 * đầu.
 *
 * Trước đây đổi BASE_API_URL trong lúc tiến trình còn chạy
 * (chuyển máy BaseAPI) thì mọi gọi vẫn đi host cũ — gồm CheckPwd
 * mang MD5 mật khẩu và các gọi kèm JWT dịch vụ/JWT user thật;
 * gỡ hẳn BASE_API_URL cũng không fail-closed vì đường cache-hit
 * không đọc env, vẫn trả client host cũ. Nay client khóa theo
 * BASE_API_URL hiện tại: đổi host thì tạo client mới, thiếu cấu
 * hình thì ném lỗi cấu hình (fail-closed như env.ts), cùng host
 * vẫn dùng lại một client. Quay lại host cũ tạo client mới cho
 * host đó (không giữ bảng client theo host).
 */
const apiMock = vi.hoisted(() => ({
  instances: [] as Array<{ baseUrl: string }>,
}));

vi.mock('@his-next/api-client', () => {
  class ApiError extends Error {
    readonly code: number | string;
    readonly status?: number;
    readonly subCode?: string;
    constructor(
      message: string,
      opts: { code: number | string; status?: number; subCode?: string },
    ) {
      super(message);
      this.name = 'ApiError';
      this.code = opts.code;
      this.status = opts.status;
      this.subCode = opts.subCode;
    }
  }
  return {
    ApiError,
    ApiClient: class {
      baseUrl: string;
      constructor(opts: { baseUrl: string }) {
        this.baseUrl = opts.baseUrl;
        apiMock.instances.push(this);
      }
      async post(): Promise<unknown> {
        return [];
      }
    },
  };
});

import { baseApi } from '@/lib/baseapi';

describe('mrqc-r55-s1 client BaseAPI khóa theo BASE_API_URL hiện tại', () => {
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('cùng host dùng lại một client, không tạo thêm (dấu / cuối chuẩn hóa như env)', () => {
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001/');
    const first = baseApi();
    expect(baseApi()).toBe(first);
    expect(apiMock.instances).toHaveLength(1);
    expect(apiMock.instances[0].baseUrl).toBe('http://127.0.0.1:7001');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
    expect(baseApi()).toBe(first);
    expect(apiMock.instances).toHaveLength(1);
  });

  it('đổi BASE_API_URL: tạo client mới theo host mới, không trả client host cũ', () => {
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7002');
    const next = baseApi();
    expect(apiMock.instances).toHaveLength(2);
    expect(apiMock.instances[1].baseUrl).toBe('http://127.0.0.1:7002');
    expect(next).toBe(apiMock.instances[1]);
    expect(baseApi()).toBe(next);
    expect(apiMock.instances).toHaveLength(2);
  });

  it('gỡ BASE_API_URL sau khi đã có client: fail-closed, không dùng client cũ', () => {
    vi.stubEnv('BASE_API_URL', '');
    expect(() => baseApi()).toThrow(/BASE_API_URL/);
    expect(apiMock.instances).toHaveLength(2);
  });

  it('đặt lại host cũ sau khi gỡ: tạo client mới đúng host đó', () => {
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
    const back = baseApi();
    expect(apiMock.instances).toHaveLength(3);
    expect(apiMock.instances[2].baseUrl).toBe('http://127.0.0.1:7001');
    expect(back).toBe(apiMock.instances[2]);
  });
});

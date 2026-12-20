import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/herp/upload/route';

/**
 * dot-536 (carry dot-533): route POST /api/herp/upload thống nhất giới
 * hạn 5MB. Trước đây MAX_BYTES=6MB trong khi message báo 5MB nên file
 * 5–6MB lọt qua route, bị chặn ở tầng sau và route bọc 502 thay vì 400.
 * Khóa: >5MB -> 400 + message tiếng Việt đúng, không gọi uploadHerpFile;
 * đúng 5MB qua; guard session 401 và kind licence|product giữ nguyên.
 */

const mocks = vi.hoisted(() => ({
  herpContextFromSession: vi.fn(),
  uploadHerpFile: vi.fn(),
}));

vi.mock('@/lib/herp-bff', () => ({
  herpContextFromSession: mocks.herpContextFromSession,
}));
vi.mock('@/lib/herp-api', () => ({
  uploadHerpFile: mocks.uploadHerpFile,
}));

const MAX_BYTES = 5 * 1024 * 1024;
const TOO_LARGE = 'Tập tin vượt quá kích thước tối đa 5MB';
const CTX = { identity: { userCode: '000000' }, organizeId: 'org-1' };

function uploadRequest(kind: string, size: number): NextRequest {
  const form = new FormData();
  form.set('kind', kind);
  form.set('file', new File([new Uint8Array(size)], 'a.png', { type: 'image/png' }));
  return { formData: async () => form } as unknown as NextRequest;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.herpContextFromSession.mockReturnValue(CTX);
  mocks.uploadHerpFile.mockResolvedValue({ fileUrl: '/upload/a.png' });
});

describe('dot-536 herp upload route 5MB', () => {
  it('không có session -> 401, không gọi upload (kể cả file quá khổ)', async () => {
    mocks.herpContextFromSession.mockReturnValue(null);
    const res = await POST(uploadRequest('licence', MAX_BYTES + 1));
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({
      ok: false,
      error: 'Phiên đăng nhập không hợp lệ',
    });
    expect(mocks.uploadHerpFile).not.toHaveBeenCalled();
  });

  it('kind ngoài licence|product -> 400, không gọi upload', async () => {
    const res = await POST(uploadRequest('avatar', 1024));
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      ok: false,
      error: 'Loại tải lên không hợp lệ',
    });
    expect(mocks.uploadHerpFile).not.toHaveBeenCalled();
  });

  it.each(['licence', 'product'])(
    'file 5MiB+1 byte (%s) -> 400 message 5MB, không gọi upload',
    async (kind) => {
      const res = await POST(uploadRequest(kind, MAX_BYTES + 1));
      expect(res.status).toBe(400);
      await expect(res.json()).resolves.toEqual({ ok: false, error: TOO_LARGE });
      expect(mocks.uploadHerpFile).not.toHaveBeenCalled();
    },
  );

  it.each(['licence', 'product'])(
    'file 5,5MiB (%s, trước đây lọt route 6MB rồi thành 502) -> 400 tại route',
    async (kind) => {
      const res = await POST(uploadRequest(kind, Math.floor(5.5 * 1024 * 1024)));
      expect(res.status).toBe(400);
      await expect(res.json()).resolves.toEqual({ ok: false, error: TOO_LARGE });
      expect(mocks.uploadHerpFile).not.toHaveBeenCalled();
    },
  );

  it('đúng 5MiB licence -> qua, gọi UploadLicenceFile', async () => {
    const res = await POST(uploadRequest('licence', MAX_BYTES));
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      ok: true,
      data: { fileUrl: '/upload/a.png' },
    });
    expect(mocks.uploadHerpFile).toHaveBeenCalledTimes(1);
    expect(mocks.uploadHerpFile.mock.calls[0][0]).toBe('UploadLicenceFile');
    expect(mocks.uploadHerpFile.mock.calls[0][2]).toBe(CTX);
  });

  it('đúng 5MiB product -> qua, gọi UploadProductImage', async () => {
    const res = await POST(uploadRequest('product', MAX_BYTES));
    expect(res.status).toBe(200);
    expect(mocks.uploadHerpFile).toHaveBeenCalledTimes(1);
    expect(mocks.uploadHerpFile.mock.calls[0][0]).toBe('UploadProductImage');
    expect(mocks.uploadHerpFile.mock.calls[0][2]).toBe(CTX);
  });

  it('source-lock: giới hạn 5MB một nguồn @/lib/upload (dot-533/1296), không hằng số cục bộ/6MB, nhánh quá khổ trả 400', () => {
    const src = readFileSync(
      new URL('../../src/app/api/herp/upload/route.ts', import.meta.url),
      'utf8',
    );
    // Protocol merge dot-536: route giữ bản V2.2 (dot-1296) dùng
    // @/lib/upload thay hằng số cục bộ của dot-536; test này khóa
    // hành vi route + đúng một nguồn sự thật 5MB đó.
    expect(src).toContain("from '@/lib/upload'");
    expect(src).not.toContain('const MAX_BYTES');
    expect(src).not.toMatch(/6\s*\*\s*1024/);
    expect(src).toMatch(
      /isHerpUploadTooLarge\(file\.size\)[\s\S]*?HERP_UPLOAD_TOO_LARGE_MESSAGE[\s\S]*?status: 400/,
    );
    const uploadLib = readFileSync(
      new URL('../../src/lib/upload.ts', import.meta.url),
      'utf8',
    );
    expect(uploadLib).toContain('export const HERP_UPLOAD_MAX_MB = 5;');
    expect(uploadLib).toContain(
      'export const HERP_UPLOAD_MAX_BYTES = HERP_UPLOAD_MAX_MB * 1024 * 1024;',
    );
    // Guard session đứng trước khi đọc formData.
    expect(src.indexOf('herpContextFromSession(req)')).toBeLessThan(
      src.indexOf('req.formData()'),
    );
    expect(src).toContain("kind !== 'licence' && kind !== 'product'");
  });
});

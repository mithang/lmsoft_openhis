import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-3401 (vòng 10 web-base-web, slice 3/6): khóa metadataBase.
 *
 * Planning: Next.js cảnh báo metadataBase chưa đặt và tự dùng
 * localhost:3538 để ghép URL Open Graph/Twitter; yêu cầu đặt
 * metadataBase từ NEXT_PUBLIC_APP_URL, dự phòng 127.0.0.1:3538.
 * Review (trước khi sửa): layout.tsx có openGraph/twitter ảnh tương
 * đối '/icon-512.png' nhưng không có metadataBase, cũng chưa nơi nào
 * trong cổng đọc NEXT_PUBLIC_APP_URL — đúng nguyên nhân cảnh báo.
 * Development: chỉ sửa src/app/layout.tsx (hàm nội bộ
 * resolveMetadataBase, không thêm export lạ cho layout) + test này;
 * giao diện premium ocean và mọi chữ tiếng Việt có dấu giữ nguyên.
 * Testing: nạp lại module layout với từng giá trị biến môi trường và
 * khẳng định metadata.metadataBase; kèm khóa nguồn để không quay lại
 * localhost hay mất biến cấu hình.
 * Review (sau khi sửa): giá trị sai/không phải http/https phải rơi về
 * địa chỉ dự phòng thay vì ném lỗi làm hỏng metadata toàn cổng;
 * không bịa tên miền production khi chưa được duyệt.
 * Publishing: parent duyệt, merge và push; slice này chỉ commit trên
 * nhánh riêng, không merge/push.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const FALLBACK = 'http://127.0.0.1:3538/';

const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL;

async function loadMetadataBase(): Promise<URL | null | undefined> {
  vi.resetModules();
  const layout = await import('../../src/app/layout');
  return layout.metadata.metadataBase;
}

afterEach(() => {
  if (originalAppUrl === undefined) {
    delete process.env.NEXT_PUBLIC_APP_URL;
  } else {
    process.env.NEXT_PUBLIC_APP_URL = originalAppUrl;
  }
  vi.resetModules();
});

describe('dot-3401 metadataBase của web-base-web', () => {
  it('chưa đặt NEXT_PUBLIC_APP_URL: dự phòng 127.0.0.1:3538', async () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    const base = await loadMetadataBase();
    expect(base).toBeInstanceOf(URL);
    expect(base?.href).toBe(FALLBACK);
  });

  it('đặt NEXT_PUBLIC_APP_URL hợp lệ: dùng đúng địa chỉ đã cấu hình', async () => {
    process.env.NEXT_PUBLIC_APP_URL = '  https://his.example.vn/base-web  ';
    const base = await loadMetadataBase();
    expect(base?.href).toBe('https://his.example.vn/base-web');
  });

  it('biến trống, sai định dạng hoặc không phải http/https: dự phòng', async () => {
    for (const value of ['', '   ', 'không-phải-url', 'ftp://his.example.vn']) {
      process.env.NEXT_PUBLIC_APP_URL = value;
      const base = await loadMetadataBase();
      expect(base?.href, value).toBe(FALLBACK);
    }
  });

  it('ảnh Open Graph tương đối ghép thành URL tuyệt đối trên metadataBase', async () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    vi.resetModules();
    const { metadata } = await import('../../src/app/layout');
    const og = metadata.openGraph as { images?: Array<{ url: string }> };
    const imageUrl = og.images?.[0]?.url;
    expect(imageUrl).toBe('/icon-512.png');
    expect(new URL(imageUrl as string, metadata.metadataBase as URL).href).toBe(
      'http://127.0.0.1:3538/icon-512.png',
    );
  });

  it('khóa nguồn: đọc biến cấu hình, dự phòng cố định, không localhost', () => {
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain('metadataBase: resolveMetadataBase()');
    expect(layout).toContain('process.env.NEXT_PUBLIC_APP_URL');
    expect(layout).toContain("new URL('http://127.0.0.1:3538')");
    expect(layout).not.toContain('localhost');
  });
});

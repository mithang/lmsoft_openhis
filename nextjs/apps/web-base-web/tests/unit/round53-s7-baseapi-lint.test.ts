import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getUserInfoByToken } from '@/lib/baseapi';

/**
 * Vòng 53 S7 (web-base-web): build nền c473adfb4 fail lint
 * no-control-regex tại regex kiểm tra token trong
 * getUserInfoByToken (src/lib/baseapi.ts). Viết lại bằng kiểm tra
 * mã ký tự, giữ nguyên tập bị từ chối: mọi khoảng trắng \s,
 * U+0000–U+001F và U+007F (DEL); ký tự điều khiển C1
 * (U+0080–U+009F) trước đây không bị chặn thì vẫn không bị chặn.
 */

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('round53 S7 baseapi không còn regex ký tự điều khiển', () => {
  it('nguồn không chứa khoảng điều khiển trong regex, không tắt rule', () => {
    const source = readFileSync(join(root, 'src/lib/baseapi.ts'), 'utf8');
    expect(source).not.toContain('\\u0000-\\u001f');
    expect(source).not.toContain('eslint-disable');
    expect(source).toContain('code <= 0x1f || code === 0x7f');
  });
});

describe('round53 S7 getUserInfoByToken giữ nguyên hành vi chặn token', () => {
  const originalBaseApiUrl = process.env.BASE_API_URL;

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalBaseApiUrl === undefined) delete process.env.BASE_API_URL;
    else process.env.BASE_API_URL = originalBaseApiUrl;
  });

  function stubUpstream() {
    process.env.BASE_API_URL = 'http://127.0.0.1:7001';
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({ code: 10000, msg: '', data: { account: '000000' } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  }

  it('khoảng trắng, U+0000/U+001F/U+007F trong token -> false, không gọi upstream', async () => {
    const fetchMock = stubUpstream();
    for (const bad of [
      'abc def',
      'abc\tdef',
      'abc\u00a0def',
      'abc\u0000def',
      'abc\u001fdef',
      'abc\u007fdef',
      'token-that\u007f',
    ]) {
      await expect(getUserInfoByToken(bad)).resolves.toBe(false);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('token sạch và ký tự C1 (không thuộc tập chặn cũ) vẫn qua upstream', async () => {
    const fetchMock = stubUpstream();
    await expect(getUserInfoByToken(' token-that ')).resolves.toBe(true);
    await expect(getUserInfoByToken('abc\u0085def')).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

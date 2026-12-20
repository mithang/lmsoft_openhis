import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * dot-1791 MRQC residual (stacked dot-1780 tip bef8b4adc; base V2.2
 * 544f734ca): mặt còn lại dot-1780 ghi rõ chưa sửa — hasUnexpectedBody
 * (27 GET + logout + DELETE hang-muc) đọc req.text() không trần nên
 * đệm toàn bộ body vào bộ nhớ chỉ để biết rỗng hay không, trong khi
 * mọi body không rỗng đều 400 như nhau; logout không kiểm phiên
 * trước guard nên request chưa đăng nhập cũng bắt máy chủ đệm body
 * hàng chục MB trước khi kịp trả 400, song song trần
 * MAX_JSON_BODY_BYTES dot-1780 ở 7 route POST JSON. Nay request thật
 * đọc stream, chunk đầu tiên có byte là hủy reader và chặn ngay
 * (chặt hơn trần cố định: chỉ một chunk runtime vào bộ nhớ);
 * semantics giữ nguyên — rỗng qua, không rỗng/lỗi đọc chặn
 * fail-closed, mock chỉ có text() đi đường cũ. Client thật không
 * gửi body ở các route này. Không đụng health/sso-adopt/drug-usage,
 * Sfzh/HealthCardNo, ManageBrowse wording, yzlx default, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

function routeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return routeFiles(path);
    return entry.name === 'route.ts' ? [path] : [];
  });
}

describe('dot-1791: hasUnexpectedBody không đệm toàn bộ body lạ', () => {
  it('helper đọc stream chunk đầu rồi hủy, fallback text cũ cho mock', () => {
    const lib = read('lib/request-body.ts');
    expect(lib).toContain('const stream = req.body;');
    expect(lib).toContain("typeof stream.getReader === 'function'");
    expect(lib).toContain('const reader = stream.getReader();');
    expect(lib).toContain('const { done, value } = await reader.read();');
    expect(lib).toContain('if (done) return false;');
    expect(lib).toContain('if (value && value.byteLength > 0) {');
    expect(lib).toContain('await reader.cancel().catch(() => undefined);');
    expect(lib).toContain('reader.releaseLock();');
    // Mock chỉ có text() (test dot-1729/dot-1738) giữ nguyên đường cũ.
    expect(lib).toContain('return (await req.text()).length > 0;');
  });

  it('29 guard ở 28 route giữ nguyên; health/sso-adopt/drug-usage ngoài', () => {
    const files = routeFiles(join(SRC, 'app/api'));
    const guarded = files.filter((f) =>
      readFileSync(f, 'utf8').includes('await hasUnexpectedBody(req)'),
    );
    expect(guarded.length).toBe(28);
    const total = guarded.reduce(
      (sum, f) =>
        sum + readFileSync(f, 'utf8').split('await hasUnexpectedBody(req)').length - 1,
      0,
    );
    expect(total).toBe(29);
    for (const p of [
      'app/api/health/route.ts',
      'app/api/auth/sso-adopt/route.ts',
      'app/api/drug-usage/route.ts',
    ]) {
      expect(read(p), p).not.toContain('hasUnexpectedBody');
    }
    // Logout vẫn chặn body trước 415 + destroySession như dot-1738.
    const logout = read('app/api/auth/logout/route.ts');
    expect(logout.indexOf('await hasUnexpectedBody(req)')).toBeLessThan(
      logout.indexOf('{ status: 415 }'),
    );
    expect(logout.indexOf('await hasUnexpectedBody(req)')).toBeLessThan(
      logout.indexOf('destroySession('),
    );
  });

  it('stream vô hạn: chặn ngay ở chunk đầu, hủy reader, không gọi text', async () => {
    let cancelled = false;
    let pulls = 0;
    let textCalls = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulls += 1;
        controller.enqueue(new Uint8Array(65536).fill(120));
      },
      cancel() {
        cancelled = true;
      },
    });
    await expect(
      hasUnexpectedBody({
        body: stream,
        text: async () => {
          textCalls += 1;
          return '';
        },
      }),
    ).resolves.toBe(true);
    expect(cancelled).toBe(true);
    expect(textCalls).toBe(0);
    expect(pulls).toBeLessThanOrEqual(2);
  });

  it('stream rỗng/chunk rỗng qua; byte trắng/NUL, lỗi đọc, hủy lỗi đều chặn', async () => {
    const noText = async () => {
      throw new Error('không được gọi text khi có stream');
    };
    await expect(
      hasUnexpectedBody({
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.close();
          },
        }),
        text: noText,
      }),
    ).resolves.toBe(false);
    await expect(
      hasUnexpectedBody({
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new Uint8Array(0));
            controller.enqueue(new Uint8Array(0));
            controller.close();
          },
        }),
        text: noText,
      }),
    ).resolves.toBe(false);
    await expect(
      hasUnexpectedBody({
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new Uint8Array(0));
            controller.enqueue(new TextEncoder().encode(' '));
          },
        }),
        text: noText,
      }),
    ).resolves.toBe(true);
    await expect(
      hasUnexpectedBody({
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new Uint8Array([0]));
            controller.close();
          },
        }),
        text: noText,
      }),
    ).resolves.toBe(true);
    await expect(
      hasUnexpectedBody({
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.error(new Error('body hỏng'));
          },
        }),
        text: noText,
      }),
    ).resolves.toBe(true);
    await expect(
      hasUnexpectedBody({
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new Uint8Array([120]));
          },
          cancel() {
            throw new Error('hủy hỏng');
          },
        }),
        text: noText,
      }),
    ).resolves.toBe(true);
  });

  it('mock chỉ có text() và body null giữ nguyên hành vi cũ', async () => {
    const req = (body: string) => ({ text: async () => body });
    await expect(hasUnexpectedBody(req(''))).resolves.toBe(false);
    await expect(hasUnexpectedBody(req('{"dryRun":true}'))).resolves.toBe(true);
    await expect(hasUnexpectedBody(req(' '))).resolves.toBe(true);
    await expect(
      hasUnexpectedBody({
        text: async () => {
          throw new Error('body hỏng');
        },
      }),
    ).resolves.toBe(true);
    await expect(
      hasUnexpectedBody({ body: null, text: async () => '' }),
    ).resolves.toBe(false);
    await expect(
      hasUnexpectedBody({ body: null, text: async () => 'x' }),
    ).resolves.toBe(true);
  });
});

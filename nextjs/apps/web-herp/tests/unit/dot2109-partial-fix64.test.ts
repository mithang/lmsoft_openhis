import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ackMessage } from '@/components/KiemKeClient';

// dot-2109 (partial-fix64): error ??/|| trần ở view HERP + ackMessage
// message ?? msg — error/message trắng/object chặn fallback/msg thật,
// hiện '[object Object]' (mẫu dot-2107/2108).
const FILES = [
  'ChungTuForm.tsx', 'HerpUpload.tsx', 'HerpViews.tsx',
  'KiemKeClient.tsx', 'LoginForm.tsx', 'YyQueryView.tsx',
];
const BARE = /\.(error|message|msg|sub_msg)\s*(\?\?|\|\|)/;

describe('dot-2109 herp error guard (partial-fix64)', () => {
  it('không còn error/message/msg/sub_msg ??/|| trần ở view + herp-api upload', () => {
    for (const f of FILES) {
      const s = readFileSync(join(process.cwd(), 'src/components', f), 'utf8');
      expect(s, f).not.toMatch(BARE);
    }
    const api = readFileSync(join(process.cwd(), 'src/lib/herp-api.ts'), 'utf8');
    expect(api).not.toMatch(BARE);
    expect(api).toContain("typeof json?.sub_msg === 'string' && json.sub_msg.trim()");
  });
  it('ackMessage: message trắng/object không chặn msg thật', () => {
    expect(ackMessage({ result: { message: '   ', msg: ' Đã kiểm kê ' } })).toBe('Đã kiểm kê');
    expect(ackMessage({ result: { message: {}, msg: 'ok thật' } })).toBe('ok thật');
    expect(ackMessage({ result: { message: ' Xong ', msg: 'khác' } })).toBe('Xong');
    expect(ackMessage({ result: { message: {}, msg: '  ' } })).toBe('Thao tác thành công');
    expect(ackMessage({ result: '   ' })).toBe('Thao tác thành công');
    expect(ackMessage({ result: ' Hoàn tất ' })).toBe('Hoàn tất');
    expect(ackMessage(null)).toBe('Thao tác thành công');
  });
});

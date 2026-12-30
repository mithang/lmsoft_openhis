import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { z } from 'zod';
import { parseBaseEnvelope } from '@/lib/base-api';

// dot-2110 (partial-fix65): error/message ??/|| trần còn lại ở base-web
// — chuỗi trắng/object chặn fallback thật (kể cả message bọc chặn
// Message, ack message chặn msg), object thành '[object Object]'
// (mẫu dot-2109). Chỉ chuỗi không trắng mới là lỗi thật.

function srcFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? srcFiles(join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [join(dir, e.name)] : [],
  );
}
const BARE = /\.(error|message|detail|msg|sub_msg)\s*(\?\?|\|\|)/;

describe('dot-2110 base-web error guard (partial-fix65)', () => {
  it('toàn src không còn error/message/detail/msg/sub_msg ??/|| trần', () => {
    for (const f of srcFiles(join(process.cwd(), 'src'))) {
      const s = readFileSync(f, 'utf8');
      for (const line of s.split('\n')) {
        if (BARE.test(line)) expect(line, f).toContain('typeof');
      }
    }
  });
  it('message bọc trắng/object không chặn Message thật phía sau', () => {
    expect(() =>
      parseBaseEnvelope({ httpStatus: 500, message: '   ', Message: 'Lỗi thật từ Message' }, z.unknown()),
    ).toThrowError('Lỗi thật từ Message');
    expect(() =>
      parseBaseEnvelope({ httpStatus: 500, message: { a: 1 }, Message: 'Lỗi thật từ Message' }, z.unknown()),
    ).toThrowError('Lỗi thật từ Message');
    expect(() =>
      parseBaseEnvelope({ httpStatus: 503, message: '  ', Message: null }, z.unknown()),
    ).toThrowError('Lỗi máy chủ (mã 503)');
    expect(() =>
      parseBaseEnvelope({ httpStatus: 500, message: ' Lỗi chính ' }, z.unknown()),
    ).toThrowError('Lỗi chính');
  });
  it('fallback gốc giữ nguyên', () => {
    const read = (f: string) => readFileSync(join(process.cwd(), 'src', f), 'utf8');
    // dot-3417: dot-3387 diễn giải lỗi vận hành, không còn fallback 'Không rõ lỗi'.
    const chart = read('components/VisitNumChart.tsx');
    expect(chart).not.toContain("'Không rõ lỗi'");
    expect(chart).toContain('describeOperationalError(error)');
    expect(chart).toContain('Chưa tải được dữ liệu thật từ hệ thống gốc và máy chủ không trả chi tiết lỗi.');
    expect(read('components/BaseCrudClient.tsx')).toContain('rawMessage');
  });
});

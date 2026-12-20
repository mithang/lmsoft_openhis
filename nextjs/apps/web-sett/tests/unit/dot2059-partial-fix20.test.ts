import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2059 (verify55): mở rộng dot-2048 sang text trạng thái <p>/JSX Sett
// (phạm vi dot-2048 chỉ LoadingState/nút busy, ghi rõ status <p> ngoài phạm vi).
describe('dot-2059 partial fix20 sett loading ellipsis', () => {
  it('không còn text Đang ... với ba chấm trong components Sett', () => {
    const dir = join(process.cwd(), 'src/components');
    const offenders = readdirSync(dir)
      .filter((f) => f.endsWith('.tsx'))
      .filter((f) => /Đang [^<>{}]*\.\.\./.test(readFileSync(join(dir, f), 'utf8')));
    expect(offenders).toEqual([]);
    expect(readFileSync(join(dir, 'BillUnpaidLookup.tsx'), 'utf8')).toContain(
      'Đang tra cứu đơn chưa thanh toán qua Sett.API…',
    );
  });
});

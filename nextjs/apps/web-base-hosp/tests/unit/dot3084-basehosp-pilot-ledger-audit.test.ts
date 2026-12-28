import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3084 audit sổ pilot100 tại V2.2 d740adf00: đối chiếu vòng
// 26/32/37/38/84/95 với bằng chứng retest thật. Vòng 84/95 đã retest
// live PASS ở dot-3070 (BUILD_ID N4DyUF1kReWNU7bMnYDzU) nên sổ cũ ghi
// FAIL chờ retest là lỗi thời; vòng 26/32 (sửa dot-3074) và 37/38
// (sửa dot-3075) mới merge mã, chưa retest live nên vẫn FAIL chờ
// retest — không PASS giả từ targeted.
const tracker = readFileSync(
  join(process.cwd(), 'docs', 'pilot100-tracker.md'),
  'utf8',
);

const rows = new Map<number, { conclusion: string; checks: string; line: string }>();
for (const line of tracker.split('\n')) {
  const m = line.match(
    /^\| (\d+) \|.*\| ([^|]+) \| (PASS\*|PASS|FAIL|CHƯA CHẠY LIVE) \|/,
  );
  if (m) rows.set(Number(m[1]), { checks: m[2].trim(), conclusion: m[3], line });
}
const byConclusion = (c: string) =>
  [...rows.entries()].filter(([, r]) => r.conclusion === c).map(([n]) => n);

describe('dot3084 audit sổ pilot100 vòng chờ retest', () => {
  it('tổng thật sau audit: 92 PASS + 1 PASS* + 7 FAIL = 100, chưa 100/100', () => {
    expect(rows.size).toBe(100);
    expect(byConclusion('PASS')).toHaveLength(92);
    expect(byConclusion('PASS*')).toEqual([11]);
    expect(byConclusion('FAIL')).toEqual([26, 32, 37, 38, 61, 91, 100]);
    expect(byConclusion('CHƯA CHẠY LIVE')).toEqual([]);
    expect(tracker).toContain('92/100 vòng live PASS');
    expect(tracker).toContain('chưa đạt 100/100');
    expect(tracker).not.toContain('100/100 pilot live PASS');
  });

  it('vòng 84/95 PASS nhờ retest live dot-3070, không còn ghi chờ retest', () => {
    expect(rows.get(84)?.conclusion).toBe('PASS');
    expect(rows.get(84)?.checks).toBe('5/5');
    expect(rows.get(95)?.conclusion).toBe('PASS');
    expect(rows.get(95)?.checks).toBe('34/34');
    for (const n of [84, 95]) {
      expect(rows.get(n)?.line).toContain('dot-3070');
      expect(rows.get(n)?.line).not.toContain('CHỜ RETEST');
    }
    expect(tracker).toContain('N4DyUF1kReWNU7bMnYDzU');
  });

  it('vòng 26/32/37/38 vẫn FAIL chờ retest dù sửa đã merge, không PASS giả', () => {
    for (const n of [26, 32]) {
      expect(rows.get(n)?.conclusion).toBe('FAIL');
      expect(rows.get(n)?.line).toContain('dot-3074');
      expect(rows.get(n)?.line).toContain('CHỜ RETEST live');
    }
    for (const n of [37, 38]) {
      expect(rows.get(n)?.conclusion).toBe('FAIL');
      expect(rows.get(n)?.line).toContain('dot-3075');
      expect(rows.get(n)?.line).toContain('CHỜ RETEST live');
    }
    expect(tracker).toContain('chưa retest live vẫn ghi FAIL');
  });

  it('vòng 91/100 cập nhật checks retest dot-3070, residual nói thẳng', () => {
    expect(rows.get(91)?.conclusion).toBe('FAIL');
    expect(rows.get(91)?.checks).toBe('32/36');
    expect(rows.get(91)?.line).toContain('vendor vắng');
    expect(rows.get(100)?.conclusion).toBe('FAIL');
    expect(rows.get(100)?.checks).toBe('68/69');
    expect(rows.get(100)?.line).toContain('Sett.API tắt');
    // dải 76–100 sau retest: 23 PASS / 2 FAIL
    expect(byConclusion('PASS').filter((n) => n >= 76)).toHaveLength(23);
    expect(tracker).toContain('460/461 mục, vòng 174');
  });
});

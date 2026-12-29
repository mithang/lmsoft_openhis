import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3084 audit sổ pilot100, chốt cuối dot-3105: vòng
// 26/32/37/38/84/95 đã retest live PASS (dot-3070 BUILD_ID
// N4DyUF1kReWNU7bMnYDzU; retest BUILD_ID oGQNPkztZYcyR58KYbtmD,
// 63/63 checks, đếm 22 bảng không đổi), vòng 91 PASS 36/36 và
// vòng 61 PASS 8/8, 100 PASS 68/68 retest final3 BUILD_ID
// VAXGZmkMb_aQBUBOjlYV2. Còn 11 PASS* residual xt_mldz — không
// PASS giả từ targeted, không tuyên bố 100/100 dữ liệu thật.
const tracker = readFileSync(join(process.cwd(), 'docs', 'pilot100-tracker.md'), 'utf8');

const rows = new Map<number, { conclusion: string; checks: string; line: string }>();
for (const line of tracker.split('\n')) {
  const m = line.match(/^\| (\d+) \|.*\| ([^|]+) \| (PASS\*|PASS|FAIL|CHƯA CHẠY LIVE) \|/);
  if (m) rows.set(Number(m[1]), { checks: m[2].trim(), conclusion: m[3], line });
}
const byConclusion = (c: string) =>
  [...rows.entries()].filter(([, r]) => r.conclusion === c).map(([n]) => n);

describe('dot3084 audit sổ pilot100 chốt cuối dot-3105', () => {
  it('tổng thật cuối: 99 PASS + 1 PASS* + 0 FAIL = 100, chưa 100/100 dữ liệu thật', () => {
    expect(rows.size).toBe(100);
    expect(byConclusion('PASS')).toHaveLength(99);
    expect(byConclusion('PASS*')).toEqual([11]);
    expect(byConclusion('FAIL')).toEqual([]);
    expect(byConclusion('CHƯA CHẠY LIVE')).toEqual([]);
    expect(tracker).toContain('99/100 vòng live PASS');
    expect(tracker).toContain('chưa đạt 100/100 dữ liệu thật');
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

  it('vòng 26/32/37/38 PASS nhờ retest live thật, không PASS giả', () => {
    for (const n of [26, 32]) {
      expect(rows.get(n)?.conclusion).toBe('PASS');
      expect(rows.get(n)?.line).toContain('dot-3074');
      expect(rows.get(n)?.line).toContain('retest live cuối PASS');
    }
    for (const n of [37, 38]) {
      expect(rows.get(n)?.conclusion).toBe('PASS');
      expect(rows.get(n)?.line).toContain('dot-3075');
      expect(rows.get(n)?.line).toContain('retest live cuối PASS');
    }
    expect(tracker).toContain('oGQNPkztZYcyR58KYbtmD');
    expect(tracker).toContain('63/63 checks');
    expect(tracker).toContain('chưa retest live vẫn ghi FAIL');
  });

  it('vòng 91 PASS 36/36; 61/100 PASS retest final3 sau dot-3090', () => {
    expect(rows.get(91)?.conclusion).toBe('PASS');
    expect(rows.get(91)?.checks).toBe('36/36');
    expect(rows.get(91)?.line).toContain('vendor vắng');
    expect(rows.get(91)?.line).toContain('bYWEwBqWt50JjyM_5Bgw6');
    expect(rows.get(100)?.conclusion).toBe('PASS');
    expect(rows.get(100)?.checks).toBe('68/68');
    expect(rows.get(100)?.line).toContain('68/69');
    expect(rows.get(100)?.line).toContain('Sett.API tắt (shed)');
    expect(rows.get(61)?.conclusion).toBe('PASS');
    expect(rows.get(61)?.checks).toBe('8/8');
    expect(rows.get(61)?.line).toContain('Sett.API tắt (shed)');
    expect(rows.get(11)?.conclusion).toBe('PASS*');
    expect(rows.get(11)?.line).toContain('xt_mldz');
    // dải 76–100 sau retest: 25 PASS / 0 FAIL
    expect(byConclusion('PASS').filter((n) => n >= 76)).toHaveLength(25);
    expect(tracker).toContain('461/461 mục');
    expect(tracker).toContain('vòng review cuối trước xóa là 174');
    // tiêu chí retest dot-3090 + câu nói demo trung thực
    expect(tracker).toContain('Tiêu chí retest sau fix dot-3090 (đã đạt ở final3');
    expect(tracker).toContain('vòng 61 đạt 8/8');
    expect(tracker).toContain('vòng 100 đạt 68/68');
    expect(tracker).toContain('không tuyên bố PASS trước live');
    expect(tracker).toContain('Chúng tôi chưa tuyên bố đạt 100/100');
    expect(tracker).toContain('Không nói "100/100 pilot PASS"');
  });
});

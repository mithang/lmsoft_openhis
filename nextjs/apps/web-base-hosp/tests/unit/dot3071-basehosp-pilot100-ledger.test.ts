import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3071 sổ pilot 100 vòng, cập nhật dot-3105 sổ cuối: đếm từng
// dòng bảng mục 6 của tracker, khóa không nâng khống
// targeted/preflight thành live PASS; 99 PASS + 1 PASS* (11) +
// 0 FAIL sau retest live final3 vòng 61 PASS 8/8, 100 PASS 68/68
// BUILD_ID VAXGZmkMb_aQBUBOjlYV2 (91 PASS 36/36 trước đó).
const tracker = readFileSync(join(process.cwd(), 'docs', 'pilot100-tracker.md'), 'utf8');

type Conclusion = 'PASS' | 'PASS*' | 'FAIL' | 'CHƯA CHẠY LIVE';
const rows = new Map<number, { conclusion: Conclusion; line: string }>();
for (const line of tracker.split('\n')) {
  const m = line.match(/^\| (\d+) \|.*\| (PASS\*|PASS|FAIL|CHƯA CHẠY LIVE) \|/);
  if (m) rows.set(Number(m[1]), { conclusion: m[2] as Conclusion, line });
}
const byConclusion = (c: Conclusion) =>
  [...rows.entries()].filter(([, r]) => r.conclusion === c).map(([n]) => n);

describe('dot3071 sổ pilot100 đếm thật từng vòng', () => {
  it('đủ đúng 100 vòng 1–100, không trùng, không thiếu', () => {
    expect(rows.size).toBe(100);
    expect([...rows.keys()].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 100 }, (_, i) => i + 1),
    );
  });

  it('tổng thật cuối: 99 PASS + 1 PASS* + 0 FAIL + 0 CHƯA CHẠY LIVE', () => {
    expect(byConclusion('PASS')).toHaveLength(99);
    expect(byConclusion('PASS*')).toEqual([11]);
    expect(byConclusion('FAIL')).toEqual([]);
    expect(byConclusion('CHƯA CHẠY LIVE')).toEqual([]);
    expect(tracker).toContain('99/100 vòng live PASS');
    expect(tracker).toContain('chưa đạt 100/100 dữ liệu thật');
    expect(tracker).not.toContain('100/100 pilot live PASS');
  });

  it('từng dải khớp bằng chứng results.json/report', () => {
    // 1–25: 24 PASS (21 retest) + 11 PASS* residual xt_mldz
    expect(byConclusion('PASS').filter((n) => n <= 25)).toHaveLength(24);
    expect(rows.get(11)?.line).toContain('xt_mldz');
    expect(rows.get(21)?.line).toContain('retest');
    // 26–50: lượt đầu 21/4 (144/151), retest đóng 26/32/37/38 → 25/0
    expect(byConclusion('PASS').filter((n) => n >= 26 && n <= 50)).toHaveLength(25);
    expect(tracker).toContain('144/151 checks');
    // 51–75: lượt đầu 24/1 (149/150), retest final3 đóng 61 → 25/0
    expect(byConclusion('PASS').filter((n) => n >= 51 && n <= 75)).toHaveLength(25);
    expect(rows.get(61)?.conclusion).toBe('PASS');
    expect(rows.get(61)?.line).toContain('Sett.API tắt (shed)');
    expect(tracker).toContain('149/150 checks');
    // 76–100: lượt đầu 21/4 (449/460), retest đóng 84/95/91/100 → 25/0
    expect(byConclusion('PASS').filter((n) => n >= 76)).toHaveLength(25);
    expect(tracker).toContain('449/460 checks');
  });

  it('vòng 26/32/37/38/84/91/95/61/100 PASS retest live', () => {
    for (const n of [84, 95]) {
      expect(rows.get(n)?.conclusion).toBe('PASS');
      expect(rows.get(n)?.line).toContain('dot-3070');
    }
    for (const n of [26, 32, 37, 38]) {
      expect(rows.get(n)?.conclusion).toBe('PASS');
      expect(rows.get(n)?.line).toContain('retest live cuối PASS');
    }
    expect(rows.get(61)?.conclusion).toBe('PASS');
    expect(rows.get(61)?.line).toContain('Sett.API tắt (shed)');
    expect(rows.get(61)?.line).toContain('retest live final3');
    expect(rows.get(61)?.line).toContain('8/8');
    expect(tracker).toContain('Tiêu chí retest sau fix dot-3090 (đã đạt ở final3');
    expect(tracker).toContain('không tuyên bố PASS trước live');
    // vòng 91 đóng thật 36/36; giới hạn còn lại nói thẳng
    expect(rows.get(91)?.conclusion).toBe('PASS');
    expect(rows.get(91)?.line).toContain('36/36');
    expect(rows.get(91)?.line).toContain('vendor vắng');
    expect(rows.get(91)?.line).toContain('bYWEwBqWt50JjyM_5Bgw6');
    expect(rows.get(100)?.conclusion).toBe('PASS');
    expect(rows.get(100)?.line).toContain('Sett.API tắt (shed)');
    expect(rows.get(100)?.line).toContain('retest live final3');
    expect(rows.get(100)?.line).toContain('68/68');
  });

  it('ma trận và kiểm kê giữ nguyên, không tự promote', () => {
    expect(tracker).toContain('461/461 mục');
    expect(tracker).toContain('461 PASS / 0 PARTIAL');
    expect(tracker).toContain('X-34 PASS hậu-xóa');
    expect(tracker).not.toContain('460/461 mục');
    expect(tracker).toContain('69 trang, 41 tuyến BFF, 271 action');
  });
});

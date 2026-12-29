import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3105 sổ pilot100 cập nhật trạng thái thật sau retest live
// final3 (verify-demo-final3-webcheck, V2.2 b91e525f7, BUILD_ID
// VAXGZmkMb_aQBUBOjlYV2): vòng 61 PASS 8/8, vòng 100 PASS 68/68,
// BFF nội trú 200 degrade khi Sett.API shed. Toàn sổ 99 PASS +
// 1 PASS* (vòng 11, bảng vendor xt_mldz vắng, residual DDL
// production) + 0 FAIL = 100. Không tuyên bố 100/100 dữ liệu thật.
const tracker = readFileSync(join(process.cwd(), 'docs', 'pilot100-tracker.md'), 'utf8');

type Conclusion = 'PASS' | 'PASS*' | 'FAIL' | 'CHƯA CHẠY LIVE';
const rows = new Map<number, { conclusion: Conclusion; checks: string; line: string }>();
for (const line of tracker.split('\n')) {
  const m = line.match(/^\| (\d+) \|.*\| ([^|]+) \| (PASS\*|PASS|FAIL|CHƯA CHẠY LIVE) \|/);
  if (m) rows.set(Number(m[1]), { checks: m[2].trim(), conclusion: m[3] as Conclusion, line });
}
const byConclusion = (c: Conclusion) =>
  [...rows.entries()].filter(([, r]) => r.conclusion === c).map(([n]) => n);

describe('dot3105 sổ pilot100 99+1+0 sau retest final3', () => {
  it('đủ 100 vòng: 99 PASS + 1 PASS* + 0 FAIL + 0 CHƯA CHẠY LIVE', () => {
    expect(rows.size).toBe(100);
    expect([...rows.keys()].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 100 }, (_, i) => i + 1),
    );
    expect(byConclusion('PASS')).toHaveLength(99);
    expect(byConclusion('PASS*')).toEqual([11]);
    expect(byConclusion('FAIL')).toEqual([]);
    expect(byConclusion('CHƯA CHẠY LIVE')).toEqual([]);
    expect(99 + 1 + 0).toBe(100);
    expect(tracker).toContain('99/100 vòng live PASS');
    expect(tracker).toContain('**0 vòng FAIL**');
    expect(tracker).toContain('99+1+0 = 100');
  });

  it('retest 61/100 PASS ghi rõ bằng chứng final3', () => {
    expect(rows.get(61)?.conclusion).toBe('PASS');
    expect(rows.get(61)?.checks).toBe('8/8');
    expect(rows.get(61)?.line).toContain('retest live final3');
    expect(rows.get(61)?.line).toContain('VAXGZmkMb_aQBUBOjlYV2');
    expect(rows.get(61)?.line).toContain('/api/noi-tru/benh-nhan');
    expect(rows.get(61)?.line).toContain('200 degrade');
    expect(rows.get(100)?.conclusion).toBe('PASS');
    expect(rows.get(100)?.checks).toBe('68/68');
    expect(rows.get(100)?.line).toContain('retest live final3');
    expect(rows.get(100)?.line).toContain('VAXGZmkMb_aQBUBOjlYV2');
    expect(rows.get(100)?.line).toContain('15/15');
    expect(rows.get(100)?.line).toContain('34/34');
    expect(tracker).toContain('verify-demo-final3-webcheck/results.json');
    expect(tracker).toContain('đúng 1 lần đăng nhập, Locked=0');
    expect(tracker).toContain('đếm 22 bảng không đổi');
    expect(tracker).toContain('0 POST ghi từ giao diện gửi đi');
  });

  it('vòng 11 PASS* residual xt_mldz, không tuyên bố 100/100 dữ liệu thật', () => {
    expect(rows.get(11)?.conclusion).toBe('PASS*');
    expect(rows.get(11)?.line).toContain('xt_mldz');
    expect(tracker).toContain('residual DDL production');
    expect(tracker).toContain('chưa đạt 100/100 dữ liệu thật');
    expect(tracker).toContain('không tuyên bố 100/100 dữ liệu thật');
    expect(tracker).not.toContain('100/100 pilot live PASS');
    expect(tracker).toContain('degrade không phải dữ liệu nội trú thật');
  });

  it('từng dải khớp trạng thái cuối, lịch sử lượt đầu giữ nguyên', () => {
    expect(byConclusion('PASS').filter((n) => n <= 25)).toHaveLength(24);
    expect(byConclusion('PASS').filter((n) => n >= 26 && n <= 50)).toHaveLength(25);
    expect(byConclusion('PASS').filter((n) => n >= 51 && n <= 75)).toHaveLength(25);
    expect(byConclusion('PASS').filter((n) => n >= 76)).toHaveLength(25);
    expect(tracker).toContain('149/150 checks');
    expect(tracker).toContain('150/150');
    expect(tracker).toContain('449/460 checks');
    expect(tracker).toContain('461/461 mục');
  });
});

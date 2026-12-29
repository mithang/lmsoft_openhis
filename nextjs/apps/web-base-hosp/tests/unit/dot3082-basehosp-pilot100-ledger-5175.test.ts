import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-3082 áp lại khung sổ pilot vòng 51–75 của dot-3081 (merge abort
// vì khung ghi CHƯA CHẠY LIVE trong khi V2.2 đã có live thật) theo
// bằng chứng verify-pilot-live-51-75/results.json: status=DONE,
// BUILD_ID j9MzHe9lfcJAkhlvSAz1i, 24 PASS / 1 FAIL (vòng 61),
// 149/150 checks. Toàn sổ cuối dot-3096: 97 PASS + 1 PASS* (11) +
// 2 FAIL (61/100 chờ retest live sau fix dot-3090) + 0 CHƯA CHẠY
// LIVE = 100, chưa đạt 100/100; vòng 91 retest live PASS 36/36.
// Vòng 26/32 (dot-3074) và 37/38 (dot-3075) đã retest live PASS.
const tracker = readFileSync(join(process.cwd(), 'docs', 'pilot100-tracker.md'), 'utf8');

const detailStart = tracker.indexOf('### Chi tiết vòng 51–75 (dot-3082');
const detailEnd = tracker.indexOf('## 7. Sổ lỗi');
const ledger = tracker.slice(0, detailStart);
const detail = tracker.slice(detailStart, detailEnd);

type Conclusion = 'PASS' | 'PASS*' | 'FAIL' | 'CHƯA CHẠY LIVE';
const rows = new Map<number, { conclusion: Conclusion; line: string }>();
for (const line of ledger.split('\n')) {
  const m = line.match(/^\| (\d+) \|.*\| (PASS\*|PASS|FAIL|CHƯA CHẠY LIVE) \|/);
  if (m) rows.set(Number(m[1]), { conclusion: m[2] as Conclusion, line });
}
const byConclusion = (c: Conclusion) =>
  [...rows.entries()].filter(([, r]) => r.conclusion === c).map(([n]) => n);

interface DetailRow {
  round: number;
  route: string;
  reads: number;
  writes: number;
  bff: string;
  checksPass: number;
  checksTotal: number;
  note: string;
  conclusion: string;
}
const detailRows: DetailRow[] = [];
for (const line of detail.split('\n')) {
  const m = line.match(
    /^\| \*\*(\d+)\*\* \| `([^`]+)` \| (\d+) \| (\d+) \| (—|`[^`]+`) \| (\d+)\/(\d+) \| ([^|]+) \| \*\*(PASS|FAIL)\*\* \|$/,
  );
  if (m) {
    detailRows.push({
      round: Number(m[1]),
      route: m[2],
      reads: Number(m[3]),
      writes: Number(m[4]),
      bff: m[5],
      checksPass: Number(m[6]),
      checksTotal: Number(m[7]),
      note: m[8].trim(),
      conclusion: m[9],
    });
  }
}

describe('dot3082 chi tiết pilot 51–75 theo live thật, khóa số đếm', () => {
  it('sổ chính đủ 100 vòng: 97 PASS + 1 PASS* + 2 FAIL + 0 CHƯA', () => {
    expect(detailStart).toBeGreaterThan(0);
    expect(detailEnd).toBeGreaterThan(detailStart);
    expect(rows.size).toBe(100);
    expect(byConclusion('PASS')).toHaveLength(97);
    expect(byConclusion('PASS*')).toEqual([11]);
    expect(byConclusion('FAIL')).toEqual([61, 100]);
    expect(byConclusion('CHƯA CHẠY LIVE')).toEqual([]);
    expect(tracker).toContain('chưa đạt 100/100');
    expect(tracker).not.toContain('100/100 pilot live PASS');
  });

  it('chi tiết đủ 25 vòng 51–75: 24 PASS, chỉ vòng 61 FAIL', () => {
    expect(detailRows.map((r) => r.round)).toEqual(Array.from({ length: 25 }, (_, i) => 51 + i));
    expect(detailRows.filter((r) => r.conclusion === 'FAIL').map((r) => r.round)).toEqual([61]);
    for (const r of detailRows) {
      // route + kết luận chi tiết khớp sổ chính cùng vòng
      expect(rows.get(r.round)?.line).toContain(r.route);
      expect(rows.get(r.round)?.conclusion).toBe(r.conclusion);
      expect(rows.get(r.round)?.line).toContain(`${r.checksPass}/${r.checksTotal}`);
      if (r.conclusion === 'PASS') {
        expect(r.checksPass).toBe(r.checksTotal);
      }
    }
    expect(detail).not.toContain('CHƯA CHẠY LIVE');
  });

  it('checks thật 149/150 = 50 trang + 61 đọc + 32 ghi + 7 BFF', () => {
    const reads = detailRows.reduce((s, r) => s + r.reads, 0);
    const writes = detailRows.reduce((s, r) => s + r.writes, 0);
    const bffs = detailRows.filter((r) => r.bff !== '—').length;
    const pass = detailRows.reduce((s, r) => s + r.checksPass, 0);
    const total = detailRows.reduce((s, r) => s + r.checksTotal, 0);
    expect(reads).toBe(61);
    expect(writes).toBe(32);
    expect(bffs).toBe(7);
    expect(pass).toBe(149);
    expect(total).toBe(150);
    expect(50 + reads + writes + bffs).toBe(150);
    for (const r of detailRows) {
      expect(r.checksTotal).toBe(2 + r.reads + r.writes + (r.bff === '—' ? 0 : 1));
    }
    expect(detail).toContain(
      '149/150 checks thật trên khung 150 = 50 trang + 61 đọc + 32 ghi âm tính + 7 BFF',
    );
  });

  it('bằng chứng live ghi thẳng, vòng 61 FAIL vì Sett.API tắt', () => {
    expect(detail).toContain('status=DONE');
    expect(detail).toContain('j9MzHe9lfcJAkhlvSAz1i');
    expect(detail).toContain('login_attempts=1');
    expect(detail).toContain('counts_unchanged=true');
    expect(detailRows.find((r) => r.round === 61)?.note).toContain('Sett.API tắt');
    expect(detailRows.find((r) => r.round === 61)?.checksPass).toBe(7);
    expect(detailRows.find((r) => r.round === 62)?.note).toContain('vendor-risk');
  });

  it('vòng 26/32/37/38 sửa dot-3074/dot-3075 đã retest live PASS', () => {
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
    // nguyên tắc giữ nguyên cho 61/100: chưa retest vẫn FAIL
    expect(detail).toContain('sửa mã chưa retest vẫn FAIL');
    expect(detail).toContain('không tuyên bố');
  });
});

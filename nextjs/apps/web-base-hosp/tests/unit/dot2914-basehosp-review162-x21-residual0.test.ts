import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2914 (review162 slice1, X-21): cả hai nửa residual 44px
 * đã merge — A-M dot-2907 (33 instance/9 file) + N-Z dot-2912
 * (28 instance/7 file) trên nền dot-2901 (61/16). Senior tự
 * approve: đo lại toàn src theo đúng mẫu số cũ
 * min-h/min-w-[30..43px] = 0 instance/0 file; cập nhật
 * assertion residual stale ở dot2901/dot2907/dot2912 về 0/0
 * và bổ sung mục dot-2907 còn thiếu + mục dot-2914 trong
 * docs/x21-live-coverage.md (số lịch sử từng bước giữ nguyên).
 * Ngoài mẫu số lúc đó còn đúng 3 link chữ gạch chân inline
 * min-h-[24px] (AntibioticTypeClient 1, CombinationClient 2);
 * dot-2927 (review164 slice1) đo lại sau union merge r163:
 * dot-2923 nâng 2 nút CombinationClient và dot-2926 nâng nút
 * AntibioticTypeClient lên 44px nên min-h/min-w dưới 30px
 * đúng 0 — khóa exact {} tại đây, vẫn không tuyên bố mọi
 * vùng bấm >=44px (checkbox/nút cây h-6 w-6 còn 26, verdict
 * boundingBox thật thuộc web-checker). X-21 giữ
 * PARTIAL (live boundingBox/keyboard/aria-tree chưa chạy,
 * screen-reader BLOCKED như dot-2896).
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const x21 = read('docs/x21-live-coverage.md');

const under44 = /min-[hw]-\[(?:3[0-9]|4[0-3])px\]/g;

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return tsxFiles(p);
    return name.endsWith('.tsx') ? [p] : [];
  });
}

const sources = tsxFiles(join(root, 'src')).map((file) => ({
  name: basename(file),
  src: readFileSync(file, 'utf8'),
}));

describe('dot2914 X-21 residual 44px chốt 0/0', () => {
  it('residual min-h/min-w 30..43px toàn portal đúng 0 instance/0 file', () => {
    const residual: Record<string, number> = {};
    for (const { name, src } of sources) {
      const hits = src.match(under44)?.length ?? 0;
      if (hits > 0) residual[name] = hits;
    }
    expect(residual).toEqual({});
  });

  it('chuỗi residual khớp số học: 109 - 19 (dot-2896) - 29 (dot-2901) - 33 (A-M) - 28 (N-Z) = 0', () => {
    expect(109 - 19 - 29 - 33 - 28).toBe(0);
    const total44 = sources.reduce(
      (sum, { src }) => sum + (src.match(/min-h-\[44px\]/g)?.length ?? 0),
      0,
    );
    expect(total44).toBeGreaterThanOrEqual(109);
  });

  it('ngoài mẫu số: 0 instance min-h/min-w dưới 30px (dot-2923 nâng CombinationClient, dot-2926 nâng AntibioticTypeClient lên 44px)', () => {
    const under30: Record<string, string[]> = {};
    for (const { name, src } of sources) {
      const hits = src.match(/min-[hw]-\[(?:[0-9]|1[0-9]|2[0-9])px\]/g) ?? [];
      if (hits.length > 0) under30[name] = hits;
    }
    expect(under30).toEqual({});
  });

  it('registry docs ghi đủ dot-2907 + dot-2914 residual 0/0, X-21 giữ PARTIAL', () => {
    expect(x21).toContain('dot-2907 (review161 slice2');
    expect(x21).toContain('dot-2914 (review162 slice1');
    expect(x21).toContain('0 instance/0 file');
    expect(x21).toContain('min-h-[24px]');
    expect(x21).toContain('X-21 giữ PARTIAL');
  });
});

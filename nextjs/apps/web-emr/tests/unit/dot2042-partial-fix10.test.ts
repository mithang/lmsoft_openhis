import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { eligibleColumnCount, pickColumns } from '@/lib/emr-ui-helpers';
import { formatLocalDate } from '@/lib/local-date';

// dot-2042 partial-fix10: (1) HljlPanel kssj/jssj mặc định dùng ngày
// local thay toISOString UTC (00:00–07:00 ICT lùi 1 ngày, jssj ngày mai
// thành hôm nay cắt ghi chép hôm nay); (2) DataTable cắt maxCols cột
// không còn im lặng — ghi rõ tổng cột (mẫu OR dot-2040).
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf-8');

describe('dot-2042 EMR partial fix', () => {
  it('formatLocalDate giữ ngày lịch bệnh viện ICT, đệm 0 (dot-2049)', () => {
    // 2026-01-04T17:30Z = 2026-01-05 00:30 ICT.
    expect(formatLocalDate(new Date('2026-01-04T17:30:00Z'))).toBe('2026-01-05');
    expect(formatLocalDate(new Date('2026-12-31T16:59:00Z'))).toBe('2026-12-31');
  });
  it('EmrNursingViews145 không còn toISOString().slice cho kssj/jssj', () => {
    const text = read('src/components/EmrNursingViews145.tsx');
    expect(text).not.toContain('toISOString().slice(0, 10)');
    expect(text).toContain('hospitalDateOffset(new Date(), 1)'); // dot-2049 ICT
  });
  it('eligibleColumnCount: vô hướng + ngoài denylist + distinct hoa/thường', () => {
    const rows = [
      { zyh: '1', xm: 'A', OrganizeId: 'x', sfzh: 'y', nested: { a: 1 }, token: 't' },
      { ZYH: '2', rq: '2026-01-01', extra: null },
    ];
    // zyh/xm/rq/extra = 4; OrganizeId/sfzh/token denylist, nested object.
    expect(eligibleColumnCount(rows)).toBe(4);
    expect(eligibleColumnCount([])).toBe(0);
  });
  it('tổng cột > cột hiển thị khi vượt maxCols (điều kiện hiện ghi chú)', () => {
    const row = Object.fromEntries(
      Array.from({ length: 12 }, (_, i) => [`col${i}`, i]),
    );
    expect(pickColumns([row], [], 9)).toHaveLength(9);
    expect(eligibleColumnCount([row])).toBe(12);
  });
  it('DataTable ghi rõ hiển thị X cột đầu trên tổng Y cột', () => {
    const text = read('src/components/EmrUi.tsx');
    expect(text).toContain('eligibleColumnCount(rows)');
    expect(text).toContain('cột đầu trên tổng {totalCols} cột dữ liệu gốc');
  });
});

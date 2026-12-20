import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildRecordsCsv, recordsTotalOf, RECORDS_EXPORT_MAX_ROWS } from '@/lib/records-export-csv';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
describe('dot-2047 partial-fix13 MRMS', () => {
  it('CSV bi cat ghi ro xuat bao nhieu tren tong bao nhieu o dau file', () => {
    const rows = Array.from({ length: RECORDS_EXPORT_MAX_ROWS }, (_, i) => ({ BAH: `BA${i}` }));
    const csv = buildRecordsCsv(rows, 1234);
    expect(csv).toContain(`# Chỉ xuất ${RECORDS_EXPORT_MAX_ROWS} dòng đầu trên tổng 1234 dòng`);
    expect(csv.indexOf('# Chỉ xuất')).toBeLessThan(csv.indexOf('Số bệnh án'));
  });
  it('CSV khong bi cat giu header o dong dau nhu cu', () => {
    const csv = buildRecordsCsv([{ BAH: 'BA01' }], 1);
    expect(csv.startsWith('\uFEFFSố bệnh án')).toBe(true);
    expect(csv).not.toContain('# Chỉ xuất');
  });
  it('recordsTotalOf doc records/total, gia tri la thi undefined', () => {
    expect(recordsTotalOf({ records: 42 })).toBe(42);
    expect(recordsTotalOf({ total: 7 })).toBe(7);
    expect(recordsTotalOf({ records: '42' })).toBeUndefined();
    expect(recordsTotalOf(null)).toBeUndefined();
  });
  it('route export: keyword/cykb >100 tra 400, truyen total vao CSV', () => {
    const s = read('src/app/api/records/export/route.ts');
    expect(s).not.toContain('.slice(0, 100)');
    expect(s).toContain('keyword.length > 100');
    expect(s).toContain('recordsTotalOf(data)');
  });
  it('placeholder trang chu dung …', () => {
    expect(read('src/app/page.tsx')).toContain('mã tra nhanh…"');
  });
});

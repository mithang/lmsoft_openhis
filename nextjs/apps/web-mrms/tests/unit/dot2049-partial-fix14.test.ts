import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2049 partial-fix14: text(v) hiển thị không còn String(v) thô
// ('[object Object]'/'true'/'Infinity'/trắng) — mẫu PDS dot-2029 /
// MRQC SsoAdminGrids dot-2047.
import { buildRecordsCsv, RECORDS_EXPORT_MAX_ROWS } from '@/lib/records-export-csv';
describe('dot-2049 partial-fix14 MRMS', () => {
  it('Users/UserDetail/SsoAdminGrids text() có guard kiểu', () => {
    for (const f of [
      'src/app/he-thong/nguoi-dung/UsersClient.tsx',
      'src/app/he-thong/nguoi-dung/[account]/UserDetailClient.tsx',
    ]) expect(read(f)).toContain("typeof v === 'boolean'");
    expect(read('src/components/SsoAdminGrids.tsx')).not.toContain('JSON.stringify(v)'); // dot-2057
  });
  it('CSV thừa dòng detect cắt không cần total, không bịa tổng', () => {
    const rows = Array.from({ length: RECORDS_EXPORT_MAX_ROWS + 1 }, (_, i) => ({ BAH: `BA${i}` }));
    const csv = buildRecordsCsv(rows);
    expect(csv).toContain(`# Chỉ xuất ${RECORDS_EXPORT_MAX_ROWS} dòng đầu — còn dòng chưa xuất`);
    expect(csv).not.toContain('trên tổng');
    // Chỉ ghi MAX dòng dữ liệu + dòng ghi chú + header.
    expect(csv.trimEnd().split('\r\n')).toHaveLength(RECORDS_EXPORT_MAX_ROWS + 2);
  });
  it('CSV đúng MAX dòng không total thì không ghi chú cắt', () => {
    const rows = Array.from({ length: RECORDS_EXPORT_MAX_ROWS }, (_, i) => ({ BAH: `BA${i}` }));
    expect(buildRecordsCsv(rows)).not.toContain('# Chỉ xuất');
  });
  it('route export xin MAX+1 dòng để detect cắt', () => {
    expect(read('src/app/api/records/export/route.ts')).toContain('rows: RECORDS_EXPORT_MAX_ROWS + 1');
  });
});

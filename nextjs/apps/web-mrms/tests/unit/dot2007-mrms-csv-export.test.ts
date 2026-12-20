import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildRecordsCsv,
  recordsRowsOf,
  RECORDS_EXPORT_MAX_ROWS,
} from '@/lib/records-export-csv';
import { findBlocked } from '@/lib/blocked';

/**
 * dot-2007 (verify28) — CSV danh sách trang đầu từ lưới thật qua BFF,
 * xuất gốc N041 vẫn HARD-BAN (POST 451, không gọi action gốc).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2007 MRMS xuất CSV danh sách trang đầu', () => {
  it('CSV: BOM + header tiếng Việt + escape quote/phẩy/xuống dòng + chống formula', () => {
    const csv = buildRecordsCsv([
      { BAH: 'BA01', ZYH: 'ZY01', XM: 'Nguyễn "A", B', XB: 'Nam', NL: 40, CYKB: 'Khoa Nội', MZZD: '=1+1', bazt: '2', sfzh: 'SECRET' },
      { BAH: 'BA02', XM: 'Dòng\nmới', MZZD: ' @cmd' },
    ]);
    expect(csv.startsWith('\uFEFFSố bệnh án,Số nội trú,Tên bệnh nhân')).toBe(true);
    expect(csv).toContain('"Nguyễn ""A"", B"');
    expect(csv).toContain("'=1+1");
    expect(csv).toContain("' @cmd");
    expect(csv).toContain('"Dòng\nmới"');
    expect(csv).not.toContain('SECRET');
    expect(csv.endsWith('\r\n')).toBe(true);
  });

  it('trần 500 dòng + recordsRowsOf nhận {rows}/mảng, bỏ phần tử không phải object', () => {
    const many = Array.from({ length: RECORDS_EXPORT_MAX_ROWS + 5 }, (_, i) => ({ BAH: `BA${i}` }));
    // dot-2047: +1 dong bao cat o dau file (khong cat im lang).
    expect(buildRecordsCsv(many).trimEnd().split('\r\n')).toHaveLength(RECORDS_EXPORT_MAX_ROWS + 2);
    expect(recordsRowsOf({ rows: [{ BAH: '1' }, null, 'x', [1]] })).toEqual([{ BAH: '1' }]);
    expect(recordsRowsOf([{ BAH: '2' }])).toEqual([{ BAH: '2' }]);
    expect(recordsRowsOf(null)).toEqual([]);
    expect(buildRecordsCsv([])).toContain('Số bệnh án');
  });

  it('route: GET session-guard + validate lọc + attachment no-store; POST 451 giữ nguyên', () => {
    const src = read('src/app/api/records/export/route.ts');
    const get = src.slice(src.indexOf('export async function GET'));
    expect(get).toContain('getSession(req.cookies.get(SESSION_COOKIE)?.value)');
    expect(get).toContain("{ status: 400 }");
    expect(get).toContain("'Content-Disposition': 'attachment; filename=\"trang-dau-benh-an.csv\"'");
    expect(get).toContain("'Cache-Control': 'no-store'");
    expect(src).toContain('{ status: 451 }');
    expect(findBlocked('mrms-export')?.kind).toBe('HARD-BAN');
    expect(findBlocked('mrms-export')?.unlock).toContain('đã tải được dạng CSV');
  });

  it('trang trang đầu gắn nút tải CSV thật', () => {
    expect(read('src/app/trang-dau-benh-an/page.tsx')).toContain('<ExportButton />');
    const btn = read('src/components/ExportButton.tsx');
    expect(btn).toContain('href="/api/records/export"');
    expect(btn).toContain('Tải CSV danh sách trang đầu bệnh án (tối đa 500 dòng đầu)');
  });
});

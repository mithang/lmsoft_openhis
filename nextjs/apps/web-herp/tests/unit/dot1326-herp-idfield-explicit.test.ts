import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1326 Herp: idField tường minh cho 4 trang detail trước đây dựa
 * fallback `row[idField] ?? row[param]` (HerpViews.tsx:296, idField mặc
 * định 'Id'). List VO không có `Id`: ReceiptMain -> VCrkdjEntity (khóa
 * crkId), OrderInfo -> VCgOrderEntity (khóa orderNo). Thiếu idField thì
 * detail vẫn chạy nhờ fallback nhưng React-key dòng = index và tiêu đề
 * detail rỗng. Test khóa config từng trang + mô phỏng đúng logic
 * HerpViews (detail/title/key) trên row không có Id.
 */

const PAGES = [
  { path: 'src/app/kho/nhap-kho/page.tsx', action: 'ReceiptMain', detailAction: 'ReceiptDetail', key: 'crkId' },
  { path: 'src/app/kho/xuat-kho/page.tsx', action: 'ReceiptMain', detailAction: 'ReceiptDetail', key: 'crkId' },
  { path: 'src/app/kho/xuat-truc-tiep/page.tsx', action: 'ReceiptMain', detailAction: 'ReceiptDetail', key: 'crkId' },
  { path: 'src/app/mua-hang/don-hang/page.tsx', action: 'OrderInfo', detailAction: 'OrderDetailGroup', key: 'orderNo' },
] as const;

function configOf(path: string): { idField?: string; detailParam?: string } {
  const src = readFileSync(join(process.cwd(), path), 'utf8');
  return {
    idField: src.match(/idField:\s*'([^']+)'/)?.[1],
    detailParam: src.match(/detailParam:\s*'([^']+)'/)?.[1],
  };
}

describe('dot1326 idField tường minh 4 trang Herp detail', () => {
  for (const page of PAGES) {
    it(`${page.path}: idField === detailParam === '${page.key}'`, () => {
      const src = readFileSync(join(process.cwd(), page.path), 'utf8');
      expect(src).toContain(`action: '${page.action}'`);
      expect(src).toContain(`detailAction: '${page.detailAction}'`);
      const { idField, detailParam } = configOf(page.path);
      expect(detailParam).toBe(page.key);
      expect(idField).toBe(page.key);
    });
  }

  it('row không có Id: idField tường minh cho detail/title/key thật, mặc định Id thì rỗng/index', () => {
    for (const page of PAGES) {
      const { idField, detailParam } = configOf(page.path);
      const row: Record<string, unknown> = { [page.key]: 'K-42' }; // VO thật: không có Id
      // Logic HerpViews.tsx:136/296/304/454
      const detailValue = (f: string) => String(row[f] ?? row[detailParam!] ?? '');
      const title = (f: string) => `Chi tiết ${String(row[f] ?? '')}`;
      const reactKey = (f: string, i: number) => String(row[f] ?? i);
      // Trước fix (mặc định 'Id'): detail chỉ đúng nhờ fallback, title/key hỏng
      expect(detailValue('Id')).toBe('K-42');
      expect(title('Id')).toBe('Chi tiết ');
      expect(reactKey('Id', 3)).toBe('3');
      // Sau fix: cả ba lấy đúng khóa thật
      expect(detailValue(idField!)).toBe('K-42');
      expect(title(idField!)).toBe('Chi tiết K-42');
      expect(reactKey(idField!, 3)).toBe('K-42');
    }
  });
});

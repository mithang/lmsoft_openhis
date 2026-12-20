import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// dot-1364 (BaseHosp isSynch nhãn giá trị, xếp chồng dot-1351): cột isSynch
// ở 3 trang hạng mục phí hiện mã thô 2/1/0. Ý nghĩa chốt từ code gốc:
// SQL SysChargeItemDmnService.GetPagintionList (cùng công thức ở
// SysMedicineDmnService/CommonLibrayDmnService):
//   case when ybdm IS NULL then '2'
//        when ybdm IS NOT NULL AND LastYBUploadTime IS NOT NULL
//             AND LastYBUploadTime >= LastModifyTime then '1'
//        else '0' end isSynch
// VO SysChargeItemVO.isSynch: "Có đồng bộ BHYT không". Formatter .NET gốc
// (SysChargeItem/Index.cshtml, CommonLibrary, SysMedicine): '0' -> nút
// YibaoUpload active, '1' -> nút disabled, còn lại ('2') -> '' không nút.
// => 2 = chưa có mã BHYT, 1 = đã đồng bộ BHYT, 0 = chưa đồng bộ (chưa tải
// hoặc sửa sau lần tải). dot-1994: formatCellValue tách camelCase
// isSynch -> is_synch nên STATUS_LABELS 'issynch' (@his-next/i18n,
// ngoài scope portal) không khớp — nhãn áp qua knownFlagCellLabel
// local trong BaseCrudClient (render trước formatCellValue)
// cho mọi cột; không đổi payload/form (isSynch hideInForm từ dot-1351).
// Import thẳng source format.ts (package export trỏ dist đã build cũ).
import { formatCellValue } from '../../../../packages/i18n/src/format';
import { knownFlagCellLabel } from '../../src/components/BaseCrudClient';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '../../src/app');
const page = (rel: string) => readFileSync(join(appDir, rel, 'page.tsx'), 'utf8');

const PAGES = [
  'du-lieu-co-ban/danh-muc-thu-phi',
  'du-lieu-co-ban/vat-tu',
  'thanh-toan/hang-muc-phi',
] as const;

describe('dot-1364 isSynch — map giá trị theo SQL/formatter gốc', () => {
  it("2/1/0 ra nhãn chắc chắn, giữ mã kèm nhãn như zt/ghzt", () => {
    expect(knownFlagCellLabel('isSynch', '2')).toBe('2 — Chưa có mã BHYT');
    expect(knownFlagCellLabel('isSynch', '1')).toBe('1 — Đã đồng bộ');
    expect(knownFlagCellLabel('isSynch', '0')).toBe('0 — Chưa đồng bộ');
  });

  it('giá trị số (JSON number) và khóa thường hóa vẫn khớp', () => {
    expect(knownFlagCellLabel('isSynch', 2)).toBe('2 — Chưa có mã BHYT');
    expect(knownFlagCellLabel('isSynch', ' 1 ')).toBe('1 — Đã đồng bộ');
    expect(formatCellValue(1, 'issynch')).toBe('1 — Đã đồng bộ');
    expect(formatCellValue(0, 'ISSYNCH')).toBe('0 — Chưa đồng bộ');
  });

  it('giá trị ngoài map giữ nguyên mã thô, rỗng ra gạch ngang (không bịa nhãn)', () => {
    expect(knownFlagCellLabel('isSynch', '3')).toBeUndefined();
    expect(knownFlagCellLabel('isSynch', '')).toBeUndefined();
    expect(formatCellValue('3', 'isSynch')).toBe('3');
    expect(formatCellValue('', 'isSynch')).toBe('—');
    expect(formatCellValue(null, 'isSynch')).toBe('—');
    expect(formatCellValue(undefined, 'isSynch')).toBe('—');
  });

  it('không rò nhãn sang cột khác có cùng giá trị 2/1/0', () => {
    expect(formatCellValue('2', 'mzzybz')).toBe('2');
    expect(formatCellValue('1', 'ybbz')).toBe('1');
    expect(formatCellValue('1', 'zt')).toBe('1 — Đang dùng');
  });
});

describe('dot-1364 isSynch — wiring 3 trang hạng mục phí', () => {
  it.each(PAGES)('%s khai isSynch hideInForm, nhãn Trạng thái đồng bộ BHYT', (rel) => {
    const src = page(rel);
    expect(src).toContain("{ name: 'isSynch', label: 'Trạng thái đồng bộ BHYT', hideInForm: true }");
    // đúng 1 khai báo isSynch/trang, không options/form mới
    expect(src.match(/name: 'isSynch'/g)).toHaveLength(1);
  });

  it('BaseCrudClient render cột qua knownFlagCellLabel + formatCellValue(row[c.key], c.key)', () => {
    const crud = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '../../src/components/BaseCrudClient.tsx'),
      'utf8',
    );
    expect(crud).toContain('knownFlagCellLabel(c.key, row[c.key], row)');
    expect(crud).toContain('formatCellValue(row[c.key], c.key)');
  });
});

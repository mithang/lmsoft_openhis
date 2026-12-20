import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpClearOptionsError } from '@/lib/herp-actions';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';
import { herpDateInputValue } from '@/lib/herp-date';

/**
 * dot-1777 (xếp chồng dot-1769): residual optionsError các đường
 * nạp select khác — trước đây chỉ refresh kiểm kê (dot-1769) tự
 * xóa câu lỗi cũ khi nạp lại thành công; nạp đầu/phụ thuộc
 * (đổi kho/form)/reload-all sau ghi-xóa panel khác thành công
 * vẫn để "Không tải được danh sách …" hiện mãi dù option đã
 * tươi. Nay cả 4 đường gỡ đúng nhãn vừa thành công qua
 * herpClearOptionsError, giữ lỗi field chưa nạp lại. Không đụng
 * productCode dot-1310, kho/tra-ve DeliveryOfReturn, Shell,
 * HO71; payload/id exact không case-fold. Fix-forward verify
 * dot-1769: (1) chính residual optionsError trên gồm thông báo
 * đa-field; (2) pin sentinel DateTime.MinValue 0001-01-01 -> ''
 * của herpDateInputValue (năm <1000, Date.UTC map 0-99).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const views = read('src/components/HerpViews.tsx');
const msg = (labels: string) =>
  `Không tải được danh sách ${labels} từ hệ thống gốc, vui lòng thử lại sau`;

describe('dot-1777 Herp residual optionsError tự xóa khi nạp lại thành công', () => {
  it('gỡ đúng nhãn thành công: một nhãn, đầu/giữa/cuối câu, hết nhãn thì rỗng', () => {
    expect(herpClearOptionsError(msg('Ngày kiểm kê'), ['Ngày kiểm kê'])).toBe('');
    expect(herpClearOptionsError(msg('Ngày kiểm kê, Kho'), ['Ngày kiểm kê']))
      .toBe(msg('Kho'));
    expect(herpClearOptionsError(msg('Kho, Ngày kiểm kê, Mốc kết chuyển'), ['Ngày kiểm kê']))
      .toBe(msg('Kho, Mốc kết chuyển'));
    expect(herpClearOptionsError(msg('Kho, Ngày kiểm kê'), ['Ngày kiểm kê']))
      .toBe(msg('Kho'));
    expect(herpClearOptionsError(msg('Kho, Ngày kiểm kê'), ['Kho', 'Ngày kiểm kê']))
      .toBe('');
    // Nhãn trùng search/form: mỗi lần thành công gỡ một lần xuất hiện.
    expect(herpClearOptionsError(msg('Chủ thể, Chủ thể'), ['Chủ thể']))
      .toBe(msg('Chủ thể'));
    expect(herpClearOptionsError(msg('Chủ thể, Chủ thể'), ['Chủ thể', 'Chủ thể']))
      .toBe('');
  });

  it('không xóa oan: nhãn con, nhãn chứa dấu phẩy, câu lạ/rỗng giữ nguyên', () => {
    // "Kho" không được xóa "Kho dược".
    expect(herpClearOptionsError(msg('Kho dược, Ngày kiểm kê'), ['Kho']))
      .toBe(msg('Kho dược, Ngày kiểm kê'));
    expect(herpClearOptionsError(msg('Ngày kiểm kê, Kho dược'), ['Kho']))
      .toBe(msg('Ngày kiểm kê, Kho dược'));
    // Nhãn thật chứa ", " khớp nguyên văn, không cắt vụn.
    expect(herpClearOptionsError(msg('Kiểu mẫu, quy cách, Kho'), ['Kiểu mẫu, quy cách']))
      .toBe(msg('Kho'));
    expect(herpClearOptionsError(msg('Kho, Kiểu mẫu, quy cách'), ['Kiểu mẫu, quy cách']))
      .toBe(msg('Kho'));
    // Câu không đúng mẫu (lỗi khác) và rỗng: giữ nguyên.
    expect(herpClearOptionsError('Không tải được danh sách X, vui lòng đóng form và thử lại', ['X']))
      .toBe('Không tải được danh sách X, vui lòng đóng form và thử lại');
    expect(herpClearOptionsError('', ['Kho'])).toBe('');
    expect(herpClearOptionsError(msg('Kho'), [])).toBe(msg('Kho'));
    expect(herpClearOptionsError(msg('Kho'), [''])).toBe(msg('Kho'));
  });

  it('pin verify dot-1769: sentinel 0001-01-01 (MinValue) -> rỗng cho câu bắt buộc', () => {
    expect(herpDateInputValue('0001-01-01 00:00:00')).toBe('');
    expect(herpDateInputValue('0001-01-01')).toBe('');
    // Ngày thật quanh mốc hiện tại không bị ảnh hưởng.
    expect(herpDateInputValue('2026-12-20 00:00:00')).toBe('2026-12-20');
  });

  it('wiring 4 đường nạp + pin cũ dot-1431/1769 + exact13', () => {
    // Helper dùng ở reload-all + nạp đầu + dependent (3) và
    // refresh đa-nhãn (1); khai báo succeededLabels 3 đường.
    expect(views.match(/herpClearOptionsError\(prev, succeededLabels\)/g))
      .toHaveLength(3);
    expect(views).toContain('herpClearOptionsError(prev, [refreshField.label])');
    // dot-1809: reload-all chuyển sang entry kèm seq nên khai
    // báo string[] còn 2 (nạp đầu + dependent), entry đúng 1.
    expect(views.match(/const succeededLabels: string\[\] = \[\];/g)).toHaveLength(2);
    expect(views.match(/const succeededLabelEntries: HerpOptionsLabelEntry\[\] = \[\];/g)).toHaveLength(1);
    expect(views).toContain('label: f.label, optionsKey: f.optionsKey, seq: r.value.seq,');
    expect(views).toContain('succeededLabels.push(fields[i].label);');
    expect(views).toContain('succeededLabels.push(r.value.field.label);');
    // Câu lỗi khi nạp hỏng giữ nguyên văn (pin dot-1431) ở cả
    // 3 đường failedLabels; pin refresh dot-1769 còn nguyên.
    expect(views.match(
      /Không tải được danh sách \$\{failedLabels\.join\(', '\)\} từ hệ thống gốc, vui lòng thử lại sau/g,
    )).toHaveLength(3);
    expect(views).toContain('setOptionsError((prev) => (prev');
    expect(views).toContain('refreshField.label} từ hệ thống gốc, vui lòng thử lại sau`');
    // Payload/id gửi đi giữ exact, không case-fold.
    expect(views).toContain("row ? fmt(row[src] ?? '') : ''");
    expect(views).toContain("setEditingId(String(r[idField] ?? ''));");
    // dot-1311 literal khóa + dot-1686 exact 13 nguyên.
    expect(views).toContain('visibleWhenEmptyField?: string');
    expect(views).toContain("crkmxId: 'ID chi tiết', fph: 'Số hóa đơn'");
    expect(herpFallbackColumnKeys([{
      name: 'n', a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1,
      i: 1, j: 1, fph: 'HD', parentId: 'p',
      OrganizeId: 'o', entityJson: '{}', isLeaf: true,
    }])).toEqual([
      'name', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j',
      'fph', 'parentId',
    ]);
  });
});

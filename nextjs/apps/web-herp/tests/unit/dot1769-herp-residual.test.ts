import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpDateInputValue } from '@/lib/herp-date';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1769 (xếp chồng dot-1761): bấm Sửa giấy phép, ô date
 * qxrq/sxrq hiện trống dù dòng có ngày — Herp.API serialize
 * DateTime "yyyy-MM-dd HH:mm:ss" (ApiControllerBase
 * DateFormatString), prefill nguyên văn vào input type=date là
 * giá trị không hợp lệ, trình duyệt hiện trống trong khi state
 * giữ chuỗi datetime ma; người dùng nhập lại có thể đổi ngày
 * gốc. Gốc Licence/Form cắt data.qxrq.substring(0,10) khi nạp
 * sửa. Nay prefill ô date (form chính + chi tiết) qua
 * herpDateInputValue cắt đúng phần ngày. Không đụng
 * productCode dot-1310, kho/tra-ve DeliveryOfReturn, Shell nav
 * het-han, HO71; payload/id exact không case-fold.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');
const views = read('src/components/HerpViews.tsx');
const page = read('src/app/nha-cung-cap/giay-phep/page.tsx');

describe('dot-1769 Herp residual prefill ô date giấy phép', () => {
  it('datetime API -> yyyy-mm-dd, date thuần giữ nguyên, dd/MM/yyyy gốc đổi đúng', () => {
    expect(herpDateInputValue('2026-12-20 00:00:00')).toBe('2026-12-20');
    expect(herpDateInputValue('2027-12-20 23:59:59')).toBe('2027-12-20');
    expect(herpDateInputValue('2026-12-20T00:00:00')).toBe('2026-12-20');
    expect(herpDateInputValue('2026-12-20')).toBe('2026-12-20');
    expect(herpDateInputValue(' 2026-02-28 10:11:12 ')).toBe('2026-02-28');
    expect(herpDateInputValue('20/12/2026')).toBe('2026-12-20');
    expect(herpDateInputValue('29/02/2028')).toBe('2028-02-29');
  });

  it('rỗng/null/kiểu lạ/ngày lịch không tồn tại -> rỗng thật, không chuỗi ma', () => {
    for (const v of [
      '', '  ', null, undefined, 20261220, true, {}, [],
      '2026-02-30 00:00:00', '2026-13-01', '31/04/2026',
      '2026/12/20', '20-12-2026', '2026-12-20abc', '—',
    ]) {
      expect(herpDateInputValue(v)).toBe('');
    }
  });

  it('wiring: prefill chính + chi tiết qua helper, giấy phép khai date qxrq/sxrq; exact13', () => {
    expect(views).toContain(
      "import { herpDateInputValue } from '@/lib/herp-date';",
    );
    expect(
      views.match(
        /if \(fld\.type === 'date'\) f\[fld\.name\] = herpDateInputValue\(f\[fld\.name\]\);/g,
      ),
    ).toHaveLength(2);
    // Dòng prefill cũ bị pin dot-1636/1755 giữ nguyên văn.
    expect(views).toContain(
      "f[fld.name] = fmt(herpFallbackCellValue(r, fld.name) ?? '')",
    );
    expect(views).toContain(
      "f[fld.name] = String(herpFallbackCellValue(r, fld.name) ?? '');",
    );
    expect(page).toContain(
      "{ name: 'qxrq', label: 'Ngày hiệu lực', type: 'date', required: true, defaultValue: qxrqDefault }",
    );
    expect(page).toContain(
      "{ name: 'sxrq', label: 'Ngày hết hiệu lực', type: 'date', required: true, defaultValue: sxrqDefault }",
    );
    // Provenance gốc: API serialize datetime có giờ, Form gốc
    // cắt 10 ký tự đầu khi nạp sửa.
    const api = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/ApiControllerBase.cs',
    );
    expect(api).toContain(
      'new JsonSerializerSettings { DateFormatString = "yyyy-MM-dd HH:mm:ss" }',
    );
    const form = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/LicenceManage/Views/Licence/Form.cshtml',
    );
    expect(form).toContain('$("#qxrq").val(data.qxrq.substring(0,10));');
    expect(form).toContain('$("#sxrq").val(data.sxrq.substring(0,10));');
    // Fix-forward verify dot-1761 residual 3: refresh pdId nạp
    // thành công xóa optionsError cũ của đúng field đó.
    expect(views).toContain('setOptionsError((prev) => (prev');
    expect(views).toContain('refreshField.label} từ hệ thống gốc, vui lòng thử lại sau`');
    // Payload/id gửi đi giữ exact như cũ, không case-fold.
    expect(views).toContain("row ? fmt(row[src] ?? '') : ''");
    expect(views).toContain('setEditingId(String(r[idField] ?? \'\'));');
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

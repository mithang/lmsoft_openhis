import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1986 — đóng offender web-pds trong verify15 (web-sett vitest
 * cross-portal dot-258/261/262/303/334): nhãn hiển thị 'Pinyin' /
 * 'Chữ đầu pinyin' đổi sang 'Mã phiên âm' / 'Chữ đầu phiên âm' đúng
 * nghĩa trường py và đúng convention portal khác (web-base-web,
 * web-sso 'Mã phiên âm'); placeholder 'Mã thuốc/Pinyin/Tên' và
 * 'Pinyin/Tên thuốc' đổi 'Phiên âm'; note xuat-kho bỏ identifier gốc
 * DirectDeliveryBatch, note phat-thuoc-noi-tru bỏ mã trường thô trong
 * ngoặc; cột trạng thái kết nối trang chủ đổi property endpoint ->
 * nguon (giá trị hiển thị giữ nguyên). Khóa dữ liệu (key py, param
 * inputCode/srm, placeholder JSON) không đổi.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1986 PDS nhãn phiên âm + bỏ identifier/mã thô hiển thị', () => {
  it('header py là Mã phiên âm ở 6 file, không còn header Pinyin', () => {
    for (const rel of [
      'src/app/chung-tu-nhap-xuat/page.tsx',
      'src/app/kiem-ke/page.tsx',
      'src/app/page.tsx',
      'src/app/thuoc-qua-han/page.tsx',
      'src/app/ton-kho/page.tsx',
      'src/components/DrugUsageDictionary.tsx',
    ]) {
      const src = readApp(rel);
      expect(src, rel).toContain("header: 'Mã phiên âm'");
      expect(src, rel).not.toContain("header: 'Pinyin'");
    }
  });

  it('nhãn/placeholder chữ đầu phiên âm, không còn pinyin hiển thị', () => {
    const cases: Array<[string, string]> = [
      ['src/app/danh-muc-he-thong/page.tsx', "{ name: 'py', label: 'Chữ đầu phiên âm', required: true }"],
      ['src/app/danh-muc-he-thong/page.tsx', "searchPlaceholder: 'Tên/Mã/Chữ đầu phiên âm'"],
      ['src/app/kho-duoc/page.tsx', "{ key: 'py', header: 'Chữ đầu phiên âm' }"],
      ['src/app/kho-duoc/page.tsx', "searchPlaceholder: 'Tên/Mã/Chữ đầu phiên âm'"],
      ['src/components/MedicineDetail.tsx', "{field('Chữ đầu phiên âm', row.py, 'medicine-detail-py')}"],
      ['src/components/PharmacyDeptSearch.tsx', 'placeholder="Tên / mã / chữ đầu phiên âm thuốc, ví dụ: Hong hoa"'],
      ['src/components/StockSearch.tsx', 'Từ khóa (tên / mã / chữ đầu phiên âm)'],
      ['src/components/DrugUsageDictionary.tsx', 'Từ khóa (tên / mã / chữ đầu phiên âm)'],
      ['src/app/duyet-gia/page.tsx', "searchPlaceholder: 'Mã thuốc/Phiên âm/Tên', searchParam: 'inputCode'"],
      ['src/app/kiem-ke/page.tsx', "searchPlaceholder: 'Phiên âm/Tên thuốc', searchParam: 'srm'"],
    ];
    for (const [rel, lit] of cases) {
      expect(readApp(rel), rel).toContain(lit);
    }
    for (const rel of [
      'src/app/danh-muc-he-thong/page.tsx',
      'src/app/kho-duoc/page.tsx',
      'src/components/MedicineDetail.tsx',
      'src/components/PharmacyDeptSearch.tsx',
      'src/components/StockSearch.tsx',
      'src/components/DrugUsageDictionary.tsx',
    ]) {
      expect(readApp(rel), rel).not.toMatch(/chữ đầu pinyin/i);
    }
    expect(readApp('src/app/duyet-gia/page.tsx')).not.toContain("'Mã thuốc/Pinyin/Tên'");
    expect(readApp('src/app/kiem-ke/page.tsx')).not.toContain("'Pinyin/Tên thuốc'");
  });

  it('note xuat-kho/phat-thuoc-noi-tru không còn identifier/mã thô', () => {
    const xk = readApp('src/app/xuat-kho/page.tsx');
    expect(xk).toContain(
      "note: 'Chọn nhà thuốc đích để xem thuốc xuất trực tiếp từ kho hiện tại (trang gốc bắt buộc chọn đích trước khi tra).'",
    );
    expect(xk).not.toContain('(gốc DirectDeliveryBatch');
    const pt = readApp('src/app/phat-thuoc-noi-tru/page.tsx');
    expect(pt).toContain(
      "note: 'Bản 2021: mỗi dòng chi tiết phải kèm số đơn xin trả thuốc, số lượng trả và hệ số quy đổi.'",
    );
    expect(pt).toContain(
      "note: 'Bản gốc mặc định 2019: chi tiết trả kèm số nội trú, số lượng trả và hệ số quy đổi, không kèm số đơn xin trả thuốc riêng như bản 2021; sau khi trả, hệ thống đồng bộ phí theo số nội trú.'",
    );
    expect(pt).not.toContain('(zytyapplyno)');
    expect(pt).not.toContain('(zyh)');
    // Placeholder JSON chức năng giữ nguyên khóa gửi API.
    expect(pt).toContain('"zytyapplyno":"..."');
  });

  it('trang chủ cột Điểm cuối API dùng property nguon', () => {
    const home = readApp('src/app/page.tsx');
    expect(home).toContain('{ name: string; nguon: string; status: string; detail: string; unlock: string }');
    expect(home).toContain("{ key: 'nguon', header: 'Điểm cuối API', render: (r) => r.nguon }");
    expect(home).not.toContain('r.endpoint');
  });
});

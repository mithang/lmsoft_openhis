import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1347 (raw-headers-scan-other-portals.md §2.3/5.7, nửa raw phụ PDS):
 * note/label hiển thị ở duyet-gia/kiem-ke/mua-thuoc/ton-kho bỏ tên
 * field/method/JSON kỹ thuật, viết lại tiếng Việt nghiệp vụ.
 * Không đổi logic/form field name/payload/API: name/type/placeholder/
 * endpoint giữ nguyên (placeholder JSON là ví dụ định dạng nhập, giữ).
 * ypId hiển thị thuộc dot-1119-labels-vi, không duplicate ở đây.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const PAGES = [
  'src/app/duyet-gia/page.tsx',
  'src/app/kiem-ke/page.tsx',
  'src/app/mua-thuoc/page.tsx',
  'src/app/ton-kho/page.tsx',
];

/** Mọi literal note/label hiển thị trong trang. */
const displayedNotesLabels = (src: string) =>
  [...src.matchAll(/(?:note|label): '([^']*)'/g)].map((m) => m[1]);

const RAW_TOKENS = [
  'operationType',
  'pdId',
  'pdsj',
  'entity',
  'detailList',
  'keyValue',
  'kcsl',
  'kykc',
  'slStr',
  'JSON',
  'DrugStockSearch',
];

describe('dot-1347 PDS note kỹ thuật Việt hóa', () => {
  it('note/label 4 trang đích không còn chuỗi kỹ thuật thô', () => {
    for (const page of PAGES) {
      const texts = displayedNotesLabels(read(page));
      expect(texts.length, page).toBeGreaterThan(0);
      for (const text of texts) {
        for (const token of RAW_TOKENS) {
          expect(text, `${page}: "${text}"`).not.toContain(token);
        }
      }
    }
  });

  it('note/label mới là tiếng Việt nghiệp vụ rõ nghĩa', () => {
    expect(read(PAGES[0])).toContain(
      "note: 'Giữ loại thao tác 4 để thực thi duyệt như quy trình gốc.'",
    );
    const kiemKe = read(PAGES[1]);
    expect(kiemKe).toContain(
      // dot-1588: panel danh sách lọc theo đợt kiểm kê (pdId), không còn filter kho chết.
      "note: 'Chọn đợt kiểm kê rồi tìm; danh sách lọc theo đợt, trạng thái thuốc và hiển thị tồn kho.'",
    );
    expect(kiemKe).toContain("label: 'Kết quả kiểm kê'");
    const muaThuoc = read(PAGES[2]);
    expect(muaThuoc).toContain(
      "note: 'Nhập thông tin đơn mua và chi tiết thuốc mua; để trống khóa đơn khi tạo mới, chỉ nhập khi sửa đơn đã có.'",
    );
    expect(muaThuoc).toContain("label: 'Thông tin đơn mua'");
    expect(muaThuoc).toContain("label: 'Chi tiết thuốc mua'");
    const tonKho = read(PAGES[3]);
    expect(tonKho).toContain(
      "note: 'Tồn tổng hợp theo thuốc/kho: số lượng tồn, số khả dụng và tồn quy đổi; không hiển thị lô/hạn dùng từng dòng.'",
    );
    // Đoạn giới thiệu hiển thị không còn tên method/API kỹ thuật.
    expect(tonKho).not.toContain('bọc DrugStockSearch gốc');
    expect(tonKho).toContain(
      'Tồn kho thuốc toàn viện, tổng hợp theo thuốc và kho (không hiển thị lô/hạn dùng từng dòng).',
    );
  });

  it('form field name/type/placeholder/endpoint giữ nguyên (không đổi payload/API)', () => {
    const duyetGia = read(PAGES[0]);
    // dot-2154: needle cập nhật theo dot-2095 — operationType là int
    // trong DTO PDS.API (DrugStorageController) nên field thêm
    // step: '1' (chặn lẻ/vượt int32 tại client, chặt hơn đúng spec);
    // name/type/required/defaultValue/payload giữ nguyên.
    expect(duyetGia).toContain(
      "{ name: 'operationType', label: 'Loại thao tác', type: 'number', step: '1', required: true, defaultValue: '4' }",
    );
    expect(duyetGia).toContain("endpoint: '/api/DrugStorage/MedicineAdjustPriceApproval'");
    const kiemKe = read(PAGES[1]);
    expect(kiemKe).toContain(
      `{ name: 'resultObjArr', label: 'Kết quả kiểm kê', type: 'json', required: true, placeholder: '[{"ypCode":"...","pdsl":0}]' }`,
    );
    expect(kiemKe).toContain("{ name: 'pdId', label: 'Mã đợt kiểm kê', required: true }");
    const muaThuoc = read(PAGES[2]);
    expect(muaThuoc).toContain(
      `{ name: 'entity', label: 'Thông tin đơn mua', type: 'json', required: true, placeholder: '{"gysCode":"...","ddbh":"..."}' }`,
    );
    expect(muaThuoc).toContain(
      `{ name: 'detailList', label: 'Chi tiết thuốc mua', type: 'json', required: true, placeholder: '[{"ypCode":"...","sl":1}]' }`,
    );
    expect(muaThuoc).toContain("{ name: 'keyValue', label: 'Khóa đơn khi sửa' }");
    expect(muaThuoc).toContain("endpoint: '/api/Purchase/SubmitPurchase'");
    const tonKho = read(PAGES[3]);
    expect(tonKho).toContain("{ key: 'kcsl', header: 'Tồn', align: 'right' }");
    expect(tonKho).toContain("{ key: 'kykc', header: 'Khả dụng', align: 'right' }");
    expect(tonKho).toContain("{ key: 'slStr', header: 'Tồn quy đổi', align: 'right' }");
  });
});

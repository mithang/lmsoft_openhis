import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1349 (tranche 2 của dot-1347): note/label/confirmText hiển thị ở
 * cap-phat-khoa/linh-thuoc/nhap-kho/phat-thuoc-noi-tru/tra-kho/
 * tra-nha-cung-cap/xuat-kho bỏ tên DTO/field/JSON kỹ thuật
 * (djInfoDTO/DjInfoDTO/slmxList/crkdj/crkdjmx/tyParams/ypCodes/entity),
 * viết lại tiếng Việt nghiệp vụ.
 * Không đổi logic/form field name/type/placeholder/payload/endpoint
 * (placeholder JSON là ví dụ định dạng nhập, giữ nguyên).
 * dot-1464: kỳ vọng placeholder tyParams của ExecuteReturnDrugV2 cập nhật
 * theo contract 2021 mà dot-1435 đã sửa ở runtime (applyNo/ypmc/sl/zhyz/
 * zytyapplyno/zsm/sfcl theo tyParam + HospitalizatiionReturnMedicineV2:
 * sl/zhyz>0, zytyapplyno bắt buộc; process V2 dùng applyNo/yzId/zxId/
 * ypCode/ypmc/ph/pc/sl/zhyz) — placeholder cũ thiếu các trường bắt buộc
 * đó và thừa yfbmCode trong từng dòng (yfbmCode là field riêng của panel).
 * Assert giữ nguyên văn đầy đủ, kèm placeholder bản 2019 (zyh thay
 * zytyapplyno) để phân biệt hai contract.
 * ypId hiển thị thuộc dot-1119-labels-vi, không duplicate ở đây.
 * 'API gốc' chung chung không kèm tên method/field giữ nguyên theo scan.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const PAGES = [
  'src/app/cap-phat-khoa/page.tsx',
  'src/app/linh-thuoc/page.tsx',
  'src/app/nhap-kho/page.tsx',
  'src/app/phat-thuoc-noi-tru/page.tsx',
  'src/app/tra-kho/page.tsx',
  'src/app/tra-nha-cung-cap/page.tsx',
  'src/app/xuat-kho/page.tsx',
];

const RAW_TOKENS = [
  'djInfoDTO',
  'DjInfoDTO',
  'slmxList',
  'crkdj',
  'crkdjmx',
  'tyParams',
  'ypCodes',
  'entity',
  'keyValue',
  'JSON',
  'DTO',
];

/** Mọi literal note/label/confirmText hiển thị trong trang. */
const displayedTexts = (src: string) =>
  [...src.matchAll(/(?:note|label|confirmText): '([^']*)'/g)].map((m) => m[1]);

describe('dot-1349 PDS note kỹ thuật Việt hóa tranche 2', () => {
  it('note/label/confirmText 7 trang đích không còn chuỗi kỹ thuật thô', () => {
    for (const page of PAGES) {
      const texts = displayedTexts(read(page));
      expect(texts.length, page).toBeGreaterThan(0);
      for (const text of texts) {
        for (const token of RAW_TOKENS) {
          expect(text, `${page}: "${text}"`).not.toContain(token);
        }
      }
    }
    // Đoạn giới thiệu nhập-kho không còn 'entity gốc'.
    expect(read(PAGES[2])).not.toContain('entity gốc');
    expect(read(PAGES[2])).toContain(
      'Chứng từ nhập/xuất thật từ API gốc. Nhập kho ghi tồn theo quy trình gốc.',
    );
  });

  it('toàn web-pds: note/label/confirmText không còn DTO/JSON/entity/keyValue thô', () => {
    const appDir = join(process.cwd(), 'src/app');
    const pageFiles = readdirSync(appDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => `src/app/${d.name}/page.tsx`);
    expect(pageFiles.length).toBeGreaterThan(10);
    for (const page of pageFiles) {
      let src: string;
      try {
        src = read(page);
      } catch {
        continue;
      }
      for (const text of displayedTexts(src)) {
        for (const token of ['DTO', 'JSON', 'entity', 'keyValue']) {
          expect(text, `${page}: "${text}"`).not.toContain(token);
        }
      }
    }
  });

  it('text mới là tiếng Việt nghiệp vụ rõ nghĩa', () => {
    expect(read(PAGES[0])).toContain(
      "confirmText: 'Ghi cấp phát cho khoa theo chứng từ này?'",
    );
    expect(read(PAGES[1])).toContain("label: 'Chi tiết thuốc lĩnh'");
    const nhapKho = read(PAGES[2]);
    expect(nhapKho).toContain(
      "note: 'Nhập đầu phiếu và chi tiết thuốc nhập; hệ thống kiểm tra và ghi tồn như quy trình gốc.'",
    );
    expect(nhapKho).toContain(
      "confirmText: 'Ghi nhập kho theo chứng từ này?'",
    );
    expect(read(PAGES[3])).toContain("label: 'Chi tiết thuốc trả'");
    for (const page of [PAGES[0], PAGES[2], PAGES[4], PAGES[5], PAGES[6]]) {
      expect(read(page), page).toContain("label: 'Thông tin chứng từ'");
    }
    for (const page of [PAGES[2], PAGES[6]]) {
      expect(read(page), page).toContain("label: 'Thông tin đầu phiếu'");
      expect(read(page), page).toContain("label: 'Chi tiết thuốc'");
    }
    const xuatKho = read(PAGES[6]);
    expect(xuatKho).toContain("label: 'Mã thuốc (cách nhau dấu phẩy)'");
    expect(xuatKho).toContain(
      "confirmText: 'Ghi xuất trực tiếp theo chứng từ này?'",
    );
  });

  it('form field name/type/placeholder/endpoint giữ nguyên (không đổi payload/API)', () => {
    expect(read(PAGES[0])).toContain(
      `{ name: 'djInfoDTO', label: 'Thông tin chứng từ', type: 'json', required: true, placeholder: '{"djh":"...","djlx":2,`,
    );
    expect(read(PAGES[0])).toContain(
      "endpoint: '/api/OutOrInStored/SubmitDeliveryToDepartment'",
    );
    expect(read(PAGES[1])).toContain(
      `{ name: 'slmxList', label: 'Chi tiết thuốc lĩnh', type: 'json', required: true, placeholder: '[{"ypCode":"...","slsl":1,"bbmzhyz":1}]' }`,
    );
    expect(read(PAGES[1])).toContain(
      "endpoint: '/api/Pharmacy/SubmitRequisition'",
    );
    const nhapKho = read(PAGES[2]);
    expect(nhapKho).toContain(
      `{ name: 'crkdj', label: 'Thông tin đầu phiếu', type: 'json', required: true, placeholder: '{"Pdh":"...","Rkbm":"00000020","Crkfsdm":"...","gysCode":"..."}' }`,
    );
    expect(nhapKho).toContain("{ name: 'crkdjmx', label: 'Chi tiết thuốc', type: 'json', required: true,");
    expect(nhapKho).toContain("{ name: 'djInfoDTO', label: 'Thông tin chứng từ', type: 'json', required: true,");
    expect(nhapKho).toContain("endpoint: '/api/DrugStorage/SaveInStorageInfo'");
    expect(nhapKho).toContain("endpoint: '/api/OutOrInStored/SubmitInStorage'");
    // dot-1464: placeholder V2 đúng contract 2021 (dot-1435), nguyên văn.
    expect(read(PAGES[3])).toContain(
      `{ name: 'tyParams', label: 'Chi tiết thuốc trả', type: 'json', required: true, placeholder: '[{"applyNo":"...","yzId":"...","zxId":"...","ypCode":"...","ypmc":"...","ph":"...","pc":"...","sl":1,"zhyz":1,"zytyapplyno":"...","zsm":"","sfcl":2}]' }`,
    );
    expect(read(PAGES[3])).toContain(
      "endpoint: '/api/HospitalizationPharmacy/ExecuteReturnDrugV2'",
    );
    // Bản 2019 (V1) phân biệt bằng zyh thay zytyapplyno, không trộn contract.
    expect(read(PAGES[3])).toContain(
      `{ name: 'tyParams', label: 'Chi tiết thuốc trả', type: 'json', required: true, placeholder: '[{"applyNo":"...","yzId":"...","zxId":"...","ypCode":"...","ypmc":"...","ph":"...","pc":"...","sl":1,"zhyz":1,"zyh":"...","zsm":"","sfcl":2}]' }`,
    );
    expect(read(PAGES[3])).toContain(
      "endpoint: '/api/HospitalizationPharmacy/ExecuteReturnDrug',",
    );
    expect(read(PAGES[4])).toContain(
      "endpoint: '/api/OutOrInStored/SubmitReturnInward'",
    );
    expect(read(PAGES[5])).toContain(
      "endpoint: '/api/OutOrInStored/SubmitReturnInwardToGys'",
    );
    const xuatKho = read(PAGES[6]);
    expect(xuatKho).toContain("{ name: 'crkdj', label: 'Thông tin đầu phiếu', type: 'json', required: true,");
    expect(xuatKho).toContain("{ name: 'crkdjmx', label: 'Chi tiết thuốc', type: 'json', required: true,");
    expect(xuatKho).toContain(
      "{ name: 'ypCodes', label: 'Mã thuốc (cách nhau dấu phẩy)', required: true }",
    );
    expect(xuatKho).toContain("{ name: 'djInfoDTO', label: 'Thông tin chứng từ', type: 'json', required: true,");
    expect(xuatKho).toContain("endpoint: '/api/DrugStorage/SaveOutStorageInfo'");
    expect(xuatKho).toContain(
      "endpoint: '/api/OutOrInStored/SubmitDeliveryDirect'",
    );
  });
});

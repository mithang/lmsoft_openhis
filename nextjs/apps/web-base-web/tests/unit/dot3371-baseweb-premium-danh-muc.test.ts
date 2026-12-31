import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3371 slice 3/6 vòng 5 web-base-web: premium ocean cho
 * danh-muc-thuoc / danh-muc-thu-phi / phuc-hoi / cau-hinh-toan-cuc.
 * Khóa: 7/7 trang dùng hero gradient ocean dùng chung (phục hồi +
 * cấu hình bỏ header nội tuyến cũ), mọi mục nội dung bọc thẻ trắng
 * ocean (kể cả mục quản trị + tỉ lệ BHYT từng để trần), dải hướng dẫn
 * nhanh 3 bước + gợi ý bảng trống/lỗi tải tiếng Việt có dấu, hết
 * teal/amber/slate trong phạm vi, không đổi logic/API/action/testid.
 * Không sửa globals.css/Shell/docs/quan-tri/ung-dung.
 */
const read = (p: string) => readFileSync(p, 'utf8');
const strip = read('src/app/danh-muc-thuoc/PremiumGuideStrip.tsx');
const drugList = read('src/app/danh-muc-thuoc/page.tsx');
const drugDetail = read('src/app/danh-muc-thuoc/[ypCode]/page.tsx');
const feeList = read('src/app/danh-muc-thu-phi/page.tsx');
const feeDetail = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
const rehabItem = read('src/app/phuc-hoi/khoan-thu/page.tsx');
const rehabClass = read('src/app/phuc-hoi/phan-loai-phi/page.tsx');
const globalConfig = read('src/app/cau-hinh-toan-cuc/page.tsx');
const allPages = [drugList, drugDetail, feeList, feeDetail, rehabItem, rehabClass, globalConfig];

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? tsxFiles(p) : p.endsWith('.tsx') ? [p] : [];
  });
}

describe('dot-3371 dải hướng dẫn nhanh mẫu 3 (cập nhật vòng 38 S4)', () => {
  it('nền trắng vạch trái #003087, bước đánh số xanh phẳng, gợi ý trong khung trắng', () => {
    expect(strip).toContain('Cách dùng nhanh');
    expect(strip).toContain('rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white p-4 shadow-none');
    expect(strip).not.toContain('gradient');
    expect(strip).not.toContain('var(--his-ocean-');
    expect(strip).toContain('flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#003087] text-sm font-bold text-white');
    expect(strip).toContain('text-sm leading-relaxed text-[#212b32]');
    expect(strip).toContain('role="note"');
    expect(strip).toContain('sm:grid-cols-3');
    expect(strip).toContain('min-w-0');
  });

  it('7/7 trang có hero + thẻ + dải hướng dẫn, gợi ý nhắc bảng trống và Thử lại', () => {
    for (const page of allPages) {
      expect(page).toContain('<PremiumCatalogHero');
      expect(page).toContain('<PremiumCatalogCard');
      expect(page).toContain('<PremiumGuideStrip');
      expect(page).toContain('emptyHint=');
    }
    for (const page of [drugList, feeList, rehabItem, rehabClass, globalConfig]) {
      expect(page).toContain('bảng trống');
      expect(page).toContain('Thử lại');
    }
    for (const page of [drugDetail, feeDetail]) {
      expect(page).toContain('không tìm thấy trang');
      expect(page).toContain('dấu gạch ngang là dữ liệu gốc chưa có');
    }
  });
});

describe('dot-3371 danh mục thuốc + thu phí: mục quản trị vào thẻ trắng', () => {
  it('thuốc: thẻ danh sách + thẻ quản trị, giữ nguyên API/action/trạng thái rỗng', () => {
    expect(drugList).toContain('<PremiumCatalogCard label="Danh sách thuốc">');
    expect(drugList).toContain('<PremiumCatalogCard label="Quản trị danh mục thuốc">');
    expect(drugList).toContain('apiPath="/api/danh-muc/thuoc"');
    expect(drugList).toContain("listAction: 'SysMedicine_GetGridJson'");
    expect(drugList).toContain('emptyTitle="Không tìm thấy thuốc nào"');
    expect(drugList).toContain('Tìm theo tên hoặc mã thuốc');
  });

  it('thu phí: thẻ nhóm/hạng mục + thẻ quản trị + thẻ tỉ lệ BHYT, giữ nguyên action', () => {
    expect(feeList).toContain('<PremiumCatalogCard label="Nhóm và hạng mục thu phí">');
    expect(feeList).toContain('<PremiumCatalogCard label="Quản trị hạng mục phí">');
    expect(feeList).toContain('<PremiumCatalogCard label="Tỉ lệ BHYT theo hạng mục">');
    expect(feeList).toContain("listAction: 'SysChargeItem_GetGridJson'");
    expect(feeList).toContain('<ChargeItemYbblForm />');
    expect(feeList).toContain('Chọn một nhóm thu phí');
  });

  it('chi tiết giữ data-testid, nút quay lại và lookup gốc', () => {
    expect(drugDetail).toContain('titleTestId="medicine-detail-title"');
    expect(drugDetail).toContain('backLabel="Về danh mục thuốc"');
    expect(drugDetail).toContain('getMedicineByCode(code, resolveManageOrganizeId(operator))');
    expect(feeDetail).toContain('titleTestId="charge-item-detail-title"');
    expect(feeDetail).toContain('backLabel="Về danh mục thu phí"');
    expect(feeDetail).toContain('getChargeItemByCode(code, resolveManageOrganizeId(operator))');
  });
});

describe('dot-3371 phục hồi + cấu hình toàn cục bỏ header nội tuyến cũ', () => {
  it('khoản thu phục hồi: hero chung + thẻ, giữ nguyên action gốc', () => {
    expect(rehabItem).toContain('eyebrow="Viet HIS — Phục hồi chức năng"');
    expect(rehabItem).toContain('title="Khoản thu phục hồi"');
    expect(rehabItem).toContain('<PremiumCatalogCard label="Khoản thu phục hồi">');
    expect(rehabItem).toContain("listAction: 'RehabChargeItem_GetRehabChargeItemList'");
    expect(rehabItem).toContain("deleteAction: 'RehabChargeItem_DeleteForm'");
    expect(rehabItem).not.toContain('bg-[image:var(--his-gradient-sidebar)]');
  });

  it('phân loại phí phục hồi: hero chung + thẻ, giữ nguyên action gốc', () => {
    expect(rehabClass).toContain('title="Phân loại phí phục hồi"');
    expect(rehabClass).toContain('<PremiumCatalogCard label="Phân loại phí phục hồi">');
    expect(rehabClass).toContain(
      "listAction: 'RehabChargeClassification_GetRehabChargeClassificationList'",
    );
    expect(rehabClass).not.toContain('bg-[image:var(--his-gradient-sidebar)]');
  });

  it('cấu hình toàn cục: hero chung + thẻ + cảnh báo chỉ quản trị, giữ nguyên action', () => {
    expect(globalConfig).toContain('eyebrow="Viet HIS — Cấu hình hệ thống"');
    expect(globalConfig).toContain('title="Cấu hình toàn cục"');
    expect(globalConfig).toContain('Chỉ quản trị nên sửa');
    expect(globalConfig).toContain('<PremiumCatalogCard label="Cấu hình toàn cục">');
    expect(globalConfig).toContain("listAction: 'SysGlobalConfig_GetGridJson'");
    expect(globalConfig).toContain('không lưu giá trị rỗng cho cấu hình đang dùng');
    expect(globalConfig).not.toContain('bg-[image:var(--his-gradient-sidebar)]');
  });

  it('toàn phạm vi hết teal/amber/slate, chữ Việt có dấu', () => {
    const files = [
      ...tsxFiles('src/app/danh-muc-thuoc'),
      ...tsxFiles('src/app/danh-muc-thu-phi'),
      ...tsxFiles('src/app/phuc-hoi'),
      ...tsxFiles('src/app/cau-hinh-toan-cuc'),
    ];
    expect(files.length).toBe(8);
    for (const f of files) {
      expect(read(f), f).not.toMatch(/teal-|amber-|slate-/);
    }
    expect(strip).toContain('Cách dùng nhanh');
    expect(rehabItem).toContain('Phục hồi chức năng');
    expect(globalConfig).toContain('Cấu hình toàn cục');
  });
});

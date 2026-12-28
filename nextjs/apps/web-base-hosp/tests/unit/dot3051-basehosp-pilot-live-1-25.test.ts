import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-3051 pilot live bù vòng 1–25 web-base-hosp: vòng 1–25 trước đây
 * mới PASS static (dot-3049), live bù chạy thật trên staging BUILD_ID
 * dSAUBr0oXkNV2y-QuR5W- (base e3c060def): 29 route × desktop/mobile,
 * API GET listAction từng vòng, form thêm-mới invalid-trước, 1 login,
 * 0 POST ghi, counts không đổi. Hai vòng FAIL lần đầu là lỗi probe
 * thiếu param bắt buộc, không phải defect sản phẩm: vòng 11
 * Combination_GetMldzxxList thiếu `type` (trang luôn gửi type mặc
 * định 101 qua combinationSystemParams) và vòng 21
 * AntibioticType_SelectGridList thiếu `typelevel` (trang luôn gửi
 * typelevel=1 cho nhóm lớn, typelevel=2 + parentId cho chi tiết).
 * Test này khóa hai hợp đồng param đó + đủ 29 route của 25 vòng để
 * probe live sau không lặp lại FAIL giả.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const readSrc = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const ROUTES_1_25 = [
  'to-chuc/khoa-phong',
  'to-chuc/nhan-vien',
  'to-chuc/nguoi-dung',
  'to-chuc/vai-tro',
  'to-chuc/phan-quyen',
  'to-chuc/menu',
  'to-chuc/nut-chuc-nang',
  'to-chuc/ung-dung',
  'to-chuc/chuc-vu',
  'to-chuc/du-an',
  'to-chuc/to-hop',
  'du-lieu-co-ban/dan-toc',
  'du-lieu-co-ban/quoc-tich',
  'du-lieu-co-ban/chan-doan',
  'du-lieu-co-ban/danh-muc-thuoc',
  'du-lieu-co-ban/thuoc',
  'du-lieu-co-ban/vat-tu',
  'du-lieu-co-ban/danh-muc-thu-phi',
  'du-lieu-co-ban/nha-cung-cap-thuoc',
  'du-lieu-co-ban/dang-bao-che',
  'du-lieu-co-ban/don-vi-thuoc',
  'du-lieu-co-ban/cach-dung-thuoc',
  'du-lieu-co-ban/phan-loai-thuoc',
  'du-lieu-co-ban/loai-khang-sinh',
  'du-lieu-co-ban/khoa-duoc',
  'du-lieu-co-ban/cua-so-phat-thuoc',
  'du-lieu-co-ban/chung-hau-dong-y',
  'du-lieu-co-ban/don-thuoc-dien-tu',
  'du-lieu-co-ban/phuong-thuc-nhap-xuat',
];

describe('dot-3051 pilot live bù vòng 1–25', () => {
  it('đủ 29 route của 25 vòng, mỗi route có page thật', () => {
    expect(ROUTES_1_25).toHaveLength(29);
    expect(new Set(ROUTES_1_25).size).toBe(29);
    for (const route of ROUTES_1_25) {
      expect(existsSync(join(appRoot, 'src/app', route, 'page.tsx')), route).toBe(true);
    }
  });

  it('vòng 11: Combination_GetMldzxxList luôn kèm type mặc định 101', () => {
    const config = readSrc('src/app/to-chuc/to-hop/combination-config.ts');
    expect(config).toContain("systemAction: 'Combination_GetMldzxxList'");
    expect(config).toContain("defaultType: '101'");
    // combinationSystemParams ép type lạ/thiếu về defaultType của tab,
    // nên UI không bao giờ gọi action đối chiếu danh mục thiếu type.
    expect(config).toContain('tab.typeOptions.some((o) => o.value === input.type)');
    expect(config).toContain(': tab.defaultType');
  });

  it('vòng 21: AntibioticType_SelectGridList luôn kèm typelevel', () => {
    const client = readSrc('src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx');
    expect(client).toContain("action: 'AntibioticType_SelectGridList'");
    expect(client).toContain("typelevel: '1'");
    expect(client).toContain("typelevel: '2'");
    expect(client).toContain('parentId: parent.Id');
  });
});

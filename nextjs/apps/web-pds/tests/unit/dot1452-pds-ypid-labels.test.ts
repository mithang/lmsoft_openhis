import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1452 (residual verify dot-1119/1334 + gap dot-1443): nhãn hiển thị
 * còn sót 'ypId' -> 'Mã thuốc nội bộ' nhất quán dot-1119 (trang tra cứu bộ
 * phận nhà thuốc, lỗi BFF pharmacy-departments, PharmacyDeptSearch,
 * StockSearch, MedicineDetail). Chỉ đổi text hiển thị/lỗi/notes + sửa
 * selector e2e dot73 đã lệch nhãn thật; giữ nguyên tên param ypId,
 * payload, key/rowKey, placeholder JSON và logic validation.
 * Rà cgId/sldId/yzId/zxId: chỉ còn trong comment/key/payload/placeholder,
 * label hiển thị đã là tiếng Việt — không sửa.
 * Gap dot-1443 (PurchaseStateUpdate, Purchase/UpdateFph, UpdateExpired,
 * PharmacyDrugStorage/UpdateFph, KcApplyNoReturnDrugs): dot này KHÔNG
 * wire write mới, chỉ ghi residual trong report. (dot-1460 sau đó đã
 * wire KcApplyNoReturnDrugs theo spec dot-1448; dot-1472 wire
 * PurchaseStateUpdate/Purchase-UpdateFph/UpdateExpired theo dòng và
 * khóa BLOCKED PharmacyDrugStorage/UpdateFph; dot-1518 mở khóa endpoint
 * đó bằng danh sách chi tiết theo dòng guard fph trống — assert gap bên
 * dưới khóa nó chỉ wire ở chung-tu-nhap-xuat.)
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const PAGE = 'src/app/tra-cuu-bo-phan-nha-thuoc/page.tsx';
const BFF = 'src/app/api/pds/pharmacy-departments/route.ts';
const SEARCH = 'src/components/PharmacyDeptSearch.tsx';
const STOCK = 'src/components/StockSearch.tsx';
const DETAIL = 'src/components/MedicineDetail.tsx';

describe('dot-1452 PDS nhãn mã thuốc nội bộ (ypId còn sót)', () => {
  it('trang + component không còn ypId trong text hiển thị, dùng Mã thuốc nội bộ', () => {
    expect(read(PAGE)).toContain('Chưa biết mã thuốc nội bộ thì tìm thuốc theo tên hoặc mã');
    expect(read(PAGE)).not.toContain('Chưa biết ypId');

    const search = read(SEARCH);
    expect(search).toContain("setError('Mã thuốc nội bộ phải là số (ví dụ: 980).')");
    expect(search).toContain('Chưa biết mã thuốc nội bộ? Tìm thuốc để lấy mã');
    expect(search).toContain('— mã thuốc nội bộ');
    // dot-2140: ypId tho da qua finiteCellText (so khong huu han/object
    // khong hien tho) — nhan giu nguyen, khoa ban da cung hoa.
    expect(search).toContain('Mã thuốc nội bộ <strong>{finiteCellText(result.ypId)}</strong>');
    expect(search).toContain('chỉ tra bộ phận theo mã thuốc nội bộ đã nhập');
    expect(search).toContain('Thử mã thuốc nội bộ khác.');
    for (const old of [
      'ypId phải là số',
      'Chưa biết ypId',
      '— ypId',
      'theo ypId đã nhập',
      'Thử ypId khác',
    ]) {
      expect(search, old).not.toContain(old);
    }

    expect(read(STOCK)).toContain(
      'Thuốc này không có mã thuốc nội bộ trong danh mục nên chưa tra được bộ phận nhà thuốc.',
    );
    expect(read(STOCK)).not.toContain('không có ypId trong danh mục');
    expect(read(DETAIL)).toContain("{field('Mã thuốc nội bộ', row.ypId, 'medicine-detail-ypid')}");
    expect(read(DETAIL)).not.toContain("{field('Mã nội bộ', row.ypId,");
  });

  it('lỗi/notes BFF pharmacy-departments là tiếng Việt, không lộ ypId/tên bảng', () => {
    const bff = read(BFF);
    expect(bff).toContain("'Mã thuốc nội bộ phải là số'");
    expect(bff).toContain(
      "error: 'Tham số truy vấn không hợp lệ (mã thuốc nội bộ phải là số)' }, { status: 400 }",
    );
    expect(bff).toContain("'Mã thuốc nội bộ không tồn tại trả danh sách rỗng — không phải lỗi.'");
    expect(bff).toContain(
      "'Danh sách là các dược (nhà thuốc/kho thuốc) đã được ủy quyền cho thuốc này.'",
    );
    // Comment đầu file vẫn nhắc ypId (không hiển thị) — chỉ khóa chuỗi lỗi thật.
    expect(bff).not.toContain("'ypId phải là số'");
    expect(bff).not.toContain('(ypId phải là số)');
    expect(bff).not.toContain('ypId không tồn tại trả');
    expect(bff).not.toContain('xt_yp_bmypxx');
    expect(bff).not.toContain('V_S_xt_yfbm).');
  });

  it('toàn web-pds: note/label/confirmText/empty* không lộ ypId/cgId/sldId/yzId/zxId thô', () => {
    const appDir = join(process.cwd(), 'src/app');
    const pageFiles = readdirSync(appDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => `src/app/${d.name}/page.tsx`);
    expect(pageFiles.length).toBeGreaterThan(10);
    const displayed = (src: string) =>
      [...src.matchAll(/(?:note|label|confirmText|emptyTitle|emptyDescription|deleteLabel|deleteNotice): '([^']*)'/g)].map(
        (m) => m[1],
      );
    for (const page of pageFiles) {
      let src: string;
      try {
        src = read(page);
      } catch {
        continue;
      }
      for (const text of displayed(src)) {
        for (const token of ['ypId', 'cgId', 'sldId', 'yzId', 'zxId']) {
          expect(text, `${page}: "${text}"`).not.toContain(token);
        }
      }
    }
  });

  it('param/payload/key/placeholder/validation giữ nguyên (không đổi contract)', () => {
    const bff = read(BFF);
    expect(bff).toContain('ypId: z.string().regex(/^\\d+$/,');
    expect(bff).toContain("safeParse({ ypId: sp.get('ypId') ?? undefined })");
    expect(bff).toContain('queryPharmacyDepartments(organizeId, ypId)');
    expect(read(SEARCH)).toContain('fetch(`/api/pds/pharmacy-departments?ypId=${encodeURIComponent(id)}`)');
    expect(read(SEARCH)).toContain('if (!/^\\d+$/.test(ypId.trim()))');
    // cgId/sldId/yzId/zxId chỉ còn ở key/payload/placeholder — giữ nguyên.
    expect(read('src/app/mua-thuoc/page.tsx')).toContain("rowKey: 'cgId'");
    expect(read('src/app/mua-thuoc/page.tsx')).toContain("keyParam: 'cgId', keyField: 'cgId'");
    expect(read('src/app/don-hang/page.tsx')).toContain("keyParam: 'sldId', keyField: 'sldId'");
    const noiTru = read('src/app/phat-thuoc-noi-tru/page.tsx');
    expect(noiTru).toContain("{ name: 'yzId', label: 'Mã y lệnh', required: true }");
    expect(noiTru).toContain("{ name: 'zxId', label: 'Mã thực hiện y lệnh', required: true }");
    expect(noiTru).toContain('placeholder: \'[{"yzId":"...","zxId":"..."');
    // Selector e2e khớp nhãn thật hiện tại.
    expect(read('tests/e2e/dot73-stock.spec.ts')).toContain("getByLabel('Mã thuốc nội bộ')");
    expect(read('tests/e2e/dot73-stock.spec.ts')).not.toContain("getByLabel('Mã thuốc nội bộ (ypId)')");
  });

  it('gap dot-1443 đã wire hết: PharmacyDrugStorage/UpdateFph chỉ ở chung-tu-nhap-xuat detail guard (dot-1518)', () => {
    const allow = read('src/lib/pds-parity-allowlist.ts');
    for (const path of [
      '/api/Purchase/PurchaseStateUpdate',
      '/api/Purchase/UpdateFph',
      '/api/DrugStockSearch/UpdateExpired',
      '/api/PharmacyDrugStorage/UpdateFph',
      '/api/HospitalizationPharmacy/KcApplyNoReturnDrugs',
    ]) {
      expect(allow, path).toContain(`{ path: '${path}', write: true }`);
    }
    // dot-1472 đã wire 3 endpoint theo dòng (test riêng dot1472 khóa
    // contract); dot-1518 wire PharmacyDrugStorage/UpdateFph duy nhất ở
    // detail chung-tu-nhap-xuat với guard fph trống (test dot1518 khóa
    // contract) — trang khác không được trỏ tới nó (Purchase/UpdateFph
    // là endpoint khác, đã wire ở mua-thuoc).
    expect(read('src/app/mua-thuoc/page.tsx')).toContain("endpoint: '/api/Purchase/PurchaseStateUpdate'");
    expect(read('src/app/mua-thuoc/page.tsx')).toContain("endpoint: '/api/Purchase/UpdateFph'");
    expect(read('src/app/thuoc-sap-het-han/page.tsx')).toContain("endpoint: '/api/DrugStockSearch/UpdateExpired'");
    const chungTu = read('src/app/chung-tu-nhap-xuat/page.tsx');
    expect(chungTu).toContain("endpoint: '/api/PharmacyDrugStorage/UpdateFph'");
    expect(chungTu).toContain("whenEmpty: 'fph',");
    const appDir = join(process.cwd(), 'src/app');
    for (const d of readdirSync(appDir, { withFileTypes: true }).filter((x) => x.isDirectory())) {
      if (d.name === 'chung-tu-nhap-xuat') continue;
      let src: string;
      try {
        src = read(`src/app/${d.name}/page.tsx`);
      } catch {
        continue;
      }
      expect(src, `${d.name}: PharmacyDrugStorage/UpdateFph`).not.toContain(
        '/api/PharmacyDrugStorage/UpdateFph',
      );
    }
  });
});

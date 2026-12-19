import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1719 (stacked dot-1711 a9be246c8) — residual header/key lưới
 * đúng gốc, chỉ web-pds, tiếp nối dot-1702/1711:
 * (1) tu-dien panel syyy đúng Dictionaries/syyy + syyyForm +
 *     EnumProfitLossMark: syyy 'Nguyên nhân lãi/lỗ', sybz 'Cờ thừa
 *     thiếu' labels 0 'Báo hỏng'/1 'Báo thừa' (trước 'Loại' Lỗ/Lãi
 *     sai nghĩa enum), px 'Sắp xếp', zt 'Hiệu lực' cả 3 panel
 *     (syyy/FypzIndex/KsFypzIndex); form/placeholder theo gốc.
 * (2) kho-duoc zt 'Hiệu lực' (PharmacyDepartment/Index).
 * (3) kiem-ke đúng InventoryQueryV2 + SQL SelectInventoryInfoList:
 *     llsl 'Số lý thuyết' (chuỗi kèm đơn vị nhà thuốc), thực tế
 *     key sjslstr 'Số thực tế' — trước key sjsl là số đóng gói tối
 *     thiểu thô, lệch đơn vị với llsl.
 * (4) nhap-kho/tra-kho/tra-nha-cung-cap (SelectReceiptMainInfoV2)
 *     czsj 'Thời gian gửi' đúng ReceiptQueryV2 (trước 'Ngày tạo');
 *     chung-tu-nhap-xuat dùng V1 SelectReceiptMainInfo nên czsj
 *     'Thời gian thao tác' đúng ReceiptQuery, giữ nguyên.
 * Không đụng Shell/HO71/token #106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1719 PDS header/key lưới đúng gốc', () => {
  it('gốc: label từng view/enum/SQL', () => {
    const web = 'Newtouch.HIS.PDS/Newtouch.PDS.Web/';
    const syyy = readRepo(`${web}Views/Dictionaries/syyy.cshtml`);
    expect(syyy).toContain('{ label: "Nguyên nhân lãi/lỗ", name: "syyy"');
    expect(syyy).toContain('label: "Cờ thừa thiếu", name: "sybz"');
    expect(syyy).toContain('val == 0 ? "Báo hỏng" : "Báo thừa"');
    expect(syyy).toContain('{ label: "Sắp xếp", name: "px"');
    expect(syyy).toContain('{ label: "Hiệu lực", name: "zt"');
    expect(syyy).toContain('placeholder="Nguyên nhân lãi/lỗ"');
    const syyyForm = readRepo(`${web}Views/Dictionaries/syyyForm.cshtml`);
    expect(syyyForm).toContain('Nguyên nhân lãi/lỗ:');
    expect(syyyForm).toContain('Cờ thừa thiếu:');
    expect(syyyForm).toContain('Sắp xếp:');
    const enumDb = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Enum/EnumDB.cs',
    );
    expect(enumDb).toContain('[Description("Báo hỏng")]');
    expect(enumDb).toContain('[Description("Báo thừa")]');
    expect(readRepo(`${web}Views/Dictionaries/FypzIndex.cshtml`)).toContain(
      '{ label: "Hiệu lực", name: "zt"',
    );
    expect(readRepo(`${web}Views/Dictionaries/KsFypzIndex.cshtml`)).toContain(
      '{ label: "Hiệu lực", name: "zt"',
    );
    expect(readRepo(`${web}Views/PharmacyDepartment/Index.cshtml`)).toContain(
      '{ label: "Hiệu lực", name: "zt"',
    );
    const inv = readRepo(
      `${web}Views/PharmacyDrugStorage/InventoryQueryV2.cshtml`,
    );
    expect(inv).toContain("{ label: 'Số lý thuyết', name: 'llsl'");
    expect(inv).toContain("{ label: 'Số thực tế', name: 'sjslstr'");
    const dmn = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs',
    );
    expect(dmn).toContain(') sjslstr ,');
    expect(dmn).toContain('pdxxmx.sjsl sjsl,');
    expect(
      readRepo(`${web}Views/PharmacyDrugStorage/ReceiptQueryV2.cshtml`),
    ).toContain("{ label: 'Thời gian gửi', name: 'czsj'");
    expect(
      readRepo(`${web}Views/PharmacyDrugStorage/ReceiptQuery.cshtml`),
    ).toContain("{ label: 'Thời gian thao tác', name: 'czsj'");
  });

  it('tu-dien: header/form/placeholder đúng gốc, zt Hiệu lực x3', () => {
    const p = readApp('src/app/tu-dien/page.tsx');
    expect(p).toContain("{ key: 'syyy', header: 'Nguyên nhân lãi/lỗ' }");
    expect(p).toContain(
      "{ key: 'sybz', header: 'Cờ thừa thiếu', labels: { '0': 'Báo hỏng', '1': 'Báo thừa' } }",
    );
    expect(p).toContain("{ key: 'px', header: 'Sắp xếp', align: 'right' }");
    expect(p.split("{ key: 'zt', header: 'Hiệu lực'").length - 1).toBe(3);
    expect(p).toContain("{ name: 'syyy', label: 'Nguyên nhân lãi/lỗ', required: true }");
    expect(p).toContain(
      "{ name: 'sybz', label: 'Cờ thừa thiếu', type: 'select', required: true, options: [{ value: '0', label: 'Báo hỏng' }, { value: '1', label: 'Báo thừa' }] }",
    );
    expect(p).toContain("{ name: 'px', label: 'Sắp xếp', type: 'number' }");
    expect(p).toContain("searchPlaceholder: 'Nguyên nhân lãi/lỗ',");
    expect(p).not.toContain("header: 'Lý do lãi/lỗ'");
    expect(p).not.toContain("labels: { '0': 'Lỗ', '1': 'Lãi' }");
    expect(p).not.toContain("{ key: 'zt', header: 'Trạng thái'");
  });

  it('kho-duoc zt Hiệu lực; kiem-ke llsl/sjslstr đúng đơn vị', () => {
    const kho = readApp('src/app/kho-duoc/page.tsx');
    expect(kho).toContain("{ key: 'zt', header: 'Hiệu lực'");
    expect(kho).not.toContain("{ key: 'zt', header: 'Trạng thái'");
    const kk = readApp('src/app/kiem-ke/page.tsx');
    expect(kk).toContain("{ key: 'llsl', header: 'Số lý thuyết', align: 'right' }");
    expect(kk).toContain("{ key: 'sjslstr', header: 'Số thực tế', align: 'right' }");
    expect(kk).not.toContain("{ key: 'sjsl',");
    expect(kk).not.toContain('Tồn sổ sách');
  });

  it('receipt V2 czsj Thời gian gửi x3; V1 chung-tu giữ Thời gian thao tác', () => {
    for (const page of ['nhap-kho', 'tra-kho', 'tra-nha-cung-cap']) {
      const p = readApp(`src/app/${page}/page.tsx`);
      expect(p).toContain("listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2'");
      expect(p).toContain("{ key: 'czsj', header: 'Thời gian gửi' }");
      expect(p).not.toContain("{ key: 'czsj', header: 'Ngày tạo' }");
    }
    const ct = readApp('src/app/chung-tu-nhap-xuat/page.tsx');
    expect(ct).toContain("listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfo'");
    expect(ct).toContain("{ key: 'czsj', header: 'Thời gian thao tác' }");
  });
});

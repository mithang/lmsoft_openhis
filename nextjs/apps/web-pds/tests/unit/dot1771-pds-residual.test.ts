import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1771 (stacked dot-1765 e068d916b) — residual cột lưới chứng từ
 * tra cứu ReceiptQueryV2 trên nhap-kho/tra-kho/tra-nha-cung-cap:
 * trước đây thứ tự pdh/djlxmc/shzt đảo so colModel gốc
 * (shzt/djlx/pdh/ckbmmc/gysmc/rkbmmc/crkfsmc/pjze/ljze/zje/czsj/
 * ljze/zje trùng/jxcj), thiếu crkfsmc/pjze/ljze/zje/jxcj cả 3 trang,
 * tra-kho thiếu gysmc, tra-nha-cung-cap thiếu rkbmmc. ReceiptQueryVO
 * + SQL SelectReceiptMainInfo có đủ field nên dữ liệu thật, không
 * sửa backend. Gốc trùng ljze/zje hai cột nên FE giữ một cột mỗi
 * khóa (nhãn bộ đầu), tiền align right như chung-tu-nhap-xuat.
 * Không đụng Shell/HO71/#106/gys multiselect/backend UpdateFph.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const PAGES = ['nhap-kho', 'tra-kho', 'tra-nha-cung-cap'];
const KEYS = [
  'shzt', 'djlxmc', 'pdh', 'ckbmmc', 'gysmc', 'rkbmmc',
  'crkfsmc', 'pjze', 'ljze', 'zje', 'czsj', 'jxcj',
];

describe('dot-1771 PDS cột lưới chứng từ tra cứu đúng gốc ReceiptQueryV2', () => {
  it('gốc: colModel thứ tự/nhãn + VO/SQL đủ field', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/ReceiptQueryV2.cshtml',
    );
    for (const lit of [
      "{ label: 'Kho xuất', name: 'ckbmmc'",
      "{ label: 'Nhà cung cấp', name: 'gysmc'",
      "{ label: 'Kho nhập', name: 'rkbmmc'",
      "{ label: 'Cách nhập/xuất kho', name: 'crkfsmc'",
      "{ label: 'Tiền giá bán buôn', name: 'pjze'",
      "{ label: 'Tiền giá lẻ', name: 'ljze'",
      "{ label: 'Tổng số tiền giá nhập', name: 'zje'",
      "{ label: 'Thời gian gửi', name: 'czsj'",
      "{ label: 'Chênh lệch nhập-xuất', name: 'jxcj'",
    ]) {
      expect(view).toContain(lit);
    }
    const vo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/ValueObjects/PharmacyDrugStorage/ReceiptQueryVO.cs',
    );
    for (const f of ['crkfsmc', 'pjze', 'ljze', 'zje', 'jxcj', 'gysmc', 'rkbmmc']) {
      expect(vo).toContain(` ${f} { get; set; }`);
    }
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs',
    );
    expect(svc).toContain('ISNULL(sum(crkmx.Pfj * crkmx.sl), 0)) pjze');
    expect(svc).toContain('ISNULL(sum(crkmx.Lsj * crkmx.sl), 0)) ljze');
  });

  it('3 trang: đủ 12 cột đúng thứ tự/nhãn, endpoint/filter giữ nguyên', () => {
    for (const page of PAGES) {
      const src = readApp(`src/app/${page}/page.tsx`);
      const cols = src.slice(src.indexOf('columns: ['), src.indexOf('rowKey:'));
      const order = KEYS.map((k) => cols.indexOf(`key: '${k}'`));
      expect(order.every((i) => i >= 0)).toBe(true);
      expect([...order].sort((a, b) => a - b)).toEqual(order);
      for (const lit of [
        "{ key: 'crkfsmc', header: 'Cách nhập/xuất kho' }",
        "{ key: 'pjze', header: 'Tiền giá bán buôn', align: 'right', format: 'money2' }",
        "{ key: 'ljze', header: 'Tiền giá lẻ', align: 'right', format: 'money2' }",
        "{ key: 'zje', header: 'Tổng số tiền giá nhập', align: 'right', format: 'money2' }",
        "{ key: 'czsj', header: 'Thời gian gửi' }",
        "{ key: 'jxcj', header: 'Chênh lệch nhập-xuất', align: 'right', format: 'money2' }",
        "listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2'",
        "listParams: { from: 'query' }",
        "rowKey: 'crkId'",
      ]) {
        expect(src).toContain(lit);
      }
      // không trùng khóa cột tiền như gốc (ljze/zje hai lần)
      expect(cols.split("key: 'ljze'")).toHaveLength(2);
      expect(cols.split("key: 'zje'")).toHaveLength(2);
    }
  });
});

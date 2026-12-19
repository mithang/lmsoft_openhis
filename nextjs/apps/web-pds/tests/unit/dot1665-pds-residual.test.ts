import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1665 (stacked dot-1661): /danh-muc-he-thong chỉ có 6 cột trong khi
 * lưới gốc SysMedicine/Index hiển thị thêm ybdm/gjybmc/gjybdm/zfxz
 * (formatter 0..6)/bzdw/mzcls/mzcldw/zycls/zycldw/djdw/zfbl/sfdlMc/
 * ycmc/ypbzdm/mzzybz (formatter 0/1/2/khác Khác)/cxjje/CreateTime và SQL
 * GetPaginationList select thật các field đó — không đối chiếu được
 * BHYT/tính chất tự trả/đơn vị lẻ trên FE. Không thêm cột hidden gốc
 * (xnhybdm/spm/py/isSynch). CreatorCode/LastModifierCode/
 * LastModifyTime/px: dot-1687 SQL select x.* + FE gắn cột (test này
 * cập nhật guard theo, không nới).
 * Không đụng Shell/HO71/token #106.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1665 PDS SysMedicine cột lưới gốc còn thiếu', () => {
  it('gốc SysMedicine/Index hiển thị các cột + formatter zfxz/mzzybz', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/Index.cshtml',
    );
    for (const lit of [
      '{ label: "Mã BHYT", name: "ybdm"',
      '{ label: "Tên BHYT quốc gia", name: "gjybmc"',
      '{ label: "Mã BHYT quốc gia", name: "gjybdm"',
      "label: 'Quy cách thuốc', name: 'ypgg'",
      'label: "Tính chất tự trả", name: "zfxz"',
      'return cellVallue == 0 ? "Được thanh toán" : (cellVallue == 1 ? "Tự trả" : (cellVallue == 2 ? "Tự trả theo loại" : (cellVallue == 3 ? "Tự túc hoàn toàn" : (cellVallue == 4 ? "Hạng A" : (cellVallue == 5 ? "Hạng B" : (cellVallue == 6 ? "Hạng C" : ""))))));',
      "{ label: 'Đơn vị đóng gói', name: 'bzdw'",
      "{ label: 'Số lẻ ngoại trú', name: 'mzcls'",
      "{ label: 'Đơn vị lẻ ngoại trú', name: 'mzcldw'",
      "{ label: 'Số lẻ nội trú', name: 'zycls'",
      "{ label: 'Đơn vị lẻ nội trú', name: 'zycldw'",
      "{ label: 'Đơn vị định giá', name: 'djdw'",
      "{ label: 'Tỷ lệ tự trả', name: 'zfbl'",
      "{ label: 'Nhóm lớn', name: 'sfdlMc'",
      "{ label: 'Tên nhà máy dược', name: 'ycmc'",
      "{ label: 'Mã đóng gói thuốc', name: 'ypbzdm'",
      "label: 'Cờ ngoại trú/nội trú', name: 'mzzybz'",
      'return "Dùng chung";',
      'return "Ngoại trú";',
      'return "Nội trú";',
      'return "Khác";',
      "label: 'Giá trần BHYT', name: 'cxjje'",
      "{ label: 'Thời gian tạo', name: 'CreateTime'",
      // Cột hidden gốc — FE không thêm.
      '{ label: "Mã BHYT nông thôn mới", name: "xnhybdm", width: 100, align: \'left\', hidden: true }',
      "{ label: 'Tên hàng hóa', name: 'spm', width: 100, align: 'left', hidden: true }",
      "{ label: 'Chữ đầu pinyin', name: 'py', width: 100, align: 'left', hidden: true }",
    ]) {
      expect(view).toContain(lit);
    }
  });

  it('SQL GetPaginationList select thật field mới + audit/px dot-1687', () => {
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysMedicineDmnService.cs',
    );
    const start = svc.indexOf(
      'public IList<SysMedicineVO> GetPaginationList(string organizeId',
    );
    const block = svc.slice(start, svc.indexOf('GetPaginationListdm', start));
    const selectList = block.slice(0, block.indexOf('FROM'));
    for (const field of [
      'x.bzdw', 'x.mzcls', 'x.mzcldw', 'x.zycls', 'x.zycldw', 'x.djdw',
      'x.zfbl', 'x.zfxz', 'x.ycmc', 'x.ypbzdm', 'x.cxjje', 'x.mzzybz',
      'x.CreateTime', 'd.ypgg', 'd.ybdm', 'd.gjybdm', 'c.dlmc sfdlMc',
      'd.gjybmc',
    ]) {
      expect(selectList).toContain(field);
    }
    // dot-1687: SELECT nay trả cột output audit/px từ x (xt_yp) —
    // guard vắng mặt cũ đảo thành guard hiện diện đúng alias x.,
    // không nới. d.LastModifyTime trong CASE isSynch vẫn còn.
    expect(selectList).toContain('d.LastModifyTime then');
    expect(selectList).toContain('end isSynch');
    for (const field of [
      'x.CreatorCode', 'x.LastModifierCode', 'x.LastModifyTime', 'x.px',
    ]) {
      expect(selectList).toContain(field);
    }
    const vo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/ValueObjects/PharmacyDrugStorage/SysMedicineVO.cs',
    );
    for (const prop of [
      'public string ybdm { get; set; }',
      'public string gjybdm { get; set; }',
      'public string gjybmc { get; set; }',
      'public string zfxz { get; set; }',
      'public string mzzybz { get; set; }',
      'public string sfdlMc { get; set; }',
      'public decimal? cxjje { get; set; }',
      'public DateTime? CreateTime { get; set; }',
    ]) {
      expect(vo).toContain(prop);
    }
  });

  it('FE gắn đủ cột theo thứ tự gốc, không cột hidden/không select', () => {
    const page = readApp('src/app/danh-muc-he-thong/page.tsx');
    const keys = [
      'ypCode', 'ypmc', 'ybdm', 'gjybmc', 'gjybdm', 'ypgg', 'zxdw',
      'zfxz', 'lsj', 'bzdw', 'mzcls', 'mzcldw', 'zycls', 'zycldw',
      'djdw', 'zfbl', 'sfdlMc', 'ycmc', 'ypbzdm', 'mzzybz', 'cxjje',
      'zt', 'CreatorCode', 'CreateTime', 'LastModifierCode',
      'LastModifyTime', 'px',
    ];
    let prev = -1;
    for (const key of keys) {
      const idx = page.indexOf(`{ key: '${key}',`);
      expect(idx).toBeGreaterThan(prev);
      prev = idx;
    }
    for (const lit of [
      "{ key: 'ybdm', header: 'Mã BHYT' }",
      "{ key: 'gjybmc', header: 'Tên BHYT quốc gia' }",
      "{ key: 'gjybdm', header: 'Mã BHYT quốc gia' }",
      "{ key: 'ypgg', header: 'Quy cách thuốc', align: 'center' }",
      "'0': 'Được thanh toán', '1': 'Tự trả', '2': 'Tự trả theo loại',",
      "'3': 'Tự túc hoàn toàn', '4': 'Hạng A', '5': 'Hạng B', '6': 'Hạng C',",
      "{ key: 'bzdw', header: 'Đơn vị đóng gói' }",
      "{ key: 'mzcls', header: 'Số lẻ ngoại trú', align: 'right' }",
      "{ key: 'mzcldw', header: 'Đơn vị lẻ ngoại trú' }",
      "{ key: 'zycls', header: 'Số lẻ nội trú', align: 'right' }",
      "{ key: 'zycldw', header: 'Đơn vị lẻ nội trú' }",
      "{ key: 'djdw', header: 'Đơn vị định giá' }",
      "{ key: 'zfbl', header: 'Tỷ lệ tự trả', align: 'right' }",
      "{ key: 'sfdlMc', header: 'Nhóm lớn' }",
      "{ key: 'ycmc', header: 'Tên nhà máy dược' }",
      "{ key: 'ypbzdm', header: 'Mã đóng gói thuốc' }",
      "'0': 'Dùng chung', '1': 'Ngoại trú', '2': 'Nội trú',",
      "}, defaultLabel: 'Khác' },",
      "{ key: 'cxjje', header: 'Giá trần BHYT', align: 'right', labels: { '0': '0.00' } }",
      "{ key: 'CreatorCode', header: 'Người tạo' }",
      "{ key: 'CreateTime', header: 'Thời gian tạo' }",
      "{ key: 'LastModifierCode', header: 'Sửa cuối', align: 'center' }",
      "{ key: 'LastModifyTime', header: 'Thời gian sửa cuối', align: 'center' }",
      "{ key: 'px', header: 'Sắp xếp' }",
    ]) {
      expect(page).toContain(lit);
    }
    for (const key of ['xnhybdm', 'spm', 'isSynch']) {
      expect(page).not.toContain(`{ key: '${key}',`);
    }
  });

  it('ParityPanel defaultLabel chỉ áp khi có labels (mzzybz else Khác)', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('defaultLabel?: string;');
    expect(panel).toContain(
      "return col.labels && col.defaultLabel !== undefined ? col.defaultLabel : '—';",
    );
    expect(panel).toContain(
      'if (col.labels && col.defaultLabel !== undefined) return col.defaultLabel;',
    );
    // Cột không khai defaultLabel giữ nguyên hành vi cũ.
    expect(panel).toContain('return formatCellValue(v, col.key);');
  });
});

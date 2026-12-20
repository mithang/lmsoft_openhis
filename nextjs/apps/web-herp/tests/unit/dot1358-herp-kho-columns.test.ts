import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CHUNG_TU_COLUMNS,
  CHUNG_TU_DETAIL_COLUMNS,
  KHO_NHAP_COLUMNS,
  KHO_XUAT_COLUMNS,
  KHO_XUAT_TRUC_TIEP_COLUMNS,
} from '@/lib/chung-tu';

/**
 * dot-1358 (xếp chồng dot-1350): cột tường minh nhóm kho
 * nhap-kho|xuat-kho|xuat-truc-tiep, cùng ReceiptMain (from=query) +
 * ReceiptDetail như chung-tu nên tái dùng key/thứ tự CHUNG_TU_COLUMNS
 * (VCrkdjEntity) + CHUNG_TU_DETAIL_COLUMNS (VCrkdjmxEntity), chỉ đổi
 * nhãn ckbmmc/rkbmmc/crkfsmc theo ngữ cảnh. Căn cứ SQL
 * GetCrkdjMainList (KfCrkdjDmnService): djlx=1 ckbmmc = nhà cung cấp
 * (ckgys), rkbmmc = kho nhập (rkkf); djlx=2 ckbmmc = kho xuất (ckkf),
 * rkbmmc = nhà cung cấp (rkgys); djlx=3 ckbm = kho hiện tại, rkbm
 * nhãn gốc 'Kho nhập' (DirectDelivery.cshtml). Form gốc InStorage/
 * OutStorage cho nhãn 'Hình thức nhập/xuất kho'.
 */
const VCRKDJ_KEYS = [
  'shzt', 'Pdh', 'ckbmmc', 'ckbmId', 'rkbmmc', 'rkbmId', 'crkfsId',
  'crkfsmc', 'czsj', 'cksj', 'rksj', 'ljze', 'jjze', 'jxcj', 'crkId',
  'djlx', 'deliveryNo',
];
const VCRKDJMX_KEYS = [
  'crkmxId', 'lbmc', 'wzmc', 'sl', 'slStr', 'dw', 'gg', 'ph', 'pc',
  'sccj', 'ljze', 'jjze', 'jxcj', 'fph',
];
const DENIED = /organizeid|token|pwd|password|secret|credential/i;
const HIDDEN_MAIN = ['crkId', 'ckbmId', 'rkbmId', 'crkfsId', 'cksj'];
const HIDDEN_DETAIL = ['crkmxId', 'sl', 'dw'];

const KHO_SETS = [KHO_NHAP_COLUMNS, KHO_XUAT_COLUMNS, KHO_XUAT_TRUC_TIEP_COLUMNS];
const byKey = (cols: typeof KHO_NHAP_COLUMNS) =>
  Object.fromEntries(cols.map((c) => [c.key, c.label]));

describe('dot-1358 Herp kho explicit columns', () => {
  it('mọi key cột kho thuộc VCrkdjEntity, chi tiết thuộc VCrkdjmxEntity', () => {
    for (const cols of KHO_SETS) {
      for (const c of cols) expect(VCRKDJ_KEYS, c.key).toContain(c.key);
      // Cùng tập key + thứ tự với CHUNG_TU_COLUMNS dot-1350, gồm Pdh hoa.
      expect(cols.map((c) => c.key)).toEqual(CHUNG_TU_COLUMNS.map((c) => c.key));
      expect(cols.map((c) => c.key)).not.toContain('pdh');
    }
    for (const c of CHUNG_TU_DETAIL_COLUMNS) {
      expect(VCRKDJMX_KEYS, c.key).toContain(c.key);
    }
  });

  it('nhãn kho xuất/nhập đúng ngữ cảnh từng trang', () => {
    const nhap = byKey(KHO_NHAP_COLUMNS);
    expect(nhap.ckbmmc).toBe('Nhà cung cấp');
    expect(nhap.rkbmmc).toBe('Kho nhập');
    expect(nhap.crkfsmc).toBe('Hình thức nhập kho');

    const xuat = byKey(KHO_XUAT_COLUMNS);
    expect(xuat.ckbmmc).toBe('Kho xuất');
    expect(xuat.rkbmmc).toBe('Nhà cung cấp');
    expect(xuat.crkfsmc).toBe('Hình thức xuất kho');

    const trucTiep = byKey(KHO_XUAT_TRUC_TIEP_COLUMNS);
    expect(trucTiep.ckbmmc).toBe('Kho xuất');
    expect(trucTiep.rkbmmc).toBe('Kho nhập');
    expect(trucTiep.crkfsmc).toBe('Hình thức xuất kho');

    // Nhãn còn lại giữ nguyên dot-1350 (không churn).
    for (const cols of KHO_SETS) {
      const m = byKey(cols);
      expect(m.shzt).toBe('Trạng thái duyệt');
      expect(m.Pdh).toBe('Số phiếu');
      expect(m.deliveryNo).toBe('Số phiếu giao hàng');
      expect(m.ljze).toBe('Tổng giá bán lẻ');
      expect(m.jjze).toBe('Tổng giá nhập');
    }
  });

  it('nhãn tiếng Việt, không fallback, không trùng trong từng lưới', () => {
    for (const cols of [...KHO_SETS, CHUNG_TU_DETAIL_COLUMNS]) {
      const labels = cols.map((c) => c.label);
      expect(new Set(labels).size).toBe(labels.length);
      expect(new Set(cols.map((c) => c.key)).size).toBe(cols.length);
      for (const c of cols) {
        expect(c.label).not.toBe('Trường dữ liệu');
        expect(c.label).not.toBe(c.key);
        expect(c.label.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('không cột kỹ thuật/nhạy cảm hay cột gốc hidden; crkId/djlx chỉ ở row', () => {
    for (const cols of KHO_SETS) {
      for (const c of cols) expect(DENIED.test(c.key), c.key).toBe(false);
      for (const k of HIDDEN_MAIN) {
        expect(cols.map((c) => c.key)).not.toContain(k);
      }
    }
    for (const k of HIDDEN_DETAIL) {
      expect(CHUNG_TU_DETAIL_COLUMNS.map((c) => c.key)).not.toContain(k);
    }
    // djlx hiển thị 'Loại phiếu' như Query gốc; crkId không cột nhưng
    // detailParam vẫn trỏ crkId trong row (kiểm wiring dưới).
    expect(byKey(KHO_NHAP_COLUMNS).djlx).toBe('Loại phiếu');
  });

  it('3 trang kho khai columns/detailColumns tường minh, giữ action/detailParam', () => {
    const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
    const cases: Array<[string, string]> = [
      ['src/app/kho/nhap-kho/page.tsx', 'KHO_NHAP_COLUMNS'],
      ['src/app/kho/xuat-kho/page.tsx', 'KHO_XUAT_COLUMNS'],
      ['src/app/kho/xuat-truc-tiep/page.tsx', 'KHO_XUAT_TRUC_TIEP_COLUMNS'],
    ];
    for (const [path, constName] of cases) {
      const src = read(path);
      expect(src, path).toContain(`columns: ${constName}`);
      expect(src, path).toContain('detailColumns: CHUNG_TU_DETAIL_COLUMNS');
      expect(src, path).toContain("action: 'ReceiptMain'");
      expect(src, path).toContain("detailAction: 'ReceiptDetail'");
      expect(src, path).toContain("detailParam: 'crkId'");
      expect(src, path).toContain("from '@/lib/chung-tu'");
    }
  });
});

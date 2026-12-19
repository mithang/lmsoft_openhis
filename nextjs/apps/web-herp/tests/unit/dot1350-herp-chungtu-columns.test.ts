import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CHUNG_TU_COLUMNS,
  CHUNG_TU_DETAIL_COLUMNS,
  CHUNG_TU_TEMPORARY_COLUMNS,
} from '@/lib/chung-tu';

/**
 * dot-1350 (xếp chồng dot-1342): cột tường minh nhóm chung-tu thay cột
 * tự suy Object.keys tối đa 8 (fallback 'Trường dữ liệu').
 * Key thật đối chiếu VO gốc (Newtonsoft không contract resolver, giữ
 * nguyên tên property gồm 'Pdh' hoa):
 * - ReceiptMain -> GetCrkdjMainList -> VCrkdjEntity
 *   (Newtouch.Herp.Infrastructure/Domain/Entity/VEntity/V_crkdjEntity.cs)
 * - ReceiptDetail -> GetCrkdjmxList -> VCrkdjmxEntity (V_crkdjmxEntity.cs)
 * Thứ tự/nhãn + cột hidden theo colModel gốc Query/Approval/
 * MyTemporaryCrkdj.cshtml (BillManage/OutOrInStorageBill).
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
// Kỹ thuật/nhạy cảm + cột gốc hidden: không bao giờ thành cột hiển thị.
const DENIED = /organizeid|token|pwd|password|secret|credential/i;
const HIDDEN_MAIN = ['crkId', 'ckbmId', 'rkbmId', 'crkfsId', 'cksj'];
const HIDDEN_DETAIL = ['crkmxId', 'sl', 'dw'];

const ALL = [
  ...CHUNG_TU_COLUMNS,
  ...CHUNG_TU_TEMPORARY_COLUMNS,
  ...CHUNG_TU_DETAIL_COLUMNS,
];

describe('dot-1350 Herp chung-tu explicit columns', () => {
  it('mọi key cột chính thuộc VCrkdjEntity, chi tiết thuộc VCrkdjmxEntity', () => {
    for (const c of [...CHUNG_TU_COLUMNS, ...CHUNG_TU_TEMPORARY_COLUMNS]) {
      expect(VCRKDJ_KEYS, c.key).toContain(c.key);
    }
    for (const c of CHUNG_TU_DETAIL_COLUMNS) {
      expect(VCRKDJMX_KEYS, c.key).toContain(c.key);
    }
    // 'Pdh' hoa đúng serializer; không bịa 'pdh' thường cho cột lưới.
    expect(CHUNG_TU_COLUMNS.map((c) => c.key)).toContain('Pdh');
    expect(CHUNG_TU_COLUMNS.map((c) => c.key)).not.toContain('pdh');
  });

  it('nhãn tiếng Việt, không fallback, không trùng trong từng lưới', () => {
    for (const cols of [CHUNG_TU_COLUMNS, CHUNG_TU_TEMPORARY_COLUMNS, CHUNG_TU_DETAIL_COLUMNS]) {
      const labels = cols.map((c) => c.label);
      expect(new Set(labels).size).toBe(labels.length);
      expect(new Set(cols.map((c) => c.key)).size).toBe(cols.length);
    }
    for (const c of ALL) {
      expect(c.label).not.toBe('Trường dữ liệu');
      expect(c.label).not.toBe(c.key);
      expect(c.label.trim().length).toBeGreaterThan(0);
    }
  });

  it('không cột kỹ thuật/nhạy cảm hay cột gốc hidden', () => {
    for (const c of ALL) expect(DENIED.test(c.key), c.key).toBe(false);
    for (const k of HIDDEN_MAIN) {
      expect(CHUNG_TU_COLUMNS.map((c) => c.key)).not.toContain(k);
      expect(CHUNG_TU_TEMPORARY_COLUMNS.map((c) => c.key)).not.toContain(k);
    }
    for (const k of HIDDEN_DETAIL) {
      expect(CHUNG_TU_DETAIL_COLUMNS.map((c) => c.key)).not.toContain(k);
    }
  });

  it('giữ cột nghiệp vụ chứng từ/hóa đơn/trạng thái/số tiền', () => {
    const main = Object.fromEntries(CHUNG_TU_COLUMNS.map((c) => [c.key, c.label]));
    expect(main.shzt).toBe('Trạng thái duyệt');
    expect(main.Pdh).toBe('Số phiếu');
    expect(main.deliveryNo).toBe('Số phiếu giao hàng');
    expect(main.ljze).toBe('Tổng giá bán lẻ');
    expect(main.jjze).toBe('Tổng giá nhập');
    const detail = Object.fromEntries(CHUNG_TU_DETAIL_COLUMNS.map((c) => [c.key, c.label]));
    expect(detail.fph).toBe('Số hóa đơn');
    expect(detail.wzmc).toBe('Tên vật tư');
  });

  it('tạm lưu đúng gốc MyTemporaryCrkdj: Kho nhập, không rksj', () => {
    const temp = Object.fromEntries(CHUNG_TU_TEMPORARY_COLUMNS.map((c) => [c.key, c.label]));
    expect(temp.rkbmmc).toBe('Kho nhập');
    expect(temp).not.toHaveProperty('rksj');
    expect(CHUNG_TU_COLUMNS.find((c) => c.key === 'rkbmmc')?.label).toBe('Bộ phận nhập');
  });

  it('3 trang chung-tu khai columns/detailColumns tường minh', () => {
    const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
    const query = read('src/app/chung-tu/page.tsx');
    const duyet = read('src/app/chung-tu/duyet/page.tsx');
    const tamLuu = read('src/app/chung-tu/tam-luu/page.tsx');
    expect(query).toContain('columns: CHUNG_TU_COLUMNS');
    expect(query).toContain('detailColumns: CHUNG_TU_DETAIL_COLUMNS');
    expect(duyet).toContain('columns: CHUNG_TU_COLUMNS');
    expect(duyet).toContain('detailColumns: CHUNG_TU_DETAIL_COLUMNS');
    expect(tamLuu).toContain('columns: CHUNG_TU_TEMPORARY_COLUMNS');
    expect(tamLuu).toContain('detailColumns: CHUNG_TU_DETAIL_COLUMNS');
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1311 (phương án A, đúng gốc): bổ sung số hóa đơn trên dòng chi tiết
 * chứng từ ở Duyệt + Tạm lưu (Approval/MyTemporaryCrkdj gốc), khóa
 * crkmxId = kf_crkmx.Id của dòng chi tiết, chỉ khi fph trống.
 * Trang truy vấn chung-tu (Query gốc) chỉ xem — bỏ nút hỏng
 * crkmxId:'Id' trên lưới chính (ReceiptMain không có Id/crkmxId/fph).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const query = read('src/app/chung-tu/page.tsx');
const duyet = read('src/app/chung-tu/duyet/page.tsx');
const tamLuu = read('src/app/chung-tu/tam-luu/page.tsx');
const views = read('src/components/HerpViews.tsx');
const chungTuLib = read('src/lib/chung-tu.ts');

describe('dot-1311 Herp fph detail (phương án A)', () => {
  it('truy vấn chung-tu: không còn nút UpdateReceiptFph hỏng crkmxId Id, vẫn xem chi tiết', () => {
    expect(query).not.toContain('UpdateReceiptFph');
    expect(query).not.toContain("crkmxId: 'Id'");
    expect(query).toContain("detailAction: 'ReceiptDetail', detailParam: 'crkId'");
    expect(query).not.toContain('detailRowActions');
  });

  it.each([
    ['duyet', duyet],
    ['tam-luu', tamLuu],
  ])('%s: detailRowActions UpdateReceiptFph khóa crkmxId dòng chi tiết, prompt fph required, chỉ khi fph trống', (_name, src) => {
    expect(src).toContain('detailRowActions');
    expect(src).toContain("action: 'UpdateReceiptFph'");
    expect(src).toContain("params: { crkmxId: 'crkmxId' }");
    expect(src).not.toContain("crkmxId: 'Id'");
    expect(src).toContain("promptField: { name: 'fph', label: 'Số hóa đơn', required: true }");
    expect(src).toContain("visibleWhenEmptyField: 'fph'");
    // Cột chi tiết tường minh gồm fph (trước đây slice(0,8) cắt mất fph thứ 14);
    // nay dùng chung CHUNG_TU_DETAIL_COLUMNS ở lib/chung-tu (dot-1358+).
    expect(src).toContain('detailColumns: CHUNG_TU_DETAIL_COLUMNS');
    expect(chungTuLib).toContain("{ key: 'fph', label: 'Số hóa đơn' }");
    expect(chungTuLib).toContain("{ key: 'wzmc', label: 'Tên vật tư' }");
    expect(chungTuLib).toContain("{ key: 'sccj', label: 'Nhà sản xuất' }");
    expect(chungTuLib).not.toContain("{ key: 'crkmxId'");
  });

  it('HerpViews opt-in: detailColumns/detailRowActions/visibleWhenEmptyField, mặc định giữ hành vi cũ', () => {
    // dot-1708 fix-forward (verify dot-1701): dot-1367 đổi sang
    // HerpColumn[] (key/label + format opt-in), assert cũ stale.
    expect(views).toContain('detailColumns?: HerpColumn[]');
    expect(views).toContain('export interface HerpColumn {');
    expect(views).toContain('format?: Record<string, string>;');
    expect(views).toContain('detailRowActions?: HerpRowAction[]');
    expect(views).toContain('visibleWhenEmptyField?: string');
    // Không khai detailColumns -> fallback mọi cột dot-1686 (trước slice(0,8) cắt cột);
    // không khai detailRowActions -> không cột Thao tác chi tiết.
    expect(views).toContain('herpFallbackColumnKeys(detail.rows)');
    expect(views).not.toContain('.slice(0, 8)');
    expect(views).toContain('config.detailRowActions?.length');
    // Lọc nút theo trường trống + label dự phòng.
    expect(views).toContain('actionVisible');
    expect(views).toContain("crkmxId: 'ID chi tiết', fph: 'Số hóa đơn'");
  });

  it('refresh panel sau ghi: detail giữ source, runDetailRowAction tải lại chi tiết khi thành công', () => {
    expect(views).toContain('source?: Row');
    expect(views).toContain('rows: list, source: row');
    expect(views).toContain('async function runDetailRowAction');
    // dot-1887/1954: chỉ nạp lại khi vẫn đúng panel/ô lúc bấm ghi,
    // giữ khóa rowAction qua showDetail.
    expect(views).toContain('if (ok && detailRef.current === capturedDetail && detailFormRef.current === capturedForm)');
    expect(views).toContain('if (detail?.source) await showDetail(detail.source);');
    expect(views).toContain('Promise<boolean>');
  });

  it('trang ReceiptDetail khác không khai detailRowActions (không đổi hành vi)', () => {
    for (const rel of [
      'src/app/kho/nhap-kho/page.tsx',
      'src/app/kho/xuat-kho/page.tsx',
      'src/app/kho/xuat-truc-tiep/page.tsx',
    ]) {
      const src = read(rel);
      expect(src).toContain('ReceiptDetail');
      expect(src).not.toContain('detailRowActions');
      expect(src).not.toContain('UpdateReceiptFph');
    }
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CHUNG_TU_COLUMNS,
  CHUNG_TU_TEMPORARY_COLUMNS,
  KHO_NHAP_COLUMNS,
  KHO_XUAT_COLUMNS,
  KHO_XUAT_TRUC_TIEP_COLUMNS,
  RECEIPT_DJLX_LABELS,
  RECEIPT_DJLX_OPTIONS,
  RECEIPT_SHZT_LABELS,
  buildApprovalPayload,
} from '@/lib/chung-tu';

/**
 * dot-1367 (xếp chồng dot-1362): formatter shzt/djlx lưới chứng từ/kho.
 * Căn cứ gốc: colModel Query/Approval/MyTemporaryCrkdj.cshtml switch
 * shzt theo EnumAuditState / djlx theo EnumOutOrInStorageBillType rồi
 * trả GetDescription() — nhãn = [Description] Herp EnumDB.cs.
 * Formatter djlx gốc thiếu Slck=4 (cả 3 view) và chukuzhikeshi=7 chỉ
 * Query có; ReceiptMain vẫn trả 4/7 (alldjlx query 1,2,3,4,5,7) và
 * ddlDJLX gốc liệt kê bằng Description nên map đủ tập đó. Mã ngoài
 * map giữ nguyên mã (gốc hiện trống — không giấu dữ liệu lạ).
 * Chỉ hiển thị: payload duyệt + filter djlx dot-1362 giữ mã số.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1367 Herp shzt/djlx formatter', () => {
  it('map shzt = EnumAuditState Description đủ 0..4', () => {
    expect(RECEIPT_SHZT_LABELS).toEqual({
      '0': 'Chờ xử lý',
      '1': 'Đã duyệt',
      '2': 'Không duyệt',
      '3': 'Đã hủy',
      '4': 'Lưu tạm',
    });
  });

  it('map djlx = EnumOutOrInStorageBillType Description tập ReceiptMain 1,2,3,4,5,7', () => {
    expect(RECEIPT_DJLX_LABELS).toEqual({
      '1': 'Nhập kho ngoài',
      '2': 'Xuất kho ngoài',
      '3': 'Xuất kho trực tiếp',
      '4': 'Xuất kho theo đơn lĩnh',
      '5': 'Trả lại nội bộ',
      '7': 'Xuất kho đến khoa',
    });
    // 6/8/9/10/11 không tới được qua ReceiptMain — không map, giữ mã.
    for (const v of ['6', '8', '9', '10', '11']) {
      expect(RECEIPT_DJLX_LABELS[v]).toBeUndefined();
    }
  });

  it('mọi bộ cột chung-tu/kho mang format shzt/djlx (kế thừa qua relabel/filter)', () => {
    const sets = [
      CHUNG_TU_COLUMNS,
      CHUNG_TU_TEMPORARY_COLUMNS,
      KHO_NHAP_COLUMNS,
      KHO_XUAT_COLUMNS,
      KHO_XUAT_TRUC_TIEP_COLUMNS,
    ];
    for (const cols of sets) {
      expect(cols.find((c) => c.key === 'shzt')?.format).toBe(RECEIPT_SHZT_LABELS);
      expect(cols.find((c) => c.key === 'djlx')?.format).toBe(RECEIPT_DJLX_LABELS);
      // Cột khác không gắn format — hiển thị như cũ.
      for (const c of cols) {
        if (c.key !== 'shzt' && c.key !== 'djlx') expect(c.format).toBeUndefined();
      }
    }
  });

  it('6 trang chung-tu/kho dùng đúng bộ cột có formatter, không khai cột riêng', () => {
    const pages: Array<[string, string]> = [
      ['src/app/chung-tu/page.tsx', 'columns: CHUNG_TU_COLUMNS'],
      ['src/app/chung-tu/duyet/page.tsx', 'columns: CHUNG_TU_COLUMNS'],
      ['src/app/chung-tu/tam-luu/page.tsx', 'columns: CHUNG_TU_TEMPORARY_COLUMNS'],
      ['src/app/kho/nhap-kho/page.tsx', 'columns: KHO_NHAP_COLUMNS'],
      ['src/app/kho/xuat-kho/page.tsx', 'columns: KHO_XUAT_COLUMNS'],
      ['src/app/kho/xuat-truc-tiep/page.tsx', 'columns: KHO_XUAT_TRUC_TIEP_COLUMNS'],
    ];
    for (const [path, needle] of pages) {
      expect(read(path), path).toContain(needle);
    }
  });

  it('HerpViews: format opt-in theo cột, mã lạ/rỗng fallback formatCellValue', () => {
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('export interface HerpColumn');
    expect(views).toContain('format?: Record<string, string>');
    expect(views).toContain('columns?: HerpColumn[]');
    // dot-2094: needle cũ String(v) lạc hậu — dot-2056 production
    // chỉ khớp mã scalar trim (mảng ['1']/bool không khớp nhãn giả,
    // ' 1 ' khớp), khóa đúng hành vi hiện tại.
    expect(views).toContain("typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : ''");
    expect(views).toContain('const label = c.format[code];');
    expect(views).not.toContain('c.format[String(v)]');
    expect(views).toContain('if (label) return label;');
    expect(views).toContain('return formatCellValue(v, c.key);');
    // Lưới chính + panel chi tiết cùng qua formatColumnCell;
    // dot-1731 tra ô qua herpFallbackCellValue (biến thể casing
    // dòng muộn) — vẫn khóa đúng 2 chỗ render như cũ.
    expect(views.match(/\{formatColumnCell\(c, herpFallbackCellValue\(r, c\.key\)\)\}/g)).toHaveLength(2);
    // Không map toàn cục theo key trong HerpViews (shzt nơi khác, vd
    // điều chỉnh giá, khác enum) — chỉ cột nào khai format mới đổi.
    expect(views).not.toContain('RECEIPT_SHZT_LABELS');
    expect(views).not.toContain('RECEIPT_DJLX_LABELS');
  });

  it('không đổi payload duyệt/filter djlx dot-1362 (vẫn mã số)', () => {
    expect(buildApprovalPayload({ crkId: 9, djlx: 4, shzt: '0' }, '1')).toEqual({
      dto: { djId: 9, djlx: 4, shzt: '1' },
    });
    expect(RECEIPT_DJLX_OPTIONS.map((o) => o.value)).toEqual([
      '1', '2', '3', '4', '5', '7',
    ]);
    const nhap = read('src/app/kho/nhap-kho/page.tsx');
    expect(nhap).toContain("defaultValue: '1', options: RECEIPT_DJLX_OPTIONS");
  });
});

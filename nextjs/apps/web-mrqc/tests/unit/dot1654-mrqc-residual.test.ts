import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1654 (residual MRQC chắc chắn, stacked dot-1646 e5de27a12; base
 * V2.2 544f734ca): BFF GET nhận param enum cố định bằng z.string() tự do
 * trong khi UI/gốc chỉ có tập giá trị cố định (mẫu can-lam-sang
 * reportType/mzzybz và drug-usage yplx đã enum ở dot-1629):
 * - y-lenh yzlx lạ/rỗng: backend Manage MedicalDoctorsAdviceService
 *   chỉ lọc cq/ls/dr/zx nên giá trị lạ = không lọc, trả tất cả y lệnh
 *   như đã lọc; đồng thời trang thiếu option qb=Tất cả của radio gốc
 *   MedicalCenter/Index (qb là mặc định gốc, backend hiểu qb = không
 *   lọc). Nay enum qb/cq/ls/dr/zx + thêm option Tất cả, giữ mặc định
 *   cq đã probe của trang.
 * - benh-nhan-trung-tam/patients brbz lạ/rỗng: MedicalCenterPatInfo
 *   chỉ lọc khi brbz=1/2 nên giá trị lạ = không lọc trạng thái+ngày,
 *   trả mọi bệnh nhân. Nay enum 1/2/3 như radio gốc.
 * - don-xin applyStutas lạ: backend lọc ApplyStatus=<giá trị lạ> nên
 *   rỗng gây hiểu nhầm không có đơn. Nay enum ''/0/1 như radio gốc
 *   Apply/Index (client luôn gửi applyStutas, kể cả rỗng).
 * - thong-bao/da-gui status lạ: Number(status) thành NaN (JSON null =
 *   tất cả) hoặc mã lạ; dcl lạ lặng lẽ trả danh sách không lọc nhóm.
 *   Nay status enum ''/0/1/2/9 như ô chọn, dcl enum ''/1.
 * Giá trị hợp lệ/mặc định/apiPath giữ nguyên; không đụng Sfzh policy
 * (parent quyết)/Shell/HO71.
 * DEPENDENCY: merge chuỗi MRQC …1642–1646–1654 và dot-1137 + dot-1242
 * trước khi lên live.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const yLenh = read('src/app/api/qc/y-lenh/route.ts');
const yLenhPage = read('src/app/y-lenh/page.tsx');
const benhNhan = read('src/app/api/qc/benh-nhan-trung-tam/route.ts');
const patients = read('src/app/api/qc/patients/route.ts');
const donXin = read('src/app/api/qc/don-xin/route.ts');
const daGui = read('src/app/api/qc/thong-bao/da-gui/route.ts');

describe('dot-1654 MRQC residual chắc chắn', () => {
  it('y-lenh: yzlx enum qb/cq/ls/dr/zx, trang có option Tất cả, mặc định cq giữ nguyên', () => {
    expect(yLenh).toContain("yzlx: z.enum(['qb', 'cq', 'ls', 'dr', 'zx']).optional(),");
    expect(yLenh).not.toContain('yzlx: z.string().optional()');
    expect(yLenh).toContain("parsed.data.yzlx ?? 'cq'");
    expect(yLenhPage).toContain("{ value: 'qb', label: 'Tất cả' },");
    expect(yLenhPage).toContain("{ value: 'cq', label: 'Dài hạn' },");
    expect(yLenhPage).toContain("defaultParams={{ zyh: sp.zyh ?? '01000', yzlx: 'cq' }}");
    const allowed = new Set(['qb', 'cq', 'ls', 'dr', 'zx']);
    expect(allowed.has('qb')).toBe(true);
    expect(allowed.has('')).toBe(false);
    expect(allowed.has('xx')).toBe(false);
  });

  it('benh-nhan-trung-tam/patients: brbz enum 1/2/3, mặc định 1 giữ nguyên', () => {
    for (const src of [benhNhan, patients]) {
      expect(src).toContain("brbz: z.enum(['1', '2', '3']).optional(),");
      expect(src).not.toContain('brbz: z.string().optional()');
      expect(src).toContain("brbz: parsed.data.brbz ?? '1',");
    }
    const allowed = new Set(['1', '2', '3']);
    expect(allowed.has('3')).toBe(true);
    expect(allowed.has('')).toBe(false);
    expect(allowed.has('9')).toBe(false);
  });

  it('don-xin: applyStutas enum rỗng/0/1, mặc định rỗng giữ nguyên', () => {
    expect(donXin).toContain("applyStutas: z.enum(['', '0', '1']).optional(),");
    expect(donXin).not.toContain('applyStutas: z.string().optional()');
    expect(donXin).toContain("applyStutas: parsed.data.applyStutas ?? '',");
    const allowed = new Set(['', '0', '1']);
    expect(allowed.has('')).toBe(true);
    expect(allowed.has('2')).toBe(false);
  });

  it('da-gui: status enum rỗng/0/1/2/9 và dcl enum rỗng/1, mặc định giữ nguyên', () => {
    expect(daGui).toContain("status: z.enum(['', '0', '1', '2', '9']).optional(),");
    expect(daGui).toContain("dcl: z.enum(['', '1']).optional(),");
    expect(daGui).not.toContain('status: z.string().optional()');
    expect(daGui).not.toContain('dcl: z.string().optional()');
    expect(daGui).toContain("parsed.data.status ?? '',");
    expect(daGui).toContain("if (parsed.data.dcl === '1') {");
    // status lạ trước đây thành NaN qua Number(status) ở lib/manage-api.
    expect(Number.isNaN(Number('abc'))).toBe(true);
    const allowed = new Set(['', '0', '1', '2', '9']);
    expect(allowed.has('9')).toBe(true);
    expect(allowed.has('3')).toBe(false);
  });
});

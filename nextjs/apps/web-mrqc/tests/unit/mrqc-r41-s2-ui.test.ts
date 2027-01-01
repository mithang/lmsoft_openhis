import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 41 — S2 UI mẫu 3, chỉ src/components.
 * Rà tại nền ab61ee7bd, ba lỗi thật còn sót:
 * - OrgSwitchList: mã cơ sở toàn khoảng trắng bị ẩn ở dòng nhìn
 *   thấy (vòng 35) nhưng aria-label nút vẫn nối ", mã cơ sở    "
 *   cụt đuôi, mã đệm khoảng trắng cũng đọc kèm đệm. Nút chuyển
 *   chưa có sàn ngang 44px như nút anh em (thêm cuối className
 *   giữ chuỗi vòng 30 ghim). Khối tên trắng phía trên nhãn thay
 *   thế bị test vòng 35 ghim nguyên văn nên để residual.
 * - ToanVanHoSo: meta số nhập viện/mã loại toàn khoảng trắng
 *   (cột char đệm) là chuỗi truthy nên chặn fallback về tham số
 *   zyh/bllx đã biết chắc từ URL — ô meta hiện "—" dù trang đang
 *   mở đúng hồ sơ đó. Nhãn dữ liệu mẫu cũng chưa bẻ chuỗi liền.
 * - HangMucTypes: khung rỗng, khung mẫu chưa ghép và danh sách
 *   loại chưa có min-w-0/max-w-full + bẻ chuỗi như dòng đếm ngay
 *   trên — khối con không co được trong cột hẹp mobile.
 * Mẫu 3 giữ nguyên: header #003087, menu ngang không sidebar,
 * trắng chủ đạo, không gradient/đa màu trang trí.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const org = read('src/components/OrgSwitchList.tsx');
const toanVan = read('src/components/ToanVanHoSo.tsx');
const hangMucTypes = read('src/components/HangMucTypes.tsx');

describe('MRQC r41 S2 — OrgSwitchList mã rỗng/đệm không cụt aria-label', () => {
  it('nhãn thay thế tên rỗng vòng 35 giữ nguyên', () => {
    expect(org).toContain('Chưa có tên cơ sở');
  });

  it('mã cơ sở toàn khoảng trắng không nối vào aria-label nút', () => {
    expect(org).toContain("${org.code?.trim() ? `, mã cơ sở ${org.code.trim()}` : ''}");
    expect(org).not.toContain("${org.code ? `, mã cơ sở ${org.code}` : ''}");
  });

  it('nút chuyển cơ sở đích chạm tối thiểu 44px hai chiều', () => {
    expect(org).toContain('} min-w-[44px]`}');
    expect(org).toContain(
      'className={`min-h-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md bg-[#003087] px-4 py-2',
    );
  });
});

describe('MRQC r41 S2 — ToanVanHoSo meta trắng lùi về tham số đã biết', () => {
  it('số nhập viện/mã loại meta toàn khoảng trắng dùng tham số URL', () => {
    expect(toanVan).toContain('{metaValue(data.meta.zyh?.trim() ? data.meta.zyh : zyh)}');
    expect(toanVan).toContain('{metaValue(data.meta.bllx?.trim() ? data.meta.bllx : bllx)}');
    expect(toanVan).not.toContain('data.meta.zyh || zyh');
    expect(toanVan).not.toContain('data.meta.bllx || bllx');
  });

  it('nhãn dữ liệu mẫu co/bẻ chuỗi liền, giữ role=note', () => {
    expect(toanVan).toContain(
      'className="mx-4 mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-l-4 border-[#003087] bg-white px-4 py-3 text-sm font-medium text-slate-900"',
    );
  });
});

describe('MRQC r41 S2 — HangMucTypes khung rỗng/chưa ghép không tràn mobile', () => {
  it('khung rỗng và khung chưa ghép có min-w-0 + bẻ chuỗi liền', () => {
    expect(hangMucTypes).toContain(
      '<p className="min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700" role="status">',
    );
    expect(hangMucTypes).toContain(
      '<p className="mt-3 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status">',
    );
    expect(hangMucTypes).not.toContain(
      '<p className="rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-700" role="status">',
    );
  });

  it('danh sách loại co được trong cột hẹp', () => {
    expect(hangMucTypes).toContain('<ul className="flex min-w-0 max-w-full flex-col gap-2">');
  });
});

describe('MRQC r41 S2 — mẫu 3 khóa regression', () => {
  it('một xanh #003087, không gradient, không chữ dưới 16px ở ô nhập', () => {
    for (const src of [org, toanVan, hangMucTypes]) {
      expect(src).toContain('#003087');
      expect(src).not.toContain('gradient');
      expect(src).not.toMatch(/\btext-xs\b/);
    }
  });
});

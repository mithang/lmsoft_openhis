import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-3358 slice 4/6 vòng 3 web-base-web: bảng/CRUD dùng chung
 * premium ocean. Khóa: đích chạm >=44px, header xanh biển đậm chữ
 * trắng sticky, zebra nhẹ, trạng thái tải/rỗng/lỗi có nút thử lại
 * tiếng Việt có dấu, mobile cuộn trong khung (không tràn ngang
 * trang), focus ring ocean. Chỉ class riêng .his-crud-* trong
 * globals phần bảng — không đụng Shell/home/login/base-actions.
 */
const crud = readFileSync('src/components/BaseCrudClient.tsx', 'utf8');
const browse = readFileSync('src/components/ServerPagedBrowse.tsx', 'utf8');
const css = readFileSync('src/app/globals.css', 'utf8');

describe('dot-3358 BaseCrudClient premium ocean', () => {
  it('nút/ô nhập đích chạm >=44px, không còn 40px, focus-visible ring ocean', () => {
    expect(crud).not.toContain('min-h-[40px]');
    expect(crud).toContain("'min-h-[44px] w-full");
    expect(crud).toContain('min-h-[44px] min-w-[44px]');
    expect(crud).toContain('focus-visible:ring-[var(--his-ocean-accent)]');
    expect(crud).toContain('const btnDangerCls =');
    expect(crud).toContain('className={btnDangerCls}');
  });

  it('bảng: vùng cuộn có nhãn + focus được, header scope=col, class riêng', () => {
    expect(crud).toContain('className="his-crud-table his-crud-scroll');
    expect(crud).toContain('role="region"');
    expect(crud).toContain('tabIndex={0}');
    expect(crud).toContain('scope="col"');
    expect(crud).toContain('bg-[image:var(--his-gradient-thead)] text-white');
    // Mobile: bảng min-width trong khung cuộn, trang không tràn ngang.
    expect(crud).toContain('min-w-[560px] w-full');
  });

  it('trạng thái tải có spinner; lỗi tải có nút thử lại ngay trong bảng', () => {
    expect(crud).toContain('className="his-crud-spinner"');
    expect(crud).toContain('Đang tải dữ liệu thật…');
    expect(crud).toContain("emptyState === 'load-error'");
    expect(crud).toContain('Không tải được danh sách. Vui lòng kiểm tra kết nối rồi bấm');
    // Nút thử lại trong ô rỗng dùng cùng đường reloadLatest như banner.
    const cellRetry = crud.slice(crud.indexOf("emptyState === 'load-error' ? ("));
    expect(cellRetry).toContain('void reloadLatest()');
    expect(cellRetry).toContain('Tải lại danh sách');
    expect(crud).toContain('Không tìm thấy bản ghi phù hợp với điều kiện lọc hiện tại.');
    expect(crud).toContain('Chưa có dữ liệu.');
  });
});

describe('dot-3358 ServerPagedBrowse premium ocean', () => {
  it('không còn teal; link chi tiết >=44px màu ocean, focus ring', () => {
    expect(browse).not.toContain('teal-');
    expect(browse).toContain('min-h-[44px] min-w-[44px] items-center justify-center');
    expect(browse).toContain('text-[var(--his-ocean-primary)]');
    expect(browse).toContain('focus-visible:ring-[var(--his-ocean-accent)]');
  });

  it('bảng bọc class dùng chung; rỗng có nút xóa điều kiện + tải lại', () => {
    expect(browse).toContain('<div className="his-crud-table max-w-full">');
    expect(browse).toContain('Xóa điều kiện tìm và tải lại');
    expect(browse).toContain('void fetchPage(defaultParams, 1)');
    // Lỗi tải vẫn qua ErrorState có retry sẵn.
    expect(browse).toContain('onRetry={() => void fetchPage(params, page)}');
  });
});

describe('dot-3358 globals phần bảng (class riêng)', () => {
  it('sticky header xanh biển đậm chữ trắng, zebra, hover', () => {
    expect(css).toContain('.his-crud-table thead th {');
    expect(css).toContain('position: sticky;');
    expect(css).toContain('background: var(--his-gradient-thead);');
    expect(css).toContain('.his-crud-table tbody tr:nth-child(even)');
    expect(css).toContain('background-color: var(--his-ocean-bg);');
    expect(css).toContain('.his-crud-table tbody tr:hover');
  });

  it('khung cuộn kiểm soát mobile, focus ring, reduced-motion, print', () => {
    expect(css).toContain('.his-crud-scroll,');
    expect(css).toContain('overscroll-behavior: contain;');
    expect(css).toContain('.his-crud-scroll:focus-visible');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@keyframes his-crud-spin');
    // Cân bằng ngoặc khối CSS thêm mới (bài học build vỡ vì khối chưa đóng).
    expect(css.split('{').length).toBe(css.split('}').length);
    expect(css).not.toContain('<<<<<<<');
    expect(css).not.toContain('>>>>>>>');
  });
});

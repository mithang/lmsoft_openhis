import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-3380 slice 5/6 vòng 6 web-base-web: bảng/CRUD/biểu mẫu dùng
 * chung premium ocean + trắng (senior tự duyệt, workflow 6 bước).
 * Trước đây: ô lọc/nút bảng BaseCrudClient chỉ cao 40px (biểu mẫu
 * 44px nhờ replace), viền ô nhập tint #d7e6ef chỉ 1,28:1 trên trắng,
 * focus chỉ ring mờ, nút Xóa giống hệt nút Sửa, vùng bảng không có
 * nhãn/focus được, đầu cột thiếu scope, rỗng do lỗi tải không có nút
 * thử lại trong bảng, ChargeFeeBrowse/ClientsDataPanel/DetailGroups
 * còn slate rời rạc và bảng không dùng class chung. Khóa: đích chạm
 * >=44x44px, focus outline đặc ocean, tương phản AA (viền điều
 * khiển #5f8dab 3,57:1, chữ phụ #476274 6,43:1, danger #b91c1c
 * 6,47:1 trên trắng), tiếng Việt có dấu, không đổi nghiệp vụ/API,
 * không đụng Shell/trang chủ/login/favicon/manifest.
 */
const read = (path: string) => readFileSync(path, 'utf8');
const crud = read('src/components/BaseCrudClient.tsx');
const browse = read('src/components/ServerPagedBrowse.tsx');
const charge = read('src/components/ChargeFeeBrowse.tsx');
const clients = read('src/components/ClientsDataPanel.tsx');
const detail = read('src/components/DetailGroups.tsx');
const css = read('src/app/globals.css');
const shared = [crud, browse, charge, clients, detail];

describe('dot-3380 BaseCrudClient bảng/CRUD/biểu mẫu', () => {
  it('mọi đích chạm >=44x44px, không còn 40px hay replace nâng cấp', () => {
    expect(crud).not.toContain('min-h-[40px]');
    expect(crud).toContain("'min-h-[44px] w-full");
    expect(crud.match(/min-h-\[44px\] min-w-\[44px\]/g)?.length).toBeGreaterThanOrEqual(4);
    expect(crud).toContain('const formInputCls = inputCls;');
    expect(crud).toContain('const formBtnCls = btnCls;');
    // Ô tích biểu mẫu có vùng chạm 44px quanh ô, nhãn tích focus-within.
    expect(crud).toContain('flex min-h-[44px] min-w-[44px] cursor-pointer items-center');
    expect(crud).toContain('focus-within:outline-[#003087]');
  });

  it('viền điều khiển xám #768692 + focus outline đặc #003087 + placeholder AA', () => {
    expect(crud).toContain('border border-[#768692] bg-white');
    expect(crud).toContain('focus-visible:outline-2');
    expect(crud).toContain('focus-visible:outline-[#003087]');
    expect(crud).toContain('focus-visible:ring-[#003087]');
    expect(crud).toContain('placeholder:text-[#425466]');
    // Chữ ô nhập 16px mobile, 14px từ sm.
    expect(crud).toContain('text-base text-[#1f2a33]');
    expect(crud).toContain('sm:text-sm');
  });

  it('nút Xóa danger riêng, lỗi trường đỏ đậm AA', () => {
    expect(crud).toContain('const btnDangerCls =');
    expect(crud).toContain('className={btnDangerCls}');
    expect(crud).toContain('border-red-700 bg-white');
    expect(crud).toContain('text-red-700');
    expect(crud).toContain('focus-visible:outline-red-700');
  });

  it('bảng: vùng cuộn có nhãn + focus được, scope=col, spinner, thử lại khi lỗi tải', () => {
    expect(crud).toContain('his-crud-table his-crud-scroll w-full max-w-full');
    expect(crud).toContain('role="region"');
    expect(crud).toContain('aria-label={`Bảng dữ liệu: ${config.title}`}');
    expect(crud).toContain('tabIndex={0}');
    expect(crud).toContain('scope="col"');
    expect(crud).toContain('className="his-crud-spinner"');
    expect(crud).toContain('Đang tải dữ liệu thật…');
    const cellRetry = crud.slice(crud.indexOf("emptyState === 'load-error' ? ("));
    expect(cellRetry).toContain('void reloadLatest()');
    expect(cellRetry).toContain('Tải lại danh sách');
    expect(crud).toContain('Không tải được danh sách. Vui lòng kiểm tra kết nối rồi bấm');
  });
});

describe('dot-3380 bảng/biểu mẫu dùng chung còn lại', () => {
  it('ServerPagedBrowse + ChargeFeeBrowse: viền xám, focus #003087, bảng trắng full chiều rộng', () => {
    for (const src of [browse, charge]) {
      expect(src).toContain('his-crud mt-4');
      expect(src).toContain('border-[#768692]');
      expect(src).toContain('focus-visible:outline-[#003087]');
      expect(src).toContain('className={mau3TableCls}');
      expect(src).not.toContain('gradient');
      expect(src).not.toContain('min-h-[40px]');
    }
    // Placeholder tiếng Việt đủ dấu (dot-3398; neo cũ không dấu đã stale).
    expect(charge).toContain('placeholder="Ví dụ: 04, Phí xét nghiệm…"');
  });

  it('ClientsDataPanel: bảng region/scope/caption, summary + ô tìm 44px focus rõ', () => {
    expect(clients).toContain('his-crud-table his-crud-scroll');
    expect(clients).toContain('aria-label="Bảng cơ sở cấp cao nhất"');
    expect(clients).toContain('<caption className="sr-only">Cơ sở cấp cao nhất</caption>');
    expect(clients).toContain('scope="col"');
    expect(clients).toContain('min-w-[560px] w-full');
    expect(clients).toContain('border-[#768692]');
    expect(clients).toContain('focus-visible:outline-[#003087]');
    expect(clients).not.toContain('min-w-[240px]');
  });

  it('DetailGroups: thẻ trắng viền xám mẫu 3, nhãn phụ + giá trị AA', () => {
    expect(detail).toContain('border-[#d8dde0]');
    expect(detail).toContain('bg-white');
    expect(detail).toContain('text-[#003087]');
    expect(detail).toContain('text-[#4c6272]');
    expect(detail).toContain('text-[#212b32]');
    expect(detail).not.toContain('gradient');
    expect(detail).not.toContain('slate-');
  });

  it('không còn slate rời rạc trong component dùng chung của slice', () => {
    for (const src of shared) {
      expect(src).not.toMatch(/text-slate-|border-slate-|bg-slate-/);
    }
  });
});

describe('dot-3380 globals phần bảng/form', () => {
  it('token viền điều khiển mẫu 3 ở :root hợp nhất + his-btn/his-input 44px focus đặc placeholder AA', () => {
    // Vòng 41 S2: vòng 40 S3b hợp nhất :root, viền điều khiển nay
    // trỏ về xám mẫu 3 #768692 (3,75:1 trên trắng), không còn giá
    // trị ocean #5f8dab tự mang màu riêng.
    expect(css).toContain('--his-mau3-control-border: #768692;');
    expect(css).toContain('--his-control-border: var(--his-mau3-control-border);');
    expect(css).not.toContain('--his-control-border: #5f8dab;');
    expect(css).toContain('--his-ocean-primary: var(--his-mau3-blue);');
    expect(css).toContain('border: 1px solid var(--his-control-border);');
    // Đích chạm his-btn và his-input cùng tối thiểu 44px chiều cao.
    expect(css.match(/min-height: 44px;/g)?.length).toBeGreaterThanOrEqual(2);
    expect(css).toContain('min-width: 44px;');
    expect(css).toContain(':where(.his-input:focus-visible, .his-btn:focus-visible, .his-btn-primary:focus-visible)');
    expect(css).toContain('outline: 2px solid var(--his-ocean-primary);');
    expect(css).toContain('.his-crud :where(input, textarea)::placeholder');
    expect(css).toContain("input[type='checkbox']");
    expect(css).toContain('.his-crud :where(summary):focus-visible');
  });

  it('CSS cân bằng ngoặc, không dấu vết xung đột hợp nhất', () => {
    expect(css.split('{').length).toBe(css.split('}').length);
    expect(css).not.toContain('<<<<<<<');
    expect(css).not.toContain('>>>>>>>');
  });
});

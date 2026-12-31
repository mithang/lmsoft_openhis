import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 35 slice S4 web-base-web — bỏ màu mè theo mẫu 3 người dùng
 * đã chọn (tham chiếu NHS/TrakCare): trắng/xám, một xanh duy nhất
 * #003087 (hover #00215c cùng họ), mực #212b32, chữ phụ #4c6272,
 * viền #d8dde0, nền xám #f0f4f5, viền điều khiển #768692. Cấm
 * gradient, thẻ nhiều màu, chip/badge màu, bo góc lớn, bóng nặng
 * trong các component còn lại thuộc phạm vi S4. Đỏ chỉ còn cho
 * lỗi và thao tác phá hủy (ngữ nghĩa an toàn, không trang trí):
 * nền đỏ nhạt bị bỏ, chữ/viền đỏ giữ để không mất tín hiệu lỗi.
 * Quy trình sáu bước: (1) Planning: rà từng component, đối chiếu
 * mẫu 3 đã áp ở web-base-hosp; senior tự duyệt bảng màu trên,
 * giữ nguyên chức năng/API/data-testid/nhãn truy cập/đích chạm
 * ≥44px. (2) Review kế hoạch: chỉ sửa 9 component được giao +
 * test này; không đụng Shell/globals/Login/BaseCrud/ServerPaged/
 * ChargeFeeBrowse. (3) Development: thay token ocean/gradient
 * bằng màu đặc mẫu 3, bỏ vạch màu trên đỉnh thẻ, điểm nhấn trang
 * trí, huy hiệu/chip đếm mục và mã thành chữ thường, hộp thoại
 * bỏ huy hiệu màu. (4) Testing: test này targeted, không
 * build/login/POST thật. (5) Review kết quả: diff chỉ đổi lớp
 * trình bày và phần tử trang trí aria-hidden. (6) Publishing:
 * parent merge/push, worker chỉ commit trên nhánh
 * dot-r35-baseweb-s4-components.
 * Residual trung thực: các khóa cũ còn khóa chuỗi ocean/gradient
 * của những component này sẽ đỏ và cần parent/slice sở hữu cập
 * nhật khi gộp mẫu 3; chưa kiểm live trong slice này, web-checker
 * của vòng cần chụp desktop + di động xác nhận trắng/xám một xanh.
 */

const appRoot = join(__dirname, '..', '..');
const read = (name: string) =>
  readFileSync(join(appRoot, 'src/components', name), 'utf8');

const FILES = [
  'AppOrgAuthClient.tsx',
  'OrgsClient.tsx',
  'TopOrgsClient.tsx',
  'SystemAppsClient.tsx',
  'ClientsDataPanel.tsx',
  'DetailGroups.tsx',
  'DiagnoseLookup.tsx',
  'OceanConfirmDialog.tsx',
  'BaseDot160Tools.tsx',
] as const;

// Vòng 54 S1: thêm xám kẻ dòng/khóa nút #e5e9ec, viền #d0d7de
// và chữ khóa #425466 của vòng 53 S4; vẫn trắng/xám một xanh.
const PALETTE = new Set([
  '#003087',
  '#00215c',
  '#212b32',
  '#425466',
  '#4c6272',
  '#768692',
  '#d0d7de',
  '#d8dde0',
  '#e5e9ec',
  '#f0f4f5',
]);

describe('vòng 35 S4 — component còn lại theo mẫu 3', () => {
  it.each(FILES)('%s: không gradient/token ocean/bo lớn/bóng nặng', (name) => {
    const src = read(name);
    expect(src).not.toContain('gradient');
    expect(src).not.toContain('--his-ocean-');
    expect(src).not.toContain('--his-gradient-');
    expect(src).not.toContain('--his-radius-');
    expect(src).not.toContain('--his-shadow-');
    expect(src).not.toContain('--his-control-border');
    expect(src).not.toContain('rounded-full');
    expect(src).not.toMatch(/rounded-(lg|xl|2xl|3xl)\b/);
    expect(src).not.toMatch(/shadow-\[0_/);
    expect(src).not.toContain('bg-red-50');
    expect(src).not.toContain('his-dialog-badge');
  });

  it.each(FILES)('%s: chỉ dùng bảng màu mẫu 3', (name) => {
    const hexes = read(name).match(/#[0-9a-fA-F]{6}/g) ?? [];
    for (const hex of hexes) expect(PALETTE.has(hex.toLowerCase())).toBe(true);
  });

  it('tám component tự trình bày dùng xanh đặc #003087, hover #00215c', () => {
    for (const name of FILES.filter((f) => f !== 'TopOrgsClient.tsx')) {
      expect(read(name)).toContain('#003087');
    }
    expect(read('ClientsDataPanel.tsx')).toContain('hover:bg-[#00215c]');
    expect(read('OceanConfirmDialog.tsx')).toContain('hover:bg-[#00215c]');
    expect(read('BaseDot160Tools.tsx')).toContain(
      'bg-[#003087] px-4 py-2 text-sm font-semibold text-white shadow-none',
    );
    // Vòng 39 S2: đầu bảng xám nhạt chữ tối như bảng CRUD chính
    // (mẫu 3 trắng trong), bỏ mảng xanh đậm trong bảng.
    expect(read('ClientsDataPanel.tsx')).toContain(
      '<thead className="bg-[#f0f4f5] text-[#212b32]">',
    );
    expect(read('BaseDot160Tools.tsx')).toContain(
      '<thead className="bg-[#f0f4f5] text-[#212b32]">',
    );
  });

  it('TopOrgsClient không tự khai màu, thừa hưởng lưới dùng chung', () => {
    const src = read('TopOrgsClient.tsx');
    expect(src).toContain('BaseCrudClient');
    expect(src).not.toMatch(/#[0-9a-fA-F]{6}/);
    expect(src).not.toContain('className');
  });

  it('chip/huy hiệu thành chữ thường, bỏ vạch và điểm nhấn trang trí', () => {
    const clients = read('ClientsDataPanel.tsx');
    expect(clients).toContain(
      'font-mono text-[13px] font-bold text-[#003087]">{code}</span>',
    );
    expect(clients).not.toContain('absolute inset-x-0 top-0');
    expect(clients).not.toContain('h-2 w-2 shrink-0');
    const detail = read('DetailGroups.tsx');
    expect(detail).not.toContain('absolute inset-x-0 top-0');
    expect(detail).not.toContain('h-1.5 w-1.5');
    expect(detail).toContain('mục thông tin');
    const diagnose = read('DiagnoseLookup.tsx');
    expect(diagnose).toContain(
      'data-testid="chan-doan-row" className="font-mono text-[13px] font-bold text-[#003087]"',
    );
    expect(diagnose).not.toContain('absolute inset-x-0 top-0');
    expect(read('BaseDot160Tools.tsx')).not.toContain(
      'absolute inset-x-0 top-0',
    );
  });

  it('hộp thoại: mức độ là chữ thường, đỏ chỉ cho phá hủy', () => {
    const dialog = read('OceanConfirmDialog.tsx');
    expect(dialog).toContain('Thao tác phá hủy — cần xác nhận');
    expect(dialog).toContain('Cần xác nhận trước khi tiếp tục');
    expect(dialog).toContain("border-l-red-700 text-red-800");
    expect(dialog).toContain("border-l-[#003087] text-[#212b32]");
    expect(dialog).toContain('bg-red-700');
    expect(dialog).toContain('data-testid="ocean-confirm-dialog"');
    expect(dialog).toContain('role="alertdialog"');
  });

  it('giữ nguyên data-testid và đích chạm tối thiểu 44px', () => {
    expect(read('AppOrgAuthClient.tsx')).toContain(
      'data-testid="app-org-auth-error"',
    );
    expect(read('DiagnoseLookup.tsx')).toContain('data-testid="chan-doan-total"');
    expect(read('DetailGroups.tsx')).toContain('data-testid="detail-groups"');
    for (const name of FILES.filter((f) => f !== 'TopOrgsClient.tsx')) {
      expect(read(name)).toContain('min-h-[44px]');
    }
  });
});

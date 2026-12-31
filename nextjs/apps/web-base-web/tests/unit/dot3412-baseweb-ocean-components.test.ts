import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-3412 slice 4/6 vòng 11 web-base-web (workflow 6 bước:
 * Planning — nghiên cứu mẫu HIS/EMR (Epic/Oracle Health, athena,
 * OpenMRS): bảng dữ liệu dày đầu bảng nổi, banner trạng thái
 * tải/rỗng/lỗi có hướng dẫn + hành động thử lại, đích chạm ≥44px,
 * focus-visible rõ; rà soát cho thấy BaseCrud/Orgs/SystemApps/
 * AppOrgAuth đã premium, khoảng trống thật ở DiagnoseLookup,
 * BaseDot160Tools (slate), ClientsDataPanel (tải/rỗng trơn),
 * LogoutButton, DetailGroups, VisitNumChart, OceanConfirmDialog;
 * Review — senior tự approve đúng 7 component trên, không Shell/
 * LoginForm, không đổi logic/API/form-binding (nút thử lại chẩn
 * đoán gọi lại đúng load(appliedQ, page) sẵn có); Development —
 * token ocean/trắng, thẻ trạng thái, vùng cuộn bảng focus được;
 * Testing — test này + targeted liên quan; Review — diff chỉ
 * components + test; Publishing — parent merge, không tự push).
 * Cập nhật vòng 41 S3b: S4 vòng 41 đã sửa nguồn LogoutButton
 * theo mẫu 3 (hộp lỗi nền trắng, đỏ lỗi chỉ ở viền/chữ như mọi
 * hộp lỗi khác của cổng), nên guard này khóa hộp lỗi đăng xuất
 * border-red-200 bg-white + text-red-800 (#991b1b trên #ffffff
 * = 8,31:1, đạt AA chữ thường ≥4,5:1) và cấm nền hồng bg-red-50
 * quay lại lớp thật (chú thích trong nguồn vẫn được nhắc tên lớp
 * cũ để giải thích); guard kèm tính tương phản thật, không hạ
 * ngưỡng, không sửa component/globals.css.
 */
const read = (path: string) => readFileSync(path, 'utf8');
const diagnose = read('src/components/DiagnoseLookup.tsx');
const dot160 = read('src/components/BaseDot160Tools.tsx');
const clients = read('src/components/ClientsDataPanel.tsx');
const logout = read('src/components/LogoutButton.tsx');
const detail = read('src/components/DetailGroups.tsx');
const visit = read('src/components/VisitNumChart.tsx');
const confirm = read('src/components/OceanConfirmDialog.tsx');
const all = [diagnose, dot160, clients, logout, detail, visit, confirm];

/** Tương phản WCAG thật từ mã màu (vòng 41 S3). */
function contrast(foreground: string, background: string): number {
  const luminance = (hex: string) => {
    const value = hex.replace('#', '');
    const channel = (index: number) => {
      const srgb = parseInt(value.slice(index, index + 2), 16) / 255;
      return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
  };
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe('dot-3412 components mẫu 3 web-base-web (cập nhật vòng 41 S3b)', () => {
  it('không còn slate/token ocean/gradient, một xanh #003087 trên trắng/xám', () => {
    for (const src of [diagnose, dot160, clients, logout, detail]) {
      // Chỉ cấm lớp màu slate thật, không tính chữ trong chú thích.
      expect(src).not.toMatch(/(?:^|[\s"'])(?:bg|text|border|ring)-slate-/);
    }
    for (const src of all) {
      expect(src).toContain('#003087');
      expect(src).not.toContain('--his-ocean-');
      expect(src).not.toContain('bg-gradient');
    }
  });

  it('trạng thái tải/rỗng/lỗi là thẻ có vai trò + hướng dẫn/thử lại', () => {
    expect(diagnose).toContain('data-testid="chan-doan-retry"');
    expect(diagnose).toContain('onClick={() => { pendingResultFocusRef.current = true; void load(appliedQ, page); }}');
    expect(diagnose).toContain('his-crud-spinner');
    expect(diagnose).toContain('aria-busy={loading || undefined}');
    expect(diagnose).toContain('Thử mã ICD-10 ngắn hơn');
    expect(dot160).toContain('chưa có dòng tỉ lệ BHYT nào');
    expect(clients).toContain('his-crud-spinner');
    // Vòng 74 S2: hộp rỗng viền liền mẫu 3, bỏ viền đứt.
    expect(clients).toContain('rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white');
    expect(clients).not.toContain('border-dashed');
    expect(detail).toContain('data-testid="detail-groups-empty"');
    // Hộp lỗi đăng xuất mẫu 3 (S4 vòng 41): nền trắng bg-white
    // (#ffffff), viền border-red-200, chữ text-red-800 (#991b1b
    // trên #ffffff = 8,31:1, đạt AA chữ thường ≥4,5:1); cấm nền
    // hồng bg-red-50 quay lại — bỏ chú thích trước khi kiểm tra
    // vì chú thích trong nguồn nhắc tên lớp cũ để giải thích,
    // chỉ lớp thật trong mã mới bị cấm.
    expect(logout).toContain('border border-[#d8dde0] border-l-4 border-l-red-700 bg-white'); // vòng 68 S2: vạch trái đỏ, bỏ viền hồng mỏng
    expect(logout).toContain('text-red-800');
    const logoutCode = logout.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(logoutCode).not.toContain('bg-red-50');
    expect(contrast('#991b1b', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    // Chữ nút đăng xuất #003087 trên trắng = 11,85:1.
    expect(contrast('#003087', '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('bảng/vùng cuộn focus được, phân trang có nav, đích chạm ≥44px', () => {
    expect(diagnose).toContain('<nav aria-label="Phân trang danh mục chẩn đoán"');
    expect(diagnose).toContain('aria-label="Bảng danh mục chẩn đoán, cuộn ngang để xem thêm cột"');
    expect(dot160).toContain('<thead className="bg-[#f0f4f5] text-[#212b32]">');
    expect(dot160).toContain('scope="col"');
    expect(visit).toContain('aria-label="Bảng số lượng người khám theo tháng"');
    // DetailGroups chỉ-đọc, không phần tử tương tác nên không áp 44px/focus.
    for (const src of [diagnose, dot160, clients, logout, visit, confirm]) {
      expect(src).toContain('min-h-[44px]');
      expect(src).toContain('focus-visible:outline');
    }
    expect(confirm).toContain('min-w-[44px]');
    expect(logout).toContain('min-w-[44px]');
  });

  it('không đổi logic/API/form-binding cốt lõi', () => {
    expect(diagnose).toContain('fetch(`/api/danh-muc/chan-doan?${qs}`)');
    expect(dot160).toContain("bffGet('SysChargeItem_GetYbbxblData'");
    expect(dot160).toContain("bffPost('Staff_OutpatientExport'");
    expect(logout).toContain("fetch('/api/auth/logout', { method: 'POST' })");
  });
});

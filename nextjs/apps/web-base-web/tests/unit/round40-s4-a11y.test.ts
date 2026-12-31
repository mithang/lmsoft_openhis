import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 40 slice S4 web-base-web — khả năng tiếp cận trong
 * src/components (trừ Shell.tsx và globals.css của slice khác).
 * Quy trình sáu bước: (1) Planning: rà tương phản chữ/nút, vùng
 * bấm dưới 44px, nhãn aria và focus hiển thị trên 15 component.
 * Kết quả rà: vùng bấm đều tối thiểu 44px (nút dùng chung
 * AppButton tự khai min-h-[44px]), chữ thường đạt AA; còn bốn
 * lỗi thật. (a) Nút tìm ở ChargeFeeBrowse/ServerPagedBrowse dùng
 * loading={loading} của AppButton: khi tải, nút bị disabled gốc
 * (đang giữ tiêu điểm thì tiêu điểm rơi về body) và mờ
 * disabled:opacity-50 — chữ trắng trên nền #003087 pha 50% trên
 * trắng chỉ còn tương phản 2,92:1, dưới AA 4,5:1, kèm biểu tượng
 * đồng hồ cát trang trí. Trong khi đó Enter trong ô tìm vẫn gửi
 * lại được lúc đang tải (chủ ý dot-1945, có chốt yêu cầu mới nhất)
 * nên khóa nút là không nhất quán: bỏ loading gốc, giữ nút bấm
 * được, khai aria-busy để trình đọc màn hình biết đang tải, nhãn
 * nút giữ nguyên để nhận diện nhất quán. (b) Nút tìm chẩn đoán
 * chưa khai aria-busy khi đang tải như các nút gửi khác. (c) 17
 * nút/liên kết ở AppOrgAuthClient/OrgsClient/SystemAppsClient/
 * VisitNumChart dùng focus-visible:outline-none kèm ring (bóng
 * hộp): ở chế độ forced-colors (Windows High Contrast) bóng bị hệ
 * thống bỏ và outline-none của Tailwind thắng quy tắc focus
 * Highlight trong globals.css do độ đặc hiệu cao hơn, nên tiêu
 * điểm biến mất hoàn toàn — trả outline đặc 2px #003087 kèm ring
 * như các component còn lại. (d) AppButton dùng chung cũng chỉ có
 * ring; các nơi gọi chưa tự khai outline (nút gửi đăng nhập, đăng
 * xuất, tìm/xóa/phân trang chẩn đoán) mất focus ở forced-colors
 * như trên — khai outline tường minh tại nơi gọi trong phạm vi
 * slice. (e) Nút Xem chi tiết cơ sở/ứng dụng khai aria-controls
 * trỏ tới panel chưa tồn tại khi panel đang đóng (mọi dòng đều
 * trỏ tới id vắng mặt) — chỉ khai aria-controls khi panel của
 * chính dòng đó đang mở, đúng mẫu ChargeFeeBrowse đã làm.
 * Senior tự duyệt: chỉ đổi trình bày/ngữ nghĩa truy cập, không
 * đổi API/nghiệp vụ/data-testid/điều kiện gửi lại khi đang tải.
 * (2) Review kế hoạch: cập nhật tương đương hai khóa cũ khóa
 * chuỗi aria-controls tĩnh (round13-s3, round20-s3), không nới
 * điều kiện chặn nào. (3) Development như trên. (4) Testing:
 * test này đỏ trước, xanh sau, chạy targeted vitest; không
 * build/login/POST thật trong slice. (5) Review kết quả: đếm lại
 * loading={loading}/focus-visible:outline-none toàn components
 * bằng chính test này. (6) Publishing: worker chỉ commit trên
 * nhánh dot-r40-baseweb-s4-a11y, parent merge/push.
 * Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
 * hay forced-colors thật (không có trong VM) và chưa kiểm live;
 * web-checker live của vòng cần xác nhận bằng bàn phím thật:
 * bấm nút tìm rồi chờ tải xong tiêu điểm vẫn ở nút, chữ nút đọc
 * rõ lúc đang tải, Tab qua nút Xem chi tiết/Đăng xuất thấy vòng
 * focus, panel chi tiết đóng thì nút không còn aria-controls.
 */

const appRoot = join(__dirname, '..', '..');
const compRoot = join(appRoot, 'src', 'components');
const read = (name: string) => readFileSync(join(compRoot, name), 'utf8');

const componentFiles = readdirSync(compRoot).filter(
  (f) => f.endsWith('.tsx') && f !== 'Shell.tsx',
);
const allComponents = componentFiles.map((f) => read(f)).join('\n');

/** Tương phản chữ trắng trên nền #003087 pha opacity trên trắng. */
function blendedButtonContrast(opacity: number): number {
  const bg = [0, 48, 135].map((c) => Math.round(c * opacity + 255 * (1 - opacity)));
  const linear = bg.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  return 1.05 / (lum + 0.05);
}

describe('vòng 40 S4 a11y — nút tìm khi đang tải', () => {
  it('opacity-50 của loading gốc không đạt AA nên không dùng loading={loading}', () => {
    expect(blendedButtonContrast(0.5)).toBeLessThan(4.5);
    expect(blendedButtonContrast(0.5)).toBeCloseTo(2.92, 1);
    expect(allComponents).not.toContain('loading={loading}');
  });

  it('ChargeFeeBrowse và ServerPagedBrowse khai aria-busy, giữ nhãn nút', () => {
    const charge = read('ChargeFeeBrowse.tsx');
    expect(charge).toContain(
      '<AppButton type="submit" aria-busy={loading || undefined} className={mau3PrimaryBtnCls}>',
    );
    expect(charge).toContain('Tìm nhóm thu phí');
    const paged = read('ServerPagedBrowse.tsx');
    expect(paged).toContain(
      '<AppButton type="submit" aria-busy={loading || undefined} className={mau3PrimaryBtnCls}',
    );
  });

  it('nút tìm chẩn đoán khai aria-busy khi đang tải', () => {
    const diagnose = read('DiagnoseLookup.tsx');
    expect(diagnose).toContain(
      '<AppButton type="submit" data-testid="chan-doan-search-button" aria-label="Tìm kiếm chẩn đoán" aria-busy={loading || undefined}',
    );
  });
});

describe('vòng 40 S4 a11y — focus hiển thị cả ở forced-colors', () => {
  it('không còn focus-visible:outline-none chỉ kèm ring trong components', () => {
    expect(allComponents).not.toContain('focus-visible:outline-none');
  });

  it('bốn file từng chỉ có ring nay có outline đặc kèm ring', () => {
    for (const name of [
      'AppOrgAuthClient.tsx',
      'OrgsClient.tsx',
      'SystemAppsClient.tsx',
      'VisitNumChart.tsx',
    ]) {
      expect(read(name)).toContain(
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087]',
      );
    }
  });

  it('nơi gọi AppButton chưa có outline tự khai outline tường minh', () => {
    const outline =
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';
    // Vòng 54 S1: vòng 53 S4 bỏ opacity-70 ở hai nút này, outline
    // nay kề sau màu xám khóa tường minh; vẫn khóa đúng kề nhau.
    expect(read('LoginForm.tsx')).toContain(
      `aria-disabled:hover:bg-[#e5e9ec] ${outline}`,
    );
    expect(read('LoginForm.tsx')).not.toContain('aria-disabled:opacity-70');
    expect(read('LogoutButton.tsx')).toContain(
      `aria-disabled:hover:bg-[#f0f4f5] ${outline}`,
    );
    expect(read('LogoutButton.tsx')).not.toContain('aria-disabled:opacity-70');
    const diagnose = read('DiagnoseLookup.tsx');
    // Nút tìm, xóa từ khóa, trang trước, trang sau: bốn nơi gọi.
    expect(diagnose.split(outline).length - 1).toBeGreaterThanOrEqual(4);
  });
});

describe('vòng 40 S4 a11y — aria-controls chỉ khi panel đang mở', () => {
  it('OrgsClient chỉ nối aria-controls khi dòng đang mở panel', () => {
    const orgs = read('OrgsClient.tsx');
    expect(orgs).toContain(
      "aria-controls={selected !== null && selected === r ? 'org-detail-panel' : undefined}",
    );
    expect(orgs).not.toContain('aria-controls="org-detail-panel"');
  });

  it('SystemAppsClient chỉ nối aria-controls khi dòng đang mở panel', () => {
    const apps = read('SystemAppsClient.tsx');
    expect(apps).toContain(
      "aria-controls={selectedId === r.appId ? 'app-detail-panel' : undefined}",
    );
    expect(apps).not.toContain('aria-controls="app-detail-panel"');
  });
});

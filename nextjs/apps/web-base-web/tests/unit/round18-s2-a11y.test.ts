import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 18 slice S2 web-base-web — a11y biểu mẫu/bảng (nhãn/aria,
 * focus-visible, đích chạm ≥44px, tương phản ocean, bàn phím).
 * Quy trình sáu bước: (1) Planning: rà soát components trừ Shell theo
 * mẫu HIS/EMR + WCAG 2.2 AA, senior tự duyệt phạm vi sửa trình bày;
 * (2) Review kế hoạch: chỉ components/** trừ Shell + test này, không
 * globals.css; (3) Development: sửa các khoảng trống dưới đây;
 * (4) Testing: test khóa này + tsc, không next build (RAM);
 * (5) Review kết quả: đối chiếu từng vùng cuộn/phân trang/biểu mẫu;
 * (6) Publishing: parent merge/push, worker chỉ commit trên nhánh.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 18 S2: vùng bảng cuộn ngang dùng được bằng bàn phím', () => {
  const files = readdirSync(join(appRoot, 'src/components')).filter(
    (f) => f.endsWith('.tsx') && f !== 'Shell.tsx',
  );
  it('mọi tabIndex={0} đều có focus-visible #003087 mẫu 3 nhìn thấy được', () => {
    for (const f of files) {
      const s = comp(f);
      const tabs = (s.match(/tabIndex=\{0\}/g) ?? []).length;
      const focus = (s.match(/focus-visible:outline-\[#003087\]/g) ?? []).length;
      expect(focus, f).toBeGreaterThanOrEqual(tabs);
    }
  });
  it('bảng cơ sở/ứng dụng/nhóm thu phí/phân trang máy chủ là region có nhãn tiếng Việt', () => {
    expect(comp('OrgsClient.tsx')).toContain('role="region" aria-label="Danh sách cơ sở y tế, cuộn ngang để xem thêm cột"');
    expect(comp('SystemAppsClient.tsx')).toContain('role="region" aria-label="Danh sách ứng dụng hệ thống, cuộn ngang để xem thêm cột"');
    expect(comp('ChargeFeeBrowse.tsx')).toContain('role="region" aria-label="Bảng nhóm thu phí, cuộn ngang để xem thêm cột" tabIndex={0}');
    expect(comp('ServerPagedBrowse.tsx')).toContain('aria-label={`Bảng dữ liệu: ${caption}, cuộn ngang để xem thêm cột`} tabIndex={0}');
    expect(comp('BaseCrudClient.tsx')).toContain('role="region" aria-label={`Bảng dữ liệu: ${config.title}`} tabIndex={0}');
  });
});

describe('vòng 18 S2: phân trang và nút theo dòng có ngữ cảnh', () => {
  it('trang hiện tại được đọc qua vùng trạng thái, nhãn chữ không aria-current (vòng 47 S2)', () => {
    for (const f of ['BaseCrudClient.tsx', 'ChargeFeeBrowse.tsx', 'ServerPagedBrowse.tsx', 'DiagnoseLookup.tsx']) {
      expect(comp(f), f).not.toContain('aria-current="page"');
      expect(comp(f), f).toContain('role="status"');
    }
  });
  it('nút xem hạng mục/chi tiết nêu rõ nhóm và mã, không lặp nhãn chung', () => {
    expect(comp('ChargeFeeBrowse.tsx')).toContain('hạng mục của nhóm ${code}');
    expect(comp('ServerPagedBrowse.tsx')).toContain('aria-label={`Xem chi tiết ${caption} ${code}`}');
  });
});

describe('vòng 18 S2: biểu mẫu đăng nhập và lọc', () => {
  const login = comp('LoginForm.tsx');
  it('chỉ trường trống bị aria-invalid và nhận focus, cả hai aria-required', () => {
    expect(login).toContain("invalidField === 'username'");
    expect(login).toContain("invalidField === 'password'");
    expect(login).toContain('usernameRef.current?.focus()');
    expect(login).toContain('passwordRef.current?.focus()');
    expect((login.match(/aria-required="true"/g) ?? []).length).toBe(2);
    expect(login).not.toContain('aria-invalid={error ? true : undefined}');
  });
  it('nút hiện/ẩn mật khẩu đạt đích chạm 44×44 và biểu mẫu có nhãn/bận', () => {
    expect(login).toContain('min-h-[44px] min-w-[44px]');
    expect(login).toContain('aria-label="Đăng nhập quản trị dữ liệu cơ sở"');
    expect(login).toContain('aria-busy={loading || undefined}');
  });
  it('ô lọc của lưới dùng chung có aria-label tường minh', () => {
    const crud = comp('BaseCrudClient.tsx');
    expect(crud).toContain('aria-label="Loại từ điển"');
    expect(crud).toContain('aria-label="Từ khóa tìm kiếm"');
    expect((crud.match(/aria-label=\{f\.label\}/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});

describe('vòng 18 S2: hộp thoại, chi tiết, danh sách ủy quyền', () => {
  it('nút hủy hộp thoại dùng viền điều khiển đạt tương phản thành phần', () => {
    expect(comp('OceanConfirmDialog.tsx')).toContain(
      'border border-[#768692] bg-white px-4 py-2 text-sm font-medium text-[#212b32]',
    );
  });
  it('nhóm chi tiết nối aria-labelledby tới tiêu đề thật, không lặp aria-label', () => {
    const detail = comp('DetailGroups.tsx');
    expect(detail).toContain('aria-labelledby={`detail-group-title-${uid}-${gi}`}');
    expect(detail).toContain('id={`detail-group-title-${uid}-${gi}`}');
    expect(detail).not.toContain('aria-label={g.title}');
  });
  it('danh sách cơ sở ủy quyền giữ ngữ nghĩa danh sách (không role=group trên ul)', () => {
    const auth = comp('AppOrgAuthClient.tsx');
    expect(auth).not.toMatch(/<ul\s+role="group"/);
    expect(auth).toContain('aria-label="Danh sách cơ sở ủy quyền, cuộn dọc để xem thêm cơ sở"');
  });
});

describe('vòng 18 S2: tương phản ocean đạt AA', () => {
  it('chữ chính/mờ/xanh biển trên trắng và nền tint đạt 4,5:1', () => {
    for (const fg of ['#102a3c', '#476274', '#0a5c8c', '#0a4d73', '#073b5c']) {
      expect(contrast(fg, '#ffffff'), fg).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast('#476274', '#edf5fa')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#476274', '#f4f9fc')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#0a5c8c')).toBeGreaterThanOrEqual(4.5);
  });
  it('viền điều khiển và vòng focus đạt 3:1 cho thành phần giao diện', () => {
    expect(contrast('#5f8dab', '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('#1283c3', '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('#b91c1c', '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });
});

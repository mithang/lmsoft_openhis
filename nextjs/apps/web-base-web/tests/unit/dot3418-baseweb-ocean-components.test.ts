import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * dot-3418 slice 2 vòng 12 web-base-web — component dùng chung
 * premium ocean (workflow 6 bước: docs/round12-s2-workflow.md).
 * Rà soát vòng 12 cho thấy component đã ocean từ các vòng trước,
 * khoảng trống thật còn lại: (1) ring focus trong suốt
 * rgb(18 131 195 / 0,35–0,55) chỉ đạt 1,57–2,09:1 trên trắng,
 * dưới ngưỡng 3:1 của chỉ báo focus (WCAG 2.4.7/1.4.11), ring
 * danger trong suốt 1,70–2,08:1; (2) hộp cảnh báo amber còn sót
 * ngoài bảng màu xanh biển + trắng nghiêm túc HIS; (3) LoginForm
 * hex cứng, viền ô nhập #A9C6D8 nhạt, thiếu outline bàn phím;
 * (4) lỗi theo trường text-xs nhỏ. Senior tự approve: ring đặc
 * accent #1283C3 (4,15:1), danger ring đặc đỏ #B91C1C (6,47:1),
 * cảnh báo thành thẻ ocean vạch trái chữ deep trên tint
 * (10,64:1), đỏ chỉ còn cho lỗi/phá hủy, không đổi logic/API/
 * form-binding/testid, không chạm Shell (slice 6).
 */
const read = (path: string) => readFileSync(path, 'utf8');
const componentFiles = readdirSync('src/components')
  .filter((f) => f.endsWith('.tsx') && f !== 'Shell.tsx')
  .sort();
const sources = new Map(
  componentFiles.map((f) => [f, read(`src/components/${f}`)]),
);
const all = [...sources.values()].join('\n');
const login = sources.get('LoginForm.tsx') ?? '';

function contrast(fg: string, bg: string): number {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3418 component dùng chung mẫu 3 (cập nhật vòng 36 S1)', () => {
  it('bảng màu mẫu 3 đạt AA: chữ chính/phụ/#003087, ring focus ≥3:1', () => {
    expect(contrast('#212B32', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#4C6272', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#4C6272', '#F0F4F5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#003087', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FFFFFF', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#003087', '#FFFFFF')).toBeGreaterThanOrEqual(3);
    expect(contrast('#768692', '#FFFFFF')).toBeGreaterThanOrEqual(3);
    expect(contrast('#B91C1C', '#FFFFFF')).toBeGreaterThanOrEqual(3);
  });

  it('không còn ring focus trong suốt mờ, không amber/teal/cầu vồng', () => {
    expect(all).not.toContain('ring-[rgb(18_131_195/');
    expect(all).not.toContain('ring-[rgb(185_28_28/');
    expect(all).not.toContain('ring-[rgb(220_38_38/');
    expect(all).not.toMatch(
      /\b(?:bg|text|border|ring)-(?:amber|teal|emerald|cyan|violet|purple|pink|fuchsia|indigo|lime|yellow|orange)-\d+/,
    );
    expect(all).toContain('ring-[#003087]');
    expect(all).toContain('ring-red-700');
  });

  it('cảnh báo là thẻ trắng/xám vạch trái #003087, đỏ chỉ cho lỗi/phá hủy', () => {
    // Vòng 76 S3: BaseDot160Tools thêm Highlight forced-colors;
    // BaseCrudClient chưa tới lượt nên giữ chuỗi vạch cũ.
    expect(sources.get('BaseCrudClient.tsx')).toContain(
      'border-l-4 border-l-[#003087] bg-white',
    );
    expect(sources.get('BaseDot160Tools.tsx')).toContain(
      'border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white',
    );
    expect(sources.get('AppOrgAuthClient.tsx')).toContain(
      'có thay đổi chưa lưu',
    );
    expect(sources.get('AppOrgAuthClient.tsx')).not.toContain('amber');
  });

  it('LoginForm mẫu 3 trắng/#003087, đích chạm 48px, outline bàn phím rõ', () => {
    for (const hex of ['#D7E6EF', '#F4F9FC', '#102A3C', '#476274', '#A9C6D8', '#EDF5FA', '#073B5C', '#0A5C8C', '#1283C3']) {
      expect(login).not.toContain(hex);
    }
    expect(login).toContain('border-t-4 border-t-[#003087] bg-white');
    expect(login).toContain('border border-[#768692] bg-white');
    expect(login).toContain('focus-visible:outline-[#003087]');
    expect(login.match(/min-h-\[48px\]/g)?.length).toBeGreaterThanOrEqual(3);
    expect(login).toContain('Tên đăng nhập');
    expect(login).toContain('Mật khẩu');
  });

  it('ô nhập F3 và nhãn hộp kiểm ủy quyền có outline focus rõ', () => {
    for (const f of ['AppOrgAuthClient.tsx', 'OrgsClient.tsx', 'SystemAppsClient.tsx']) {
      expect(sources.get(f), f).toContain(
        'focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087]',
      );
    }
    expect(sources.get('AppOrgAuthClient.tsx')).toContain(
      'focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[#003087]',
    );
  });

  it('lỗi theo trường text-sm dễ đọc, tiếng Việt có dấu giữ nguyên', () => {
    expect(sources.get('BaseCrudClient.tsx')).toContain(
      'className="mt-1 block text-sm font-medium text-red-700"',
    );
    expect(sources.get('BaseDot160Tools.tsx')).not.toContain(
      'text-xs font-medium text-red-700',
    );
    expect(all).not.toMatch(/[぀-ヿ㐀-䶿一-鿿]/);
  });

  it('không đổi logic/API/form-binding cốt lõi', () => {
    expect(login).toContain("fetch('/api/auth/login'");
    expect(login).toContain('resolveSafeNextPath(searchParams.get(');
    expect(sources.get('LogoutButton.tsx')).toContain(
      "fetch('/api/auth/logout', { method: 'POST' })",
    );
    expect(sources.get('OceanConfirmDialog.tsx')).toContain(
      'role="alertdialog"',
    );
  });
});

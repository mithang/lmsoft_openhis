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

describe('dot-3418 premium ocean component dùng chung vòng 12', () => {
  it('bảng màu ocean đạt AA: chữ chính/phụ/deep, ring focus ≥3:1', () => {
    // Chữ thường ≥4,5:1 trên trắng và tint.
    expect(contrast('#102A3C', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#476274', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#476274', '#EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#073B5C', '#EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0A4D73', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    // Chỉ báo focus / thành phần giao diện ≥3:1 trên trắng.
    expect(contrast('#1283C3', '#FFFFFF')).toBeGreaterThanOrEqual(3);
    expect(contrast('#0A5C8C', '#FFFFFF')).toBeGreaterThanOrEqual(3);
    expect(contrast('#B91C1C', '#FFFFFF')).toBeGreaterThanOrEqual(3);
  });

  it('không còn ring focus trong suốt mờ, không amber/teal/cầu vồng', () => {
    expect(all).not.toContain('ring-[rgb(18_131_195/');
    expect(all).not.toContain('ring-[rgb(185_28_28/');
    expect(all).not.toContain('ring-[rgb(220_38_38/');
    expect(all).not.toMatch(
      /\b(?:bg|text|border|ring)-(?:amber|teal|emerald|cyan|violet|purple|pink|fuchsia|indigo|lime|yellow|orange)-\d+/,
    );
    expect(all).toContain('ring-[var(--his-ocean-accent)]');
    expect(all).toContain('ring-red-700');
  });

  it('cảnh báo là thẻ ocean vạch trái, đỏ chỉ cho lỗi/phá hủy', () => {
    const notice =
      'border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)]';
    for (const f of ['BaseCrudClient.tsx', 'BaseDot160Tools.tsx']) {
      expect(sources.get(f), f).toContain(notice);
    }
    expect(sources.get('AppOrgAuthClient.tsx')).toContain(
      '— có thay đổi chưa lưu',
    );
    expect(sources.get('AppOrgAuthClient.tsx')).not.toContain('amber');
  });

  it('LoginForm dùng token ocean, đích chạm 48px, outline bàn phím rõ', () => {
    for (const hex of ['#D7E6EF', '#F4F9FC', '#102A3C', '#476274', '#A9C6D8', '#EDF5FA']) {
      expect(login).not.toContain(hex);
    }
    // Gradient đỉnh thẻ giữ đúng bảng màu xanh biển đã chốt.
    expect(login).toContain('from-[#073B5C] via-[#0A5C8C] to-[#1283C3]');
    expect(login).toContain('border-[var(--his-control-border)]');
    expect(login).toContain(
      'focus-visible:outline-[var(--his-ocean-primary)]',
    );
    expect(login.match(/min-h-\[48px\]/g)?.length).toBeGreaterThanOrEqual(3);
    expect(login).toContain('Tên đăng nhập');
    expect(login).toContain('Mật khẩu');
  });

  it('ô nhập F3 và nhãn hộp kiểm ủy quyền có outline focus rõ', () => {
    for (const f of ['AppOrgAuthClient.tsx', 'OrgsClient.tsx', 'SystemAppsClient.tsx']) {
      expect(sources.get(f), f).toContain(
        'focus:ring-[var(--his-ocean-accent)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--his-ocean-primary)]',
      );
    }
    expect(sources.get('AppOrgAuthClient.tsx')).toContain(
      'focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[var(--his-ocean-primary)]',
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

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 32 slice S2 web-base-web — premium ocean họ đầu trang tổ
 * chức và ứng dụng (/co-so, /co-so/chi-tiet, /co-so/ung-dung,
 * /ung-dung). Quy trình: Planning → Review → Development →
 * Testing → Review → Publishing (chỉ commit branch, không
 * merge/push). Thiết kế senior tự duyệt ghi ở
 * docs/round32-s2-premium.md. Không đổi API, nghiệp vụ, route,
 * data-testid, payload; không POST mới.
 */
const pages = {
  coSo: readFileSync('src/app/co-so/page.tsx', 'utf8'),
  chiTiet: readFileSync('src/app/co-so/chi-tiet/page.tsx', 'utf8'),
  coSoUngDung: readFileSync('src/app/co-so/ung-dung/page.tsx', 'utf8'),
  ungDung: readFileSync('src/app/ung-dung/page.tsx', 'utf8'),
};
const all = Object.values(pages);

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 32 S2 đầu trang tổ chức và ứng dụng mẫu 3 (cập nhật vòng 38 S4)', () => {
  it('đầu bốn trang trắng vạch trên #003087 full màn hình, eyebrow text-sm, không gradient', () => {
    for (const src of all) {
      expect(src).not.toContain('rounded-full border border-white/15');
      expect(src).not.toContain('rounded-full border border-white/10');
      expect(src).not.toContain('gradient');
      expect(src).not.toContain('var(--his-ocean-');
      expect(src).not.toContain('#073B5C');
      expect(src).not.toContain('#0A4D73');
      expect(src).toContain(
        'w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white px-5 py-6 shadow-none',
      );
      expect(src).toContain(
        'text-sm font-bold uppercase tracking-[0.14em] text-[#003087]',
      );
      expect(src).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
    }
  });

  it('mục phạm vi trắng 44px kèm chấm xanh, chữ giữ nguyên theo phạm vi thật từng trang', () => {
    const chips: Record<keyof typeof pages, string[]> = {
      coSo: [
        'Dữ liệu thật từ hệ thống gốc',
        'Cơ sở cấp cao nhất: chỉ đọc',
        'Cơ sở cấp dưới: thêm, sửa, xóa ở cây quản trị',
      ],
      chiTiet: [
        'Dữ liệu thật qua API gốc',
        'Đọc và ghi đúng thao tác gốc',
        'Cấp, thu quyền cơ sở cho ứng dụng',
      ],
      coSoUngDung: ['Dữ liệu thật qua API gốc', 'Cấp quyền mọi cơ sở', 'Thu quyền mọi cơ sở'],
      ungDung: [
        'Dữ liệu thật từ hệ thống gốc',
        'Chỉ ứng dụng đang hoạt động',
        'Thêm, sửa, xóa ở mục quản trị bên dưới',
      ],
    };
    for (const [key, texts] of Object.entries(chips)) {
      const src = pages[key as keyof typeof pages];
      for (const text of texts) expect(src).toContain(text);
      expect(
        (src.match(/flex min-h-\[44px\] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-\[#D0D7DE\] border-l-4 border-l-\[#003087\] bg-white px-4 py-2 text-left text-sm font-semibold text-\[#1F2A33\] shadow-none/g) ?? [])
          .length,
      ).toBe(3);
      expect(src).toContain('aria-label="Phạm vi trang"');
    }
  });

  it('thẻ hướng dẫn trắng viền xám, nhãn text-sm màu #003087', () => {
    for (const src of all) {
      expect(src).toContain('border border-[#D0D7DE] bg-white');
    }
    for (const src of [pages.chiTiet, pages.coSoUngDung, pages.ungDung]) {
      expect(src).toContain(
        'text-sm font-bold uppercase tracking-[0.14em] text-[#003087]',
      );
    }
    // /co-so dùng thẻ hướng dẫn mở/đóng riêng, nhãn chữ 44px.
    expect(pages.coSo).toContain('data-testid="co-so-load-guidance"');
    expect(pages.coSo).toContain('Mở hướng dẫn');
  });

  it('/ung-dung ô số mục 44px nền #003087 phẳng và thẻ CRUD trắng full màn hình', () => {
    expect(
      (pages.ungDung.match(/flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-\[#003087\] text-base font-extrabold text-white shadow-none/g) ?? [])
        .length,
    ).toBe(2);
    expect(pages.ungDung).not.toContain('h-9 w-9');
    expect(pages.ungDung).toContain(
      'min-w-0 w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5',
    );
  });
});

describe('vòng 32 S2 không đổi nghiệp vụ và tương phản AA', () => {
  it('giữ nguyên action API gốc của từng trang, không màu ngoài mẫu 3', () => {
    expect(pages.chiTiet).toContain("listAction: 'Organize_GetTreeGridJson'");
    expect(pages.chiTiet).toContain("submitAction: 'Organize_SubmitForm'");
    expect(pages.coSoUngDung).toContain("listAction: 'Application_GetGridJson'");
    expect(pages.coSoUngDung).toContain("action: 'Application_AuthAllOrganize'");
    expect(pages.ungDung).toContain("listAction: 'Application_GetGridJson'");
    expect(pages.ungDung).toContain("submitAction: 'Application_SubmitForm'");
    for (const src of all) {
      expect(src).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia|slate)-[0-9]/);
    }
  });

  it('cặp chữ/nền mẫu 3 dùng ở đầu trang đạt AA ≥ 4.5:1', () => {
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('1F2A33', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('42525E', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
});

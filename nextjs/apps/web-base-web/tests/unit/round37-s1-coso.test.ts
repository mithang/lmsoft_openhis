import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 37 S1 web-base-web — 5 trang cơ sở/ứng dụng theo mẫu 3 người
 * dùng đã chọn: trắng chủ đạo, một xanh đậm #003087 cho tiêu đề/nút
 * chính/link, viền xám mỏng, không hiệu ứng chuyển màu, không thẻ
 * nhiều màu, nội dung full màn hình không gom giữa. Chỉ trình bày:
 * logic, dữ liệu, route và cấu hình CRUD giữ nguyên.
 */
const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const pages = {
  coSo: read('src/app/co-so/page.tsx'),
  chiTiet: read('src/app/co-so/chi-tiet/page.tsx'),
  coSoUngDung: read('src/app/co-so/ung-dung/page.tsx'),
  ungDung: read('src/app/ung-dung/page.tsx'),
  ungDungCoSo: read('src/app/ung-dung/co-so/page.tsx'),
};
const all = Object.values(pages);

describe('vòng 37 S1 mẫu 3 — cơ sở và ứng dụng web-base-web', () => {
  it('không còn chuyển màu, màu biển cũ hay token màu cũ trong 5 trang', () => {
    for (const src of all) {
      expect(src).not.toMatch(
        /linear-gradient|gradient|ocean|#073B5C|#0A4D73|#0A5C8C|#1283C3/i,
      );
      expect(src).not.toMatch(/--his-(sidebar|btn-primary|shadow)/);
      expect(src).not.toContain('his-coso-page');
      expect(src).not.toContain('his-coso-guidance');
    }
  });

  it('một xanh #003087 trên trắng/xám, không mã màu ngoài bảng mẫu 3', () => {
    const allowed = new Set([
      '#003087', '#00215C', '#1F2A33', '#42525E', '#768692',
      // Vòng 97 S2: xám mô tả đầu mục #5A6B76 của họ quản trị
      // người dùng, dùng chung cho đầu mục 01/02 họ ứng dụng.
      '#5A6B76', '#D0D7DE', '#F0F4F5',
    ]);
    for (const src of all) {
      for (const hex of src.match(/#[0-9A-Fa-f]{6}/g) ?? []) {
        expect(allowed.has(hex.toUpperCase()), hex).toBe(true);
      }
      expect(src).toContain('border-t-4 border-t-[#003087] bg-white');
      expect(src).toContain('border border-[#D0D7DE]');
      expect(src).not.toMatch(/rounded-(2xl|xl|lg)\b/);
      expect(src).not.toMatch(/shadow-(sm|md|lg|xl)\b/);
    }
  });

  it('đầu trang trắng, tiêu đề xanh đậm, nội dung full màn hình', () => {
    for (const src of all) {
      expect(src).toContain(
        'w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white px-5 py-6 shadow-none',
      );
      expect(src).toMatch(/<h1 id="[^"]+" className="[^"]*text-\[#003087\]/);
      expect(src).toContain('mt-2 w-full max-w-none text-sm leading-6 text-[#42525E]');
      expect(src).not.toMatch(/max-w-(3xl|2xl|xl|lg|md|sm|xs)\b/);
      expect(src).not.toContain('bg-white/10');
      expect(src).not.toContain('border-white/25');
    }
  });

  it('nút chính xanh đậm chữ trắng, nút phụ trắng viền xám ở trang cơ sở', () => {
    expect(pages.coSo).toContain(
      'href="/co-so/chi-tiet" className="inline-flex min-h-[44px] min-w-0 items-center gap-1.5 break-words rounded-sm bg-[#003087] px-4 py-2 text-sm font-bold text-white shadow-none hover:bg-[#00215C]',
    );
    expect(pages.coSo).toContain(
      'href="/co-so/ung-dung" className="inline-flex min-h-[44px] min-w-0 items-center gap-1.5 break-words rounded-sm border border-[#768692] bg-white px-4 py-2 text-sm font-semibold text-[#003087] hover:bg-[#F0F4F5]',
    );
    expect(pages.coSo).toContain('data-testid="co-so-load-guidance"');
  });

  it('logic, dữ liệu và route giữ nguyên', () => {
    for (const src of all) {
      expect(src).toContain('const operator = await requireOperator();');
      expect(src).toContain("export const dynamic = 'force-dynamic';");
    }
    expect(pages.coSo).toContain('<TopOrgsClient />');
    expect(pages.coSo).toContain("listAction: 'Organize_GetTreeGridJson'");
    expect(pages.coSo).toContain("submitAction: 'Organize_SubmitForm'");
    expect(pages.coSo).toContain("deleteAction: 'Organize_DeleteForm'");
    expect(pages.chiTiet).toContain("listAction: 'Organize_GetTreeGridJson'");
    expect(pages.coSoUngDung).toContain("listAction: 'Application_GetGridJson'");
    expect(pages.coSoUngDung).toContain("action: 'Application_AuthAllOrganize'");
    expect(pages.ungDung).toContain('<SystemAppsClient />');
    expect(pages.ungDung).toContain("listAction: 'Application_GetGridJson'");
    expect(pages.ungDungCoSo).toContain('<AppOrgAuthClient />');
    expect(pages.ungDungCoSo).toContain("action: 'Application_AuthCancelAllOrganize'");
  });
});

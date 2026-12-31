import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 87 S2 web-base-web — giao diện mẫu 3 trong src/app +
 * src/components (không globals.css, không Shell.tsx, không
 * file a11y thuần): top bar #003087, menu ngang không sidebar,
 * trắng nghiêm túc một xanh, content full màn hình, không
 * gradient/nhiều màu, đích chạm 44px, chữ >=14px. Quy trình:
 * Planning → Review → Development → Testing → Review →
 * Publishing (chỉ commit branch, không merge/push; Publishing
 * thuộc parent).
 *
 * Planning/Review (quét trên nền faf0c6cae, toàn bộ .tsx
 * src/app ngoài api + src/components trừ Shell): gradient/
 * đa sắc/mx-auto/text-center/chữ dưới 14px đều 0, nút chính
 * đã nhận hợp đồng hover vòng 86. Residual thật còn sót là
 * hover của nút phụ/nút nguy hiểm viền (border #768692 hoặc
 * red-700, nền trắng, min-h 44px) lệch chuẩn đã chốt ở
 * btnGhostCls/btnDangerCls của BaseCrudClient và
 * BaseDot160Tools (hover chỉ đổi nền #f0f4f5, thêm viền
 * #003087 ở nút phụ, chữ không đổi màu; aria-disabled đóng
 * băng hover bằng aria-disabled:hover:*):
 * - AppOrgAuthClient nút nguy hiểm "Hủy tất cả" là nút viền
 *   đỏ duy nhất còn hover:bg-white trên nền trắng: di chuột
 *   không có phản hồi nào khi đang bật, và khi aria-disabled
 *   (nền #f0f4f5) hover trắng có thể làm nút sáng lên như
 *   đang bật tùy thứ tự stylesheet.
 * - CatalogClient ba nút phụ (chọn dòng, trang trước, trang
 *   sau) chữ xanh #003087 còn hover:text-[#212b32]: di chuột
 *   mất màu xanh hành động duy nhất thành gần đen; hai nút
 *   phân trang aria-disabled còn có thể bị nhuộm chữ tối
 *   thay xám khóa. Không nút phụ nào khác đổi màu chữ.
 * - co-so liên kết phụ duy nhất còn hover:text-[#00215C]:
 *   thêm xanh thứ hai và kích hoạt hợp đồng globals.css
 *   [class*='hover:text-[#00215']:hover gạch chân, nên nút
 *   phụ này duy nhất gạch chân khi di chuột.
 * - UsersClient hai nút phân trang hover:border-[#003087]
 *   kèm aria-disabled nhưng thiếu aria-disabled:hover:border
 *   như btnGhostCls: nút khóa ở biên trang vẫn có thể đổi
 *   viền sang xanh khi di chuột, trông như bấm được.
 * Các nút phụ aria-disabled còn lại (AppOrgAuthClient x3,
 * CatalogClient sau sửa) đã đóng băng thật vì hover:bg trùng
 * đúng aria-disabled:bg #f0f4f5 và không hover viền/chữ, nên
 * không thêm token thừa. Token hover:text-[#003087] trùng
 * màu chữ sẵn có ở trang chủ/VisitNumChart/LoginForm là
 * token chết không đổi hiển thị, để residual vòng sau.
 *
 * Senior tự duyệt: nút nguy hiểm AppOrgAuthClient nhận
 * hover:bg-[#f0f4f5] + aria-disabled:hover:bg-[#f0f4f5] như
 * btnDangerCls; bỏ hover:text-[#212b32] x3 CatalogClient và
 * hover:text-[#00215C] co-so (chữ giữ một xanh #003087,
 * hover nền/viền giữ nguyên); UsersClient thêm
 * aria-disabled:hover:border-[#D0D7DE] +
 * aria-disabled:hover:bg-[#F0F4F5] như btnGhostCls. Không
 * thêm chữ/màu mới, không đổi logic/API/route/aria/
 * data-testid/đích chạm. Test cũ stale round84-s5-css khóa
 * số đếm token hover trên toàn src đã cập nhật tại chỗ kèm
 * ghi chú vòng 87 (không sửa globals.css). Residual: chưa
 * kiểm trình duyệt
 * trong slice này — web-checker xác nhận sau hợp nhất; nhãn
 * ô tích BaseCrudClient còn hover nền khi đang lưu (khác
 * ba nhãn ô tích đã khóa hover theo trạng thái) nhưng sửa
 * nó phá khóa chuỗi test a11y round64-s3 nên để parent/S3.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const tsxIn = (dir: string): string[] =>
  readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) => {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) return rel === 'src/app/api' ? [] : tsxIn(rel);
    return e.name.endsWith('.tsx') ? [rel] : [];
  });

const allTsx = [...tsxIn('src/app'), ...tsxIn('src/components')].filter(
  (rel) => rel !== 'src/components/Shell.tsx',
);

/** Mọi chuỗi class nút phụ/nguy hiểm viền: nền trắng + min-h. */
const outlineClassStrings = (): { rel: string; cls: string }[] =>
  allTsx.flatMap((rel) => {
    const src = strip(read(rel));
    return [...src.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)]
      .map((m) => m[1] ?? m[2] ?? m[3] ?? '')
      .filter((cls) => {
        const low = cls.toLowerCase();
        return (
          low.includes('inline-flex') &&
          low.includes('bg-white') &&
          low.includes('min-h-[') &&
          (low.includes('border-[#768692]') || low.includes('border-red-700'))
        );
      })
      .map((cls) => ({ rel, cls }));
  });

describe('vòng 87 S2 — hover nút phụ/nguy hiểm viền đúng chuẩn mẫu 3', () => {
  it('nút viền không hover:bg-white và không đổi màu chữ sang màu khác khi di chuột', () => {
    const outlines = outlineClassStrings();
    expect(outlines.length).toBeGreaterThanOrEqual(40);
    const offenders = outlines.filter(({ cls }) => {
      const toks = cls.split(/\s+/);
      if (toks.includes('hover:bg-white')) return true;
      const baseText = toks.find((t) => /^text-\[#[0-9A-Fa-f]+\]$/.test(t));
      return toks.some(
        (t) =>
          /^hover:text-\[#[0-9A-Fa-f]+\]$/.test(t) &&
          t.slice('hover:'.length).toLowerCase() !== baseText?.toLowerCase(),
      );
    });
    expect(offenders).toEqual([]);
  });

  it('nút nguy hiểm viền đỏ hover nền xám mẫu 3 và đóng băng khi aria-disabled', () => {
    const dangers = outlineClassStrings().filter(({ cls }) =>
      cls.toLowerCase().includes('border-red-700'),
    );
    expect(dangers.length).toBeGreaterThanOrEqual(2);
    for (const { rel, cls } of dangers) {
      expect(cls, rel).toContain('hover:bg-[#f0f4f5]');
      expect(cls, rel).toContain('aria-disabled:hover:bg-[#f0f4f5]');
    }
  });

  it('nút phụ hover viền xanh kèm aria-disabled phải đóng băng viền khi khóa', () => {
    const hoverBorder = outlineClassStrings().filter(
      ({ cls }) =>
        cls.includes('hover:border-[#003087]') && cls.includes('aria-disabled:'),
    );
    expect(hoverBorder.length).toBeGreaterThanOrEqual(4);
    const offenders = hoverBorder.filter(
      ({ cls }) => !/aria-disabled:hover:border-\[#[0-9A-Fa-f]+\]/.test(cls),
    );
    expect(offenders).toEqual([]);
  });

  it('bốn tệp chạm: hết token lệch, đích chạm 44px và bất biến mẫu 3 giữ nguyên', () => {
    const catalog = strip(read('src/app/du-lieu-co-ban/CatalogClient.tsx'));
    const coSo = strip(read('src/app/co-so/page.tsx'));
    const users = strip(read('src/app/quan-tri/nguoi-dung/UsersClient.tsx'));
    const appOrg = strip(read('src/components/AppOrgAuthClient.tsx'));
    expect(catalog).not.toContain('hover:text-[#212b32]');
    expect(coSo).not.toContain('hover:text-[#00215C]');
    expect(users.match(/aria-disabled:hover:border-\[#D0D7DE\]/g) ?? []).toHaveLength(2);
    expect(users.match(/aria-disabled:hover:bg-\[#F0F4F5\]/g) ?? []).toHaveLength(2);
    expect(appOrg).not.toContain('hover:bg-white');
    expect(appOrg).toContain(
      'border-red-700 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-[#f0f4f5]',
    );
    for (const src of [catalog, coSo, users, appOrg]) {
      expect(src).toMatch(/min-h-\[(?:44|48)px\]/);
      expect(src).not.toContain('mx-auto');
      expect(src).not.toMatch(/text-xs\b|text-\[(?:[0-9]|1[0-3])px\]/);
      expect(src).not.toMatch(/bg-gradient|from-(red|green|amber|purple|pink|teal|cyan)-/);
    }
  });
});

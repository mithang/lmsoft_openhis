import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 82 S2 web-base-web — giao diện mẫu 3 trong src/app
 * (trừ globals.css và src/app/api): thanh trên #003087, menu
 * ngang không sidebar, trắng nghiêm túc một xanh, nội dung
 * full màn hình căn trái, đích chạm ≥44px, tiếng Việt đủ dấu.
 * Quy trình: Planning → Review → Development → Testing →
 * Review → Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review (quét trên nền 6c4ab5a5d, toàn bộ .tsx trong
 * src/app ngoài api): mx-auto/text-center/justify-between/
 * justify-end/ml-auto/w-fit/border-dashed/gradient/bóng nặng/
 * bo lớn/nền xám Tailwind/đa sắc đều 0; max-w chỉ còn
 * max-w-none; shrink-0 chỉ chấm trạng thái h-2, huy hiệu
 * h-11/h-12/h-14 và mũi tên ›; mọi nút/liên kết/ô nhập đã
 * min-h 44–48px. Lệch còn sót thành một cụm thật: chữ hiển
 * thị dưới 14px — text-xs ×26 ở 8 tệp (eyebrow đầu trang,
 * hàng phạm vi/điểm chính, dòng trạng thái kết nối, nhãn/
 * trạng thái/ghi chú thẻ chỉ số, đếm mục, phụ đề thương hiệu)
 * và text-[13px] ×3 ở 2 tệp (mã mono trong ô bảng). Cùng loại
 * phần tử ở trang khác đã text-sm (eyebrow text-sm ×32 so với
 * text-xs ×11; hàng phạm vi từ điển text-sm), nên đây là
 * không thống nhất cỡ chữ, chữ chính/meta 12–13px nhỏ hơn
 * chuẩn chữ thường text-sm của cổng nghiêm túc.
 *
 * Senior tự duyệt: mọi text-xs và text-[13px] trong src/app
 * lên text-sm, giữ nguyên uppercase/tracking/màu/bố cục/câu
 * chữ/aria/data-testid/logic/API; đỏ vẫn chỉ lỗi thật
 * (chưa kết nối). Không thêm chữ mới. Residual ghi ở
 * docs/round82-s2-ui.md (vạch trang trí h-1 w-16 ×4, hover
 * #00215C đã duyệt vòng trước, chưa kiểm trình duyệt trong
 * slice này — web-checker xác nhận sau hợp nhất).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const appTsx = (dir: string): string[] =>
  readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((e) => {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) return rel === 'src/app/api' ? [] : appTsx(rel);
    return e.name.endsWith('.tsx') ? [rel] : [];
  });

const files: Record<string, string> = {
  home: 'src/app/page.tsx',
  login: 'src/app/login/page.tsx',
  error: 'src/app/error.tsx',
  notFound: 'src/app/not-found.tsx',
  hero: 'src/app/du-lieu-co-ban/PremiumCatalogHero.tsx',
  duty: 'src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx',
  userDetail: 'src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx',
  appOrg: 'src/app/ung-dung/co-so/page.tsx',
  catalog: 'src/app/du-lieu-co-ban/CatalogClient.tsx',
  users: 'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
};
const code = Object.fromEntries(
  Object.entries(files).map(([k, rel]) => [k, strip(read(rel))]),
);

describe('vòng 82 S2 — chữ hiển thị trong src/app tối thiểu text-sm', () => {
  it('toàn bộ src/app (ngoài api) không còn text-xs hay text-[13px]', () => {
    const offenders = appTsx('src/app').filter((rel) => {
      const src = strip(read(rel));
      return src.includes('text-xs') || src.includes('text-[13px]');
    });
    expect(offenders).toEqual([]);
  });

  it('trang chủ: eyebrow, trạng thái kết nối, thẻ chỉ số, đếm mục lên text-sm', () => {
    expect(code.home).toContain(
      '<p className="break-words text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Viet HIS — Base Web</p>',
    );
    expect(code.home).toContain('px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none');
    expect(code.home).toContain(
      '<span className="flex min-w-0 items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-[#5A6B76]">',
    );
    expect(code.home).toContain(
      "k.connected ? 'mt-1 inline-block text-sm font-bold text-[#003087]' : 'mt-1 inline-block text-sm font-bold text-red-700'",
    );
    expect(code.home).toContain(
      '<span className="mt-1 block break-words text-sm font-medium text-[#003087]">{k.note} ›</span>',
    );
    expect(code.home).toContain(
      '<span className="text-sm font-bold normal-case tracking-normal text-[#5A6B76]">',
    );
    expect(code.home).toContain('data-testid="connection-status"');
  });

  it('đăng nhập/lỗi/404: phụ đề thương hiệu và điểm chính lên text-sm', () => {
    expect(code.login).toContain(
      '<span className="block text-sm font-medium text-white">Hệ thống thông tin bệnh viện</span>',
    );
    expect(code.login).toContain(
      '<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Cổng quản trị nội bộ</p>',
    );
    expect(code.login).toContain(
      '<ul aria-label="Điểm chính" className="mt-4 flex flex-wrap gap-2 text-sm font-semibold text-[#1F2A33]">',
    );
    expect(code.error).toContain(
      '<span className="block text-sm font-medium text-[#5A6B76]">Quản trị dữ liệu cơ sở</span>',
    );
    expect(code.error).toContain(
      '<span className="block text-sm font-bold text-[#003087]">Lỗi hệ thống</span>',
    );
    expect(code.notFound).toContain(
      '<span className="block text-sm font-bold text-[#003087]">404</span>',
    );
  });

  it('eyebrow danh mục/chức vụ/hồ sơ người dùng/ứng dụng lên text-sm', () => {
    expect(code.hero).toContain(
      '<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">',
    );
    expect(code.duty).toContain(
      '<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Dữ liệu cơ bản · Nhân sự</p>',
    );
    expect(code.userDetail).toContain(
      '<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị · Hồ sơ người dùng</p>',
    );
    expect(code.userDetail).toContain(
      '<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Phân quyền · Chỉ đọc</p>',
    );
    expect(code.userDetail).toContain(
      '<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Đăng nhập · Chỉ đọc</p>',
    );
    expect(code.appOrg).toContain(
      // Vòng 88 S2: dòng phân loại về chuẩn tracking-[0.14em] chung của src/app.
      '<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị nền tảng · Ứng dụng</p>',
    );
    expect(code.appOrg).toContain('px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none">Dữ liệu thật qua API gốc</li>');
    expect(code.appOrg).toContain(
      '<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Bước 1 · Chọn ứng dụng</p>',
    );
    expect(code.appOrg).toContain(
      '<p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Cấp hoặc thu toàn bộ</p>',
    );
  });

  it('mã mono trong ô bảng lên text-sm, giữ đích chạm 44px', () => {
    expect(code.catalog).toContain(
      '<span className="break-all font-mono text-sm"><EmptyCellText text={catalogCellText(r[c.field ?? c.key], c.format, c.valueLabels, c.field ?? c.key)} srText={`Chưa có dữ liệu: ${c.header}`} /></span>', // vòng 87 S3: ô trống có chữ sr-only
    );
    expect(code.users).toContain('px-1 font-mono text-sm font-semibold text-[#003087]');
    expect(code.users).toContain(
      '<span className="min-w-0 break-words font-mono text-sm font-semibold text-[#003087]"><EmptyCellText text={text(r.departmentCode)} srText="Chưa có mã khoa" /></span>', // vòng 87 S3: ô trống có chữ sr-only
    );
    expect(code.users).toContain('data-testid="nguoi-dung-table"');
  });

  it('cụm đã sửa không gradient/đa sắc/nền xám hộp/căn giữa ngang', () => {
    for (const [name, src] of Object.entries(code)) {
      expect(src, name).not.toMatch(/gradient/i);
      expect(src, name).not.toMatch(
        /(bg|text|border|ring|outline)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime|blue)-\d/,
      );
      expect(src, name).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(src, name).not.toContain('border-dashed');
      expect(src, name).not.toContain('mx-auto');
      expect(src, name).not.toContain('text-center');
      expect(src, name).not.toContain('ml-auto');
      expect(src, name).not.toContain('justify-between');
    }
  });
});

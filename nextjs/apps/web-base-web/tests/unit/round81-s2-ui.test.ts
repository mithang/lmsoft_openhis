import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 81 S2 web-base-web — giao diện mẫu 3 (thanh trên xanh
 * đậm #003087, menu ngang, không sidebar, trắng nghiêm túc,
 * nội dung full màn hình căn trái, một xanh, đích chạm 44px,
 * tiếng Việt có dấu) trong src/components + src/app, ngoài
 * Shell.tsx/globals.css và logic tiêu điểm BaseCrudClient
 * (cụm S3). Quy trình: Planning → Review → Development →
 * Testing → Review → Publishing (chỉ commit branch, không
 * merge/push; Publishing thuộc parent).
 *
 * Planning/Review (quét trên nền dff318a81, toàn bộ .tsx được
 * phép): justify-between chỉ còn trong chú thích DetailGroups;
 * text-center/mx-auto/ml-auto/justify-end/w-fit/gradient/bóng
 * nặng/bo lớn đều 0; màu ngoài bảng 0 (bảng vòng 53: một xanh
 * #003087 + trắng/xám + đỏ lỗi thật); rounded-full chỉ chấm
 * trạng thái h-2 kèm chữ và vòng xoay tải; viền đứt chỉ 2 nét
 * chú thích biểu đồ VisitNumChart khớp nét đứt của chuỗi nội
 * trú (giữ, đổi sẽ sai lệch chú thích). Lệch còn sót:
 * - chip/meta co cụm shrink-0: nút chữ mở/đóng hướng dẫn trang
 *   cơ sở nép mép phải summary; chữ phạm vi ChargeFeeBrowse +
 *   2 chữ phạm vi BaseDot160Tools co cụm dưới tiêu đề; mã lỗi
 *   IDENTITY_SIG_INVALID trong khung chip viền nhỏ.
 * - max-w co cụm: ô tìm từ điển ClientsDataPanel sm:max-w-sm;
 *   chữ lỗi tỉ lệ BaseDot160Tools max-w-40.
 * - căn giữa dọc ngoài nút: ô chi tiết DetailGroups +
 *   UserDetailClient justify-center; trạng thái rỗng
 *   DiagnoseLookup justify-center trong khung min-h-[72px].
 * - PremiumCatalogHero: vạch trang trí h-1 w-16 co cụm, hộp
 *   biểu tượng h-11 quanh mũi tên quay lại và khiên ghi chú,
 *   chữ ghi chú self-center (căn giữa dọc).
 *
 * Senior tự duyệt: mọi chỗ trên về hết ngang căn trái
 * (w-full min-w-0 max-w-none, text-left tường minh, nền
 * trắng), chip mã lỗi bỏ khung viền giữ chữ mono xanh; hộp
 * biểu tượng trang trí bỏ hẳn như huy hiệu h-16 vòng 80, mũi
 * tên quay lại giữ dạng chữ; ô chi tiết/trạng thái rỗng căn
 * đầu (justify-start). Giữ nguyên: câu chữ, aria, data-testid,
 * logic, đỏ chỉ lỗi thật, đích chạm 44px. Giữ nguyên có chủ
 * đích: thẻ đăng nhập/đổi mật khẩu căn giữa dọc và max-w-md
 * (thẻ xác thực), hộp thoại xác nhận max-w-md căn giữa, nét
 * đứt chú thích biểu đồ, số thứ tự bước h-11 (mang thứ tự).
 * Test cũ stale khóa chuỗi cũ được cập nhật kèm ghi chú nếu
 * có (ghi ở báo cáo commit).
 * Residual: chưa kiểm trực tiếp trên trình duyệt trong slice
 * này, web-checker xác nhận sau hợp nhất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const files: Record<string, string> = {
  coso: 'src/app/co-so/page.tsx',
  charge: 'src/components/ChargeFeeBrowse.tsx',
  tools: 'src/components/BaseDot160Tools.tsx',
  clients: 'src/components/ClientsDataPanel.tsx',
  hero: 'src/app/du-lieu-co-ban/PremiumCatalogHero.tsx',
  detail: 'src/components/DetailGroups.tsx',
  userDetail: 'src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx',
  diagnose: 'src/components/DiagnoseLookup.tsx',
};
const code = Object.fromEntries(
  Object.entries(files).map(([k, rel]) => [k, strip(read(rel))]),
);

describe('vòng 81 S2 — chip/meta hết ngang căn trái, bỏ căn giữa/co cụm', () => {
  it('trang cơ sở: chữ mở/đóng hướng dẫn hết ngang, mã lỗi bỏ chip viền', () => {
    expect(code.coso).toContain(
      '<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center justify-start gap-1.5 rounded-sm border border-[#D0D7DE] bg-white px-3.5 py-1.5 text-left text-sm font-bold text-[#003087] shadow-none">',
    );
    expect(code.coso).toContain('Mở hướng dẫn');
    expect(code.coso).toContain('Đóng hướng dẫn');
    expect(code.coso).toContain(
      '<code className="break-all font-mono font-semibold text-[#003087]">IDENTITY_SIG_INVALID</code>',
    );
  });

  it('ChargeFeeBrowse + BaseDot160Tools chữ phạm vi hết ngang căn trái', () => {
    expect(code.charge).toContain(
      '<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center text-left text-sm font-medium text-[#425466]">Tra cứu chỉ đọc</span>',
    );
    expect(code.tools).toContain('BHYT · Theo tính chất');
    expect(code.tools).toContain('Excel · Dữ liệu nhân viên');
    expect(code.tools).not.toContain('inline-flex min-h-[44px] shrink-0 items-center text-sm font-semibold');
    expect(code.tools).toContain(
      'className="mt-1 block w-full min-w-0 max-w-none break-words text-left text-sm font-medium text-red-700"',
    );
    expect(code.tools).not.toContain('max-w-40');
  });

  it('ClientsDataPanel ô tìm từ điển hết ngang, không co cụm sm:max-w-sm', () => {
    // Vòng 92 S3 a11y: khối bọc ngoài là div giữ nguyên lớp hết
    // ngang của label cũ, label chỉ còn tiêu đề (gợi ý
    // aria-describedby ra ngoài label).
    expect(code.clients).toContain(
      '<div className="w-full min-w-0 max-w-none text-left text-sm text-[#212b32]">',
    );
    expect(code.clients).not.toContain('sm:max-w-sm');
    expect(code.clients).toContain('Tìm loại hoặc mục từ điển');
  });

  it('PremiumCatalogHero bỏ vạch/hộp biểu tượng trang trí, ghi chú căn trái', () => {
    expect(code.hero).not.toContain('h-1 w-16');
    expect(code.hero).not.toContain('h-11 w-11');
    expect(code.hero).not.toContain('self-center');
    expect(code.hero).toContain(
      '<span aria-hidden="true" className="shrink-0 leading-none">←</span>',
    );
    expect(code.hero).toContain(
      '<span className="w-full min-w-0 max-w-none break-words text-left">{note}</span>',
    );
  });

  it('ô chi tiết + trạng thái rỗng căn đầu, không căn giữa dọc', () => {
    expect(code.detail).toContain(
      'className="flex min-h-[44px] min-w-0 flex-col justify-start gap-0.5 rounded-sm border border-[#d8dde0] bg-white px-3 py-2 text-left shadow-none"',
    );
    expect(code.userDetail).toContain(
      '<div className="flex min-h-[44px] min-w-0 flex-col justify-start gap-0.5 rounded-sm border border-[#D0D7DE] bg-white px-4 py-3 text-left shadow-none">',
    );
    expect(code.diagnose).toContain('flex-col items-start justify-start');
    for (const src of [code.detail, code.userDetail, code.diagnose]) {
      expect(src).not.toContain('flex-col justify-center');
      expect(src).not.toContain('items-start justify-center');
    }
  });

  it('cụm đã sửa hết justify-between/đa sắc/gradient/bóng nặng/căn giữa ngang', () => {
    for (const [name, src] of Object.entries(code)) {
      expect(src, name).not.toContain('justify-between');
      expect(src, name).not.toMatch(/gradient/i);
      expect(src, name).not.toMatch(
        /(bg|text|border|ring|outline)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime|blue)-\d/,
      );
      expect(src, name).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(src, name).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(src, name).not.toMatch(/rounded-(md|lg|xl|2xl|3xl)\b/);
      expect(src, name).not.toContain('border-dashed');
      expect(src, name).not.toContain('mx-auto');
      expect(src, name).not.toContain('text-center');
      expect(src, name).not.toContain('ml-auto');
    }
  });
});

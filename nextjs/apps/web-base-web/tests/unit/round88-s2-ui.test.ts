import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 88 S2 web-base-web — giao diện mẫu 3 chỉ trong
 * src/app (trang): top bar #003087, menu ngang không sidebar,
 * trắng nghiêm túc một xanh, content full màn hình, không
 * gradient/chip màu/co cụm, đích chạm 44px, chữ >=14px.
 * Không globals.css/components/docs/lib. Quy trình:
 * Planning → Review → Development → Testing → Review →
 * Publishing (chỉ commit branch, không merge/push; Publishing
 * thuộc parent).
 *
 * Planning/Review (quét trên nền d5e22d68d, toàn bộ .tsx
 * src/app ngoài api): gradient/mx-auto/text-center/chữ dưới
 * 14px/min-h dưới 44px đều 0; rounded-full chỉ là chấm
 * trạng thái 8px aria-hidden; hover:text-[#003087] x7 ở trang
 * chủ trùng màu chữ nhưng là khóa selector forced-colors
 * trong globals.css (ngoài phạm vi) nên giữ. Residual thật:
 * - UsersClient liên kết mã người dùng là liên kết duy nhất
 *   trong src/app đổi chữ một xanh #003087 sang gần đen
 *   #1F2A33 khi di chuột (gạch chân vẫn xanh), cùng lớp lệch
 *   vòng 87 đã sửa cho nút phụ/nút nguy hiểm viền. Senior tự
 *   duyệt: bỏ đổi màu chữ, hover nền xám #F0F4F5 như nút phụ
 *   mẫu 3, chữ và gạch chân giữ một xanh.
 * - UsersClient (11) và UserDetailClient (2) là hai tệp duy
 *   nhất trong src/app dùng `transition` trần (chuyển mọi
 *   thuộc tính, gồm cả bố cục nếu lớp khác đổi), trong khi
 *   CatalogClient/PremiumCatalogHero/DrugFormulationTabs đã
 *   chốt transition-colors cho nút và transition-shadow cho
 *   ô nhập. Senior tự duyệt: nút/liên kết transition-colors,
 *   ba ô nhập UsersClient transition-shadow như ô tìm kiếm
 *   CatalogClient (vòng focus là box-shadow).
 * - Dòng phân loại (eyebrow) tracking-[0.18em] còn 5 chỗ
 *   (UsersClient x2, nguoi-dung/page, [account]/page,
 *   ung-dung/co-so/page) lệch chuẩn 0.14em của hơn 30 dòng
 *   còn lại trong src/app, giãn chữ rộng hơn hẳn phần còn
 *   lại của portal. Senior tự duyệt: về tracking-[0.14em].
 * Không thêm chữ/màu mới, không đổi logic/API/route/aria/
 * data-testid/đích chạm/cỡ chữ. Test cũ stale khóa chuỗi đã
 * cập nhật tại chỗ kèm ghi chú vòng 88: dot-r30-s2-premium
 * và round82-s2-ui (tracking 0.18em), round84-s5-css (số
 * đếm hover:text-[#1F2A33] 1 -> 0; selector forced-colors
 * trong globals.css thành thừa, thuộc S5 dọn sau). Residual:
 * chưa kiểm trình duyệt trong slice này — web-checker xác
 * nhận sau hợp nhất; hover:text-[#003087] x7 trang chủ giữ
 * vì khóa forced-colors globals.css ngoài phạm vi S2.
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

const appTsx = tsxIn('src/app');
const appCode = appTsx.map((rel) => strip(read(rel))).join('\n');

describe('vòng 88 S2 — liên kết mã, transition và dòng phân loại đúng mẫu 3 trong src/app', () => {
  it('không liên kết/nút nào trong src/app đổi màu chữ sang gần đen khi di chuột', () => {
    expect(appTsx.length).toBeGreaterThanOrEqual(50);
    expect(appCode).not.toContain('hover:text-[#1F2A33]');
    expect(appCode).not.toContain('hover:text-[#212b32]');
    const users = strip(read('src/app/quan-tri/nguoi-dung/UsersClient.tsx'));
    expect(users).toContain(
      'font-mono text-sm font-semibold text-[#003087] underline decoration-[#003087] underline-offset-4 transition-colors hover:bg-[#F0F4F5]',
    );
  });

  it('không còn transition trần trong src/app; nút transition-colors, ô nhập transition-shadow', () => {
    expect(appCode).not.toMatch(/\btransition(?=[\s"'])/);
    const users = strip(read('src/app/quan-tri/nguoi-dung/UsersClient.tsx'));
    const detail = strip(
      read('src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx'),
    );
    expect(users.match(/transition-colors/g) ?? []).toHaveLength(8);
    expect(users.match(/transition-shadow/g) ?? []).toHaveLength(3);
    expect(detail.match(/transition-colors/g) ?? []).toHaveLength(2);
  });

  it('dòng phân loại một chuẩn tracking 0.14em, hết 0.18em trong src/app', () => {
    expect(appCode).not.toContain('tracking-[0.18em]');
    expect(appCode.match(/tracking-\[0\.14em\]/g)?.length ?? 0).toBeGreaterThanOrEqual(35);
  });

  it('ba tệp chạm: đích chạm 44px, chữ >=14px và bất biến mẫu 3 giữ nguyên', () => {
    for (const rel of [
      'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
      'src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx',
      'src/app/ung-dung/co-so/page.tsx',
    ]) {
      const src = strip(read(rel));
      expect(src, rel).toMatch(/min-h-\[(?:44|48)px\]/);
      expect(src, rel).not.toContain('mx-auto');
      expect(src, rel).not.toMatch(/text-xs\b|text-\[(?:[0-9]|1[0-3])px\]/);
      expect(src, rel).not.toMatch(/bg-gradient|from-(red|green|amber|purple|pink|teal|cyan)-/);
    }
  });
});

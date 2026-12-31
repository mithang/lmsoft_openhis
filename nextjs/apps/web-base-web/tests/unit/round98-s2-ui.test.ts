import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 98 S2 web-base-web — UI mẫu 3 chỉ trong src/app:
 * thanh trên #003087, menu ngang không sidebar, trắng trong
 * nghiêm túc, một xanh duy nhất, nội dung full màn hình
 * không gom giữa, không gradient/nhiều màu, đích chạm
 * >=44px, chữ >=14px, tiếng Việt có dấu đầy đủ. Quy trình:
 * Planning → Review → Development → Testing → Review →
 * Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review (quét nền 9289ead0b, 54 tệp .tsx trong
 * src/app ngoài api): bảng màu một xanh #003087 (đỏ chỉ
 * lỗi/khóa), không gradient, không chữ dưới 14px, không
 * max-w gom giữa, h1 chữ tối (vòng 95), đầu mục 01/02 một
 * họ trắng (vòng 97) đã sạch. Khuyết thật còn sót ở thẻ số
 * liệu tổng quan: cùng một mẫu thẻ (lưới 3 cột, thẻ trắng
 * viền xám p-4, nhãn nhỏ in hoa xanh #003087, số text-2xl
 * tabular-nums, dòng chú thích xám) chia hai họ trình bày —
 * 3 thẻ họ người dùng (quan-tri/nguoi-dung) số chữ tối
 * #1F2A33, nhưng 3 thẻ họ danh mục (du-lieu-co-ban/
 * CatalogClient, dùng chung cho mọi trang danh mục) số lại
 * xanh đặc #003087 trùng ngay nhãn xanh phía trên. Chuyển
 * menu giữa hai họ trang, cùng một thẻ số liệu nhảy từ số
 * tối nghiêm túc sang khối số xanh — thừa màu đúng điều
 * mẫu 3 tránh (xanh đã có ở thanh trên, nhãn nhỏ và vạch
 * đỉnh thẻ), lệch hướng chữ tối của vòng 95/97.
 * Senior tự duyệt: 3 số họ danh mục về mực tối của chính
 * họ danh mục #212b32 (màu h1 PremiumCatalogHero và chữ ô
 * tìm kiếm cùng tệp, giữ nguyên bảng màu khóa vòng 37 —
 * không nhập #1F2A33 của họ người dùng), nhãn nhỏ vẫn là
 * điểm xanh duy nhất trên thẻ. Giữ nguyên nhãn/chú thích
 * tiếng Việt có dấu, biểu thức dữ liệu, role status,
 * data-testid, cấu trúc và mọi logic/lọc/phân trang.
 * Residual ghi rõ: dòng chú thích hai họ vẫn theo token
 * xám riêng (#4c6272 họ danh mục, #5A6B76 họ người dùng);
 * thẻ KPI trang chủ là thẻ liên kết trạng thái kết nối
 * (số xanh/đỏ theo kết nối) nên ngoài phạm vi thẻ số liệu
 * tĩnh này. Chưa kiểm trình duyệt trong slice — web-checker
 * xác nhận sau hợp nhất.
 */
const appDir = join(process.cwd(), 'src/app');
const catalog = readFileSync(
  join(appDir, 'du-lieu-co-ban/CatalogClient.tsx'),
  'utf8',
);
const users = readFileSync(
  join(appDir, 'quan-tri/nguoi-dung/UsersClient.tsx'),
  'utf8',
);

const NUMBER =
  /<p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-\[(#[0-9A-Fa-f]{6})\]">/g;
const EYEBROW =
  'text-sm font-bold uppercase tracking-[0.14em] text-[#003087]';

function statBlock(src: string, label: string): string {
  const start = src.indexOf(`aria-label="${label}"`);
  expect(start, label).toBeGreaterThan(-1);
  const end = src.indexOf('</ul>', start);
  expect(end, label).toBeGreaterThan(start);
  return src.slice(start, end);
}

const catalogStats = statBlock(catalog, 'Tổng quan danh mục');
const usersStats = statBlock(users, 'Tổng quan người dùng');

describe('vòng 98 S2 — thẻ số liệu tổng quan một họ số chữ tối mẫu 3', () => {
  it('quét đủ 3 + 3 thẻ số liệu, nhãn nhỏ xanh là điểm nhấn duy nhất', () => {
    expect([...catalogStats.matchAll(NUMBER)]).toHaveLength(3);
    expect([...usersStats.matchAll(NUMBER)]).toHaveLength(3);
    expect(catalogStats.split(EYEBROW)).toHaveLength(4);
    expect(usersStats.split(EYEBROW)).toHaveLength(4);
  });

  it('số họ danh mục mực tối #212b32 của họ danh mục, không xanh đặc', () => {
    for (const m of catalogStats.matchAll(NUMBER)) {
      expect(m[1].toLowerCase()).toBe('#212b32');
      expect(m[1].toLowerCase()).not.toBe('#003087');
    }
  });

  it('số họ người dùng giữ nguyên chữ tối #1F2A33 làm chuẩn đối chiếu', () => {
    for (const m of usersStats.matchAll(NUMBER)) {
      expect(m[1]).toBe('#1F2A33');
    }
  });

  it('giữ nguyên nhãn, chú thích tiếng Việt có dấu và biểu thức dữ liệu', () => {
    for (const text of [
      'Đang khớp',
      'Đang hiển thị',
      'Trang',
      'Tổng số: {filtered.length} / {rows.length} dòng',
      'dòng trên trang hiện tại',
      'theo điều kiện lọc hiện tại',
      '{filtered.length}',
      '{pageRows.length}',
      '{safePage} / {totalPages}',
    ]) {
      expect(catalogStats).toContain(text);
    }
    expect(catalogStats).toContain('role="status"');
    expect(catalogStats).toContain('aria-live="polite"');
    for (const text of [
      'Tổng người dùng',
      'Đang hiển thị',
      'Đã khóa trên trang này',
    ]) {
      expect(usersStats).toContain(text);
    }
  });
});

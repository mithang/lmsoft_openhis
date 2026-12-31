import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 95 S2 web-base-web — UI mẫu 3 chỉ trong src/app:
 * thanh trên #003087, menu ngang không sidebar, trắng nghiêm
 * túc một xanh, nội dung full màn hình, chữ >=14px, đích chạm
 * >=44px, tiếng Việt có dấu. Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review (quét nền 4c8761959, src/app): bảng màu một
 * xanh #003087 (đỏ chỉ lỗi/khóa), không gradient, không chữ
 * dưới 14px, không max-w gom giữa, đích chạm >=44px — đã sạch
 * qua các vòng trước; loading.tsx/global-error.tsx vừa bổ sung
 * vòng 93–94. Khuyết thật còn sót ở tiêu đề trang h1: 14 thẻ
 * h1 trong src/app chia hai họ trình bày — 9 tiêu đề chữ tối
 * font-bold (trang chủ, từ điển, người dùng, đổi mật khẩu,
 * giới thiệu, lỗi, không tìm thấy và PremiumCatalogHero dùng
 * cho phần lớn trang danh mục), nhưng 5 trang họ cơ sở/ứng
 * dụng (co-so, co-so/chi-tiet, co-so/ung-dung, ung-dung,
 * ung-dung/co-so) lại font-extrabold chữ xanh #003087. Cùng
 * một cổng, chuyển menu qua lại tiêu đề chính nhảy màu/độ đậm
 * giữa xanh đậm và chữ tối; ở 5 trang đó xanh đã có ở thanh
 * trên, vạch đỉnh thẻ, dòng nhãn nhỏ và chấm điểm chính nên
 * tiêu đề xanh nữa là thừa màu, lệch tinh thần mẫu 3 trắng
 * nghiêm túc một xanh nhấn (tiêu đề chữ tối như NHS/TrakCare).
 * Senior tự duyệt: 5 h1 đó về font-bold chữ tối #1F2A33 đúng
 * họ đa số, giữ nguyên id, chữ tiêu đề tiếng Việt có dấu,
 * cỡ text-2xl/sm:text-3xl và mọi logic/dữ liệu/route/
 * data-testid; xanh #003087 vẫn là điểm nhấn ở nhãn nhỏ,
 * vạch đỉnh và liên kết. Chưa kiểm trình duyệt trong slice —
 * web-checker xác nhận sau hợp nhất.
 */
function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'api' ? [] : tsxFiles(path);
    return name.endsWith('.tsx') ? [path] : [];
  });
}

const appDir = join(process.cwd(), 'src/app');
const h1s = tsxFiles(appDir).flatMap((path) => {
  const src = readFileSync(path, 'utf8');
  return [...src.matchAll(/<h1\b[^>]*?className="([^"]*)"/gs)].map((m) => ({
    path: path.slice(appDir.length + 1),
    className: m[1],
  }));
});

describe('vòng 95 S2 — tiêu đề h1 một họ chữ tối mẫu 3, xanh chỉ làm điểm nhấn', () => {
  it('quét đủ 14 thẻ h1 trong src/app ngoài api', () => {
    expect(h1s).toHaveLength(14);
  });

  it('không h1 nào chữ xanh #003087 hay font-extrabold', () => {
    for (const h1 of h1s) {
      expect(h1.className, h1.path).not.toContain('text-[#003087]');
      expect(h1.className, h1.path).not.toContain('font-extrabold');
    }
  });

  it('mọi h1 font-bold chữ tối, cỡ text-2xl và xuống dòng được', () => {
    for (const h1 of h1s) {
      expect(h1.className, h1.path).toContain('font-bold');
      expect(h1.className, h1.path).toMatch(/text-\[#(1F2A33|212b32)\]/);
      expect(h1.className, h1.path).toContain('text-2xl');
      expect(h1.className, h1.path).toContain('break-words');
    }
  });

  it('5 trang cơ sở/ứng dụng giữ id và tiêu đề tiếng Việt có dấu, xanh còn ở nhãn nhỏ/vạch đỉnh', () => {
    const pages: [string, string, string][] = [
      ['co-so/page.tsx', 'co-so-tieu-de', 'Quản lý cơ sở'],
      ['co-so/chi-tiet/page.tsx', 'co-so-chi-tiet-tieu-de', 'Chi tiết cơ sở'],
      ['co-so/ung-dung/page.tsx', 'co-so-ung-dung-tieu-de', 'Ứng dụng của cơ sở'],
      ['ung-dung/page.tsx', 'ung-dung-tieu-de', 'Ứng dụng hệ thống'],
      ['ung-dung/co-so/page.tsx', 'ung-dung-co-so-tieu-de', 'Cơ sở của ứng dụng'],
    ];
    for (const [rel, id, title] of pages) {
      const src = readFileSync(join(appDir, rel), 'utf8');
      expect(src, rel).toContain(`id="${id}"`);
      expect(src, rel).toContain(`>${title}</h1>`);
      expect(src, rel).toContain('border-t-[#003087]');
      expect(src, rel).toContain('uppercase tracking-[0.14em] text-[#003087]');
      expect(src, rel).toContain('sm:text-3xl');
    }
  });
});

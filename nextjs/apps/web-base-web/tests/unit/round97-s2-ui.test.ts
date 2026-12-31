import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 97 S2 web-base-web — UI mẫu 3 chỉ trong src/app:
 * thanh trên #003087, menu ngang không sidebar, trắng trong
 * nghiêm túc, một xanh duy nhất, nội dung full màn hình
 * không gom giữa, không gradient/nhiều màu, đích chạm
 * >=44px, chữ >=14px, tiếng Việt có dấu đầy đủ. Quy trình:
 * Planning → Review → Development → Testing → Review →
 * Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review (quét nền 11b81516f, src/app ngoài api):
 * bảng màu một xanh #003087 (đỏ chỉ lỗi/khóa), không
 * gradient, không chữ dưới 14px, không max-w gom giữa,
 * đích chạm >=44px, h1 một họ chữ tối (vòng 95), hover/
 * focus trang lỗi toàn cục (vòng 96) đã sạch. Khuyết thật
 * còn sót ở đầu mục đánh số 01/02: cùng một mẫu đầu mục
 * (ô số 44px + h2 + dòng mô tả) chia hai họ trình bày —
 * 3 đầu mục họ quản trị người dùng (quan-tri/nguoi-dung,
 * quan-tri/nguoi-dung/[account]) dùng ô số trắng viền xám
 * #D0D7DE, số xanh font-bold text-sm, h2 chữ tối #1F2A33,
 * mô tả xám #5A6B76; nhưng 4 đầu mục họ ứng dụng
 * (ung-dung, ung-dung/co-so) lại ô số xanh đặc #003087
 * chữ trắng font-extrabold (riêng ung-dung còn text-base
 * lệch cỡ), h2 chữ xanh #003087, mô tả xám đậm hơn
 * #42525E. Chuyển menu giữa hai họ trang, cùng một đầu mục
 * 01/02 nhảy từ trắng nghiêm túc sang khối xanh đặc + tiêu
 * đề xanh — thừa màu đúng điều mẫu 3 tránh (xanh đã có ở
 * thanh trên, nhãn nhỏ, vạch đỉnh thẻ và số trong ô).
 * Senior tự duyệt: 4 đầu mục họ ứng dụng về đúng họ quản
 * trị — ô số trắng viền xám, số xanh font-bold text-sm,
 * h2 chữ tối #1F2A33, mô tả #5A6B76; giữ nguyên
 * aria-hidden, chữ số, tiêu đề/mô tả tiếng Việt có dấu,
 * cấu trúc và mọi logic/dữ liệu/route/data-testid. Khóa
 * cũ vòng 37 (bảng màu 5 trang cơ sở/ứng dụng) cập nhật
 * thêm xám #5A6B76 vốn đã là màu mô tả đầu mục của họ
 * quản trị — ghi rõ là stale lock do chính thay đổi này.
 * Chưa
 * kiểm trình duyệt trong slice — web-checker xác nhận sau
 * hợp nhất.
 */
function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'api' ? [] : tsxFiles(path);
    return name.endsWith('.tsx') ? [path] : [];
  });
}

const appDir = join(process.cwd(), 'src/app');
const BADGE =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-sm font-bold text-[#003087] shadow-none';
const H2 = 'text-lg font-bold tracking-tight text-[#1F2A33]';
const DESC = 'mt-0.5 text-sm leading-6 text-[#5A6B76]';

const sections = tsxFiles(appDir).flatMap((path) => {
  const src = readFileSync(path, 'utf8');
  return [...src.matchAll(/<span aria-hidden="true" className="([^"]*)">(0[12])<\/span>\s*<div className="min-w-0">\s*<h2 className="([^"]*)">([^<]*)<\/h2>\s*<p className="([^"]*)">/g)].map(
    (m) => ({
      path: path.slice(appDir.length + 1),
      badge: m[1],
      num: m[2],
      h2: m[3],
      title: m[4],
      desc: m[5],
    }),
  );
});

describe('vòng 97 S2 — đầu mục đánh số 01/02 một họ trắng nghiêm túc mẫu 3', () => {
  it('quét đủ 7 đầu mục đánh số trong src/app ngoài api', () => {
    expect(sections).toHaveLength(7);
    expect(sections.map((s) => s.num).sort()).toEqual([
      '01',
      '01',
      '01',
      '01',
      '02',
      '02',
      '02',
    ]);
  });

  it('mọi ô số trắng viền xám, số xanh font-bold text-sm, không xanh đặc/extrabold', () => {
    for (const s of sections) {
      expect(s.badge, s.path).toBe(BADGE);
      expect(s.badge, s.path).not.toContain('bg-[#003087]');
      expect(s.badge, s.path).not.toContain('font-extrabold');
    }
  });

  it('mọi h2 đầu mục chữ tối #1F2A33, mô tả xám #5A6B76', () => {
    for (const s of sections) {
      expect(s.h2, s.path).toBe(H2);
      expect(s.desc, s.path).toBe(DESC);
    }
  });

  it('4 đầu mục họ ứng dụng giữ nguyên tiêu đề tiếng Việt có dấu', () => {
    const titles = sections
      .filter((s) => s.path.startsWith('ung-dung/'))
      .map((s) => s.title)
      .sort();
    expect(titles).toEqual(
      [
        'Quản trị ứng dụng',
        'Quản trị ứng dụng và quyền cơ sở',
        'Tra cứu ứng dụng đã đăng ký',
        'Ủy quyền cơ sở theo ứng dụng',
      ].sort(),
    );
  });
});

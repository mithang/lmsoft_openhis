import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 39 — S2 UI mẫu 3, chỉ src/components + src/app.
 * Rà tại nền cfe607f64, ba lỗi thật còn sót:
 * - DrgGroupForm EngineMessages render thô {m}: schema BFF
 *   z.array(z.string()) cho phép thông điệp rỗng/toàn khoảng
 *   trắng, kiểm tra phía client chỉ Array.isArray — một thông
 *   điệp rỗng thành bullet trống trơn, người xem không biết bộ
 *   máy có trả thông điệp hay danh sách bị lỗi hiển thị. Mọi ô
 *   DRG anh em đã qua cellText/fallback tiếng Việt có dấu.
 *   Thông điệp thật giữ nguyên văn, chỉ rỗng mới hiện
 *   "— (thông điệp trống)".
 * - Shell panel menu hệ thống: tiêu đề workspace lấy từ menu DB
 *   gốc nhưng <p> không có lớp bẻ chuỗi, trong khi tên mục gốc
 *   và mục con ngay dưới đều min-w-0 + break-words +
 *   [overflow-wrap:anywhere]. Tên workspace là chuỗi liền dài
 *   (mã/tên không khoảng trắng) ép cột grid tràn ngang mobile.
 * - Trang tổng quan phân trang cách dùng thuốc: link Trước/Sau
 *   chỉ min-h-[44px] + px-3, không sàn ngang — chữ "Sau" ngắn
 *   nhất trong các đích chạm phân trang, bề ngang phụ thuộc
 *   font và sát/dưới chuẩn 44px hai chiều; nút phân trang anh
 *   em (SsoAdminGrids ghostCls) đã min-w-[44px]. Thêm sàn ngang
 *   cho cả hai link, giữ nguyên href/aria-label.
 * Mẫu 3 giữ nguyên: header #003087, menu ngang không sidebar,
 * trắng chủ đạo, không gradient/đa màu trang trí.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const drg = read('src/components/DrgGroupForm.tsx');
const shell = read('src/components/Shell.tsx');
const home = read('src/app/page.tsx');

describe('MRQC r39 S2 — DRG thông điệp rỗng có fallback tiếng Việt', () => {
  it('thông điệp rỗng/toàn khoảng trắng hiện "— (thông điệp trống)", không bullet trống', () => {
    expect(drg).toContain(
      "<li key={i} className=\"break-words [overflow-wrap:anywhere]\">{typeof m === 'string' && m.trim() !== '' ? m : '— (thông điệp trống)'}</li>",
    );
    expect(drg).not.toContain(
      '<li key={i} className="break-words [overflow-wrap:anywhere]">{m}</li>',
    );
  });

  it('danh sách thông điệp trống hẳn vẫn có câu tiếng Việt có dấu', () => {
    expect(drg).toContain('Bộ máy phân nhóm không trả thông điệp nào cho hồ sơ này.');
  });
});

describe('MRQC r39 S2 — Shell tiêu đề workspace không tràn chuỗi liền mobile', () => {
  it('tiêu đề workspace có min-w-0 + bẻ chuỗi liền như mục gốc/mục con dưới nó', () => {
    expect(shell).toContain(
      '<p className="min-w-0 break-words [overflow-wrap:anywhere] pb-1 pt-2 text-sm font-bold uppercase tracking-wide text-[#003087]">',
    );
    expect(shell).not.toContain(
      '<p className="pb-1 pt-2 text-sm font-bold uppercase tracking-wide text-[#003087]">',
    );
    expect(shell).toContain('{s.workspace} ({itemCount})');
  });
});

describe('MRQC r39 S2 — phân trang trang tổng quan đích chạm ngang 44px', () => {
  it('link Trước và Sau đều có sàn ngang min-w-[44px] cùng min-h-[44px]', () => {
    const cls =
      'className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-slate-300 px-3 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"';
    expect(home.split(cls).length - 1).toBe(2);
    expect(home).toContain('aria-label="Trang trước cách dùng thuốc"');
    expect(home).toContain('aria-label="Trang sau cách dùng thuốc"');
  });
});

describe('MRQC r39 S2 — mẫu 3 khóa regression', () => {
  it('header một xanh #003087, menu ngang, không gradient ở ba màn sửa', () => {
    expect(shell).toContain('bg-[#003087]');
    for (const src of [drg, shell, home]) {
      expect(src).not.toContain('gradient');
      expect(src).not.toMatch(/\btext-xs\b/);
    }
  });
});

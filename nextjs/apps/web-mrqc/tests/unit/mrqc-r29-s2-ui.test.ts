import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 29 — S2 UI: đóng residual từ vòng 23/25 ở màn chọn
 * người dùng (/nguoi-dung/chon). Nút "Bỏ chọn" trong danh sách đã
 * chọn còn min-h 32px và hàng lá không checkbox trong cây còn
 * min-h 36px — hai đích cuối cùng dưới chuẩn chạm 44px của
 * portal (vòng 25 đã nâng mọi điều khiển còn lại, nhưng hai chỗ
 * này bị test vòng 23 ghim nguyên văn class nên để lại).
 * Vòng này nâng cả hai lên 44px, bổ sung vòng focus-visible
 * #003087 cho nút Bỏ chọn như các nút anh em, và cập nhật các
 * assertion cũ đang ghim 32/36px của chính màn này:
 * mrqc-r23-s2-ui, mrqc-r25-s2-ui, mrqc-round21-s5-globals-css,
 * mrqc-round26-s5-globals-css, mrqc-round27-s5-globals-css
 * (chỉ tiền đề về class của màn này; quy tắc globals.css cho
 * 32/36/40px giữ nguyên vì màn khác có thể còn dùng).
 * Mẫu 3 giữ nguyên: trắng, một xanh #003087, không
 * sidebar/gradient, chữ nhập >= 16px, chống tràn mobile 390px.
 */

const root = process.cwd();
const src = readFileSync(
  join(root, 'src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);

const count = (needle: string) => src.split(needle).length - 1;
const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

describe('MRQC r29 S2 — nút Bỏ chọn và hàng lá lên chuẩn chạm 44px', () => {
  it('nút Bỏ chọn 44px, không bị tên dài ép, có vòng focus như nút anh em', () => {
    expect(src).toContain(
      `className="min-h-[44px] shrink-0 rounded-md border border-[#D0D7DE] bg-white px-3 py-1 text-sm font-medium text-[#003087] ${FOCUS}"`,
    );
  });

  it('hàng lá không checkbox 44px, vẫn bẻ chuỗi liền chống tràn', () => {
    expect(src).toContain(
      '<span className="flex min-h-[44px] min-w-0 items-center gap-2 break-words [overflow-wrap:anywhere]">',
    );
  });

  it('không còn đích chạm 32/36/40px nào trong màn; mọi min-h đều 44px', () => {
    expect(count('min-h-[32px]')).toBe(0);
    expect(count('min-h-[36px]')).toBe(0);
    expect(count('min-h-[40px]')).toBe(0);
    // Ô tìm + 3 nhãn tùy chọn + Tải lại + Xác nhận + Sao chép +
    // Bỏ chọn + hàng checkbox + summary + hàng lá = 11 chỗ 44px.
    expect(count('min-h-[44px]')).toBe(11);
  });
});

describe('MRQC r29 S2 — chữ nhập >= 16px, chống tràn mobile 390px', () => {
  it('không ô nhập/textarea nào chữ dưới 16px (iOS không tự phóng to)', () => {
    expect(src).not.toMatch(/<(?:input|textarea)\b[^>]*\btext-(?:xs|sm)\b/);
    expect(src).not.toMatch(/text-\[(?:[0-9]|1[0-5])px\]/);
    // Ô tìm và textarea kết quả đều text-base (16px).
    expect(count('text-base')).toBeGreaterThanOrEqual(2);
  });

  it('tên/mã dài liền chuỗi bẻ dòng, nút không ép tràn, không bề rộng cứng', () => {
    expect(src).toContain(
      '<li key={n.id} className="flex flex-wrap items-center gap-2">',
    );
    expect(src).toContain(
      '<span className="min-w-0 break-words [overflow-wrap:anywhere]">',
    );
    expect(src).toContain('<div className="min-w-0 flex-1 basis-[240px]">');
    expect(src).not.toContain('min-w-[240px]');
    expect(src).not.toMatch(/(?<![-\w])w-\[\d+px\]/);
  });
});

describe('MRQC r29 S2 — mẫu 3 giữ nguyên ở màn chọn người dùng', () => {
  it('trắng, một xanh #003087, không gradient/sidebar, không chữ <14px', () => {
    expect(src).not.toContain('gradient');
    expect(src).not.toMatch(/sidebar/i);
    expect(src).not.toMatch(/\btext-xs\b/);
    expect(src).toContain('bg-white');
    const hexes = new Set(
      [...src.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toLowerCase()),
    );
    expect([...hexes].sort()).toEqual(['#00215c', '#003087', '#d0d7de']);
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 42 — S2 UI mẫu 3, chỉ src/components.
 * Rà tại nền f0b762a9c, ưu tiên component chưa sửa gần đây
 * (ChamDiemClient r35, SysConfigClient r37), ba điểm lỗi thật:
 * - ChamDiemClient: initialZyh từ tham số URL toàn khoảng trắng
 *   (hoặc rỗng) là chuỗi truthy/rỗng nên `?? '01000'` không lùi
 *   về mặc định — ô Số nhập viện hiện trắng như chưa nhập nhưng
 *   giá trị đệm vẫn nằm trong ô, bấm Tải bị chặn khó hiểu. Trắng
 *   phải như vắng mặt: lùi về số nhập viện mặc định đã có.
 * - SysConfigClient: lưới sm:grid-cols-3 của biểu mẫu tìm kiếm
 *   chỉ có nhãn + nút nên trống nguyên 1/3 bề ngang, ô từ khóa
 *   bị bóp còn 1/3; biểu mẫu cập nhật ô Giá trị mới (thường là
 *   đường dẫn/JSON dài) cũng chỉ 1/3. Nhãn từ khóa và nhãn giá
 *   trị chiếm 2 cột, nội dung dùng hết bề ngang mẫu 3.
 * Mẫu 3 giữ nguyên: header #003087, menu ngang không sidebar,
 * trắng chủ đạo, một xanh, không gradient/đa màu trang trí,
 * tiếng Việt có dấu, đích chạm 44px, chữ nhập text-base.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const chamDiem = read('src/components/ChamDiemClient.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');

describe('MRQC r42 S2 — ChamDiemClient số nhập viện trắng lùi mặc định', () => {
  it('initialZyh toàn khoảng trắng/rỗng dùng mặc định 01000 như vắng mặt', () => {
    expect(chamDiem).toContain(
      "useState(initialZyh?.trim() ? initialZyh : '01000')",
    );
    expect(chamDiem).not.toContain("useState(initialZyh ?? '01000')");
  });

  it('ô nhập vẫn đích chạm 44px, chữ text-base, nhãn tiếng Việt có dấu', () => {
    expect(chamDiem).toContain('Số nhập viện');
    expect(chamDiem).toContain("min-h-[44px] w-full min-w-0 max-w-full");
    expect(chamDiem).toContain('text-base');
  });
});

describe('MRQC r42 S2 — SysConfigClient lưới không trống/bóp ô nhập', () => {
  it('nhãn từ khóa chiếm 2/3 cột, hết khoảng trống 1/3 bên phải', () => {
    expect(sysConfig).toContain(
      '<label className="min-w-0 text-sm text-slate-700 sm:col-span-2">Từ khóa (Mã/Tên cấu hình)',
    );
  });

  it('nhãn giá trị mới chiếm 2/3 cột cho giá trị cấu hình dài', () => {
    expect(sysConfig).toContain(
      '<label className="min-w-0 text-sm text-slate-700 sm:col-span-2">Giá trị mới',
    );
    expect(sysConfig).toContain(
      '<label className="min-w-0 text-sm text-slate-700">Mã cấu hình',
    );
  });

  it('ô nhập/nút giữ đích chạm 44px và chữ nhập text-base', () => {
    expect(sysConfig).toContain(
      "const inputCls = 'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 py-2 text-base",
    );
    expect(sysConfig).toContain(
      "const btnCls = 'min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md bg-[#003087]",
    );
  });
});

describe('MRQC r42 S2 — mẫu 3 khóa regression', () => {
  it('một xanh #003087 ở nút chính, không gradient, không text-xs', () => {
    expect(sysConfig).toContain('#003087');
    for (const src of [chamDiem, sysConfig]) {
      expect(src).not.toContain('gradient');
      expect(src).not.toMatch(/\btext-xs\b/);
    }
  });
});

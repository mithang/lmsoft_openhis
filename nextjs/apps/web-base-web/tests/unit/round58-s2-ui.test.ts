import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 58 S2 web-base-web — giao diện mẫu 3 (thanh trên #003087,
 * menu ngang, không sidebar, trắng nghiêm túc một xanh, nội dung
 * trải hết màn hình, không gradient/thẻ nhiều màu), chỉ
 * src/components/** trừ file phiên.
 *
 * Khuyết hiển thị thật đã sửa: Mau3States vòng 55 và ba component
 * vòng 57 đã chuẩn hóa trạng thái tải/lỗi/rỗng thành hộp trắng
 * trải hết chiều ngang, vạch trái một xanh #003087 (đỏ chỉ cho
 * lỗi thật), căn trái; nhưng ClientsDataPanel và DiagnoseLookup còn
 * sót kiểu cũ lệch hẳn: hộp tải/rỗng nền xám
 * #f0f4f5 phủ cả khối, chữ rỗng căn giữa, hộp lỗi viền hồng mỏng
 * border-red-200. Nay đồng bộ tại chỗ theo đúng hộp Mau3States,
 * giữ nguyên chữ, data-testid, ref/tiêu điểm, vai trò live
 * (alert chỉ bọc câu chữ lỗi ở tra cứu chẩn đoán, nút thử lại
 * ngoài vùng live, đích chạm 44px).
 *
 * Lưu ý globals.css gắn vạch trái currentColor cho mọi
 * [role='alert'] và p/div[role='status'] trong main: hộp tải/
 * rỗng đặt màu chữ #003087 để vạch đúng một xanh, chữ thật trong
 * span tối #212b32; vạch đó trên khối lỗi lồng trong hộp tra cứu
 * chẩn đoán được gỡ bằng variant [&_[role=alert]]:!border-l-0.
 * Hộp rỗng lồng trong details của ClientsDataPanel giữ m-3 nên
 * không đặt w-full (tràn ngang bị li overflow-hidden cắt viền).
 *
 * Residual trung thực: chưa kiểm trực tiếp trên trình duyệt
 * trong slice này — web-checker xác nhận máy tính và điện thoại
 * sau khi parent hợp nhất; hộp rỗng DetailGroups vẫn nền xám
 * căn giữa như cũ vì test dot-r27 khóa sự hiện diện bg-[#f0f4f5]
 * trong file đó (ngoài phạm vi test vòng này, parent cập nhật
 * test cũ khi hợp nhất nếu muốn đồng bộ nốt); đầu panel/tiêu đề
 * summary của
 * ClientsDataPanel vẫn nền xám nhạt #f0f4f5 như cũ (khung panel,
 * ngoài phạm vi trạng thái của vòng này) và câu lỗi từ khóa tra
 * cứu chẩn đoán vẫn dòng chữ đỏ dưới ô tìm như cũ.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const panel = strip(read('src/components/ClientsDataPanel.tsx'));
const diag = strip(read('src/components/DiagnoseLookup.tsx'));
const all = [panel, diag];

const LOAD_BOX =
  'flex min-h-[96px] w-full min-w-0 max-w-none items-center gap-3 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-sm font-medium text-[#003087] shadow-none';
const EMPTY_BOX =
  'flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-dashed border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium text-[#003087] shadow-none';
const SPAN = 'min-w-0 break-words text-[#212b32] [overflow-wrap:anywhere]';

describe('vòng 58 S2 — trạng thái tải/lỗi/rỗng hai component còn sót theo hộp mẫu 3', () => {
  it('đang tải là hộp trắng vạch trái một xanh, không còn nền xám phủ khối', () => {
    expect(panel).toContain(`role="status" aria-live="polite" className="${LOAD_BOX}"`);
    expect(panel).toContain(`<span className="${SPAN}">Đang tải dữ liệu khởi tạo thật…</span>`);
    expect(diag).toContain(`data-testid="chan-doan-loading" role="status" aria-live="polite" className="${LOAD_BOX}"`);
    expect(diag).toContain(`<span className="${SPAN}">Đang tải dữ liệu chẩn đoán thật…</span>`);
    for (const src of [panel, diag]) {
      expect(src).toContain('className="his-crud-spinner shrink-0"');
      expect(src).not.toContain('bg-[#f0f4f5] px-4 py-3 text-sm font-medium');
    }
  });

  it('hộp lỗi trắng vạch trái đỏ, bỏ viền hồng mỏng, giữ ref/tiêu điểm và nút thử lại', () => {
    expect(panel).toContain(
      '<p ref={errorRef} tabIndex={-1} role="alert" className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-sm font-bold leading-relaxed text-red-800 shadow-none [overflow-wrap:anywhere] focus:outline-none',
    );
    expect(diag).toContain(
      'data-testid="chan-doan-error" className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-sm font-bold leading-relaxed text-red-800 shadow-none [overflow-wrap:anywhere] [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0"',
    );
    expect(diag).toContain('<div role="alert">');
    expect(diag).toContain('data-testid="chan-doan-retry"');
    expect(diag).toContain('min-h-[44px] min-w-[44px]');
    for (const src of [panel, diag]) {
      expect(src).not.toContain('border-red-200');
    }
  });

  it('hộp rỗng trắng vạch xanh căn trái, không còn nền xám căn giữa', () => {
    expect(panel).toContain(`role="status" className="mt-2 ${EMPTY_BOX}"><span className="${SPAN}">Chưa có cơ sở cấp cao nhất nào.</span>`);
    expect(panel).toContain(`role="status" className="mt-2 ${EMPTY_BOX}"><span className="${SPAN}">`);
    expect(panel).toContain('Không tìm thấy loại hoặc mục từ điển phù hợp.');
    expect(panel).toContain('Chưa có loại từ điển nào.');
    // Hộp rỗng lồng trong details giữ m-3, không w-full để khỏi
    // tràn ngang bị li overflow-hidden cắt mất viền phải.
    expect(panel).toContain(
      `role="status" className="m-3 flex min-h-[72px] min-w-0 max-w-none items-center rounded-sm border border-dashed border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium text-[#003087] shadow-none"><span className="${SPAN}">Loại này chưa có mục nào.</span>`,
    );
    expect(panel).not.toContain('m-3 flex min-h-[72px] w-full');
    expect(diag).toContain(
      'data-testid="chan-doan-empty" role="status" className="flex min-h-[72px] w-full min-w-0 max-w-none flex-col items-start justify-center rounded-sm border border-dashed border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium text-[#003087] shadow-none"',
    );
    expect(diag).toContain('Không tìm thấy chẩn đoán nào khớp điều kiện tìm kiếm.');
    for (const src of all) {
      expect(src).not.toContain('bg-[#f0f4f5] px-4 py-6 text-center');
      expect(src).not.toContain('justify-center border border-dashed');
    }
  });

  it('giữ nguyên mẫu 3: một xanh, không gradient, không màu lạ trong hai file', () => {
    for (const src of all) {
      expect(src).toContain('#003087');
      expect(src).not.toMatch(/gradient/i);
      expect(src).not.toMatch(/bg-(teal|emerald|amber|violet|purple|pink|orange|cyan|sky|indigo|lime|fuchsia|rose)-/);
      expect(src).not.toMatch(/shadow-(md|lg|xl)/);
    }
  });
});

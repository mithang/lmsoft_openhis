import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 9 — S2 UI: sửa defect vòng 8, /ho-so/cham-diem tràn ngang
 * 53px trên mobile (desktop 0).
 *
 * Nguyên nhân cấu trúc: ô chọn loại mẫu lấy bề rộng nội tại theo nhãn
 * option dài nhất, nhãn form là mục grid (min-width:auto mặc định) và
 * inputCls không có w-full/min-w-0/max-w-full nên cột grid bị ép rộng
 * hơn viewport hẹp; khung bảng và các hộp lỗi/thông báo cũng không có
 * min-w-0/break-words để co theo màn hình, chữ mã/ghi chú dài không
 * khoảng trắng ép bảng rộng ra ngoài khung cuộn.
 *
 * Guard khóa cấu trúc chống tràn: mọi khung cha min-w-0 + max-w-full,
 * điều khiển form w-full + min-w-0, bảng nằm trong khung
 * overflow-x-auto riêng, ô chữ break-words + overflow-wrap:anywhere,
 * không bề rộng cố định vượt viewport mobile. Không mất cột/chức
 * năng: đủ 5 cột, nút Tải/Lưu, đích chạm 44px, chữ >= 14px (text-sm),
 * mẫu 3 một xanh #003087, tiếng Việt có dấu.
 * Residual: tràn thật trên trình duyệt mobile do web-checker vòng 9
 * đo lại sau khi build; test này chỉ khóa cấu trúc.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const chamDiem = read('src/components/ChamDiemClient.tsx');

describe('MRQC r9 S2 — chấm điểm hết tràn ngang mobile', () => {
  it('khung gốc, form và lưới điều kiện co được theo viewport (min-w-0 + max-w-full)', () => {
    expect(chamDiem).toContain('<div className="mt-4 min-w-0 max-w-full">');
    expect(chamDiem).toContain(
      'className="flex min-w-0 max-w-full flex-col gap-4 rounded-md border border-slate-200 bg-white p-4"',
    );
    expect(chamDiem).toContain('<div className="grid min-w-0 gap-4 md:grid-cols-2">');
    // Cả 4 nhãn điều kiện là mục grid co được, không ép cột theo nội dung.
    expect(chamDiem.split('className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800"').length - 1).toBe(4);
  });

  it('ô chọn/ô nhập đầy bề rộng cột nhưng không vượt viewport, vẫn 44px và chữ text-base', () => {
    expect(chamDiem).toContain(
      "'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]'",
    );
    // Ô Số lỗi giữ bề rộng cố định nhỏ trong khung bảng cuộn ngang.
    expect(chamDiem).toContain('className="min-h-[44px] w-24 rounded-md border border-slate-300 px-2 text-base');
  });

  it('bảng nằm trong khung overflow-x-auto riêng, ô chữ dài tự bẻ dòng', () => {
    expect(chamDiem).toMatch(
      /<div className="mt-4 min-w-0 max-w-full overflow-x-auto">\s*<AppTable/,
    );
    // Mã, tên, điểm, ghi chú: 4 ô chữ đều break-words + anywhere để
    // chuỗi dài không khoảng trắng không ép bảng tràn khỏi khung.
    expect(chamDiem.split('className="break-words [overflow-wrap:anywhere]"').length - 1).toBe(4);
  });

  it('hộp lỗi/thông báo/cảnh báo bẻ dòng, không đẩy trang rộng ra', () => {
    expect(chamDiem.split('min-w-0 break-words').length - 1).toBeGreaterThanOrEqual(4);
    expect(chamDiem).toContain('className="mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md bg-red-50 px-3 py-2 text-sm text-red-800"');
    expect(chamDiem).toContain('className="mt-4 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-[#003087] bg-white px-3 py-2 text-sm text-slate-800"');
  });

  it('không bề rộng cố định nào vượt viewport mobile 320px', () => {
    const fixed = [...chamDiem.matchAll(/(?:^|[\s"'`])(?:min-)?w-\[(\d+)px\]/g)].map((m) => Number(m[1]));
    for (const px of fixed) expect(px).toBeLessThanOrEqual(320);
    expect(chamDiem).not.toMatch(/w-screen|min-w-max|whitespace-nowrap/);
  });

  it('không mất cột/chức năng, mẫu 3 một xanh, chữ không dưới 14px', () => {
    for (const header of ['Mã hạng mục', 'Tên hạng mục', 'Điểm trừ mỗi lỗi', 'Số lỗi', 'Ghi chú']) {
      expect(chamDiem).toContain(`header: '${header}'`);
    }
    expect(chamDiem).toContain('caption="Bảng chấm điểm kiểm soát chất lượng"');
    expect(chamDiem).toContain('Tải bảng chấm điểm');
    expect(chamDiem).toContain('Lưu điểm chấm');
    expect(chamDiem).toContain('#003087');
    expect(chamDiem).not.toMatch(/bg-gradient|teal|emerald/);
    expect(chamDiem).not.toContain('text-xs');
  });
});

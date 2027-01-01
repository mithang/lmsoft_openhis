import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 24 — S2 UI (chỉ src/components, không globals.css,
 * không src/lib, không Shell.tsx): ô chọn lấy nhãn từ dữ liệu
 * thật ép tràn ngang mobile ở màn hạng mục / tin nhắn / duyệt
 * dữ liệu chung.
 *
 * Defect thật (đọc code nền b64a0d0c2): vòng 9 S2 đã đo live ở
 * ChamDiemClient — ô <select> không w-full/min-w-0/max-w-full
 * lấy bề rộng nội tại theo nhãn option dài nhất, ép tràn ngang
 * mobile 53px; sửa ở đó bằng inputCls có đủ ba chốt bề rộng và
 * nhãn bọc có min-w-0. Ba màn anh em còn nguyên mẫu cũ:
 * - HangMucClient: select loại mẫu bệnh án, nhãn option là tên
 *   loại mẫu từ dữ liệu gốc (types), inputCls thiếu ba chốt,
 *   8 nhãn bọc không min-w-0 (form tải + form thêm/sửa).
 * - TinNhanClient: select người nhận, nhãn option là
 *   "tên bác sĩ (mã)" từ dữ liệu gốc, inputCls thiếu ba chốt,
 *   3 nhãn bọc không min-w-0; textarea nội dung phản hồi dùng
 *   chung inputCls chỉ có px-3 nên chữ sát viền trên/dưới
 *   (textarea kết quả ở màn chọn người dùng đã có py-2).
 * - ManageBrowse: select lọc client-side ở /mau-benh-an lấy
 *   nhãn từ tên loại bệnh án trong dữ liệu đã tải, cả 4 điều
 *   khiển (select/input biểu mẫu + ô tìm/lọc client-side)
 *   thiếu ba chốt, 3 nhãn bọc không min-w-0.
 * Nhãn bọc là flex item của form flex-col / lưới: min-width tự
 * động bằng min-content của select nên chỉ sửa select mà không
 * sửa nhãn thì nhãn vẫn tràn theo (đúng lý do ChamDiem sửa cả
 * hai). Sửa tối thiểu tại class, giữ nguyên dữ liệu, hành vi,
 * focus và aria. Mẫu 3 giữ nguyên: trắng, một xanh #003087,
 * chữ >= 14px, đích chạm 44px, không gradient/đa màu.
 * Residual: ô nhập cố định bề rộng nội tại nhỏ (đăng nhập, tìm
 * hồ sơ, cây loại mẫu, nhân viên theo chức vụ) không tràn ở
 * khổ mobile thường nên không đụng; tràn thật do web-checker
 * đo sau build.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const hangMuc = read('src/components/HangMucClient.tsx');
const tinNhan = read('src/components/TinNhanClient.tsx');
const manageBrowse = read('src/components/ManageBrowse.tsx');
const chamDiem = read('src/components/ChamDiemClient.tsx');

const count = (src: string, needle: string) => src.split(needle).length - 1;
const LABEL = 'className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-800"';
const LABEL_OLD = 'className="flex flex-col gap-1 text-sm font-medium text-slate-800"';
const INPUT_CLS =
  "'min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]'";

describe('MRQC r24 S2 — tiền lệ vòng 9 ở chấm điểm còn nguyên', () => {
  it('ChamDiemClient giữ inputCls ba chốt + nhãn min-w-0', () => {
    expect(chamDiem).toContain(INPUT_CLS);
    expect(count(chamDiem, LABEL)).toBe(4);
  });
});

describe('MRQC r24 S2 — hạng mục: select loại mẫu không tràn mobile', () => {
  it('inputCls có đủ w-full/min-w-0/max-w-full như chấm điểm', () => {
    expect(hangMuc).toContain(INPUT_CLS);
  });

  it('cả 8 nhãn bọc có min-w-0, không còn nhãn cũ', () => {
    expect(count(hangMuc, LABEL)).toBe(8);
    expect(count(hangMuc, LABEL_OLD)).toBe(0);
  });
});

describe('MRQC r24 S2 — tin nhắn: select bác sĩ không tràn, textarea có đệm dọc', () => {
  it('inputCls có đủ w-full/min-w-0/max-w-full như chấm điểm', () => {
    expect(tinNhan).toContain(INPUT_CLS);
  });

  it('cả 3 nhãn bọc có min-w-0, không còn nhãn cũ', () => {
    expect(count(tinNhan, LABEL)).toBe(3);
    expect(count(tinNhan, LABEL_OLD)).toBe(0);
  });

  it('textarea nội dung phản hồi có py-2, không sát viền', () => {
    expect(tinNhan).toContain('className={`${inputCls} py-2`}');
  });
});

describe('MRQC r24 S2 — duyệt dữ liệu chung: điều khiển không tràn mobile', () => {
  it('2 select (biểu mẫu + lọc client-side) có ba chốt bề rộng', () => {
    expect(
      count(
        manageBrowse,
        'className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"',
      ),
    ).toBe(2);
  });

  it('2 ô nhập (biểu mẫu + tìm client-side) có ba chốt bề rộng', () => {
    expect(
      count(
        manageBrowse,
        'className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"',
      ),
    ).toBe(2);
  });

  it('cả 3 nhãn bọc có min-w-0, không còn nhãn cũ', () => {
    expect(count(manageBrowse, LABEL)).toBe(3);
    expect(count(manageBrowse, LABEL_OLD)).toBe(0);
  });
});

describe('MRQC r24 S2 — mẫu 3 giữ nguyên ở ba màn đã sửa', () => {
  it('không chữ <14px, không gradient, xanh #003087, nền trắng', () => {
    for (const src of [hangMuc, tinNhan, manageBrowse]) {
      expect(src).not.toMatch(/\btext-xs\b/);
      expect(src).not.toMatch(/text-\[(?:[0-9]|1[0-3])px\]/);
      expect(src).not.toContain('gradient');
      expect(src).toContain('#003087');
      expect(src).toContain('bg-white');
      expect(src).toContain('min-h-[44px]');
    }
  });
});

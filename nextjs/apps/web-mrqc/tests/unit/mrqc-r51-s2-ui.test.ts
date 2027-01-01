import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 51 — S2 UI mẫu 3 (trắng, một xanh #003087, không
 * gradient/màu mè), phạm vi duy nhất ManageBrowse/DrgGroupForm/
 * BllxTree/NoticeGroups/NoticeTabs, nền 3eee1fd4b.
 * Lỗi UI thật còn sót:
 * - ManageBrowse: ô ngày (Từ ngày/Đến ngày ở 3 trang dùng khung)
 *   vẫn gắn enterKeyHint="search" — ô ngày không có bàn phím chữ
 *   để gợi ý phím Tìm, TinNhanClient vòng 50 đã bỏ gợi ý cho ô
 *   ngày, khung dùng chung thì chưa.
 * - ManageBrowse: tiêu đề chi tiết khi cột đầu rỗng hiện
 *   "Chi tiết: —" trơ, không fallback tiếng Việt như mọi nhãn
 *   rỗng anh em (mẫu "— (…)" của DrgGroupForm).
 * - DrgGroupForm: nhãn thông điệp hàng loạt khi Index rỗng hiện
 *   "hồ sơ —" — cùng lỗi vòng 44 đã sửa ở ô Loại hồ sơ
 *   ("(không rõ số hồ sơ)") nhưng nhãn này bị sót.
 * - DrgGroupForm: ô Tuổi/Số ngày nội trú render số thô — input
 *   thiếu/sai kiểu (guard client chỉ kiểm zdList) thành ô trống
 *   hoặc "NaN", trong khi Giới tính/Khoa/Chẩn đoán đã qua
 *   cellText có fallback.
 * - DrgGroupForm: ô số hồ sơ (mã định danh) bị bàn phím mobile
 *   tự viết hoa/sửa chính tả như ô mã người nhận vòng 50 và ô
 *   tên đăng nhập vòng 49 đã tắt.
 * BllxTree/NoticeGroups/NoticeTabs: audit tràn mobile chuỗi
 * liền/ô rỗng/đích chạm 44px/enterKeyHint không còn lỗi riêng —
 * khóa regression ở dưới thay vì sửa thừa.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const browse = read('src/components/ManageBrowse.tsx');
const drg = read('src/components/DrgGroupForm.tsx');
const bllx = read('src/components/BllxTree.tsx');
const noticeGroups = read('src/components/NoticeGroups.tsx');
const noticeTabs = read('src/components/NoticeTabs.tsx');
const ANYWHERE = 'break-words [overflow-wrap:anywhere]';

describe('MRQC r51 S2 — ManageBrowse ô ngày không gợi ý phím Tìm, tiêu đề chi tiết rỗng có fallback', () => {
  it('enterKeyHint search chỉ cho ô chữ, ô ngày không gắn gợi ý', () => {
    expect(browse).toContain("enterKeyHint={f.type === 'date' ? undefined : 'search'}");
    // Ô lọc client-side vẫn gợi ý Tìm như cũ.
    expect(browse).toContain('enterKeyHint="search"');
  });

  it('cột đầu rỗng: tiêu đề chi tiết thêm fallback tiếng Việt có dấu sau dấu gạch', () => {
    expect(browse).toContain(
      "columns[0] && cellText(selected, columns[0]) === '—' ? ' (không rõ thông tin dòng)' : ''",
    );
  });
});

describe('MRQC r51 S2 — DrgGroupForm nhãn/ô số rỗng có fallback, ô mã không bị tự sửa', () => {
  it('nhãn thông điệp hàng loạt Index rỗng không còn "hồ sơ —" trơ', () => {
    expect(drg).toContain(
      "label={`hồ sơ ${r.Index.trim() ? r.Index.trim() : '(không rõ số hồ sơ)'}`}",
    );
    expect(drg).not.toContain('label={`hồ sơ ${cellText(r.Index)}`}');
  });

  it('Tuổi/Số ngày nội trú qua numText: số hữu hạn giữ nguyên, thiếu/sai kiểu có fallback tiếng Việt', () => {
    expect(drg).toContain('function numText(v: unknown, fallback: string): string');
    expect(drg).toContain("{numText(single.input.age, '— (không rõ tuổi)')}");
    expect(drg).toContain("{numText(single.input.inHospitalTime, '— (không rõ số ngày nội trú)')}");
    expect(drg).not.toContain('>{single.input.age}</td>');
    expect(drg).not.toContain('>{single.input.inHospitalTime}</td>');
  });

  it('ô số hồ sơ tắt tự viết hoa/sửa chính tả, giữ enterKeyHint search + 44px', () => {
    const at = drg.indexOf('name="zyh"');
    expect(at).toBeGreaterThan(-1);
    const input = drg.slice(at, drg.indexOf('/>', at));
    expect(input).toContain('enterKeyHint="search"');
    expect(input).toContain('autoCapitalize="none"');
    expect(input).toContain('autoCorrect="off"');
    expect(input).toContain('spellCheck={false}');
    expect(input).toContain('min-h-[44px]');
  });
});

describe('MRQC r51 S2 — BllxTree/NoticeGroups/NoticeTabs audit sạch, khóa regression mẫu 3', () => {
  it('BllxTree: ô tìm enterKeyHint search 44px, nút loại/mẫu đích chạm 44x44 bẻ chuỗi liền', () => {
    expect(bllx).toContain('enterKeyHint="search"');
    expect(bllx.split('min-h-[44px]').length - 1).toBeGreaterThanOrEqual(4);
    expect(bllx.split('min-w-[44px]').length - 1).toBeGreaterThanOrEqual(4);
    expect(bllx).toContain(ANYWHERE);
    expect(bllx).toContain('(không rõ tên loại bệnh án)');
    expect(bllx).toContain('(không rõ tên mẫu bệnh án)');
  });

  it('NoticeTabs: hai tab đích chạm 44x44, bẻ chuỗi liền, một xanh #003087', () => {
    expect(noticeTabs.split('min-h-[44px]').length - 1).toBe(2);
    expect(noticeTabs.split('min-w-[44px]').length - 1).toBe(2);
    expect(noticeTabs).toContain(`max-w-full ${ANYWHERE}`);
    expect(noticeTabs).toContain('bg-[#003087]');
  });

  it('NoticeGroups/NoticeTabs hưởng khung ManageBrowse, không gradient/màu mè ở cả 5 file', () => {
    expect(noticeGroups).toContain('<ManageBrowse');
    expect(noticeTabs).toContain('<ManageBrowse');
    for (const src of [browse, drg, bllx, noticeGroups, noticeTabs]) {
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toContain('<aside');
    }
    expect(browse).toContain('focus-visible:outline-[#003087]');
    expect(drg).toContain('bg-[#003087]');
  });
});

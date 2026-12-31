import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 25 slice S4b web-base-web (thay S4 bị chặn execution-risk,
 * worktree wt-r25-s4 giữ nguyên không đụng) — a11y giữ tiêu điểm
 * trong BaseDot160Tools.
 * Quy trình sáu bước: (1) Planning: rà soát WCAG 2.2 AA + mẫu
 * HIS/EMR — nút đang giữ tiêu điểm mà tự chuyển sang `disabled`
 * gốc thì trình duyệt gỡ tiêu điểm về body, người dùng bàn phím/
 * trình đọc màn hình mất vị trí. Hai chỗ thật: "Chọn tất cả cột"/
 * "Bỏ chọn tất cả" tự vô hiệu ngay sau cú bấm đạt trạng thái;
 * "Tải tỉ lệ"/"Lưu tỉ lệ BHYT"/"Xuất Excel" vô hiệu khi busy
 * trong lúc đang giữ tiêu điểm. Senior tự duyệt mẫu APG
 * aria-disabled: nút vẫn nhận được tiêu điểm, trạng thái không
 * dùng được báo qua aria-disabled, handler tự chặn đúng điều
 * kiện cũ; không đổi API/nghiệp vụ/nhãn/data-testid. (2) Review
 * kế hoạch: chỉ BaseDot160Tools + test này và hai khẳng định cũ
 * khóa chuỗi disabled của nút Lưu (dot-r23-s2, dot1945) chuyển
 * sang điều kiện tương đương, không nới; không Shell/globals/
 * backend. (3) Development: bỏ disabled gốc khỏi cả 5 nút, thay
 * aria-disabled + guard đầu handler dùng chung một hằng điều
 * kiện, lớp nút dùng aria-disabled: cho con trỏ/độ mờ như cũ.
 * (4) Testing: test đỏ trước, targeted PASS gồm test này +
 * dot-r23-s2 + dot1945 + dot3359 + round13-s5, tsc; không next
 * build/login/POST. (5) Review kết quả: đối chiếu điều kiện chặn
 * từng nút bằng đúng điều kiện disabled cũ, đích chạm 44px,
 * tương phản AA, tiếng Việt có dấu. (6) Publishing: parent
 * merge/push, worker chỉ commit trên nhánh.
 */

const appRoot = join(__dirname, '..', '..');
const src = readFileSync(join(appRoot, 'src/components/BaseDot160Tools.tsx'), 'utf8');

/** Thẻ mở của mọi <button> theo thứ tự xuất hiện trong tệp. */
const buttonTags = src.match(/<button\b[^>]*>/g) ?? [];

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 25 S4b: nút không tự gỡ tiêu điểm khi vô hiệu', () => {
  it('đúng 5 nút, không nút nào dùng disabled gốc, tất cả có aria-disabled', () => {
    expect(buttonTags).toHaveLength(5);
    for (const tag of buttonTags) {
      // disabled gốc trên phần tử đang giữ tiêu điểm làm tiêu điểm rơi về body.
      expect(tag, tag).not.toMatch(/(?<!aria-)disabled=/);
      expect(tag, tag).toContain('aria-disabled={');
    }
  });

  it('Tải tỉ lệ / Xuất Excel: aria-disabled theo busy, handler chặn khi busy', () => {
    expect(buttonTags[0]).toContain('aria-disabled={busy}');
    // Vòng 31 S3: nút gửi của biểu mẫu thật, guard busy chuyển
    // vào onSubmit tương đương (Enter trong ô cũng qua guard).
    expect(buttonTags[0]).toContain('type="submit"');
    expect(src).toContain('onSubmit={(e) => { e.preventDefault(); if (!busy) void load(); }}');
    expect(buttonTags[4]).toContain('aria-disabled={busy}');
    expect(buttonTags[4]).toContain('type="submit"');
    expect(src).toContain('onSubmit={(e) => { e.preventDefault(); if (!busy) void exportExcel(); }}');
  });

  it('Lưu tỉ lệ BHYT: một hằng điều kiện dùng cho cả aria-disabled lẫn guard', () => {
    // Đúng điều kiện disabled cũ, không nới: busy hoặc chưa tải
    // hoặc không dòng hoặc mã đã lệch dữ liệu đang hiển thị.
    expect(src).toContain(
      'const saveUnavailable = busy || !loaded || !rows.length || loadedCode !== xmbm.trim();',
    );
    expect(buttonTags[1]).toContain('aria-disabled={saveUnavailable}');
    // Vòng 31 S3: Lưu là nút gửi gắn biểu mẫu sửa tỉ lệ, guard
    // saveUnavailable chuyển vào onSubmit tương đương.
    expect(buttonTags[1]).toContain('type="submit"');
    expect(buttonTags[1]).toContain('form={ybblEditFormId}');
    expect(src).toContain(
      'onSubmit={(e) => { e.preventDefault(); if (!saveUnavailable) void save(); }}',
    );
  });

  it('Chọn/Bỏ chọn tất cả: hằng điều kiện chung, bấm đạt trạng thái vẫn giữ tiêu điểm', () => {
    expect(src).toContain(
      'const selectAllUnavailable = busy || chosen.length === STAFF_EXPORT_COLS.length;',
    );
    expect(src).toContain('const clearColsUnavailable = busy || chosen.length === 0;');
    expect(buttonTags[2]).toContain('data-testid="staff-export-select-all"');
    expect(buttonTags[2]).toContain('aria-disabled={selectAllUnavailable}');
    expect(buttonTags[3]).toContain('data-testid="staff-export-clear-cols"');
    expect(buttonTags[3]).toContain('aria-disabled={clearColsUnavailable}');
    expect(src).toContain('if (selectAllUnavailable) return;');
    expect(src).toContain('if (clearColsUnavailable) return;');
  });

  it('guard busyRef trong load/save/exportExcel giữ nguyên lớp chặn thứ hai', () => {
    expect(src.split('if (busyRef.current) return;').length - 1).toBe(3);
  });
});

describe('vòng 25 S4b: nhãn, API, đích chạm, tương phản không đổi', () => {
  it('nhãn tiếng Việt có dấu giữ nguyên, không chữ Hán', () => {
    for (const label of ['Tải tỉ lệ', 'Lưu tỉ lệ BHYT', 'Chọn tất cả cột', 'Bỏ chọn tất cả', 'Xuất Excel']) {
      expect(src, label).toContain(label);
    }
    expect(src).not.toMatch(/[㐀-鿿]/);
  });

  it('action API giữ nguyên, không POST mới', () => {
    const posts = [...src.matchAll(/bffPost\('([A-Za-z_]+)'/g)].map((m) => m[1]);
    expect(posts.sort()).toEqual(['Staff_OutpatientExport', 'SysChargeItem_SaveYbblValue']);
    expect(src).toContain("bffGet('SysChargeItem_GetYbbxblData'");
    expect((src.match(/method: 'POST'/g) ?? []).length).toBe(1);
  });

  it('lớp nút 44px, focus-visible #003087 mẫu 3, trạng thái aria-disabled nhìn thấy được', () => {
    for (const token of [
      'min-h-[44px] min-w-[44px]',
      'focus-visible:outline-[#003087]',
      'aria-disabled:cursor-not-allowed',
      // Vòng 54 S1: vòng 53 S4 bỏ làm mờ opacity ở nút khóa,
      // thay màu xám tường minh chữ #425466 trên nền #e5e9ec
      // (6,39:1) và #f0f4f5 (7,05:1), đạt AA không cần pha mờ.
      'aria-disabled:bg-[#e5e9ec]',
      'aria-disabled:bg-[#f0f4f5]',
      'aria-disabled:text-[#425466]',
    ]) {
      expect(src, token).toContain(token);
    }
    // Không còn biến thể disabled: chết trên lớp nút (nút không còn disabled gốc).
    const btnClasses = src.slice(src.indexOf('const btnCls'), src.indexOf('function Status'));
    expect(btnClasses).not.toMatch(/(?<!aria-)disabled:/);
    expect(btnClasses).not.toContain('aria-disabled:opacity-70');
    expect((btnClasses.match(/aria-disabled:text-\[#425466\]/g) ?? []).length).toBe(2);
    expect((btnClasses.match(/aria-disabled:bg-\[#e5e9ec\]/g) ?? []).length).toBe(1);
    expect((btnClasses.match(/aria-disabled:bg-\[#f0f4f5\]/g) ?? []).length).toBe(1);
  });

  it('chữ nút đạt AA 4,5:1, outline tiêu điểm đạt 3:1', () => {
    expect(contrast('#ffffff', '#0a5c8c')).toBeGreaterThanOrEqual(4.5); // nút chính, đầu gradient
    expect(contrast('#ffffff', '#0a4d73')).toBeGreaterThanOrEqual(4.5); // nút chính, cuối gradient
    expect(contrast('#0a4d73', '#ffffff')).toBeGreaterThanOrEqual(4.5); // nút phụ
    expect(contrast('#0a4d73', '#edf5fa')).toBeGreaterThanOrEqual(4.5); // nút phụ khi hover
    expect(contrast('#0a5c8c', '#ffffff')).toBeGreaterThanOrEqual(3); // outline focus-visible
    expect(contrast('#5f8dab', '#ffffff')).toBeGreaterThanOrEqual(3); // viền nút phụ
  });
});

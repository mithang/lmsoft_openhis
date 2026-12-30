import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 31 slice S3 web-base-web — a11y/form, họ disjoint:
 * BaseDot160Tools (tỉ lệ BHYT + xuất Excel nhân viên). Vòng 25
 * S4b đã xử nút tự vô hiệu mất tiêu điểm trong tệp này nhưng
 * chưa chạm ngữ nghĩa biểu mẫu và ô nhập/ô tích. Tránh trùng
 * vòng 21–30 (lưới CRUD, phân trang, tab, hộp thoại, panel
 * chọn, nút tải lại/đăng xuất/đăng nhập, đổi mật khẩu, trang
 * hệ thống) và tránh Shell/middleware/session/catalog typed.
 * Quy trình sáu bước: (1) Planning: rà WCAG 2.2 AA — 2.1.1
 * bàn phím, 2.4.3 thứ tự tiêu điểm, 3.2.2 khi nhập liệu,
 * 4.1.2 tên/vai trò/trạng thái, 4.1.3 thông báo trạng thái,
 * 1.4.3 tương phản, 2.5.8 đích chạm. Lỗi thật tìm được:
 * (a) hai công cụ không có thẻ form nào — nhấn Enter trong ô
 * mã/tên hạng mục, ô tỉ lệ trong bảng hay ô từ khóa xuất
 * Excel không làm gì cả, người dùng bàn phím buộc phải Tab
 * tới nút bấm dù đây là biểu mẫu nhập liệu kinh điển;
 * (b) ô nhập/ô tích dùng disabled gốc khi busy — một khi
 * Enter kích hoạt được thao tác từ chính ô đang giữ tiêu
 * điểm, ô tự vô hiệu sẽ gỡ tiêu điểm về body suốt lúc
 * tải/lưu/xuất và kết quả hiện ra mà không ai nhận;
 * (c) trạng thái bận không báo qua aria-busy nên trình đọc
 * màn hình không biết thao tác đang chạy khi nút đang
 * aria-disabled. Senior tự duyệt: biểu mẫu thật tách hai
 * ý định — Enter ở ô mã/tên là Tải tỉ lệ, Enter ở ô tỉ lệ
 * là Lưu (nút Lưu gắn form sửa bằng thuộc tính form, giữ
 * nguyên vị trí/giao diện; Enter ở ô tỉ lệ tuyệt đối không
 * tải lại làm mất sửa đổi chưa lưu), Enter ở ô từ khóa là
 * Xuất Excel; ô chữ/số/tìm kiếm readOnly khi busy thay
 * disabled gốc (tiêu điểm ở lại ô, kết quả role=status/alert
 * vẫn thông báo), ô tích aria-disabled + guard onChange
 * đúng điều kiện busy cũ; aria-busy trên biểu mẫu và nút
 * gửi. Không đổi API/nghiệp vụ/nhãn/data-testid, đích chạm
 * ≥44px và tương phản AA giữ nguyên. DOD: test đỏ trước,
 * targeted xanh, tsc phạm vi xanh, tiếng Việt có dấu.
 * (2) Review kế hoạch: 1 file mã + test này + tài liệu vòng
 * + cập nhật tương đương hai khóa cũ (round25-s4b khóa chuỗi
 * onClick của nút gửi, dot1966 khóa số disabled={busy} của
 * ô nhập), không nới điều kiện chặn. (3) Development như
 * trên. (4) Testing: test này + round25-s4b + dot1966 +
 * dot3359, tsc phạm vi app, không build/login/POST thật.
 * (5) Review kết quả: đối chiếu Enter đúng ý định từng ô,
 * tiêu điểm không rơi khi busy, guard busyRef/saveUnavailable
 * giữ nguyên. (6) Publishing: parent merge/push, worker chỉ
 * commit trên nhánh dot-r31-baseweb-s3-a11y.
 * Residual trung thực: chưa kiểm bằng trình đọc màn hình
 * thật (NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm
 * live trong slice này; web-checker live của vòng cần xác
 * nhận bằng bàn phím thật: Enter trong ô mã tải tỉ lệ,
 * Enter trong ô tỉ lệ lưu (không tải lại), Enter trong ô từ
 * khóa xuất Excel, tiêu điểm ở lại ô trong lúc busy.
 */

const appRoot = join(__dirname, '..', '..');
const src = readFileSync(join(appRoot, 'src/components/BaseDot160Tools.tsx'), 'utf8');
const buttonTags = src.match(/<button\b[^>]*>/g) ?? [];
const inputTags = src.match(/<input\b[^>]*>/g) ?? [];

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 31 S3: biểu mẫu thật, Enter đúng ý định từng ô', () => {
  it('ba biểu mẫu: tải tỉ lệ, sửa tỉ lệ, xuất Excel — submit chặn mặc định và guard điều kiện cũ', () => {
    expect(src).toContain('onSubmit={(e) => { e.preventDefault(); if (!busy) void load(); }}');
    expect(src).toContain(
      'onSubmit={(e) => { e.preventDefault(); if (!saveUnavailable) void save(); }}',
    );
    expect(src).toContain('onSubmit={(e) => { e.preventDefault(); if (!busy) void exportExcel(); }}');
    expect((src.match(/<form\b/g) ?? []).length).toBe(3);
  });

  it('nút Tải/Lưu/Xuất là nút gửi; Lưu gắn biểu mẫu sửa tỉ lệ bằng thuộc tính form', () => {
    expect(buttonTags).toHaveLength(5);
    expect(buttonTags[0]).toContain('type="submit"');
    expect(buttonTags[0]).toContain('aria-disabled={busy}');
    expect(buttonTags[1]).toContain('type="submit"');
    expect(buttonTags[1]).toContain('form={ybblEditFormId}');
    expect(buttonTags[1]).toContain('aria-disabled={saveUnavailable}');
    expect(buttonTags[4]).toContain('type="submit"');
    expect(buttonTags[4]).toContain('aria-disabled={busy}');
    // Nút chọn/bỏ chọn cột vẫn là nút thường, không gửi biểu mẫu.
    expect(buttonTags[2]).toContain('type="button"');
    expect(buttonTags[3]).toContain('type="button"');
    expect(src).toContain('const ybblEditFormId = useId();');
    expect(src).toContain('<form id={ybblEditFormId}');
  });

  it('ô tỉ lệ nằm trong biểu mẫu sửa, ô mã/tên nằm trong biểu mẫu tải (Enter không tải lại mất sửa đổi)', () => {
    const loadForm = src.indexOf('void load(); }}');
    const codeInput = src.indexOf('id={xmbmId}');
    const editForm = src.indexOf('<form id={ybblEditFormId}');
    const ratioInput = src.indexOf('id={`ybbl-${i}-${f.name}`}');
    expect(loadForm).toBeGreaterThan(-1);
    expect(codeInput).toBeGreaterThan(loadForm);
    expect(editForm).toBeGreaterThan(codeInput);
    expect(ratioInput).toBeGreaterThan(editForm);
  });
});

describe('vòng 31 S3: ô nhập/ô tích không tự gỡ tiêu điểm khi busy', () => {
  it('không ô nhập nào dùng disabled gốc; ô chữ/số/tìm kiếm readOnly khi busy', () => {
    expect(inputTags.length).toBeGreaterThanOrEqual(6);
    for (const tag of inputTags) {
      expect(tag, tag).not.toMatch(/(?<!aria-)disabled=/);
    }
    // Mã, tên, tỉ lệ trong bảng, từ khóa: readOnly giữ tiêu điểm.
    expect((src.match(/readOnly=\{busy\}/g) ?? []).length).toBe(4);
  });

  it('ô tích aria-disabled theo busy và guard onChange đúng điều kiện cũ', () => {
    expect((src.match(/aria-disabled=\{busy\}/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect(src).toContain('if (busy) return;');
    // Guard nằm trong onChange của cả hai nhóm ô tích.
    expect((src.match(/onChange=\{\(e\) => \{\s*if \(busy\) return;/g) ?? []).length).toBe(2);
  });

  it('trạng thái bận báo qua aria-busy trên biểu mẫu và nút gửi', () => {
    expect((src.match(/aria-busy=\{busy \|\| undefined\}/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });

  it('guard busyRef lớp thứ hai và điều kiện lưu giữ nguyên', () => {
    expect(src.split('if (busyRef.current) return;').length - 1).toBe(3);
    expect(src).toContain(
      'const saveUnavailable = busy || !loaded || !rows.length || loadedCode !== xmbm.trim();',
    );
  });
});

describe('vòng 31 S3: nhãn, API, đích chạm, tương phản không đổi', () => {
  it('nhãn tiếng Việt có dấu giữ nguyên, không chữ Hán, không tabIndex dương', () => {
    for (const label of ['Tải tỉ lệ', 'Lưu tỉ lệ BHYT', 'Xuất Excel', 'Mã hạng mục', 'Từ khóa']) {
      expect(src, label).toContain(label);
    }
    expect(src).not.toMatch(/[㐀-鿿]/);
    expect(src).not.toMatch(/tabIndex=\{[1-9]/);
  });

  it('action API giữ nguyên, không POST mới', () => {
    const posts = [...src.matchAll(/bffPost\('([A-Za-z_]+)'/g)].map((m) => m[1]);
    expect(posts.sort()).toEqual(['Staff_OutpatientExport', 'SysChargeItem_SaveYbblValue']);
    expect(src).toContain("bffGet('SysChargeItem_GetYbbxblData'");
  });

  it('đích chạm ≥44px và tương phản AA của chữ nút/outline', () => {
    expect(src).toContain('min-h-[44px] min-w-[44px]');
    expect(src).toContain('min-h-[44px] min-w-[44px] w-28');
    expect(contrast('#ffffff', '#0a5c8c')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#0a4d73')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0a4d73', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0a5c8c', '#ffffff')).toBeGreaterThanOrEqual(3);
    // Lỗi trường red-700 trên nền trắng đạt AA cho chữ thường.
    expect(contrast('#b91c1c', '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });
});

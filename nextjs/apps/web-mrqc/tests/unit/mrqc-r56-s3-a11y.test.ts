import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 56 — S3 tiếp cận (a11y), nền 941e91657, phạm vi duy
 * nhất OrgSwitchList + test này; không chạm HO71, không đổi
 * endpoint/payload/điều kiện chuyển cơ sở, không disabled gốc,
 * tiếng Việt đủ dấu, mẫu 3.
 *
 * Khiếm khuyết thật còn sót (đã rà Label-in-Name khi bận, vùng
 * sống, aria-busy/aria-disabled, focus thử lại/thành công,
 * fallback tên rỗng — phần đúng khóa hồi quy bên dưới):
 * (1) Vùng role="status" luôn mounted (r37) chỉ thông báo
 *     thành công sau tải lại trang; suốt lúc đang chuyển cơ
 *     sở vùng trống — đổi chữ/tên truy cập của chính nút đang
 *     giữ focus + aria-busy không được trình đọc thông báo tin
 *     cậy, người dùng không biết đang chuyển tới cơ sở nào,
 *     nhất là khi bấm nút khác (aria-disabled) không có phản
 *     hồi. Thêm thông báo tiến trình "Đang chuyển tới cơ sở
 *     {tên hiển thị}{, mã cơ sở …}…" vào đúng vùng status đó
 *     (sr-only như khi trống vì nút đã hiện "Đang chuyển…",
 *     chữ nhìn thấy không đổi; không gắn aria-busy lên vùng
 *     sống vì có thể hoãn thông báo tiến trình). Lỗi vẫn qua
 *     role="alert" luôn mounted, thử lại xóa lỗi trước nên lỗi
 *     giống hệt lần trước vẫn thông báo lại.
 * (2) Thành công: finally gỡ busyRef/busyId ngay sau
 *     window.location.reload() nhưng trước khi trang thật sự
 *     tải lại — nút lật chữ "Đang chuyển…" về "Chuyển đến cơ
 *     sở này", mất aria-busy/aria-disabled, bấm đúp được lần
 *     hai trong lúc chờ tải lại, tên truy cập đang giữ focus
 *     đổi qua lại. Chỉ gỡ trạng thái bận ở nhánh lỗi (thử lại
 *     được, nút vẫn mounted nên focus không rơi về body);
 *     thành công giữ nguyên trạng thái bận tới khi trang
 *     unload.
 * (3) Tên cơ sở chỉ là dấu gạch "—"/"-" (placeholder dữ liệu
 *     gốc, trang chọn cơ sở chỉ thay tên rỗng nên gạch trần đi
 *     thẳng vào component): orgDisplayName coi là có tên nên
 *     tên truy cập kết thúc ": —" và thông báo thành công
 *     "Đã chuyển sang cơ sở: —." — trình đọc đọc gạch ngang
 *     hoặc bỏ qua, không phân biệt đích (cùng khuyết r55 đã sửa
 *     ở ManageBrowse). Gạch trần lùi về cùng nhãn thay thế
 *     "Chưa có tên cơ sở" như tên rỗng/toàn khoảng trắng, tên
 *     có chữ được cắt khoảng trắng đệm.
 *
 * Assertion cũ bị thay thế có chủ đích, parent cập nhật khi
 * merge ngữ nghĩa (không sửa test slice khác) — đúng 1 test:
 * - mrqc-r37-s3-a11y: khóa nguyên văn
 *   "return org.name.trim() ? org.name : 'Chưa có tên cơ sở';"
 *   — nay orgDisplayName cắt đệm + coi gạch trần là chưa có
 *   tên; nhãn thay thế và mọi tên có chữ giữ nguyên.
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + r18/r19/
 * r30/r35/r40/r41/r49 chạm OrgSwitchList): 61 file/456 test,
 * nền 87 đỏ (gồm 3 đỏ của file này trước sửa) → sau sửa 85
 * đỏ = 87 − 3 test file này xanh + đúng 1 assertion cũ r37
 * nêu trên, không FAIL nào khác; file này 7/7 xanh (đỏ 3/7
 * trước khi sửa).
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — không khẳng định đã kiểm bằng screen reader, không giả
 * PASS; test chỉ khóa cấu trúc ARIA/focus trong mã nguồn.
 * Residual: hai cơ sở cùng chưa có tên và cùng không mã vẫn
 * trùng tên truy cập (không còn dữ liệu phân biệt ngoài mã
 * định danh nội bộ, chữ nhìn thấy cũng trùng — cần dữ liệu
 * gốc); sau tải lại trang thành công focus về đầu trang theo
 * mặc định trình duyệt, thông báo dựa vào vùng status r37;
 * nếu reload bị chặn ngoài dự kiến nút giữ trạng thái bận
 * (tải lại trang thủ công để thử lại).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const org = read('src/components/OrgSwitchList.tsx');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('MRQC r56 S3 a11y — OrgSwitchList vùng status thông báo tiến trình đang chuyển', () => {
  it('status luôn mounted thông báo đang chuyển tới cơ sở đích kèm mã, sr-only khi chưa thành công', () => {
    expect(org).toContain(
      'const busyOrg = orgs.find((o) => o.organizeId === busyId) ?? null;',
    );
    expect(org).toContain(
      "`Đang chuyển tới cơ sở ${orgDisplayName(busyOrg)}${busyOrg.code?.trim() ? `, mã cơ sở ${busyOrg.code.trim()}` : ''}…`",
    );
    // Vùng sống giữ nguyên cách mount r37/r52, không aria-busy
    // trên vùng sống (tránh hoãn thông báo tiến trình).
    expect(org).toContain('<p role="status" className={doneName ?');
    expect(org).not.toContain('role="status" aria-busy');
    expect(org).toContain(
      '`Đã chuyển sang cơ sở: ${doneName}. Dữ liệu các trang từ nay theo cơ sở này.`',
    );
  });
});

describe('MRQC r56 S3 a11y — OrgSwitchList thành công giữ bận tới khi tải lại, lỗi mới gỡ bận', () => {
  it('không finally gỡ bận sau reload; chỉ nhánh lỗi gỡ busyRef/busyId để thử lại', () => {
    expect(org).not.toContain('} finally {');
    expect(org).toContain(
      'window.location.reload();\n    } catch (e) {',
    );
    expect(org).toContain(
      "setError(e instanceof Error ? e.message : 'Không chuyển được cơ sở y tế');\n      busyRef.current = false;\n      setBusyId(null);",
    );
    // setBusyId(null) đúng một chỗ (nhánh lỗi), không còn chỗ
    // gỡ bận nào chạy trên đường thành công.
    expect(org.split('setBusyId(null)')).toHaveLength(2);
  });
});

describe('MRQC r56 S3 a11y — OrgSwitchList tên gạch trần lùi về nhãn thay thế có dấu', () => {
  it('orgDisplayName cắt đệm, rỗng/gạch trần dùng "Chưa có tên cơ sở"', () => {
    expect(org).toContain('const name = org.name.trim();');
    expect(org).toContain(
      "return name && name !== '—' && name !== '-' ? name : 'Chưa có tên cơ sở';",
    );
    expect(org).not.toContain(
      "return org.name.trim() ? org.name : 'Chưa có tên cơ sở';",
    );
    // Tên hiển thị dùng chung cho aria-label hai trạng thái,
    // thông báo tiến trình và thông báo lưu qua tải lại trang.
    expect(org).toContain('`Đang chuyển… tới cơ sở ${orgDisplayName(org)}');
    expect(org).toContain('`Chuyển đến cơ sở này: ${orgDisplayName(org)}');
    expect(org).toContain(
      'window.sessionStorage.setItem(SWITCHED_ORG_KEY, orgDisplayName(org));',
    );
  });
});

describe('MRQC r56 S3 a11y — regression Label-in-Name + aria-busy/aria-disabled + focus thử lại', () => {
  it('tên truy cập bắt đầu đúng chữ đang hiện ở cả trạng thái rỗi và bận', () => {
    expect(org).toContain(
      "{busyId === org.organizeId ? 'Đang chuyển…' : 'Chuyển đến cơ sở này'}",
    );
    expect(org).toContain('`Đang chuyển… tới cơ sở ${orgDisplayName(org)}');
    expect(org).toContain('`Chuyển đến cơ sở này: ${orgDisplayName(org)}');
  });

  it('aria-disabled mọi nút khi có nút bận, aria-busy chỉ nút đang chuyển, không disabled gốc', () => {
    expect(org).toContain('aria-disabled={busyId !== null || undefined}');
    expect(org).toContain('aria-busy={busyId === org.organizeId || undefined}');
    expect(org).toContain('if (busyRef.current || org.isCurrent) return;');
    expect(org).not.toMatch(/(^|[^-\w])disabled=/);
  });

  it('thử lại: lỗi bị xóa trước khi gọi lại nên lỗi giống hệt vẫn thông báo lại qua alert luôn mounted', () => {
    expect(org).toContain('setError(null);');
    expect(org).toContain('<p role="alert" className={error ?');
    expect(org).toContain("{error ?? ''}");
    expect(org).not.toContain('{error ? (');
    expect(org).not.toContain('{doneName ? (');
  });
});

describe('MRQC r56 S3 a11y — vệ sinh chung', () => {
  it('không chữ Hán, giữ mẫu 3 #003087, fallback tiếng Việt đủ dấu', () => {
    expect(org).not.toMatch(CJK);
    expect(org).toContain('#003087');
    expect(org).toContain('Chưa có tên cơ sở');
    expect(org).toContain('Cơ sở hiện tại');
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 36 — S3 tiếp cận (a11y), nền 8216582fc, phạm vi
 * DrgGroupForm + SysConfigClient (form/bảng chưa sửa gần đây;
 * tránh HangMuc/ChamDiem/LoginForm/ManageBrowse vừa sửa r33–r35).
 *
 * Khuyết thật còn lại:
 * (1) DrgGroupForm gửi trống số hồ sơ chỉ gắn aria-invalid +
 *     aria-describedby, focus vẫn ở nút gửi — người dùng bàn
 *     phím/trình đọc màn hình không được đưa về ô sai, và gửi
 *     lại cùng lỗi thì chữ role="alert" không đổi nên không
 *     thông báo lại (mẫu đã sửa ở LoginForm r34, HangMuc/
 *     ChamDiem r35 nhưng DRG còn sót).
 * (2) Vùng sống của cả hai biểu mẫu chỉ mount khi đã có chữ
 *     (đang tải/lỗi/không tìm thấy/cảnh báo lệch điều kiện ở
 *     DRG; lỗi + thông báo lưu ở cấu hình) — vùng sống chèn
 *     kèm nội dung không được thông báo tin cậy; kết quả nhóm
 *     DRG thành công cũng không có thông báo nào. Phải luôn
 *     mounted, trống thì sr-only (mẫu TinNhanClient r31).
 * (3) Tên truy cập khi đang xử lý mất ngữ cảnh: hai nút DRG
 *     cùng đổi thành "Đang nhóm…" không phân biệt một hồ sơ/
 *     hàng loạt; "Truy vấn"→"Đang tải…", "Lưu cấu hình"→
 *     "Đang lưu…" cũng mất đối tượng. aria-label khi bận bắt
 *     đầu đúng chữ đang hiện (Label in Name, WCAG 2.5.3) rồi
 *     mới thêm ngữ cảnh.
 * (4) Nút chọn cấu hình: chữ hiện là mã cấu hình nhưng tên
 *     truy cập cũ "Chọn cấu hình <mã> để sửa" không bắt đầu
 *     bằng chữ hiện nên điều khiển bằng giọng nói nói đúng mã
 *     không khớp (Label in Name). Tên mới bắt đầu bằng mã.
 * (5) Ba ô của SysConfigClient thiếu name + autoComplete nên
 *     trình duyệt khó nhận diện mục đích ô, có thể tự điền dữ
 *     liệu cá nhân vào ô nghiệp vụ (WCAG 1.3.5; các ô này
 *     không phải dữ liệu cá nhân nên autoComplete="off").
 *
 * Không đổi endpoint/payload/điều kiện kiểm tra/khóa chống gửi
 * trùng/aria-disabled/aria-busy/aria-pressed. Assertion cũ bị
 * thay thế có chủ đích, parent cập nhật khi merge ngữ nghĩa:
 * mrqc-r1-s3 khóa aria-label cũ của nút chọn cấu hình (tên mới
 * vẫn chứa mã + "chọn cấu hình này để sửa"); mrqc-r29-s2 khóa
 * className tĩnh của cảnh báo/lỗi DRG (count 3) và chữ đếm
 * dòng hàng loạt dạng JSX text — vùng sống luôn mounted bắt
 * buộc class điều kiện (trống sr-only, cùng bộ class cũ khi
 * có chữ) và chữ đếm thành template string cùng nội dung.
 * (r29-s2 còn 1 test đỏ sẵn trên nền 8216582fc, không liên
 * quan vòng này.)
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — không nhận đã kiểm bằng screen reader, không giả PASS;
 * test chỉ khóa cấu trúc ARIA/focus trong mã. Residual: khối
 * lỗi tải danh sách cấu hình chứa nút Thử lại tương tác vẫn
 * mount có điều kiện (cấu trúc span role="alert" + nút đang bị
 * test cũ khóa, focus thử lại đã giữ từ r26) — để vòng được
 * sửa test cũ.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const drg = read('src/components/DrgGroupForm.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');

describe('MRQC r36 S3 a11y — DrgGroupForm lỗi nhập trống chuyển focus về ô số hồ sơ', () => {
  it('có ref ô số hồ sơ gắn vào input', () => {
    expect(drg).toContain('const zyhRef = useRef<HTMLInputElement | null>(null);');
    expect(drg).toContain('ref={zyhRef}');
  });

  it('nhánh trống chuyển focus sau khi aria-invalid/describedby đã gắn', () => {
    expect(drg).toContain("setError('Chưa nhập số hồ sơ — nhập số hồ sơ rồi bấm “Nhóm DRG”.');");
    expect(drg).toContain('requestAnimationFrame(() => zyhRef.current?.focus());');
  });
});

describe('MRQC r36 S3 a11y — DrgGroupForm vùng sống luôn mounted', () => {
  it('cảnh báo lệch điều kiện + trạng thái một hồ sơ không mount có điều kiện', () => {
    expect(drg).not.toContain("{submittedZyh !== '' && zyh.trim() !== submittedZyh && phase !== 'loading' && (");
    expect(drg).not.toContain("{phase === 'loading' && (");
    expect(drg).toContain("className={phase === 'loading' ? 'mt-4 text-sm text-slate-600' : 'sr-only'} role=\"status\"");
  });

  it('thành công một hồ sơ được thông báo qua vùng status đã mounted (sr-only)', () => {
    expect(drg).toContain('Đã nhóm DRG xong cho số hồ sơ');
  });

  it('lỗi/không tìm thấy dùng một vùng alert luôn mounted, id describedby không treo', () => {
    expect(drg).not.toContain("{phase === 'not-found' && (");
    expect(drg).not.toContain("{phase === 'error' && (");
    expect(drg).toContain('id="mrqc-drg-zyh-error"');
    expect(drg).toContain("data-testid={phase === 'error' || phase === 'not-found' ? 'drg-error' : undefined}");
  });

  it('hàng loạt: status + alert luôn mounted, không mount kèm nội dung', () => {
    expect(drg).not.toContain("{batchPhase === 'loading' && (");
    expect(drg).not.toContain("{batchPhase === 'error' && (");
    expect(drg).toContain("data-testid={batchPhase === 'error' ? 'drg-batch-error' : undefined}");
    expect(drg.match(/'Đang gọi bộ xử lý DRG…'/g)).toHaveLength(2);
  });
});

describe('MRQC r36 S3 a11y — tên truy cập khi đang xử lý giữ ngữ cảnh (Label in Name)', () => {
  it('hai nút DRG khi bận phân biệt một hồ sơ/hàng loạt, bắt đầu bằng chữ đang hiện', () => {
    expect(drg).toContain("aria-label={phase === 'loading' ? 'Đang nhóm… DRG một hồ sơ' : undefined}");
    expect(drg).toContain(
      "aria-label={batchPhase === 'loading' ? 'Đang nhóm… DRG hàng loạt (2 hồ sơ mẫu kiểm chứng)' : undefined}",
    );
  });

  it('Truy vấn/Lưu cấu hình khi bận nêu đối tượng, bắt đầu bằng chữ đang hiện', () => {
    expect(sysConfig).toContain("aria-label={loading ? 'Đang tải… danh sách cấu hình' : undefined}");
    expect(sysConfig).toContain("aria-label={busy ? 'Đang lưu… cấu hình' : undefined}");
  });

  it('nút chọn cấu hình bắt đầu bằng mã đang hiện, giữ aria-pressed trạng thái chọn', () => {
    expect(sysConfig).toContain('aria-label={`${text(row.Code)} — chọn cấu hình này để sửa`}');
    expect(sysConfig).not.toContain('aria-label={`Chọn cấu hình ${text(row.Code)} để sửa`}');
    expect(sysConfig).toContain(
      "aria-pressed={trimmedCode(code) !== '' && trimmedCode(code) === trimmedCode(row.Code)}",
    );
  });
});

describe('MRQC r36 S3 a11y — SysConfigClient vùng sống luôn mounted + name/autoComplete', () => {
  it('lỗi + thông báo lưu không mount có điều kiện, trống sr-only', () => {
    expect(sysConfig).not.toContain('{error ? <p id="mrqc-sysconfig-error"');
    expect(sysConfig).not.toContain('{msg ? <p className="mt-2');
    expect(sysConfig).toContain(
      "<p id=\"mrqc-sysconfig-error\" role=\"alert\" className={error ? 'break-words [overflow-wrap:anywhere] rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>{error}</p>",
    );
    expect(sysConfig).toContain("className={msg ? 'mt-2 rounded-md border border-[#003087] bg-white px-3 py-2 text-sm text-slate-800' : 'sr-only'} role=\"status\"");
  });

  it('ba ô từ khóa/mã/giá trị có name + autoComplete="off"', () => {
    expect(sysConfig).toContain('name="keyword"');
    expect(sysConfig).toContain('name="code"');
    expect(sysConfig).toContain('name="value"');
    expect(sysConfig.match(/autoComplete="off"/g)).toHaveLength(3);
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 79 — S3 tiếp cận (a11y), nền cc6176471, phạm vi duy
 * nhất HangMucClient + test này; tránh LoginForm/SysConfigClient
 * S2 đang sửa nội dung hiển thị (HangMucClient là residual ghi
 * sẵn từ vòng 76), không chạm Shell.tsx/globals.css/
 * session/docs, không đổi endpoint/payload/logic tải/lưu/xóa, chữ
 * nhìn thấy giữ nguyên, tiếng Việt đủ dấu, mẫu 3. Ma trận 47/47
 * hiệu dụng (DCWriter loại trừ), review 79/100.
 *
 * Khiếm khuyết thật còn sót: cả năm nút khóa của HangMucClient —
 * Tải hạng mục và Thử lại tải danh sách hạng mục khi đang tải,
 * Thử lại tải danh sách loại mẫu khi đang thử lại, Xóa từng dòng
 * khi một dòng đang xóa, Thêm/Lưu thay đổi hạng mục khi đang lưu
 * — khóa bằng aria-disabled + aria-busy nhưng không có
 * aria-describedby lý do khóa, cùng lớp đã sửa ở ChamDiemClient
 * vòng 76, DonXinClient vòng 74, TinNhanClient vòng 77,
 * SysConfigClient vòng 75. Câu lý do tải hạng mục đã sẵn trong
 * vùng status dòng đếm luôn mounted (vòng 68) nhưng vùng đó chưa
 * có id nên hai nút tải không trỏ tới được; ba luồng còn lại
 * chưa có vùng nào nói lý do khóa (khối lỗi loại mẫu giữ nguyên
 * thông điệp lỗi cũ suốt lúc thử lại, thông báo đã lưu bị xóa
 * khi bắt đầu lưu, nút Xóa các dòng khác chỉ mờ đi): trình đọc
 * màn hình chỉ nghe tên nút đổi + "mờ" mà không biết vì sao bấm
 * không phản hồi, riêng Xóa dòng khác còn không biết đang xóa
 * hạng mục nào. Sửa theo mẫu vòng 74/76/77: div bọc có id cố
 * định quanh thẻ p dòng đếm (giữ nguyên văn thẻ p các vòng trước
 * ghim), hai nút tải aria-describedby trỏ tới đó khi bận; thêm
 * ba span status sr-only luôn mounted nói lý do khóa thử lại
 * loại mẫu (phân biệt tải đầu/thử lại), khóa lưu (phân biệt
 * thêm mới/lưu thay đổi) và khóa xóa kèm tên/mã hạng mục đang
 * xóa qua nameLabel như tên truy cập nút Xóa; nút tương ứng trỏ
 * tới khi bận, rảnh thì bỏ describedby. Label-in-Name khi bận
 * đã đúng sẵn cả năm nút (vòng 51/62) nên chỉ ghim lại.
 *
 * Đã rà, đúng sẵn, không sửa: vùng alert/status luôn mounted
 * (vòng 35/46), câu đang tải/thử lại trong dòng đếm (vòng 68),
 * cứu focus khi thử lại thành công/tải lại thay bảng/hủy sửa
 * (vòng 25/26/51/68), aria-disabled thay disabled gốc giữ focus
 * không rơi body, aria-describedby lỗi tại chỗ của ô điều kiện
 * tải và ô biểu mẫu (vòng 7/35).
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y; nền chạy bằng git
 * archive cc6176471 ra thư mục tạm, không stash): nền 76 file,
 * 578 test, 462 PASS, 116 FAIL đỏ sẵn; sau sửa 77 file gồm test
 * này, 588 test, 472 PASS, đúng cùng tập 116 FAIL theo tên test,
 * +10 test mới xanh, 0 FAIL mới, 0 FAIL hết. Test này đỏ trước
 * sửa 9/10 (1 khóa hồi quy xanh), xanh sau sửa 10/10. Không
 * assertion cũ nào bị chạm (div bọc giữ nguyên văn thẻ p,
 * describedby hai nút AppButton đặt sau className để giữ nguyên
 * chuỗi liền mạch vòng 14 ghim — lần đặt trước className làm đỏ
 * 2 test r14 HangMuc, đã chuyển vị trí và xanh lại; ba span
 * sr-only mới không đổi chữ nhìn thấy) nên parent không cần cập
 * nhật assertion khi merge. tsc --noEmit còn lỗi AppButtonProps
 * đỏ sẵn trên mọi component dùng AppButton (kể cả file không
 * chạm), không phải lỗi mới của lát này.
 *
 * Residual: trình đọc màn hình thật (NVDA/JAWS/VoiceOver/Orca)
 * BLOCKED trong VM — không nhận đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc vùng sống/tên truy
 * cập/mô tả khóa trong mã như các vòng trước. Nút khóa còn thiếu
 * describedby ở component khác (rà vòng này: DrgGroupForm) để
 * vòng sau, không gộp vào lát này.
 */
const hangMuc = readFileSync(join(process.cwd(), 'src/components/HangMucClient.tsx'), 'utf8');

describe('MRQC r79 S3 a11y — HangMuc năm nút khóa nghe được lý do', () => {
  it('vùng status dòng đếm có id để làm đích aria-describedby, thẻ p cũ nguyên vẹn', () => {
    expect(hangMuc).toContain('<div id="mrqc-hang-muc-result-status">');
    expect(hangMuc).toContain(
      "<p ref={resultCountRef} tabIndex={-1} className={loadedFor !== null && !loadError ? 'mt-4 min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role=\"status\">",
    );
    expect(hangMuc).toContain("'Đang thử lại tải danh sách hạng mục…'");
    expect(hangMuc).toContain("'Đang tải danh sách hạng mục…'");
    expect(hangMuc).toContain("' — đang tải lại, danh sách bên dưới là của lần tải trước'");
  });

  it('nút Tải hạng mục aria-describedby trỏ vùng status khi tải, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(hangMuc).toContain(
      "aria-busy={loading || undefined} className={loading ? 'cursor-not-allowed opacity-50' : ''} aria-describedby={loading ? 'mrqc-hang-muc-result-status' : undefined} aria-label={loading ? 'Đang xử lý… tải hạng mục' : undefined}",
    );
    expect(hangMuc).toContain("{loading ? 'Đang xử lý…' : 'Tải hạng mục'}");
  });

  it('nút Thử lại tải danh sách hạng mục aria-describedby trỏ vùng status khi tải, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(hangMuc).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải danh sách hạng mục' : 'Thử lại tải danh sách hạng mục'} aria-disabled={loading || undefined} aria-busy={loading || undefined} aria-describedby={loading ? 'mrqc-hang-muc-result-status' : undefined}",
    );
  });

  it('vùng status lý do khóa thử lại loại mẫu sr-only luôn mounted, phân biệt tải đầu và thử lại', () => {
    expect(hangMuc).toContain('<span id="mrqc-hang-muc-types-status" role="status" className="sr-only">');
    expect(hangMuc).toContain(
      "{typesLoading ? (typesError ? 'Đang thử lại tải danh sách loại mẫu bệnh án, vui lòng chờ…' : 'Đang tải danh sách loại mẫu bệnh án…') : ''}",
    );
    expect(hangMuc).not.toMatch(/\{typesError \? \(\s*<span id="mrqc-hang-muc-types-status"/);
    expect(hangMuc).not.toMatch(/\{typesLoading \? \(\s*<span id="mrqc-hang-muc-types-status"/);
  });

  it('nút Thử lại loại mẫu aria-describedby trỏ vùng lý do khóa khi bận, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(hangMuc).toContain(
      "aria-label={typesLoading ? 'Đang xử lý… thử lại tải danh sách loại mẫu bệnh án' : 'Thử lại tải danh sách loại mẫu bệnh án'} aria-disabled={typesLoading || undefined} aria-busy={typesLoading || undefined} aria-describedby={typesLoading ? 'mrqc-hang-muc-types-status' : undefined}",
    );
  });

  it('vùng status lý do khóa lưu sr-only luôn mounted, phân biệt thêm mới và lưu thay đổi', () => {
    expect(hangMuc).toContain('<span id="mrqc-hang-muc-save-status" role="status" className="sr-only">');
    expect(hangMuc).toContain(
      "{saving ? (form.Id ? 'Đang lưu thay đổi hạng mục, vui lòng chờ…' : 'Đang thêm hạng mục, vui lòng chờ…') : ''}",
    );
    expect(hangMuc).not.toMatch(/\{saving \? \(\s*<span id="mrqc-hang-muc-save-status"/);
  });

  it('nút Thêm/Lưu hạng mục aria-describedby trỏ vùng lý do khóa khi lưu, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(hangMuc).toContain(
      "aria-busy={saving || undefined} className={saving ? 'cursor-not-allowed opacity-50' : ''} aria-describedby={saving ? 'mrqc-hang-muc-save-status' : undefined} aria-label={saving ? (form.Id ? 'Đang xử lý… lưu thay đổi hạng mục' : 'Đang xử lý… thêm hạng mục') : undefined}",
    );
    expect(hangMuc).toContain("{saving ? 'Đang xử lý…' : form.Id ? 'Lưu thay đổi' : 'Thêm hạng mục'}");
  });

  it('vùng status lý do khóa xóa sr-only luôn mounted, kèm tên/mã hạng mục đang xóa qua nameLabel', () => {
    expect(hangMuc).toContain('<span id="mrqc-hang-muc-remove-status" role="status" className="sr-only">');
    expect(hangMuc).toContain(
      "{removingRow ? `Đang xóa hạng mục ${nameLabel(removingRow.Name, '(không rõ tên hạng mục)')}, mã ${nameLabel(removingRow.Code, '(không rõ mã hạng mục)')}, vui lòng chờ…` : ''}",
    );
    expect(hangMuc).not.toMatch(/\{removingRow \? \(\s*<span id="mrqc-hang-muc-remove-status"/);
  });

  it('nút Xóa từng dòng aria-describedby trỏ vùng lý do khóa khi một dòng đang xóa, rảnh thì bỏ; Label-in-Name giữ nguyên', () => {
    expect(hangMuc).toContain(
      "aria-busy={removingRow === r || undefined}\n                    aria-disabled={removingId !== null || undefined}\n                    aria-describedby={removingId !== null ? 'mrqc-hang-muc-remove-status' : undefined}",
    );
    expect(hangMuc).toContain("{removingRow === r ? 'Đang xóa…' : 'Xóa'}");
  });

  it('khóa hồi quy: aria-disabled giữ focus, không disabled gốc trên năm nút khóa', () => {
    expect(hangMuc).toContain('aria-disabled={loading || undefined}');
    expect(hangMuc).toContain('aria-disabled={typesLoading || undefined}');
    expect(hangMuc).toContain('aria-disabled={saving || undefined}');
    expect(hangMuc).toContain('aria-disabled={removingId !== null || undefined}');
    expect(hangMuc).not.toContain('disabled={loading}');
    expect(hangMuc).not.toContain('disabled={saving}');
    expect(hangMuc).not.toContain('disabled={removingId !== null}');
  });
});

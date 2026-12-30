import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 34 slice S3 web-base-web — a11y/focus/form, họ disjoint:
 * lưới CRUD dùng chung `BaseCrudClient` (mọi danh mục dữ liệu cơ
 * bản dùng chung một lưới/biểu mẫu này). Vòng 33 S2 đã bỏ
 * disabled gốc ở nút phân trang biên của năm danh sách chỉ-đọc
 * và để họ CRUD này cho slice sau; vòng 21/23/26 đã gắn nhãn
 * theo dòng, cứu tiêu điểm khi tải lại/đóng panel, nhưng chính
 * các nút/ô của lưới vẫn dùng disabled gốc. Tránh Shell.tsx,
 * globals.css và các họ slice khác của vòng 34.
 * Quy trình sáu bước: (1) Planning: rà WCAG 2.2 AA — 2.1.1 bàn
 * phím, 2.4.3 thứ tự tiêu điểm, 2.4.6 tiêu đề/nhãn, 2.4.7 tiêu
 * điểm nhìn thấy, 4.1.2 tên/vai trò/trạng thái, 1.4.3 tương
 * phản, 2.5.8 đích chạm. Lỗi thật: bấm Tìm kiếm/Tải lại/Thêm
 * mới/Sửa/Xóa/Lưu… rồi nút tự vô hiệu bằng disabled gốc ngay
 * khi đang giữ tiêu điểm nên tiêu điểm rơi về body suốt lúc
 * tải/ghi; nút phân trang biên và nút Sửa bản ghi không được
 * sửa bị loại khỏi thứ tự Tab nên trình đọc màn hình không
 * nghe được trạng thái khóa cùng lý do; ô chọn loại từ điển/
 * cấp cha/mã chọn và ô tích panel liên hệ khóa bằng disabled
 * gốc cũng mất tiêu điểm khi trạng thái tải đổi; ô mật khẩu
 * tạo-mới khi sửa disabled nên nhãn "(không đổi khi sửa)"
 * không tới được bằng Tab. Senior tự duyệt: chuyển đúng từng
 * điều kiện khóa cũ sang aria-disabled (điều khiển vẫn nhận
 * tiêu điểm, trạng thái khóa đọc được tại chỗ), guard đầu
 * handler/ô chọn/ô tích chặn đúng điều kiện cũ (bấm/Enter/
 * đổi giá trị khi aria-disabled là no-op, tiêu điểm ở lại),
 * nhãn phân trang biên nói rõ đã ở trang đầu/cuối kèm ngữ
 * cảnh danh mục, ô mật khẩu readOnly + aria-disabled giữ mặt
 * nạ và không gửi như cũ, kiểu aria-disabled dùng chữ phụ
 * trên nền ocean nhạt đạt AA thay mờ opacity, đích chạm
 * ≥44px giữ nguyên. Không đổi API/nghiệp vụ/data-testid.
 * (2) Review kế hoạch: 1 file mã + test này + tài liệu vòng;
 * cập nhật tương đương các khóa cũ khóa chuỗi disabled/nhãn
 * phân trang/điểm lùi tiêu điểm (round21-s4, round26-s4,
 * dot221, dot1525, dot1533, dot1856, dot1938, dot1945,
 * dot1953), không nới điều kiện chặn nào. (3) Development như
 * trên. (4) Testing: test đỏ trước, targeted xanh cùng các
 * khóa cũ đã cập nhật, tsc phạm vi app, không build/login/
 * POST thật. (5) Review kết quả: đối chiếu từng điều kiện
 * aria-disabled bằng đúng điều kiện disabled cũ và guard phủ
 * mọi đường bấm/đổi giá trị. (6) Publishing: parent
 * merge/push, worker chỉ commit trên nhánh
 * dot-r34-baseweb-s3-a11y.
 * Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live
 * trong slice này; web-checker live của vòng cần xác nhận
 * bằng bàn phím thật: bấm Tìm kiếm/Lưu tiêu điểm ở lại nút
 * suốt lúc bận, Tab tới nút phân trang biên và nút Sửa bị
 * khóa nghe trạng thái khóa + lý do, Enter tại đó không đổi
 * trang/không mở biểu mẫu và không mất tiêu điểm, ô chọn/ô
 * tích đang khóa không đổi được giá trị.
 */

const appRoot = join(__dirname, '..', '..');
const src = readFileSync(join(appRoot, 'src/components/BaseCrudClient.tsx'), 'utf8');
const count = (needle: string) => src.split(needle).length - 1;

describe('vòng 34 S3 a11y — lưới CRUD dùng chung bỏ disabled gốc', () => {
  it('không còn disabled gốc ở nút/ô/lớp kiểu/điểm lùi tiêu điểm', () => {
    expect(src).not.toMatch(/(?<![-\w])disabled\s*=/);
    expect(src).not.toContain('value="******" disabled');
    expect(src).not.toMatch(/(?<![-\w])disabled:/);
    expect(src).not.toContain('has-[:disabled]');
    expect(src).not.toContain('add.disabled');
  });

  it('aria-disabled đúng từng điều kiện khóa cũ, đủ số chỗ', () => {
    // Tải lại (hộp lỗi + trạng thái rỗng), Tìm kiếm, Xóa lọc.
    expect(count('aria-disabled={loading}')).toBe(4);
    // Thêm mới (thanh công cụ + trạng thái rỗng), hành động
    // thanh công cụ, hành động dòng, Xóa dòng.
    expect(count('aria-disabled={writeBusy}')).toBe(5);
    expect(src).toContain(
      'aria-disabled={writeBusy || rowAllowEdit(config.fields, row) === false}',
    );
    expect(src).toContain('aria-disabled={page <= 1 || loading}');
    expect(src).toContain('aria-disabled={page >= totalPages || loading}');
    expect(src).toContain(
      "aria-disabled={checkState !== 'ready' || checkSaving || saving || actionBusy}",
    );
    // Ô tích panel liên hệ + nút Hủy panel.
    expect(count('aria-disabled={checkSaving}')).toBe(2);
    expect(src).toContain(
      'aria-disabled={saving || editLoading || actionBusy || checkSaving}',
    );
    expect(count('aria-disabled={saving}')).toBe(1);
    expect(src).toContain(
      "aria-disabled={treeState !== 'ready' || treeOptions.length === 0}",
    );
    expect(src).toContain(
      "aria-disabled={(Boolean(f.parentTree) && parentState !== 'ready') || (Boolean(f.codeSelector) && codeStates[f.name] !== 'ready')}",
    );
    expect(src).toContain('value="******" readOnly aria-disabled="true"');
  });

  it('guard chặn đúng điều kiện cũ ở mọi đường bấm/đổi giá trị', () => {
    // Nút theo loading: Tải lại/Tìm kiếm/Xóa lọc đều chặn đầu.
    expect(count('if (loading) return;')).toBeGreaterThanOrEqual(3);
    expect(src).toContain('if (page <= 1 || loading) return;');
    expect(src).toContain('if (page >= totalPages || loading) return;');
    // Hủy panel/ô tích khi đang lưu liên hệ, Hủy biểu mẫu khi
    // đang lưu: trước đây disabled gốc chặn, nay guard chặn.
    expect(count('if (checkSaving) return;')).toBeGreaterThanOrEqual(2);
    expect(src).toContain('if (saving) return;');
    // Bản ghi không được sửa: guard trong openEdit, không chỉ
    // dựa trạng thái aria-disabled của nút Sửa.
    expect(src).toContain('if (rowAllowEdit(config.fields, row) === false) return;');
    // Ô chọn loại từ điển và ô chọn cấp cha/mã trong biểu mẫu.
    expect(src).toContain(
      "if (treeState !== 'ready' || treeOptions.length === 0) return;",
    );
    expect(src).toContain(
      "if ((Boolean(f.parentTree) && parentState !== 'ready') || (Boolean(f.codeSelector) && codeStates[f.name] !== 'ready')) return;",
    );
    // Khóa ghi đồng bộ bằng ref giữ nguyên cho Thêm/Sửa/hành
    // động/Xóa/Lưu biểu mẫu/Lưu liên hệ.
    expect(count('savingRef.current || actionBusyRef.current || checkSavingRef.current')).toBeGreaterThanOrEqual(2);
    expect(src).toContain('if (actionBusyRef.current) return;');
    expect(src).toContain('if (!config.deleteAction || actionBusyRef.current) return;');
    expect(src).toContain(
      'if (!config.submitAction || !form || savingRef.current || editLoadingRef.current) return;',
    );
    expect(src).toContain(
      "if (!checkPanel || checkState !== 'ready' || checkSavingRef.current) return;",
    );
  });

  it('nhãn phân trang biên nói rõ lý do kèm ngữ cảnh danh mục', () => {
    expect(src).toContain(
      'page <= 1 ? `Trang trước — đã ở trang đầu tiên, không có trang trước — ${config.title}` : `Trang trước, tới trang ${page - 1} — ${config.title}`',
    );
    expect(src).toContain(
      'page >= totalPages ? `Trang sau — đã ở trang cuối cùng, không có trang sau — ${config.title}` : `Trang sau, tới trang ${page + 1} — ${config.title}`',
    );
  });

  it('điểm lùi tiêu điểm đọc aria-disabled, aria-busy ở nút đang chạy', () => {
    expect(src).toContain(
      "if (add && add.getAttribute('aria-disabled') !== 'true') { add.focus(); return; }",
    );
    expect(src).toContain('aria-busy={loading || undefined}');
    expect(src).toContain('aria-busy={checkSaving || undefined}');
    expect(src).toContain('aria-busy={saving || undefined}');
  });

  it('kiểu aria-disabled chữ phụ AA, đích chạm ≥44px giữ nguyên', () => {
    // Ô nhập + nút chính + nút phụ + nút xóa đều chữ phụ trên
    // nền ocean nhạt khi khóa, không mờ opacity làm tụt tương
    // phản chữ.
    expect(count('aria-disabled:text-[var(--his-ocean-text-muted)]')).toBe(4);
    expect(count('aria-disabled:cursor-not-allowed')).toBeGreaterThanOrEqual(4);
    expect(src).toContain('aria-disabled:border-red-200');
    expect(count('min-h-[44px]')).toBeGreaterThanOrEqual(4);
    expect(count('min-w-[44px]')).toBeGreaterThanOrEqual(3);
    expect(src).toContain('focus-visible:outline-[var(--his-ocean-primary)]');
  });
});

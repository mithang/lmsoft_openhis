import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 55 — S3 tiếp cận (a11y), nền ee9f5d128, phạm vi duy
 * nhất ManageBrowse + StaffByDuty + SysConfigClient + test này;
 * không chạm ChamDiem/HangMuc/DonXin/PatientSearch/Shell/
 * globals.css, HO71. Không đổi endpoint/payload/điều kiện lọc/
 * phân trang, không disabled gốc, tiếng Việt đủ dấu, mẫu 3.
 *
 * Khiếm khuyết thật còn sót:
 * (1) ManageBrowse: nút Thử lại khi đang tải lại vẫn hiện "Thử
 *     lại" trơ, tên truy cập không đổi — StaffByDuty/
 *     SysConfigClient đã đổi chữ hiện + tên sang "Đang xử lý…"
 *     ở vòng 53 (Label-in-Name), ManageBrowse còn sót. Nút vẫn
 *     mounted/focus được suốt lúc thử lại (vòng 33), chỉ đổi
 *     chữ hiện + tên truy cập bắt đầu đúng chữ đang hiện.
 * (2) ManageBrowse: cột đầu rỗng thì tên truy cập nút Xem và
 *     link chi tiết chứa dấu gạch trần "—" (trình đọc đọc là
 *     gạch ngang/bỏ qua) — tiêu đề chi tiết đã có fallback
 *     "(không rõ thông tin dòng)" từ vòng 51 S2, tên truy cập
 *     chưa. Dùng chung một nhãn dòng có fallback cho cả hai.
 * (3) ManageBrowse: select điều kiện tìm kiếm bọc trong label
 *     không có aria-label — tên truy cập suy từ label bọc có
 *     thể lẫn chữ các option ở một số trình duyệt/trình đọc;
 *     select lọc client-side cùng file đã gắn aria-label rõ
 *     (vòng 48). Gắn aria-label đúng nhãn đang hiện.
 * (4) StaffByDuty: dòng đếm role="status" luôn mounted nhưng
 *     trống suốt lần tải đầu và lúc thử lại sau lỗi — bấm Tìm/
 *     Thử lại xong trình đọc không được thông báo đang tải
 *     (chỉ có kết quả cuối). ManageBrowse (vòng 33) và
 *     SysConfigClient đã thông báo trạng thái tải trong vùng
 *     status luôn mounted; StaffByDuty còn sót. Thêm chữ
 *     "Đang tải…/Đang thử lại…" vào đúng vùng đó (sr-only khi
 *     chưa có kết quả hiện được, chữ nhìn thấy không đổi) +
 *     aria-busy khi đang tải.
 * (5) SysConfigClient: dòng đếm role="status" lúc thử lại sau
 *     lỗi tải vẫn giữ nguyên "Chưa tải được danh sách cấu
 *     hình." vì loadedKeyword bị xóa khi lỗi nên nhánh "đang
 *     tải lại" không chạy — không thông báo đang thử lại.
 *     Thêm nhánh thử lại trước nhánh lỗi + aria-busy khi tải.
 *
 * Assertion cũ bị thay thế có chủ đích, parent cập nhật khi
 * merge ngữ nghĩa (không sửa test slice khác) — đúng 5 test:
 * - mrqc-r2-s3-a11y: aria-label nút Xem khóa nguyên văn dạng
 *   cellText(row, columns[0]) trực tiếp — nay qua nhãn dòng có
 *   fallback dấu gạch; chữ nhìn thấy "Xem" giữ nguyên.
 * - mrqc-r21-s3-a11y: aria-label link chi tiết khóa nguyên văn
 *   dạng nhãn + cellText(selected, columns[0]) — nay nhãn +
 *   nhãn dòng có fallback.
 * - mrqc-r33-s3-a11y + mrqc-r39-s3-a11y: aria-label nút Thử
 *   lại ManageBrowse khóa nguyên văn tĩnh theo caption — nay
 *   đổi theo trạng thái bận (Label-in-Name), tên lúc rỗi giữ
 *   nguyên "Thử lại tải {caption}".
 * - mrqc-r41-s3-a11y: dòng đếm StaffByDuty khóa nguyên văn
 *   role="status" không aria-busy và trống khi chưa tìm/lỗi —
 *   nay thêm aria-busy + chữ thông báo lúc tải/thử lại.
 *
 * Đo regression họ S3 (mọi mrqc-r*-s3-a11y): nền 52 file/379
 * test, 71 đỏ sẵn; sau sửa (không tính file này) 76 đỏ = 71 đỏ
 * sẵn + đúng 5 test assertion cũ nêu trên, không FAIL nào
 * khác; file này 6/6 xanh (đỏ 5/6 trước khi sửa).
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — không khẳng định đã kiểm bằng screen reader, không giả
 * PASS; test chỉ khóa cấu trúc ARIA/focus trong mã nguồn.
 * Residual: vùng phân trang ManageBrowse chỉ mounted khi hơn
 * một trang nên số trang không có vùng status thường trực
 * ngoài nav; aria-invalid/describedby SysConfigClient chỉ cho
 * ô trống kiểm tra tại chỗ (lỗi máy chủ không đánh dấu ô, quyết
 * định vòng 10 giữ nguyên).
 */
const root = join(__dirname, '../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const manage = read('src/components/ManageBrowse.tsx');
const staff = read('src/components/StaffByDuty.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('MRQC r55 S3 a11y — ManageBrowse nút Thử lại Label-in-Name khi bận', () => {
  it('đang thử lại hiện "Đang xử lý…" và tên truy cập bắt đầu đúng chữ đó, nút vẫn mounted', () => {
    expect(manage).toContain(
      "aria-label={loading ? `Đang xử lý… thử lại tải ${caption}` : `Thử lại tải ${caption}`}",
    );
    expect(manage).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}");
    expect(manage).not.toContain('aria-label={`Thử lại tải ${caption}`}');
    // Giữ focus: aria-disabled + chặn handler, không disabled gốc.
    expect(manage).toContain('ref={loadRetryRef}');
    expect(manage).toContain('aria-disabled={loading || undefined}');
    expect(manage).not.toMatch(/(^|[^-\w])disabled=/);
  });
});

describe('MRQC r55 S3 a11y — ManageBrowse tên truy cập không chứa dấu gạch trần', () => {
  it('nhãn dòng có fallback tiếng Việt khi cột đầu rỗng, dùng cho nút Xem và link chi tiết', () => {
    expect(manage).toContain("return s === '—' ? '(không rõ thông tin dòng)' : s;");
    expect(manage).toContain(
      'aria-label={`Xem chi tiết ${rowLabel(row)} trong ${caption}`}',
    );
    expect(manage).toContain('aria-label={`${detailLink.label}: ${rowLabel(selected)}`}');
    expect(manage).not.toContain(
      "aria-label={`Xem chi tiết ${columns[0] ? cellText(row, columns[0]) : 'dòng'} trong ${caption}`}",
    );
  });

  it('select điều kiện tìm kiếm có aria-label đúng nhãn đang hiện như select lọc client-side', () => {
    expect(manage).toContain('aria-label={f.label}');
    expect(manage).toContain('aria-label={clientFilter.label}');
  });
});

describe('MRQC r55 S3 a11y — StaffByDuty vùng status thông báo đang tải/thử lại', () => {
  it('dòng đếm luôn mounted thông báo tải lần đầu và thử lại, kèm aria-busy', () => {
    expect(staff).toContain("role=\"status\" aria-busy={loading || undefined}>");
    expect(staff).toContain(
      "loading && error\n          ? 'Đang thử lại tải danh sách nhân viên…'",
    );
    expect(staff).toContain(
      "loading && loadedFor === null\n            ? 'Đang tải danh sách nhân viên…'",
    );
    // Thử lại thành công vẫn chuyển focus tới dòng đếm (vòng 26).
    expect(staff).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
    expect(staff).not.toMatch(/(^|[^-\w])disabled=/);
  });
});

describe('MRQC r55 S3 a11y — SysConfigClient vùng status thông báo đang thử lại', () => {
  it('dòng đếm thông báo thử lại trước nhánh lỗi, kèm aria-busy; aria-invalid/describedby giữ nguyên', () => {
    expect(sysConfig).toContain('role="status" aria-busy={loading || undefined}>');
    expect(sysConfig).toContain(
      "loading && loadError\n          ? 'Đang thử lại tải danh sách cấu hình…'",
    );
    expect(sysConfig).toContain(
      "aria-describedby={fieldError === 'code' ? 'mrqc-sysconfig-error' : undefined}",
    );
    expect(sysConfig).toContain(
      "aria-describedby={fieldError === 'value' ? 'mrqc-sysconfig-error' : undefined}",
    );
    expect(sysConfig).toContain("aria-invalid={fieldError === 'code' ? true : undefined}");
    expect(sysConfig).toContain("aria-invalid={fieldError === 'value' ? true : undefined}");
    expect(sysConfig).not.toMatch(/(^|[^-\w])disabled=/);
  });
});

describe('MRQC r55 S3 a11y — vệ sinh chung', () => {
  it('không chữ Hán, giữ mẫu 3 #003087 trong cả ba file', () => {
    for (const src of [manage, staff, sysConfig]) {
      expect(src).not.toMatch(CJK);
      expect(src).toContain('#003087');
    }
  });
});

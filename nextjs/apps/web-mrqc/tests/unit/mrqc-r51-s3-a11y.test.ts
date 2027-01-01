import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 51 — S3 tiếp cận (a11y), nền 3eee1fd4b, phạm vi DUY
 * NHẤT ChamDiemClient + HangMucClient + DonXinClient +
 * SysConfigClient + PatientSearch + StaffByDuty. Không HO71,
 * không secret dạng thật, không đổi endpoint/payload/logic
 * nghiệp vụ, không disabled gốc.
 *
 * Khuyết thật còn sót:
 * (1) Label-in-Name khi bận (mẫu vòng 49): nút Tải/Lưu của
 *     ChamDiemClient và HangMucClient khi đang xử lý chỉ hiện
 *     "Đang xử lý…" trơ — tên truy cập mất ngữ cảnh tải/lưu
 *     (DonXin/PatientSearch/StaffByDuty/SysConfig đã có
 *     aria-label bắt đầu bằng đúng chữ đang hiện). Riêng nút
 *     Xóa hạng mục nặng hơn: đang xóa hiện "Đang xóa…" nhưng
 *     aria-label vẫn "Xóa hạng mục …" — chữ đang hiện không
 *     nằm trong tên truy cập (WCAG 2.5.3), và chưa có aria-busy.
 * (2) Focus rơi về body: nút Lưu điểm chấm chỉ mount khi
 *     rows.length > 0; lưu thành công rồi tải lại mà bảng rỗng/
 *     lỗi tải thì nút đang focus tháo khỏi DOM, thông báo thành
 *     công không nhận focus (HangMuc/DonXin đã chuyển focus tới
 *     thông báo). Hủy sửa hạng mục: nút Sửa của dòng có thể đã
 *     tháo khi danh sách tải lại trong lúc đang sửa — trả focus
 *     về nút đã tháo thì focus rơi về body, nút Hủy sửa cũng
 *     tháo theo form.Id.
 * (3) Label-in-Name SysConfigClient: nút chọn dòng cấu hình
 *     hiện mã đã cắt đệm hoặc "(không rõ mã cấu hình)" khi mã
 *     trống, nhưng aria-label dùng text(row.Code) — mã trống
 *     thành "— — chọn cấu hình này để sửa", chữ đang hiện
 *     không nằm trong tên truy cập.
 *
 * Kiểm còn lại trong phạm vi: vùng sống của cả 6 component đã
 * luôn mounted (trống sr-only, vòng 35–48), nút Thử lại còn
 * mounted suốt lúc thử lại và chuyển focus khi thành công,
 * mọi ô nhập/chọn/ô kiểm đều có name + autoComplete="off" —
 * khóa hồi quy bên dưới, không sửa thêm.
 *
 * Assertion cũ parent cần cập nhật khi merge:
 * - mrqc-r1-s3-a11y, mrqc-r10-s3-a11y, mrqc-r12-s3-a11y,
 *   mrqc-r20-s3-a11y khóa nguyên văn
 *   'aria-label={`Xóa hạng mục ${fmt(r.Name)}, mã ${fmt(r.Code)}`}'
 *   — nay aria-label điều kiện theo removingRow (nhánh rảnh giữ
 *   nguyên chữ đó, nhánh đang xóa bắt đầu "Đang xóa…").
 * - mrqc-r35-s3-a11y khóa nguyên văn thẻ p thông báo ChamDiem
 *   '<p className={message ? ...} role="status">' — nay p có
 *   ref/tabIndex + lớp focus-visible để nhận focus sau lưu.
 * - mrqc-r36-s3-a11y khóa nguyên văn
 *   'aria-label={`${text(row.Code)} — chọn cấu hình này để sửa`}'
 *   — nay dùng đúng chữ đang hiện (mã đã cắt đệm / fallback).
 * - mrqc-r14-s3-a11y khóa nguyên văn busyBtn('button','saving')
 *   + ' onClick={() => void save()}>' của nút Lưu điểm chấm —
 *   nay có aria-label khi bận chen vào thẻ nên chuỗi kề nhau
 *   đó không còn (nút Tải/Lưu còn lại đặt aria-label sau
 *   className nên busyBtn của r14 vẫn khớp, đã kiểm).
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — residual, không nhận đã kiểm bằng screen reader, không
 * giả PASS; test chỉ khóa cấu trúc ARIA/tên truy cập/focus
 * trong mã.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const chamDiem = read('src/components/ChamDiemClient.tsx');
const hangMuc = read('src/components/HangMucClient.tsx');
const donXin = read('src/components/DonXinClient.tsx');
const sysConfig = read('src/components/SysConfigClient.tsx');
const patient = read('src/components/PatientSearch.tsx');
const staff = read('src/components/StaffByDuty.tsx');

describe('MRQC r51 S3 a11y — Label-in-Name khi bận: ChamDiemClient + HangMucClient', () => {
  it('ChamDiem: nút Tải/Lưu khi bận có aria-label bắt đầu bằng chữ đang hiện + ngữ cảnh', () => {
    expect(chamDiem).toContain(
      "aria-label={loading ? 'Đang xử lý… tải bảng chấm điểm' : undefined}",
    );
    expect(chamDiem).toContain("{loading ? 'Đang xử lý…' : 'Tải bảng chấm điểm'}");
    expect(chamDiem).toContain(
      "aria-label={saving ? 'Đang xử lý… lưu điểm chấm' : undefined}",
    );
    expect(chamDiem).toContain("{saving ? 'Đang xử lý…' : 'Lưu điểm chấm'}");
  });

  it('HangMuc: nút Tải/Lưu khi bận có aria-label bắt đầu bằng chữ đang hiện + ngữ cảnh', () => {
    expect(hangMuc).toContain(
      "aria-label={loading ? 'Đang xử lý… tải hạng mục' : undefined}",
    );
    expect(hangMuc).toContain("{loading ? 'Đang xử lý…' : 'Tải hạng mục'}");
    expect(hangMuc).toContain(
      "aria-label={saving ? (form.Id ? 'Đang xử lý… lưu thay đổi hạng mục' : 'Đang xử lý… thêm hạng mục') : undefined}",
    );
    expect(hangMuc).toContain(
      "{saving ? 'Đang xử lý…' : form.Id ? 'Lưu thay đổi' : 'Thêm hạng mục'}",
    );
  });

  it('HangMuc: nút Xóa đang xóa hiện "Đang xóa…" và tên truy cập bắt đầu đúng chữ đó + aria-busy', () => {
    expect(hangMuc).toContain(
      "aria-label={removingRow === r ? `Đang xóa… hạng mục ${fmt(r.Name)}, mã ${fmt(r.Code)}` : `Xóa hạng mục ${fmt(r.Name)}, mã ${fmt(r.Code)}`}",
    );
    expect(hangMuc).toContain('aria-busy={removingRow === r || undefined}');
    expect(hangMuc).toContain("{removingRow === r ? 'Đang xóa…' : 'Xóa'}");
  });

  it('SysConfig: tên nút chọn dòng cấu hình dùng đúng chữ đang hiện, mã trống dùng fallback', () => {
    expect(sysConfig).toContain(
      "aria-label={`${trimmedCode(row.Code) || '(không rõ mã cấu hình)'} — chọn cấu hình này để sửa`}",
    );
    expect(sysConfig).toContain("{trimmedCode(row.Code) || '(không rõ mã cấu hình)'}");
    expect(sysConfig).not.toContain('aria-label={`${text(row.Code)}');
  });
});

describe('MRQC r51 S3 a11y — focus không rơi về body khi nút đang focus tháo', () => {
  it('ChamDiem: lưu xong chuyển focus tới thông báo thành công (nút Lưu tháo khi bảng rỗng/lỗi tải lại)', () => {
    expect(chamDiem).toContain('const messageRef = useRef<HTMLParagraphElement | null>(null);');
    expect(chamDiem).toContain('<p ref={messageRef} tabIndex={-1}');
    const saveAt = chamDiem.indexOf('await load(loadedFor);');
    expect(saveAt).toBeGreaterThan(-1);
    expect(chamDiem.indexOf('messageRef.current?.focus();', saveAt)).toBeGreaterThan(saveAt);
  });

  it('HangMuc: Hủy sửa chỉ trả focus về nút Sửa còn trong DOM, đã tháo thì focus tiêu đề biểu mẫu', () => {
    expect(hangMuc).toContain(
      'if (editTriggerRef.current && document.contains(editTriggerRef.current))',
    );
    expect(hangMuc).toContain('editTriggerRef.current?.focus();');
    expect(hangMuc).toContain(
      'requestAnimationFrame(() => editHeadingRef.current?.focus());',
    );
  });
});

describe('MRQC r51 S3 a11y — hồi quy phạm vi: vùng sống luôn mounted, Thử lại, name/autoComplete', () => {
  it('vùng sống luôn mounted trống sr-only ở cả 6 component, không disabled gốc', () => {
    for (const src of [chamDiem, hangMuc, donXin, sysConfig, patient, staff]) {
      expect(src).toContain('role="alert"');
      expect(src).toContain('role="status"');
      expect(src).toContain("'sr-only'");
      expect(src).not.toMatch(/(?<!aria-)disabled=\{/);
    }
  });

  it('nút Thử lại còn mounted suốt lúc thử lại, thành công chuyển focus khỏi nút sắp tháo', () => {
    expect(chamDiem).toContain('requestAnimationFrame(() => typesSelectRef.current?.focus())');
    expect(hangMuc).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(donXin).toContain('if (document.activeElement === itemDetailsRetryRef.current)');
    expect(sysConfig).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(patient).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(staff).toContain('if (document.activeElement === loadRetryRef.current)');
  });

  it('mọi ô nhập/chọn/ô kiểm có name + autoComplete="off" (đếm khớp nhau từng file)', () => {
    const counts: [string, number][] = [
      [chamDiem, 5],
      [hangMuc, 8],
      [donXin, 1],
      [sysConfig, 3],
      [patient, 4],
      [staff, 2],
    ];
    for (const [src, n] of counts) {
      expect(src.match(/autoComplete="off"/g)).toHaveLength(n);
      expect(src.match(/\bname=(?:"|\{`)/g)?.length ?? 0).toBeGreaterThanOrEqual(n);
    }
  });

  it('Label-in-Name khi bận đã đúng ở DonXin/PatientSearch/StaffByDuty/SysConfig giữ nguyên', () => {
    expect(donXin).toContain(
      "aria-label={approving ? 'Đang xử lý… phê duyệt đơn đã chọn'",
    );
    expect(patient).toContain(
      "aria-label={loading ? 'Đang xử lý… tìm hồ sơ' : 'Tìm hồ sơ'}",
    );
    expect(staff).toContain(
      "aria-label={loading ? 'Đang xử lý… tìm nhân viên' : 'Tìm nhân viên'}",
    );
    expect(sysConfig).toContain(
      "aria-label={loading ? 'Đang tải… danh sách cấu hình' : undefined}",
    );
    expect(sysConfig).toContain(
      "aria-label={busy ? 'Đang lưu… cấu hình' : undefined}",
    );
  });
});

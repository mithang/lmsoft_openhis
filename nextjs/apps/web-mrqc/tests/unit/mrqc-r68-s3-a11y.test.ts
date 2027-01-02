import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 68 — S3 tiếp cận (a11y), nền V2.2 c98efe757, phạm vi
 * duy nhất ChamDiemClient + HangMucClient + test này; không sửa
 * globals.css, không đổi endpoint/payload/logic tải/lưu/xóa, chữ
 * nhìn thấy giữ nguyên, tiếng Việt đủ dấu, mẫu 3. Ma trận 47/47,
 * review 68/100. Hai component sinh đôi này vòng 62 chỉ sửa chữ
 * nút Thử lại khi bận; mẫu cứu focus + chữ đang tải trong vùng
 * status của PatientSearch vòng 66 / DonXinClient vòng 67 chưa
 * được áp sang.
 *
 * Khiếm khuyết thật còn sót (rà vùng status/alert luôn mounted,
 * Label-in-Name nút Thử lại khi bận + placeholder, focus khi tải
 * lại, aria-busy/describedby — phần đúng khóa hồi quy bên dưới):
 * (1) Dòng đếm role="status" luôn mounted ở cả hai nhưng trống
 *     suốt lúc tải lần đầu và lúc thử lại sau lỗi tải (loadedFor
 *     null/loadError) — trình đọc màn hình không nghe đang tải/
 *     thử lại, chỉ nghe kết quả cuối hoặc lỗi; LoadingState của
 *     AppTable mount kèm chữ chung nên không thông báo tin cậy.
 *     Sửa: điền "Đang tải…"/"Đang thử lại…" vào chính vùng status
 *     đã mounted (sr-only ở các trạng thái đó, chữ nhìn thấy
 *     không đổi); câu đếm/tải lại cũ giữ nguyên.
 * (2) Tải lại thay bảng bằng LoadingState (AppTable) — focus đang
 *     ở ô Số lỗi/nút Lưu điểm chấm (ChamDiem) hoặc nút Sửa/Xóa
 *     trong bảng (HangMuc), khi kích hoạt Tải bằng trình đọc màn
 *     hình/giọng nói hoặc chuột không đưa focus vào nút gửi, bị
 *     tháo khỏi DOM và rơi về body suốt lúc chờ lẫn sau khi tải
 *     xong (tải lỗi còn tháo luôn nút Lưu theo rows rỗng). Sửa:
 *     div bọc ref không lớp quanh bảng (+ nút Lưu ở ChamDiem),
 *     load() chuyển focus trong vùng này sang dòng đếm status
 *     luôn mounted (tabIndex -1) trước khi bật loading; focus ở
 *     biểu mẫu/nút gửi/nút Thử lại/biểu mẫu sửa không bị cướp,
 *     cơ chế vòng 26 (thử lại thành công về dòng đếm) và focus
 *     thông báo sau lưu/xóa giữ nguyên.
 * (3) Placeholder đang hiện không nằm trong tên truy cập (Label-
 *     in-Name WCAG 2.5.3, mẫu PatientSearch vòng 66): ô nhập mã
 *     trực tiếp hai component hiện "Mã loại mẫu bệnh án" nhưng
 *     tên chỉ "Hoặc nhập mã loại mẫu trực tiếp"; ô Tên hồ sơ
 *     (ChamDiem) hiện "Tên văn bản hồ sơ" nhưng tên chỉ "Tên hồ
 *     sơ". Sửa: aria-label bắt đầu bằng nhãn đang hiện kèm
 *     placeholder trong ngoặc; placeholder/chữ nhìn thấy giữ
 *     nguyên.
 *
 * Đã rà, đúng sẵn, không sửa: khối lỗi + nút Thử lại ngoài vùng
 * alert luôn mounted và Label-in-Name khi bận (vòng 46/62), lỗi
 * nhập role="alert" + aria-invalid/describedby đúng ô/dòng,
 * thông báo lưu/xóa nhận focus (vòng 51/10), ô rỗng sr-only
 * "Không có dữ liệu" (vòng 48), status điều kiện đã đổi luôn
 * mounted, không disabled gốc trên nút Thử lại.
 *
 * Assertion cũ parent cần cập nhật khi merge: không có — div bọc
 * không lớp giữ nguyên thẻ khung bảng (mrqc-r9/r31 ghim nguyên
 * văn) và thẻ dòng đếm, chữ nhìn thấy/endpoint/vùng sống cũ giữ
 * nguyên, nhánh đếm cũ nguyên văn phía sau nhánh đang tải mới.
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test nhắc
 * ChamDiemClient/HangMucClient): nền (git archive c98efe757 thư
 * mục nextjs ra thư mục tạm, không stash, 127 file) 802 test/151
 * FAIL đỏ sẵn; sau sửa (128 file gồm test này) 812 test/151 FAIL
 * — đúng cùng tập FAIL đối chiếu theo tên test, +10 test mới
 * xanh, 0 FAIL mới. Test này đỏ trước sửa 8/10, xanh sau 10/10.
 *
 * Residual: trình đọc màn hình thật BLOCKED trong VM (không có
 * NVDA/JAWS/VoiceOver) — chỉ khóa cấu trúc vùng sống/tên truy
 * cập/focus bằng test source như các vòng trước, không giả lập
 * PASS nghe thật.
 */
const cham = readFileSync(join(process.cwd(), 'src/components/ChamDiemClient.tsx'), 'utf8');
const hang = readFileSync(join(process.cwd(), 'src/components/HangMucClient.tsx'), 'utf8');

describe('MRQC r68 S3 a11y — dòng đếm thông báo lúc tải/thử lại', () => {
  it('ChamDiem: tải lần đầu và thử lại điền chữ vào vùng status luôn mounted', () => {
    expect(cham).toMatch(/loading && loadError\s*\n\s*\? 'Đang thử lại tải bảng chấm điểm…'/);
    expect(cham).toMatch(/loading && loadedFor === null\s*\n\s*\? 'Đang tải bảng chấm điểm…'/);
    expect(cham).toContain('Số hạng mục chấm điểm trong dữ liệu trả về');
    expect(cham).toContain("' — đang tải lại, bảng bên dưới là của lần tải trước'");
  });

  it('HangMuc: tải lần đầu và thử lại điền chữ vào vùng status luôn mounted', () => {
    expect(hang).toMatch(/loading && loadError\s*\n\s*\? 'Đang thử lại tải danh sách hạng mục…'/);
    expect(hang).toMatch(/loading && loadedFor === null\s*\n\s*\? 'Đang tải danh sách hạng mục…'/);
    expect(hang).toContain('Số hạng mục kiểm soát chất lượng trong dữ liệu trả về');
    expect(hang).toContain("' — đang tải lại, danh sách bên dưới là của lần tải trước'");
  });
});

describe('MRQC r68 S3 a11y — cứu focus khi tải lại', () => {
  it('ChamDiem: div bọc ref quanh bảng + nút Lưu, thẻ bảng cũ nguyên văn', () => {
    expect(cham).toContain('const resultAreaRef = useRef<HTMLDivElement | null>(null);');
    expect(cham).toContain('<div ref={resultAreaRef}>');
    expect(cham).toContain('<div className="mt-4 min-w-0 max-w-full overflow-x-auto">');
    expect(cham.indexOf('<div ref={resultAreaRef}>')).toBeLessThan(
      cham.indexOf('caption="Bảng chấm điểm kiểm soát chất lượng"'),
    );
    expect(cham.indexOf("'Lưu điểm chấm'")).toBeGreaterThan(
      cham.indexOf('<div ref={resultAreaRef}>'),
    );
  });

  it('ChamDiem load(): focus trong vùng kết quả về dòng đếm trước khi bật loading', () => {
    const load = cham.slice(cham.indexOf('async function load('), cham.indexOf('async function save()'));
    expect(load).toContain('const active = document.activeElement;');
    expect(load).toContain(
      'if (active && resultAreaRef.current?.contains(active)) resultCountRef.current?.focus();',
    );
    expect(load.indexOf('resultCountRef.current?.focus()')).toBeLessThan(
      load.indexOf('setLoading(true)'),
    );
    // Cơ chế vòng 26 giữ nguyên.
    expect(load).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(load).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
  });

  it('HangMuc: div bọc ref quanh bảng, thẻ bảng cũ nguyên văn, biểu mẫu sửa ngoài vùng', () => {
    expect(hang).toContain('const resultAreaRef = useRef<HTMLDivElement | null>(null);');
    expect(hang).toContain('<div ref={resultAreaRef}>');
    expect(hang.indexOf('<div ref={resultAreaRef}>')).toBeLessThan(
      hang.indexOf('caption="Hạng mục kiểm soát chất lượng"'),
    );
    expect(hang.indexOf('<form noValidate onSubmit={save}')).toBeGreaterThan(
      hang.indexOf('<div ref={resultAreaRef}>'),
    );
  });

  it('HangMuc load(): focus trong bảng về dòng đếm trước khi bật loading', () => {
    const load = hang.slice(
      hang.indexOf('const load = useCallback'),
      hang.indexOf('async function save('),
    );
    expect(load).toContain('const active = document.activeElement;');
    expect(load).toContain(
      'if (active && resultAreaRef.current?.contains(active)) resultCountRef.current?.focus();',
    );
    expect(load.indexOf('resultCountRef.current?.focus()')).toBeLessThan(
      load.indexOf('setLoading(true)'),
    );
    expect(load).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(load).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
  });
});

describe('MRQC r68 S3 a11y — placeholder vào tên truy cập', () => {
  it('ô nhập mã trực tiếp hai component: aria-label chứa nhãn đang hiện + placeholder', () => {
    for (const src of [cham, hang]) {
      expect(src).toContain('placeholder="Mã loại mẫu bệnh án"');
      expect(src).toContain(
        'aria-label="Hoặc nhập mã loại mẫu trực tiếp (Mã loại mẫu bệnh án)"',
      );
    }
  });

  it('ô Tên hồ sơ ChamDiem: aria-label chứa nhãn đang hiện + placeholder', () => {
    expect(cham).toContain('placeholder="Tên văn bản hồ sơ"');
    expect(cham).toContain('aria-label="Tên hồ sơ (Tên văn bản hồ sơ)"');
  });
});

describe('MRQC r68 S3 a11y — phần đúng khóa hồi quy', () => {
  it('nút Thử lại hai component Label-in-Name khi bận, không disabled gốc', () => {
    expect(cham).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải bảng chấm điểm' : 'Thử lại tải bảng chấm điểm'}",
    );
    expect(hang).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải danh sách hạng mục' : 'Thử lại tải danh sách hạng mục'}",
    );
    expect(cham).not.toMatch(/<button[^>]*\sdisabled=/);
    expect(hang).not.toMatch(/<button[^>]*\sdisabled=/);
  });

  it('ô rỗng sr-only và aria-describedby lỗi nhập giữ nguyên', () => {
    expect(cham).toContain('<span className="sr-only">Không có dữ liệu</span>');
    expect(hang).toContain('<span className="sr-only">Không có dữ liệu</span>');
    expect(cham).toContain("aria-describedby={invalidQxsKey === String(r.__qxsKey) ? 'mrqc-cham-diem-error' : undefined}");
  });
});

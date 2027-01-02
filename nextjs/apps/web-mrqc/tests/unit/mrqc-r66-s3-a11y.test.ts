import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 66 — S3 tiếp cận (a11y), nền V2.2 6e37f4635, phạm vi
 * duy nhất PatientSearch + test này; không chạm globals.css/docs/
 * lib/Shell.tsx/HO71, không đổi endpoint/payload/logic tìm/chọn
 * hồ sơ, chữ nhìn thấy giữ nguyên, tiếng Việt đủ dấu, mẫu 3.
 * Ma trận 47/47, review 66/100. PatientSearch chưa được S3 rà từ
 * vòng 53 (vùng sống luôn mounted + nút Thử lại Label-in-Name khi
 * bận), vòng 54/55/61 chỉ S2 chữ ô bảng/tiêu đề.
 *
 * Khiếm khuyết thật còn sót (rà vùng status/alert luôn mounted,
 * Label-in-Name, focus khi tải lại, aria-busy/aria-describedby —
 * phần đúng khóa hồi quy bên dưới):
 * (1) Ô Từ khóa tìm kiếm có placeholder đang hiện "Tên / số nhập
 *     viện / số giường…" nhưng tên truy cập chỉ "Từ khóa tìm
 *     kiếm" — điều khiển bằng giọng nói theo chữ đang hiện không
 *     khớp tên truy cập (Label-in-Name WCAG 2.5.3; ManageBrowse
 *     vòng 48, SsoAdminGrids vòng 63, DrgGroupForm vòng 64 đã đưa
 *     placeholder vào aria-label, PatientSearch còn sót). Sửa:
 *     aria-label bắt đầu bằng nhãn đang hiện kèm placeholder
 *     trong ngoặc như mẫu vòng 48/63/64; placeholder và chữ nhìn
 *     thấy giữ nguyên.
 * (2) Dòng đếm role="status" luôn mounted (vòng 41) nhưng trống
 *     suốt lúc tải lần đầu và lúc thử lại sau lỗi (loadedFilters
 *     null) — trình đọc màn hình không nghe đang tải, chỉ nghe
 *     kết quả cuối hoặc lỗi; LoadingState của AppTable mount kèm
 *     chữ "Đang tải…" chung chung nên không thông báo tin cậy
 *     (StaffByDuty vòng 55 đã sửa đúng mẫu này, PatientSearch còn
 *     sót). Sửa: điền "Đang tải danh sách hồ sơ…" / "Đang thử lại
 *     tìm hồ sơ…" vào chính vùng status đã mounted (sr-only vì
 *     chưa có kết quả, chữ nhìn thấy không đổi); tải lại khi đã
 *     có kết quả giữ câu đếm kèm "đang tải lại" như cũ. Không gắn
 *     aria-busy lên vùng status (có thể hoãn thông báo đang tải);
 *     form và vùng kết quả đã mang aria-busy.
 * (3) Tải lại trong khi focus đang ở nút Chọn hồ sơ trong bảng
 *     hoặc link chức năng của hồ sơ đang chọn (kích hoạt Tìm hồ
 *     sơ bằng trình đọc màn hình/giọng nói, hoặc chuột trên trình
 *     duyệt không đưa focus vào nút gửi) — AppTable thay bảng
 *     bằng LoadingState và link hồ sơ chọn đổi key theo zyh nên
 *     tháo khỏi DOM, focus rơi về body suốt lúc chờ lẫn sau khi
 *     tải xong (mẫu DrgGroupForm vòng 64 / BllxTree vòng 61).
 *     Sửa: bọc vùng đếm + bảng + hồ sơ đang chọn trong một div
 *     ref (không lớp, không đổi bố cục/thẻ cũ); load() thấy focus
 *     đang trong vùng này thì chuyển sang dòng đếm role="status"
 *     luôn mounted (tabIndex -1) trước khi bật loading — dòng đếm
 *     thông báo đang tải rồi kết quả. Focus ở nút gửi/nút Thử lại/
 *     ô nhập không bị cướp, cơ chế vòng 26 (thử lại thành công về
 *     dòng đếm) giữ nguyên.
 *
 * Đã rà, đúng sẵn, không sửa: khối lỗi + nút Thử lại ngoài vùng
 * alert luôn mounted và Label-in-Name khi bận (vòng 41/53), đoạn
 * lỗi khoảng ngày role="alert" luôn mounted + aria-invalid/
 * describedby hai ô ngày (vòng 41/53), status hồ sơ thuộc lần
 * tìm trước nằm ngoài khối chọn (vòng 53), nút gửi/nút chọn hồ sơ
 * Label-in-Name + aria-pressed, form/vùng kết quả aria-busy,
 * không disabled gốc nên focus không rơi về body vì khóa nút.
 *
 * Assertion cũ parent cần cập nhật khi merge: không có — div bọc
 * không lớp giữ nguyên thẻ vùng kết quả (mrqc-round54/56 ghim
 * nguyên văn) và thẻ dòng đếm (mrqc-r41 ghim nguyên văn), chữ
 * nhìn thấy/endpoint/vùng sống cũ giữ nguyên.
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test nhắc
 * PatientSearch): nền (git archive 6e37f4635 thư mục nextjs ra
 * thư mục tạm, không stash, 118 file) 822 test/136 FAIL đỏ sẵn;
 * sau sửa (119 file gồm test này) 833 test/136 FAIL — đúng cùng
 * tập FAIL đối chiếu theo tên test, +11 test mới xanh, 0 FAIL
 * mới. Test này đỏ trước sửa 4/11, xanh sau sửa 11/11.
 *
 * Residual: trình đọc màn hình thật BLOCKED trong VM (không có
 * NVDA/JAWS/VoiceOver) — chỉ khóa cấu trúc vùng sống/tên truy
 * cập/focus bằng test source như các vòng trước, không giả lập
 * PASS nghe thật.
 */
const patient = readFileSync(join(process.cwd(), 'src/components/PatientSearch.tsx'), 'utf8');

describe('MRQC r66 S3 a11y — PatientSearch placeholder vào tên truy cập', () => {
  it('aria-label ô từ khóa bắt đầu bằng nhãn đang hiện và chứa placeholder', () => {
    expect(patient).toContain('placeholder="Tên / số nhập viện / số giường…"');
    expect(patient).toContain(
      'aria-label="Từ khóa tìm kiếm (Tên / số nhập viện / số giường…)"',
    );
  });

  it('nhãn nhìn thấy và thuộc tính ô từ khóa giữ nguyên', () => {
    expect(patient).toContain('Từ khóa tìm kiếm');
    expect(patient).toContain('name="srz"');
    expect(patient).toContain('enterKeyHint="search"');
  });
});

describe('MRQC r66 S3 a11y — PatientSearch dòng đếm thông báo lúc tải', () => {
  it('tải lần đầu và thử lại điền chữ vào vùng status luôn mounted', () => {
    expect(patient).toContain("'Đang thử lại tìm hồ sơ…'");
    expect(patient).toContain("'Đang tải danh sách hồ sơ…'");
    expect(patient).toMatch(/loading && error\s*\n\s*\? 'Đang thử lại tìm hồ sơ…'/);
    expect(patient).toMatch(/loading && loadedFilters === null\s*\n\s*\? 'Đang tải danh sách hồ sơ…'/);
  });

  it('thẻ dòng đếm và câu đếm/tải lại cũ giữ nguyên', () => {
    expect(patient).toContain(
      "<p ref={resultCountRef} tabIndex={-1} className={loadedFilters !== null && !error ? 'mt-4 break-words [overflow-wrap:anywhere] text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role=\"status\">",
    );
    expect(patient).toContain('Số hồ sơ trong dữ liệu trả về cho điều kiện đã tìm: {rows.length}');
    expect(patient).toContain("' — đang tải lại, danh sách bên dưới là của lần tìm trước'");
  });
});

describe('MRQC r66 S3 a11y — PatientSearch focus khi tải lại', () => {
  it('vùng đếm + bảng + hồ sơ đang chọn có div bọc ref, thẻ vùng kết quả cũ nguyên văn', () => {
    expect(patient).toContain('const resultAreaRef = useRef<HTMLDivElement | null>(null);');
    expect(patient).toContain('<div ref={resultAreaRef}>');
    expect(patient).toContain(
      '<div className="mt-4" data-testid="patient-search-result" aria-busy={loading}>',
    );
    // Div bọc mở trước dòng đếm và đóng sau khối hồ sơ đang chọn.
    expect(patient.indexOf('<div ref={resultAreaRef}>')).toBeLessThan(
      patient.indexOf('ref={resultCountRef}'),
    );
    expect(patient.indexOf('{selected && zyh ? (')).toBeGreaterThan(
      patient.indexOf('<div ref={resultAreaRef}>'),
    );
  });

  it('load(): focus trong vùng kết quả chuyển sang dòng đếm trước khi bật loading', () => {
    const load = patient.slice(
      patient.indexOf('const load = useCallback'),
      patient.indexOf('useEffect(() => {', patient.indexOf('const load = useCallback')),
    );
    expect(load).toContain('const active = document.activeElement;');
    expect(load).toContain(
      'if (active && resultAreaRef.current?.contains(active)) resultCountRef.current?.focus();',
    );
    expect(load.indexOf('resultCountRef.current?.focus()')).toBeLessThan(
      load.indexOf('setLoading(true)'),
    );
  });

  it('cơ chế vòng 26 giữ nguyên: thử lại thành công focus về dòng đếm', () => {
    expect(patient).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(patient).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
  });
});

describe('MRQC r66 S3 a11y — PatientSearch phần đúng khóa hồi quy', () => {
  it('khối lỗi luôn mounted, nút Thử lại ngoài alert và Label-in-Name khi bận', () => {
    expect(patient).toContain('<span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">');
    expect(patient).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tìm hồ sơ' : 'Thử lại tìm hồ sơ'}",
    );
    expect(patient).toContain("{loading ? 'Đang xử lý…' : 'Thử lại'}</button>");
    expect(patient).not.toMatch(/<button[^>]*\sdisabled=/);
  });

  it('lỗi khoảng ngày role=alert luôn mounted, hai ô ngày aria-invalid/describedby', () => {
    expect(patient).toContain(
      '<p id="mrqc-patient-date-range-error" role="alert" className={dateRangeInvalid ? \'text-sm text-red-700\' : \'sr-only\'}>',
    );
    expect(patient.match(/aria-describedby=\{dateRangeInvalid \? 'mrqc-patient-date-range-error' : undefined\}/g)).toHaveLength(2);
  });

  it('nút gửi Label-in-Name khi bận, form aria-busy, nút chọn hồ sơ aria-pressed', () => {
    expect(patient).toContain("aria-label={loading ? 'Đang xử lý… tìm hồ sơ' : 'Tìm hồ sơ'}");
    expect(patient).toContain('aria-busy={loading}');
    expect(patient).toContain('aria-pressed={selected === r}');
  });

  it('status hồ sơ thuộc lần tìm trước vẫn ngoài khối chọn, luôn mounted', () => {
    const statusAt = patient.indexOf(
      "<p className={selected && zyh && filtersChanged ? 'mt-4 text-sm text-amber-800' : 'sr-only'} role=\"status\">",
    );
    expect(statusAt).toBeGreaterThan(-1);
    expect(statusAt).toBeLessThan(patient.indexOf('{selected && zyh ? ('));
  });
});

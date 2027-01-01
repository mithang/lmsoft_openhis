import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 29 — S3 tiếp cận (a11y), nền eeaa9f809, phạm vi
 * TinNhanClient + NoticeGroups.
 *
 * Khuyết thật còn sót:
 * 1) Nút lọc trạng thái tin đã gửi xóa lỗi chung (setError(null))
 *    nhưng không xóa dấu trường sai (fieldError) — trường vẫn
 *    aria-invalid="true" và aria-describedby trỏ tới id
 *    "mrqc-tin-nhan-error" đã tháo khỏi DOM, trình đọc màn hình
 *    báo trường sai mà không có nội dung lỗi nào để đọc.
 * 2) Tải danh sách bác sĩ lặng lẽ: ô chọn không aria-busy, không
 *    vùng status — ô chọn trống lúc đang tải bị đọc/hiểu thành
 *    chưa có bác sĩ nào, tải xong lựa chọn hiện ra không được
 *    thông báo (nút Thử lại vòng 25 chỉ có trong khối lỗi).
 * 3) Lỗi tải danh sách bác sĩ không gắn aria-describedby vào ô
 *    chọn — Tab tới ô chọn trống chỉ nghe nhãn + bắt buộc, không
 *    nghe vì sao trống và đường nhập mã người nhận trực tiếp ở
 *    khối lỗi nằm dưới hai trường.
 * 4) Hai dòng đếm role="status" đổi chữ hai lần mỗi lần tải lại
 *    (thêm ghi chú đang tải rồi đổi số) mà không aria-busy, nên
 *    trình đọc màn hình có thể thông báo cả trạng thái trung
 *    gian lẫn kết quả cuối.
 * 5) Nút lọc trạng thái tên truy cập trần ("Tất cả", "Chưa
 *    gửi"…) — danh sách nút của trình đọc màn hình không biết
 *    lọc cái gì; nhóm lọc không aria-busy khi đang tải nên trạng
 *    thái đã đổi mà dữ liệu chưa về không được báo ở nhóm điều
 *    khiển.
 * 6) NoticeGroups: mô tả rỗng không nói tải lỗi sẽ hiện lỗi kèm
 *    nút thử lại như hai tab NoticeTabs — đọc mô tả rỗng không
 *    biết rỗng là thật hay do lỗi (ManageBrowse có ErrorState
 *    kèm Thử lại khi tải lỗi).
 *
 * Sửa tối thiểu: lọc trạng thái xóa fieldError cùng lỗi chung;
 * ô chọn bác sĩ thêm aria-busy khi đang tải và aria-describedby
 * gộp lỗi trường + lỗi tải danh sách (id riêng cho khối lỗi bác
 * sĩ); vùng role="status" luôn mounted dưới ô chọn, chữ hiện rõ
 * khi đang tải và sr-only khi đã tải (lỗi để trống vì đã có
 * role="alert"); hai dòng đếm thêm aria-busy khi đang tải lại
 * để chỉ thông báo kết quả cuối; nút lọc thêm aria-label kèm
 * ngữ cảnh (chứa nguyên chữ nhìn thấy, Label-in-Name) và nhóm
 * lọc thêm aria-busy, vẫn chuyển trạng thái được khi đang tải
 * (race guard seq giữ nguyên, không khóa nút lọc); mô tả rỗng
 * NoticeGroups thêm câu tải lỗi như NoticeTabs. Giữ nguyên
 * nghiệp vụ/payload/nhãn nhìn thấy/đích chạm 44px, mẫu 3 một
 * xanh #003087, tiếng Việt có dấu, không disabled thật.
 *
 * Residual: vùng cuộn ngang của AppTable và LoadingState chung
 * "Đang tải…" thuộc @his-next/ui-web (ngoài phạm vi) — bảng vẫn
 * chưa cuộn ngang bằng bàn phím được; đang thử lại hai danh
 * sách đã có status sr-only kèm ngữ cảnh trong khối lỗi bù cho
 * chữ chung của LoadingState. Dòng đếm vẫn ghi "danh sách bên
 * dưới là của lần tải trước" trong lúc AppTable thay bảng bằng
 * LoadingState (chuỗi bị khóa bởi dot1624, ngoài phạm vi vòng
 * này). Trình đọc màn
 * hình thật (NVDA/VoiceOver/Orca) BLOCKED trong VM — không
 * nhận đã kiểm; test chỉ khóa cấu trúc ARIA/focus/trạng thái.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const tinNhan = read('src/components/TinNhanClient.tsx');
const noticeGroups = read('src/components/NoticeGroups.tsx');

describe('MRQC r29 S3 a11y — lọc trạng thái không để aria-describedby treo', () => {
  it('onClick lọc xóa fieldError cùng lỗi chung/thông báo', () => {
    expect(tinNhan).toMatch(
      /setStatus\(s\.value\);\s*setMessage\(null\);\s*setError\(null\);[\s\S]{0,300}?setFieldError\(null\);\s*void loadSent\(s\.value\);/,
    );
  });

  it('nút lọc tên truy cập kèm ngữ cảnh, nhóm aria-busy, vẫn bấm được khi đang tải', () => {
    expect(tinNhan).toContain('aria-label={`Lọc tin đã gửi theo trạng thái: ${s.label}`}');
    expect(tinNhan).toContain('role="group" aria-label="Lọc trạng thái tin" aria-busy={loadingLists || undefined}');
    expect(tinNhan).toContain('aria-pressed={status === s.value}');
    expect(tinNhan).not.toMatch(/(?<!aria-)disabled=\{/);
  });
});

describe('MRQC r29 S3 a11y — tải danh sách bác sĩ có trạng thái nghe được', () => {
  it('ô chọn aria-busy khi đang tải, describedby gộp lỗi trường + lỗi tải bác sĩ', () => {
    expect(tinNhan).toContain('const [doctorsLoaded, setDoctorsLoaded] = useState(false);');
    expect(tinNhan).toContain('setDoctorsLoaded(true);');
    expect(tinNhan).toContain('setDoctorsLoaded(false);');
    expect(tinNhan).toMatch(
      /const zyysghDescribedBy =\s*\[fieldError === 'zyysgh' \? 'mrqc-tin-nhan-error' : null, doctorsError \? 'mrqc-tin-nhan-doctors-error' : null\]/,
    );
    expect(tinNhan).toContain('aria-describedby={zyysghDescribedBy} aria-busy={doctorsLoading || undefined}');
    expect(tinNhan).toContain('<span id="mrqc-tin-nhan-doctors-error" role="alert">');
  });

  it('vùng status luôn mounted: hiện rõ khi đang tải, sr-only khi đã tải, trống khi lỗi', () => {
    expect(tinNhan).toContain(
      "<p role=\"status\" className={doctorsLoading ? 'text-sm text-slate-600' : 'sr-only'}>",
    );
    expect(tinNhan).toContain(
      "{doctorsLoading ? 'Đang tải danh sách bác sĩ…' : doctorsLoaded ? 'Đã tải danh sách bác sĩ' : ''}",
    );
    expect(tinNhan).not.toMatch(/\{doctorsLoading \? \(\s*<p role="status"/);
  });

  it('regression: thử lại bác sĩ giữ focus/aria-disabled/aria-busy vòng 25', () => {
    expect(tinNhan).toContain('aria-label="Thử lại tải danh sách bác sĩ"');
    expect(tinNhan).toContain('onClick={() => { if (!doctorsLoading) void loadDoctors(true); }}');
    expect(tinNhan).toContain('if (fromRetry) requestAnimationFrame(() => doctorsSelectRef.current?.focus());');
  });
});

describe('MRQC r29 S3 a11y — dòng đếm chỉ thông báo kết quả cuối khi tải lại', () => {
  it('cả hai dòng đếm role="status" có aria-busy khi đang tải lại', () => {
    expect(tinNhan).toContain('ref={dclCountRef}');
    expect(tinNhan).toContain('ref={sentCountRef}');
    expect(tinNhan.match(/role="status" aria-busy=\{loadingLists \|\| undefined\}/g)).toHaveLength(2);
    expect(tinNhan).toContain('Số tin chờ xử lý trong dữ liệu trả về: {dcl.length}');
    expect(tinNhan).toContain('Số tin trong dữ liệu trả về cho trạng thái đã tải: {sent.length}');
  });

  it('regression: thử lại hai danh sách giữ nhãn ngữ cảnh + focus dòng đếm vòng 26', () => {
    expect(tinNhan).toContain('aria-label="Thử lại tải tin chờ xử lý"');
    expect(tinNhan).toContain('aria-label="Thử lại tải tin đã gửi"');
    // Đang thử lại được báo kèm ngữ cảnh từng phía (aria-busy
    // trên nút đang focus không thành lời, LoadingState chung).
    expect(tinNhan).toContain(
      '{loadingLists ? <span role="status" className="sr-only">Đang thử lại tải tin chờ xử lý…</span> : null}',
    );
    expect(tinNhan).toContain(
      '{loadingLists ? <span role="status" className="sr-only">Đang thử lại tải tin đã gửi…</span> : null}',
    );
    expect(tinNhan).toContain('requestAnimationFrame(() => dclCountRef.current?.focus())');
    expect(tinNhan).toContain('requestAnimationFrame(() => sentCountRef.current?.focus())');
  });
});

describe('MRQC r29 S3 a11y — NoticeGroups phân biệt rỗng thật với tải lỗi', () => {
  it('mô tả rỗng thêm câu lỗi kèm thử lại như NoticeTabs, giữ câu cũ + nhãn vòng 27', () => {
    expect(noticeGroups).toContain(
      'emptyDescription="Chưa có nhóm thông báo nào trong dữ liệu trả về cho tổ chức này. Nếu tải lỗi, trang hiện lỗi kèm nút thử lại thay vì danh sách trống."',
    );
    expect(noticeGroups).toContain('searchLabel="Tải lại danh sách nhóm thông báo"');
    expect(noticeGroups).toContain('clientSearchLabel="Tìm nhóm thông báo"');
    expect(noticeGroups).toContain('caption="Nhóm thông báo kiểm soát chất lượng"');
  });
});

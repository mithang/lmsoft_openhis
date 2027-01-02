import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 67 — S3 tiếp cận (a11y), nền 998447816, phạm vi
 * ManageBrowse + DonXinClient + test này (subset trong 4 file
 * được giao; BllxTree/PatientSearch rà lại thấy đúng sẵn sau
 * vòng 61/66 nên không chạm); không chạm file S2, không đổi
 * endpoint/payload/logic tải/lọc/phê duyệt, chữ nhìn thấy giữ
 * nguyên, tiếng Việt đủ dấu, mẫu 3. Ma trận 47/47, review 67/100.
 *
 * Khiếm khuyết thật còn sót (rà vùng status/alert luôn mounted,
 * Label-in-Name nút Thử lại khi bận, focus khi tải lại,
 * aria-describedby — phần đúng khóa hồi quy bên dưới; mẫu cứu
 * focus + chữ đang tải trong vùng status là PatientSearch
 * vòng 66, hai component này chưa được áp):
 * (1) ManageBrowse: tải lại (fetchRows) đặt selected=null và
 *     thay bảng + phân trang bằng LoadingState, khối chi tiết
 *     tháo theo — focus đang ở nút Xem/Trang trước/Trang sau/
 *     Đóng/link chi tiết (kích hoạt Tìm bằng trình đọc màn
 *     hình/giọng nói, hoặc chuột không đưa focus vào nút gửi)
 *     rơi về body suốt lúc chờ lẫn sau khi tải xong. Lọc
 *     client-side (ô tìm/select lọc) cũng đóng chi tiết và thu
 *     hẹp bảng nên nút đang focus trong vùng kết quả bị tháo
 *     tương tự. Sửa: bọc vùng kết quả + chi tiết trong một div
 *     ref không lớp (thẻ cũ nguyên văn, không đổi bố cục);
 *     rescueResultFocus() chuyển focus đang trong vùng này
 *     sang dòng đếm role="status" luôn mounted (tabIndex -1)
 *     trước khi bật loading/áp lọc — trừ nút Thử lại (cơ chế
 *     vòng 33 giữ nguyên), focus ở biểu mẫu/ô lọc/nút gửi
 *     không bị cướp.
 * (2) DonXinClient: đổi tab lọc/phê duyệt xong gọi load() thay
 *     toàn bộ dòng bảng — focus đang ở ô kiểm chọn đơn (kích
 *     hoạt tab/nút phê duyệt bằng giọng nói/trình đọc màn hình)
 *     bị tháo khỏi DOM, rơi về body. Sửa như (1): div bọc ref
 *     quanh khung bảng (thẻ khung cũ nguyên văn), load() cứu
 *     focus trong bảng sang dòng đếm status trước setLoading;
 *     focus ở tab/nút phê duyệt/nút Thử lại không bị cướp, cơ
 *     chế vòng 26 (thử lại thành công về dòng đếm) và focus
 *     thông báo sau phê duyệt giữ nguyên.
 * (3) DonXinClient: dòng đếm role="status" luôn mounted
 *     (vòng 42) nhưng trống suốt lúc tải lần đầu và lúc thử
 *     lại sau lỗi tải danh sách (loadedStatus null/loadError)
 *     — trình đọc màn hình không nghe đang tải/thử lại, chỉ
 *     nghe kết quả cuối hoặc lỗi. Vùng status chi tiết hạng
 *     mục cũng trống suốt lúc thử lại (chỉ có chữ tải lần
 *     đầu). Sửa: điền "Đang tải danh sách đơn xin…" / "Đang
 *     thử lại tải danh sách đơn xin…" / "Đang thử lại tải chi
 *     tiết hạng mục kiểm soát…" vào chính các vùng status đã
 *     mounted (sr-only ở các trạng thái đó, chữ nhìn thấy
 *     không đổi); câu đếm/tải lại cũ giữ nguyên.
 *
 * Đã rà, đúng sẵn, không sửa: BllxTree (status/alert luôn
 * mounted, Thử lại Label-in-Name, cứu focus vòng 61,
 * aria-describedby gợi ý mở/thu), PatientSearch (vòng 66),
 * nút Thử lại hai component này Label-in-Name khi bận + ngoài
 * vùng alert + aria-disabled/aria-busy, nút phê duyệt
 * aria-describedby gợi ý lý do khóa (vòng 60), phân trang
 * ManageBrowse aria-disabled + status số trang (vòng 10/48).
 *
 * Assertion cũ parent cần cập nhật khi merge: mrqc-r42-s3 ghim
 * nguyên văn biểu thức con của hai vùng status DonXinClient
 * (dòng đếm danh sách + status chi tiết hạng mục) — vòng này
 * thêm nhánh chữ đang tải/thử lại phía trước, nhánh cũ giữ
 * nguyên văn phía sau; cập nhật 2 assertion đó theo biểu thức
 * mới. Ngoài ra không assertion cũ nào khác bị chạm (div bọc
 * không lớp giữ nguyên thẻ vùng kết quả/khung bảng).
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test
 * nhắc ManageBrowse/DonXinClient, 197 file): nền (git archive
 * 998447816 thư mục nextjs ra thư mục tạm, không stash)
 * 1266 test/177 FAIL đỏ sẵn; sau sửa cùng tập file 1266
 * test/178 FAIL — đúng 1 FAIL mới là test r42 nêu trên (2
 * assertion ghim biểu thức cũ trong cùng một test), 0 FAIL
 * nào hết, đối chiếu theo tên test. Test này đỏ trước sửa
 * 8/10, xanh sau sửa 10/10.
 *
 * Residual: trình đọc màn hình thật BLOCKED trong VM (không có
 * NVDA/JAWS/VoiceOver) — chỉ khóa cấu trúc vùng sống/tên truy
 * cập/focus bằng test source như các vòng trước, không giả lập
 * PASS nghe thật.
 */
const manage = readFileSync(join(process.cwd(), 'src/components/ManageBrowse.tsx'), 'utf8');
const donXin = readFileSync(join(process.cwd(), 'src/components/DonXinClient.tsx'), 'utf8');

describe('MRQC r67 S3 a11y — ManageBrowse cứu focus khi tải lại/lọc', () => {
  it('vùng kết quả + chi tiết có div bọc ref, thẻ vùng kết quả cũ nguyên văn', () => {
    expect(manage).toContain('const resultAreaRef = useRef<HTMLDivElement | null>(null);');
    expect(manage).toContain('<div ref={resultAreaRef}>');
    expect(manage).toContain(
      '<div className="mt-4 min-w-0 max-w-full" data-testid="manage-browse-result">',
    );
    expect(manage.indexOf('<div ref={resultAreaRef}>')).toBeLessThan(
      manage.indexOf('data-testid="manage-browse-result"'),
    );
    expect(manage.indexOf('data-testid="manage-detail"')).toBeGreaterThan(
      manage.indexOf('<div ref={resultAreaRef}>'),
    );
  });

  it('rescueResultFocus: focus trong vùng kết quả (trừ Thử lại) về dòng đếm', () => {
    expect(manage).toContain('const rescueResultFocus = useCallback(() => {');
    expect(manage).toContain('const active = document.activeElement;');
    expect(manage).toContain('active !== loadRetryRef.current');
    expect(manage).toContain('resultAreaRef.current?.contains(active)');
    expect(manage).toContain('resultCountRef.current?.focus();');
  });

  it('fetchRows cứu focus trước khi bật loading, cơ chế vòng 33 giữ nguyên', () => {
    const fetchRows = manage.slice(
      manage.indexOf('const fetchRows = useCallback'),
      manage.indexOf('useEffect(() => {', manage.indexOf('const fetchRows = useCallback')),
    );
    expect(fetchRows).toContain('rescueResultFocus();');
    expect(fetchRows.indexOf('rescueResultFocus();')).toBeLessThan(
      fetchRows.indexOf('setLoading(true)'),
    );
    expect(fetchRows).toContain('if (document.activeElement === loadRetryRef.current)');
    expect(fetchRows).toContain('requestAnimationFrame(() => resultCountRef.current?.focus());');
  });

  it('lọc client-side cứu focus trước khi áp từ khóa/giá trị lọc', () => {
    expect(manage).toContain('rescueResultFocus();\n                  setClientQuery(e.target.value);');
    expect(manage).toContain(
      'rescueResultFocus();\n                  setClientFilterValue(e.target.value);',
    );
  });
});

describe('MRQC r67 S3 a11y — DonXinClient cứu focus khi tải lại', () => {
  it('khung bảng có div bọc ref, thẻ khung cũ nguyên văn', () => {
    expect(donXin).toContain('const resultAreaRef = useRef<HTMLDivElement | null>(null);');
    expect(donXin).toContain('<div ref={resultAreaRef}>');
    expect(donXin).toContain('<div className="mt-4 min-w-0 overflow-x-auto">');
    expect(donXin.indexOf('<div ref={resultAreaRef}>')).toBeLessThan(
      donXin.indexOf('<div className="mt-4 min-w-0 overflow-x-auto">'),
    );
  });

  it('load(): focus trong bảng chuyển sang dòng đếm trước khi bật loading', () => {
    const load = donXin.slice(
      donXin.indexOf('const load = useCallback'),
      donXin.indexOf('useEffect(() => {', donXin.indexOf('const load = useCallback')),
    );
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
});

describe('MRQC r67 S3 a11y — DonXinClient vùng status thông báo lúc tải', () => {
  it('dòng đếm điền chữ tải lần đầu/thử lại vào vùng status luôn mounted', () => {
    expect(donXin).toMatch(/loading && loadError\s*\n\s*\? 'Đang thử lại tải danh sách đơn xin…'/);
    expect(donXin).toMatch(
      /loading && loadedStatus === null\s*\n\s*\? 'Đang tải danh sách đơn xin…'/,
    );
    expect(donXin).toContain('Số đơn xin trong dữ liệu trả về: {rows.length}');
    expect(donXin).toContain("' — đang tải lại, danh sách bên dưới là của lần tải trước'");
  });

  it('status chi tiết hạng mục điền chữ thử lại, chữ tải lần đầu giữ nguyên', () => {
    expect(donXin).toMatch(
      /itemDetailsLoading && itemDetailsError\s*\n\s*\? 'Đang thử lại tải chi tiết hạng mục kiểm soát…'/,
    );
    expect(donXin).toContain(
      "'Đang tải chi tiết hạng mục kiểm soát (itemDetails) từ máy chủ…'",
    );
  });
});

describe('MRQC r67 S3 a11y — phần đúng khóa hồi quy', () => {
  it('nút Thử lại hai component Label-in-Name khi bận, ngoài vùng alert', () => {
    expect(manage).toContain(
      'aria-label={loading ? `Đang xử lý… thử lại tải ${caption}` : `Thử lại tải ${caption}`}',
    );
    expect(donXin).toContain(
      "aria-label={loading ? 'Đang xử lý… thử lại tải danh sách đơn xin' : 'Thử lại tải danh sách đơn xin'}",
    );
    expect(donXin).toContain(
      "aria-label={itemDetailsLoading ? 'Đang xử lý… thử lại tải chi tiết hạng mục kiểm soát' : 'Thử lại tải chi tiết hạng mục kiểm soát'}",
    );
    expect(manage).not.toMatch(/<button[^>]*\sdisabled=/);
    expect(donXin).not.toMatch(/<button[^>]*\sdisabled=/);
  });

  it('nút phê duyệt aria-describedby gợi ý, phân trang aria-disabled + status số trang', () => {
    expect(donXin).toContain('aria-describedby="mrqc-don-xin-approve-hint"');
    expect(donXin).toContain('id="mrqc-don-xin-approve-hint"');
    expect(manage).toContain('aria-disabled={effectivePage <= 1 || undefined}');
    expect(manage).toContain('aria-disabled={effectivePage >= totalPages || undefined}');
    expect(manage).toContain('<span role="status" className="text-sm text-slate-700">');
  });
});

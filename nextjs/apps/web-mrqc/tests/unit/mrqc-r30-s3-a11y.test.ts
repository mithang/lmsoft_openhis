import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 30 — S3 tiếp cận (a11y), nền 805bad342, phạm vi
 * TinNhanClient + NoticeGroups + SsoAdminGrids + ToanVanHoSo.
 *
 * Khuyết thật còn sót:
 * 1) TinNhanClient: ô nhập mã người nhận trực tiếp và ô chọn bác
 *    sĩ cùng giữ một giá trị zyysgh, nhưng mã nhập tay không
 *    trùng lựa chọn nào thì ô chọn (required) hiện trống — trình
 *    đọc màn hình báo chưa chọn người nhận dù đã nhập mã, người
 *    dùng không chắc mã đã được nhận. Ô nhập trực tiếp cũng
 *    chưa có id, chưa được mô tả bởi lỗi tải danh sách bác sĩ
 *    (vòng 29 mới gắn vào ô chọn) và nhãn chưa nói bắt buộc khi
 *    chưa chọn; kiểm tra trống khi danh sách bác sĩ tải lỗi lại
 *    chuyển focus tới ô chọn chỉ có lựa chọn trống (ngõ cụt)
 *    thay vì ô nhập trực tiếp là đường duy nhất dùng được.
 * 2) SsoAdminGrids: dòng đếm role="status" đổi chữ hai lần mỗi
 *    lần tải lại (thêm ghi chú đang tải rồi đổi số/trang) mà
 *    không aria-busy — cùng khuyết vòng 29 đã sửa ở hai dòng đếm
 *    TinNhanClient, ở đây còn sót nên trình đọc màn hình có thể
 *    thông báo cả trạng thái trung gian lẫn kết quả cuối.
 * 3) ToanVanHoSo (residual vòng 28): nút "In hồ sơ" vẫn bấm
 *    được khi đang tải/lỗi/chưa có dữ liệu — in ra trang chưa có
 *    toàn văn (hoặc toàn văn cũ khi đang tải hồ sơ khác) mà tên
 *    truy cập vẫn hứa "In hồ sơ — toàn văn"; nút cũng chưa khai
 *    min-w 44px như đích chạm anh em.
 * 4) NoticeGroups đã rà lại: nhãn tải lại/tìm/caption/mô tả rỗng
 *    vòng 27+29 giữ nguyên, không khuyết mới trong phạm vi file
 *    này (landmark biểu mẫu của ManageBrowse thuộc file ngoài
 *    phạm vi) — chỉ khóa hồi quy.
 *
 * Sửa tối thiểu: mã nhập trực tiếp không trùng lựa chọn bác sĩ
 * thành một lựa chọn hiện rõ trong ô chọn ("Mã đã nhập trực
 * tiếp: …", giá trị nguyên văn để ô chọn khớp), mã trùng bác sĩ
 * thật thì lựa chọn thật thắng; ô nhập trực tiếp thêm id +
 * aria-describedby gộp lỗi trường/lỗi tải bác sĩ như ô chọn +
 * chữ sr-only bắt buộc khi chưa chọn + autoComplete off; kiểm
 * tra trống khi lỗi tải bác sĩ chuyển focus tới ô nhập trực
 * tiếp; dòng đếm SsoAdminGrids thêm aria-busy khi đang tải lại;
 * nút In hồ sơ aria-disabled + chặn handler + mờ/con trỏ cấm
 * khi đang tải/lỗi/chưa có dữ liệu, min-w-[44px], giữ focus
 * (không disabled thật) và nguyên tên truy cập Label-in-Name.
 * Giữ nguyên nghiệp vụ/payload/nhãn nhìn thấy/đích chạm 44px,
 * mẫu 3 một xanh #003087, tiếng Việt có dấu.
 *
 * Residual: nút Thử lại trong ErrorState và vùng cuộn ngang của
 * AppTable thuộc @his-next/ui-web (ngoài phạm vi) — tên chung
 * "Thử lại" chưa aria-disabled/aria-busy, bảng chưa cuộn ngang
 * bằng bàn phím được. Trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca) BLOCKED trong VM — không nhận đã kiểm;
 * test chỉ khóa cấu trúc ARIA/focus/trạng thái.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const tinNhan = read('src/components/TinNhanClient.tsx');
const noticeGroups = read('src/components/NoticeGroups.tsx');
const ssoGrids = read('src/components/SsoAdminGrids.tsx');
const toanVan = read('src/components/ToanVanHoSo.tsx');

describe('MRQC r30 S3 a11y — mã người nhận nhập trực tiếp hiện rõ trong ô chọn', () => {
  it('lựa chọn bác sĩ tính một lần, mã lạ thành lựa chọn "Mã đã nhập trực tiếp"', () => {
    expect(tinNhan).toContain('const doctorOptions = dedupeDropdownOptions(');
    expect(tinNhan).toContain(
      "const showDirectCodeOption = zyysgh.trim() !== '' && !doctorOptions.some((o) => o.value === zyysgh);",
    );
    expect(tinNhan).toContain('{showDirectCodeOption ? (');
    expect(tinNhan).toContain('<option value={zyysgh}>Mã đã nhập trực tiếp: {zyysgh.trim()}</option>');
    expect(tinNhan).toContain('{doctorOptions.map((o) => (');
  });

  it('ô nhập trực tiếp có id, describedby gộp lỗi, sr-only bắt buộc, autoComplete off', () => {
    expect(tinNhan).toContain('Hoặc nhập mã người nhận trực tiếp');
    expect(tinNhan).toContain(
      '<span className="sr-only"> (bắt buộc nếu chưa chọn bác sĩ ở trên)</span>',
    );
    expect(tinNhan).toContain(
      '<input id="mrqc-tin-nhan-zyysgh-direct" autoComplete="off" value={zyysgh}',
    );
    // Cả ô chọn và ô nhập trực tiếp cùng describedby gộp vòng 29.
    expect(tinNhan.match(/aria-describedby=\{zyysghDescribedBy\}/g)).toHaveLength(2);
  });

  it('kiểm tra trống khi lỗi tải bác sĩ chuyển focus tới ô nhập trực tiếp', () => {
    expect(tinNhan).toContain(
      "if (doctorsError) document.getElementById('mrqc-tin-nhan-zyysgh-direct')?.focus(); else document.getElementById('mrqc-tin-nhan-zyysgh')?.focus();",
    );
    expect(tinNhan).toContain("setError('Vui lòng chọn Người nhận — bác sĩ điều trị')");
  });

  it('regression: ô chọn/Thử lại/lọc trạng thái/44px vòng 25+26+29 giữ nguyên', () => {
    expect(tinNhan).toContain('id="mrqc-tin-nhan-zyysgh"');
    expect(tinNhan).toContain('aria-describedby={zyysghDescribedBy} aria-busy={doctorsLoading || undefined}');
    expect(tinNhan).toContain('aria-label="Thử lại tải danh sách bác sĩ"');
    expect(tinNhan).toContain('aria-label={`Lọc tin đã gửi theo trạng thái: ${s.label}`}');
    expect(tinNhan).toContain("min-h-[44px] w-full min-w-0 max-w-full");
    expect(tinNhan).not.toMatch(/(?<!aria-)disabled=\{/);
  });
});

describe('MRQC r30 S3 a11y — dòng đếm lưới SSO chỉ thông báo kết quả cuối', () => {
  it('dòng đếm role="status" có aria-busy khi đang tải lại', () => {
    expect(ssoGrids).toContain(
      'aria-busy={loading || undefined} role="status" data-testid={`${testId}-count`}',
    );
    expect(ssoGrids).toContain('Tổng số: {grid.records} dòng · trang {grid.page}/{Math.max(1, grid.total)}');
  });

  it('regression: tìm kiếm/phân trang Label-in-Name + 44px + không disabled thật', () => {
    expect(ssoGrids).toContain('aria-label={`Tìm kiếm ${gridLabel}`}');
    expect(ssoGrids).toContain('`Trang trước ${gridLabel}, tới trang ${page - 1}`');
    expect(ssoGrids).toContain('`Trang sau ${gridLabel}, tới trang ${page + 1}`');
    expect(ssoGrids).toContain('min-h-[44px] min-w-[44px]');
    expect(ssoGrids).not.toMatch(/(?<!aria-)disabled=\{/);
  });
});

describe('MRQC r30 S3 a11y — nút In hồ sơ khóa khi chưa có toàn văn', () => {
  it('đang tải/lỗi/chưa có dữ liệu: aria-disabled + chặn handler + mờ, giữ focus', () => {
    expect(toanVan).toContain('const printUnavailable = loading || Boolean(error) || !data;');
    expect(toanVan).toContain('aria-disabled={printUnavailable || undefined}');
    expect(toanVan).toContain('onClick={() => { if (!printUnavailable) window.print(); }}');
    expect(toanVan).toContain("${printUnavailable ? ' cursor-not-allowed opacity-50' : ''}");
    expect(toanVan).not.toMatch(/(?<!aria-)disabled=\{/);
  });

  it('regression: tên truy cập Label-in-Name, đích chạm 44px cả hai chiều, print:hidden', () => {
    expect(toanVan).toContain(
      "aria-label={`In hồ sơ — toàn văn${data?.meta.blmc ? ` ${data.meta.blmc}` : ''}`}",
    );
    expect(toanVan).toContain('min-h-[44px] min-w-[44px]');
    expect(toanVan).toContain('print:hidden');
    expect(toanVan).toContain('aria-labelledby="toan-van-heading"');
  });
});

describe('MRQC r30 S3 a11y — NoticeGroups hồi quy nhãn vòng 27+29', () => {
  it('nhãn tải lại/tìm/caption/mô tả rỗng/trường tìm giữ nguyên', () => {
    expect(noticeGroups).toContain('searchLabel="Tải lại danh sách nhóm thông báo"');
    expect(noticeGroups).toContain('clientSearchLabel="Tìm nhóm thông báo"');
    expect(noticeGroups).toContain("clientSearchFields={['GroupTag', 'GroupName', 'GroupDesc']}");
    expect(noticeGroups).toContain('caption="Nhóm thông báo kiểm soát chất lượng"');
    expect(noticeGroups).toContain(
      'emptyDescription="Chưa có nhóm thông báo nào trong dữ liệu trả về cho tổ chức này. Nếu tải lỗi, trang hiện lỗi kèm nút thử lại thay vì danh sách trống."',
    );
  });
});

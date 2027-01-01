import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 31 — S3 tiếp cận (a11y), nền 708745511, ma trận
 * 47/47, review 31/100, phạm vi TinNhanClient + NoticeGroups +
 * NoticeTabs + UnreadNoticeBadge.
 *
 * Khuyết thật còn sót: vùng sống của TinNhanClient chỉ mount
 * khi đã có nội dung — lỗi biểu mẫu (role="alert"), thông báo
 * gửi thành công (role="status") và hai dòng đếm tin chờ xử
 * lý/tin đã gửi (role="status") đều chèn vào DOM kèm sẵn chữ.
 * Vùng sống polite chèn kèm nội dung không được thông báo tin
 * cậy (vùng phải hiện diện trước khi chữ đổi, như vùng trạng
 * thái bác sĩ vòng 29 đã sửa): gửi tin thành công focus vẫn ở
 * nút gửi mà kết quả có thể lặng lẽ, lọc trạng thái từ trạng
 * thái lỗi sang thành công thì dòng đếm mới chèn kèm số cũng
 * có thể không được đọc, người dùng không biết đã có bao nhiêu
 * tin. Lỗi biểu mẫu cũng vậy khi gửi thất bại phía máy chủ
 * (focus ở nút gửi, không chuyển tới trường nào).
 *
 * Sửa tối thiểu: bốn vùng sống luôn mounted, trống thì sr-only
 * không chiếm chỗ nhìn thấy, có nội dung mới hiện hộp/dòng đếm
 * như cũ; chữ chỉ đổi trong vùng đã hiện diện. Dòng đếm trống
 * khi chưa tải xong hoặc đang lỗi (không hiện số cũ), vẫn
 * aria-busy khi đang tải lại và vẫn là đích focus khi thử lại
 * thành công (vòng 26). Giữ nguyên nghiệp vụ/payload/nhãn
 * nhìn thấy/đích chạm 44px, mẫu 3 một xanh #003087, tiếng Việt
 * có dấu, không disabled thật.
 *
 * NoticeGroups/NoticeTabs/UnreadNoticeBadge đã rà lại: nhãn
 * tab + tabpanel, nhãn tìm/tải lại/caption/mô tả rỗng và chữ
 * sr-only số tin chưa đọc giữ nguyên, không khuyết mới trong
 * phạm vi ba file này — chỉ khóa hồi quy. Residual: nút Thử
 * lại trong ErrorState và vùng cuộn ngang của AppTable thuộc
 * @his-next/ui-web (ngoài phạm vi); thử lại danh sách bác sĩ
 * thành công vẫn chuyển focus tới ô chọn kể cả khi người dùng
 * đã chuyển focus đi nơi khác trong lúc tải (chuỗi này bị khóa
 * bởi test vòng 25+29 ngoài phạm vi, cần vòng được sửa test cũ
 * mới đổi được như mẫu kiểm tra activeElement vòng 26). Trình
 * đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong VM —
 * không nhận đã kiểm, không giả PASS; test chỉ khóa cấu trúc
 * ARIA/focus/trạng thái.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const tinNhan = read('src/components/TinNhanClient.tsx');
const noticeGroups = read('src/components/NoticeGroups.tsx');
const noticeTabs = read('src/components/NoticeTabs.tsx');
const unreadBadge = read('src/components/UnreadNoticeBadge.tsx');

describe('MRQC r31 S3 a11y — vùng sống lỗi/thành công luôn hiện diện trước khi có chữ', () => {
  it('lỗi biểu mẫu: p role="alert" luôn mounted, trống sr-only, có lỗi mới hiện hộp đỏ', () => {
    expect(tinNhan).toContain(
      "<p id=\"mrqc-tin-nhan-error\" className={error ? 'mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'} role=\"alert\">",
    );
    expect(tinNhan).toContain('{error ?? \'\'}');
    expect(tinNhan).not.toMatch(/\{error \? \(\s*<p id="mrqc-tin-nhan-error"/);
  });

  it('gửi thành công: p role="status" luôn mounted, trống sr-only, có tin mới hiện hộp', () => {
    expect(tinNhan).toContain(
      "<p className={message ? 'mt-4 rounded-md border border-[#003087] bg-white px-3 py-2 text-sm text-slate-800' : 'sr-only'} role=\"status\">",
    );
    expect(tinNhan).toContain("{message ?? ''}");
    expect(tinNhan).not.toMatch(/\{message \? \(\s*<p className="mt-4 rounded-md border/);
  });

  it('regression: describedby lỗi trường + chữ thành công + không disabled thật giữ nguyên', () => {
    expect(tinNhan).toContain("aria-describedby={fieldError === f.name ? 'mrqc-tin-nhan-error' : undefined}");
    expect(tinNhan).toContain("'Gửi tin nhắn kiểm soát chất lượng thành công'");
    expect(tinNhan).not.toMatch(/(?<!aria-)disabled=\{/);
  });
});

describe('MRQC r31 S3 a11y — hai dòng đếm luôn mounted, chỉ đổi chữ khi tải xong', () => {
  it('đếm tin chờ xử lý: luôn mounted, trống khi lỗi/chưa tải, hiện khi đã tải', () => {
    expect(tinNhan).toContain(
      "ref={dclCountRef} tabIndex={-1} className={dclLoaded && !dclError ? 'mt-2 text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role=\"status\" aria-busy={loadingLists || undefined}",
    );
    expect(tinNhan).toContain('Số tin chờ xử lý trong dữ liệu trả về: {dcl.length}');
    expect(tinNhan).not.toMatch(/\) : dclLoaded \? \(\s*<p ref=\{dclCountRef\}/);
  });

  it('đếm tin đã gửi: luôn mounted, trống khi lỗi/chưa tải, hiện khi đã tải', () => {
    expect(tinNhan).toContain(
      "ref={sentCountRef} tabIndex={-1} className={loadedStatus !== null && !sentError ? 'mt-2 text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]' : 'sr-only'} role=\"status\" aria-busy={loadingLists || undefined}",
    );
    expect(tinNhan).toContain('Số tin trong dữ liệu trả về cho trạng thái đã tải: {sent.length}');
    expect(tinNhan).not.toMatch(/\) : loadedStatus !== null \? \(\s*<p ref=\{sentCountRef\}/);
  });

  it('regression: thử lại thành công vẫn chuyển focus tới dòng đếm, nhãn thử lại giữ nguyên', () => {
    expect(tinNhan).toContain('requestAnimationFrame(() => dclCountRef.current?.focus())');
    expect(tinNhan).toContain('requestAnimationFrame(() => sentCountRef.current?.focus())');
    expect(tinNhan).toContain('aria-label="Thử lại tải tin chờ xử lý"');
    expect(tinNhan).toContain('aria-label="Thử lại tải tin đã gửi"');
    expect(tinNhan.match(/role="status" aria-busy=\{loadingLists \|\| undefined\}/g)).toHaveLength(2);
  });
});

describe('MRQC r31 S3 a11y — NoticeTabs/NoticeGroups/UnreadNoticeBadge hồi quy', () => {
  it('tab: tablist có nhãn, tab chọn mới aria-controls, panel gắn nhãn tab, phím mũi tên/Home/End', () => {
    expect(noticeTabs).toContain('role="tablist" aria-label="Thông báo chưa đọc / chờ xử lý"');
    expect(noticeTabs).toContain("aria-controls={tab === 'chua-doc' ? 'notice-panel-chua-doc' : undefined}");
    expect(noticeTabs).toContain('role="tabpanel" id="notice-panel-chua-doc" aria-labelledby="notice-tab-chua-doc" tabIndex={0}');
    expect(noticeTabs).toContain("e.key === 'ArrowRight'");
    expect(noticeTabs).toContain("e.key === 'Home'");
    expect(noticeTabs).toContain("e.key === 'End'");
    expect(noticeTabs).not.toMatch(/(?<!aria-)disabled=\{/);
  });

  it('nhóm thông báo: nhãn tải lại/tìm/caption/mô tả rỗng giữ nguyên', () => {
    expect(noticeGroups).toContain('searchLabel="Tải lại danh sách nhóm thông báo"');
    expect(noticeGroups).toContain('clientSearchLabel="Tìm nhóm thông báo"');
    expect(noticeGroups).toContain('caption="Nhóm thông báo kiểm soát chất lượng"');
    expect(noticeGroups).toContain(
      'emptyDescription="Chưa có nhóm thông báo nào trong dữ liệu trả về cho tổ chức này. Nếu tải lỗi, trang hiện lỗi kèm nút thử lại thay vì danh sách trống."',
    );
  });

  it('badge chưa đọc: chữ sr-only là tên truy cập, số trong ngoặc chỉ trang trí', () => {
    expect(unreadBadge).toContain('<span className="sr-only">{count} tin chưa đọc</span>');
    expect(unreadBadge).toContain('aria-hidden="true"');
    expect(unreadBadge).toContain('({count})');
    expect(unreadBadge).not.toContain('role="status"');
  });
});

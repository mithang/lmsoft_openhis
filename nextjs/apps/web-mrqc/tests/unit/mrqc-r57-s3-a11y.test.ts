import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 57 — S3 tiếp cận (a11y), nền V2.2 6b67fe63b, phạm vi
 * duy nhất NoticeGroups/NoticeTabs/UnreadNoticeBadge + test này;
 * không chạm HO71/Shell.tsx/globals.css/component khác, không
 * đổi endpoint/payload/logic nghiệp vụ, chữ nhìn thấy giữ nguyên
 * (chỉ thêm chữ sr-only khi trước đây trống/im lặng), tiếng
 * Việt đủ dấu.
 *
 * Khiếm khuyết thật còn sót (đã rà vùng sống luôn mounted,
 * Label-in-Name khi bận, focus khi thử lại/tải, aria-busy/
 * status, fallback tên rỗng — phần đúng khóa hồi quy bên dưới;
 * ManageBrowse đã lo aria-busy/status/thử lại/fallback tên dòng
 * rỗng ở vòng 33/48/55, wrapper chỉ truyền caption/nhãn):
 * (1) NoticeTabs: panel tab cũ tháo khỏi DOM khi chuyển tab.
 *     Kích hoạt tab kia bằng trình đọc màn hình/giọng nói (hoặc
 *     chuột trên trình duyệt không đưa focus vào nút khi bấm)
 *     trong lúc focus đang ở ô tìm kiếm/nút Xem/nút Thử lại/
 *     chính tabpanel của panel cũ thì phần tử đang giữ focus bị
 *     tháo và focus rơi về body — người dùng mất vị trí, phải
 *     Tab lại từ đầu trang. Sửa: ghi nhận focus đang nằm trong
 *     vùng NoticeTabs nhưng không phải nút tab trước khi chuyển,
 *     sau khi vẽ xong đưa focus về nút tab vừa chọn; focus ở
 *     ngoài vùng (kích hoạt từ xa) hoặc đang ở nút tab thì không
 *     cướp focus, vùng status r45 vẫn thông báo tab đang xem.
 * (2) UnreadNoticeBadge: tải lỗi (lần đầu hoặc tải lại theo
 *     focus) xóa số cũ và để vùng sống trống — trình đọc màn
 *     hình im lặng, tên truy cập nút nhóm mất số tin chưa đọc
 *     không phân biệt được với "không có tin" (WCAG 4.1.3).
 *     Thêm chữ sr-only "Không tải được số tin chưa đọc" vào
 *     đúng vùng sống luôn mounted r52 khi tải lỗi; viên thuốc
 *     nhìn thấy vẫn ẩn khi không có số như cũ, tên truy cập vẫn
 *     bắt đầu bằng nhãn nhìn thấy của nút nhóm (Label-in-Name).
 * (3) UnreadNoticeBadge: vùng sống r52 thông báo cả lần tải đầu
 *     — badge nằm trong Shell nên mỗi lần chuyển trang trình
 *     đọc màn hình lại đọc "n tin chưa đọc" chen vào tiêu đề
 *     trang dù số không đổi và người dùng không thao tác gì.
 *     Chỉ bật aria-live sau khi lần tải đầu đã ổn định (chữ lần
 *     đầu vẫn nằm trong tên truy cập nút nhóm để đọc khi tới
 *     nút); số đổi/lỗi ở các lần tải lại sau đó vẫn thông báo.
 *
 * Assertion cũ parent cần cập nhật khi merge (không tự sửa test
 * cũ): mrqc-r52-s3-a11y khóa nguyên văn span sr-only
 * aria-live="polite" với chữ điều kiện count null -> '' — nay
 * aria-live bật sau lần tải đầu và chữ có thêm nhánh lỗi tải
 * (xem (2)/(3)); tính chất vùng sống luôn mounted/aria-atomic/
 * viên thuốc chỉ hiện khi có số giữ nguyên.
 *
 * Đo regression họ liên quan (mọi mrqc-r*-s3-a11y + mọi test
 * nhắc NoticeGroups/NoticeTabs/UnreadNoticeBadge, 96 file):
 * nền 647 test/98 FAIL -> sau sửa kèm file này 655 test/99
 * FAIL = 98 nền + đúng 1 assertion cũ r52 nêu trên, không FAIL
 * nào khác, không FAIL nền nào tự hết; file này 8/8 xanh (4
 * test khóa khiếm khuyết đỏ trước khi sửa).
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — residual, không khẳng định đã kiểm bằng screen reader,
 * không giả PASS; test chỉ khóa cấu trúc ARIA/focus trong mã.
 * Residual thêm: bật aria-live sau lần tải đầu dựa vào việc
 * trình đọc không thông báo nội dung có sẵn khi thuộc tính đổi
 * (cần kiểm chứng bằng screen reader thật); NoticeRange của
 * NoticeGroups vẫn hiện mã thô vì chưa có tài liệu enum (không
 * bịa nhãn); hai dòng cùng tiêu đề rỗng trong NoticeTabs vẫn
 * trùng tên nút Xem "(không rõ thông tin dòng)" vì dữ liệu
 * không còn trường phân biệt hiển thị được ngoài mã nội bộ.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const groups = read('src/components/NoticeGroups.tsx');
const tabs = read('src/components/NoticeTabs.tsx');
const badge = read('src/components/UnreadNoticeBadge.tsx');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('MRQC r57 S3 a11y — NoticeTabs focus không rơi về body khi chuyển tab', () => {
  it('ghi nhận focus trong panel cũ trước khi chuyển, trả về nút tab vừa chọn sau khi vẽ', () => {
    expect(tabs).toContain('const rescueFocusRef = useRef<Tab | null>(null);');
    expect(tabs).toContain("ae.getAttribute('role') !== 'tab'");
    expect(tabs).toContain('ae.closest(\'[data-testid="notice-tabs"]\') !== null');
    expect(tabs).toContain('rescueFocusRef.current = next;');
    expect(tabs).toContain('document.getElementById(`notice-tab-${tab}`)?.focus();');
    expect(tabs).toContain('<div className="mt-4 min-w-0 max-w-full" data-testid="notice-tabs">');
  });

  it('cả bấm chuột lẫn phím mũi tên đi qua cùng đường chuyển tab, tab đang chọn bấm lại không tháo panel', () => {
    expect(tabs).toContain('const selectTab = (next: Tab) => {');
    expect(tabs).toContain('if (next === tab) return;');
    expect(tabs).toContain("onClick={() => selectTab('chua-doc')}");
    expect(tabs).toContain("onClick={() => selectTab('cho-xu-ly')}");
    expect(tabs).toContain('selectTab(next);');
    expect(tabs).not.toContain("onClick={() => setTab('chua-doc')}");
    expect(tabs).not.toContain("onClick={() => setTab('cho-xu-ly')}");
  });

  it('hồi quy: vùng status luôn mounted, mẫu ARIA tabs và aria-controls chỉ tab active giữ nguyên', () => {
    expect(tabs).toContain('<p role="status" className="sr-only">{`Đang xem tab ${tab === \'chua-doc\' ? \'Chưa đọc\' : \'Chờ xử lý\'}`}</p>');
    expect(tabs).toContain('role="tablist" aria-label="Thông báo chưa đọc / chờ xử lý"');
    expect(tabs).toContain("aria-controls={tab === 'chua-doc' ? 'notice-panel-chua-doc' : undefined}");
    expect(tabs).toContain("aria-controls={tab === 'cho-xu-ly' ? 'notice-panel-cho-xu-ly' : undefined}");
    expect(tabs).toContain("tabIndex={tab === 'chua-doc' ? 0 : -1}");
    expect(tabs).toContain("tabIndex={tab === 'cho-xu-ly' ? 0 : -1}");
    // Nhãn nhìn thấy của tab là tên truy cập (Label-in-Name), đủ dấu.
    expect(tabs).toContain('Chưa đọc');
    expect(tabs).toContain('Chờ xử lý');
    expect(CJK.test(tabs)).toBe(false);
  });
});

describe('MRQC r57 S3 a11y — UnreadNoticeBadge lỗi tải có thông báo, lần tải đầu không chen tiếng', () => {
  it('tải lỗi đặt chữ sr-only tiếng Việt có dấu vào vùng sống luôn mounted, không im lặng xóa số', () => {
    expect(badge).toContain('const [failed, setFailed] = useState(false);');
    expect(badge).toContain('setFailed(true);');
    expect(badge).toContain('setFailed(false);');
    expect(badge).toContain("'Không tải được số tin chưa đọc'");
    expect(badge).toContain('aria-atomic="true"');
    expect(badge).not.toContain('if (count === null) return null;');
  });

  it('aria-live chỉ bật sau khi lần tải đầu ổn định, số đổi/tải lại lỗi sau đó vẫn thông báo', () => {
    expect(badge).toContain('const [liveReady, setLiveReady] = useState(false);');
    expect(badge).toContain("aria-live={liveReady ? 'polite' : 'off'}");
    expect(badge).toContain('settledRef');
    expect(badge).toContain('setLiveReady(true)');
  });

  it('hồi quy: viên thuốc nhìn thấy chỉ hiện khi có số, chữ "(n)" trang trí aria-hidden, endpoint giữ nguyên', () => {
    expect(badge).toContain('<span data-testid="unread-notice-badge" className="inline-block max-w-full min-w-0">');
    expect(badge).toContain('{count === null ? null : (');
    expect(badge).toContain('<span className="whitespace-normal break-all">({count})</span>');
    expect(badge).toContain('aria-hidden="true"');
    expect(badge).toContain("fetch('/api/qc/thong-bao/chua-doc')");
    expect(badge).toContain('`${count} tin chưa đọc`');
    expect(CJK.test(badge)).toBe(false);
  });
});

describe('MRQC r57 S3 a11y — NoticeGroups nhãn/caption đủ dấu, không aria-label trơ', () => {
  it('caption, nhãn tải lại và nhãn tìm kiếm tiếng Việt đủ dấu cho ManageBrowse dựng status/busy', () => {
    expect(groups).toContain('caption="Nhóm thông báo kiểm soát chất lượng"');
    expect(groups).toContain('searchLabel="Tải lại danh sách nhóm thông báo"');
    expect(groups).toContain('clientSearchLabel="Tìm nhóm thông báo"');
    expect(groups).toContain('emptyTitle="Chưa có nhóm thông báo"');
    expect(CJK.test(groups)).toBe(false);
  });

  it('div bọc không gắn aria-label/role landmark trơ, cột đầu có nhãn để fallback tên dòng hoạt động', () => {
    expect(groups).toContain('<div className="mt-4 min-w-0 max-w-full" data-testid="notice-groups">');
    expect(groups).not.toContain('aria-label');
    expect(groups).toContain("{ key: 'GroupTag', label: 'Mã nhóm', field: 'GroupTag' }");
    expect(groups).toContain("rowKeyFields={['GroupTag']}");
  });
});

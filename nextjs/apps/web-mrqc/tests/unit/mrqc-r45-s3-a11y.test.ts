import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 45 — S3 tiếp cận (a11y), nền fb83c8311, phạm vi
 * NoticeGroups + NoticeTabs + TinNhanClient. Không sửa
 * ManageBrowse/Shell/globals.css/docs, không HO71, không secret
 * dạng thật, không đổi endpoint/payload/logic gửi tin/lọc/tab.
 *
 * Khuyết thật còn lại:
 * (1) Vùng sống luôn mounted nhưng chữ không phân biệt được kết
 *     quả: (a) chuyển tab NoticeTabs tháo/lắp lại ManageBrowse —
 *     vùng đếm của khung mới mount kèm chữ "Đang tải…" rồi đổi
 *     thành dòng đếm chung chung, hai tab cùng số dòng thì không
 *     có thông báo nào cho biết đang xem tab nào nếu kích hoạt
 *     bằng chuột/giọng nói không đưa focus vào tab; thêm vùng
 *     status sr-only luôn mounted trong NoticeTabs mang tên tab
 *     đang chọn. (b) Dòng đếm tin đã gửi của TinNhanClient chỉ
 *     nói "trạng thái đã tải: N" — lọc sang trạng thái khác mà
 *     cùng số dòng thì chữ vùng sống quay về y hệt, không biết
 *     kết quả thuộc trạng thái nào; ghi rõ tên trạng thái đã tải
 *     ngay sau số đếm. (c) Vùng status danh sách bác sĩ chỉ nói
 *     "Đã tải danh sách bác sĩ" — danh sách rỗng và có bác sĩ
 *     nghe như nhau, ô chọn trống không rõ vì sao; ghi số bác sĩ
 *     chọn được, rỗng thì nói rõ vẫn nhập mã trực tiếp được.
 * (2) Label in Name (WCAG 2.5.3): nút gửi tin khi đang gửi hiện
 *     "Đang xử lý…" trơ, tên truy cập mất ngữ cảnh gửi tin (các
 *     màn khác đã có aria-label bắt đầu bằng đúng chữ đang hiện);
 *     placeholder ô nhập mã trực tiếp "Mã bác sĩ điều trị" là chữ
 *     đang hiện nhưng không nằm trong tên truy cập của ô ("Hoặc
 *     nhập mã người nhận trực tiếp…") — người dùng giọng nói nói
 *     theo placeholder sẽ không khớp; đổi placeholder thành cụm
 *     nằm trong chính nhãn đó.
 * (3) Focus tab: phím mũi tên/Home/End tính tab kế tiếp từ state
 *     tab đang chọn, không phải tab đang giữ focus — khi kích
 *     hoạt bằng trình đọc màn hình/giọng nói không chuyển focus,
 *     focus còn ở tab cũ (nay không còn chọn) và mũi tên nhảy
 *     theo tab đang chọn thay vì tab đang focus, trái mẫu ARIA
 *     tabs; tính từ chính nút đang focus (currentTarget).
 * (4) NoticeGroups đã rà: nhãn nút tải lại/ô tìm client-side
 *     truyền qua ManageBrowse đều là chữ đang hiện (Label in
 *     Name), vùng đếm/lỗi luôn mounted và ô tìm có
 *     name/autoComplete nằm trong khung dùng chung — khóa hồi
 *     quy tại đây, không sửa file vì không còn khuyết thuộc
 *     phạm vi vòng này.
 *
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — residual, không nhận đã kiểm bằng screen reader, không
 * giả PASS; test chỉ khóa cấu trúc ARIA/tên truy cập/focus
 * trong mã. Không login thật, không gửi tin thật.
 */

const groups = readFileSync(join(process.cwd(), 'src/components/NoticeGroups.tsx'), 'utf8');
const tabs = readFileSync(join(process.cwd(), 'src/components/NoticeTabs.tsx'), 'utf8');
const tinNhan = readFileSync(join(process.cwd(), 'src/components/TinNhanClient.tsx'), 'utf8');
const browse = readFileSync(join(process.cwd(), 'src/components/ManageBrowse.tsx'), 'utf8');

describe('MRQC r45 S3 a11y — vùng sống luôn mounted phân biệt được kết quả', () => {
  it('NoticeTabs có vùng status sr-only luôn mounted mang tên tab đang chọn', () => {
    expect(tabs).toContain(
      "<p role=\"status\" className=\"sr-only\">{`Đang xem tab ${tab === 'chua-doc' ? 'Chưa đọc' : 'Chờ xử lý'}`}</p>",
    );
    // Vùng sống nằm ngoài hai tabpanel bị tháo/lắp khi chuyển tab.
    expect(tabs.indexOf('Đang xem tab')).toBeLessThan(tabs.indexOf('role="tabpanel"'));
    // Không đổi cách tải: tab chưa chọn vẫn không mount ManageBrowse.
    expect(tabs).toContain("aria-controls={tab === 'chua-doc' ? 'notice-panel-chua-doc' : undefined}");
    expect(tabs).toContain("aria-controls={tab === 'cho-xu-ly' ? 'notice-panel-cho-xu-ly' : undefined}");
  });

  it('dòng đếm tin đã gửi ghi rõ tên trạng thái đã tải ngay sau số đếm', () => {
    expect(tinNhan).toContain(
      "Số tin trong dữ liệu trả về cho trạng thái đã tải: {sent.length} (trạng thái: {loadedStatus === '' ? 'Tất cả' : NOTICE_STU[loadedStatus] ?? loadedStatus})",
    );
    // Vẫn là vùng status luôn mounted, đích focus thử lại vòng 26/31.
    expect(tinNhan).toContain('ref={sentCountRef} tabIndex={-1}');
  });

  it('status danh sách bác sĩ ghi số bác sĩ chọn được, rỗng thì chỉ đường nhập mã trực tiếp', () => {
    expect(tinNhan).toContain(
      "{doctorsLoaded && !doctorsLoading ? (doctorOptions.length > 0 ? `: ${doctorOptions.length} bác sĩ để chọn` : ': chưa có bác sĩ nào để chọn — vẫn nhập mã người nhận trực tiếp được') : ''}",
    );
  });
});

describe('MRQC r45 S3 a11y — Label in Name', () => {
  it('nút gửi tin: tên truy cập bắt đầu bằng chữ đang hiện ở cả hai trạng thái', () => {
    expect(tinNhan).toContain(
      "aria-label={sending ? 'Đang xử lý… gửi tin kiểm soát chất lượng' : 'Gửi tin kiểm soát chất lượng'}",
    );
    expect(tinNhan).toContain("{sending ? 'Đang xử lý…' : 'Gửi tin kiểm soát chất lượng'}");
  });

  it('placeholder ô nhập mã trực tiếp nằm trong tên truy cập của chính ô đó', () => {
    expect(tinNhan).toContain('placeholder="Mã người nhận trực tiếp"');
    expect(tinNhan).not.toContain('placeholder="Mã bác sĩ điều trị"');
    expect(tinNhan).toContain('Hoặc nhập mã người nhận trực tiếp');
  });

  it('tab thông báo: tên truy cập là đúng chữ đang hiện, không aria-label đè', () => {
    expect(tabs).not.toMatch(/role="tab"[^>]*aria-label=/);
    expect(tabs).toContain('Chưa đọc\n        </button>');
    expect(tabs).toContain('Chờ xử lý\n        </button>');
  });

  it('NoticeGroups: nhãn truyền cho khung dùng chung là chữ đang hiện, vùng sống/ô tìm của khung còn nguyên', () => {
    expect(groups).toContain('searchLabel="Tải lại danh sách nhóm thông báo"');
    expect(groups).toContain('clientSearchLabel="Tìm nhóm thông báo"');
    expect(groups).toContain('caption="Nhóm thông báo kiểm soát chất lượng"');
    // Khung dùng chung: nút hiện đúng searchLabel, ô tìm client-side
    // hiện đúng clientSearchLabel kèm aria-label cùng chữ, có
    // name/autoComplete; dòng đếm role=status và khối lỗi
    // role=alert luôn mounted (vòng 33/39).
    expect(browse).toContain("{loading ? 'Đang xử lý…' : searchLabel}");
    expect(browse).toContain('aria-label={clientSearchLabel ?? \'Tìm kiếm trong danh sách đã tải\'}');
    expect(browse).toContain('name="manage-client-query"');
    expect(browse).toContain('role="status"');
    expect(browse).toContain('<span role="alert"');
  });
});

describe('MRQC r45 S3 a11y — focus tab theo nút đang focus, name/autoComplete', () => {
  it('mũi tên/Home/End tính từ tab đang giữ focus (currentTarget), chuyển focus tới tab kế', () => {
    expect(tabs).toContain('const onTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {');
    expect(tabs).toContain(
      "const focused: Tab = e.currentTarget.id === 'notice-tab-cho-xu-ly' ? 'cho-xu-ly' : 'chua-doc';",
    );
    expect(tabs).toContain('const idx = order.indexOf(focused);');
    expect(tabs).not.toContain('const idx = order.indexOf(tab);');
    expect(tabs).toContain("document.getElementById(`notice-tab-${next}`)?.focus();");
  });

  it('mọi ô nhập/chọn của TinNhanClient vẫn có name + autoComplete="off"', () => {
    expect(tinNhan).toContain('id="mrqc-tin-nhan-zyysgh" name="zyysgh" autoComplete="off"');
    expect(tinNhan).toContain('id="mrqc-tin-nhan-zyysgh-direct" name="zyysghDirect" autoComplete="off"');
    // Ba nhánh trường biểu mẫu (textarea/select/input) đều khai đủ:
    // name theo trường ở cả ba nhánh, autoComplete="off" ở cả năm ô
    // (hai ô mã bác sĩ + ba nhánh trường).
    expect(tinNhan.match(/name=\{f\.name\}/g)).toHaveLength(3);
    expect(tinNhan.match(/autoComplete="off"/g)).toHaveLength(5);
  });
});

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 8 — S3 tiếp cận (a11y) trong src/components (nền b3e140a4d).
 * Khuyết thật còn lại sau vòng 1–7 S3:
 * 1) Chấm điểm: bấm Tải khi chưa chọn loại mẫu / trống số nhập viện chỉ
 *    hiện lỗi tải chung role=alert, ô sai không khai aria-invalid và
 *    không gắn aria-describedby tới lỗi (khác ô Số lỗi đã sửa vòng 7);
 *    lỗi máy chủ không được giữ dấu trường.
 * 2) Cây loại mẫu: nút mở/thu từng loại khai aria-expanded nhưng không
 *    aria-controls tới danh sách mẫu, và khi đang tìm kiếm vẫn bấm được
 *    dù kết quả luôn mở (bấm không thu gọn được, như nút mở/thu tất cả
 *    đã khóa); nút Xem chi tiết không trỏ tới vùng chi tiết, nút Đóng
 *    chi tiết không nói đóng chi tiết nào. ManageBrowse tương tự: nút
 *    Xem không aria-controls tới vùng chi tiết (nhiều khung cùng trang
 *    nên id phải duy nhất theo khung).
 * 3) Dấu gạch trần ở cột Chọn (đơn xin) và Thao tác (hạng mục) bị trình
 *    đọc màn hình đọc là "gạch ngang"/bỏ qua, không nói vì sao dòng
 *    không thao tác được — hiện gạch cho mắt, chữ sr-only cho trình đọc.
 * 4) Dấu * bắt buộc ở biểu mẫu gửi tin chỉ nhìn thấy, nhãn Người nhận
 *    bắt buộc lại không có dấu; liên kết chức năng theo hồ sơ không nói
 *    thuộc hồ sơ nào khi duyệt danh sách liên kết.
 * 5) Chữ "tin QC" trong components viết đầy đủ "tin kiểm soát chất
 *    lượng" (nút gửi, caption bảng, câu rỗng, liên kết từ hồ sơ).
 * Giữ nguyên nghiệp vụ/payload/thông báo/testid, tiếng Việt có dấu.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test này chỉ khóa cấu trúc ARIA/focus/44px.
 * Tên Sửa/Xóa hạng mục thêm mã và aria-invalid đúng trường ở đăng
 * nhập/cấu hình vẫn bị test vòng 1/5/6 khóa nguyên văn — không đổi ở
 * đây để không phá hồi quy ngoài phạm vi, ghi residual cho parent.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const chamDiem = comp('ChamDiemClient.tsx');
const bllxTree = comp('BllxTree.tsx');
const manageBrowse = comp('ManageBrowse.tsx');
const donXin = comp('DonXinClient.tsx');
const hangMuc = comp('HangMucClient.tsx');
const tinNhan = comp('TinNhanClient.tsx');
const patient = comp('PatientSearch.tsx');

describe('MRQC r8 S3 a11y — chấm điểm: lỗi thiếu điều kiện tải gắn đúng ô', () => {
  it('thiếu loại mẫu/số nhập viện thì đánh dấu đúng ô, sửa ô thì gỡ, lỗi máy chủ không giữ dấu', () => {
    expect(chamDiem).toContain('<span role="alert"><span id="mrqc-cham-diem-load-error">');
    expect(chamDiem).toContain("const [loadFieldError, setLoadFieldError] = useState<'bllx' | 'zyh' | null>(null);");
    expect(chamDiem).toContain("setLoadFieldError(!requested.bllx.trim() ? 'bllx' : 'zyh');");
    // Select loại mẫu + ô nhập mã trực tiếp cùng giá trị + ô số nhập viện.
    expect(chamDiem.split("aria-invalid={loadFieldError === 'bllx' ? true : undefined}").length - 1).toBe(2);
    expect(chamDiem.split("aria-describedby={loadFieldError === 'bllx' ? 'mrqc-cham-diem-load-error' : undefined}").length - 1).toBe(2);
    expect(chamDiem).toContain("aria-invalid={loadFieldError === 'zyh' ? true : undefined}");
    expect(chamDiem).toContain("aria-describedby={loadFieldError === 'zyh' ? 'mrqc-cham-diem-load-error' : undefined}");
    expect(chamDiem).toContain('setLoadFieldError(null);');
    // Nút Thử lại nằm ngoài role=alert (span lỗi đóng trước nút).
    expect(chamDiem).toMatch(/<span role="alert"><span id="mrqc-cham-diem-load-error">[\s\S]{0,300}<\/span><\/span>\s*<button[^>]*aria-label="Thử lại tải bảng chấm điểm"/);
  });
});

describe('MRQC r8 S3 a11y — aria-controls tới vùng được mở', () => {
  it('cây loại mẫu: mở/thu trỏ tới danh sách mẫu, khóa khi đang tìm, chi tiết có id + nút Đóng theo tên', () => {
    expect(bllxTree).toContain('aria-controls={`mrqc-bllx-templates-${node.nodeIndex}`}');
    expect(bllxTree).toContain('id={`mrqc-bllx-templates-${node.nodeIndex}`}');
    expect(bllxTree).toContain("disabled={q !== ''}");
    expect(bllxTree).toContain('id="mrqc-bllx-detail"');
    // 3 nút Xem chi tiết (loại, mẫu trong cây, mẫu chưa ghép) cùng trỏ chi tiết.
    expect(bllxTree.split('aria-controls="mrqc-bllx-detail"').length - 1).toBe(3);
    expect(bllxTree).toContain('aria-label={`Đóng ${selected.title.toLowerCase()}`}');
  });

  it('ManageBrowse: nút Xem trỏ tới vùng chi tiết duy nhất theo khung', () => {
    expect(manageBrowse).toContain('const detailId = useId();');
    expect(manageBrowse).toContain('aria-controls={detailId}');
    expect(manageBrowse).toContain('id={detailId}');
  });
});

describe('MRQC r8 S3 a11y — dấu gạch trần có chữ sr-only', () => {
  it('đơn xin không chọn được và hạng mục không sửa/xóa được nói rõ cho trình đọc màn hình', () => {
    expect(donXin).toContain('<span className="sr-only">Đơn này không chọn để phê duyệt được</span>');
    expect(hangMuc).toContain('<span className="sr-only">Hạng mục này không sửa hoặc xóa được</span>');
    for (const src of [donXin, hangMuc]) {
      expect(src).toContain('<span aria-hidden="true">—</span>');
    }
  });
});

describe('MRQC r8 S3 a11y — bắt buộc và tên liên kết theo hồ sơ', () => {
  it('dấu * bắt buộc có chữ sr-only, nhãn Người nhận cũng khai bắt buộc', () => {
    expect(tinNhan).toContain('<span aria-hidden="true"> *</span>');
    expect(tinNhan.split('<span className="sr-only"> (bắt buộc)</span>').length - 1).toBe(2);
  });

  it('liên kết chức năng theo hồ sơ nêu tên hồ sơ + số nhập viện', () => {
    expect(patient).toContain(
      'aria-label={`${l.label} cho hồ sơ ${fmt(selected.Xm)}, số nhập viện ${zyh}`}',
    );
  });
});

describe('MRQC r8 S3 a11y — viết đầy đủ kiểm soát chất lượng', () => {
  it('không còn "tin QC"/"Tin QC" trong components, chữ đầy đủ ở nút/caption/câu rỗng/liên kết', () => {
    const files = readdirSync(join(process.cwd(), 'src/components')).filter((f) => f.endsWith('.tsx'));
    for (const f of files) {
      expect(comp(f), f).not.toMatch(/[Tt]in QC/);
    }
    expect(tinNhan).toContain('Gửi tin kiểm soát chất lượng');
    expect(tinNhan).toContain('caption="Tin kiểm soát chất lượng chờ xử lý"');
    expect(tinNhan).toContain('caption="Tin kiểm soát chất lượng đã gửi"');
    expect(tinNhan).toContain('Chưa có tin kiểm soát chất lượng nào đang chờ bác sĩ xử lý trong tháng này.');
    expect(tinNhan).toContain('Không có tin kiểm soát chất lượng nào ở trạng thái đã chọn trong tháng này.');
    expect(patient).toContain("label: 'Gửi tin kiểm soát chất lượng'");
  });
});

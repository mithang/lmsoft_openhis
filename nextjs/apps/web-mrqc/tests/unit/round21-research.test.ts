import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round21-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 21 nghiên cứu hiển thị toàn văn an toàn web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với hai mươi vòng trước', () => {
    expect(doc).toContain('`6e568df35`');
    expect(doc).toContain('`dot-mrqc-r21-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 21 không lặp lại hai mươi chủ đề đó');
  });

  it('nối trực tiếp mục 5 toàn văn, neo hiện trạng regex denylist và in không dấu vết', () => {
    for (const s of [
      'mục 5 toàn văn `MedicalCenter/PreView`',
      'GET /api/qc/toan-van-ho-so',
      'dangerouslySetInnerHTML',
      'danh sách chặn bằng biểu thức chính quy (regex denylist)',
      'chưa đặt `Content-Security-Policy`',
      'gọi thẳng `window.print()`',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('OWASP, DOMPurify, Next.js: dữ liệu không tin cậy, allowlist, CSP nonce', () => {
    for (const s of [
      'kể cả dữ liệu lưu bởi người dùng và phản hồi từ dịch vụ khác',
      'OWASP khuyến nghị DOMPurify',
      'làm sạch xong thì không sửa đổi nội dung nữa',
      'DOM clobbering',
      "nonce sinh mới mỗi yêu cầu",
      "'strict-dynamic'",
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS bản in đánh dấu bản sao, Epic và Oracle in/xuất là sự kiện kiểm toán riêng', () => {
    for (const s of [
      'phải đánh dấu là bản trùng/bản sao để tránh bị dùng như hồ sơ chính',
      'sự kiện **in và xuất** nằm trong nhật ký hành động',
      'P2Sentinel',
      'nhật ký truy cập không thay được nhật ký hành động',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('MEDITECH, TrakCare và hãng Việt Nam VNPT, Viettel, FPT hạng C', () => {
    for (const s of [
      'MEDITECH',
      'ứng dụng định nghĩa sự kiện kiểm toán của riêng mình',
      'VNPT tuyên bố EMR có phân quyền truy cập và lưu vết thao tác',
      'Viettel EMR tuyên bố lưu trữ an toàn',
      'xem hồ sơ linh hoạt từ tệp XML theo định dạng HL7 CDA',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT13/2025, Điều 69, bản in nội bộ không phải trích sao', () => {
    for (const s of [
      'Thông tư 13/2025/TT-BYT ngày 06/6/2025, hiệu lực từ ngày 21/7/2025',
      'Điều 69: hồ sơ bệnh án lập bằng giấy hoặc bản điện tử có giá trị pháp lý như nhau',
      'không phải trích sao pháp lý',
      'tình trạng sức khỏe là dữ liệu cá nhân nhạy cảm',
      'chưa xác minh gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: HTML EMR không tin cậy, allowlist chỉ HTML, đóng kín khi lỗi', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'HTML từ EMR là dữ liệu không tin cậy',
      'không SVG, không MathML, không biểu mẫu, không khung, không liên kết bấm được',
      'tuyệt đối không trả HTML gốc làm dự phòng',
      'Trình làm sạch là phụ thuộc bảo mật có hạn vá',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('CSP hai nhịp báo cáo rồi thực thi, in đăng ký trước, xuất PDF qua máy chủ', () => {
    for (const s of [
      'CSP là lớp phòng thủ độc lập, triển khai hai nhịp: báo cáo trước, thực thi sau',
      "object-src 'none'",
      'Cache-Control: no-store',
      'BẢN SAO PHỤC VỤ KIỂM TRA CHẤT LƯỢNG — KHÔNG PHẢI BẢN GỐC',
      'trình duyệt không chứng minh được giấy đã ra khỏi máy in',
      'Xuất tệp chỉ qua máy chủ, có mục đích và có hạn',
      'tên tệp không chứa thông tin người bệnh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 allowlist và CSP, P1 xuất PDF và Trusted Types, P2 QR và dữ liệu cấu trúc', () => {
    for (const s of [
      'Thay `sanitizeRecordHtml` regex bằng trình làm sạch phân tích cú pháp allowlist',
      'CSP báo cáo trước rồi thực thi',
      'In có đăng ký và dấu bản sao',
      'Xuất PDF phía máy chủ có dấu vết',
      'Trusted Types',
      'Gói xuất có mã băm và mã QR tra cứu',
      'Hiển thị toàn văn từ dữ liệu có cấu trúc',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
    // mẫu 3, nguồn A/B/C, không CJK, Residual — gộp vào ca thứ 9 để guard đúng 9/9
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'hiển thị toàn văn hồ sơ bệnh án điện tử an toàn, chống XSS từ nội dung EMR, CSP và in/xuất có dấu vết',
    );
    expect(doc.length).toBeGreaterThan(9000);
  });
});

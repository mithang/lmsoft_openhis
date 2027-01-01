import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round18-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 18 nghiên cứu đóng mục 9 DCWriter web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 17', () => {
    expect(doc).toContain('`aa334a432`');
    expect(doc).toContain('`dot-mrqc-r18-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 18 không lặp lại mười bảy chủ đề đó');
  });

  it('bằng chứng tại gốc: endpoint chết, IE hết vòng đời, nhu cầu đọc toàn văn còn thật', () => {
    for (const s of [
      'MedicalCenter/MoreHandleDCWriterServicePage',
      'route chết tại gốc theo đúng nghĩa tiền lệ 56 route chết',
      'Internet Explorer 11 ngừng hỗ trợ từ ngày 15/6/2022',
      'toàn văn chưa có đường đọc',
      'LoadMedicalRecordHtml',
      'không sửa được nội dung hồ sơ gốc từ cổng kiểm soát chất lượng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare và FHIR Composition ghi rõ giới hạn bằng chứng', () => {
    for (const s of [
      'Dynamic Documentation',
      'mục cố định không xóa được',
      'SmartText',
      'SmartPhrases',
      'MEDITECH Expanse và TrakCare',
      'Chưa xác minh gốc cơ chế soạn thảo',
      'Bundle loại document bắt đầu bằng Composition',
      'DocumentReference',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('công nghệ soạn thảo web: lõi MIT có schema, tránh GPL, JSON là bản chuẩn', () => {
    for (const s of [
      'ProseMirror',
      'Tiptap',
      'Lexical',
      'giấy phép MIT',
      'CKEditor 5 và TinyMCE bản miễn phí theo giấy phép GPL',
      'JSON có cấu trúc là bản chuẩn để lưu',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, FPT, Viettel ghi rõ tuyên bố của hãng', () => {
    for (const s of [
      'VNPT EMR',
      'VNPT SmartCA',
      'FPT.EMR',
      'khóa/mở khóa và chuyển lưu trữ',
      'Viettel EMR',
      'client-server trên nền WinForm',
      'tuyên bố của hãng, không dùng làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: TT13/2025 ba hình thức ký, Luật Giao dịch điện tử, Điều 69, dữ liệu nhạy cảm', () => {
    for (const s of [
      'Thông tư 13/2025/TT-BYT ngày 06/6/2025',
      'hiệu lực từ ngày 21/7/2025',
      'ba hình thức: chữ ký điện tử hợp pháp gồm chữ ký số, kỹ thuật sinh trắc học',
      'Chương X Thông tư 32/2023/TT-BYT',
      'Luật Giao dịch điện tử năm 2023',
      'mọi thay đổi sau khi ký đều phát hiện được',
      'Điều 69 quy định hồ sơ bệnh án phải được lưu giữ và giữ bí mật',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'chưa xác minh gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định đóng mục: loại trừ endpoint, đọc toàn văn về mục 5, soạn thảo ở cổng EMR', () => {
    for (const s of [
      'đóng mục 9 bằng loại trừ có căn cứ',
      'không ghi PASS',
      'Năng lực đọc toàn văn chuyển về mục 5',
      'Soạn thảo web thay thế thuộc cổng EMR, không thuộc web-mrqc',
      'Không mô phỏng lại giao thức dịch vụ DCWriter',
      'Nếu parent không phê duyệt loại trừ, mục 9 giữ nguyên BLOCKED',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 hiển thị chỉ đọc, P1 soạn thảo theo mục/trường, P2 quản trị mẫu', () => {
    for (const s of [
      'Đường đọc toàn văn văn bản bệnh án có quyền và nhật ký',
      'Hiển thị toàn văn chỉ đọc trong trang xem trước hồ sơ',
      'Ghi thiếu sót neo theo mục văn bản',
      'Soạn thảo web theo mục và trường bằng lõi MIT có schema',
      'Vòng đời văn bản: nháp, khóa, ký, bổ sung',
      'Chuyển đổi kho văn bản DCWriter cũ',
      'Mẫu văn bản dùng chung và quản trị mẫu',
      '0 văn bản đã ký bị sửa tại chỗ',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
  });

  it('mẫu 3 một xanh #003087, senior tự phê duyệt, nguồn A/B/C, không CJK, có residual', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    expect(doc).toContain('Quyết định senior tự phê duyệt');
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'đóng mục 9 DCWriter bằng loại trừ endpoint chết tại gốc, hiển thị toàn văn chỉ đọc và soạn thảo web thay thế ở cổng EMR',
    );
    expect(doc.length).toBeGreaterThan(8000);
  });
});

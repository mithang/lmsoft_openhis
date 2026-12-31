import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round81-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 81 nghiên cứu sổ đăng ký hoạt động xử lý và hồ sơ đánh giá tác động web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-80', () => {
    expect(doc).toContain('`dff318a81`');
    expect(doc).toContain('`dot-r81-baseweb-research`');
    expect(doc).toContain('sổ đăng ký hoạt động xử lý dữ liệu');
    expect(doc).toContain('hồ sơ đánh giá tác động');
    expect(doc).toContain('vòng 54–80');
    for (const topic of [
      'Ctrl+K',
      'quyền hiệu lực',
      'nhật ký kiểm toán',
      'nhập và xuất Excel',
      'tách nhiệm vụ',
      'sao lưu cấu hình',
      'ánh xạ mã chuẩn (ConceptMap)',
      'phê duyệt hai người (maker-checker)',
      'trùng bản ghi',
      'khóa API',
      'phân cấp danh mục đa cơ sở',
      'mật khẩu và xác thực đa yếu tố',
      'bàn hỗ trợ nội bộ HIS',
      'niêm phong pháp lý',
      'phá kính',
      'thông báo bảo trì',
      'phiên bản danh mục theo thời\ngian hiệu lực',
      'chứng chỉ hành nghề',
      'hộp thư công việc quản trị',
      'bàn giao ca điện tử',
      'ứng phó sự cố an ninh mạng',
      'quản lý nhà cung cấp và bên thứ ba',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không tự nộp hồ sơ');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS',
      'VNPT',
      'Viettel',
      'FPT',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'Nghị định số 356/2025/NĐ-CP',
      'Nghị định 13/2023/NĐ-CP',
      'Luật An ninh mạng số 116/2025/QH15',
      'Thông tư 13/2025/TT-BYT',
      'Thông tư 54/2017/TT-BYT',
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
    expect(doc).toContain('không bịa');
  });

  it('pháp lý thời hạn, mẫu biểu và quyết định tự chọn', () => {
    for (const term of [
      'quyết định tự chọn',
      'Điều 21',
      'Điều 22',
      'Điều 26',
      '60 ngày kể từ ngày đầu tiên xử lý',
      'định kỳ 06 tháng',
      'trong 10 ngày',
      'Mẫu số 02a',
      'Mẫu số 10',
      'Mẫu số 03a',
      'dữ liệu cá nhân nhạy cảm',
      'không bao giờ tự nộp hồ sơ',
      'không tự gửi thông báo tới cơ quan nhà nước',
      'nhân xuyên biên giới là hồ sơ riêng',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('mẫu 3 giữ nguyên và pattern không hợp bị loại bỏ', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('menu ngang');
    expect(doc).toContain('không thanh bên');
    expect(doc).toContain('toàn màn hình');
    expect(doc).toContain('trắng trong');
    expect(doc).toContain('bảng và chữ trước');
    expect(doc).toContain('không dựa riêng vào màu');
    expect(doc).toContain('tiếng Việt có dấu đầy đủ');
    expect(doc).toContain('bị loại bỏ');
    expect(doc).toContain('Một hồ sơ khổng lồ cho toàn bộ bệnh viện');
    expect(doc).toContain('Bản đồ nhiệt rủi ro chỉ dựa vào màu');
  });

  it('hiện trạng thật: chưa sổ đăng ký, chưa hồ sơ, chưa lịch nghĩa vụ', () => {
    expect(doc).toContain('chưa có sổ\nđăng ký hoạt động xử lý dữ liệu');
    expect(doc).toContain('chưa có hồ sơ đánh giá tác động');
    expect(doc).toContain('chưa có lịch nghĩa vụ 60 ngày');
    expect(doc).toContain('chưa có sổ rủi ro còn lại');
  });

  it('thiết kế bốn màn hình sổ đăng ký, hồ sơ, rủi ro, lịch nghĩa vụ', () => {
    for (const term of [
      'Sổ đăng ký hoạt động xử lý',
      'Hồ sơ đánh giá tác động',
      'Rủi ro và biện pháp giảm thiểu',
      'Lịch nghĩa vụ và bằng chứng',
      'DSPT',
      'ISO 27001',
      'chấp nhận rủi ro còn lại',
      'nhân sự bảo vệ dữ liệu',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100%');
    expect(doc).toContain('tối thiểu 98%');
    expect(doc).toContain('tối thiểu 95%');
    expect(doc).toContain('tối thiểu 90%');
    expect(doc).toContain('tối thiểu 30%');
    expect(doc).toContain('Nhắc trước 30 ngày, 7 ngày');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('digital.nhs.uk');
    expect(doc).toContain('notts.icb.nhs.uk');
    expect(doc).toContain('blogs.oracle.com');
    expect(doc).toContain('intersystems.psdops.com');
    expect(doc).toContain('fpt-is.com');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round79-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 79 nghiên cứu ứng phó sự cố an ninh mạng và khôi phục vận hành HIS web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-78', () => {
    expect(doc).toContain('`c7f544ffd`');
    expect(doc).toContain('`dot-r79-baseweb-research`');
    expect(doc).toContain('ứng phó sự cố an ninh mạng');
    expect(doc).toContain('khôi phục vận hành HIS');
    expect(doc).toContain('vòng 54–78');
    for (const topic of [
      'Ctrl+K',
      'quyền hiệu lực',
      'nhật ký kiểm toán',
      'nhập và xuất Excel',
      'tách nhiệm vụ',
      'sao lưu cấu hình',
      'ánh xạ mã chuẩn',
      'phê duyệt hai người',
      'trùng bản ghi',
      'khóa API',
      'phân cấp danh mục đa cơ sở',
      'mật khẩu và xác thực đa yếu tố',
      'bàn hỗ trợ nội bộ HIS',
      'niêm phong pháp lý',
      'phá kính',
      'thông báo bảo trì',
      'phiên bản danh mục theo thời gian hiệu lực',
      'giấy phép hành nghề',
      'hộp thư công việc quản trị',
      'leo thang quá hạn',
      'kiểm soát truy cập theo ca trực',
      'bàn giao ca điện tử',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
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

  it('pháp lý sự cố và quyết định tự chọn', () => {
    for (const term of [
      'quyết định tự chọn',
      'khoản 1 Điều 23',
      '72 giờ kể từ khi phát hiện',
      'thông báo ban đầu 24 giờ',
      'Đồng hồ bắt đầu khi phát hiện',
      'không chờ xác nhận',
      'Hai đồng hồ tách bạch',
      'không bao giờ tự gửi thông báo tới cơ quan nhà nước',
      'Cô lập không phá chứng cứ',
      'ba trạng thái kiểm chứng',
      'không rò rỉ dữ liệu',
      'đối soát giấy',
      'Hậu kiểm không đổ lỗi',
      '14 ngày',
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
    expect(doc).toContain('xếp hạng khoa phòng theo số sự cố');
    expect(doc).toContain('đếm ngược nhấp nháy đỏ');
  });

  it('hiện trạng thật: chưa hồ sơ sự cố, chưa đồng hồ pháp lý, chưa đối soát', () => {
    expect(doc).toContain('chưa có hồ sơ sự cố');
    expect(doc).toContain('chưa có đồng hồ');
    expect(doc).toContain('chưa có sổ chứng cứ và cô lập');
    expect(doc).toContain('chưa có đối soát sau khôi phục');
  });

  it('thiết kế chỉ huy sự cố, đồng hồ pháp lý, chứng cứ, khôi phục', () => {
    for (const term of [
      'Bảng chỉ huy sự cố',
      'Dòng thời gian và đồng hồ pháp lý',
      'Sổ chứng cứ và cô lập',
      'Khôi phục và đối soát',
      'Quá hạn báo cáo',
      'PSIRF',
      '724Access',
      'Datix',
      'LFPSE',
      'Nguyễn Tri Phương',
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
    expect(doc).toContain('tối thiểu 90%');
    expect(doc).toContain('tối thiểu 30%');
    expect(doc).toContain('hai lần mỗi năm');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('england.nhs.uk');
    expect(doc).toContain('oracle.com/health/security');
    expect(doc).toContain('blog.meditech.com');
    expect(doc).toContain('intersystems.com');
    expect(doc).toContain('vnpt.vn');
    expect(doc).toContain('fpt-is.com');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});

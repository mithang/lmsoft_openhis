import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round86-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 86 nghiên cứu bật/tắt tính năng theo cơ sở web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-85', () => {
    expect(doc).toContain('`85dcb78b8`');
    expect(doc).toContain('`dot-r86-baseweb-research`');
    expect(doc).toContain('quản trị bật/tắt tính năng theo cơ sở và triển khai từng đợt');
    expect(doc).toContain('công tắc tính năng (feature flag)');
    expect(doc).toContain('vòng 54–85');
    for (const topic of [
      'Ctrl+K',
      'quyền hiệu lực',
      'nhật ký kiểm toán',
      'nhập và xuất Excel',
      'tách nhiệm vụ',
      'sao lưu và khôi phục cấu hình',
      'ánh xạ mã chuẩn',
      'phê duyệt hai người (maker-checker)',
      'khóa API',
      'phân cấp danh mục đa cơ sở',
      'bàn hỗ trợ nội bộ HIS',
      'niêm phong pháp lý',
      'phá kính',
      'thông báo bảo trì',
      'phiên bản danh mục theo thời gian hiệu lực',
      'giấy phép hành nghề',
      'hộp thư công việc quản trị',
      'bàn giao ca điện tử',
      'ứng phó sự cố an ninh mạng',
      'quản lý nhà cung cấp và bên thứ ba',
      'điểm sẵn sàng liên thông',
      'vòng đời chứng thư số và chữ ký số',
      'vòng đời chính sách, quy chế, quy trình nội bộ',
      'xác nhận đã đọc',
      'giám sát sức khỏe vận hành và cảnh báo sớm',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không khởi động lại dịch vụ');
    expect(doc).toContain('không bật hay tắt tính năng thật');
  });

  it('đối chiếu đủ Epic, Oracle Health, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS',
      'VNPT HIS',
      'Viettel HIS',
      'FPT eHospital',
      'Thông tư 54/2017/TT-BYT',
      'Luật An toàn thông tin mạng năm 2015',
      'Nghị định 85/2016/NĐ-CP',
      'Thông tư 12/2022/TT-BTTTT',
      'Nghị định 13/2023/NĐ-CP',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố');
    expect(doc).toContain('không bịa');
    expect(doc).toContain('chưa xác minh văn bản gốc');
  });

  it('pháp lý và quyết định tự chọn đo được', () => {
    for (const term of [
      'quyết định tự chọn',
      'không phải quy định pháp luật',
      'Điều 21',
      'Điều 24',
      'Điều 25',
      'tối thiểu 3 ngày làm việc',
      'tối thiểu 7 ngày',
      '1 điểm phần trăm',
      'không tăng quá 20%',
      'trên 5 điểm phần trăm',
      'tối đa 60 giây',
      'tối đa 90 ngày',
      'mỗi 6 tháng',
      'quá 14 ngày',
      'phải bằng 0',
      'trong 24 giờ',
      'tối thiểu 13 tháng',
      'tối đa 30 phút',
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
    expect(doc).toContain('Một công tắc toàn cục duy nhất');
    expect(doc).toContain('Chia người dùng trong cùng một khoa thành hai hành vi');
    expect(doc).toContain('Công tắc không người chịu trách nhiệm và không hạn dùng');
    expect(doc).toContain('Tắt khẩn cấp phải triển khai lại');
    expect(doc).toContain('Dùng công tắc thay phân quyền');
    expect(doc).toContain('Mặc định bật khi mất kết nối');
  });

  it('hiện trạng thật: chưa sổ công tắc, chưa bật theo cơ sở, chưa tắt khẩn cấp', () => {
    expect(doc).toContain('chưa có sổ đăng ký công tắc tính');
    expect(doc).toContain('chưa có màn hình bật/tắt tính năng theo cơ sở');
    expect(doc).toContain('chưa có cơ chế triển khai từng đợt');
    expect(doc).toContain('chưa có tắt khẩn cấp không cần triển khai lại');
    expect(doc).toContain('chưa có hạn dùng và nhắc');
  });

  it('thiết kế bốn màn hình sổ, chi tiết, đợt triển khai, nợ công tắc', () => {
    for (const term of [
      'Sổ công tắc tính năng',
      'Chi tiết công tắc và phạm vi',
      'Đợt triển khai',
      'Nợ công tắc và nhật ký',
      'Chưa mở',
      'Đang thí điểm',
      'Đang mở rộng',
      'Đã mở toàn hệ thống',
      'Đã tắt khẩn cấp',
      'Đã hết hạn chờ gỡ',
      'Phát hành, Vận hành khẩn cấp, Thí điểm, Quyền dùng',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100%');
    expect(doc).toContain('tối đa 60 giây');
    expect(doc).toContain('dưới 10%');
    expect(doc).toContain('bằng 0');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('docs.oracle.com');
    expect(doc).toContain('england.nhs.uk');
    expect(doc).toContain('banhangvnpt.vn');
    expect(doc).toContain('fpt-is.com');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});

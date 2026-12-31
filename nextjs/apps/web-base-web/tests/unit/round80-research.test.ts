import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round80-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 80 nghiên cứu quản lý nhà cung cấp và bên thứ ba web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-79', () => {
    expect(doc).toContain('`61d6bd690`');
    expect(doc).toContain('`dot-r80-baseweb-research`');
    expect(doc).toContain('quản lý nhà cung cấp và bên thứ ba');
    expect(doc).toContain('vòng 54–79');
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
      'phiên bản danh mục theo thời gian hiệu lực',
      'chứng chỉ hành nghề',
      'hộp thư công việc quản trị',
      'bàn giao ca điện tử',
      'ứng phó sự cố an ninh mạng',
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
      'Nghị định số 356/2025/NĐ-CP',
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

  it('pháp lý phân vai, hợp đồng trước dữ liệu và quyết định tự chọn', () => {
    for (const term of [
      'quyết định tự chọn',
      'khoản 7 đến khoản 10 Điều 2',
      'bên kiểm soát và xử lý',
      'Điều 37',
      'chỉ được tiếp nhận dữ liệu sau khi có hợp đồng',
      'hợp đồng trước dữ liệu',
      '60 ngày kể từ lần chuyển đầu tiên',
      'không bao giờ tự chấm dứt hợp đồng',
      'không tự gửi thông\nbáo tới cơ quan nhà nước',
      'bên xử lý phụ',
      'kế hoạch thoát',
      'Tự khai chưa kiểm chứng',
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
    expect(doc).toContain('xếp hạng nhà cung cấp theo');
    expect(doc).toContain('bản đồ nhiệt rủi ro chỉ dựa vào màu');
  });

  it('hiện trạng thật: chưa sổ đăng ký, chưa bên xử lý phụ, chưa kế hoạch thoát', () => {
    expect(doc).toContain('chưa có sổ đăng ký nhà cung cấp');
    expect(doc).toContain('chưa có\nphân vai pháp lý');
    expect(doc).toContain('chưa có chuỗi bên xử lý phụ');
    expect(doc).toContain('chưa có kế hoạch thoát');
  });

  it('thiết kế sổ đăng ký, bằng chứng, chuỗi xử lý phụ, kế hoạch thoát', () => {
    for (const term of [
      'Sổ đăng ký nhà cung cấp',
      'Hồ sơ nhà cung cấp và bằng chứng',
      'Chuỗi bên xử lý phụ và quyền truy cập',
      'Kế hoạch thoát và chấm dứt',
      'Chưa có hợp đồng',
      'DSPT',
      'Cyber Essentials Plus',
      'Change Healthcare',
      'ISO 27001',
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
    expect(doc).toContain('90 ngày, 30 ngày và 7 ngày');
  });

  it('nguồn phân hạng A B C và phê duyệt senior', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('digital.nhs.uk');
    expect(doc).toContain('supplychain.nhs.uk');
    expect(doc).toContain('oracle.com/corporate/security-practices');
    expect(doc).toContain('intersystems.psdops.com');
    expect(doc).toContain('fpt-is.com');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('senior tự phê duyệt');
  });

  it('không có ký tự CJK và có dấu tiếng Việt', () => {
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});

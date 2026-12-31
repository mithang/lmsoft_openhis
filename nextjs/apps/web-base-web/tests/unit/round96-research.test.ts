import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round96-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 96 nghiên cứu quản trị vòng đời tài khoản nhân viên web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-95', () => {
    expect(doc).toContain('`82a4ba286`');
    expect(doc).toContain('`dot-r96-baseweb-research`');
    expect(doc).toContain('Quản trị vòng đời tài khoản nhân viên');
    expect(doc).toContain('vòng 54–95');
    for (const topic of [
      'chứng nhận quyền định kỳ',
      'mật khẩu và xác thực đa yếu tố',
      'truy cập khẩn cấp phá kính',
      'kiểm soát truy cập theo ca trực',
      'quản trị danh mục thuốc và vật tư y tế',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không khởi động lại dịch vụ');
    expect(doc).toContain('không thay quyết định nhân sự');
  });

  it('phân biệt rõ vòng 62 chứng nhận quyền, vòng 70 mật khẩu, vòng 73 phá kính và vòng 78 ca trực', () => {
    expect(doc).toContain('còn đăng nhập được một ngày cũng là sự');
    expect(doc).toContain('tài khoản còn được tồn tại hay không');
    expect(doc).toContain('đóng quyền thường trực khi người đó rời vị');
    expect(doc).toContain('giới hạn quyền theo vòng đời công tác');
  });

  it('đối chiếu đủ Epic, Oracle, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Oracle Access Governance',
      'Oracle Health EHR',
      'Epic',
      'EMP',
      'SER',
      'MEDITECH Expanse',
      'TrakCare',
      'NHSmail',
      'VNPT HSSK',
      'Viettel HIS',
      'FPT.eHospital',
      'tài khoản mồ côi',
    ]) {
      expect(doc).toContain(name);
    }
    expect(doc).toContain('không công bố công khai');
    expect(doc).toContain('không suy diễn');
    expect(doc).toContain('chưa xác minh văn bản gốc');
    expect(doc).toContain('không bịa thành khẳng định');
  });

  it('pháp lý Việt Nam và quyết định tự chọn đo được', () => {
    for (const term of [
      'Thông tư 13/2025/TT-BYT',
      'hiệu lực từ\n  21/07/2025',
      'Công văn 365/TTYQG-GPQLCL',
      'khoảng thời gian giới',
      'Thông tư 54/2017/TT-BYT',
      'Nghị định 85/2016/NĐ-CP',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'hiệu lực từ 01/01/2026',
      'Nghị định\n  356/2025/NĐ-CP',
      'thông báo trong 72 giờ',
      'quyết định tự chọn',
      'không phải quy định pháp luật',
      'tối đa 4 giờ',
      'tối đa 1 ngày làm việc',
      'tối đa 12 tháng',
      '90 ngày',
      '180 ngày',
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
    expect(doc).toContain('bảng và chữ');
    expect(doc).toContain('không dựa riêng vào màu');
    expect(doc).toContain('tiếng Việt có dấu đầy đủ');
    expect(doc).toContain('bị loại bỏ');
    expect(doc).toContain('Xóa hẳn tài khoản khi nhân viên nghỉ việc');
    expect(doc).toContain('Tái sử dụng tên đăng nhập cho nhân viên mới');
    expect(doc).toContain('Tài khoản cộng tác không ngày hết hạn');
    expect(doc).toContain('Chỉ khóa đăng nhập mà không thu hồi phiên và vai trò');
    expect(doc).toContain('Điều chuyển chỉ cấp thêm quyền mới');
  });

  it('hiện trạng thật: đã có khóa mở khóa thủ công, chưa vòng đời và đối soát', () => {
    expect(doc).toContain('/quan-tri/nguoi-dung');
    expect(doc).toContain('User_SubmitForm');
    expect(doc).toContain('User_DisabledAccount');
    expect(doc).toContain('User_EnabledAccount');
    expect(doc).toContain('chưa có màn hình tổng');
    expect(doc).toContain('chưa có hàng đợi sự kiện nhân sự');
    expect(doc).toContain('chưa có tự');
    expect(doc).toContain('chưa có báo cáo');
    expect(doc).toContain('đối soát tài khoản mồ côi và ngủ đông');
  });

  it('thiết kế bốn màn hình tổng quan, hàng đợi, hồ sơ vòng đời và đối soát', () => {
    for (const term of [
      'Tổng quan vòng đời tài khoản',
      'Hàng đợi sự kiện nhân sự',
      'Hồ sơ vòng đời một tài khoản',
      'Đối soát và tài khoản ngủ đông',
      'hết hạn trong 30 ngày',
      'số giờ trễ',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100% trường hợp');
    expect(doc).toContain('phải bằng 0');
    expect(doc).toContain('tối thiểu 95%');
    expect(doc).toContain('tối đa một phần trăm');
    expect(doc).toContain('bằng 0 chấp nhận');
    expect(doc).toContain('FHIR Practitioner');
  });

  it('nguồn phân hạng A B C, phê duyệt senior và không CJK', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('blogs.oracle.com');
    expect(doc).toContain('vnpt.vn');
    expect(doc).toContain('myhospital.vn');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
    expect(doc).toContain('Residual trung thực còn lại');
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});

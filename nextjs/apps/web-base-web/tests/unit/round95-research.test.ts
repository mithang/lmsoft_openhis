import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round95-research.md'), 'utf8');

const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 95 nghiên cứu quản trị danh mục thuốc và vật tư y tế web-base-web', () => {
  it('ghi đúng nền, nhánh và chủ đề chưa lặp vòng 54-94', () => {
    expect(doc).toContain('`4c8761959`');
    expect(doc).toContain('`dot-r95-baseweb-research`');
    expect(doc).toContain('Quản trị danh mục thuốc và vật tư y tế nền tảng');
    expect(doc).toContain('vòng 54–94');
    for (const topic of [
      'nhập và xuất Excel an toàn',
      'ánh xạ mã chuẩn',
      'phiên bản danh mục theo thời gian hiệu lực',
      'chất lượng dữ liệu danh mục',
      'vòng đời trang thiết bị y tế',
      'quản trị định danh người bệnh và hợp nhất hồ sơ trùng',
    ]) {
      expect(doc).toContain(topic);
    }
    expect(doc).toContain('không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không khởi động lại dịch vụ');
    expect(doc).toContain('không thay quyết định của hội đồng thuốc và điều trị');
  });

  it('phân biệt rõ vòng 64 ánh xạ mã, vòng 75 phiên bản, vòng 82 chất lượng dữ liệu và vòng 90 thiết bị', () => {
    expect(doc).toContain('một dòng danh mục sai sẽ nhân lên mọi đơn thuốc');
    expect(doc).toContain('kiểm tra chuyên ngành dược');
    expect(doc).toContain('không quản trị từng chiếc thiết bị');
    expect(doc).toContain('cổng phê duyệt mà dữ liệu nạp vào');
  });

  it('đối chiếu đủ Epic, Oracle, MEDITECH, TrakCare, NHS và Việt Nam', () => {
    for (const name of [
      'Epic Willow',
      'Oracle Health PharmNet',
      'MEDITECH Expanse Pharmacy',
      'TrakCare Medication Management',
      'TrakCare Pharmacy',
      'dm+d',
      'SCCI0052',
      'SNOMED CT',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'nhìn giống nhau nghe giống nhau',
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
      'Luật Dược số 105/2016/QH13',
      'Thông tư 19/2018/TT-BYT',
      'không ghi tên riêng của thuốc',
      'Thông tư 20/2022/TT-BYT',
      'hiệu lực từ 01/03/2023',
      '1.037 hoạt chất',
      'Thông tư 37/2024/TT-BYT',
      'Thông tư 04/2017/TT-BYT',
      'Thông tư 24/2025/TT-BYT',
      'hiệu lực từ 01/09/2025',
      'Quyết định 7603/QĐ-BYT',
      'phiên bản số 6',
      'Thông tư 52/2017/TT-BYT',
      'quyết định tự chọn',
      'không phải quy định pháp luật',
      'tối đa 5 ngày làm việc',
      'trước 90 ngày',
      'mỗi 6 tháng',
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
    expect(doc).toContain('Thêm thuốc trực tiếp vào danh mục không phê duyệt');
    expect(doc).toContain('Xóa hẳn mặt hàng đã từng kê đơn');
    expect(doc).toContain('Dùng tên thương mại làm khóa chính của danh mục');
    expect(doc).toContain('Một trường đơn vị duy nhất không hệ số chuyển đổi');
    expect(doc).toContain('Chỉ hiện giá không hiện điều kiện thanh toán bảo hiểm y tế');
  });

  it('hiện trạng thật: đã có CRUD danh mục thuốc, chưa cổng phê duyệt và kiểm tra chuyên ngành', () => {
    expect(doc).toContain('/danh-muc-thuoc');
    expect(doc).toContain('SysMedicine_SubmitForm');
    expect(doc).toContain('chưa có màn hình tổng quan quản trị danh mục thuốc và vật tư');
    expect(doc).toContain('chưa có hàng đợi đề xuất');
    expect(doc).toContain('chưa có kiểm tra trùng hoạt chất');
    expect(doc).toContain('chưa có cảnh báo tên');
    expect(doc).toContain('chưa có theo dõi hạn số đăng ký');
    expect(doc).toContain('chưa có màn hình danh mục vật tư y tế riêng');
  });

  it('thiết kế bốn màn hình tổng quan, hàng đợi, hồ sơ mặt hàng và rà soát định kỳ', () => {
    for (const term of [
      'Tổng quan danh mục thuốc và vật tư',
      'Hàng đợi đề xuất và phê duyệt danh mục',
      'Hồ sơ một mặt hàng',
      'Rà soát định kỳ và mã dùng chung',
      'số đăng ký hết hạn trong',
      'tỷ lệ y lệnh ngoài danh mục',
    ]) {
      expect(doc).toContain(term);
    }
  });

  it('P0-P2 đo được với chỉ số cụ thể', () => {
    expect(doc).toContain('### P0');
    expect(doc).toContain('### P1');
    expect(doc).toContain('### P2');
    expect(doc).toContain('100% trường hợp kiểm thử');
    expect(doc).toContain('phải bằng 0');
    expect(doc).toContain('tối thiểu 95%');
    expect(doc).toContain('tối đa một phần trăm');
    expect(doc).toContain('bằng 0 chấp nhận');
    expect(doc).toContain('FHIR Medication');
  });

  it('nguồn phân hạng A B C, phê duyệt senior và không CJK', () => {
    expect(doc).toContain('Hạng A');
    expect(doc).toContain('Hạng B');
    expect(doc).toContain('Hạng C');
    expect(doc).toContain('nhsbsa.nhs.uk');
    expect(doc).toContain('intersystems.com');
    expect(doc).toContain('vnpt.vn');
    expect(doc).toContain('myhospital.vn');
    expect(doc).toContain('Phê duyệt cấu trúc của senior');
    expect(doc).toContain('Senior tự phê duyệt');
    expect(doc).toContain('Residual trung thực còn lại');
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toMatch(/[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
});

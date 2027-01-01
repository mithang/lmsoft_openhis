import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round41-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 41 nghiên cứu hồ sơ sản khoa và liên kết mẹ–sơ sinh web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-40', () => {
    expect(doc).toContain('`ab61ee7bd`');
    expect(doc).toContain('`dot-mrqc-r41-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ sản khoa và liên kết mẹ–sơ sinh như một đối tượng chất lượng độc lập',
    );
  });

  it('neo hiện trạng: chưa liên kết mẹ–con, chưa biểu đồ chuyển dạ, chưa chỉ số', () => {
    for (const s of [
      'chưa có màn hình kiểm tra hồ sơ sản khoa và liên kết mẹ–sơ sinh',
      'chưa có tiêu chí chấm biểu đồ chuyển dạ',
      'chưa có đối soát bản ghi theo dõi tim thai',
      'chưa có kiểm tra định danh sơ sinh và liên kết mẹ–con',
      'chưa có chỉ số chất lượng hồ sơ sản khoa',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('WHO và NHS: vượt ngưỡng ghi đáp ứng, chuẩn hồ sơ sản khoa số, ghi kịp thời', () => {
    for (const s of [
      'Hướng dẫn chăm sóc chuyển dạ năm 2020, thay thế biểu đồ chuyển dạ truyền thống',
      'giới hạn thời gian dựa trên bằng chứng cho từng centimet độ mở cổ tử cung',
      'phải được làm nổi bật kèm đáp ứng tương ứng',
      'Chuẩn hồ sơ sản khoa số của NHS',
      'hạn tuân thủ đầy đủ ngày 30 tháng 12 năm 2025',
      'thông tin trong đó tạo nền cho hồ sơ của trẻ sơ sinh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('tim thai, Apgar, định danh sơ sinh: phân loại có người đọc, Apgar kèm can thiệp, hai định danh', () => {
    for (const s of [
      'khi kết thúc phải ghi phân loại bản ghi và ký xác nhận điện tử',
      'báo cáo ở phút thứ nhất và phút thứ năm cho mọi trẻ',
      'biểu mẫu Apgar mở rộng ghi kèm can thiệp hồi sức đồng thời',
      'điểm Apgar đơn độc không phải bằng chứng ngạt',
      'dùng ít nhất hai định danh khi chăm sóc trẻ sơ sinh',
      'đa thai có cùng họ, nằm viện cùng lúc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: mẹ và bé là một đợt điều trị liên kết', () => {
    for (const s of [
      'Epic có phân hệ sản khoa Stork',
      'Oracle Health triển khai hệ thống quản lý lâm sàng mẹ và sơ sinh tại Ireland',
      'MEDITECH Expanse Labor and Delivery giữ thông tin mẹ và bé liên kết suốt đợt điều trị',
      'TrakCare của InterSystems có phân hệ Maternity',
      'mẹ và bé liên kết hai chiều',
      'Chỉ kết luận phần công khai cho thấy hướng sản phẩm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Quyết định 4128/QĐ-BYT, Thông tư 22/2025/TT-BYT giấy chứng sinh, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Quyết định số 4128/QĐ-BYT ngày 29 tháng 7 năm 2016',
      'biểu đồ chuyển dạ, kiểm tra rau và chăm sóc bà mẹ, trẻ sơ sinh ngày đầu sau đẻ',
      'Thông tư số 22/2025/TT-BYT ngày 28 tháng 6 năm 2025 quy định mẫu, thẩm quyền và thủ tục cấp, cấp lại giấy chứng sinh',
      'giấy chứng sinh lập thành hai bản có giá trị pháp lý như nhau',
      'chưa xác minh gốc từng điều',
      'Không trình bày thời hạn, ngưỡng hay biểu mẫu nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT chưa công bố chi tiết kiểm tra hồ sơ sản khoa', () => {
    for (const s of [
      'VNPT công bố VNPT EMR là hệ thống quản lý dữ liệu hồ sơ bệnh án',
      'Viettel HIS được nguồn giới thiệu bên thứ ba mô tả có quản lý hồ sơ bệnh án điện tử',
      'FPT IS công bố FPT.EMR quản lý vòng đời hồ sơ bệnh án',
      'Cả ba hãng chưa công bố chi tiết kiểm soát chất lượng hồ sơ sản khoa',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: liên kết mẹ–con chặn đóng, vượt ngưỡng có đáp ứng, giấy chứng sinh khớp hồ sơ', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Liên kết mẹ–sơ sinh là tiêu chí chặn đóng kiểm tra hồ sơ sản khoa',
      'đầy ô mà vượt ngưỡng không đáp ứng vẫn là thiếu sót nặng',
      'Mỗi bản ghi theo dõi tim thai phải có phân loại, người đọc, thời điểm đọc và hành động tương ứng',
      'Định danh sơ sinh dùng ít nhất hai định danh',
      'Giấy chứng sinh phải khớp hồ sơ sinh',
      'Không đặt chỉ tiêu một trăm phần trăm ô tích',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra hồ sơ sản khoa theo đợt sinh',
      'Tiêu chí biểu đồ chuyển dạ và đáp ứng vượt ngưỡng',
      'Đối soát liên kết mẹ–sơ sinh và định danh',
      'Sổ bản ghi theo dõi tim thai',
      'Kiểm toán đầy đủ theo hạng mục định kỳ',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]', '[B2]', '[A3]', '[B7]', '[C10]', '[A13]', '[C16]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ sản khoa và liên kết mẹ–sơ sinh');
    expect(doc.length).toBeGreaterThan(9000);
  });
});

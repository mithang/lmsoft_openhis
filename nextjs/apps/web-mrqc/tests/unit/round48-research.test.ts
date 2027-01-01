import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round48-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 48 nghiên cứu chất lượng hồ sơ tim mạch can thiệp web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-47', () => {
    expect(doc).toContain('`319311344`');
    expect(doc).toContain('`dot-mrqc-r48-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ tim mạch can thiệp như một đối tượng chất lượng độc lập',
    );
    expect(doc).toContain('không đo bằng số ca đã thanh toán');
  });

  it('neo hiện trạng: chưa mốc tái tưới máu, chưa tổn thương, chưa stent, chưa kháng kết tập', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ tim mạch can thiệp',
      'chưa có kiểm tra chuỗi mốc thời gian tái tưới máu',
      'chưa có kiểm tra tổn thương theo đoạn mạch',
      'chưa có kiểm tra stent và vật tư can thiệp gồm hãng, dòng stent, đường kính, chiều dài, số lô',
      'chưa có kiểm tra thuốc cản quang và liều bức xạ',
      'chưa có kiểm tra biến chứng và kế hoạch sau can thiệp',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: phân hệ tim mạch và báo cáo có cấu trúc', () => {
    for (const s of [
      'Epic Cupid cho thấy Cupid là hệ thống thông tin tim mạch',
      'sơ đồ tương tác động mạch vành và can thiệp',
      'Oracle Health có dòng sản phẩm tim mạch kế thừa từ Cerner',
      'MEDITECH phù hợp tài liệu tim mạch nội trú',
      'TrakCare là hệ thống thông tin bệnh viện hợp nhất',
      'Chỉ kết luận phần công khai cho thấy hướng sản phẩm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('CathPCI, NHS NICOR, cản quang và kháng kết tập: mẫu số, độ đầy đủ, ngày kết thúc', () => {
    for (const s of [
      'thời gian cửa–bóng dưới chín mươi phút là thước đo quá trình trung tâm',
      'Kiểm toán quốc gia về can thiệp mạch vành qua da của NHS, do NICOR vận hành',
      'độ đầy đủ trên chín mươi lăm phần trăm ở từng nhóm biến',
      'thể tích cản quang dưới ba lần mức lọc cầu thận ước tính',
      'mọi đơn thuốc sau stent cần ngày kết thúc',
      'mẫu số là toàn bộ ca đủ điều kiện kèm lý do loại trừ ghi rõ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Quyết định 2187/QĐ-BYT, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Quyết định số 2187/QĐ-BYT ngày 03 tháng 6 năm 2019 ban hành tài liệu chuyên môn hướng dẫn chẩn đoán và xử trí hội chứng mạch vành cấp',
      'can thiệp mạch vành thì đầu là chiến lược tái tưới máu ưu tiên',
      'chưa xác minh gốc từng điều của Quyết định 2187/QĐ-BYT',
      'Không trình bày mốc chín mươi phút, ngưỡng cản quang, thời gian kháng kết tập hay điều kiện thanh toán nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có nền HIS, chưa chi tiết chất lượng can thiệp', () => {
    for (const s of [
      'Viettel HIS quản lý toàn diện nội trú và ngoại trú',
      'FPT.eHospital tuân thủ tiêu chuẩn Bộ Y tế',
      'VNPT HIS mở rộng nhiều chi nhánh',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ tim mạch can thiệp',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: ca và đợt là đơn vị chấm, stent truy xuất, thuốc có ngày kết thúc', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Ca can thiệp và toàn bộ đợt điều trị mạch vành là hai đơn vị chấm',
      'Phân nhóm chỉ định quyết định đồng hồ áp dụng',
      'Mốc thời gian phải có nguồn và không sửa hồi tố lặng lẽ',
      'Stent là vật liệu cấy ghép vĩnh viễn phải truy xuất theo từng chiếc',
      'Cản quang và bức xạ là phơi nhiễm phải tính lại được',
      'Kháng kết tập tiểu cầu kép là cam kết có ngày kết thúc',
      'Kết cục phải hiệu chỉnh nguy cơ và mẫu số phải đầy đủ',
      'Tổn thương còn lại phải có kế hoạch khép kín',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra ca tim mạch can thiệp',
      'Chuỗi mốc thời gian tái tưới máu',
      'Tổn thương và kết quả theo đoạn mạch',
      'Stent và vật tư truy xuất được',
      'Cản quang, thận và bức xạ',
      'Kháng kết tập tiểu cầu kép có ngày kết thúc',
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
    for (const s of ['[C1]', '[C2]', '[C3]', '[A4]', '[A6]', '[B8]', '[C11]', '[C13]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ tim mạch can thiệp');
    expect(doc.length).toBeGreaterThan(9000);
  });
});

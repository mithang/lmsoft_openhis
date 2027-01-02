import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round82-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 82 nghiên cứu chất lượng hồ sơ điều trị bệnh lao web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`f63f803f5`');
    expect(doc).toContain('`dot-mrqc-r82-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 82/100');
    expect(doc).toContain('DCWriter loại trừ, không tính là đạt');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('vòng 46 lọc máu thận nhân tạo chu kỳ và vòng 61 lọc máu thận nhân tạo đào sâu');
    expect(doc).toContain('Điều trị bệnh lao chưa từng là chủ đề của một vòng nào');
    expect(doc).toContain('Một người bệnh, một đợt điều trị, một kết cục duy nhất');
    expect(doc).toContain('thêm một thuốc đơn độc vào phác đồ đang thất bại');
  });

  it('neo hiện trạng tám mắt xích hồ sơ điều trị lao', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ điều trị lao đối soát chéo tám nguồn',
      'chưa có kiểm tra chẩn đoán có bằng chứng vi khuẩn học',
      'chưa có kiểm tra kháng sinh đồ đủ rifampicin, isoniazid và fluoroquinolone',
      'chưa có kiểm tra phác đồ khớp phân loại kháng thuốc và liều khớp cân nặng',
      'chưa có kiểm tra tuân thủ từng liều, liều bỏ tích lũy và truy tìm khi bỏ hẹn',
      'chưa có kiểm tra âm hóa đờm và nuôi cấy theo lịch tháng',
      'chưa có kiểm tra xét nghiệm nền và giám sát độc tính theo từng thuốc',
      'chưa có kiểm tra người tiếp xúc đã sàng lọc và điều trị dự phòng',
      'chưa có kiểm tra kết cục gán đúng định nghĩa chuẩn',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior, hãng quốc tế và pháp lý chưa xác minh gốc từng điều', () => {
    for (const s of [
      'MRQC chỉ kiểm tra và đối soát hồ sơ điều trị lao, không chọn phác đồ thay bác sĩ chuyên khoa lao',
      'Người được chẩn đoán nhưng không bắt đầu điều trị vẫn nằm trong mẫu số',
      'Cấm thêm một thuốc đơn độc vào phác đồ đang thất bại',
      'ghi hoàn thành cho người gián đoạn từ hai tháng liên tiếp là chơi số',
      'không tạo sổ lao thứ ba nhập tay song song',
      'chưa xác minh gốc từng điều',
      'tuyên bố của hãng chưa xác minh triển khai thật',
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'VITIMES',
      'e-TB Manager',
    ]) expect(doc).toContain(s);
    const decisions = doc.match(/^\d+\. /gm) ?? [];
    expect(decisions.length).toBeGreaterThanOrEqual(10);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi điều trị lao theo từng đợt điều trị',
      'Phát hiện và chẩn đoán',
      'Kháng sinh đồ và phân loại kháng thuốc',
      'Phác đồ và liều',
      'Tuân thủ điều trị',
      'Theo dõi đáp ứng',
      'Giám sát độc tính',
      'Người tiếp xúc và dự phòng',
      'Kết cục và sau điều trị',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[A5]','[A6]','[A7]','[A8]','[B1]','[B2]','[B3]','[B4]','[B5]','[C1]','[C2]','[C3]','[C4]','[C5]','[C6]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ điều trị bệnh lao');
    expect(doc.length).toBeGreaterThan(12000);
  });
});

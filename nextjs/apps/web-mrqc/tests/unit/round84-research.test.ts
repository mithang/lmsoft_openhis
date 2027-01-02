import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round84-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 84 nghiên cứu chất lượng hồ sơ hồi sức sơ sinh web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`a07f0599e`');
    expect(doc).toContain('`dot-mrqc-r84-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 84/100');
    expect(doc).toContain('DCWriter loại trừ, không tính là đạt');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('Hồ sơ hồi sức sơ sinh chưa từng là chủ đề của một vòng nào');
    expect(doc).toContain('Một trẻ, một định danh duy nhất');
    expect(doc).toContain('sai một dấu thập phân là gấp mười lần liều');
  });

  it('neo hiện trạng tám mắt xích hồ sơ hồi sức sơ sinh', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ hồi sức sơ sinh đối soát chéo tám nguồn',
      'chưa có kiểm tra corticosteroid và magnesium sulfate trước sinh, kẹp rốn trì hoãn, nhiệt độ khi nhập khoa trong giờ đầu',
      'chưa có kiểm tra tuổi thai, cân nặng lúc sinh và nguồn nhập làm mẫu số phân tầng',
      'chưa có kiểm tra hỗ trợ hô hấp, surfactant đúng thời điểm và oxy theo mục tiêu',
      'chưa có kiểm tra liều thuốc theo cân nặng hiện tại và kiểm tra hai người cho thuốc nguy cơ cao',
      'chưa có kiểm tra sữa mẹ trong hai ngày đầu, chăm sóc Kangaroo và tăng trưởng theo biểu đồ',
      'chưa có kiểm tra nhiễm khuẩn muộn theo ngày đường truyền trung tâm và viêm ruột hoại tử',
      'chưa có kiểm tra sàng lọc bệnh võng mạc trẻ non tháng đúng hẹn và điều trị trong bảy mươi hai giờ, sàng lọc thính lực khép kín',
      'chưa có kiểm tra hạ thân nhiệt điều trị bắt đầu trong sáu giờ và theo dõi phát triển thần kinh sau ra viện',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior, hãng quốc tế và pháp lý chưa xác minh gốc từng điều', () => {
    for (const s of [
      'MRQC chỉ kiểm tra và đối soát hồ sơ hồi sức sơ sinh, không quyết định chỉ định surfactant',
      'báo cáo thô không phân tầng bị cấm',
      'ghi đã dặn gia đình mà không có hẹn và người chịu trách nhiệm là chưa đạt',
      'chưa xác minh gốc từng điều',
      'chưa xác minh triển khai thật',
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS',
      'BadgerNet',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
    ]) expect(doc).toContain(s);
    const decisions = doc.match(/^\d+\. /gm) ?? [];
    expect(decisions.length).toBeGreaterThanOrEqual(10);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi hồi sức sơ sinh theo từng trẻ',
      'Trước sinh và phòng sinh',
      'Nhập khoa và phân tầng',
      'Hô hấp và oxy',
      'Thuốc và đường truyền',
      'Dinh dưỡng và tăng trưởng',
      'Nhiễm khuẩn và biến chứng',
      'Sàng lọc theo hẹn',
      'Ra viện và theo dõi',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[A5]','[A6]','[A7]','[A8]','[B1]','[B2]','[B3]','[B4]','[B5]','[C1]','[C2]','[C3]','[C4]','[C5]','[C6]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ hồi sức sơ sinh');
    expect(doc.length).toBeGreaterThan(12000);
  });
});

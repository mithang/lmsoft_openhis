import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round83-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 83 nghiên cứu chất lượng hồ sơ thay khớp háng và khớp gối web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`1627d364c`');
    expect(doc).toContain('`dot-mrqc-r83-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 83/100');
    expect(doc).toContain('DCWriter loại trừ, không tính là đạt');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('Thay khớp háng và khớp gối toàn phần chưa từng là chủ đề của một vòng nào');
    expect(doc).toContain('Một người bệnh, một khớp, một bên, một chuỗi implant duy nhất suốt đời');
    expect(doc).toContain('thiếu số sê-ri hoặc số lô là thiếu sót an toàn');
  });

  it('neo hiện trạng tám mắt xích hồ sơ thay khớp', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ thay khớp đối soát chéo tám nguồn',
      'chưa có kiểm tra chỉ định có đau, chức năng nền và điều trị bảo tồn đã thử',
      'chưa có kiểm tra đánh dấu bên và xác minh cấu phần trước mở hộp implant',
      'chưa có kiểm tra kháng sinh dự phòng đúng thời điểm và tranexamic acid đúng liều',
      'chưa có kiểm tra từng cấu phần implant có nhà sản xuất, mã sản phẩm, cỡ, số sê-ri hoặc số lô',
      'chưa có kiểm tra dự phòng huyết khối sau ra viện đủ thời gian',
      'chưa có kiểm tra nhiễm khuẩn quanh khớp giả có chọc hút nuôi cấy',
      'chưa có kiểm tra điểm chức năng sau mổ, thay lại khớp và thu hồi sản phẩm',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior, hãng quốc tế và pháp lý chưa xác minh gốc từng điều', () => {
    for (const s of [
      'MRQC chỉ kiểm tra và đối soát hồ sơ thay khớp, không chọn cấu phần thay phẫu thuật viên',
      'không tính tiền người bệnh cho cấu phần không cấy',
      'ghi lỏng vô khuẩn khi nuôi cấy dương tính là vi phạm tính toàn vẹn chỉ số',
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
    ]) expect(doc).toContain(s);
    const decisions = doc.match(/^\d+\. /gm) ?? [];
    expect(decisions.length).toBeGreaterThanOrEqual(10);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi thay khớp theo từng khớp',
      'Chỉ định',
      'Đánh giá và tối ưu trước mổ',
      'Kế hoạch và xác minh',
      'Trong mổ',
      'Implant truy xuất được',
      'Hậu phẫu sớm',
      'Biến chứng',
      'Theo dõi dài hạn',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[A5]','[A6]','[A7]','[A8]','[B1]','[B2]','[B3]','[B4]','[B5]','[C1]','[C2]','[C3]','[C4]','[C5]','[C6]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ thay khớp háng và khớp gối toàn phần');
    expect(doc.length).toBeGreaterThan(12000);
  });
});

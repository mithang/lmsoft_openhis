import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round79-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 79 nghiên cứu chất lượng hồ sơ hỗ trợ sinh sản web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`cc6176471`');
    expect(doc).toContain('`dot-mrqc-r79-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 79/100');
    expect(doc).toContain('DCWriter loại trừ, không tính là đạt');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('Hỗ trợ sinh sản chưa từng là chủ đề của một vòng nào');
    expect(doc).toContain('sai định danh giao tử hoặc phôi là lỗi không thể sửa hồi tố');
    expect(doc).toContain('phôi trữ đông là cam kết lưu giữ nhiều năm');
    expect(doc).toContain('tỉ lệ thành công công bố là chỉ số dễ bị chơi số nhất');
  });

  it('neo hiện trạng bảy mắt xích hồ sơ hỗ trợ sinh sản', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ hỗ trợ sinh sản đối soát chéo bảy nguồn',
      'chưa có kiểm tra đồng thuận riêng cho điều trị, trữ đông, giao tử hiến và số phận phôi còn dư',
      'chưa có kiểm tra phác đồ kích thích, nguy cơ quá kích buồng trứng',
      'chưa có kiểm tra định danh trước chọc hút và bàn giao mẫu tinh trùng vào labo',
      'chưa có kiểm tra chứng kiến hai người tại các điểm tới hạn của labo phôi học',
      'chưa có kiểm tra số phôi chuyển kèm lý do chuyển hơn một phôi',
      'chưa có kiểm tra tồn kho phôi trữ đông theo vị trí bình và kiểm kê định kỳ',
      'chưa có kiểm tra kết cục sinh sống theo mẫu số chu kỳ, chọc hút và chuyển phôi cùng tỉ lệ thai đa',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior, hãng quốc tế và pháp lý chưa xác minh gốc từng điều', () => {
    for (const s of [
      'MRQC chỉ kiểm tra và đối soát hồ sơ hỗ trợ sinh sản, không quyết phác đồ kích thích',
      'cấm ký bổ sung im lặng không ghi ngày giờ và lý do ghi hồi tố',
      'Danh tính người hiến tách khỏi hồ sơ người nhận theo nguyên tắc ẩn danh',
      'tỉ lệ thai đa là chỉ số an toàn bắt buộc đứng cạnh tỉ lệ sinh sống',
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
    expect(decisions.length).toBeGreaterThanOrEqual(9);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi hỗ trợ sinh sản theo chu kỳ điều trị',
      'Tư vấn và đồng thuận',
      'Kích thích buồng trứng',
      'Chọc hút noãn và thu thập tinh trùng',
      'Labo phôi học và chuỗi hành trình',
      'Chuyển phôi',
      'Trữ đông và số phận phôi',
      'Kết cục và báo cáo',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[A5]','[A6]','[A7]','[A8]','[B1]','[B2]','[B3]','[B4]','[B5]','[C1]','[C2]','[C3]','[C4]','[C5]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ hỗ trợ sinh sản');
    expect(doc.length).toBeGreaterThan(12000);
  });
});

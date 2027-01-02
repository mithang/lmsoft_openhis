import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round80-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 80 nghiên cứu chất lượng hồ sơ giải phẫu bệnh web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`cfe136c6f`');
    expect(doc).toContain('`dot-mrqc-r80-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 80/100');
    expect(doc).toContain('DCWriter loại trừ, không tính là đạt');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('Giải phẫu bệnh chưa từng là chủ đề của một vòng nào');
    expect(doc).toContain('sai định danh bệnh phẩm là chẩn đoán đúng trên người bệnh sai');
    expect(doc).toContain('bệnh phẩm là vật liệu không lấy lại được');
    expect(doc).toContain('báo cáo sửa đổi không xóa bản gốc');
  });

  it('neo hiện trạng bảy mắt xích hồ sơ giải phẫu bệnh', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ giải phẫu bệnh đối soát chéo bảy nguồn',
      'chưa có kiểm tra phiếu gửi thiếu vị trí, bên trái phải, chẩn đoán lâm sàng',
      'chưa có kiểm tra thời gian thiếu máu lạnh từ lúc lấy bệnh phẩm tới lúc cố định',
      'chưa có kiểm tra bệnh phẩm không nhãn, nhãn lệch phiếu',
      'chưa có kiểm tra bản đồ cắt lọc đối soát số cassette, số lam',
      'chưa có kiểm tra đối chiếu cắt lạnh với cắt thường quy và tế bào học với mô học',
      'chưa có kiểm tra báo cáo ung thư đủ trường cấu trúc bắt buộc',
      'chưa có kiểm tra báo cáo sửa đổi nêu lý do và đã thông báo lại',
      'chưa có kiểm tra tồn kho khối nến và lam kính theo vị trí',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior, hãng quốc tế và pháp lý chưa xác minh gốc từng điều', () => {
    for (const s of [
      'MRQC chỉ kiểm tra và đối soát hồ sơ giải phẫu bệnh, không đọc lam thay bác sĩ',
      'Cấm sửa báo cáo im lặng',
      'cấm dừng đồng hồ âm thầm để đạt chuẩn',
      'không đặt mục tiêu bằng không vì mục tiêu đó khuyến khích giấu sửa đổi',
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
      'Bảng đối soát chuỗi giải phẫu bệnh theo ca bệnh phẩm',
      'Chỉ định và phiếu gửi',
      'Lấy và cố định bệnh phẩm',
      'Tiếp nhận và cấp mã',
      'Đại thể và khối lam',
      'Chẩn đoán và xét nghiệm bổ trợ',
      'Báo cáo và sửa đổi',
      'Lưu trữ và cho mượn',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[A5]','[A6]','[A7]','[A8]','[B1]','[B2]','[B3]','[B4]','[B5]','[C1]','[C2]','[C3]','[C4]','[C5]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ giải phẫu bệnh');
    expect(doc.length).toBeGreaterThan(12000);
  });
});

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round78-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 78 nghiên cứu chất lượng hồ sơ đa chấn thương web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`beb13a505`');
    expect(doc).toContain('`dot-mrqc-r78-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 78/100');
    expect(doc).toContain('DCWriter loại trừ, không tính là đạt');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('Đa chấn thương chưa từng là chủ đề của một vòng nào');
    expect(doc).toContain('mốc thời gian tính từ thời điểm bị thương, không phải từ lúc nhập viện');
    expect(doc).toContain('ISS là điểm hồi cứu để so sánh và phân tầng, không phải công cụ quyết định tại giường');
    expect(doc).toContain('sống sót ra viện không phải kết thúc hồ sơ');
  });

  it('neo hiện trạng bảy mắt xích hồ sơ đa chấn thương', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ đa chấn thương đối soát chéo bảy nguồn',
      'chưa có kiểm tra cơ chế, thời điểm bị thương, can thiệp trước viện và mức kích hoạt ê-kíp chấn thương',
      'chưa có kiểm tra khảo sát ban đầu theo thứ tự chảy máu thảm họa, đường thở, hô hấp, tuần hoàn, thần kinh, bộc lộ',
      'chưa có kiểm tra hình ảnh và kiểm soát chảy máu gồm thời điểm chụp cắt lớp, axit tranexamic từ giờ bị thương',
      'chưa có kiểm tra khảo sát thứ cấp, thứ ba và tổn thương bỏ sót',
      'chưa có kiểm tra phẫu thuật kiểm soát tổn thương và hồi sức',
      'chưa có kiểm tra mã hóa AIS, ISS và sổ đăng ký',
      'chưa có kiểm tra kết cục, phục hồi chức năng và bàn giao',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior, hãng quốc tế và pháp lý chưa xác minh gốc từng điều', () => {
    for (const s of [
      'MRQC chỉ kiểm tra và đối soát hồ sơ đa chấn thương, không kích hoạt ê-kíp',
      'cấm ghi đè im lặng bằng giờ nhập viện',
      'Khảo sát thứ ba trong hai mươi bốn giờ là việc bắt buộc có hẹn lại',
      'Sống sót ra viện không đóng hồ sơ',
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
      'Bảng đối soát chuỗi đa chấn thương theo đợt điều trị',
      'Cơ chế và kích hoạt ê-kíp',
      'Khảo sát ban đầu và cầm máu',
      'Hình ảnh và kiểm soát chảy máu',
      'Khảo sát thứ cấp và thứ ba',
      'Phẫu thuật kiểm soát tổn thương và hồi sức',
      'Mã hóa AIS và ISS',
      'Kết cục và phục hồi chức năng',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[A5]','[A6]','[A7]','[A8]','[B1]','[B2]','[B3]','[B4]','[B5]','[C1]','[C2]','[C3]','[C4]','[C5]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ đa chấn thương');
    expect(doc.length).toBeGreaterThan(12000);
  });
});

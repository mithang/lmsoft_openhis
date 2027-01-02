import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round85-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 85 nghiên cứu chất lượng hồ sơ sản khoa chuyên sâu web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`07ae14b1f`');
    expect(doc).toContain('`dot-mrqc-r85-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 85/100');
    expect(doc).toContain('DCWriter loại trừ, không tính là đạt');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('chưa vòng nào lấy các trục quyết định chất lượng sản khoa làm chủ đề chính');
    expect(doc).toContain('Một thai kỳ, một định danh duy nhất');
    expect(doc).toContain('tỉ lệ mổ lấy thai thô không nói lên chất lượng');
  });

  it('neo hiện trạng tám mắt xích hồ sơ sản khoa chuyên sâu', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ sản khoa chuyên sâu đối soát chéo tám nguồn',
      'chưa có kiểm tra kế hoạch sinh theo nguy cơ và chuyển tuyến trước sinh',
      'chưa có kiểm tra chỉ định giục sinh, điểm Bishop và oxytocin theo liều',
      'chưa có kiểm tra biểu đồ chuyển dạ đầy đủ mốc, chỉ định CTG và phân loại CTG theo giờ',
      'chưa có kiểm tra chỉ định mổ lấy thai, phân loại Robson và khoảng quyết định tới khi sinh theo mức khẩn cấp',
      'chưa có kiểm tra lượng máu đo khách quan, gói đáp ứng băng huyết và acid tranexamic trong ba giờ',
      'chưa có kiểm tra thuốc hạ áp cấp cứu và magnesium sulfate đúng cửa sổ trong tiền sản giật nặng và sản giật',
      'chưa có kiểm tra khớp định danh mẹ–con, giấy chứng sinh và bàn giao sơ sinh',
      'chưa có kiểm tra hậu sản, huyết khối, sức khỏe tâm thần sau sinh, tử vong mẹ và ca suýt tử vong',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior, hãng quốc tế và pháp lý chưa xác minh gốc từng điều', () => {
    for (const s of [
      'MRQC chỉ kiểm tra và đối soát hồ sơ sản khoa, không quyết định chỉ định mổ lấy thai',
      'báo cáo tỉ lệ mổ thô không phân nhóm bị cấm',
      'chỉ lưu đường cong là chưa đạt',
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
      'Bảng đối soát chuỗi sản khoa theo từng thai kỳ',
      'Khám thai và phân tầng nguy cơ',
      'Nhập viện và khởi phát chuyển dạ',
      'Chuyển dạ và theo dõi thai',
      'Cách sinh và mổ lấy thai',
      'Giai đoạn ba và băng huyết',
      'Tăng huyết áp và tiền sản giật',
      'Định danh mẹ–con và bàn giao',
      'Hậu sản và kết cục mẹ–con',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[A5]','[A6]','[A7]','[A8]','[B1]','[B2]','[B3]','[B4]','[B5]','[C1]','[C2]','[C3]','[C4]','[C5]','[C6]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ sản khoa chuyên sâu');
    expect(doc.length).toBeGreaterThan(12000);
  });
});

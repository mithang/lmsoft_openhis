import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round76-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 76 nghiên cứu chất lượng hồ sơ xạ trị ung thư web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và phần trùng vòng 50', () => {
    expect(doc).toContain('`5a8dbeb9e`');
    expect(doc).toContain('`dot-mrqc-r76-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 76/100');
    expect(doc).toContain('DCWriter loại trừ, không tính là đạt');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('Vòng 50 đã nghiên cứu kiểm soát chất lượng hồ sơ xạ trị ung thư');
    expect(doc).toContain('vòng này không trình bày lại như chủ đề mới và không nhân đôi tiêu chí của vòng 50');
    expect(doc).toContain('liều kê không phải liều đã chiếu');
    expect(doc).toContain('kiểm tra độc lập không đo bằng số chữ ký đã ký');
    expect(doc).toContain('kết thúc phân liều cuối không phải kết thúc hồ sơ');
  });

  it('neo hiện trạng: giai đoạn, mô phỏng, kế hoạch, kiểm tra độc lập, phân liều, độc tính, bàn giao', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ xạ trị đối soát chéo bảy nguồn',
      'chưa có kiểm tra chỉ định và phân giai đoạn gồm mô bệnh học, hệ và phiên bản phân giai đoạn',
      'chưa có kiểm tra mô phỏng gồm tư thế, dụng cụ cố định, hình ảnh mô phỏng',
      'chưa có kiểm tra kế hoạch liều gồm thể tích đích, cơ quan nguy cấp, tổng liều',
      'chưa có kiểm tra độc lập gồm kiểm tra vật lý y học, kiểm tra độc lập liều',
      'chưa có kiểm tra phân liều thực tế gồm liều từng buổi, liều tích lũy, gián đoạn',
      'chưa có kiểm tra độc tính gồm thang chấm có phiên bản, tách cấp và muộn',
      'chưa có kiểm tra theo dõi, kết cục và bàn giao gồm tóm tắt cuối đợt',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior và pháp lý chưa xác minh gốc từng điều', () => {
    for (const s of [
      'MRQC chỉ kiểm tra và đối soát hồ sơ xạ trị, không lập kế hoạch điều trị',
      'Độc tính cấp và độc tính muộn là hai cửa sổ riêng',
      'chưa xác minh gốc từng điều',
      'tuyên bố của hãng chưa xác minh triển khai thật',
      'Epic',
      'Oracle Health',
      'MEDITECH',
      'TrakCare',
      'NHS',
    ]) expect(doc).toContain(s);
    const decisions = doc.match(/^\d+\. /gm) ?? [];
    expect(decisions.length).toBeGreaterThanOrEqual(9);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng đối soát chuỗi xạ trị theo đợt điều trị',
      'Chỉ định và phân giai đoạn',
      'Mô phỏng',
      'Kế hoạch liều',
      'Kiểm tra độc lập',
      'Phân liều thực tế',
      'Độc tính',
      'Theo dõi và bàn giao',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[A5]','[A6]','[A7]','[A8]','[B1]','[B2]','[B3]','[B4]','[B5]','[B6]','[C1]','[C2]','[C3]','[C4]','[C5]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ xạ trị ung thư');
    expect(doc.length).toBeGreaterThan(12000);
  });
});

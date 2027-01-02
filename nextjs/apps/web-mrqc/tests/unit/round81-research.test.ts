import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round81-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 81 nghiên cứu chất lượng hồ sơ nhãn khoa đục thủy tinh thể web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`72407b604`');
    expect(doc).toContain('`dot-mrqc-r81-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 81/100');
    expect(doc).toContain('DCWriter loại trừ, không tính là đạt');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('Nhãn khoa phẫu thuật đục thủy tinh thể chưa từng là chủ đề của một vòng nào');
    expect(doc).toContain('đúng người, đúng mắt, đúng kính');
    expect(doc).toContain('sai mắt hoặc sai kính là sự kiện không bao giờ được xảy ra');
    expect(doc).toContain('thị lực là kết cục người bệnh cảm nhận được');
    expect(doc).toContain('kính nội nhãn là vật liệu cấy ghép ở lại trong mắt suốt đời');
  });

  it('neo hiện trạng bảy mắt xích hồ sơ ca mổ mắt', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ nhãn khoa đối soát chéo bảy nguồn',
      'chưa có kiểm tra mắt mổ ghi bằng chữ đầy đủ và nhất quán',
      'chưa có kiểm tra sinh trắc học đủ hai mắt',
      'chưa có kiểm tra công thức và hằng số kính khớp mẫu kính',
      'chưa có kiểm tra xác minh đúng người đúng mắt đúng kính',
      'chưa có kiểm tra biên bản mổ ghi biến chứng rách bao sau',
      'chưa có kiểm tra kháng sinh tiền phòng dự phòng viêm nội nhãn',
      'chưa có kiểm tra thị lực trước và sau mổ đo cùng cách, cùng mốc',
      'chưa có kiểm tra truy xuất mẫu kính, công suất, số lô và số sê-ri',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior, hãng quốc tế và pháp lý chưa xác minh gốc từng điều', () => {
    for (const s of [
      'MRQC chỉ kiểm tra và đối soát hồ sơ ca mổ mắt, không tính công suất kính thay phẫu thuật viên',
      'Cấm chép tay số sinh trắc học và công suất kính',
      'Chỉ kính của người bệnh đang mổ mới có mặt trong phòng mổ',
      'Cấm xếp hạng phẫu thuật viên và cơ sở bằng tỉ lệ thô',
      'không đặt mục tiêu bằng không cho biến chứng',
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
      'Bảng đối soát chuỗi ca mổ đục thủy tinh thể theo từng mắt',
      'Chỉ định và quyết định mổ',
      'Sinh trắc học hai mắt',
      'Tính công suất và lựa chọn kính',
      'Xác minh trước mổ',
      'Biên bản mổ phaco',
      'Theo dõi sau mổ',
      'Kết cục và mắt thứ hai',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[A5]','[A6]','[A7]','[A8]','[B1]','[B2]','[B3]','[B4]','[B5]','[C1]','[C2]','[C3]','[C4]','[C5]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ nhãn khoa');
    expect(doc.length).toBeGreaterThan(12000);
  });
});

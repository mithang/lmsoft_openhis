import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round37-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 37 nghiên cứu ghi nhận dị ứng web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-36', () => {
    expect(doc).toContain('`bae57cb5e`');
    expect(doc).toContain('`dot-mrqc-r37-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng ghi nhận dị ứng như một đối tượng chất lượng độc lập',
    );
  });

  it('neo hiện trạng: chưa ghi nhận có cấu trúc, chưa gỡ nhãn, chưa chỉ số', () => {
    for (const s of [
      'chưa có màn hình ghi nhận dị ứng có cấu trúc',
      'chưa có phân loại dị ứng thật và không dung nạp',
      'chưa có quy trình gỡ nhãn dị ứng sai',
      'chưa có chỉ số chất lượng ghi nhận dị ứng',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('khung NICE và NHS: ba trạng thái, không để trống, ghi có mã', () => {
    for (const s of [
      'có dị ứng thuốc, không biết dị ứng, hoặc chưa xác định được',
      'mục dị ứng không bao giờ để trống',
      'ghi nhầm dị ứng penicillin thành penicillamine',
      'ô trống là trạng thái nguy hiểm nhất',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic: nhãn sai, gỡ nhãn có quy trình, cảnh báo bị bỏ qua', () => {
    for (const s of [
      'hơn chín mươi lăm phần trăm nhãn không phản ánh dị ứng thật',
      'gỡ khoảng một nghìn nhãn sai mỗi năm',
      'hơn chín mươi phần trăm cảnh báo dị ứng thuốc bị bỏ qua',
      'chất lượng nhãn quyết định chất lượng cảnh báo',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Oracle Health: vòng đời nhãn, mã phủ định, nguồn ngoài cần đối soát', () => {
    for (const s of [
      'mức nguy hại tiềm tàng',
      'chưa hỏi được thể hiện bằng vắng thông tin',
      'nhãn dị ứng là một bản ghi có vòng đời và nguồn gốc',
      'chỉ kết luận phần công khai chưa cho thấy',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('MEDITECH và TrakCare: từ điển tác nhân, xác minh theo vai trò', () => {
    for (const s of [
      'dị ứng không mã và văn bản tự do không kiểm tra tự động được',
      'mặc định chưa xác minh',
      'xác nhận tại mỗi lần khám mới',
      'cảnh báo khi chỉ định thuốc hoặc thức ăn có thể gây hại',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: chưa xác minh gốc từng điều, cảnh giác dược', () => {
    for (const s of [
      'chưa xác minh gốc từng điều',
      'Thông tư số 12/2025/TT-BYT',
      'Trung tâm Quốc gia về Thông tin thuốc và Theo dõi phản ứng có hại của thuốc',
      'Không trình bày ba trạng thái dị ứng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT chưa công bố chi tiết dị ứng', () => {
    for (const s of [
      'VNPT EMR',
      'Viettel EMR',
      'FPT.eHospital',
      'Cả ba hãng chưa công bố chi tiết ghi nhận dị ứng có cấu trúc',
      'Không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: ba trạng thái, gỡ nhãn có phê duyệt, cảnh báo phân tầng', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Nhãn dị ứng là bản ghi có cấu trúc, không phải dòng chữ tự do',
      'chưa khai thác không bao giờ hiển thị như không dị ứng',
      'Xóa cứng nhãn bị cấm',
      'Gỡ nhãn sai là thủ thuật lâm sàng có phê duyệt',
      'Cảnh báo phân tầng theo mức nguy hại, chống mệt mỏi cảnh báo',
      'Không đặt chỉ tiêu gỡ nhãn theo số lượng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng trạng thái dị ứng ba trạng thái cho MRQC',
      'Biểu mẫu ghi nhận dị ứng có cấu trúc',
      'Quy trình gỡ nhãn dị ứng sai có phê duyệt',
      'Nhận nhãn dị ứng từ cơ sở khác có đối soát thủ công',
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
    for (const s of ['[A1]', '[A3]', '[B4]', '[C5]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng ghi nhận dị ứng và phản ứng có hại');
    expect(doc.length).toBeGreaterThan(9000);
  });
});

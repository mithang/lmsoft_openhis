import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round34-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 34 nghiên cứu quản trị viết tắt hồ sơ web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và ranh giới với vòng 1, 11, 30', () => {
    expect(doc).toContain('`e77f92e8e`');
    expect(doc).toContain('`dot-mrqc-r34-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('chưa vòng nào thiết kế quản trị viết tắt');
    expect(doc).toContain('hệ quản trị viết tắt, ký hiệu và thuật ngữ như một đối tượng chất lượng độc lập');
  });

  it('neo hiện trạng: chưa danh mục cấm, chưa từ điển, chưa quét viết tắt', () => {
    for (const s of [
      'chưa có danh mục viết tắt cấm hay được phép',
      'chưa có từ điển thuật ngữ hồ sơ',
      'chưa có quét phát hiện viết tắt nguy hiểm',
      'chưa có quản trị phím tắt mở rộng hay mẫu câu',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('ISMP và Joint Commission: danh mục cấm ngắn, cơ chế đọc nhầm, áp cả chữ gõ', () => {
    for (const s of [
      'không bao giờ dùng trong mọi trao đổi thông tin y tế',
      'quá liều mười lần trở lên',
      'µg bị đọc thành mg gây quá liều một nghìn lần nên phải viết mcg',
      'danh mục chính thức "không dùng" tối thiểu bắt buộc',
      'chữ gõ tự do trong hồ sơ điện tử',
      'danh mục cấm phải ngắn',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS: danh sách trắng, mở rộng lần đầu, danh mục theo chuyên khoa', () => {
    for (const s of [
      'hồ sơ không có viết tắt bất cứ khi nào có thể',
      'viết đầy đủ ở lần dùng đầu tiên trong đợt chăm sóc đó',
      'không viết tắt hay chữ cái đầu trừ khi nằm trong danh mục được tổ chức phê duyệt',
      'viết tắt không có trong danh sách thì không được dùng',
      'mô hình NHS là danh sách trắng',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: phím tắt chuẩn, bằng chứng mỏng', () => {
    for (const s of [
      'SmartPhrases hay dot phrases',
      'Oracle Health PowerChart có Auto Text',
      'quick text và các mẫu thường dùng lưu sẵn',
      'Không suy diễn tính năng chưa thấy',
      'chỉ kết luận phần công khai chưa cho thấy',
      'nội dung lưu luôn là chữ mở rộng đầy đủ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('tên thuốc giống nhau: chữ hoa phân biệt FDA và ISMP, không viết tắt tên thuốc', () => {
    for (const s of [
      'chữ hoa phân biệt (tall man lettering)',
      'vinBLAStine và vinCRIStine',
      'tên thuốc trong y lệnh, đơn thuốc và ghi chép không bao giờ được viết tắt',
      'xây từ danh mục thuốc đang dùng tại bệnh viện',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: luật KBCB, thông tư 32 và 13, dự thảo chưa ban hành, chưa xác minh gốc', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Thông tư số 32/2023/TT-BYT',
      'Thông tư số 13/2025/TT-BYT',
      'là dự thảo, chưa phải văn bản ban hành, tuyệt đối không trích như luật đang có hiệu lực',
      'không sử dụng chữ viết tắt trong tài liệu cung cấp cho người bệnh',
      'chưa xác minh gốc',
      'Không trình bày danh mục cấm, ngưỡng cảnh báo hay hạn rà soát đề xuất trong tài liệu này như yêu cầu pháp luật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('thực hành và hãng Việt Nam: bảng viết tắt bệnh viện, ba hãng chưa công bố', () => {
    for (const s of [
      'không viết tắt ngoài quy định của Bộ Y tế và bảng viết tắt do bệnh viện ban hành',
      'không viết tắt ngoài danh mục cho phép',
      'VNPT HIS, FPT.eHospital và Viettel HIS',
      'Cả ba hãng chưa công bố danh mục viết tắt cấm hay được phép',
      'Không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: ba lớp danh mục, một viết tắt một nghĩa, không hồi tố', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Ba lớp danh mục, không cấm mọi viết tắt và không thả tự do',
      'phím tắt tự nó không bao giờ xuất hiện trong hồ sơ',
      'Một viết tắt một nghĩa trong toàn viện, xung đột là cấm hoặc mở rộng bắt buộc',
      'không chấm hồi tố theo danh mục mới',
      'Số, đơn vị và dấu thập phân là dữ liệu cấu trúc, không phải chữ tự do',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('tài liệu người bệnh, phím tắt đăng ký, ba tầng kiểm tra, đo lường công bằng', () => {
    for (const s of [
      'Tài liệu cung cấp cho người bệnh không có viết tắt',
      'Phím tắt cá nhân phải đăng ký và bị rà soát như mẫu câu dùng chung',
      'Ba tầng kiểm tra, không tự sửa hồ sơ đã ký',
      'Đo lường công bằng, không chơi số',
      'lỗi viết tắt cấm trên một nghìn mục ghi',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Danh mục cấm tuyệt đối Việt hóa và danh mục được phép khởi đầu',
      'Quét lỗi viết tắt cho MRQC',
      'Chặn cứng danh mục cấm trong y lệnh và đơn thuốc',
      'Sổ đăng ký phím tắt mở rộng cá nhân và dùng chung',
      'Chữ hoa phân biệt tên thuốc giống nhau',
      'Bảng chỉ số viết tắt',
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
    for (const s of ['[A1]', '[A7]', '[B3]', '[C5]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('quản trị viết tắt, ký hiệu và thuật ngữ trong hồ sơ bệnh án');
    expect(doc.length).toBeGreaterThan(9000);
  });
});

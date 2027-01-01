import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round38-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 38 nghiên cứu tài liệu phẫu thuật web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-37', () => {
    expect(doc).toContain('`b9d68d8af`');
    expect(doc).toContain('`dot-mrqc-r38-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng tài liệu phẫu thuật như một đối tượng chất lượng độc lập',
    );
  });

  it('neo hiện trạng: chưa bảng kiểm ba giai đoạn, chưa kiểm đếm, chưa chỉ số', () => {
    for (const s of [
      'chưa có màn hình kiểm tra bảng kiểm an toàn phẫu thuật ba giai đoạn',
      'chưa có đối soát kiểm đếm gạc, kim, dụng cụ',
      'chưa có truy xuất vật liệu cấy ghép theo nhà sản xuất, mã hàng, số lô',
      'chưa có chỉ số chất lượng tài liệu phẫu thuật',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('WHO và bằng chứng tuân thủ: ba giai đoạn, đầy đủ thấp hơn tuân thủ', () => {
    for (const s of [
      'trước gây mê, trước rạch da và trước khi người bệnh rời phòng mổ',
      'tính đầy đủ chỉ khoảng năm mươi mốt phần trăm',
      'tuân thủ trên giấy và tuân thủ quan sát thật là hai đại lượng khác nhau',
      'giai đoạn rời phòng mổ là nơi yếu nhất',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS: sai vị trí, sai vật liệu cấy, quên dị vật, cả ngoài phòng mổ', () => {
    for (const s of [
      'phẫu thuật sai vị trí, sai vật liệu cấy ghép hoặc bộ phận giả, và quên dị vật sau thủ thuật',
      'phạm vi kiểm tra của MRQC không được giới hạn ở phòng mổ',
      'Vật cố ý để lại có kế hoạch lấy ra sau chỉ được loại trừ khi ghi rõ trong hồ sơ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: trường cấu trúc, giới hạn bằng chứng', () => {
    for (const s of [
      'Epic có OpTime',
      'Oracle Health bao phủ tài liệu quanh phẫu thuật',
      'MEDITECH Expanse có mẫu tài liệu theo từng thủ thuật',
      'độ trễ giữa kết thúc ca mổ và ký biên bản là chỉ số chất lượng đo được',
      'không trình bày TrakCare như bằng chứng cho bất kỳ tiêu chí cụ thể nào',
      'Chỉ kết luận phần công khai chưa cho thấy',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Quyết định 7482, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Quyết định số 7482/QĐ-BYT ngày 18 tháng 12 năm 2018',
      'ngăn ngừa để quên dụng cụ và vật tư tiêu hao tại vị trí phẫu thuật',
      'chưa xác minh gốc từng điều',
      'Không trình bày thời hạn ký biên bản',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT chưa công bố chi tiết kiểm tra phẫu thuật', () => {
    for (const s of [
      'VNPT EMR',
      'Viettel Digital Hospital',
      'FPT.eHospital có phân hệ quản lý phòng mổ',
      'Cả ba hãng chưa công bố chi tiết kiểm soát chất lượng tài liệu phẫu thuật',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: ba sự kiện, chênh lệch đếm chặn đóng, cấy ghép có cấu trúc', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Bảng kiểm an toàn là ba sự kiện có thời điểm và người xác nhận theo vai trò, không phải một ô tích duy nhất',
      'Chênh lệch kiểm đếm gạc kim dụng cụ chưa giải quyết là thiếu sót mức cao nhất và chặn đóng kiểm tra hồ sơ',
      'Vật liệu cấy ghép là bản ghi có cấu trúc truy xuất theo lô, không phải dòng chữ trong biên bản',
      'Không đặt chỉ tiêu một trăm phần trăm ô tích',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra bảng kiểm an toàn ba giai đoạn cho MRQC',
      'Đối soát kiểm đếm và bệnh phẩm',
      'Sổ truy xuất vật liệu cấy ghép',
      'Mở rộng phạm vi thủ thuật xâm lấn ngoài phòng mổ',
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
    for (const s of ['[A1]', '[A5]', '[B7]', '[C9]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng tài liệu phẫu thuật và thủ thuật xâm lấn');
    expect(doc.length).toBeGreaterThan(9000);
  });
});

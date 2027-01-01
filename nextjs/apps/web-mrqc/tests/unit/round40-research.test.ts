import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round40-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 40 nghiên cứu hồ sơ gây mê hồi sức web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-39', () => {
    expect(doc).toContain('`9ca1a4282`');
    expect(doc).toContain('`dot-mrqc-r40-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ gây mê hồi sức như một đối tượng chất lượng độc lập',
    );
  });

  it('neo hiện trạng: chưa ba giai đoạn, chưa đối soát trục thời gian, chưa chỉ số', () => {
    for (const s of [
      'chưa có màn hình kiểm tra hồ sơ gây mê hồi sức ba giai đoạn',
      'chưa có đối soát bản ghi trong mổ theo trục thời gian',
      'chưa có kiểm tra hồi tỉnh và bàn giao',
      'chưa có chỉ số chất lượng hồ sơ gây mê hồi sức',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('ASA và NHS: ba giai đoạn, không nhân bản, chấm theo hạng mục', () => {
    for (const s of [
      'ba giai đoạn: trước gây mê, trong mổ hoặc trong thủ thuật, và sau gây mê',
      'không cần nhân bản vào đánh giá trước gây mê',
      'phân loại tình trạng thể chất ASA kèm tình trạng cấp cứu',
      'biểu đồ gây mê là một phần không tách rời của việc thực hiện gây mê an toàn theo thời gian thực',
      'hai mươi bảy điểm chính',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('AIMS: dữ liệu máy giảm ghi thiếu, sự kiện bất thường ghi thủ công bỏ sót', () => {
    for (const s of [
      'hệ thống thông tin quản lý gây mê được phát triển từ thập niên 1980–1990',
      'mười sáu nghìn không trăm mười chín hồ sơ gây mê điện tử',
      'năm phẩy bảy phần trăm người bệnh trong khi phát hiện tự động tìm thấy ở mười tám phẩy bảy phần trăm',
      'sự phụ thuộc vào văn xuôi tự do',
      'không đưa mọi thành phần mong muốn lên một trang khiến người dùng bỏ sót',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: hồ sơ gây mê là dòng thời gian ca mổ', () => {
    for (const s of [
      'Epic có mô-đun gây mê trong bộ quanh phẫu thuật',
      'Oracle Health có phần mềm gây mê với quy trình ghi chép quanh phẫu thuật có hướng dẫn',
      'MEDITECH Expanse có phân hệ quanh phẫu thuật hỗ trợ hồ sơ gây mê',
      'TrakCare của InterSystems có phân hệ phòng mổ ghi chi tiết ca phẫu thuật và gây mê',
      'hồ sơ gây mê là dòng thời gian của ca mổ chứ không phải tờ phiếu rời',
      'Chỉ kết luận phần công khai cho thấy hướng sản phẩm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Thông tư 13/2012/TT-BYT, phiếu gây mê hồi sức, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Thông tư số 13/2012/TT-BYT ngày 20 tháng 8 năm 2012 hướng dẫn công tác gây mê - hồi sức',
      'khám trước gây mê, gây mê, hồi tỉnh, hồi sức ngoại khoa và chống đau',
      'Mẫu phiếu gây mê hồi sức',
      'chưa xác minh gốc từng điều',
      'Không trình bày thời hạn, ngưỡng hay biểu mẫu nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT chưa công bố chi tiết kiểm tra hồ sơ gây mê', () => {
    for (const s of [
      'VNPT HIS là giải pháp quản lý bệnh viện',
      'Viettel HIS được các nguồn giới thiệu bên thứ ba mô tả có quản lý phẫu thuật, thủ thuật',
      'FPT.eHospital 2.0+ được FPT IS công bố gồm HIS, LIS, RIS, PACS, EMR',
      'Cả ba hãng chưa công bố chi tiết kiểm soát chất lượng hồ sơ gây mê hồi sức',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: thiếu giai đoạn chặn đóng, gây tê vùng vẫn đánh giá đường thở, dữ liệu máy phải xác thực', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'thiếu hẳn một giai đoạn là thiếu sót mức cao nhất và chặn đóng kiểm tra hồ sơ',
      'gây tê vùng vẫn phải có đánh giá đường thở',
      'Dữ liệu máy tự động không tự động được coi là đúng',
      'Cấp cứu giải thích việc rút gọn khám trước gây mê và ghi chép muộn, không xóa yêu cầu ghi chép',
      'Không đặt chỉ tiêu một trăm phần trăm ô tích',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra hồ sơ gây mê hồi sức ba giai đoạn',
      'Sổ sự kiện bất thường và khép kín xử trí',
      'Kiểm tra hồi tỉnh, bàn giao và đánh giá sau gây mê',
      'Kiểm toán đầy đủ theo hạng mục định kỳ',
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
    for (const s of ['[A1]', '[A2]', '[B6]', '[C12]', '[A13]', '[C17]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ gây mê hồi sức ba giai đoạn');
    expect(doc.length).toBeGreaterThan(9000);
  });
});

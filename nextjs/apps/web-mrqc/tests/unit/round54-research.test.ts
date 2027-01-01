import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round54-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 54 nghiên cứu chất lượng hồ sơ gây mê hồi sức chu phẫu web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-53', () => {
    expect(doc).toContain('`94b0401c8`');
    expect(doc).toContain('`dot-mrqc-r54-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('không đụng file kiểm kê S6');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ gây mê–hồi sức chu phẫu như một đối tượng chất lượng độc lập',
    );
    expect(doc).toContain('không đo bằng số ca đã gây mê hay số phiếu đã ký');
  });

  it('neo hiện trạng: chưa tiền mê, đồng thuận, checklist, ghi chép, PACU, biến cố, bàn giao', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ gây mê–hồi sức chu phẫu',
      'chưa có kiểm tra đánh giá tiền mê',
      'chưa có kiểm tra đồng thuận gây mê',
      'chưa có kiểm tra checklist an toàn phẫu thuật',
      'chưa có kiểm tra ghi chép gây mê theo dòng thời gian',
      'chưa có kiểm tra hồi tỉnh và PACU',
      'chưa có kiểm tra biến cố gây mê',
      'chưa có kiểm tra bàn giao có cấu trúc',
      'chưa có kiểm tra theo dõi sau mổ',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('WHO checklist: sign in, time out, sign out, điều phối viên xác nhận trước khi đi tiếp', () => {
    for (const s of [
      'trước khởi mê gọi là sign in, trước rạch da gọi là time out',
      'trước khi người bệnh rời phòng mổ gọi là sign out',
      'một điều phối viên checklist phải xác nhận ê-kíp đã hoàn thành',
      'dụng cụ, gạc và kim được đếm',
      'phát hiện tích bù sau mốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: dòng thời gian ca mổ, bàn giao có cấu trúc', () => {
    for (const s of [
      'Epic Anesthesia',
      'đánh giá trước thủ thuật tới bàn giao PACU',
      'làn biến cố cho khởi mê, đặt ống, rạch da, tỉnh mê và rút ống',
      'báo cáo bàn giao từ phòng mổ sang hồi sức tích cực nhúng trong Epic',
      'Oracle Health SurgiNet',
      'MEDITECH công bố Expanse Surgical Services ghi chép toàn bộ đợt chu phẫu từ trước mổ tới PACU',
      'InterSystems công bố TrakCare Operating Theatres',
      'không chấm rời từng phiếu',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS PACU: rời hồi tỉnh theo tiêu chí, Aldrete, không theo đồng hồ', () => {
    for (const s of [
      'ngừng oxy tối thiểu mười lăm phút trước khi rời',
      'nhiệt độ khi rời trên ba mươi sáu độ C',
      'theo dõi ba mươi phút từ liều thuốc giải cuối',
      'điểm Aldrete sửa đổi gồm năm mục',
      'tổng chín tới mười',
      'rời PACU sớm vì hết giờ, thiếu giường hoặc hết ca trực',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Thông tư 13/2012/TT-BYT, phiếu gây mê, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Thông tư 13/2012/TT-BYT của Bộ Y tế hướng dẫn công tác gây mê - hồi sức',
      'khám trước gây mê, gây mê, hồi tỉnh, hồi sức ngoại khoa và chống đau',
      'ASA, dạ dày đầy hoặc cấp cứu, Mallampati, dị ứng',
      'chưa xác minh gốc từng điều của Thông tư 13/2012/TT-BYT',
      'Không trình bày cơ cấu khoa, định nghĩa, trường phiếu hay ngưỡng nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có HIS EMR, chưa chi tiết chất lượng hồ sơ gây mê', () => {
    for (const s of [
      'VNPT công bố VNPT EMR',
      'FPT công bố FPT.EMR',
      'không tìm thấy công bố chính thức mới riêng về gây mê chu phẫu',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ gây mê–hồi sức',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: chuỗi chu phẫu, tiền mê sinh kế hoạch, checklist chống tích bù, PACU tiêu chí', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Chuỗi chu phẫu là đơn vị chấm, không phải phiếu gây mê',
      'Đánh giá tiền mê phải sinh kế hoạch, không chỉ ghi ASA',
      'Đồng thuận vô cảm là cổng riêng trước khởi mê',
      'Checklist ba thời điểm là ba cổng thời gian, chống tích bù',
      'Ghi chép gây mê phải khớp thuốc, dịch, máu và máy',
      'Rời PACU theo tiêu chí từng mục, không theo đồng hồ',
      'Biến cố gây mê phải đi tới kết cục',
      'Bàn giao là sản phẩm có cấu trúc có người nhận',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không điều hành phòng mổ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi gây mê chu phẫu',
      'Đánh giá tiền mê và kế hoạch vô cảm',
      'Đồng thuận gây mê',
      'Checklist an toàn phẫu thuật ba thời điểm',
      'Ghi chép gây mê theo dòng thời gian',
      'Hồi tỉnh và PACU theo tiêu chí',
      'Biến cố gây mê tới kết cục',
      'Bàn giao có cấu trúc',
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
    for (const s of ['[A1]', '[B2]', '[C3]', '[B4]', '[C6]', '[C7]', '[A8]', '[B9]', '[C10]', '[C12]', '[C13]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ gây mê–hồi sức chu phẫu');
    expect(doc.length).toBeGreaterThan(9000);
  });
});

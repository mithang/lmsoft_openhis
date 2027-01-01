import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round12-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 12 nghiên cứu quản trị AI hỗ trợ kiểm tra hồ sơ web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 11', () => {
    expect(doc).toContain('`b9040e037`');
    expect(doc).toContain('`dot-mrqc-r12-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 12 không lặp lại mười một chủ đề đó');
  });

  it('đặt vấn đề: bịa bằng chứng, thiên lệch tự động hóa, trôi mô hình, AI ngoài kiểm soát', () => {
    for (const s of [
      'Bịa nội dung và bịa bằng chứng',
      'thiên lệch tự động hóa',
      'Trôi mô hình và đổi phiên bản lặng lẽ',
      'Rò rỉ dữ liệu qua nhà cung cấp và AI ngoài kiểm soát',
      'Không truy vết được quyết định',
      'AI chỉ gợi ý kèm bằng chứng trích từ hồ sơ, con người có tên mới được kết luận và đóng thiếu sót',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS và WHO/PDSQI-9: hồ sơ an toàn, DPIA, thiết bị y tế loại 1, thang chín mục', () => {
    for (const s of [
      'NHS England',
      'DCB0160',
      'đánh giá tác động bảo vệ dữ liệu (DPIA)',
      'thiết bị y tế loại 1 của MHRA',
      'Tổ chức Y tế Thế giới',
      'hơn 40 khuyến nghị',
      'PDSQI-9 gồm chín mục',
      'không bao giờ để máy tự cấp chứng chỉ cho máy',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic và Oracle: AI soạn nháp gợi ý trong luồng, bác sĩ rà soát và ký', () => {
    for (const s of [
      'Epic',
      'NoteReader CDI',
      'Chưa xác minh gốc hiệu quả',
      'Oracle Health',
      'Clinical AI Agent',
      'bác sĩ rà soát và ký',
      'chưa xác minh gốc độc lập',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('MEDITECH, TrakCare/IntelliCare và hãng Việt Nam ghi rõ giới hạn bằng chứng gốc', () => {
    for (const s of [
      'MEDITECH',
      'không dùng dữ liệu của bệnh viện thí điểm hay của MEDITECH để xây dựng mô hình nền',
      'InterSystems',
      'TrakCare hiện tại không bao gồm AI',
      'IntelliCare',
      'VNPT HIS',
      'Viettel HIS',
      'FPT.eHospital',
      'Chưa thấy bằng chứng công khai kiểm chứng được ở VNPT HIS, Viettel HIS và FPT.eHospital',
      'không phải sản phẩm chính thức của VNPT',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Luật AI 134/2025, Luật dữ liệu cá nhân 91/2025, TT46/2018', () => {
    for (const s of [
      'Luật Trí tuệ nhân tạo số 134/2025/QH15',
      'có hiệu lực từ ngày 01/3/2026',
      'ba mức rủi ro cao, trung bình và thấp',
      'chưa xác minh văn bản gốc của hai văn bản đó',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'tình trạng sức khỏe là dữ liệu cá nhân nhạy cảm',
      'Luật Khám bệnh, chữa bệnh 2023',
      'Thông tư 46/2018/TT-BYT về hồ sơ bệnh án điện tử',
      'chữ ký số của người chịu trách nhiệm nội dung',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 sổ đăng ký, không tự kết luận, trích nguồn, ranh giới dữ liệu, kiểm thử vàng', () => {
    for (const s of [
      'Sổ đăng ký trường hợp dùng AI và phân loại rủi ro bằng văn bản',
      'AI không tự kết luận, không tự ghi hồ sơ, mọi đầu ra có nhãn AI',
      'Bằng chứng trích nguồn cho từng gợi ý',
      'Ranh giới dữ liệu và chống AI ngoài kiểm soát',
      'Bộ kiểm thử vàng tiếng Việt và ngưỡng dừng khẩn cấp',
      '0 thiếu sót đóng bởi AI',
      '100% gợi ý đã hiển thị có đoạn trích nguồn và phiên bản mô hình',
      '0 hồ sơ gửi tới nhà cung cấp chưa phê duyệt',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
  });

  it('đề xuất P1 giám sát trôi, đào tạo, đo hiệu quả; P2 xếp ưu tiên, tóm tắt dọc, tại chỗ', () => {
    for (const s of [
      'Giám sát trôi mô hình và hậu kiểm mẫu',
      'Đào tạo chống thiên lệch tự động hóa cho người kiểm tra',
      'Đo hiệu quả thật thay vì tin tuyên bố hãng',
      'AI xếp ưu tiên hàng đợi kiểm tra',
      'Tóm tắt dọc nhiều đợt điều trị cho người kiểm tra',
      'Mô hình chạy tại chỗ và so sánh liên cơ sở',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P1');
    expect(doc).toContain('P2');
  });

  it('mẫu 3 một xanh #003087, senior tự phê duyệt, nguồn A/B/C, không CJK, có residual', () => {
    expect(doc).toContain('#003087');
    expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình');
    expect(doc).toContain('nền trắng nghiêm túc');
    expect(doc).toContain('Quyết định senior tự phê duyệt');
    expect(doc).toContain('AI trong web-mrqc là người kiểm tra thứ hai không có quyền ký');
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('quản trị trí tuệ nhân tạo hỗ trợ kiểm tra chất lượng hồ sơ bệnh án');
    expect(doc.length).toBeGreaterThan(8000);
  });
});

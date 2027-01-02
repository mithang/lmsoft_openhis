import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round67-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 67 nghiên cứu chất lượng hồ sơ chăm sóc giảm nhẹ và cuối đời web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`998447816`');
    expect(doc).toContain('`dot-mrqc-r67-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 67/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('Chưa có vòng riêng cho chăm sóc giảm nhẹ và cuối đời');
    expect(doc).toContain('không đo bằng số phiếu hội chẩn giảm nhẹ đã lập hay tỷ lệ tử vong tại nhà trên báo cáo');
  });

  it('neo hiện trạng: nhận diện, mục tiêu, nguyện vọng, triệu chứng, thuốc dự phòng, bàn giao', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ chăm sóc giảm nhẹ và cuối đời',
      'chưa có kiểm tra nhận diện nhu cầu giảm nhẹ gồm tiêu chí kích hoạt theo bệnh tiến triển',
      'chưa có kiểm tra trao đổi mục tiêu chăm sóc gồm hiểu biết của người bệnh về bệnh',
      'chưa có kiểm tra nguyện vọng và người đại diện gồm văn bản nguyện vọng trước',
      'chưa có kiểm tra đánh giá triệu chứng lặp lại gồm đau, khó thở, buồn nôn',
      'chưa có kiểm tra thuốc giảm đau và thuốc dự phòng gồm opioid nền và liều cứu hộ',
      'chưa có kiểm tra kế hoạch những ngày cuối gồm nhận diện giai đoạn hấp hối',
      'chưa có kiểm tra bàn giao về nhà và cộng đồng gồm tóm tắt kế hoạch',
      'chưa có kiểm tra khép kín sau tử vong gồm xác nhận tử vong',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: nơi tập trung nguyện vọng và nhận diện sớm', () => {
    for (const s of [
      'mô đun Advance Care Planning là vị trí chuyên biệt trong hồ sơ điện tử',
      'tỷ lệ lượt điều trị có ghi chép truy cập được trong ACP Navigator tăng từ 28,1 phần trăm lên 41,6 phần trăm',
      'Oracle Health công bố giải pháp Palliative Care cho nội trú cấp tính',
      'thuật toán nhận diện sớm cảnh báo dựa trên biến cố lâm sàng đủ điều kiện hoặc sử dụng dịch vụ cao',
      'MEDITECH công bố tích hợp MyDirectives trong Expanse',
      'InterSystems TrakCare, hệ thống thông tin bệnh viện hợp nhất',
      'kế hoạch cuối đời chỉ có giá trị khi dịch vụ khẩn cấp và tuyến cộng đồng đọc được',
    ]) expect(doc).toContain(s);
  });

  it('NHS ReSPECT, NICE và WHO: khuyến nghị, thuốc dự phòng cá thể hóa, opioid thiết yếu', () => {
    for (const s of [
      'ReSPECT không phải văn bản pháp lý ràng buộc tự thân mà là bản ghi khuyến nghị lâm sàng',
      'Hướng dẫn NICE NG31 về chăm sóc người lớn hấp hối những ngày cuối yêu cầu cách tiếp cận cá thể hóa khi kê thuốc dự phòng',
      'tỷ lệ người lớn được nhận diện ở những ngày cuối có nhu cầu kê đơn được đánh giá và được kê thuốc dự phòng với chỉ định, liều và đường dùng cá thể hóa',
      'đau và khó thở là hai triệu chứng thường gặp và nghiêm trọng nhất',
      'mỗi năm ước tính 56,8 triệu người cần chăm sóc giảm nhẹ',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Quyết định 183, Luật Khám bệnh chữa bệnh, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Quyết định 183/QĐ-BYT ngày 25 tháng 1 năm 2022 ban hành Hướng dẫn chăm sóc giảm nhẹ',
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'chưa xác minh gốc từng điều của Quyết định 183/QĐ-BYT',
      'chưa xác minh gốc từng điều của Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Không trình bày điều khoản, ngưỡng triệu chứng, thời hạn rà soát kế hoạch',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: VNPT, FPT, Viettel và khoảng trống công bố chuyên sâu', () => {
    for (const s of [
      'VNPT-HIS được giới thiệu là phần mềm quản lý khám chữa bệnh',
      'FPT.eHospital 2.0 là hệ thống quản lý bệnh viện thông minh',
      'Viettel công bố giải pháp bệnh án điện tử hướng bệnh viện không giấy tờ',
      'chưa thấy hãng Việt Nam nào công bố chuyên sâu mô đun chăm sóc giảm nhẹ',
      'công bố tiếp thị của hãng và bài tổng hợp, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi nguyện vọng, nơi tập trung, ba lớp, triệu chứng, thuốc dự phòng, bàn giao', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi nguyện vọng tới chăm sóc thực tế là đơn vị chấm, không phải phiếu hội chẩn giảm nhẹ',
      'Nguyện vọng có một nơi tập trung duy nhất, có phiên bản và lịch rà soát',
      'Phân biệt ba lớp: nguyện vọng của người bệnh, khuyến nghị của bác sĩ và y lệnh có hiệu lực',
      'Nhận diện nhu cầu giảm nhẹ do hệ thống gợi ý bằng tiêu chí minh bạch, con người xác nhận hoặc bác bỏ có lý do',
      'Triệu chứng chấm theo thang chuẩn lặp lại và mức thay đổi sau can thiệp',
      'Thuốc dự phòng chỉ đạt khi cá thể hóa chỉ định, liều, đường dùng và điều kiện dùng',
      'Bàn giao về nhà chỉ khép kín khi tuyến nhận và gia đình xác nhận đã nhận kế hoạch',
      'MRQC chỉ kiểm tra và đối soát hồ sơ chăm sóc giảm nhẹ, không điều hành chăm sóc giảm nhẹ và không quyết định thay lâm sàng',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi chăm sóc giảm nhẹ theo người bệnh',
      'Nhận diện nhu cầu giảm nhẹ',
      'Mục tiêu chăm sóc và nguyện vọng',
      'Triệu chứng và thuốc',
      'Kế hoạch những ngày cuối',
      'Bàn giao về nhà và cộng đồng',
      'Khớp nguyện vọng với chăm sóc thực tế',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[B1]','[B2]','[B3]','[B4]','[C5]','[C6]','[C7]','[A8]','[C9]','[A10]','[A11]','[A12]','[A13]','[B14]','[C15]','[C16]','[C17]','[C18]','[C19]','[C20]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ chăm sóc giảm nhẹ và cuối đời');
    expect(doc.length).toBeGreaterThan(12000);
  });
});

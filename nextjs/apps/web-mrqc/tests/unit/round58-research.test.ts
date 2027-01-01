import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round58-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 58 nghiên cứu chất lượng hồ sơ phục hồi chức năng ICF SMART web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 51', () => {
    expect(doc).toContain('`352f9272b`');
    expect(doc).toContain('`dot-mrqc-r58-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 58/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('Vòng 58 không lặp lại vòng 51 mà đào sâu bảy lớp');
    expect(doc).toContain('không đo bằng số buổi trị liệu đã thực hiện hay số phiếu đã ký');
  });

  it('neo hiện trạng: chưa ICF, SMART, đa chuyên khoa, thang đo, té ngã, bàn giao, tái hòa nhập', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ phục hồi chức năng theo ICF, SMART và tái hòa nhập',
      'chưa có kiểm tra hồ sơ chức năng ICF',
      'chưa có kiểm tra chất lượng mục tiêu SMART',
      'chưa có kiểm tra kế hoạch trị liệu đa chuyên khoa',
      'chưa có kiểm tra tính chất đo lường của thang đo kết cục',
      'chưa có kiểm tra an toàn té ngã trong phục hồi chức năng',
      'chưa có kiểm tra bàn giao và chuyển tuyến phục hồi chức năng',
      'chưa có kiểm tra tái hòa nhập',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('WHO và ICF: ngôn ngữ chung, định tính, năng lực và thực hiện, rào cản và hỗ trợ', () => {
    for (const s of [
      'thông tin về chức năng sử dụng ICF',
      'năng lực mô tả khả năng hoàn thành một nhiệm vụ trong môi trường chuẩn còn thực hiện mô tả điều người bệnh thực sự làm trong môi trường hiện tại',
      'yếu tố môi trường có thể là rào cản hoặc yếu tố hỗ trợ',
      'ICF không phải công cụ đánh giá mà là khung phân loại',
      'kiểm tra ICF không phải đếm số mã đã ghi',
    ]) expect(doc).toContain(s);
  });

  it('NICE NG236: mục tiêu hoạt động tham gia, đội cốt lõi, hồ sơ theo dõi', () => {
    for (const s of [
      'mục tiêu phục hồi chức năng phải có ý nghĩa và liên quan với người bệnh, tập trung vào hoạt động và tham gia, thách thức nhưng khả thi',
      'người bệnh được nhận bản sao mục tiêu đã thống nhất sau mỗi cuộc họp và mục tiêu được rà soát định kỳ',
      'đội phục hồi chức năng đột quỵ đa chuyên khoa cốt lõi gồm bác sĩ chuyên khoa đột quỵ hoặc y học phục hồi chức năng, điều dưỡng, vật lý trị liệu, hoạt động trị liệu, ngôn ngữ trị liệu',
      'vai trò và trách nhiệm của đội phải được ghi rõ và truyền đạt cho người bệnh cùng gia đình',
    ]) expect(doc).toContain(s);
  });

  it('SMART, thang kết cục, té ngã: đo được khó nhất, sai số đo, đa yếu tố', () => {
    for (const s of [
      'phần khó nhất là xây dựng thang đạt mục tiêu',
      'chữ có thời hạn là hạn rà soát chứ không phải lời hứa hồi phục đúng ngày',
      'điểm thay đổi tối thiểu có ý nghĩa lâm sàng là ba mươi lăm điểm trên thang của phiên bản đó',
      'tăng vài điểm có thể nằm trong nhiễu đo',
      'hỏi ba câu hỏi chính gồm đã ngã trong năm qua chưa, có cảm thấy không vững khi đứng hoặc đi không, có lo lắng về té ngã không',
      'một điểm số nguy cơ ghi đều đặn mà không có can thiệp tương ứng là hình thức',
    ]) expect(doc).toContain(s);
  });

  it('bàn giao, tái hòa nhập và hãng quốc tế: xác nhận phía nhận, khoảng cách tham gia, đợt điều trị', () => {
    for (const s of [
      'chuyển tiếp chăm sóc hiệu quả sau đột quỵ là thiết yếu để bảo đảm liên tục điều trị, hỗ trợ hồi phục và thúc đẩy tái hòa nhập cộng đồng thành công',
      'hạn chế tham gia vẫn tồn tại dù kết cục chức năng tương đối thuận lợi',
      'Epic công bố phân hệ Rehab dùng công cụ riêng cho nhu cầu lâm sàng, quy định, lịch hẹn và thanh toán của phục hồi chức năng nội trú và ngoại trú',
      'Oracle Health Inpatient Physical Rehabilitation được mô tả là giải pháp toàn doanh nghiệp hợp nhất thông tin sức khỏe vào một hồ sơ điện tử lấy người bệnh làm trung tâm',
      'MEDITECH công bố Expanse Outpatient Therapy với khung đợt điều trị hợp nhất mọi lượt khám trong một kế hoạch điều trị đơn hoặc đa chuyên khoa',
      'InterSystems công bố tại Bệnh viện Phục hồi chức năng Quốc gia Ireland, TrakCare thay hệ quản trị người bệnh cũ',
      'không chấm rời từng phiếu buổi tập',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Luật Người khuyết tật, quy trình kỹ thuật, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Luật Người khuyết tật năm 2010 nêu người khuyết tật được bảo đảm quyền tham gia bình đẳng vào hoạt động xã hội, sống độc lập và hòa nhập cộng đồng, được chăm sóc sức khỏe, phục hồi chức năng',
      'tài liệu gồm một trăm sáu mươi chín quy trình kỹ thuật',
      'chưa xác minh gốc từng điều của Luật Người khuyết tật năm 2010',
      'Không trình bày điều khoản, mẫu biểu, danh mục kỹ thuật, điều kiện thanh toán hay hạn nào như quy định pháp luật đã xác minh',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có EMR ký số, chưa chi tiết ICF SMART tái hòa nhập', () => {
    for (const s of [
      'VNPT công bố VNPT EMR hỗ trợ lập, cập nhật, xem, ký và lưu trữ hồ sơ bệnh án',
      'FPT công bố FPT.EMR triển khai tại hơn bảy mươi bệnh viện',
      'Viettel công bố EMR tích hợp dữ liệu và nghiệp vụ HIS',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ phục hồi chức năng ở mức hồ sơ chức năng ICF',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi chức năng, ICF, mục tiêu người bệnh, kế hoạch đội, sai số đo, té ngã, bàn giao, tái hòa nhập', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Chuỗi chức năng là đơn vị chấm, không phải số buổi trị liệu',
      'ICF là khung ngôn ngữ chung, không phải thang điểm thay thế đánh giá lâm sàng',
      'Mục tiêu thuộc về người bệnh trước khi thuộc về kỹ thuật',
      'Một kế hoạch đội chung thay nhiều kế hoạch rời',
      'Thay đổi điểm chỉ có nghĩa khi vượt sai số đo và đúng điều kiện đo',
      'An toàn té ngã cân bằng với liều vận động',
      'Bàn giao chỉ đóng khi phía nhận xác nhận và tiếp tục được mục tiêu',
      'Tái hòa nhập là kết cục phải hẹn đo, không suy ra từ điểm ra viện',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không đặt mục tiêu thay người bệnh và đội trị liệu',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi phục hồi chức năng theo đợt',
      'Hồ sơ chức năng ICF',
      'Chất lượng mục tiêu SMART',
      'Kế hoạch trị liệu đa chuyên khoa chung',
      'Thang đo kết cục và diễn giải thay đổi',
      'An toàn té ngã trong trị liệu',
      'Bàn giao và chuyển tuyến có xác nhận',
      'Tái hòa nhập và theo dõi sau xuất viện',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[B5]','[B6]','[B7]','[B8]','[B9]','[C10]','[C11]','[C12]','[C13]','[C14]','[C15]','[C16]','[C17]','[C18]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ phục hồi chức năng');
    expect(doc.length).toBeGreaterThan(9000);
  });
});

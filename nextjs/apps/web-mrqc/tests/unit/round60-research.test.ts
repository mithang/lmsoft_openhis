import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round60-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 60 nghiên cứu chất lượng hồ sơ nội soi tiêu hóa web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1–59', () => {
    expect(doc).toContain('`10e48d37b`');
    expect(doc).toContain('`dot-mrqc-r60-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 60/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('lọc máu thận nhân tạo đã có vòng riêng là vòng 46');
    expect(doc).toContain('chưa có vòng riêng nào cho hồ sơ nội soi tiêu hóa');
    expect(doc).toContain('không đo bằng số phiếu kết quả nội soi đã ký hay số ca đã thực hiện');
  });

  it('neo hiện trạng: chưa chỉ định, an thần, hoàn thành, tổn thương, bệnh phẩm, tái xử lý, theo dõi', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ nội soi tiêu hóa',
      'chưa có kiểm tra chất lượng chỉ định và chuẩn bị',
      'chưa có kiểm tra đồng thuận và an thần',
      'chưa có kiểm tra mức hoàn thành và ảnh mốc',
      'chưa có kiểm tra phát hiện và cắt tổn thương',
      'chưa có kiểm tra sinh thiết khép kín giải phẫu bệnh',
      'chưa có kiểm tra tái xử lý ống soi',
      'chưa có kiểm tra biến chứng và khoảng theo dõi',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('ESGE: bảy thước đo, chuẩn bị, manh tràng có ảnh, phát hiện u tuyến', () => {
    for (const s of [
      'tỷ lệ chuẩn bị ruột đạt chuẩn tối thiểu chín mươi phần trăm',
      'tỷ lệ soi tới manh tràng tối thiểu chín mươi phần trăm',
      'tỷ lệ phát hiện u tuyến tối thiểu hai mươi lăm phần trăm',
      'phải ghi trong báo cáo viết và kèm ảnh hoặc video',
      'van hồi manh tràng, lỗ ruột thừa và nếp ba tia',
      'Ngưỡng của ESGE là chuẩn tối thiểu cho kiểm toán',
    ]) expect(doc).toContain(s);
  });

  it('ACG/ASGE và BSG/JAG: ngưỡng cập nhật, khoảng theo dõi, năng lực, kiểm định đơn vị', () => {
    for (const s of [
      'tỷ lệ phát hiện u tuyến từ ba mươi lăm phần trăm',
      'tỷ lệ dùng khoảng sàng lọc và giám sát phù hợp từ chín mươi phần trăm',
      'không phải văn bản hướng dẫn gốc của ACG hay ASGE',
      'gợi ý tối thiểu một trăm ca nội soi trên mỗi năm',
      'mười một miền với tám mươi tiêu chuẩn',
      'giao thức lâm sàng cho đái tháo đường, chống đông, kháng kết tập tiểu cầu',
      'kiểm tra hồ sơ nội soi phải nối ba cấp là ca soi, người soi và đơn vị',
    ]) expect(doc).toContain(s);
  });

  it('an thần: theo dõi, thuốc đối kháng, kiểm toán hai lần mỗi năm, hộ tống', () => {
    for (const s of [
      'vẫn duy trì tiếp xúc bằng lời nói suốt quá trình',
      'theo dõi huyết áp không xâm lấn và bão hòa oxy',
      'kiểm toán thuốc an thần và liều trung bình hai lần mỗi năm là yêu cầu kiểm định chất lượng JAG',
      'dùng thuốc đối kháng không tự động là thất bại nhưng là tín hiệu bắt buộc rà soát',
      'người hộ tống và hướng dẫn cấm lái xe',
    ]) expect(doc).toContain(s);
  });

  it('tái xử lý ống soi: số sê-ri, máy rửa, hóa chất, truy ngược, không phải chuẩn gốc', () => {
    for (const s of [
      'ghi việc tuân thủ các bước mỗi lần tái xử lý ống soi',
      'số sê-ri ống soi và máy rửa khử khuẩn tự động',
      'kết quả kiểm tra nồng độ hiệu quả tối thiểu',
      'thời gian lưu trữ tối đa sau tái xử lý phải được theo dõi',
      'không phải văn bản chuẩn gốc',
      'Thiếu số sê-ri ống soi trong phiếu kết quả là khoảng trống truy xuất mức cao',
    ]) expect(doc).toContain(s);
  });

  it('mô bệnh học và khoảng giám sát: chốt sau kết quả, ung thư sau nội soi rà soát bỏ sót', () => {
    for (const s of [
      'cắt từng mảnh u tuyến từ hai mươi milimét kiểm tra lại sáu tháng',
      'mọi khuyến nghị giám sát đều giả định lần soi chỉ số chất lượng cao',
      'khuyến nghị theo dõi ghi trước khi có mô bệnh học chỉ là tạm thời',
      'Ung thư phát hiện sau một lần nội soi âm tính hoặc sau cắt polyp phải được rà soát như ca bỏ sót tiềm tàng',
    ]) expect(doc).toContain(s);
  });

  it('hãng quốc tế: Epic Lumens, Oracle/MEDITECH qua tích hợp, TrakCare chưa tìm thấy', () => {
    for (const s of [
      'Epic công bố Lumens là công cụ báo cáo nội soi',
      'nối phát hiện với ảnh phù hợp, tạo báo cáo thủ thuật và dùng báo cáo để đánh giá chỉ số chất lượng chính',
      'với MEDITECH ảnh thường tới hồ sơ dạng PDF qua HL7',
      'có lợi ích thương mại trong tích hợp',
      'chưa tìm thấy công bố phân hệ nội soi riêng của InterSystems TrakCare',
      'không chấm rời từng phiếu',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Quyết định 3805/QĐ-BYT, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Quyết định 3805/QĐ-BYT ngày 25 tháng 9 năm 2014',
      'chín mươi tám quy trình kỹ thuật',
      'nội soi đại trực tràng toàn bộ không sinh thiết, có tiền mê, có gây mê và có sinh thiết',
      'chưa xác minh gốc từng điều và từng quy trình của Quyết định 3805/QĐ-BYT',
      'Không trình bày điều khoản, ngưỡng chỉ số, khoảng theo dõi',
      'như quy định pháp luật đã xác minh',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT, chưa chi tiết chuyên sâu nội soi', () => {
    for (const s of [
      'VNPT công bố VNPT EMR hỗ trợ lập, cập nhật, xem, ký và lưu trữ hồ sơ bệnh án',
      'Viettel công bố EMR tích hợp dữ liệu và nghiệp vụ HIS',
      'FPT công bố FPT.EMR triển khai tại hơn bảy mươi bệnh viện',
      'truy vết tái xử lý ống soi theo số sê-ri, máy rửa và lô hóa chất',
      'công bố tiếp thị của hãng, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi, chuẩn bị, ảnh mốc, bệnh phẩm, ống soi, an thần, theo dõi', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Chuỗi nội soi là đơn vị chấm, không phải phiếu kết quả',
      'Chuẩn bị kém không được kết luận bình thường',
      'Hoàn thành phải có bằng chứng mốc',
      'Tổn thương mô tả cấu trúc mới tính được theo dõi',
      'Bệnh phẩm chưa về là ca chưa khép kín',
      'Ống soi không truy vết được là khoảng trống an toàn',
      'An thần là dữ liệu quản trị, không chỉ ghi chú tiền mê',
      'Khoảng theo dõi chốt sau mô bệnh học và có ngày đến hạn',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không thực hiện nội soi và không quyết định thay lâm sàng',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi nội soi theo ca',
      'Chất lượng chỉ định và chuẩn bị',
      'Đồng thuận và an thần',
      'Mức hoàn thành và ảnh mốc',
      'Phát hiện và cắt tổn thương',
      'Sinh thiết khép kín giải phẫu bệnh',
      'Tái xử lý ống soi truy vết được',
      'Biến chứng và kết cục ngắn hạn',
      'Khoảng theo dõi và nhắc hẹn giám sát',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[B5]','[B6]','[B7]','[B8]','[C9]','[C10]','[C11]','[C12]','[C13]','[C14]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ nội soi tiêu hóa');
    expect(doc.length).toBeGreaterThan(9000);
  });
});

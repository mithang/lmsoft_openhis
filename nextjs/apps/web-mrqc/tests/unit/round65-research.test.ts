import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round65-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 65 nghiên cứu chất lượng hồ sơ tim mạch can thiệp và đặt stent mạch vành web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới của chủ đề', () => {
    expect(doc).toContain('`cb1d0f15a`');
    expect(doc).toContain('`dot-mrqc-r65-research`');
    expect(doc).toContain('ma trận 47/47 mục hiệu dụng, review 65/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('chưa có vòng riêng cho tim mạch can thiệp và đặt stent mạch vành');
    expect(doc).toContain('không đo bằng số ca đã làm hay số stent đã thanh toán');
  });

  it('neo hiện trạng: chỉ định, đồng thuận, chống huyết khối, stent, biến chứng, thận, thuốc ra viện, theo dõi', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ tim mạch can thiệp và đặt stent mạch vành',
      'chưa có kiểm tra chỉ định gồm thể lâm sàng nhồi máu cơ tim cấp có ST chênh lên',
      'chưa có kiểm tra đồng thuận gồm người giải thích, thời điểm giải thích so với thủ thuật',
      'chưa có kiểm tra chống đông và kháng kết tập tiểu cầu quanh thủ thuật gồm aspirin và thuốc ức chế P2Y12 nạp',
      'chưa có kiểm tra giải phẫu, tổn thương và stent gồm đường vào động mạch quay hoặc đùi',
      'chưa có kiểm tra biến chứng gồm chảy máu và tụ máu vị trí chọc mạch',
      'chưa có kiểm tra thuốc cản quang và thận gồm creatinin và mức lọc cầu thận nền',
      'chưa có kiểm tra thuốc ra viện gồm aspirin, thuốc ức chế P2Y12, statin',
      'chưa có kiểm tra theo dõi gồm lịch tái khám, chăm sóc vị trí chọc mạch',
      'chưa có kiểm tra thời gian và kết cục đơn vị gồm thời gian từ khởi phát triệu chứng',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('ACC-NCDR CathPCI: tính phù hợp, thuốc ra viện, chảy máu, độ đầy đủ dữ liệu', () => {
    for (const s of [
      'sổ đăng ký quốc gia lớn nhất về thông tim chẩn đoán và can thiệp mạch vành qua da tại Hoa Kỳ',
      'phân loại can thiệp không cấp tính theo tiêu chí sử dụng phù hợp thành phù hợp, không chắc chắn và không phù hợp',
      'chỉ số tổng hợp thuốc ra viện ở người bệnh can thiệp đủ điều kiện gồm aspirin, thuốc ức chế P2Y12 và statin',
      'tỷ lệ can thiệp trong chín mươi phút',
      'độ đầy đủ dữ liệu tự nó là một chỉ số chất lượng',
      'biến chứng phải đánh giá gồm tử vong liên quan thủ thuật, nhồi máu cơ tim, đột quỵ, sốc tim, phẫu thuật bắc cầu cấp cứu',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: báo cáo có cấu trúc và hồ sơ hợp nhất', () => {
    for (const s of [
      'Epic Cupid mô tả Cupid là hệ thống thông tin tim mạch của Epic',
      'báo cáo can thiệp là sản phẩm phụ của dữ liệu có cấu trúc, không phải văn bản tự do gõ riêng',
      'Oracle Health công bố ứng dụng Registries tổng hợp dữ liệu từ nhiều nguồn rời rạc và chuẩn hóa dữ liệu',
      'mẫu tài liệu tim mạch tích hợp vào luồng lượt khám',
      'TrakCare là hệ thống thông tin y tế hợp nhất',
      'không phải bằng chứng độc lập về tính năng can thiệp mạch vành chuyên sâu',
    ]) expect(doc).toContain(s);
  });

  it('NHS, NICOR, BCIS: kiểm toán quốc gia, trách nhiệm người làm thủ thuật, độ đầy đủ trên chín mươi lăm phần trăm', () => {
    for (const s of [
      'kiểm toán quốc gia can thiệp mạch vành qua da của National Institute for Cardiovascular Outcomes Research',
      'trách nhiệm cuối cùng về độ đầy đủ và chính xác thuộc bác sĩ tư vấn chịu trách nhiệm thủ thuật',
      'mức đầy đủ dữ liệu trên chín mươi lăm phần trăm ở mỗi nhóm',
      'thiếu dữ liệu không được tính là không có biến chứng',
    ]) expect(doc).toContain(s);
  });

  it('đồng thuận, kháng kết tập tiểu cầu kép, chống đông và thận', () => {
    for (const s of [
      'can thiệp ngay trong cùng lần chụp và nguy cơ kèm theo phải được bàn trước',
      'mười hai tháng aspirin cùng thuốc ức chế P2Y12 ở người không nguy cơ chảy máu cao',
      'aspirin và clopidogrel tới sáu tháng hoặc một tới ba tháng khi nguy cơ chảy máu cao',
      'ba thuốc chống huyết khối ngắn một tới bốn tuần sau can thiệp rồi hai thuốc',
      'tỷ lệ thể tích cản quang trên độ thanh thải creatinin tính toán giữ dưới ba và lý tưởng dưới hai',
      'không có creatinin theo dõi thì không kết luận được không tổn thương thận',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Quyết định 3983, Luật Khám bệnh chữa bệnh, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Quyết định 3983/QĐ-BYT ngày 03 tháng 10 năm 2014',
      'gồm năm mươi tám quy trình kỹ thuật',
      'nong và đặt stent động mạch vành',
      'phẫu thuật hoặc can thiệp có xâm nhập cơ thể chỉ thực hiện sau khi có sự đồng ý của người bệnh hoặc người đại diện',
      'chưa xác minh gốc từng điều của Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'Không trình bày điều khoản, quy trình kỹ thuật, thời gian kháng kết tập tiểu cầu kép',
      'như quy định pháp luật đã xác minh',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: HiTechCloud, FPT, VNPT, Viettel và khoảng trống chuyên sâu', () => {
    for (const s of [
      'HiTechCloud công bố hệ thống thông tin tim mạch chuyên khoa',
      'ghi thủ thuật can thiệp, vật tư, stent, thuốc và liều bức xạ',
      'FPT.eHospital 2.0 là phần mềm quản lý bệnh viện toàn diện',
      'Viettel HIS do Viettel nghiên cứu phát triển',
      'VNPT HIS là giải pháp quản lý tổng thể bệnh viện',
      'công bố tiếp thị của hãng và bài tổng hợp, chưa phải bằng chứng độc lập',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi ca, chỉ định, đồng thuận, chống huyết khối, stent theo lô, biến chứng, thận, thuốc ra viện', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'senior tự phê duyệt 9 quyết định',
      'Chuỗi ca can thiệp là đơn vị chấm, không phải biên bản thủ thuật',
      'Chỉ định phải phân biệt thể lâm sàng và bằng chứng thiếu máu',
      'Đồng thuận là quyết định có thông tin, không phải chữ ký',
      'Chống huyết khối chấm theo liều, giờ và ngày kết thúc',
      'Stent truy vết theo lô gắn với mạch đích và tổn thương',
      'Biến chứng chấm theo định nghĩa và cửa sổ theo dõi, thiếu dữ liệu không phải không biến chứng',
      'Thuốc cản quang và thận là một mắt xích bắt buộc',
      'Thuốc ra viện chấm toàn bộ hoặc không kèm lý do từng thuốc thiếu',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không điều hành phòng thông tim và không quyết định thay lâm sàng',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi can thiệp mạch vành theo ca',
      'Chỉ định và tính phù hợp',
      'Đồng thuận có thông tin',
      'Chống đông và kháng kết tập tiểu cầu quanh thủ thuật',
      'Giải phẫu, tổn thương, stent và biến chứng',
      'Thuốc cản quang, thận và thuốc ra viện',
      'Theo dõi và kết cục người bệnh',
      'Thời gian vàng và kết cục đơn vị',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[C1]','[A2]','[B3]','[B4]','[C5]','[C6]','[C7]','[C8]','[C9]','[A10]','[B11]','[A12]','[A13]','[B14]','[B15]','[A16]','[C17]','[A18]','[B19]','[C20]','[C21]','[C22]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ tim mạch can thiệp và đặt stent mạch vành');
    expect(doc.length).toBeGreaterThan(12000);
  });
});

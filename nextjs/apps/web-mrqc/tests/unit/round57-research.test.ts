import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round57-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 57 nghiên cứu chất lượng hồ sơ kiểm thảo tử vong web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-56', () => {
    expect(doc).toContain('`6b67fe63b`');
    expect(doc).toContain('`dot-mrqc-r57-research`');
    expect(doc).toContain('ma trận 47/47 mục, review 57/100');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('không dùng bí mật thật');
    expect(doc).toContain('chưa vòng nào thiết kế kiểm soát chất lượng hồ sơ kiểm thảo tử vong như một chuỗi chứng nhận và khép kín độc lập');
    expect(doc).toContain('không đo bằng số biên bản đã ký hay tỷ lệ tử vong thô');
  });

  it('neo hiện trạng: chưa xác định, nguyên nhân, ICD-10, khám nghiệm, kiểm thảo, hành động, gia đình, báo cáo, bảo mật', () => {
    for (const s of [
      'chưa có màn hình kiểm tra chất lượng hồ sơ kiểm thảo tử vong',
      'chưa có kiểm tra xác định tử vong',
      'chưa có kiểm tra chuỗi nguyên nhân tử vong',
      'chưa có kiểm tra mã ICD-10 tử vong',
      'chưa có kiểm tra quyết định khám nghiệm tử thi',
      'chưa có kiểm tra kiểm thảo đa chuyên khoa',
      'chưa có kiểm tra hành động khắc phục khép kín',
      'chưa có kiểm tra bàn giao gia đình',
      'chưa có kiểm tra báo cáo cơ quan quản lý',
      'chưa có kiểm tra bảo mật hồ sơ người đã mất',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) expect(doc).toContain(s);
  });

  it('WHO: chuỗi nguyên nhân, nguyên nhân chính, không ghi cơ chế chết', () => {
    for (const s of [
      'không ghi cơ chế chết như ngừng tim, suy hô hấp hoặc suy tim',
      'phần hai dùng cho tình trạng không thuộc phần một nhưng góp phần vào tử vong',
      'nguyên nhân chính là bệnh hoặc chấn thương khởi đầu chuỗi sự kiện bệnh lý dẫn trực tiếp tới tử vong',
      'kiểm tra tử vong không phải kiểm tra một mã chẩn đoán mà kiểm tra tính nhân quả của cả chuỗi',
    ]) expect(doc).toContain(s);
  });

  it('NHS: bác sĩ giám định độc lập, gia đình nêu lo ngại, SJR theo tiêu chí', () => {
    for (const s of [
      'kiểm thảo phán đoán có cấu trúc, viết tắt SJR',
      'gia đình hoặc người chăm sóc nêu lo ngại đáng kể về chất lượng chăm sóc',
      'rà soát độc lập mọi ca tử vong không thuộc điều tra của nhân viên điều tra tử vong',
      'thống nhất nguyên nhân dự kiến và tính chính xác của giấy chứng nhận nguyên nhân tử vong',
      'kiểm thảo sâu theo tiêu chí kích hoạt chứ không họp hình thức mọi ca như nhau',
    ]) expect(doc).toContain(s);
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: kích hoạt, điền trước, nhà xác, báo cáo', () => {
    for (const s of [
      'Epic công bố hướng trao đổi dữ liệu tử vong bằng chuẩn FHIR',
      'hơn bảy mươi phần trăm trường điền trước',
      'Oracle công bố Oracle Health Data Intelligence tích hợp dữ liệu lâm sàng',
      'MEDITECH công bố hướng dẫn chương trình báo cáo quy định gồm báo cáo chất lượng nội trú',
      'InterSystems công bố TrakCare Mortuary đưa quy trình nhà xác vào hồ sơ người bệnh điện tử',
      'định danh mã vạch khi bàn giao thi thể',
      'không chấm rời từng biểu mẫu',
    ]) expect(doc).toContain(s);
  });

  it('pháp lý Việt Nam: Thông tư 24/2020, Luật 2023, Nghị định 63/2024, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Thông tư 24/2020/TT-BYT quy định phiếu chẩn đoán nguyên nhân tử vong, cấp giấy báo tử và thống kê tử vong',
      'không cấp cho người thân thích mà lưu cùng bản kiểm thảo tử vong tại cơ sở',
      'giấy báo tử làm thành hai bản có giá trị pháp lý như nhau',
      'kiểm thảo tử vong trong thời hạn mười lăm ngày kể từ khi người bệnh tử vong',
      'dữ liệu điện tử có ký số của giấy báo tử được chia sẻ tự động từ cơ sở khám chữa bệnh',
      'chưa xác minh gốc từng điều của Thông tư 24/2020/TT-BYT',
      'Không trình bày hạn mười lăm ngày, mẫu biểu, thẩm quyền ký hay tiêu chí nào như quy định pháp luật đã xác minh',
    ]) expect(doc).toContain(s);
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT có EMR ký số, chưa chi tiết kiểm thảo tử vong', () => {
    for (const s of [
      'VNPT công bố VNPT EMR hỗ trợ lập, cập nhật, xem, ký và lưu trữ hồ sơ bệnh án',
      'FPT công bố FPT.EMR triển khai tại hơn bảy mươi bệnh viện',
      'Viettel công bố EMR tích hợp dữ liệu và nghiệp vụ HIS',
      'chưa công bố chi tiết kiểm soát chất lượng hồ sơ kiểm thảo tử vong',
      'không làm mốc cam kết',
    ]) expect(doc).toContain(s);
  });

  it('quyết định senior: chuỗi chứng nhận, nguyên nhân chính, sàng lọc, gia đình, khám nghiệm, hành động, bảo mật', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Chuỗi chứng nhận tử vong là đơn vị chấm, không phải biên bản kiểm thảo',
      'Nguyên nhân chính phải là bệnh, chấn thương hoặc hoàn cảnh khởi đầu chuỗi',
      'Sàng lọc độc lập mọi ca, kiểm thảo sâu theo tiêu chí',
      'Gia đình là đầu vào chất lượng, không phải người quyết định nguyên nhân y học',
      'Khám nghiệm và chuyển thẩm quyền là quyết định phải ghi, kể cả khi quyết định là không thực hiện',
      'Hành động khắc phục chỉ đóng khi có bằng chứng và kiểm chứng hiệu quả',
      'Giấy báo tử, phiếu nguyên nhân và báo cáo là ba đối tượng khác nhau',
      'Bảo mật không kết thúc khi người bệnh tử vong',
      'MRQC chỉ kiểm tra và đối soát hồ sơ, không chứng nhận tử vong thay bác sĩ',
    ]) expect(doc).toContain(s);
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra chuỗi tử vong theo ca',
      'Xác định tử vong và chống sót ca',
      'Chuỗi nguyên nhân tử vong và ICD-10',
      'Khám nghiệm, giải phẫu bệnh và chuyển thẩm quyền',
      'Kiểm thảo đa chuyên khoa theo tiêu chí',
      'Hành động khắc phục khép kín',
      'Bàn giao gia đình và giấy báo tử',
      'Báo cáo cơ quan quản lý và thống kê nguyên nhân',
      'Bảo mật hồ sơ người đã mất',
    ]) expect(doc).toContain(s);
    expect(doc).toContain('P0'); expect(doc).toContain('P1'); expect(doc).toContain('P2');
    expect(doc).toContain('#003087'); expect(doc).toContain('mẫu 3');
    expect(doc).toContain('menu ngang, không thanh bên');
    expect(doc).toContain('full màn hình'); expect(doc).toContain('nền trắng nghiêm túc');
    for (const s of ['[A1]','[A2]','[A3]','[A4]','[B5]','[B6]','[C7]','[C8]','[C9]','[C10]','[C11]','[C12]','[C13]','[C14]','[C15]','[C16]','[C17]','Residual']) expect(doc).toContain(s);
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('kiểm soát chất lượng hồ sơ kiểm thảo tử vong');
    expect(doc.length).toBeGreaterThan(9000);
  });
});

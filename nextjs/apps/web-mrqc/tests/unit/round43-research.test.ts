import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round43-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 43 nghiên cứu hồ sơ điều dưỡng và kế hoạch chăm sóc web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và tính mới so với vòng 1-42', () => {
    expect(doc).toContain('`a67fb1c21`');
    expect(doc).toContain('`dot-mrqc-r43-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain(
      'Chưa vòng nào thiết kế chất lượng hồ sơ điều dưỡng và kế hoạch chăm sóc như một đối tượng chất lượng độc lập',
    );
  });

  it('neo hiện trạng: chưa nhận định, chưa chuỗi kế hoạch, chưa bàn giao ca, chưa chỉ số', () => {
    for (const s of [
      'chưa có màn hình kiểm tra hồ sơ điều dưỡng và kế hoạch chăm sóc',
      'chưa có tiêu chí chấm nhận định ban đầu',
      'chưa có kiểm tra chuỗi chẩn đoán điều dưỡng, mục tiêu, can thiệp và đánh giá lại',
      'chưa có tiêu chí bàn giao ca điều dưỡng',
      'chưa có chỉ số chất lượng hồ sơ điều dưỡng',
      'chưa đăng nhập, chưa chạm dữ liệu thật',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('ADPIE, NANDA-I NIC NOC, FHIR CarePlan: chuỗi liên kết và chẩn đoán điều dưỡng khác y khoa', () => {
    for (const s of [
      'Quy trình điều dưỡng năm bước gồm đánh giá, chẩn đoán, lập kế hoạch, thực hiện và đánh giá lại',
      'Chẩn đoán điều dưỡng mô tả đáp ứng của người bệnh hoặc nguy cơ an toàn',
      'NANDA-I cho chẩn đoán điều dưỡng, NIC cho can thiệp và NOC cho kết quả',
      'FHIR có tài nguyên CarePlan',
      'đạt, đạt một phần hay không đạt',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare: kế hoạch trong dòng công việc, bàn giao tự sinh', () => {
    for (const s of [
      'Epic gắn ghi chép điều dưỡng nội trú, kế hoạch chăm sóc',
      'Oracle Health có trang bàn giao điều dưỡng MPage',
      'MEDITECH được mô tả có cấu trúc ghi chép cấu hình được',
      'TrakCare của InterSystems là hệ thống tích hợp nội trú và ngoại trú',
      'bàn giao ca tốt không phải một bài văn viết lại cuối ca',
      'Chỉ kết luận phần công khai cho thấy hướng sản phẩm',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS và SBAR: hạn đánh giá, kế hoạch hiện hành, đánh giá lại mỗi ca, bốn thành phần bàn giao', () => {
    for (const s of [
      'luôn phải có kế hoạch chăm sóc hiện hành',
      'đánh giá chăm sóc ký một lần mỗi ca',
      'Đánh giá lại được yêu cầu sau té ngã, khi tình trạng người bệnh thay đổi hoặc hằng tuần',
      'SBAR gồm tình huống, bối cảnh, đánh giá và khuyến nghị',
      'bàn giao chỉ kể lại chẩn đoán y khoa mà thiếu đánh giá điều dưỡng hiện tại',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Thông tư 31/2021, 32/2023 phiếu chăm sóc, chưa xác minh gốc từng điều', () => {
    for (const s of [
      'Thông tư số 31/2021/TT-BYT ngày 28 tháng 12 năm 2021 quy định hoạt động điều dưỡng trong bệnh viện',
      'bàn giao đầy đủ số lượng, các vấn đề cần theo dõi và chăm sóc người bệnh, đặc biệt giữa các ca trực',
      'Thông tư số 32/2023/TT-BYT ngày 31 tháng 12 năm 2023',
      'phiếu chăm sóc cấp 1, phiếu chăm sóc cấp 2',
      'phiếu bàn giao người bệnh chuyển khoa',
      'chưa xác minh gốc từng điều',
      'Không trình bày thời hạn, tần suất hay biểu mẫu nào như quy định pháp luật đã xác minh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam: VNPT, Viettel, FPT chưa công bố chi tiết kiểm tra hồ sơ điều dưỡng', () => {
    for (const s of [
      'VNPT công bố VNPT HIS là hệ thống quản lý bệnh viện',
      'Viettel công bố giải pháp bệnh án điện tử EMR tích hợp dữ liệu và nghiệp vụ HIS',
      'FPT IS công bố FPT.eHospital 2.0+ là hệ thống quản lý bệnh viện thông minh',
      'Cả ba hãng chưa công bố chi tiết kiểm soát chất lượng hồ sơ điều dưỡng',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: chuỗi là đơn vị chấm, mục tiêu đo được, bàn giao ca, phân cấp chăm sóc', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Chuỗi nhận định, chẩn đoán điều dưỡng, mục tiêu, can thiệp, đánh giá lại là đơn vị chấm',
      'Chẩn đoán điều dưỡng phải phân biệt với chẩn đoán y khoa',
      'Mục tiêu chăm sóc phải đo được và có thời hạn theo ca hoặc theo ngày',
      'Bàn giao ca là một phần của hồ sơ điều dưỡng, không phải trao đổi miệng ngoài hồ sơ',
      'Phân cấp chăm sóc là trường bắt buộc và phải nhất quán với nhận định',
      'Không đặt chỉ tiêu một trăm phần trăm ô tích trên phiếu chăm sóc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Bảng kiểm tra hồ sơ điều dưỡng theo đợt nội trú',
      'Tiêu chí chuỗi kế hoạch chăm sóc',
      'Đối soát can thiệp, y lệnh và bằng chứng thực hiện',
      'Kiểm tra bàn giao ca và bàn giao chuyển khoa',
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
    for (const s of ['[B1]', '[A3]', '[C5]', '[A8]', '[A10]', '[A11]', '[C16]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain('chất lượng hồ sơ điều dưỡng và kế hoạch chăm sóc');
    expect(doc.length).toBeGreaterThan(9000);
  });
});

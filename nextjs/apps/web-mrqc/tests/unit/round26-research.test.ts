import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round26-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 26 nghiên cứu quyền của người bệnh đối với hồ sơ bệnh án web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và khác biệt với hai mươi lăm vòng trước', () => {
    expect(doc).toContain('`5667794a4`');
    expect(doc).toContain('`dot-mrqc-r26-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 26 không lặp lại hai mươi lăm chủ đề đó');
  });

  it('neo hiện trạng: chưa có yêu cầu người bệnh, tư cách, đính chính, ý kiến không đồng ý, niêm phong', () => {
    for (const s of [
      'Chưa có khái niệm yêu cầu của người bệnh đối với hồ sơ như đối tượng kiểm tra riêng',
      'Chưa có kiểm tra tư cách người yêu cầu',
      'Chưa có quy trình đính chính do người bệnh yêu cầu',
      'Chưa có cơ chế ý kiến không đồng ý đi kèm hồ sơ',
      'Chưa có niêm phong điện tử khi tranh chấp',
      'Chưa có chỉ số chất lượng phía người bệnh',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('HIPAA và HHS: quyền yêu cầu đính chính, căn cứ từ chối đóng, ý kiến không đồng ý đi kèm', () => {
    for (const s of [
      '45 CFR 164.526',
      'phải xử lý chậm nhất sáu mươi ngày, gia hạn một lần tối đa ba mươi ngày',
      'Căn cứ từ chối bị giới hạn trong danh mục đóng',
      'văn bản từ chối bằng ngôn ngữ dễ hiểu nêu căn cứ',
      'đi kèm mọi lần cung cấp thông tin đó sau này',
      'đính chính là quyền được yêu cầu và được trả lời có lý do, không phải quyền ra lệnh sửa hồ sơ',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('AHIMA và NHS: bản bổ sung riêng, không xóa hồ sơ gốc, sai sót sự thật khác nhận định chuyên môn', () => {
    for (const s of [
      'đính chính là một mục ghi riêng tham chiếu ngược tới thông tin bị chất vấn',
      'không được loại bỏ hay tẩy xóa tài liệu bị chất vấn khỏi hồ sơ',
      'trong một tháng lịch, gia hạn thêm hai tháng',
      'quyền đính chính áp cho sai sót sự thật, không buộc thay đổi nhận định chuyên môn',
      'thêm bản sửa, làm rõ hoặc ý kiến bổ sung trong khi giữ nguyên mục gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare, OpenNotes: kênh cổng người bệnh và giới hạn bằng chứng', () => {
    for (const s of [
      'liên hệ bộ phận hồ sơ y tế để yêu cầu sửa biểu đồ',
      'biểu mẫu yêu cầu đính chính nằm ngay trong trung tâm tài liệu của cổng người bệnh',
      'khi thông tin trong hồ sơ sai, hướng dẫn vẫn là liên hệ bộ phận quản lý thông tin sức khỏe',
      'chưa tìm thấy tài liệu công khai riêng về quy trình yêu cầu đính chính từ phía người bệnh',
      'khoảng một phần tư báo cáo nêu quan ngại an toàn tiềm ẩn',
      'không biết cách báo lỗi và sợ bị coi là người gây rắc rối',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, Viettel, FPT hạng C, chưa công bố vòng đính chính', () => {
    for (const s of [
      'ứng dụng hồ sơ sức khỏe cá nhân cho người dân theo dõi thông tin khám chữa bệnh',
      'quản lý quy trình khai thác gồm mượn trả và cấp quyền truy cập theo phiếu yêu cầu',
      'Viettel chưa công bố quy trình yêu cầu đính chính từ phía người bệnh',
      'cả ba hãng chưa công bố vòng quyết định đính chính',
      'không làm mốc cam kết',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Điều 12 và 69 Luật KCB, TT25 bản tóm tắt, Luật BVDLCN, chưa xác minh gốc', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15 Điều 12',
      'điểm d khoản 4 Điều 69',
      'Thông tư 25/2025/TT-BYT Điều 8',
      'cơ sở phải trả giấy hẹn nêu rõ thời gian cấp và cấp đúng thời gian trong giấy hẹn',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 có hiệu lực từ 01/01/2026',
      'xem, chỉnh sửa hoặc yêu cầu chỉnh sửa dữ liệu cá nhân',
      'chưa xác minh gốc từng điều',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('quyết định senior: đối tượng riêng, không xóa ghi đè, phân loại ba nhóm, niêm phong nguyên trạng', () => {
    for (const s of [
      'Quyết định senior tự phê duyệt',
      'Yêu cầu của người bệnh đối với hồ sơ là đối tượng kiểm tra riêng',
      'Hồ sơ gốc không bao giờ bị xóa hay ghi đè',
      'Phân loại ba nhóm quyết định',
      'Từ chối phải có lý do bằng văn bản và mở đường ý kiến không đồng ý',
      'Niêm phong điện tử khi tranh chấp là đóng băng nguyên trạng, không phải khóa chăm sóc',
      'thân nhân có mặt không tự thành người đại diện',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0-P2, mẫu 3, nguồn A/B/C, không CJK, Residual', () => {
    for (const s of [
      'Sổ yêu cầu của người bệnh đối với hồ sơ',
      'Bản bổ sung đính chính liên kết hai chiều',
      'Kênh báo thông tin chưa đúng gắn ghi chép',
      'Phân tích báo cáo của người bệnh như tín hiệu an toàn',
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
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'quyền của người bệnh đối với hồ sơ bệnh án, truy cập và bản sao, yêu cầu đính chính, ý kiến không đồng ý và niêm phong khi tranh chấp',
    );
    expect(doc.length).toBeGreaterThan(9000);
  });
});

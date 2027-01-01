import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const doc = readFileSync(join(root, 'docs/round16-research.md'), 'utf8');
const CJK = /[㐀-䶿一-鿿豈-﫿]/;

describe('vòng 16 nghiên cứu rà soát tử vong/biến chứng và vòng học hỏi an toàn web-mrqc', () => {
  it('ghi đúng nền, nhánh, phạm vi và quan hệ với vòng 1 tới vòng 15', () => {
    expect(doc).toContain('`62137a60e`');
    expect(doc).toContain('`dot-mrqc-r16-research`');
    expect(doc).toContain('Không sửa mã nguồn');
    expect(doc).toContain('không sửa cơ sở dữ liệu');
    expect(doc).toContain('không merge, không push');
    expect(doc).toContain('không chạm HO71');
    expect(doc).toContain('Vòng 16 không lặp lại mười lăm chủ đề đó');
  });

  it('đặt vấn đề: chọn ca cảm tính, đổ lỗi, không đóng vòng, lẫn quy trình, bảo mật yếu', () => {
    for (const s of [
      'Chọn ca cảm tính, bỏ sót ca cần học nhất',
      'Buổi rà soát thành nơi đổ lỗi cá nhân hoặc nơi bào chữa tập thể',
      'Hành động sau rà soát không đóng vòng',
      'Lẫn lộn vòng học hỏi với xác định trách nhiệm pháp lý',
      'Bảo mật yếu và chia sẻ bài học quá hẹp hoặc quá rộng',
      'không đổ lỗi cá nhân',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('NHS PSIRF và SJR: ứng phó tương xứng, không quy lỗi, rà soát theo giai đoạn chăm sóc', () => {
    for (const s of [
      'Patient Safety Incident Response Framework (PSIRF)',
      'thay thế Serious Incident Framework 2015',
      'không có nhiệm vụ quy lỗi',
      'Structured Judgement Review (SJR)',
      'giai đoạn nhập viện/xử trí ban đầu',
      'khả năng tránh được của tử vong',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('M&M, Joint Commission, IHI RCA2: chọn ca chuẩn hóa, 45 ngày làm việc, phân hạng hành động', () => {
    for (const s of [
      'chọn ca chuẩn hóa',
      'thiếu cơ chế chính thức giao trách nhiệm',
      'phân tích hệ thống toàn diện',
      '45 ngày làm việc',
      'Root Cause Analyses and Actions (RCA2)',
      'ít nhất một hành động mạnh hoặc trung bình',
      'không gồm người trực tiếp liên quan',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('Epic, Oracle Health, MEDITECH, TrakCare ghi rõ chưa xác minh gốc cơ chế M&M', () => {
    for (const s of [
      'Epic có khả năng báo cáo an toàn ngay trong hồ sơ điện tử',
      'Oracle Health qua chợ ứng dụng',
      'MEDITECH để dữ liệu sự cố chảy vào quy trình quản trị',
      'chưa thấy bằng chứng công khai kiểm chứng được về phân hệ rà soát tử vong/biến chứng',
      'chưa xác minh gốc',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('hãng Việt Nam VNPT, FPT, Viettel ghi rõ giới hạn bằng chứng công khai', () => {
    for (const s of [
      'VNPT HIS',
      'FPT eHospital',
      'Viettel HIS',
      'chưa thấy bằng chứng công khai',
      'khoảng trống thật để làm khác biệt',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('pháp lý Việt Nam: Luật 15/2023 Điều 73/100/101, TT32/2023, TT43 hết hiệu lực một phần, dữ liệu nhạy cảm', () => {
    for (const s of [
      'Luật Khám bệnh, chữa bệnh số 15/2023/QH15',
      'hiệu lực từ ngày 01/01/2024',
      'Điều 73 quy định xử lý trường hợp tử vong',
      'tiến hành kiểm thảo tử vong',
      'Điều 101 quy định thành lập Hội đồng chuyên môn',
      'không tự kết luận sai sót chuyên môn kỹ thuật',
      'Thông tư 32/2023/TT-BYT ngày 31/12/2023',
      'Thông tư 43/2018/TT-BYT ngày 26/12/2018',
      'hết hiệu lực một phần',
      'không trích Thông tư 43/2018/TT-BYT như còn hiệu lực toàn bộ',
      'Quyết định 1895/1997/QĐ-BYT ngày 19/9/1997',
      'Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15',
      'tình trạng sức khỏe là dữ liệu cá nhân nhạy cảm',
      'Nghị định 13/2023/NĐ-CP hết hiệu lực từ ngày 01/01/2026',
    ]) {
      expect(doc).toContain(s);
    }
  });

  it('đề xuất P0 sổ chọn ca, mẫu SJR, sổ hành động đóng vòng, bảo mật tách bạch; P1/P2 học hỏi liên khoa', () => {
    for (const s of [
      'Sổ chọn lọc ca rà soát tử vong/biến chứng gắn hồ sơ bệnh án',
      'Mẫu rà soát có cấu trúc theo giai đoạn chăm sóc',
      'Sổ hành động hệ thống và theo dõi đóng vòng',
      'Bảo mật, không đổ lỗi và tách bạch quy trình',
      '100% tử vong tại cơ sở có trong sổ',
      '0 kết luận trong vòng học hỏi ghi cá nhân có sai sót chuyên môn kỹ thuật',
      'Vòng học hỏi liên khoa theo chủ đề và cảnh báo phòng ngừa',
      'Thông tin và hỗ trợ người bị ảnh hưởng',
      'Phân tích xu hướng và phát hiện cụm nguy cơ',
      'Thư viện bài học ẩn danh và đào tạo từ ca thật',
    ]) {
      expect(doc).toContain(s);
    }
    expect(doc).toContain('P0');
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
    for (const s of ['[A1]', '[B1]', '[C1]', 'Residual']) {
      expect(doc).toContain(s);
    }
    expect(CJK.test(doc)).toBe(false);
    expect(doc).toContain(
      'rà soát tử vong/biến chứng (M&M review) và vòng học hỏi an toàn người bệnh gắn với kiểm tra hồ sơ',
    );
    expect(doc.length).toBeGreaterThan(8000);
  });
});

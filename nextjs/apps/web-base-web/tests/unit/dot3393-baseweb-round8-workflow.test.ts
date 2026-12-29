import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const docPath = join(root, 'docs/round8-workflow.md');
const doc = readFileSync(docPath, 'utf8');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');

/**
 * dot-3393 vòng 8 slice 6/6 — khóa tài liệu quy trình vòng 8:
 * sáu bước Planning → Review → Development → Testing → Review →
 * Publishing, mục tiêu 100 vòng review thật rồi parent mới xóa
 * Web MVC, ma trận hiện tại đọc từ review100-matrix.md (lịch sử
 * 131, hiệu lực 112, PASS-code 112/112, chưa kiểm tra trực tiếp),
 * phân công sáu slice rời rạc cộng một web-checker, tiêu chí kẹt
 * quá 30 phút tự thay thế và quy tắc dọn cây làm việc an toàn.
 * Tài liệu không tự nâng kết quả, không đổi trạng thái mục nào.
 */
describe('dot-3393 quy trình vòng 8 web-base-web', () => {
  it('tài liệu tồn tại, ghi nền và phạm vi slice 6/6', () => {
    expect(existsSync(docPath)).toBe(true);
    expect(doc).toContain('slice 6/6 vòng 8, dot-3393');
    expect(doc).toContain('`5dc9c9148`');
    expect(doc).toContain('không tự hợp nhất, không tự đẩy mã, không xóa Web MVC');
  });

  it('đủ sáu bước theo đúng thứ tự, không bước nào được bỏ qua', () => {
    expect(doc).toContain(
      'Planning → Review → Development → Testing → Review → Publishing',
    );
    const steps = [
      '### 1. Planning (lập kế hoạch)',
      '### 2. Review (rà soát kế hoạch)',
      '### 3. Development (phát triển)',
      '### 4. Testing (kiểm thử)',
      '### 5. Review (rà soát sau kiểm thử)',
      '### 6. Publishing (phát hành)',
    ];
    let last = -1;
    for (const step of steps) {
      const at = doc.indexOf(step);
      expect(at, step).toBeGreaterThan(last);
      last = at;
    }
    expect(doc).toContain('Không bước nào được bỏ qua vì việc nhỏ');
    expect(doc).toContain('Vai senior tự rà soát và tự phê duyệt');
    expect(doc).toContain('nghiên cứu ứng dụng tương tự');
    expect(doc).toContain('xanh biển và trắng trong, trang trọng, nghiêm túc');
    expect(doc).toContain('mọi nội dung tiếng Việt hiển thị phải đủ dấu');
  });

  it('mục tiêu 100 vòng review thật, parent mới xóa Web MVC', () => {
    expect(doc).toContain('đủ 100 vòng review thật đối chiếu');
    expect(doc).toContain('**parent** mới xóa Web MVC của Base Web');
    expect(doc).toContain('Worker tuyệt đối không tự xóa Web MVC');
    expect(doc).toContain('không đếm vòng hình');
    expect(doc).toContain('Chỉ parent kiểm chứng, hợp nhất vào V2.2, đẩy mã và xác minh');
    expect(doc).toContain('Worker dừng');
    // Số mục, số vòng và kết quả slice phải báo tách bạch.
    expect(doc).toContain('không gộp lẫn: số mục của ma');
    expect(doc).toContain('số vòng review đã đạt trên mục tiêu 100 vòng');
  });

  it('ma trận hiện tại khớp review100-matrix.md, không tự nâng kết quả', () => {
    // Nguồn sự thật là ma trận; tài liệu vòng 8 chỉ đọc lại số đó.
    expect(matrix).toContain('PASS 112 + PARTIAL 0 + MISSING 1 + BLOCKED 18 = 131');
    expect(matrix).toContain('**PASS-code 112/112**');
    expect(doc).toContain('131 mục (PASS 112, PARTIAL 0, MISSING 1, BLOCKED 18)');
    expect(doc).toContain('Mẫu số hiệu lực | **112** mục');
    expect(doc).toContain('**PASS-code 112/112**, PARTIAL 0');
    expect(doc).toContain('PASS hiện tại là PASS-code, chưa phải PASS trực tiếp');
    expect(doc).toContain('Cổng xóa Web MVC | Chưa mở');
    expect(doc).toContain('không đổi trạng thái mục nào và không tự nâng kết quả nào');
    const rows = [
      ...matrix.matchAll(
        /^\| (\d+) \| `([A-Za-z]+)\/([A-Za-z]+)` \|.*\| (PASS|PARTIAL|MISSING|BLOCKED) \|/gm,
      ),
    ];
    expect(rows).toHaveLength(131);
    const count = (s: string) => rows.filter((r) => r[4] === s).length;
    expect(count('PASS')).toBe(112);
    expect(count('PARTIAL')).toBe(0);
    expect(count('MISSING')).toBe(1);
    expect(count('BLOCKED')).toBe(18);
  });

  it('phân công đủ sáu slice rời rạc và một web-checker riêng', () => {
    for (const slice of ['Slice 1/6', 'Slice 2/6', 'Slice 3/6', 'Slice 4/6', 'Slice 5/6']) {
      expect(doc, slice).toContain(
        `| ${slice} | Một vùng việc rời rạc do controller chốt trước khi mở, nhánh và cây làm việc riêng |`,
      );
    }
    expect(doc).toContain('| Slice 6/6 (dot-3393) |');
    expect(doc).toContain('| Web-checker | Một agent riêng, liên tục mở web thật');
    expect(doc).toContain('phiên không hết hạn sớm, đối chiếu Web MVC gốc');
    expect(doc).toContain('không hai slice cùng sửa một vùng tệp');
    expect(doc).toContain('bị chặn bởi hàng');
    expect(doc).toContain('Web-checker không sửa mã của slice khác');
  });

  it('tiêu chí kẹt quá 30 phút tự thay, vòng mười lăm phút chỉ kiểm tra', () => {
    expect(doc).toContain('Vòng kiểm tra mười lăm phút chỉ kiểm tra');
    expect(doc).toContain('không hoạt động');
    expect(doc).toContain('quá 30 phút** thì coi là kẹt, dù trạng thái vẫn ghi đang chạy');
    expect(doc).toContain('đóng lại và thay bằng agent mới');
    expect(doc).toContain('không để yên chờ và không mở trùng');
    expect(doc).toContain('phần chưa chứng minh làm lại, không');
  });

  it('quy tắc kiểm thử an toàn và dọn cây làm việc không ép buộc', () => {
    for (const needle of [
      'Đăng nhập trình diễn tối đa một lần mỗi cổng',
      'sai một lần là dừng và',
      'Kiểm tra trực tiếp mặc định không ghi',
      'hàng giả đánh dấu rõ và đảo',
      'Một bản dựng tại một thời điểm, qua cổng bộ nhớ đã chốt',
      'Chỉ gỡ cây làm việc mà nhánh đã hợp nhất vào V2.2, cây sạch và',
      'kiểm tra lại cả ba điều kiện ngay trước mỗi lần',
      'chỉ gỡ liên kết, không xóa nội dung đích của liên kết',
      'không ép buộc; xóa',
      'nhánh bằng tùy chọn xóa an toàn, không xóa ép',
      'Giữ mọi cây bẩn, chưa hợp nhất, đang bị khóa và cây HO71 tuyệt',
      'Báo cáo số cây trước và sau, danh sách đã gỡ kèm nhánh',
    ]) {
      expect(doc, needle).toContain(needle);
    }
  });

  it('tài liệu tiếng Việt có dấu, không ký tự CJK', () => {
    expect(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/.test(doc)).toBe(false);
    expect(doc).toContain('Quy trình vòng 8');
    expect(doc).toContain('cây làm việc');
  });
});

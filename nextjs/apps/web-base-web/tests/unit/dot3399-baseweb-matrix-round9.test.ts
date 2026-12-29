import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const docPath = join(root, 'docs/round9-workflow.md');
const doc = readFileSync(docPath, 'utf8');
const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');

/**
 * dot-3399 vòng 9 slice 6/6 — khóa tài liệu vòng 9: vòng 9 là
 * review round tiếp theo tiến tới 100 vòng review thật, ma trận
 * hiệu lực 112 với PASS-code 112/112, đợt kiểm tra trực tiếp L1
 * đang chạy trong vòng này nhưng chưa tự nâng PASS live (PASS
 * live 0/112), sáu bước quy trình bắt buộc, phân công sáu slice
 * cộng một web-checker, tiêu chí kẹt quá 30 phút tự thay thế và
 * số liệu dọn cây làm việc thật 39 → 28. Tài liệu không đổi trạng
 * thái mục nào, không mở cổng xóa Web MVC.
 */
describe('dot-3399 ma trận và quy trình vòng 9 web-base-web', () => {
  it('tài liệu tồn tại, ghi nền và phạm vi slice 6/6', () => {
    expect(existsSync(docPath)).toBe(true);
    expect(doc).toContain('slice 6/6 vòng 9, dot-3399');
    expect(doc).toContain('`849ed8402`');
    expect(doc).toContain('đẩy mã, không xóa Web MVC');
    expect(matrix).toContain('vòng 9 slice 6/6 dot-3399, từ V2.2 `849ed8402`');
  });

  it('vòng 9 là review round tiếp theo tiến tới 100, chưa tính đã đạt', () => {
    for (const text of [doc, matrix]) {
      expect(text).toContain('vòng 9 là review round tiếp theo tiến tới');
      expect(text).toContain('100 vòng review thật');
    }
    expect(doc).toContain('Vòng 9 không phải vòng cuối');
    expect(doc).toContain('vòng 9 là vòng đang chạy, chưa tính là đã đạt');
    expect(matrix).toContain('Vòng 9 đang chạy nên chưa tính là vòng đã đạt');
    expect(doc).toContain('**parent** mới xóa Web MVC của Base Web');
    expect(doc).toContain('Worker tuyệt đối không tự xóa Web MVC');
    // Số mục, số vòng và kết quả đợt trực tiếp phải báo tách bạch.
    expect(doc).toContain('không gộp lẫn: số mục của ma');
    expect(doc).toContain('số vòng review đã đạt trên mục tiêu 100 vòng');
  });

  it('ma trận giữ nguyên 112/112 PASS-code, không đổi trạng thái mục', () => {
    expect(matrix).toContain('PASS 112 + PARTIAL 0 + MISSING 1 + BLOCKED 18 = 131');
    expect(matrix).toContain('**PASS-code 112/112**');
    expect(matrix).toContain('mẫu số hiệu lực **112**');
    expect(doc).toContain('131 mục (PASS 112, PARTIAL 0, MISSING 1, BLOCKED 18)');
    expect(doc).toContain('Mẫu số hiệu lực | **112** mục');
    expect(doc).toContain('**PASS-code 112/112**, PARTIAL 0');
    expect(doc).toContain('không đổi trạng thái mục nào và không tự nâng kết quả nào');
    expect(matrix).toContain('không đổi trạng thái mục nào');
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

  it('đợt L1 đang chạy vòng này, chưa tự nâng PASS live', () => {
    for (const text of [doc, matrix]) {
      expect(text).toContain('L1');
      expect(text).toContain('đang chạy trong vòng');
      expect(text).toContain('PASS live');
      expect(text).toContain('**0/112**');
    }
    expect(doc).toContain('không mục nào được tự nâng');
    expect(doc).toContain('L1 đang chạy chưa phải bằng chứng đã đạt');
    expect(doc).toContain('slice tài');
    expect(doc).toContain('liệu này không chạy L1 thay web-checker');
    expect(matrix).toContain('chưa mục nào được tự nâng PASS live');
    expect(matrix).toContain('cổng xóa Web MVC vẫn đóng');
    expect(doc).toContain('Cổng xóa Web MVC | Chưa mở');
    // Mười mục của họ L1 khớp kế hoạch kiểm tra trực tiếp.
    expect(matrix).toContain('1, 2, 4, 5, 7, 8, 9, 10, 11, 13');
  });

  it('đủ sáu bước theo đúng thứ tự, không bước nào được bỏ qua', () => {
    expect(doc).toContain(
      'Planning → Review → Development → Testing → Review → Publishing',
    );
expect(matrix).toContain('sáu bước Planning');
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

  it('phân công đủ sáu slice vòng 9 và một web-checker chạy L1', () => {
    for (const branch of [
      'dot-3394-baseweb-identitysig-live-ready',
      'dot-3395-baseweb-l1-session-guard',
      'dot-3396-baseweb-ocean-shell-home2',
      'dot-3397-baseweb-ocean-crud2',
      'dot-3398-baseweb-viet-dau-a11y',
      'dot-3399-baseweb-matrix-round9',
    ]) {
      expect(doc, branch).toContain(branch);
    }
    expect(doc).toContain('| Web-checker |');
    expect(doc).toContain('vòng 9 chạy đợt L1');
    expect(doc).toContain('không hai slice cùng sửa một vùng tệp');
    expect(doc).toContain('Web-checker không sửa mã của slice khác');
  });

  it('tiêu chí kẹt quá 30 phút tự thay, vòng mười lăm phút chỉ kiểm tra', () => {
    for (const text of [doc, matrix]) {
      expect(text).toContain('mười lăm phút chỉ kiểm');
      expect(text).toContain('quá 30 phút');
      expect(text).toContain('coi là kẹt');
      expect(text).toContain('không để yên chờ và không mở trùng');
    }
    expect(doc).toContain('đóng lại và thay bằng agent mới');
    expect(doc).toContain('phần chưa chứng minh làm lại, không');
  });

  it('kiểm thử an toàn và dọn cây 39 xuống 28 không ép buộc', () => {
    for (const needle of [
      'Đăng nhập trình diễn tối đa một lần mỗi cổng',
      'sai một lần là dừng và',
      'Kiểm tra trực tiếp mặc định không ghi',
      'hàng giả đánh dấu rõ và đảo',
      'Một bản dựng tại một thời điểm, qua cổng bộ nhớ đã chốt',
      'Trước khi dọn: 39 cây. Sau khi dọn: 28 cây. Đã gỡ 11 cây.',
      'chỉ gỡ liên',
      'kết, không xóa nội dung đích của liên kết',
      'không ép buộc; xóa',
      'an toàn, không xóa ép',
      'Giữ mọi cây bẩn, chưa hợp nhất,',
      'cây HO71 tuyệt đối không đụng tới',
      'lmsoft_openhis-wt3388',
      'lmsoft_openhis-wt3393',
      'wt-r167',
      'wt-r171',
    ]) {
      expect(doc, needle).toContain(needle);
    }
    expect(matrix).toContain('trước khi dọn 39 cây, sau khi dọn');
    expect(matrix).toContain('28 cây, đã gỡ 11 cây');
  });

  it('tài liệu tiếng Việt có dấu, không ký tự CJK', () => {
    expect(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/.test(doc)).toBe(false);
    expect(doc).toContain('Quy trình vòng 9');
    expect(doc).toContain('cây làm việc');
  });
});

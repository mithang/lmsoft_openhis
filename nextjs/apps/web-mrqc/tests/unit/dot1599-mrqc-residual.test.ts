import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1599 (residual MRQC chắc chắn, stacked dot-1592): (1) BllxTree tìm
 * kiếm bỏ sót mẫu không ghép được vào loại nên đếm/rỗng kết luận thiếu mẫu,
 * số mẫu đầu loại khi đang tìm trình bày số đã lọc như tổng, nút mở/thu tất
 * cả bấm không tác dụng khi đang tìm; (2) DrgGroupForm khẳng định tĩnh hồ
 * sơ mẫu duy nhất 01000, kết quả/lỗi không gắn số hồ sơ đã gửi, batch/
 * messages/mã rỗng hiện bảng/danh sách/ô trống; (3) tháng mặc định hộp tin
 * (trang + BFF da-gui) tính theo múi giờ máy chủ thay vì ngày ICT
 * (residual dot-1242); (4) intro cây/loại bệnh án liệt kê tĩnh 6 loại mẫu.
 * Giữ apiPath/payload/mặc định (kể cả số điền sẵn 01000 — bỏ mặc định chờ
 * parent quyết), không đụng Sfzh (parent quyết)/TinNhanClient/Shell/HO71.
 * DEPENDENCY: merge chuỗi MRQC …1592-1599 và dot-1137 + dot-1242
 * (formatDateISO) trước khi lên live.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const tree = read('src/components/BllxTree.tsx');
const drg = read('src/components/DrgGroupForm.tsx');
const inboxPage = read('src/app/thong-bao/page.tsx');
const inboxRoute = read('src/app/api/qc/thong-bao/da-gui/route.ts');
const treePage = read('src/app/cay-loai-mau-benh-an/page.tsx');
const typePage = read('src/app/loai-benh-an/page.tsx');

describe('dot-1599 MRQC residual chắc chắn', () => {
  it('BllxTree: unmatched vào tìm kiếm/đếm, đầu loại khớp/tổng, khóa mở-thu khi tìm, rỗng phân biệt', () => {
    expect(tree).toContain('const visibleUnmatched = useMemo(');
    expect(tree).toContain('tree.unmatched.filter(matches)');
    expect(tree).toContain('visibleNodes.reduce((s, n) => s + n.templates.length, 0) + visibleUnmatched.length');
    expect(tree).toContain('mẫu khớp tìm kiếm');
    expect(tree).toContain('totalTemplates: n.templates.length');
    // MRQC r44 S2: ghim cũ "disabled={q !== ''}" đỏ sẵn tại nền
    // 3d9733f3e — từ vòng 13 nút mở/thu dùng aria-disabled giữ
    // focus thay disabled thật; cập nhật ghim theo hành vi thật.
    expect(tree).toContain("aria-disabled={q !== '' || undefined}");
    expect(tree).toContain('Đang tìm kiếm nên các loại khớp luôn mở');
    expect(tree).toContain('kể cả mẫu chưa ghép được vào loại');
    expect(tree).toContain('Hệ thống gốc không trả loại bệnh án hay mẫu bệnh án nào trong lần tải này.');
    expect(tree).not.toContain('Không tìm thấy mẫu bệnh án nào với điều kiện trên.');
    // Nguồn dữ liệu giữ nguyên.
    expect(tree).toContain("fetch('/api/qc/cay-loai-mau')");
  });

  it('DrgGroupForm: bỏ khẳng định duy nhất, kết quả/lỗi gắn số đã gửi, rỗng hiện rõ', () => {
    expect(drg).not.toContain('Hồ sơ mẫu duy nhất có dữ liệu');
    expect(drg).not.toContain('01000 là hồ sơ mẫu duy nhất');
    expect(drg).toContain('không khẳng định đó là');
    expect(drg).toContain("useState('01000')");
    expect(drg).toContain('const [submittedZyh, setSubmittedZyh] = useState');
    expect(drg).toContain('setSubmittedZyh(target);');
    expect(drg).toContain('Kết quả cho số hồ sơ đã tra: {String(firstNonBlank(single.zyh, submittedZyh) ?? \'\')}'); // zyh trắng fallback số đã gửi, dot-1993 cập nhật ghim
    expect(drg).toContain('Số hồ sơ trên biểu mẫu đã thay đổi nhưng chưa được tra');
    expect(drg).toContain('Chưa nhập số hồ sơ');
    expect(drg).toContain('Bộ máy phân nhóm không trả thông điệp nào cho hồ sơ này.');
    expect(drg).toContain('Bộ xử lý không trả dòng kết quả nào cho lần chạy hàng loạt này');
    expect(drg).toContain('— (bộ xử lý không trả mã)');
    // MRQC r44 S2: Index rỗng/trắng fallback "(không rõ số hồ sơ)"
    // thay chuỗi thô cụt đuôi (residual vòng 38).
    expect(drg).toContain("`Hồ sơ thật ${r.Index.trim() ? r.Index.trim() : '(không rõ số hồ sơ)'}`");
    expect(drg).not.toContain("'Hồ sơ mẫu thật'");
    // Endpoint/payload giữ nguyên.
    expect(drg).toContain('fetch(`/api/qc/nhom-drg?zyh=${encodeURIComponent(target)}`)');
    expect(drg).toContain("fetch('/api/qc/nhom-drg?batch=1')");
  });

  it('hộp tin: tháng mặc định theo ngày ICT ở cả trang và BFF da-gui', () => {
    for (const src of [inboxPage, inboxRoute]) {
      expect(src).toContain('formatLocalDate().slice(0, 7)'); // dot-1996
      expect(src).not.toContain('now.getFullYear()');
      expect(src).not.toContain('now.getMonth()');
    }
    expect(inboxPage).toContain("import { formatLocalDate } from '@/lib/local-date';"); // dot-1996
    expect(inboxRoute).toContain("import { formatLocalDate } from '@/lib/local-date';"); // dot-1996
    // Điều kiện truy vấn giữ nguyên.
    expect(inboxPage).toContain("defaultParams={{ status: '', ksrq, jsrq }}");
    expect(inboxRoute).toContain('toDateTime(parsed.data.ksrq, false) ?? range.ksrq');
  });

  it('intro cây/loại bệnh án không liệt kê tĩnh danh sách loại mẫu', () => {
    expect(treePage).not.toContain('Cây 6 loại bệnh án');
    expect(treePage).toContain('Cây loại bệnh án theo dữ liệu hệ thống gốc trả về');
    expect(typePage).not.toContain('(Y lệnh đơn, Văn bản chăm sóc');
    expect(typePage).toContain('theo dữ liệu hệ thống gốc trả về');
  });
});

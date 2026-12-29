import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3059 slice4 quét cuối tiếng Việt có dấu (lệnh user
 * 2026-12-29 01:21 ICT: mọi nội dung tiếng Việt phải có dấu),
 * base V2.2 7e9dc3e6d, tiếp dot-3027/dot-3033/dot-3040/dot-3043.
 * Quy trình 6 bước: Planning (quét lại toàn portal gồm nội dung
 * demo/pilot mới: string literal + JSX text trong src, prose
 * docs + README + ROUTE-INVENTORY, public manifest/icon; không
 * đổi identifier/key/route/API field/testid) -> Review (senior
 * tự approve: bổ sung 3 lớp khóa mà scanner cũ chưa có —
 * (1) âm tiết không dấu mở rộng ngoài bộ dot-3033 (loi/benh/
 * nhan/vien/muc/loai/nhom/kham...), (2) cụm đúng dấu 514 cụm
 * bắt thiếu dấu một phần kiểu "Thông bao" mà scanner cũ bỏ sót
 * vì thay ký tự có dấu thành x, (3) nhãn tiếng Anh nguyên
 * chuỗi; allowlist rõ dữ liệu thật/slug) -> Development (0
 * chuỗi phải sửa: quét cuối sạch, chỉ thêm khóa này) ->
 * Testing (targeted vitest + eslint, scanner tự chứng minh bắt
 * mẫu sai) -> Review (0 hit ngoài allowlist) -> Publishing
 * (commit local cho parent; không merge/push/login, HO71
 * không đụng).
 *
 * Cụm mơ hồ đồng âm hợp lệ bị loại khỏi bộ cụm, có lý do:
 * "trả lại" (tra lại), "đồng ý" (Đông y), "thành công" (thanh
 * công cụ), "dữ liệu trống" (dữ liệu trong), "trước ăn" (trước
 * an toàn), "từ ngày" (từ ngay). Âm tiết hợp lệ không dấu
 * (trang/khoa/danh/chung/doanh/nghe/tru trong "trơn tru"...)
 * không nằm trong bộ âm tiết cấm.
 */

// Âm tiết khi viết đúng gần như luôn mang dấu; dạng không dấu
// trong văn bản hiển thị = thiếu dấu. Bổ sung ngoài dot-3033.
const EXTRA = new Set(
  (
    'loi benh nhan vien muc loai nhom phat thuong thue nhieu nho ' +
    'thap cham som xet nghiem chup sieu huyet nhiet sot kham chua ' +
    'phau thuat cuu hiem tat xay duyet yeu cau phan gop xep hong ' +
    'soat khuan giay phep thau ngan bach trach nhiem trinh ' +
    'xuat huan nghien kien tien tuc lien truc tuyen thuc dinh cuoc ' +
    'chieu thoai ung mem du lieu tinh rieng vat thiet suc hoi ' +
    'rang mui phoi tieu tiet nieu xuong khop noi mien truyen nhiem ' +
    'buou phuc chuc boi nghiep hanh thau sach toan kiem niem yet ' +
    'cong cuu kien trinh tuc thong dien xac nhan ' +
    'chuc nghiep dinh cong thuc thuong lien dien thoai phan mem ' +
    'thong tinh quyen rieng dong ngoai giua moi'
  ).split(' '),
);

// Cụm tiếng Việt đúng dấu: khớp dạng bỏ dấu nhưng khác nguyên
// văn ở từ ASCII thiếu dấu = thiếu dấu một phần/toàn phần.
const PHRASES: string[] = [
  'kiểm soát nhiễm khuẩn', 'thuế giá trị gia tăng', 'xét nghiệm nước tiểu',
  'hành chính quản trị', 'trang không tồn tại', 'giá trị tham chiếu',
  'nội dung thông báo', 'chẩn đoán hình ảnh', 'phục hồi chức năng',
  'an toàn người bệnh', 'đăng ký kinh doanh', 'điều trị ngoại trú',
  'kết quả xét nghiệm', 'nhập lại mật khẩu', 'biên lai thu tiền',
  'thông tin cá nhân', 'quản trị hệ thống', 'kế hoạch tổng hợp',
  'tài chính kế toán', 'thông tin liên hệ', 'đơn vị sự nghiệp',
  'điều trị nội trú', 'phòng chống dịch', 'phòng phẫu thuật',
  'không có dữ liệu', 'vui lòng thử lại', 'liên hệ quản trị',
  'cơ quan nhà nước', 'truy cập bị chặn', 'ký hiệu hóa đơn',
  'phòng giao dịch', 'hóa đơn điện tử', 'vật tư thiết bị',
  'ủy ban nhân dân', 'y học cổ truyền', 'ngừng hoạt động',
  'dữ liệu cá nhân', 'hồi sức cấp cứu', 'chưa có dữ liệu',
  'đánh dấu đã đọc', 'phiên đăng nhập', 'địa chỉ liên hệ',
  'giải phẫu bệnh', 'ngày giao dịch', 'quyền riêng tư', 'nhân viên y tế',
  'ngày tháng năm', 'kế toán trưởng', 'khám chữa bệnh', 'xét nghiệm máu',
  'đang hoạt động', 'thời điểm dùng', 'khám ngoại trú', 'không có quyền',
  'không tìm thấy', 'thời gian dùng', 'tổ chức cán bộ', 'quyền truy cập',
  'thiết bị y tế', 'nước sản xuất', 'quên mật khẩu', 'kỹ thuật viên',
  'xuất nhập tồn', 'ký sinh trùng', 'phòng cấp cứu', 'đã xảy ra lỗi',
  'gửi thông báo', 'bảo hiểm y tế', 'khoa điều trị', 'cộng hưởng từ',
  'giờ giao dịch', 'thông báo mới', 'đăng nhập lại', 'số điện thoại',
  'khu theo khoa', 'thẻ ngân hàng', 'nhà cung cấp', 'răng hàm mặt',
  'nhà sản xuất', 'doanh nghiệp', 'hết hiệu lực', 'đổi mật khẩu',
  'truyền nhiễm', 'tai mũi họng', 'thẻ bảo hiểm', 'dịch vụ công',
  'số giao dịch', 'mã định danh', 'phó giám đốc', 'chụp cắt lớp',
  'chuyển khoản', 'trưởng phòng', 'an ninh mạng', 'sản phụ khoa',
  'truyền thông', 'không đồng ý', 'tên viết tắt', 'tệp đính kèm',
  'mật khẩu mới', 'đồng ý xử lý', 'xuất báo cáo', 'chi tiết hơn',
  'mã giao dịch', 'kết thúc vào', 'số tài khoản', 'lỗi kết nối',
  'thư điện tử', 'hộ gia đình', 'cục quản lý', 'mất kết nối',
  'kết nối lại', 'thả vào đây', 'số bảo hiểm', 'giá dịch vụ',
  'nghề nghiệp', 'hạn sử dụng', 'đơn vị tính', 'giường bệnh',
  'nơi đăng ký', 'khoảng cách', 'trách nhiệm', 'chuyển tiếp',
  'trang trước', 'trang khung', 'chuyển viện', 'truyền dịch',
  'bình thường', 'mã bảo hiểm', 'mật khẩu cũ', 'trưởng khoa',
  'tháng trước', 'khen thưởng', 'thử lại sau', 'tiêm truyền', 'tiêm chủng',
  'cơ sở y tế', 'chiết khấu', 'thành tiền', 'bị từ chối', 'tên đầy đủ',
  'xương khớp', 'uống thuốc', 'điều dưỡng', 'phiếu khám', 'truyền máu',
  'ngoại khoa', 'phân quyền', 'xét nghiệm', 'chọn cơ sở', 'đọc tất cả',
  'chưa duyệt', 'liên thông', 'tiểu đường', 'phòng bệnh', 'khoa phòng',
  'không được', 'người nhận', 'tuần trước', 'menu nhanh', 'dùng thuốc',
  'thanh toán', 'phẫu thuật', 'nghiên cứu', 'ví điện tử', 'phòng khám',
  'giảm xuống', 'trực tuyến', 'bắt đầu từ', 'điện thoại', 'trạng thái',
  'bất thường', 'chuyên môn', 'hành chính', 'dinh dưỡng', 'mã số thuế',
  'hoàn thành', 'quyết định', 'số hóa đơn', 'thường trú', 'giới thiệu',
  'giải trình', 'chất lượng', 'tiêu chuẩn', 'kho vật tư', 'khuyến mãi',
  'đang xử lý', 'người dùng', 'mã hóa đơn', 'buổi chiều', 'chiều cao',
  'tháng sau', 'người tạo', 'bệnh viện', 'xuất file', 'buổi trưa',
  'liều dùng', 'đơn thuốc', 'hành nghề', 'chờ xử lý', 'kiểm toán',
  'buổi sáng', 'cuối cùng', 'dịch bệnh', 'bệnh nhân', 'tháng năm',
  'nhà thuốc', 'phiếu thu', 'định danh', 'tải xuống', 'giới tính',
  'phê duyệt', 'phó phòng', 'quảng cáo', 'nhân viên', 'chẩn đoán',
  'công khai', 'chức năng', 'tài khoản', 'sáng kiến', 'ngày sinh',
  'tổng tiền', 'kho thuốc', 'hết phiên', 'miễn dịch', 'xuất viện',
  'thông báo', 'nghiệp vụ', 'nhập file', 'huyết học', 'bồi dưỡng',
  'chọn file', 'khám bệnh', 'thuốc men', 'thông tin', 'chữa bệnh',
  'chứng chỉ', 'ngân sách', 'hướng dẫn', 'minh bạch', 'chữ ký số',
  'can thiệp', 'phòng ban', 'tổng cộng', 'không thể', 'cách dùng',
  'ngày dùng', 'thanh tra', 'người bán', 'quốc tịch', 'chi nhánh',
  'chưa được', 'kích hoạt', 'ngân hàng', 'trang chủ', 'nhập viện',
  'tiết niệu', 'người mua', 'thời gian', 'đăng xuất', 'quy trình',
  'trang sau', 'đăng nhập', 'người sửa', 'danh sách', 'chấp nhận',
  'giấy phép', 'năm trước', 'nghị định', 'di truyền', 'tháng này',
  'thần kinh', 'tổng quan', 'thủ thuật', 'ngoại trú', 'phiếu chi',
  'số thứ tự', 'tuổi tác', 'điện tim', 'sinh dục', 'hẹn khám', 'buổi tối',
  'nâng cao', 'đã duyệt', 'công dân', 'cấu hình', 'theo dõi', 'hội nghị',
  'kết thúc', 'mỗi ngày', 'thấp hơn', 'niêm yết', 'vào viện', 'đánh giá',
  'hiệu lực', 'khoa học', 'đính kèm', 'giám đốc', 'đến ngày', 'danh mục',
  'lần cuối', 'lao phổi', 'tăng lên', 'ngày giờ', 'hệ thống', 'xuất kho',
  'tiền mặt', 'kịch bản', 'sinh hóa', 'điều trị', 'quản trị', 'nội khoa',
  'nội dung', 'mặc định', 'giảm giá', 'nội tiết', 'hộ chiếu', 'tạm dừng',
  'năm sinh', 'tuần này', 'theo tên', 'tuần sau', 'đầu tiên', 'hội thảo',
  'chưa đọc', 'xếp loại', 'tải file', 'khoa cha', 'tim mạch', 'tiêu hóa',
  'đóng lại', 'căn cước', 'cân nặng', 'hiển thị', 'thống kê', 'hãy chọn',
  'cảnh báo', 'không có', 'xuất bản', 'thêm mới', 'nhập lại', 'hãy nhập',
  'kết luận', 'ung bướu', 'cải tiến', 'tái khám', 'truy cập', 'mới nhất',
  'tìm kiếm', 'chứng từ', 'phục hồi', 'nhịp thở', 'thất bại', 'ngày tạo',
  'ngày mai', 'phó khoa', 'bắt buộc', 'sản phẩm', 'in phiếu', 'nhập kho',
  'tổng cục', 'giám sát', 'menu cha', 'xác thực', 'biên lai', 'tập huấn',
  'căng tin', 'lọc theo', 'xem thêm', 'cập nhật', 'đấu thầu', 'huyết áp',
  'tôn giáo', 'ứng dụng', 'tâm thần', 'thông tư', 'tùy chọn', 'vui lòng',
  'ngày cấp', 'cho phép', 'thuế phí', 'chủ tịch', 'nhiệt độ', 'số lượng',
  'hạn dùng', 'chi tiết', 'bảo hiểm', 'quay lại', 'điện não', 'mật khẩu',
  'xác nhận', 'đang tải', 'tiếp tục', 'kiểm tra', 'đăng ký', 'vệ sinh',
  'tồn kho', 'hôm nay', 'vô hiệu', 'địa chỉ', 'lưu lại', 'điện tử',
  'từ chối', 'thu gọn', 'tài sản', 'kế toán', 'kỷ luật', 'vi sinh',
  'giá bán', 'đào tạo', 'mỗi lần', 'cũ nhất', 'gặp lỗi', 'đề xuất',
  'tải lên', 'báo cáo', 'an toàn', 'cao hơn', 'ký hiệu', 'nhân sự',
  'da liễu', 'tóm tắt', 'báo chí', 'một cửa', 'hôm qua', 'thi đua',
  'bộ y tế', 'sắp xếp', 'sử dụng', 'tạm trú', 'năm nay', 'dân tộc',
  'lịch sử', 'dữ liệu', 'dịch vụ', 'lưu trữ', 'đơn giá', 'thử lại',
  'bảo mật', 'tổ chức', 'nội soi', 'bắt đầu', 'mở rộng', 'cài đặt',
  'văn bản', 'ung thư', 'kiểm kê', 'mua sắm', 'hết hạn', 'thủ tục',
  'vắc xin', 'thủ quỹ', 'dụng cụ', 'ban đầu', 'ghi chú', 'chưa có',
  'cấp cứu', 'mã vạch', 'theo mã', 'kéo thả', 'nhận về', 'siêu âm',
  'kết quả', 'hồi sức', 'x quang', 'nội trú', 'cá nhân', 'năm sau',
  'hóa đơn', 'tiêu đề', 'sở y tế', 'ra viện', 'tên gọi', 'dược sĩ',
  'vai trò', 'ổn định', 'mẫu số', 'đơn vị', 'gây mê', 'có lỗi', 'hủy bỏ',
  'tất cả', 'thư ký', 'hợp lệ', 'gửi đi', 'dị ứng', 'gây tê', 'tế bào',
  'lệ phí', 'sau ăn', 'xảy ra', 'đã lưu', 'hô hấp', 'chỉ số', 'ý kiến',
  'vật tư', 'số lần', 'xạ trị', 'bảo vệ', 'số thẻ', 'cơ bản', 'xóa bỏ',
  'bác sĩ', 'đã xóa', 'thứ tự', 'đã đọc', 'họ tên', 'số lô', 'xử lý',
  'nơi ở', 'hồ sơ', 'mở ra', 'mã số', 'ẩn đi', 'in ấn',
];

// Nhãn tiếng Anh nguyên chuỗi không được hiện trên giao diện.
const ENGLISH_WHOLE = new Set([
  'Loading', 'Loading...', 'Please wait', 'No data', 'No data available',
  'Save', 'Cancel', 'Delete', 'Edit', 'Search', 'Submit', 'Close',
  'Back', 'Next', 'Previous', 'Error', 'Success', 'Warning', 'Confirm',
  'Yes', 'No', 'Add new', 'View details', 'Something went wrong',
  'Failed to fetch', 'Load failed', 'Network error', 'Try again',
]);

const ALLOWLIST: Array<{ file: string; token: string; reason: string }> = [
  {
    file: 'src/components/ChargeItemSearch.tsx',
    token: 'kham',
    reason: 'ví dụ từ khóa "So kham" là tên hạng mục thật trong dữ liệu gốc (sfxmmc), không sửa dữ liệu',
  },
  {
    file: 'src/components/MedicineSearch.tsx',
    token: 'hong',
    reason: 'ví dụ từ khóa "Hong hoa" là tên thuốc thật trong dữ liệu gốc (ypmc)',
  },
  {
    file: 'ROUTE-INVENTORY.md',
    token: 'hong',
    reason: 'trích tên thuốc thật "Hong hoa" như dữ liệu gốc',
  },
  {
    file: 'docs/x21-live-coverage.md',
    token: 'thuoc',
    reason: 'slug route trần trong danh sách route chờ web-checker',
  },
];

const appRoot = join(__dirname, '..', '..');

function stripDiacritics(s: string): string {
  return s
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function clean(s: string): string {
  return s
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\blang="[^"]*"/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, ' ')
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ');
}

const PHRASE_BY_FIRST = new Map<string, string[][]>();
for (const p of PHRASES) {
  const pw = p.split(' ');
  const key = stripDiacritics(pw[0]);
  const list = PHRASE_BY_FIRST.get(key) ?? [];
  list.push(pw);
  PHRASE_BY_FIRST.set(key, list);
}

function violationsIn(text: string): string[] {
  // dot-3109: cụm đúng bị bắt nhầm xuyên ranh giới từ —
  // "tuân thủ quy trình" khớp cụm "thủ quỹ" (thủ của "tuân
  // thủ" + quy của "quy trình" đúng không dấu), "vệ tinh"
  // chứa "tinh" đúng không dấu (bộ cấm cho "tính"). Chỉ bỏ
  // khi phần có dấu viết đúng, nên "thu quy"/"ve tinh" trần
  // vẫn bị bắt.
  const normalized = text
    .replace(/tuân thủ quy/gi, 'tuân thủ')
    .replace(/vệ tinh/gi, 'vệ');
  const words = clean(normalized).match(/[\p{L}]+/gu) ?? [];
  const stripped = words.map((w) => stripDiacritics(w).toLowerCase());
  const out: string[] = [];
  words.forEach((w, i) => {
    if (/^[A-Za-z]+$/.test(w) && EXTRA.has(w.toLowerCase())) {
      out.push(w.toLowerCase());
    }
    for (const pw of PHRASE_BY_FIRST.get(stripped[i]) ?? []) {
      const span = stripped.slice(i, i + pw.length);
      if (span.length < pw.length) continue;
      if (!pw.every((x, j) => stripDiacritics(x) === span[j])) continue;
      const orig = words.slice(i, i + pw.length).map((x) => x.toLowerCase());
      if (orig.every((x, j) => x === pw[j])) continue;
      // Từ có dấu mà khác dấu đúng = cụm hợp lệ khác nghĩa
      // (Đông y, tắt cả...), không phải thiếu dấu.
      const toneDiff = pw.some(
        (x, j) => !/^[A-Za-z]+$/.test(words[i + j]) && orig[j] !== x,
      );
      if (toneDiff) continue;
      const missing = pw.some(
        (x, j) =>
          /^[A-Za-z]+$/.test(words[i + j]) && stripDiacritics(x) !== x,
      );
      if (missing) out.push(pw.join(' '));
    }
  });
  return [...new Set(out)];
}

interface Hit {
  file: string;
  line: number;
  tokens: string[];
  text: string;
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

let cached: { hits: Hit[]; english: Hit[]; files: number; strings: number } | null =
  null;
function scan(): { hits: Hit[]; english: Hit[]; files: number; strings: number } {
  if (cached) return cached;
  const hits: Hit[] = [];
  const english: Hit[] = [];
  let strings = 0;
  const srcFiles = walk(join(appRoot, 'src')).filter((p) => /\.(ts|tsx)$/.test(p));
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const p of srcFiles) {
    const rel = relative(appRoot, p);
    const raw = readFileSync(p, 'utf8');
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1');
    const check = (s: string, index: number) => {
      strings += 1;
      const line = code.slice(0, index).split('\n').length;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        hits.push({ file: rel, line, tokens, text: s.trim().slice(0, 120) });
      }
      if (ENGLISH_WHOLE.has(s.trim())) {
        english.push({ file: rel, line, tokens: [s.trim()], text: s.trim() });
      }
    };
    for (const m of code.matchAll(stringRe)) {
      const s = m[0].slice(1, -1);
      if (s.length >= 3) check(s, m.index);
    }
    if (p.endsWith('.tsx')) {
      for (const m of code.matchAll(jsxRe)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        if (s.length < 3 || /[()=;]|const |useState|useRef|Promise/.test(s)) {
          continue;
        }
        check(s, m.index);
      }
    }
  }
  const proseFiles = [
    ...walk(join(appRoot, 'docs')).filter((p) => p.endsWith('.md')),
    join(appRoot, 'README.md'),
    join(appRoot, 'ROUTE-INVENTORY.md'),
    join(appRoot, 'public', 'manifest.webmanifest'),
    join(appRoot, 'public', 'icon.svg'),
  ];
  for (const p of proseFiles) {
    const rel = relative(appRoot, p);
    let inFence = false;
    readFileSync(p, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (line.trim().startsWith('```')) {
          inFence = !inFence;
          return;
        }
        if (inFence) return;
        strings += 1;
        const tokens = violationsIn(line);
        // hong/thuoc trong prose là dữ liệu thật/slug (allowlist);
        // EXTRA không chứa hai âm tiết này nên bổ sung kiểm tra
        // riêng để allowlist không stale.
        const words = clean(line).match(/[\p{L}]+/gu) ?? [];
        for (const w of words) {
          const lw = w.toLowerCase();
          if ((lw === 'hong' || lw === 'thuoc') && !tokens.includes(lw)) {
            tokens.push(lw);
          }
        }
        if (tokens.length > 0) {
          hits.push({
            file: rel,
            line: i + 1,
            tokens,
            text: line.trim().slice(0, 120),
          });
        }
      });
  }
  cached = { hits, english, files: srcFiles.length + proseFiles.length, strings };
  return cached;
}

describe('dot3059 quét cuối tiếng Việt có dấu (src + docs + public)', () => {
  it('scanner bắt thiếu dấu một phần và âm tiết mở rộng, bỏ qua cụm hợp lệ', () => {
    expect(violationsIn('Thông bao mới')).toContain('thông báo');
    expect(violationsIn('benh nhan chua duoc kham')).toContain('benh');
    expect(violationsIn('loi ket noi mang')).toContain('loi');
    expect(violationsIn('danh muc loai nhom')).toContain('danh mục');
    expect(violationsIn('Thông báo mới, bệnh nhân đã được khám')).toEqual([]);
    expect(violationsIn('Thuốc Đông y, thanh công cụ, dữ liệu trong')).toEqual([]);
    expect(violationsIn('Trang sau · Menu nhanh · Khoa cha · Doanh nghiệp')).toEqual([]);
    // dot-3109: cụm đúng không bị bắt nhầm, dạng trần vẫn bị bắt.
    expect(
      violationsIn('Tuân thủ quy trình, hệ thống vệ tinh, thủ quỹ'),
    ).toEqual([]);
    expect(violationsIn('tuan thu quy trinh')).toContain('thủ quỹ');
    expect(violationsIn('he thong ve tinh')).toContain('tinh');
  });

  it('quét đủ phạm vi: trên 300 file src và trên 10000 chuỗi/dòng', () => {
    const { files, strings } = scan();
    expect(files).toBeGreaterThan(300);
    expect(strings).toBeGreaterThan(10000);
  }, 60000);

  it('0 chuỗi thiếu dấu ngoài allowlist dữ liệu thật/slug', () => {
    const { hits } = scan();
    const bad = hits.filter(
      (h) =>
        !h.tokens.every((t) =>
          ALLOWLIST.some((a) => a.file === h.file && a.token === t),
        ),
    );
    expect(
      bad.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  }, 60000);

  it('allowlist không stale và 0 nhãn tiếng Anh nguyên chuỗi', () => {
    const { hits, english } = scan();
    for (const a of ALLOWLIST) {
      expect(
        hits.some((h) => h.file === a.file && h.tokens.includes(a.token)),
        `${a.file} ${a.token}: ${a.reason}`,
      ).toBe(true);
    }
    expect(english.map((h) => `${h.file}:${h.line} ${h.text}`)).toEqual([]);
  }, 60000);
});

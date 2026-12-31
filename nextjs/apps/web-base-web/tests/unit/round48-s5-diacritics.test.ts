import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 48 slice S5 (web-base-web): audit tiếng Việt có dấu,
 * ký tự CJK hiển thị và từ mượn tiếng Anh trên toàn bộ chuỗi
 * hiển thị trong src, nền V2.2 e13eb690e. Quy trình sáu bước:
 * Planning (quét 165 tệp src gồm 94 .ts + 69 .tsx + icon.svg +
 * globals.css, cộng favicon.ico/apple-icon.png và public;
 * trích mọi chuỗi literal và chữ JSX ngoài chú thích — audit
 * thật 8.810 literal, trong đó 1.019 lượt chuỗi thuần ASCII
 * nhiều từ mà 609 dạng phân biệt gần như toàn mã lớp định
 * kiểu, phần không phải mã lớp chỉ còn tên riêng/âm tiết hợp
 * lệ không dấu/chỉ thị khung/mã Lua của phiên; đối chiếu thêm
 * bề mặt guard vòng 47 chưa khóa: CJK mở rộng gồm bộ thủ,
 * dấu câu CJK, bopomofo, Hangul Jamo, dạng toàn chiều rộng và
 * mặt phẳng bổ sung U+20000 trở lên, ký tự ẩn/điều khiển hai
 * chiều/vùng dùng riêng, chuỗi không chuẩn NFC, đặt dấu thanh
 * kiểu cũ trên oa/oe cuối âm tiết, thực thể HTML có tên, mã
 * thoát hex và dựng chữ bằng mã ký tự/giải mã base64) ->
 * Review (senior tự approve: audit thật cho 0 chuỗi thiếu
 * dấu, 0 CJK kể cả các khoảng mở rộng, 0 từ mượn ngoài tên
 * riêng/thuật ngữ chuẩn, 0 U+FFFD/mojibake, 0 ký tự ẩn, toàn
 * src đã NFC, chữ hiển thị không còn đặt dấu kiểu cũ — dạng
 * "hoá" duy nhất nằm trong chú thích, không hiển thị — nên
 * không sửa chuỗi hiển thị nào ở vòng này, sửa bừa tên riêng
 * hay chú thích sẽ sai nhận diện/phạm vi; thay vào đó mở rộng
 * guard: âm tiết/cụm y tế, bảo hiểm y tế, tài chính và hành
 * chính dễ thiếu dấu đời sau, từ mượn giao diện đời sau, khóa
 * các bề mặt mới nêu ở Planning cùng tồn kho dựng chữ bằng mã
 * ký tự/base64 đúng hiện trạng có lý do; âm tiết hợp lệ không
 * dấu phổ biến như phong/gian/tham/che/do/quy/noi/ket/bao/
 * mat/tu và từ map/note/post trùng tên hàm/khóa/mã phương thức
 * không khóa đơn lẻ để tránh báo nhầm, chỉ bắt qua cụm rõ
 * nghĩa hoặc khi đứng trong câu hiển thị nhiều từ) ->
 * Development (chỉ thêm tệp kiểm tra này; không đổi mã định
 * danh, khóa, route, chuỗi hiển thị, Shell.tsx, globals.css
 * hay tài liệu của S6) ->
 * Testing (targeted vitest tệp này + guard vòng 47, không
 * next build, không đăng nhập thật) ->
 * Review (quét lại 0 vi phạm, allowlist/danh sách ASCII/enum
 * và tồn kho dựng chữ không stale, diff chỉ một tệp kiểm tra,
 * symlink node_modules không đưa vào commit) ->
 * Publishing (commit local cho parent; không hợp nhất, không
 * đẩy mã, HO71 không đụng).
 */

// Âm tiết tiếng Việt khi viết đúng gần như luôn mang dấu; xuất
// hiện dạng không dấu trong văn bản hiển thị là thiếu dấu.
// Vòng 33 bổ sung từ audit thật (0 lần xuất hiện hợp lệ trong
// src): dang, cua, voi, den, tren, ngoai, giua, neu, chua,
// cac, nhung, bon, tam, chin, tram, nghin, trieu, chieu, toi,
// som, cham, xau, dep, lon, nho, thap, dai, rong, hep, thua,
// chinh, phu. Âm tiết hợp lệ không dấu phổ biến (trang, khoa,
// chung, xem, thanh, quan, danh, song, lang, theo, trong,
// khi, hay, chi, cung, bao, thang trong thang máy...) không
// nằm ở đây, chỉ bắt qua cụm rõ nghĩa bên dưới.
const STRONG = new Set(
  (
    'khong duoc nguoi truong duong phuong huong tuong luong cuong ' +
    'chuyen truyen tuyen quyen nguyen thong dong cong long ' +
    'hong cang hang vang tinh dinh hinh lanh manh tien hien bien ' +
    'dien lien mien phien kien tuan chuan luan hoan toan doan dem ' +
    'them mem tot mot sach mach cach khach lich dich thich truoc ' +
    'buoc nuoc thuoc tuoi muoi cuoi duoi chiu hieu lieu thieu dieu ' +
    'kieu rieng xuong buon muon luon viec tiec biet thiet kiet ' +
    'chiec quoc dang viet benh nghiem xuat nhap chon luu xoa ' +
    'nhan phan khop luoi rac chuoi thuan muc thuc phuc luc cuc ' +
    'duc vuc buc chuc suc tuc dia nghia huu giu ' +
    'dang cua voi den tren ngoai giua neu chua cac nhung bon tam ' +
    'chin tram nghin trieu chieu toi som cham xau dep lon nho ' +
    'thap dai rong hep thua chinh phu ' +
    // Vòng 47 S5: âm tiết y tế/hành chính khi viết đúng gần như
    // luôn mang dấu, audit thật 0 lần xuất hiện hợp lệ trong src.
    'vien khoe phap luat nghiep dieu gioi viem nhiem phau thuat ' +
    'cuu tich tieu huyet phoi mui rang loet ngat nhe sieu chup ' +
    'lop buou khang tiem thue ngan khoan phieu hoach duyet sua ' +
    'huy vung huyen thon cang gac tiep hanh phep ' +
    // Vòng 48 S5: âm tiết khi viết đúng gần như luôn mang
    // dấu, audit thật 0 lần xuất hiện hợp lệ trong src.
    'quyet khuan nghich ich trach khieu thuong nhuong ' +
    'khiem ton'
  ).split(' '),
);

const PHRASES = [
  'vui long', 'that bai', 'thanh cong', 'bat buoc', 'hop le',
  'du lieu', 'nguoi dung', 'mat khau', 'dang nhap', 'dang xuat',
  'tim kiem', 'them moi', 'cap nhat', 'xac nhan', 'thong bao',
  'canh bao', 'trang thai', 'danh sach', 'chi tiet', 'dia chi',
  'dien thoai', 'ghi chu', 'vai tro', 'nhan vien', 'benh vien',
  'benh nhan', 'to chuc', 'he thong', 'quan tri', 'cai dat',
  'cau hinh', 'bao cao', 'thong ke', 'lich su', 'het han',
  'tu choi', 'cho phep', 'kiem tra', 'ket qua', 'so luong',
  'don vi', 'dich vu', 'danh muc', 'phan quyen', 'tai khoan',
  'khong the', 'khong co', 'chua co', 'chua duoc', 'hay chon',
  'hay nhap', 'nhap lai', 'thu lai', 'quay lai', 'tiep tuc',
  'hoan thanh', 'dang tai', 'xu ly', 'gap loi', 'truy cap',
  'bi tu choi', 'du quyen', 'ho ten', 'ngay sinh', 'gioi tinh',
  'phong ban', 'gia ban', 'ton kho', 'han su dung', 'quyet dinh',
  'van ban', 'thong tu', 'nghi dinh', 'phai co', 'da xoa',
  'da luu', 'co so', 'ung dung', 'thu phi', 'bac si', 'chuc vu',
  'dan toc', 'quoc tich', 'chan doan', 'khu benh', 'ma loi',
  'tinh chat', 'cach dung', 'dang bao che', 'phan loai',
  'phuong thuc', 'nhap xuat', 'tra tien', 'tien mat', 'khoan thu',
  'phuc hoi', 'gioi thieu', 'tu dien', 'toan cuc',
  'du lieu co ban', 'chung hau', 'dong y', 'vi tri',
  'xet nghiem', 'phi xet', 'kham ngoai', 'ngoai tru', 'so kham',
  'tong quan', 'khong tim thay', 'da xay ra', 'bieu tuong',
  'bieu mau', 'co so du lieu', 'du lieu co so', 'trang dang nhap',
  'cap quyen', 'thu quyen', 'hieu luc', 'vo hieu', 'dong bo',
  'tu tra', 'gia ban le', 'nha san xuat', 'dang ky', 'thuong mai',
  'noi tru', 'can lam sang',
  'su dung', 'noi dung', 'chuc nang', 'tinh nang', 'thoi gian',
  'huong dan', 'lien he', 'trang chu', 'sao luu', 'khoi phuc',
  'tai xuong', 'tai len', 'phien ban', 'tro giup', 'dia diem',
  'vi du', 'thoi gian cho', 'danh sach duoc phep', 'ma thao tac',
  'gia tri', 'chac chan', 'dang hong', 'huu han', 'trung thuc',
  'khai bao', 'ma tho', 'o luoi', 'hien thi', 'khong khop',
  'chuoi trang', 'chuoi that', 'phan trang gia', 'nguyen thap',
  'lop trung gian', 'tai khoan dich vu', 'thieu cau hinh',
  'chu co dau', 'toi da', 'hien tai', 'rut ngan', 'luu lai',
  'phan trang', 'ma vach', 'uy quyen', 'xac thuc', 'ket noi',
  // Vòng 33 S5: cụm hành chính/y tế và cụm quanh âm tiết hợp
  // lệ không dấu, chỉ rõ nghĩa khi đứng cùng nhau.
  'se duoc', 'se bi', 'nen dung', 'can phai', 'da duoc', 'da bi',
  'van con', 'van chua', 'la mot', 'la cua', 'co the', 'co duoc',
  'man hinh', 'giao dien', 'bang dieu khien', 'dieu khien',
  'tong hop', 'chi so', 'so lieu', 'sap xep', 'bo loc',
  'dieu kien loc', 'ket qua tim kiem', 'khong co ket qua',
  'dang tai du lieu', 'quyen truy cap', 'khong co quyen',
  'phien dang nhap', 'het han phien', 'quen mat khau',
  'doi mat khau', 'dat lai mat khau', 'mat khau moi',
  'mat khau cu', 'ten dang nhap', 'thong tin ca nhan',
  'ho so ca nhan', 'khoa tai khoan', 'mo khoa tai khoan',
  'nhat ky he thong', 'cau hinh he thong', 'trang thai he thong',
  'bao tri he thong', 'ngat ket noi', 'mat ket noi', 'ket noi lai',
  'loi ket noi', 'may chu', 'may tram', 'trinh duyet', 'thiet bi',
  'di dong', 'may tinh', 'mang noi bo', 'dia chi mang', 'giao thuc',
  'tuong lua', 'chung chi so', 'chu ky so', 'ma hoa', 'giai ma',
  'ma xac thuc', 'ma xac nhan', 'ma bao mat', 'ma truy cap',
  'bao hiem y te', 'bao hiem xa hoi', 'can cuoc cong dan',
  'chung minh nhan dan', 'ho chieu', 'giay khai sinh', 'so ho khau',
  'dia chi thuong tru', 'dia chi tam tru', 'que quan', 'noi sinh',
  'tinh trang hon nhan', 'nghe nghiep', 'trinh do hoc van',
  'ton giao', 'thang nay', 'thang truoc', 'thang sau', 'hang thang',
  'moi thang', 'trong thang',
  // Vòng 47 S5: cụm y tế/hành chính/tổ chức dễ thiếu dấu,
  // audit thật 0 lần xuất hiện dạng không dấu trong src.
  'y te', 'xa hoi', 'cong dan', 'chung minh', 'giao duc',
  'dao tao', 'hoc sinh', 'sinh vien', 'can bo', 'cong chuc',
  'vien chuc', 'lao dong', 'hop dong', 'bao hiem', 'kham benh',
  'chua benh', 'dieu tri', 'phau thuat', 'cap cuu', 'hoi suc',
  'sieu am', 'noi soi', 'sinh thiet', 'te bao', 'vi sinh',
  'hoa sinh', 'huyet hoc', 'mien dich', 'di ung', 'khang sinh',
  'tiem chung', 'truyen dich', 'truyen mau', 'giai phau',
  'chan thuong', 'thuong tich', 'tai nan', 'bang cap',
  'chung chi', 'giay phep', 'ma so thue', 'so tai khoan',
  'ngan hang', 'chuyen khoan', 'thanh toan', 'hoa don',
  'bien lai', 'phieu thu', 'phieu chi', 'de nghi', 'to trinh',
  'cong van', 'chi thi', 'ke hoach', 'tong ket', 'danh gia',
  'kiem dinh', 'tham dinh', 'phe duyet', 'ky duyet', 'ban hanh',
  'het hieu luc', 'gia han', 'dieu chinh', 'bo sung', 'sua doi',
  'bai bo', 'huy bo', 'tam dung', 'dinh chi', 'khoi dong',
  'ket thuc', 'bat dau', 'tien do', 'thoi han', 'thoi diem',
  'dia ban', 'khu vuc', 'vung mien', 'tinh thanh', 'quan huyen',
  'phuong xa', 'thon ban', 'to dan pho', 'duong pho', 'so nha',
  'tang lau', 'phong hop', 'hoi truong', 'nha xe', 'bai do xe',
  'cang tin', 'nha an', 'ky tuc xa', 'thu vien', 'phong doc',
  'phong may', 'vat tu', 'trang thiet bi', 'dung cu', 'hoa chat',
  'sinh pham', 'duoc pham', 'my pham', 'thuc pham', 'do uong',
  'nuoc sach', 've sinh', 'moi truong', 'rac thai', 'nuoc thai',
  'khi thai', 'phong chay', 'chua chay', 'an ninh', 'trat tu',
  'an toan', 'bao ve', 'gac cong', 'le tan', 'tu van', 'ho tro',
  'cham soc', 'phuc vu', 'tiep don', 'dang ky kham', 'so thu tu',
  'phieu kham', 'benh an', 'ho so', 'giay ra vien',
  'giay chuyen vien', 'giay hen', 'lich hen', 'tai kham',
  'kham lai', 'theo doi', 'quan sat', 'nguy co', 'bien chung',
  'di chung', 'tu vong', 'song sot', 'hoi phuc', 'ra vien',
  'nhap vien', 'chuyen vien', 'chuyen khoa', 'da khoa',
  'chuyen nganh', 'sau dai hoc', 'dai hoc', 'cao dang',
  'trung cap', 'so cap', 'chung chi hanh nghe',
  'giay phep hanh nghe', 'ha sot', 'sot cao', 'dau dau',
  'dau bung', 'kho tho', 'met moi', 'chan an', 'mat ngu',
  'tieu chay', 'tao bon', 'buon non', 'chong mat', 'ho khan',
  'ho co dom', 'dau nguc', 'dau lung', 'dau khop', 'sung phu',
  'phat ban', 'ngua da', 'vang da', 'xuat huyet', 'thieu mau',
  'tang huyet ap', 'ha huyet ap', 'dai thao duong', 'suy than',
  'suy gan', 'suy tim', 'hen suyen', 'viem phoi', 'viem gan',
  'lao phoi', 'ung thu', 'dot quy', 'nhoi mau', 'roi loan',
  'tram cam', 'lo au', 'mat tri nho', 'sa sut tri tue',
  // Vòng 48 S5: cụm y tế/bảo hiểm y tế/tài chính/hành chính
  // dễ thiếu dấu, audit thật 0 lần xuất hiện dạng không dấu
  // trong src.
  'suc khoe', 'cham soc suc khoe', 'y hoc co truyen', 'tay y',
  'duoc lieu', 'thao duoc', 'cham cuu', 'bam huyet',
  'vat ly tri lieu', 'phuc hoi chuc nang', 'dinh duong',
  'tiet che', 'an toan thuc pham', 'kiem soat nhiem khuan',
  'tiet khuan', 'vo khuan', 'chan doan hinh anh',
  'giai phau benh', 'te bao hoc', 'di truyen',
  'sinh hoc phan tu', 'huyet thanh', 'nuoc tieu', 'phan tich',
  'ket luan', 'de xuat', 'khuyen nghi', 'phan ung co hai',
  'tac dung phu', 'chong chi dinh', 'chi dinh', 'lieu dung',
  'duong dung', 'bao quan', 'dong goi', 'toa thuoc',
  'don thuoc', 'ke don', 'cap phat thuoc', 'kham suc khoe',
  'kham tong quat', 'kham dinh ky', 'tiem phong', 'phong benh',
  'phong ngua', 'dich benh', 'o dich', 'cach ly', 'truy vet',
  'xet nghiem nhanh', 'ket qua xet nghiem', 'chi so xet nghiem',
  'gioi han binh thuong', 'bat thuong', 'nguy hiem', 'khan cap',
  'uu tien', 'phan loai benh nhan', 'tiep nhan benh nhan',
  'chuyen tuyen', 'vuot tuyen', 'dung tuyen', 'trai tuyen',
  'thong tuyen', 'kham thong tuyen', 'muc huong',
  'dong chi tra', 'cung chi tra', 'chi phi kham chua benh',
  'chi phi dieu tri', 'tong chi phi', 'tam ung', 'hoan ung',
  'quyet toan', 'thanh quyet toan', 'doi soat', 'chung tu',
  'so sach', 'ke toan', 'kiem toan', 'ngan sach', 'du toan',
  'phan bo', 'cap phat', 'giai ngan', 'can doi',
  'thang du', 'tham hut', 'nghi quyet', 'bien ban', 'du an',
  'chuong trinh', 'muc tieu', 'chi tieu', 'giam sat',
  'xu phat', 'khieu nai', 'to cao', 'phan anh',
  'kien nghi', 'tham quyen', 'trach nhiem', 'nghia vu',
  'quyen loi', 'che do', 'chinh sach', 'quy dinh', 'quy che',
  'noi quy', 'dieu le', 'thoa thuan', 'cam ket',
  'bao mat thong tin', 'an toan thong tin', 'du lieu ca nhan',
  'quyen rieng tu', 'su dong y', 'dong y dieu tri',
];

// Từ mượn/viết tắt tiếng Anh chưa Việt hoá trong câu hiển thị.
// Chỉ bắt khi đứng riêng trong chuỗi nhiều từ: khóa một từ
// (NODE_ENV 'production'), mã lớp gạch nối, định danh camelCase
// và đường dẫn không phải câu hiển thị. Thuật ngữ chuẩn giữ
// nguyên nằm ở allowlist dưới đây. 'byte' (đơn vị dung lượng),
// 'email'/'fax' (thuật ngữ chuẩn), 'Esc' (tên phím), viết tắt
// chuẩn API/HTTP/BHYT/ICD-10 và code/name/title (dễ trùng mảnh
// định danh trong mẫu nội suy lồng nhau và danh sách trường
// 'Code,Id,Name,ShortName,zt') không nằm ở đây.
const LOANWORDS = new Set([
  'menu', 'field', 'vd', 'production', 'dev', 'allowlist',
  'payload', 'bigint', 'timeout', 'failed', 'unknown', 'action',
  'total', 'offset', 'limit', 'rows', 'dashboard', 'loading',
  'bff', 'stub', 'parity', 'premium', 'ocean', 'hero', 'chip',
  'panel', 'badge', 'modal', 'tooltip', 'dropdown', 'sidebar',
  'breadcrumb', 'pagination', 'workflow', 'server', 'client',
  'browser', 'online', 'offline', 'search', 'filter', 'sort',
  'save', 'cancel', 'delete', 'edit', 'create', 'update',
  'close', 'login', 'logout', 'home', 'back', 'next',
  'previous', 'profile', 'settings', 'help', 'support',
  'contact', 'version', 'copyright', 'required', 'invalid',
  'valid', 'active', 'inactive', 'enabled', 'disabled',
  'readonly', 'lookup', 'mapping', 'chart', 'report',
  'preview', 'refresh', 'retry', 'confirm', 'alert', 'notice',
  'message',
  // Vòng 33 S5: từ giao diện/quản trị/y tế đời sau, audit thật
  // 0 lần xuất hiện trong câu hiển thị nhiều từ ở src hiện tại.
  'form', 'table', 'tab', 'tabs', 'card', 'button', 'input',
  'select', 'checkbox', 'radio', 'toggle', 'switch', 'header',
  'footer', 'layout', 'theme', 'dark', 'light', 'user', 'users',
  'password', 'username', 'account', 'role', 'roles',
  'permission', 'permissions', 'admin', 'system', 'data',
  'item', 'items', 'description', 'error', 'errors', 'success',
  'warning', 'info', 'detail', 'details', 'list', 'page',
  'view', 'add', 'remove', 'clear', 'apply', 'reset', 'submit',
  'send', 'download', 'upload', 'export', 'import', 'print',
  'copy', 'paste', 'undo', 'redo', 'optional', 'session',
  'token', 'cookie', 'cache', 'network', 'connection',
  'database', 'query', 'request', 'response', 'status',
  'health', 'demo', 'sample', 'example', 'file', 'files',
  'folder', 'image', 'images', 'icon', 'icons', 'link',
  'links', 'click', 'value', 'values', 'type', 'types',
  'group', 'groups', 'category', 'categories', 'level',
  'levels', 'order', 'orders', 'price', 'prices', 'quantity',
  'unit', 'units', 'amount', 'amounts', 'date', 'dates',
  'time', 'times', 'address', 'phone', 'mobile', 'website',
  'language', 'languages', 'currency', 'format', 'formats',
  'template', 'templates', 'document', 'documents', 'record',
  'records', 'patient', 'patients', 'doctor', 'doctors',
  'staff', 'department', 'departments', 'ward', 'wards',
  'bed', 'beds', 'room', 'rooms', 'clinic', 'hospital',
  'medical', 'medicine', 'medicines', 'drug', 'drugs', 'dose',
  'doses', 'treatment', 'treatments', 'diagnosis', 'service',
  'services', 'fee', 'fees', 'payment', 'payments', 'invoice',
  'invoices', 'receipt', 'receipts', 'insurance', 'number',
  'numbers', 'mode', 'modes', 'state', 'states', 'option',
  'options', 'avatar', 'avatars', 'notification',
  'notifications', 'inbox', 'draft', 'drafts', 'trash',
  'archive', 'archives', 'favorite', 'favorites', 'recent',
  'popular', 'grid', 'grids', 'summary', 'summaries',
  'overview', 'overviews', 'analytics', 'graph', 'graphs',
  'statistics', 'metrics', 'insights', 'activity',
  'activities', 'history', 'histories', 'log', 'logs',
  'audit', 'audits', 'backup', 'backups', 'restore',
  'restores', 'sync', 'share', 'shares', 'invite', 'invites',
  'member', 'members', 'team', 'teams', 'organization',
  'organizations', 'company', 'companies', 'branch',
  'branches', 'location', 'locations', 'region', 'regions',
  'country', 'countries', 'city', 'cities', 'district',
  'districts', 'province', 'provinces', 'street', 'streets',
  'postal',
  // Vòng 47 S5: từ tổ chức/cơ sở vật chất/y tế đời sau và
  // "base" đứng riêng ngoài tên riêng, audit thật 0 lần xuất
  // hiện trong câu hiển thị nhiều từ ở src hiện tại. Từ lớp
  // định kiểu đứng riêng trong hằng số lớp (border, rounded,
  // transition) không nằm ở đây để tránh báo nhầm mã lớp.
  'base', 'hotline', 'center', 'customer', 'customers',
  'vendor', 'vendors',
  'supplier', 'suppliers', 'partner', 'partners', 'employee',
  'employees', 'manager', 'managers', 'director', 'directors',
  'division', 'divisions', 'office', 'offices', 'building',
  'buildings', 'floor', 'floors', 'lobby', 'reception',
  'guard', 'guards', 'parking', 'canteen', 'cafeteria',
  'kitchen', 'laundry', 'warehouse', 'pharmacy', 'laboratory',
  'radiology', 'imaging', 'surgery', 'emergency', 'intensive',
  'symptom', 'symptoms', 'disease', 'diseases', 'infection',
  'infections', 'fever', 'cough', 'allergy', 'allergies',
  'specimen', 'specimens', 'fullname', 'firstname', 'lastname',
  'nickname', 'birthday', 'gender', 'security', 'safety',
  'quality', 'standard', 'standards', 'procedure',
  'procedures', 'policy', 'policies', 'guideline',
  'guidelines', 'manual', 'manuals', 'training', 'education',
  'research', 'development', 'management', 'administration',
  'finance', 'accounting', 'marketing', 'sales', 'purchase',
  'purchasing', 'inventory', 'logistics', 'transport',
  'transportation', 'facility', 'facilities', 'equipment',
  'device', 'devices', 'machine', 'machines', 'vehicle',
  'vehicles', 'energy', 'electricity', 'water', 'waste',
  'environment', 'cleaning', 'maintenance', 'repair',
  'repairs', 'construction', 'design', 'engineering',
  // Vòng 48 S5: từ giao diện đời sau, audit thật 0 lần xuất
  // hiện trong câu hiển thị nhiều từ ở src hiện tại. Từ trùng
  // mã lớp/mã định danh (scroll, chat trong slug tinh-chat,
  // camera trong Permissions-Policy, check, follow) chỉ bắt
  // khi đứng riêng trong câu nhiều từ sau khi làm sạch.
  'welcome', 'please', 'thank', 'thanks', 'sorry', 'hello',
  'goodbye', 'tap', 'swipe', 'scroll', 'zoom', 'chat', 'call',
  'video', 'audio', 'photo', 'photos', 'camera', 'calendar',
  'clock', 'alarm', 'reminder', 'reminders', 'task', 'tasks',
  'todo', 'notes', 'tag', 'tags', 'star', 'heart', 'check',
  'uncheck', 'comment', 'comments', 'follow', 'like', 'likes',
  'microphone', 'geolocation', 'keyboard', 'mouse', 'screen',
  'window', 'dialog', 'popup', 'banner', 'toolbar', 'slider',
  'spinner', 'progress', 'stepper', 'wizard', 'gallery',
  'carousel', 'accordion', 'drawer', 'snackbar', 'toast',
]);

// Allowlist hẹp, chỉ tên riêng/thuật ngữ chuẩn — không phải câu
// tiếng Việt hiển thị; đổi sẽ vỡ nhận diện thương hiệu/tên chuẩn.
const ALLOWLIST: Array<{ phrase: string; reason: string }> = [
  { phrase: 'Viet HIS', reason: 'tên riêng thương hiệu hệ thống' },
  { phrase: 'Base Web', reason: 'tên riêng cổng quản trị dữ liệu cơ sở' },
  { phrase: 'ICD-10', reason: 'tên chuẩn kỹ thuật phân loại bệnh quốc tế' },
  { phrase: 'BHYT', reason: 'viết tắt bảo hiểm y tế, thuật ngữ chuẩn' },
  { phrase: 'Email', reason: 'tên trường thư điện tử, thuật ngữ chuẩn' },
  { phrase: 'WeChat', reason: 'tên riêng ứng dụng liên lạc của cơ sở' },
  { phrase: 'Fax', reason: 'tên trường máy fax, thuật ngữ chuẩn' },
  { phrase: 'Excel', reason: 'tên riêng định dạng tập tin bảng tính' },
  { phrase: 'Redis', reason: 'tên riêng hệ quản trị dữ liệu phiên' },
  { phrase: 'bigint', reason: 'tên kiểu số nguyên lớn của JavaScript, giữ để tra cứu lỗi' },
  { phrase: 'SQL Server', reason: 'tên riêng hệ quản trị cơ sở dữ liệu được hỗ trợ' },
  // Vòng 33 S5: tên riêng còn lại trong câu hiển thị, audit thật.
  { phrase: 'Newtouch', reason: 'tên riêng nền tảng gốc ở trang giới thiệu' },
  { phrase: 'Apache License', reason: 'tên riêng giấy phép mã nguồn mở' },
  { phrase: 'MySQL', reason: 'tên riêng hệ quản trị cơ sở dữ liệu được hỗ trợ' },
  { phrase: 'Oracle', reason: 'tên riêng hệ quản trị cơ sở dữ liệu được hỗ trợ' },
  { phrase: 'SQLite', reason: 'tên riêng hệ quản trị cơ sở dữ liệu được hỗ trợ' },
  { phrase: 'Access', reason: 'tên riêng hệ quản trị cơ sở dữ liệu được hỗ trợ' },
  { phrase: 'Aspirin', reason: 'tên riêng hoạt chất trong ví dụ tìm thuốc' },
  { phrase: 'Sett', reason: 'tên riêng cổng thanh toán nội trú của hệ thống' },
  { phrase: 'details[open]', reason: 'bộ chọn CSS của thẻ details trong Shell, không phải chữ hiển thị' },
  // Vòng 47 S5: tên riêng/mã kỹ thuật còn lại, audit thật.
  { phrase: 'Base gốc', reason: 'tên riêng hệ thống gốc trong mô tả trang quản trị' },
  { phrase: 'base.api', reason: 'mã loại mã truy cập kỹ thuật, giữ nguyên để đối chiếu máy chủ' },
  { phrase: 'base64url', reason: 'tên mã hoá kỹ thuật của Node, không phải chữ hiển thị' },
  { phrase: 'BASE.BASE', reason: 'mã ứng dụng kỹ thuật của cổng gốc, giữ nguyên để đối chiếu cấu hình' },
  // Vòng 48 S5: mã Lua trong kịch bản phiên Redis, không phải
  // chữ hiển thị; giữ nguyên để máy chủ thực thi đúng lệnh.
  { phrase: 'redis.call', reason: 'lệnh Lua của Redis trong kịch bản phiên, không phải chữ hiển thị' },
];

// Nhãn/tiêu đề/gợi ý nhập không dấu được phép: âm tiết tiếng
// Việt hợp lệ không dấu hoặc tên riêng/thuật ngữ chuẩn ở trên.
// Nhãn mới không dấu ngoài danh sách này sẽ làm kiểm tra đỏ.
const ASCII_LABELS: Array<{ label: string; reason: string }> = [
  { label: 'Chung', reason: 'âm tiết tiếng Việt hợp lệ không dấu' },
  { label: 'Khoa', reason: 'âm tiết tiếng Việt hợp lệ không dấu' },
  { label: 'Khoa BHYT', reason: 'khoa kèm viết tắt bảo hiểm y tế chuẩn' },
  { label: 'Khoa cha', reason: 'hai âm tiết tiếng Việt hợp lệ không dấu' },
  { label: 'Base Web', reason: 'tên riêng cổng quản trị dữ liệu cơ sở' },
  { label: 'Email', reason: 'tên trường thư điện tử, thuật ngữ chuẩn' },
  { label: 'Fax', reason: 'tên trường máy fax, thuật ngữ chuẩn' },
  { label: 'WeChat', reason: 'tên riêng ứng dụng liên lạc của cơ sở' },
  { label: 'ICD-10', reason: 'tên chuẩn kỹ thuật phân loại bệnh quốc tế' },
];

// Chữ JSX thuần ASCII được phép, khóa đúng tập hiện tại: chữ
// mới thuần ASCII trong JSX sẽ làm kiểm tra đỏ để xét có dấu.
const ASCII_JSX: Array<{ text: string; reason: string }> = [
  { text: 'Trang sau', reason: 'hai âm tiết tiếng Việt hợp lệ không dấu' },
  { text: 'Trang', reason: 'âm tiết tiếng Việt hợp lệ không dấu' },
  { text: 'Xem', reason: 'âm tiết tiếng Việt hợp lệ không dấu' },
  { text: 'Khoa', reason: 'âm tiết tiếng Việt hợp lệ không dấu' },
  { text: 'Khu theo khoa', reason: 'âm tiết tiếng Việt hợp lệ không dấu' },
  { text: 'Viet HIS', reason: 'tên riêng thương hiệu hệ thống' },
  { text: 'VH', reason: 'chữ viết tắt huy hiệu thương hiệu Viet HIS' },
  {
    text: 'IDENTITY_SIG_INVALID',
    reason: 'mã lỗi kỹ thuật giữ nguyên để báo quản trị tra cứu',
  },
];

// Locale định dạng không phải vi-VN được phép, đúng ba chỗ có
// lý do kỹ thuật; locale hiển thị mới ngoài vi-VN sẽ đỏ.
const NON_VI_LOCALES: Array<{ file: string; reason: string }> = [
  {
    file: 'components/BaseCrudClient.tsx',
    reason: 'ngăn nghìn phẩy và thập phân chấm đúng jqGrid gốc',
  },
  {
    file: 'lib/base-api.ts',
    reason: 'trích phần ngày giờ cho dấu thời gian phong bì API',
  },
  {
    file: 'lib/manage-api.ts',
    reason: 'trích phần ngày giờ cho dấu thời gian phong bì API',
  },
];

const appRoot = join(__dirname, '..', '..');
const srcRoot = join(appRoot, 'src');
// CJK gồm Hán, kana và Hangul; viết bằng mã thoát để chính tệp
// kiểm tra này không chứa ký tự CJK nguyên văn.
// Vòng 48 S5: mở rộng CJK tới bộ thủ/dấu câu CJK
// (U+2E80–U+303F), bopomofo và nét chữ Hán (U+31A0–U+31FF),
// ký tự bao quanh/tương thích CJK (U+3200–U+33FF), Hangul
// Jamo (U+1100–U+11FF, U+3130–U+318F, U+A960–U+A97F,
// U+D7B0–U+D7FB), dạng tương thích CJK (U+FE30–U+FE4F),
// dạng toàn chiều rộng (U+FF00–U+FF60) và mặt phẳng bổ sung
// (U+20000–U+2FA1F, gồm mở rộng B–I và tương thích bổ sung)
// mà guard vòng 47 chưa khóa; viết bằng mã thoát để chính tệp
// kiểm tra này không chứa ký tự CJK nguyên văn.
const CJK =
  /[\u1100-\u11ff\u2e80-\u303f\u3040-\u30ff\u3130-\u318f\u31a0-\u33ff\u3400-\u4dbf\u4e00-\u9fff\ua960-\ua97f\uac00-\ud7af\ud7b0-\ud7fb\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\u{20000}-\u{2fa1f}]/u;
// Ký tự ẩn/điều khiển không được nằm trong chữ hiển thị: ký tự
// điều khiển, gạch nối mềm, khoảng trắng độ rộng 0, dấu hai
// chiều, ký tự nối/định dạng vô hình, BOM và vùng dùng riêng.
// Xuống dòng/tab của mẫu nhiều dòng và thụt lề JSX không thuộc
// nhóm này.
const INVISIBLE =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff\ue000-\uf8ff]/;
// Đặt dấu thanh kiểu cũ trên oa/oe ở cuối âm tiết (hoá, toà,
// xoá, khoẻ) thay vì nguyên âm chính (hóa, tòa, xóa, khỏe).
// Chỉ bắt khi dấu thanh khép âm tiết nên khoảng/hoạt/toàn/
// ngoại/xoài — dấu trên a nhưng âm tiết chưa khép — không bị
// báo nhầm.
const OLD_STYLE_TONE =
  /(?:^|[\s,.;:!?()\[\]"'“”‘’—–-])[A-Za-zÀ-ỹ]*[oO][àáảãạèéẻẽẹ](?=$|[\s,.;:!?()\[\]"'“”‘’—–-])/;

// Giải mã mã thoát Unicode và thực thể HTML trong chuỗi hiển
// thị trước khi đối chiếu, để ký tự CJK/thiếu dấu giấu sau mã
// thoát vẫn bị bắt như ký tự nguyên văn.
// Thực thể HTML có tên chuẩn được phép trong chữ hiển thị;
// thực thể có tên khác (vd giấu chữ có dấu sau &aacute;) phải
// được xét và đưa vào allowlist có lý do, không lách bộ quét.
const ALLOWED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

function decodeEscapes(s: string): string {
  return s
    .replace(/&([A-Za-z][A-Za-z0-9]+);/g, (m, name: string) =>
      name in ALLOWED_ENTITIES ? ALLOWED_ENTITIES[name] : m,
    )
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, h: string) =>
      String.fromCharCode(parseInt(h, 16)),
    )
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, h: string) =>
      String.fromCodePoint(parseInt(h, 16)),
    )
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h: string) =>
      String.fromCharCode(parseInt(h, 16)),
    )
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h: string) =>
      String.fromCodePoint(parseInt(h, 16)),
    )
    .replace(/&#(\d+);/g, (_, d: string) =>
      String.fromCodePoint(parseInt(d, 10)),
    );
}

function clean(s: string): string {
  let out = s;
  // Giữ một từ giữ chỗ để câu như "Redis timeout" vẫn là câu
  // nhiều từ và từ mượn đứng cạnh tên riêng vẫn bị bắt.
  for (const a of ALLOWLIST) out = out.split(a.phrase).join(' x ');
  return out
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\$\{[^}]*\}/g, ' ')
    // Biến thể lớp định kiểu (disabled:opacity-50, hover:...)
    // không phải chữ hiển thị, dù chuỗi lớp gán qua hằng số.
    .replace(
      /\b(?:disabled|hover|focus|focus-visible|focus-within|active|visited|checked|required|invalid|valid|read-only|empty|first|last|odd|even|sm|md|lg|xl|2xl|dark|placeholder|selection|marker|before|after|group-hover|group-focus|peer-hover|peer-focus|peer-checked|peer-disabled):[^\s]*/g,
      ' ',
    )
    // Đường dẫn/truy vấn/mã gạch nối/underscore: identifier, không
    // phải câu hiển thị (vd /api/nguoi-dung?offset=..&limit=..).
    .replace(/\S*[/?=&]\S*/g, ' ')
    .replace(/[A-Za-z0-9_]+(?:[-/][A-Za-z0-9_.[\]]+)+/g, ' ')
    .replace(/\b[A-Za-z]+_[A-Za-z0-9_]+\b/g, ' ')
    .replace(/\b[A-Za-z]+[A-Z][A-Za-z0-9]*\b/g, (m) =>
      LOANWORDS.has(m.toLowerCase()) ? m : ' ',
    )
    // Viết tắt toàn chữ hoa bị cấm (BFF) không được làm sạch
    // mất trước khi đối chiếu; viết tắt chuẩn (API, HTTP,
    // BHYT) và mã lỗi vẫn là định danh, bỏ qua như cũ.
    .replace(/\b[A-Z][A-Z0-9_]{2,}\b/g, (m) =>
      LOANWORDS.has(m.toLowerCase()) ? m : ' ',
    );
}

function violationsIn(text: string): string[] {
  const decoded = decodeEscapes(text);
  const c = ` ${clean(decoded)
    .replace(/[^\p{ASCII}]/gu, 'x')
    .replace(/[^a-zA-Z ]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')} `;
  const words = c.split(' ').filter(Boolean);
  const out: string[] = [];
  for (const w of words) if (STRONG.has(w)) out.push(w);
  for (const p of PHRASES) if (c.includes(` ${p} `)) out.push(p);
  if (words.length > 1) {
    for (const w of words) if (LOANWORDS.has(w)) out.push(`từ mượn: ${w}`);
  }
  if (CJK.test(decoded)) out.push('CJK');
  if (decoded.includes('\uFFFD')) out.push('U+FFFD');
  if (INVISIBLE.test(decoded)) out.push('ký tự ẩn/điều khiển');
  if (OLD_STYLE_TONE.test(decoded)) out.push('đặt dấu thanh kiểu cũ');
  if (/&[A-Za-z][A-Za-z0-9]+;/.test(decoded)) {
    out.push('thực thể HTML có tên ngoài allowlist');
  }
  return out;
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

function scanFiles(): string[] {
  return walk(srcRoot)
    .filter((p) => ['.ts', '.tsx', '.svg'].includes(extname(p)))
    .sort();
}

interface Hit { file: string; line: number; tokens: string[]; text: string }

function scanSrc(): {
  hits: Hit[];
  corpus: string;
  strings: number;
  asciiJsx: Set<string>;
} {
  const hits: Hit[] = [];
  const asciiJsx = new Set<string>();
  let corpus = '';
  let strings = 0;
  const stringRe = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
  const jsxRe = />([^<>{}]+)</g;
  for (const p of scanFiles()) {
    const rel = relative(srcRoot, p);
    const raw = readFileSync(p, 'utf8');
    corpus += `\n${raw}`;
    // Bỏ chú thích (không hiển thị), giữ số dòng.
    const code = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
      .replace(/^(\s*)\/\/.*$/gm, '$1')
      .replace(/<!--[\s\S]*?-->/g, (m) => '\n'.repeat(m.split('\n').length - 1));
    const lineAt = (idx: number) => code.slice(0, idx).split('\n').length;
    const push = (s: string, idx: number) => {
      if (s.length < 3) return;
      // Chỉ thị khung làm việc, không phải chữ hiển thị.
      if (s === 'use client' || s === 'use server') return;
      strings += 1;
      const tokens = violationsIn(s);
      if (tokens.length > 0) {
        hits.push({ file: `src/${rel}`, line: lineAt(idx), tokens, text: s.slice(0, 120) });
      }
    };
    for (const m of code.matchAll(stringRe)) {
      // Chuỗi lớp định kiểu và danh sách mã định danh liên kết
      // trợ năng không phải văn bản hiển thị: chỉ còn kiểm tra
      // ký tự CJK, tránh báo nhầm mã lớp như text-base.
      const before = code.slice(Math.max(0, m.index - 40), m.index);
      if (/(?:className|class|aria-labelledby|aria-describedby)\s*[=:]\s*\{?\s*$/.test(before)) {
        if (CJK.test(decodeEscapes(m[0]))) push(m[0], m.index);
        continue;
      }
      push(m[0].slice(1, -1), m.index);
    }
    if (p.endsWith('.tsx') || p.endsWith('.svg')) {
      for (const m of code.matchAll(jsxRe)) {
        const s = m[1].replace(/\s+/g, ' ').trim();
        if (/[()=;]|const |useState|useRef|Promise/.test(s)) continue;
        // eslint-disable-next-line no-control-regex
        if (/^[\x00-\x7f]+$/.test(s) && /[A-Za-z]{2,}/.test(s)) asciiJsx.add(s);
        if (s.length < 3) continue;
        push(s, m.index);
      }
    }
  }
  return { hits, corpus, strings, asciiJsx };
}

function asciiLabels(): Set<string> {
  const found = new Set<string>();
  const re =
    /(?:label|title|placeholder|aria-label|caption|heading|keywordPlaceholder)\s*[:=]\s*['"]([^'"]+)['"]/g;
  for (const p of scanFiles()) {
    const raw = readFileSync(p, 'utf8');
    for (const m of raw.matchAll(re)) {
      // eslint-disable-next-line no-control-regex
      if (/^[\x00-\x7f]+$/.test(m[1]) && /[A-Za-z]{2,}/.test(m[1])) found.add(m[1]);
    }
  }
  return found;
}

// Chuỗi không dấu dựng bằng mã ký tự để mẫu sai không nằm nguyên
// văn trong file test.
const undiacritized = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[Đđ]/g, 'D');

describe('vòng 48 S5 tiếng Việt có dấu + CJK + từ mượn toàn bộ chuỗi hiển thị', () => {
  it('quét đủ toàn src gồm layout/manifest/middleware/components/lib', () => {
    const files = scanFiles().map((p) => relative(srcRoot, p));
    expect(files.length).toBeGreaterThanOrEqual(164);
    for (const rel of [
      join('app', 'layout.tsx'),
      join('app', 'manifest.ts'),
      join('app', 'icon.svg'),
      join('app', 'doi-mat-khau', 'page.tsx'),
      join('app', 'doi-mat-khau', 'ChangePasswordClient.tsx'),
      join('components', 'Shell.tsx'),
      join('components', 'LoginForm.tsx'),
      join('components', 'OceanConfirmDialog.tsx'),
      join('lib', 'env.ts'),
      join('lib', 'personal-password.ts'),
      join('lib', 'code-labels.ts'),
      'middleware.ts',
    ]) {
      expect(files, rel).toContain(rel);
    }
    expect(existsSync(join(srcRoot, 'app', 'globals.css'))).toBe(true);
    expect(scanSrc().strings).toBeGreaterThanOrEqual(6800);
  });

  it('0 chuỗi hiển thị thiếu dấu, 0 CJK, 0 từ mượn/viết tắt ngoài allowlist', () => {
    const { hits } = scanSrc();
    expect(
      hits.map((h) => `${h.file}:${h.line} [${h.tokens.join(',')}] ${h.text}`),
    ).toEqual([]);
  });

  it('CJK rộng và U+FFFD bằng 0 trong src, globals.css và public', () => {
    for (const p of scanFiles()) {
      const raw = readFileSync(p, 'utf8');
      expect(CJK.test(raw), relative(srcRoot, p)).toBe(false);
      expect(raw.includes('\uFFFD'), relative(srcRoot, p)).toBe(false);
    }
    const css = readFileSync(join(srcRoot, 'app', 'globals.css'), 'utf8');
    expect(CJK.test(css)).toBe(false);
    expect(css.includes('\uFFFD')).toBe(false);
    // content CSS cả nháy đơn lẫn nháy kép đều là chữ hiển thị.
    for (const m of css.matchAll(/content\s*:\s*(?:'([^']*)'|"([^"]*)")/g)) {
      const value = m[1] ?? m[2] ?? '';
      expect(violationsIn(value), value).toEqual([]);
    }
    for (const p of walk(join(appRoot, 'public'))) {
      expect(CJK.test(relative(appRoot, p))).toBe(false);
      if (['.svg', '.txt', '.json', '.webmanifest'].includes(extname(p))) {
        const raw = readFileSync(p, 'utf8');
        expect(CJK.test(raw), p).toBe(false);
        expect(raw.includes('\uFFFD'), p).toBe(false);
      }
    }
  });

  it('nhãn một từ không dấu đúng danh sách cho phép có lý do, không stale', () => {
    const found = asciiLabels();
    expect([...found].sort()).toEqual(ASCII_LABELS.map((a) => a.label).sort());
    for (const a of ASCII_LABELS) expect(a.reason.length).toBeGreaterThan(10);
  });

  it('chữ JSX thuần ASCII đúng danh sách cho phép có lý do, không stale', () => {
    const { asciiJsx } = scanSrc();
    expect([...asciiJsx].sort()).toEqual(ASCII_JSX.map((a) => a.text).sort());
    for (const a of ASCII_JSX) expect(a.reason.length).toBeGreaterThan(10);
  });

  it('allowlist không stale: mọi mục còn xuất hiện trong src, có lý do', () => {
    const { corpus } = scanSrc();
    for (const a of ALLOWLIST) {
      expect(corpus, a.phrase).toContain(a.phrase);
      expect(a.reason.length).toBeGreaterThan(10);
    }
  });

  it('locale hiển thị vi-VN, trừ đúng ba chỗ en-US có lý do kỹ thuật', () => {
    // Vòng 47 S5: locale viết nháy kép cũng bị khóa, và mọi
    // lời gọi định dạng phải khai locale tường minh — bỏ trống
    // đối số sẽ theo locale máy chạy, số/ngày hiển thị có thể
    // không phải định dạng Việt Nam.
    const localeRe =
      /(?:Intl\.(?:NumberFormat|DateTimeFormat)|toLocaleString|toLocaleDateString|toLocaleTimeString)\(\s*['"]([^'"]+)['"]/g;
    const bareLocaleRe =
      /(?:Intl\.(?:NumberFormat|DateTimeFormat)|toLocaleString|toLocaleDateString|toLocaleTimeString)\(\s*[),]/g;
    const nonVi: string[] = [];
    let viCount = 0;
    for (const p of scanFiles()) {
      const raw = readFileSync(p, 'utf8');
      for (const m of raw.matchAll(localeRe)) {
        if (m[1] === 'vi-VN') viCount += 1;
        else nonVi.push(`${relative(srcRoot, p)}:${m[1]}`);
      }
    }
    expect(viCount).toBeGreaterThanOrEqual(20);
    for (const p of scanFiles()) {
      const raw = readFileSync(p, 'utf8');
      expect(raw.match(bareLocaleRe) ?? [], relative(srcRoot, p)).toEqual([]);
    }
    expect(nonVi.sort()).toEqual(
      NON_VI_LOCALES.map((a) => `${a.file}:en-US`).sort(),
    );
    for (const a of NON_VI_LOCALES) expect(a.reason.length).toBeGreaterThan(10);
    // Ngôn ngữ trang/manifest/metadata khóa tiếng Việt.
    const layout = readFileSync(join(srcRoot, 'app', 'layout.tsx'), 'utf8');
    expect(layout).toContain('<html lang="vi">');
    expect(layout).toContain("locale: 'vi_VN'");
    const manifest = readFileSync(join(srcRoot, 'app', 'manifest.ts'), 'utf8');
    expect(manifest).toContain("lang: 'vi-VN'");
  });

  it('bộ quét tự chứng minh: bắt mẫu sai vòng 33, 47 và 48, bỏ qua mẫu đúng và kỹ thuật', () => {
    expect(violationsIn(undiacritized('Vui lòng nhập dữ liệu người dùng'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Đang ở trên ngoài giữa nếu chưa các những'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Bốn tám chín trăm nghìn triệu chiều tối'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Màn hình giao diện bảng điều khiển'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Quên mật khẩu, đổi mật khẩu, tên đăng nhập'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Bảo hiểm y tế, căn cước công dân, hộ chiếu'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Máy chủ mất kết nối, trình duyệt di động'))).not.toEqual([]);
    // CJK nguyên văn, sau mã thoát Unicode và sau thực thể HTML.
    expect(violationsIn('\u75c5\u9662')).toContain('CJK');
    expect(violationsIn('\\u75c5\\u9662')).toContain('CJK');
    expect(violationsIn('&#30129;&#38498;')).toContain('CJK');
    expect(violationsIn('d\\u0075 lieu nguoi dung')).not.toEqual([]);
    expect(violationsIn('du&#32;lieu')).not.toEqual([]);
    expect(violationsIn('chu \uFFFD hong')).toContain('U+FFFD');
    // Từ mượn vòng 23 và vòng 33 trong câu hiển thị.
    expect(violationsIn('tài khoản dịch vụ cho BFF')).toContain('từ mượn: bff');
    expect(violationsIn('form table button input select checkbox')).toContain('từ mượn: form');
    expect(violationsIn('header footer layout theme dark light')).toContain('từ mượn: header');
    expect(violationsIn('user password account role permission admin')).toContain('từ mượn: user');
    expect(violationsIn('download upload export import print session token')).toContain('từ mượn: download');
    expect(violationsIn('patient doctor staff department ward bed room')).toContain('từ mượn: patient');
    expect(violationsIn('SQL Server timeout')).toContain('từ mượn: timeout');
    // Bỏ qua tiếng Việt đúng dấu, âm tiết hợp lệ không dấu, tên riêng.
    expect(violationsIn('Vui lòng nhập dữ liệu người dùng')).toEqual([]);
    expect(violationsIn('Khoa, Chung, Trang sau, Khu theo khoa, thang máy')).toEqual([]);
    expect(violationsIn('Cung ứng bao gồm chi tiết hay số lượng')).toEqual([]);
    expect(violationsIn('Viet HIS — Base Web · ICD-10 · BHYT · Email · Fax · WeChat')).toEqual([]);
    expect(violationsIn('Hỗ trợ SQL Server, MySQL, Oracle, SQLite, Access và Redis')).toEqual([]);
    expect(violationsIn('Giấy phép Apache License 2.0 của Newtouch')).toEqual([]);
    expect(violationsIn('Ví dụ Aspirin, dữ liệu Sett thật, xuất Excel')).toEqual([]);
    expect(violationsIn('Nhấn phím Esc để hủy bỏ')).toEqual([]);
    expect(violationsIn('tối đa 50 byte, chữ có dấu tính nhiều byte hơn')).toEqual([]);
    // Chống báo nhầm: khóa một từ, mã lớp, đường dẫn/truy vấn, định danh.
    expect(violationsIn('production')).toEqual([]);
    expect(violationsIn('his-menu-group text-base flex min-h-[44px]')).toEqual([]);
    expect(violationsIn('disabled:opacity-50 hover:bg-white focus-visible:outline')).toEqual([]);
    expect(violationsIn('/api/nguoi-dung?offset=0&limit=100 SysMedicine_GetGridJson')).toEqual([]);
    expect(violationsIn('fieldName identityText IDENTITY_SIG_INVALID')).toEqual([]);
    expect(violationsIn('Code,Id,Name,ShortName,zt')).toEqual([]);
    expect(violationsIn('ItemsData → Sys_Items')).toEqual([]);
    // Vòng 47 S5: âm tiết/cụm y tế và hành chính thiếu dấu.
    expect(violationsIn(undiacritized('Bệnh viện khỏe, pháp luật, nghề nghiệp'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Viêm phổi, phẫu thuật, cấp cứu, hồi sức'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Huyết áp, siêu âm, chụp lớp, kháng sinh'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Thuế, ngân hàng, khoản thu, phiếu thu'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Kế hoạch, phê duyệt, ban hành, hiệu lực'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Y tế xã hội, công dân, chứng minh nhân dân'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Khám bệnh, điều trị, xét nghiệm, bệnh án'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Nhập viện, ra viện, chuyển khoa, đa khoa'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Đái tháo đường, suy thận, viêm gan, ung thư'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Vệ sinh môi trường, rác thải, phòng cháy chữa cháy'))).not.toEqual([]);
    // Từ mượn vòng 47 trong câu hiển thị, kể cả base đứng riêng.
    expect(violationsIn('trang base của hệ thống')).toContain('từ mượn: base');
    expect(violationsIn('website hotline center service customer')).toContain('từ mượn: website');
    expect(violationsIn('employee manager director office building floor')).toContain('từ mượn: employee');
    expect(violationsIn('pharmacy laboratory radiology surgery emergency')).toContain('từ mượn: pharmacy');
    expect(violationsIn('symptom disease infection fever cough allergy')).toContain('từ mượn: symptom');
    expect(violationsIn('security safety quality standard procedure policy')).toContain('từ mượn: security');
    // Bỏ qua tiếng Việt đúng dấu vòng 47, tên riêng và mã kỹ thuật.
    expect(violationsIn('Bệnh viện, pháp luật, phẫu thuật, cấp cứu, hồi sức')).toEqual([]);
    expect(violationsIn('Y tế xã hội, khám bệnh, điều trị, bệnh án, nhập viện')).toEqual([]);
    expect(violationsIn('Đúng thao tác của hệ thống Base gốc')).toEqual([]);
    expect(violationsIn('Thuốc cơ bản bổ sung Quý An')).toEqual([]);
    expect(violationsIn('BASE.BASE')).toEqual([]);
    expect(violationsIn('base.api')).toEqual([]);
    expect(violationsIn('base64url')).toEqual([]);
    // Âm tiết hợp lệ không dấu không khóa đơn lẻ.
    expect(violationsIn('nguy cơ, vòng quay, tham chiếu, kỳ hạn, giá bán')).toEqual([]);
    expect(violationsIn('giao dịch, đào tạo, sinh hoạt, cấp bậc, khám phá')).toEqual([]);
    // Vòng 48 S5: cụm y tế/bảo hiểm/tài chính/hành chính thiếu dấu.
    expect(violationsIn(undiacritized('Sức khỏe, y học cổ truyền, dược liệu, châm cứu'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Đồng chi trả, quyết toán, chứng từ, ngân sách, dự toán'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Giám sát, thanh tra, khiếu nại, phản ánh, kiến nghị'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Quy định, quy chế, nội quy, điều lệ, thỏa thuận, cam kết'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Bảo mật thông tin, dữ liệu cá nhân, quyền riêng tư'))).not.toEqual([]);
    expect(violationsIn(undiacritized('Chuyển tuyến, vượt tuyến, thông tuyến, tạm ứng, hoàn ứng'))).not.toEqual([]);
    // Từ mượn vòng 48 trong câu hiển thị.
    expect(violationsIn('welcome please thank sorry hello')).toContain('từ mượn: welcome');
    expect(violationsIn('video audio photo camera calendar clock')).toContain('từ mượn: video');
    expect(violationsIn('scroll zoom chat call reminder task')).toContain('từ mượn: scroll');
    expect(violationsIn('microphone geolocation keyboard screen window dialog')).toContain('từ mượn: microphone');
    // CJK mở rộng vòng 48: bộ thủ, dấu câu CJK, bopomofo,
    // Hangul Jamo, bao quanh, tương thích, toàn chiều rộng và
    // mặt phẳng bổ sung đều bị bắt như CJK thường.
    for (const sample of [
      '\u2e80', '\u3002', '\u31a0', '\u1100', '\u3131',
      '\u3200', '\ufe30', '\uff21', '\u{20000}', '\u{2f800}',
    ]) {
      expect(violationsIn(sample), sample).toContain('CJK');
    }
    // Ký tự ẩn/điều khiển hai chiều/vùng dùng riêng/BOM.
    for (const sample of [
      'dữ\u200bliệu', 'dữ\u202eliệu', '\ufeffDữ liệu',
      'dữ\ue000liệu', 'dữ\u00adliệu', 'dữ\u2066liệu',
    ]) {
      expect(violationsIn(sample), sample).toContain('ký tự ẩn/điều khiển');
    }
    // Đặt dấu thanh kiểu cũ trên oa/oe cuối âm tiết; dạng
    // hiện đại và âm tiết chưa khép không bị báo nhầm.
    expect(violationsIn('chuẩn hoá dữ liệu')).toContain('đặt dấu thanh kiểu cũ');
    expect(violationsIn('toà nhà, xoá bỏ, khoẻ mạnh')).toContain('đặt dấu thanh kiểu cũ');
    expect(violationsIn('tòa nhà, xóa bỏ, khỏe mạnh')).toEqual([]);
    expect(violationsIn('khoảng cách, hoạt động, toàn bộ, ngoại trú, xoài')).toEqual([]);
    // Thực thể HTML có tên ngoài allowlist và mã thoát hex.
    expect(violationsIn('d&uacute; lieu')).toContain(
      'thực thể HTML có tên ngoài allowlist',
    );
    expect(violationsIn('A &amp; B')).toEqual([]);
    expect(violationsIn('d\\x75 lieu nguoi dung')).not.toEqual([]);
    // Bỏ qua tiếng Việt đúng dấu vòng 48 và mã kỹ thuật trùng
    // từ mượn khi nằm trong mã lớp/slug/chính sách quyền.
    expect(violationsIn('Sức khỏe, y học cổ truyền, đồng chi trả, quyết toán')).toEqual([]);
    expect(violationsIn('Giám sát, thanh tra, khiếu nại, quy định, nội quy')).toEqual([]);
    expect(violationsIn('scroll-mt-6 his-crud-scroll tinh-chat-benh-nhan')).toEqual([]);
    expect(violationsIn('camera=(), microphone=(), geolocation=()')).toEqual([]);
  });

  it('chuỗi đã Việt hoá các vòng trước giữ nguyên, tên biến môi trường giữ nguyên', () => {
    const env = readFileSync(join(srcRoot, 'lib', 'env.ts'), 'utf8');
    expect(env).toContain(
      'Thiếu cấu hình SVC_NEXTJS_ACCOUNT (tài khoản dịch vụ cho lớp trung gian của cổng)',
    );
    expect(env).toContain('process.env.SVC_NEXTJS_ACCOUNT');
    expect(env).not.toContain('cho BFF)');
    const status = readFileSync(
      join(srcRoot, 'app', 'api', 'connection-status', 'route.ts'),
      'utf8',
    );
    expect(status).toContain("id: 'menu', name: 'Danh mục theo vai trò'");
    expect(status).not.toContain('Menu theo vai trò');
  });

  it('nhãn mẫu nội suy thuần ASCII bằng 0, phần tĩnh có chữ phải có dấu hoặc tên riêng', () => {
    // Vòng 47 S5: guard vòng 33 chỉ khóa nhãn chuỗi thường;
    // nhãn dựng bằng mẫu nội suy (aria-label={`...`},
    // label: `...`) phần tĩnh thuần ASCII có chữ sẽ lọt nếu
    // không khóa riêng. Phần tĩnh hiện tại hoặc có dấu, hoặc
    // chỉ là dấu câu/khoảng trắng quanh biến.
    const attrRe =
      /(?:label|title|placeholder|aria-label|caption|heading|keywordPlaceholder|alt)\s*[:=]\s*\{?\s*`/g;
    const asciiStatic: string[] = [];
    let checked = 0;
    for (const p of scanFiles()) {
      const raw = readFileSync(p, 'utf8');
      for (const m of raw.matchAll(attrRe)) {
        checked += 1;
        // Đọc mẫu nội suy tới dấu huyền đóng thật, đếm độ sâu
        // ${...} để mẫu lồng nhau trong biểu thức không cắt
        // cụt phần tĩnh; chỉ lấy chữ ngoài biểu thức nội suy.
        let i = m.index + m[0].length;
        let depth = 0;
        let staticPart = '';
        while (i < raw.length) {
          if (depth === 0 && raw[i] === '`') break;
          if (raw[i] === '$' && raw[i + 1] === '{') {
            depth += 1;
            i += 2;
            staticPart += ' ';
            continue;
          }
          if (depth > 0 && raw[i] === '{') depth += 1;
          else if (depth > 0 && raw[i] === '}') depth -= 1;
          else if (depth === 0) staticPart += raw[i];
          i += 1;
        }
        // eslint-disable-next-line no-control-regex
        if (/^[\x00-\x7f]+$/.test(staticPart) && /[A-Za-z]{2,}/.test(staticPart)) {
          asciiStatic.push(`${relative(srcRoot, p)}: ${staticPart.trim()}`);
        }
        expect(violationsIn(staticPart), staticPart).toEqual([]);
      }
    }
    expect(checked).toBeGreaterThanOrEqual(20);
    expect(asciiStatic).toEqual([]);
  });

  it('chuỗi hiển thị nối bằng dấu cộng vẫn có dấu khi ghép lại', () => {
    // Vòng 47 S5: cụm thiếu dấu tách qua hai chuỗi nối bằng
    // dấu cộng sẽ lọt bộ quét từng chuỗi; ghép lại rồi đối
    // chiếu như một câu hiển thị.
    const re =
      /'((?:\\.|[^'\\\n])*)'\s*\+\s*'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"\s*\+\s*"((?:\\.|[^"\\\n])*)"/g;
    let checked = 0;
    for (const p of scanFiles()) {
      const raw = readFileSync(p, 'utf8');
      const code = raw
        .replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat(m.split('\n').length - 1))
        .replace(/^(\s*)\/\/.*$/gm, '$1');
      // Nối có điều kiện: '...' + (điều kiện ? '...' : '').
      const condRe =
        /'((?:\\.|[^'\\\n])*)'\s*\+\s*\([^)]*?\?\s*'((?:\\.|[^'\\\n])*)'/g;
      const pairs: string[] = [];
      for (const m of code.matchAll(re)) {
        pairs.push(`${m[1] ?? m[3] ?? ''}${m[2] ?? m[4] ?? ''}`);
      }
      for (const m of code.matchAll(condRe)) {
        pairs.push(`${m[1]}${m[2]}`);
      }
      for (const joined of pairs) {
        if (!/[A-Za-zÀ-ỹ]{2,}/.test(joined)) continue;
        checked += 1;
        expect(violationsIn(joined), joined.slice(0, 120)).toEqual([]);
      }
    }
    expect(checked).toBeGreaterThanOrEqual(2);
    // Bộ quét tự chứng minh trên mẫu nối chuỗi thiếu dấu.
    expect(
      violationsIn(`${undiacritized('Vui lòng ')}${undiacritized('nhập dữ liệu')}`),
    ).not.toEqual([]);
  });

  it('metadata/manifest: chữ hiển thị có dấu, enum kỹ thuật đúng danh sách chuẩn', () => {
    // Vòng 47 S5: giá trị enum của chuẩn metadata/manifest
    // (categories, type, card, dir, display) bắt buộc tiếng
    // Anh theo đặc tả, không phải chữ hiển thị; khóa đúng tập
    // hiện tại để giá trị tiếng Anh mới phải được xét, trong
    // khi title/description/name/alt phải có dấu hoặc là tên
    // riêng đã allowlist.
    const layout = readFileSync(join(srcRoot, 'app', 'layout.tsx'), 'utf8');
    const manifest = readFileSync(join(srcRoot, 'app', 'manifest.ts'), 'utf8');
    const displayRe =
      /(?:title|description|applicationName|siteName|alt|name|short_name)\s*:\s*'([^']+)'/g;
    let checked = 0;
    for (const raw of [layout, manifest]) {
      for (const m of raw.matchAll(displayRe)) {
        checked += 1;
        expect(violationsIn(m[1]), m[1]).toEqual([]);
        const stripped = ALLOWLIST.reduce(
          (acc, a) => acc.split(a.phrase).join(''),
          m[1],
        );
        // Sau khi bỏ tên riêng, phần còn lại có chữ thì phải
        // chứa ký tự có dấu tiếng Việt.
        if (/[A-Za-z]{2,}/.test(stripped)) {
          expect(/[^\x00-\x7f]/.test(stripped), m[1]).toBe(true);
        }
      }
    }
    expect(checked).toBeGreaterThanOrEqual(10);
    expect(manifest).toContain("categories: ['medical', 'productivity']");
    expect(manifest).toContain("dir: 'ltr'");
    expect(manifest).toContain("display: 'standalone'");
    expect(layout).toContain("type: 'website'");
    expect(layout).toContain("card: 'summary'");
    expect(layout).toContain("statusBarStyle: 'default'");
  });

  it('content CSS không dùng attr()/url() để lách chữ hiển thị', () => {
    // Vòng 47 S5: content dạng attr() lấy chữ từ thuộc tính
    // và url() chèn tệp ngoài đều lách bộ quét chuỗi CSS;
    // khóa cả hai, chỉ cho content chuỗi thường đã quét ở
    // kiểm tra CJK phía trên.
    const css = readFileSync(join(srcRoot, 'app', 'globals.css'), 'utf8');
    const contents = [...css.matchAll(/content\s*:\s*([^;]+);/g)].map(
      (m) => m[1].trim(),
    );
    expect(contents.length).toBeGreaterThanOrEqual(5);
    for (const value of contents) {
      expect(value, value).not.toMatch(/attr\(|url\(/);
      expect(violationsIn(value.replace(/^['"]|['"]$/g, '')), value).toEqual([]);
    }
  });

  it('toàn src chuẩn NFC và không ký tự ẩn/điều khiển trong tệp chữ', () => {
    // Vòng 48 S5: chữ tiếng Việt dạng tổ hợp rời (NFD) hiển
    // thị giống hệt nhưng tìm kiếm/so khớp chuỗi và độ dài
    // byte lệch nhau; khóa NFC cho mọi tệp chữ của src và
    // cấu hình gốc. Ký tự ẩn khóa cả ở mức tệp, không chỉ
    // chuỗi literal, để chữ JSX/chú thích hiển thị qua công cụ
    // cũng không mang ký tự điều khiển hai chiều.
    const textFiles = [
      ...scanFiles(),
      join(srcRoot, 'app', 'globals.css'),
      join(appRoot, 'next.config.ts'),
      join(appRoot, 'tailwind.config.ts'),
      join(appRoot, 'postcss.config.mjs'),
    ];
    expect(textFiles.length).toBeGreaterThanOrEqual(168);
    for (const p of textFiles) {
      const raw = readFileSync(p, 'utf8');
      expect(raw.normalize('NFC'), relative(appRoot, p)).toBe(raw);
      expect(INVISIBLE.test(raw), relative(appRoot, p)).toBe(false);
      expect(CJK.test(raw), relative(appRoot, p)).toBe(false);
    }
    // Bộ kiểm tự chứng minh trên mẫu tổ hợp rời.
    expect('ế'.normalize('NFD').normalize('NFC')).toBe('ế');
    expect('ế'.normalize('NFD')).not.toBe('ế');
  });

  it('dựng chữ bằng mã ký tự/base64 đúng tồn kho có lý do, không lách guard', () => {
    // Vòng 48 S5: chữ hiển thị dựng bằng String.fromCharCode/
    // fromCodePoint, atob hay Buffer base64 sẽ lách bộ quét
    // chuỗi literal; khóa đúng tồn kho hiện tại — atob duy
    // nhất để giải mã byte tập tin Excel xuất ra, Buffer.from
    // base64 duy nhất để đọc tải trọng mã truy cập, hai chỗ
    // Buffer.from còn lại chỉ so chữ ký phiên — chỗ dựng chữ
    // mới phải được xét, không tự thêm.
    const strip = (raw: string) =>
      raw
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/^(\s*)\/\/.*$/gm, '$1');
    const fromChar: string[] = [];
    const atobFiles: string[] = [];
    const bufferFiles: string[] = [];
    const base64Files: string[] = [];
    const hexEscapes: string[] = [];
    const namedEntities: string[] = [];
    for (const p of scanFiles()) {
      const code = strip(readFileSync(p, 'utf8'));
      const rel = relative(srcRoot, p);
      if (/fromCharCode|fromCodePoint/.test(code)) fromChar.push(rel);
      if (/\batob\s*\(/.test(code)) atobFiles.push(rel);
      const buffers = code.match(/Buffer\.from\s*\(/g) ?? [];
      for (let i = 0; i < buffers.length; i += 1) bufferFiles.push(rel);
      if (buffers.length > 0 && code.includes("'base64'")) {
        base64Files.push(rel);
      }
      if (/\\x[0-9a-fA-F]{2}/.test(code)) hexEscapes.push(rel);
      if (/&[A-Za-z][A-Za-z0-9]+;/.test(code)) namedEntities.push(rel);
    }
    expect(fromChar).toEqual([]);
    expect(atobFiles).toEqual([join('components', 'BaseDot160Tools.tsx')]);
    expect(bufferFiles.sort()).toEqual([
      join('lib', 'session.ts'),
      join('lib', 'session.ts'),
      join('lib', 'user-token.ts'),
    ]);
    expect(base64Files).toEqual([join('lib', 'user-token.ts')]);
    expect(hexEscapes).toEqual([]);
    expect(namedEntities).toEqual([]);
  });

  it('tệp cấu hình gốc không chứa chuỗi thiếu dấu, CJK hay từ mượn', () => {
    // Vòng 48 S5: guard trước chỉ quét src; chuỗi trong cấu
    // hình gốc (tiêu đề/đầu trang chèn qua cấu hình) cũng là
    // bề mặt hiển thị tiềm năng nên quét cùng bộ đối chiếu,
    // giá trị kỹ thuật một từ/đường dẫn/gói vẫn được bỏ qua
    // như trong src.
    let checked = 0;
    for (const name of ['next.config.ts', 'tailwind.config.ts', 'postcss.config.mjs']) {
      const raw = readFileSync(join(appRoot, name), 'utf8');
      const code = raw
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/^(\s*)\/\/.*$/gm, '$1');
      for (const m of code.matchAll(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g)) {
        checked += 1;
        expect(violationsIn(m[0].slice(1, -1)), `${name}: ${m[0]}`).toEqual([]);
      }
    }
    expect(checked).toBeGreaterThanOrEqual(10);
  });
});

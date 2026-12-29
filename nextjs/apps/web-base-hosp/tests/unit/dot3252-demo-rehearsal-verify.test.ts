import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3252 rà soát tập dượt demo tối 30/12/2026 web-base-hosp trên
 * cơ sở V2.2 4d64fcd42, sau dot-3245, dot-3246, dot-3247,
 * dot-3249, dot-3250, dot-3251 và final24 counts.
 * Quy trình 6 bước: Planning (đối chiếu họ kịch bản kich-ban-demo*
 * với chốt GO/NO-GO dot-3250, bản rà lại bốn residual dot-3249, bản
 * bịt khe hở ZZFAKE dot-3251, quét dấu dot-3247, báo cáo final23 ngoài kho) → Review (senior tự
 * phê duyệt giữ nguyên mười sáu tuyến, sáu chặng, lời thoại và quy
 * ước ZZFAKE; đầu bản dot-3101 còn trỏ chốt cũ
 * dot-3174/dot-3173/dot-3176 nhưng phạm vi slice chỉ hai tệp nên
 * không sửa đầu bản đó, tài liệu dot-3252 là con trỏ gom mới nhất;
 * bác đọc số pilot cũ 96+1+3 của dot-3093 và bác mở thêm màn ngoài
 * kịch bản mười phút) → Development (tài liệu rà soát dot-3252, khóa
 * này) → Testing (targeted vitest dot3252 + khóa kịch bản liên
 * quan; không build Next, không login, không POST) → Review (từng
 * tuyến khớp trang thật src/app, tiêu đề trang và nhãn điều hướng
 * thật trong dynamic-menu, lời thoại từng chặng trích riêng quét
 * thiếu dấu, ZZFAKE từng chặng khớp sổ, residual khớp dot-3249) →
 * Publishing (commit cục bộ chờ parent; không merge/push, không sửa
 * code sản phẩm, không qua portal khác, HO71 không đụng, 7 API giữ
 * tắt).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const verifyDoc = read('docs/kich-ban-demo-ra-soat-dot3252.md');
const scriptDoc = read('docs/kich-ban-demo-tap-duot-toi-30-12-dot3101.md');
const oldScriptDoc = read('docs/kich-ban-demo-toi-30-12-dot3093.md');
const longScriptDoc = read('docs/kich-ban-demo-gioi-thieu-san-pham.md');
const gonogoDoc = read('docs/demo-gonogo-screenshots-dot3250.md');
const residualDoc = read('docs/pilot-residual-production-dot3249.md');
const zzfakeDoc = read('docs/zzfake-verify-readonly-dot3251.md');
const dynamicMenu = read('src/lib/dynamic-menu.ts');
const layout = read('src/app/layout.tsx');
const norm = (text: string) => text.replace(/\s+/g, ' ');

// route -> [tiêu đề trang thật, nhãn điều hướng thật | null, slug, chặng]
const EXPECTED: Record<string, [string, string | null, string, string]> = {
  '/login': ['Đăng nhập', null, '01-dang-nhap', 'Chặng 1'],
  '/': ['Trang tổng quan', 'Trang chủ', '02-tong-quan', 'Chặng 1 và Chặng 6'],
  '/gioi-thieu': ['Giới thiệu nền tảng', 'Giới thiệu nền tảng', '03-gioi-thieu', 'Chặng 1'],
  '/to-chuc': ['Quản lý tổ chức', 'Quản lý tổ chức', '04-to-chuc', 'Chặng 2'],
  '/to-chuc/khoa-phong': ['Khoa / Phòng', 'Khoa / Phòng', '05-khoa-phong', 'Chặng 2'],
  '/to-chuc/nhan-vien': ['Nhân viên', 'Nhân viên', '06-nhan-vien', 'Chặng 2'],
  '/to-chuc/nguoi-dung': ['Người dùng hệ thống', 'Người dùng hệ thống', '07-nguoi-dung', 'Chặng 2'],
  '/to-chuc/vai-tro': ['Vai trò', 'Vai trò', '08-vai-tro', 'Chặng 2'],
  '/to-chuc/phan-quyen': ['Phân quyền vai trò', 'Phân quyền vai trò', '09-phan-quyen', 'Chặng 2'],
  '/to-chuc/menu': ['Menu chức năng', 'Menu chức năng', '10-menu', 'Chặng 2'],
  '/du-lieu-co-ban/thuoc': ['Thuốc (danh mục)', 'Thuốc (danh mục)', '11-thuoc', 'Chặng 3'],
  '/du-lieu-co-ban/chan-doan': ['Danh mục chẩn đoán', 'Danh mục chẩn đoán', '12-chan-doan', 'Chặng 3'],
  '/thanh-toan/hang-muc-phi': ['Hạng mục phí', 'Hạng mục phí', '13-hang-muc-phi', 'Chặng 4'],
  '/thanh-toan/giuong-benh': ['Giường bệnh', 'Giường bệnh', '14-giuong-benh', 'Chặng 4'],
  '/thong-bao': ['Thông báo hệ thống', 'Thông báo hệ thống', '15-thong-bao', 'Chặng 5'],
  '/he-thong/tu-van': ['Hội chẩn / Tư vấn', 'Hội chẩn / Tư vấn', '16-hoi-chan', 'Chặng 5'],
};

function pageFile(route: string): string {
  return route === '/'
    ? join(appRoot, 'src/app/page.tsx')
    : join(appRoot, 'src/app', route.slice(1), 'page.tsx');
}

function stageParts(): string[] {
  return scriptDoc
    .split(/### Chặng \d/)
    .slice(1)
    .map((part) => part.split('\n## ')[0]);
}

describe('dot-3252 mười sáu tuyến thật, nhãn điều hướng và slug từng chặng', () => {
  it('trang thật tồn tại, tiêu đề và nhãn khớp tài liệu rà soát', () => {
    const routes = Object.keys(EXPECTED);
    expect(routes).toHaveLength(16);
    let labelled = 0;
    for (const route of routes) {
      const [title, label, slug, stage] = EXPECTED[route];
      const file = pageFile(route);
      expect(existsSync(file), route).toBe(true);
      const page = readFileSync(file, 'utf8');
      expect(page, route).toContain(`title: '${title} | Base HOSP'`);
      expect(page, route).toContain('export default');
      expect(verifyDoc, route).toContain(
        `| \`${route}\` | ${title} | ${label ?? 'Không có nhãn menu'} | ${stage} | \`${slug}\` |`,
      );
      expect(scriptDoc, route).toContain(`\`${route}\``);
      expect(scriptDoc, slug).toContain(`\`${slug}\``);
      expect(gonogoDoc, slug).toContain(`\`${slug}\``);
      if (label === null) {
        expect(route).toBe('/login');
        expect(dynamicMenu).not.toContain(`'/login':`);
      } else {
        labelled += 1;
        expect(dynamicMenu, route).toContain(`'${route}': '${label}'`);
        expect(dynamicMenu, route).toContain(`'${route}',`);
      }
    }
    expect(labelled).toBe(15);
    const scriptRoutes = new Set(
      [...scriptDoc.matchAll(/`(\/[^`]*)`/g)].map((m) => m[1]),
    );
    expect([...scriptRoutes].sort()).toEqual([...routes].sort());
  });

  it('bản đọc chính thức trỏ chốt mới dot-3250/3249/3251, không đọc số cũ', () => {
    const flat = norm(verifyDoc);
    const scriptFlat = norm(scriptDoc);
    expect(verifyDoc).toContain('4d64fcd42');
    expect(flat).toContain('bản đọc chính thức');
    expect(flat).toContain('kich-ban-demo-tap-duot-toi-30-12-dot3101.md');
    expect(flat).toContain('demo-gonogo-screenshots-dot3250.md');
    expect(flat).toContain('pilot-residual-production-dot3249.md');
    expect(flat).toContain('zzfake-verify-readonly-dot3251.md');
    expect(flat).toContain('32/32');
    expect(flat).toContain('1440×900');
    expect(flat).toContain('390×844');
    expect(flat).toContain('http://127.0.0.1:3533');
    expect(flat).toContain('sai một lần là dừng');
    expect(flat).toContain('GO có điều kiện');
    // Đầu bản dot-3101 còn trỏ chốt cũ dot-3177/3174/3173/3176;
    // slice này chỉ hai tệp nên tài liệu dot-3252 là con trỏ gom.
    expect(scriptFlat).toContain('Cập nhật rà soát dot-3177');
    expect(scriptFlat).toContain('GO/NO-GO dot-3174');
    expect(flat).toContain('đầu bản dot-3101 còn trỏ chốt sát giờ dot-3174');
    expect(flat).toContain('con trỏ chốt ở đầu bản đã cũ');
    expect(flat).toContain('tài liệu dot-3252 này cùng chốt');
    expect(flat).toContain('dot-3250, dot-3249 và dot-3251');
    // Số cũ của dot-3093 phải được gọi tên là đã cũ, không đọc lại.
    expect(norm(oldScriptDoc)).toContain('96 vòng PASS');
    expect(flat).toContain('96 vòng PASS');
    expect(flat).toContain('Không đọc số cũ của dot-3093');
    // Bản dài hai mươi mốt tuyến không phải kịch bản mười phút.
    const longRoutes = new Set(
      [...longScriptDoc.matchAll(/`(\/[^`]*)`/g)].map((m) => m[1]),
    );
    expect(longRoutes.size).toBe(21);
    for (const route of longRoutes) {
      expect(existsSync(pageFile(route)), route).toBe(true);
    }
    expect(flat).toContain('hai mươi mốt tuyến');
    expect(flat).toContain('không phải kịch bản mười phút tối 30/12');
    // Thay đổi mã nguồn từ cơ sở 7f3379bbf: chỉ chú thích dot-3247.
    expect(layout).toContain("colorScheme: 'light'");
    expect(flat).toContain('sửa dấu tiếng Việt trong chú thích mã nguồn');
    expect(flat).toContain('không đổi hành vi chạy của mười sáu màn');
    expect(flat).toContain('chưa có bằng chứng trực tiếp trên chính cơ sở `4d64fcd42`');
    expect(flat).toContain('ba trăm mười bảy lượt chú thích trên ba mươi hai tệp');
    expect(flat).toContain('276 dòng thêm và 276');
    expect(flat).toContain('ghép cặp từng dòng sau khi bỏ dấu trùng 276/276');
    expect(flat).toContain('bốn mươi bảy dạng phá hoại còn qua preflight dot-3244 đã bịt');
    expect(flat).toContain('dot-3250 còn gọi bản rà soát dot-3238, residual dot-3242 và ZZFAKE dot-3244 là mới nhất');
    expect(flat).toContain('dot-3249 còn gọi chốt GO/NO-GO dot-3243 là mới nhất');
    // Chốt đếm final24 tại cơ sở này, không phải bằng chứng trực tiếp.
    expect(flat).toContain('938 tệp kiểm thử đơn vị');
    expect(flat).toContain('6208 khai báo kiểm thử');
    expect(flat).toContain('chốt đếm không phải bằng chứng trực tiếp');
  });
});

const BARE = new Set(
  (
    'khong duoc thong benh thuoc vien phong tien luong muc loai nhom ' +
    'phi ten ma so co don cap tru the ho ky han cong dong tu den va la ' +
    'cac mot nhung neu de ve len xuong vao kham hong nhan nguoi thai ' +
    'hoat tiet dia loi canh ket hien buoc xac bai khoan khau xuat tro ' +
    'quyen hinh lieu tat gioi tich vuc lich phien truong thieu hoan ' +
    'doi quen khoi phieu tuyen cuu huyet nhip trieu luan huong thiet ' +
    'phai chac tiep tuc chep xep loc cuoi nhieu sach kiem nhat xoa ' +
    'luu huy chon nhap long'
  ).split(' '),
);
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
const DIACRITIC = /[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/i;

function bareViolations(text: string): string[] {
  const prose = text.replace(/`[^`]*`/g, ' ').replace(/https?:\/\/\S+/g, ' ');
  const words = prose.match(/[\p{L}]+/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    if (/^[A-Za-z]+$/.test(w) && BARE.has(w.toLowerCase())) {
      out.push(w.toLowerCase());
    }
  }
  return [...new Set(out)];
}

describe('dot-3252 lời thoại có dấu, ZZFAKE từng chặng và residual', () => {
  it('scanner tự chứng minh, lời thoại trích riêng từng chặng có dấu', () => {
    expect(bareViolations('Benh vien khong co du lieu')).toEqual(
      expect.arrayContaining(['benh', 'vien', 'khong', 'co']),
    );
    expect(bareViolations('Bệnh viện không có dữ liệu giả')).toEqual([]);
    const parts = stageParts();
    expect(parts).toHaveLength(6);
    parts.forEach((part, i) => {
      const stage = `chặng ${i + 1}`;
      expect(part, stage).toContain('**Lời thoại:**');
      expect(part, stage).toContain('**ZZFAKE chặng này:**');
      expect(part, stage).toContain('**Đường lui khi lỗi:**');
      const quote = part.match(/\*\*Lời thoại:\*\* “([^”]+)”/);
      expect(quote, stage).not.toBeNull();
      const thoại = quote![1];
      expect(thoại, stage).toMatch(DIACRITIC);
      expect(bareViolations(thoại), stage).toEqual([]);
      expect(thoại, stage).not.toMatch(CJK);
    });
    for (const doc of [verifyDoc, scriptDoc]) {
      expect(doc).not.toMatch(CJK);
      expect(bareViolations(doc)).toEqual([]);
    }
  });

  it('ZZFAKE ghi rõ từng chặng, khớp sổ và khe hở cổng dọn sạch dot-3251', () => {
    const flat = norm(verifyDoc);
    [
      'chặng một không có dòng ZZFAKE',
      'ZZFAKE137',
      'ZZFAKE_TOP',
      'ZZFAKE169A/B',
      'ZZFAKE_ROOT',
      'ZZFAKE_MENU_A/B',
      'ZZFAKE3036_DEMO',
      'màn menu không có dòng ZZFAKE',
      'chặng ba không có dòng ZZFAKE ở thuốc và chẩn đoán',
      'chặng bốn không có dòng ZZFAKE ở hạng mục phí và giường bệnh',
      'thông báo không có dòng ZZFAKE',
      'ZZFAKE139',
      'chặng sáu không có dòng ZZFAKE mới',
      'dữ liệu mẫu giả có đánh dấu',
      'dữ liệu thật của bệnh viện chỉ nhập khi triển khai thật',
      'dọn sạch đếm về không trước go-live',
      'chạy khô mặc định',
      'không chạy thật sát giờ giới thiệu',
      'sổ chín họ',
      'bốn mươi bảy dạng phá hoại còn qua preflight dot-3244',
      'không chặn demo khi tệp trong sổ đúng nguyên bản đã rà soát',
    ].forEach((needle) => expect(flat, needle).toContain(needle));
    expect(flat).not.toContain('ZZFAKE là dữ liệu thật');
    expect(norm(zzfakeDoc)).toContain('bốn mươi bảy dạng phá hoại còn qua');
    expect(norm(zzfakeDoc)).toContain('zero-ZZFAKE');
    expect(flat).toContain('định dạng tập dòng `TABLESAMPLE` và `SYSTEM_TIME`');
    expect(flat).toContain('`PIVOT`, `FOR JSON`, `EXCEPT`');
    expect(flat).toContain('`UNION` không `ALL`');
    expect(flat).toContain('`GROUP BY` và `HAVING`');
    expect(flat).toContain('`DISTINCT`, `APPLY`, `OPTION`');
    expect(flat).toContain('gợi ý bảng `READPAST` và `NOWAIT`');
    expect(flat).toContain('ngoài `NOLOCK` hợp lệ');
    expect(flat).toContain('tự đối chiếu cùng một cột hoặc biến');
    expect(flat).toContain('giá trị hằng số dựng sẵn');
    expect(flat).toContain('nguồn rỗng, gán compound, hàm môi trường');
    expect(flat).toContain('danh sách trắng `SET`');
    expect(flat).toContain('lệnh quản trị cleanup ngoài sổ');
    expect(flat).toContain('UTF-8 hỏng kể cả seed');
    expect(flat).toContain('số đếm viết cứng có `FROM`');
    expect(flat).toContain('nội dung `RS2_SQL`');
    expect(flat).toContain('PATH` chứa công cụ giả');
    expect(flat).toContain('synonym, view hoặc hàm ngoài sổ');
    expect(flat).toContain('`OBJECT_ID` và `COL_LENGTH` giả mạo');
    expect(flat).toContain('chặn chạy thật trên bản mã chưa được parent rà diff');
    // Mỗi chặng trong bản đọc chính thức tự nói ZZFAKE của chặng đó.
    const parts = stageParts().map(norm);
    expect(parts[0]).toContain('ZZFAKE chưa xuất hiện ở chặng này');
    expect(parts[1]).toContain('ZZFAKE137');
    expect(parts[1]).toContain('màn menu không có dòng ZZFAKE');
    expect(parts[2]).toContain('không có dòng ZZFAKE');
    expect(parts[3]).toContain('không có dòng ZZFAKE');
    expect(parts[4]).toContain('ZZFAKE169A/B');
    expect(parts[4]).toContain('ZZFAKE139');
    expect(parts[5]).toContain('không có dòng ZZFAKE mới');
  });

  it('số 461/461 mục, pilot 99+1+0 và residual khớp dot-3249/dot-3250', () => {
    for (const doc of [verifyDoc, scriptDoc, gonogoDoc, residualDoc]) {
      expect(norm(doc)).toContain('461/461 mục');
      expect(norm(doc)).toContain('99+1+0');
    }
    const flat = norm(verifyDoc);
    [
      '99 vòng PASS',
      '1 vòng PASS* ở vòng 11',
      '0 vòng FAIL',
      'chưa đạt 100/100 sạch',
      'Tên tổ chức mẫu còn ký tự Trung Quốc',
      'mười hai ký tự Trung Quốc tổng trên mỗi kích thước',
      'Banner ba mục menu chưa hiển thị được',
      'không bấm ẩn để che',
      'thời gian thực chưa chứng minh lại',
      'Hub thông báo ở phía máy chủ chưa có xác thực',
      'xt_mldz',
      'đồng bộ bảo hiểm y tế ra ngoài đang chặn có chủ đích',
      'chưa nghiệm thu với nhân viên bệnh viện thật',
      'không tuyên bố dùng thật ngay',
    ].forEach((needle) => expect(flat, needle).toContain(needle));
    expect(flat).not.toContain('đã đạt 100/100');
    // Residual hub vẫn nằm trong bản đọc chính thức, khớp dot-3249.
    expect(norm(scriptDoc)).toContain(
      'hub thông báo ở phía máy chủ chưa có xác thực',
    );
    expect(norm(residualDoc)).toContain('bốn residual');
    expect(norm(residualDoc)).toContain('chưa residual nào đóng');
    expect(flat).toContain('Chưa residual nào đóng ở bản rà lại dot-3249');
    // final23 đạt mọi mục trừ phiên rảnh bị khởi động lại cắt ở
    // khoảng sáu tới bảy phút (báo cáo ngoài kho), không phải vòng
    // trọn vẹn; final22 PASS trọn vòng gồm phiên rảnh là vòng trọn
    // vẹn gần nhất, final21 là lịch sử, final18 PARTIAL reboot
    // 19/32, final24 chỉ chốt đếm chưa báo cáo; chưa kiểm trực tiếp 4d64fcd42.
    expect(norm(gonogoDoc)).toContain('final21');
    expect(norm(gonogoDoc)).toContain('4048416');
    expect(flat).toContain('kết luận đạt mọi mục trừ phiên rảnh');
    expect(flat).toContain('final23 không phải vòng trọn vẹn');
    expect(flat).toContain('phiên rảnh mười hai phút');
    expect(flat).toContain('BUILD_ID `PcrNIT7CuFQorkSDjJh1k`');
    expect(flat).toContain('cổng bộ nhớ 1487 MB ngay mẫu đầu');
    expect(flat).toContain('31/32 ảnh trùng bộ final22');
    expect(flat).toContain('chỉ khác ảnh máy tính `11-thuoc`');
    expect(flat).toContain('final18 tại `bebe193d9` đạt cổng bộ nhớ');
    expect(flat).toContain('kết luận PARTIAL vì máy ảo khởi động lại cắt giữa demo16');
    expect(flat).toContain('19/32 ảnh');
    expect(flat).toContain('BUILD_ID `oawM0Df42r2l8hejb_Ch7`');
    expect(flat).toContain('2762 MB sau 60 giây chờ');
    expect(flat).toContain('chưa có báo cáo final24 trọn vòng trong kho');
    expect(flat).toContain('bản chốt đếm final24 chỉ là số đếm kiểm thử');
    expect(flat).not.toContain('final24 đã PASS trọn vòng');
    expect(flat).toContain('Báo cáo final23 chưa vào kho mã tại cơ sở này');
    expect(flat).toContain('đối chiếu báo cáo web-check mới nhất');
    expect(flat).not.toContain('final18 đã đạt trọn vòng');
    expect(flat).toContain('không tuyên bố cơ sở `4d64fcd42` đã được kiểm');
    expect(flat).toContain('BUILD_ID `UlOEatx3vx4ZC37AnAG1b`');
    expect(flat).toContain('cổng bộ nhớ 1626 MB sau 45 giây chờ');
    expect(flat).toContain('cần vòng final24 chạy lại phiên rảnh');
    expect(flat).toContain('4048416 byte');
    expect(flat).not.toContain('final23 đã PASS trọn vòng');
    expect(flat).toContain('wt-3252');
    expect(flat).toContain('4021400 byte');
  });
});

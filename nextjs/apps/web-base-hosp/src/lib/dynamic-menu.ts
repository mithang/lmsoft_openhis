import { resolveLegacyRedirect } from './legacy-route-redirects';

/**
 * dot-2768 review139 slice5 (X-03/A020) — menu động theo quyền
 * Sys_Module qua BFF `GET /api/menu` (authorizeMenu cây ChildNodes,
 * lib/clients-data + route dot-2516/2540), theo quyết định Việt Nam
 * nhóm 3/4 mục 5 (docs/decisions-vn-group34.md): người dùng chỉ thấy
 * menu được cấp (least-privilege hiển thị); API menu lỗi thì fallback
 * tập tối thiểu (trang chủ / thông báo lỗi / đăng xuất ở Shell),
 * tuyệt đối không fallback thành full menu tĩnh 61 mục. Menu ẩn
 * không thay gate action X-07.
 *
 * Senior tự approve (Planning/Review, quy trình 6 bước; mẫu admin
 * console healthcare Epic/Cerner/Oracle Health: nav theo vai trò,
 * nhóm theo luồng quản trị, trạng thái lỗi tường minh thay vì hiện
 * thừa quyền):
 * - Map `urlAddress` Sys_Module (URL MVC gốc) sang route Next chỉ
 *   qua bảng legacy đã chứng minh (lib/legacy-route-redirects,
 *   fail-closed) hoặc href Next đã biết (KNOWN_NEXT_HREFS 61 href
 *   khóa bằng test page-thật dot-2770). External/javascript/route lạ
 *   bị loại + đếm unmappedCount, không render link chết/lộ cấu trúc.
 * - Nhóm không đích và không con hiển thị được thì bị tỉa; trùng
 *   đích trong cùng nhóm (Index/Form cùng trang Next) hiện một mục.
 * - root: gốc authorizeMenu=null nhưng BFF vẫn trả `data` phẳng đã
 *   cấp theo IsRoot (GetMenuList) — dựng cây từ data đó; null mà
 *   không có data thì fallback tối thiểu, không suy ra full menu.
 * - Menu rỗng (chưa được cấp) khác lỗi API: kind='empty' + tối
 *   thiểu + thông báo riêng, để web-check phân biệt 2 trạng thái.
 * - Thuần dữ liệu + fetch tiêm được: client-safe, test không cần
 *   login/DB/ghi. dot-2770: DynamicMenuNav đã nối vào Shell
 *   (chỉ phần nav), fallback tĩnh tối thiểu khi lỗi/rỗng.
 * - dot-2790 review143: authorized luôn ghim Trang chủ + Thông báo
 *   đầu nav qua pinnedNavItems (tầng hiển thị), cây gốc không đổi.
 * - dot-2797 review144: activeMenuItem giữ ngữ cảnh mục cha ở trang
 *   chi tiết lồng dưới mục menu (đúng 1 aria-current); href Next đã
 *   biết có "/" cuối được chuẩn hóa thay vì loại khỏi menu cấp.
 * - dot-2803 review145: payload phải khớp danh tính phiên đang hiển
 *   thị (BFF echo userCode, lệch/thiếu -> fallback tối thiểu, menu
 *   tài khoản khác không hiện dưới Shell này khi cookie đổi giữa
 *   chừng); trùng id node ở cây/data phẳng -> fallback fail-closed
 *   thay vì key trùng/ghi đè lặng.
 * - dot-2809 review146: expectedUserCode rỗng/trắng không tắt kiểm
 *   danh tính (Shell mất danh tính -> fallback, không hiện menu của
 *   cookie hiện tại); bfcache khôi phục menu cũ được DynamicMenuNav
 *   reset + refetch ở pageshow persisted.
 * - dot-2820 review148: mục được cấp nhưng không hiển thị được
 *   (unmappedCount urlAddress không có đích Next + orphanCount BFF
 *   thiếu nhóm cha) không còn bị nuốt lặng — authorized kèm cảnh
 *   báo đếm mục ẩn, cây toàn ẩn là empty "đã cấp nhưng chưa hiển
 *   thị" phân biệt chưa cấp/0-role; seed fake B đổi lá thật
 *   /ItemsData/Index (docs/menu-matrix.md §13).
 * - dot-2815 review147: user thường 0-role được BFF trả menu rỗng
 *   trung thực 200 (trước là 502 upstream do GetMenuList FAIL khi
 *   RoleIdList rỗng) -> empty tối thiểu + thông báo chưa cấp, khác
 *   fallback lỗi; root authorizeMenu=null + data=[] cũng là empty
 *   thật, data thiếu/hỏng vẫn fallback. 502 còn lại (root/admin
 *   0-role, upstream hỏng) -> fallback tối thiểu + alert, không lộ
 *   menu cũ/chéo user.
 */

export interface DynamicMenuItem {
  id: string;
  label: string;
  /** Route Next đã chứng minh, null = nhãn nhóm không bấm được. */
  href: string | null;
  children: DynamicMenuItem[];
}

export type DynamicMenuKind = 'authorized' | 'empty' | 'fallback';

export interface DynamicMenuState {
  kind: DynamicMenuKind;
  items: DynamicMenuItem[];
  /** Node được cấp nhưng urlAddress không map được (đã loại). */
  unmappedCount: number;
  /** Node được cấp nhưng thiếu nhóm cha (orphan, BFF đếm dot-2516). */
  orphanCount: number;
  /**
   * Thông báo hiển thị cho empty/fallback; authorized chỉ có khi
   * một phần mục cấp bị ẩn (unmapped/orphan, dot-2820), còn lại null.
   */
  message: string | null;
}

/**
 * Href Next có page thật trong portal (khóa bằng test dot-2770:
 * 61 href duy nhất, mỗi href có page.tsx tương ứng trong src/app).
 * Chỉ để nhận diện urlAddress đã ở dạng Next; không phải menu hiển
 * thị: hiển thị luôn theo cây được cấp, không theo danh sách này.
 */
export const KNOWN_NEXT_HREFS: readonly string[] = [
  '/',
  '/gioi-thieu',
  '/chon-co-so',
  '/thong-bao',
  '/to-chuc',
  '/to-chuc/khoa-phong',
  '/to-chuc/nhan-vien',
  '/to-chuc/chuc-vu',
  '/to-chuc/vai-tro',
  '/to-chuc/phan-quyen',
  '/to-chuc/nguoi-dung',
  '/to-chuc/menu',
  '/to-chuc/nut-chuc-nang',
  '/to-chuc/ung-dung',
  '/to-chuc/to-hop',
  '/to-chuc/du-an',
  '/tu-dien',
  '/tu-dien/loai-tu-dien',
  '/du-lieu-co-ban/dan-toc',
  '/du-lieu-co-ban/quoc-tich',
  '/du-lieu-co-ban/chan-doan',
  '/du-lieu-co-ban/chung-hau-dong-y',
  '/du-lieu-co-ban/cach-dung-thuoc',
  '/du-lieu-co-ban/dang-bao-che',
  '/du-lieu-co-ban/don-vi-thuoc',
  '/du-lieu-co-ban/phan-loai-thuoc',
  '/du-lieu-co-ban/phuong-thuc-nhap-xuat',
  '/du-lieu-co-ban/thuoc',
  '/du-lieu-co-ban/danh-muc-thuoc',
  '/du-lieu-co-ban/danh-muc-thu-phi',
  '/du-lieu-co-ban/vat-tu',
  '/du-lieu-co-ban/nha-cung-cap-thuoc',
  '/du-lieu-co-ban/khoa-duoc',
  '/du-lieu-co-ban/cua-so-phat-thuoc',
  '/du-lieu-co-ban/loai-khang-sinh',
  '/du-lieu-co-ban/don-thuoc-dien-tu',
  '/thanh-toan/phan-loai-phi',
  '/thanh-toan/danh-muc-phan-loai-phi',
  '/thanh-toan/hang-muc-phi',
  '/thanh-toan/quan-he-phan-loai-phi',
  '/thanh-toan/tan-suat-y-lenh',
  '/thanh-toan/phan-loai-bao-hiem-nong-nghiep',
  '/thanh-toan/phan-loai-phi-benh-an',
  '/thanh-toan/uy-quyen-thuoc',
  '/thanh-toan/quan-he-uy-quyen-thuoc',
  '/thanh-toan/khu-phong',
  '/thanh-toan/phong-benh',
  '/thanh-toan/giuong-benh',
  '/thanh-toan/du-lieu-bao-hiem-y-te',
  '/thanh-toan/co-so-bao-hiem-y-te',
  '/phuc-hoi/phan-loai-phi',
  '/phuc-hoi/hang-muc-phi',
  '/phuc-hoi/doi-chieu-hang-muc',
  '/san-pham/loai-san-pham',
  '/san-pham/don-vi-san-pham',
  '/san-pham/phuong-thuc-nhap-xuat',
  '/he-thong/cau-hinh-toan-cuc',
  '/he-thong/dang-ky-truy-cap',
  '/he-thong/bao-cao',
  '/he-thong/thu-vien-chung',
  '/he-thong/tu-van',
];

const KNOWN = new Set(KNOWN_NEXT_HREFS);

/**
 * dot-3040 (yêu cầu 2026-12-29: mọi nội dung tiếng Việt hiển thị
 * phải có dấu đầy đủ; quy trình 6 bước, senior tự approve):
 * web-checker thấy menu trái "Menu he thong" / "Quan ly vai tro".
 * Nguồn là Sys_Module.Name trong DB (authorizeMenu/data phẳng qua
 * /api/menu) render nguyên văn — chuỗi cứng Next (fallback/ghim)
 * đã có dấu. Mẫu admin console HIS/EMR: nhãn điều hướng là thuật
 * ngữ chuẩn sản phẩm, không phụ thuộc cách nhập dữ liệu gốc; sửa
 * ở tầng hiển thị, không UPDATE DB, không đổi id/key/href/route.
 * Thứ tự quyết định trong displayMenuLabel:
 * 1) Tên đã có dấu (quản trị tùy biến) giữ nguyên.
 * 2) Tên không dấu khớp từ điển thuật ngữ -> bản có dấu giữ ngữ
 *    nghĩa gốc ("Quan ly vai tro" -> "Quản lý vai trò").
 * 3) Lá không dấu lạ nhưng href là route Next đã chứng minh ->
 *    nhãn chuẩn theo href dưới đây (tiêu đề trang tương ứng,
 *    khóa đủ 61/61 KNOWN_NEXT_HREFS bằng test dot3040).
 * 4) Nhóm không dấu ngoài từ điển giữ nguyên — không đoán dấu
 *    sai; cần sửa tên trong DB/seed khi web-check phát hiện.
 * "Quan tri vien" (userName DB ở lời chào trang chủ) cũng qua
 * helper này: displayMenuLabel('Quan tri vien') -> 'Quản trị
 * viên' để slice trang chủ dùng chung (ngoài allowed-path dot-3040).
 */
export const MENU_LABEL_BY_HREF: Readonly<Record<string, string>> = {
  '/': 'Trang chủ',
  '/gioi-thieu': 'Giới thiệu nền tảng',
  '/chon-co-so': 'Chọn cơ sở y tế',
  '/thong-bao': 'Thông báo hệ thống',
  '/to-chuc': 'Quản lý tổ chức',
  '/to-chuc/khoa-phong': 'Khoa / Phòng',
  '/to-chuc/nhan-vien': 'Nhân viên',
  '/to-chuc/chuc-vu': 'Chức vụ',
  '/to-chuc/vai-tro': 'Vai trò',
  '/to-chuc/phan-quyen': 'Phân quyền vai trò',
  '/to-chuc/nguoi-dung': 'Người dùng hệ thống',
  '/to-chuc/menu': 'Menu chức năng',
  '/to-chuc/nut-chuc-nang': 'Nút chức năng',
  '/to-chuc/ung-dung': 'Ứng dụng hệ thống',
  '/to-chuc/to-hop': 'Tổ hợp (mẫu gộp)',
  '/to-chuc/du-an': 'Dự án / gói mẫu',
  '/tu-dien': 'Quản lý từ điển',
  '/tu-dien/loai-tu-dien': 'Loại từ điển',
  '/du-lieu-co-ban/dan-toc': 'Dân tộc',
  '/du-lieu-co-ban/quoc-tich': 'Quốc tịch',
  '/du-lieu-co-ban/chan-doan': 'Danh mục chẩn đoán',
  '/du-lieu-co-ban/chung-hau-dong-y': 'Chứng hậu Đông y',
  '/du-lieu-co-ban/cach-dung-thuoc': 'Cách dùng thuốc',
  '/du-lieu-co-ban/dang-bao-che': 'Dạng bào chế thuốc',
  '/du-lieu-co-ban/don-vi-thuoc': 'Đơn vị thuốc',
  '/du-lieu-co-ban/phan-loai-thuoc': 'Phân loại thuốc',
  '/du-lieu-co-ban/phuong-thuc-nhap-xuat': 'Phương thức nhập/xuất thuốc',
  '/du-lieu-co-ban/thuoc': 'Thuốc (danh mục)',
  '/du-lieu-co-ban/danh-muc-thuoc': 'Danh mục thuốc',
  '/du-lieu-co-ban/danh-muc-thu-phi': 'Danh mục hạng mục thu phí',
  '/du-lieu-co-ban/vat-tu': 'Danh mục vật tư',
  '/du-lieu-co-ban/nha-cung-cap-thuoc': 'Nhà cung cấp thuốc',
  '/du-lieu-co-ban/khoa-duoc': 'Khoa dược',
  '/du-lieu-co-ban/cua-so-phat-thuoc': 'Cửa sổ phát thuốc',
  '/du-lieu-co-ban/loai-khang-sinh': 'Tra cứu loại kháng sinh',
  '/du-lieu-co-ban/don-thuoc-dien-tu': 'Quản lý thuốc đơn điện tử',
  '/thanh-toan/phan-loai-phi': 'Phân loại phí (cây)',
  '/thanh-toan/danh-muc-phan-loai-phi': 'Danh mục phân loại phí',
  '/thanh-toan/hang-muc-phi': 'Hạng mục phí',
  '/thanh-toan/quan-he-phan-loai-phi': 'Quan hệ loại phí',
  '/thanh-toan/tan-suat-y-lenh': 'Tần suất y lệnh',
  '/thanh-toan/phan-loai-bao-hiem-nong-nghiep': 'Phân loại BH nông nghiệp',
  '/thanh-toan/phan-loai-phi-benh-an': 'Phân loại phí bệnh án',
  '/thanh-toan/uy-quyen-thuoc': 'Ủy quyền thuốc',
  '/thanh-toan/quan-he-uy-quyen-thuoc': 'Quan hệ ủy quyền thuốc',
  '/thanh-toan/khu-phong': 'Khu / Buồng bệnh',
  '/thanh-toan/phong-benh': 'Phòng bệnh',
  '/thanh-toan/giuong-benh': 'Giường bệnh',
  '/thanh-toan/du-lieu-bao-hiem-y-te': 'Dữ liệu BHYT',
  '/thanh-toan/co-so-bao-hiem-y-te': 'Cơ sở dữ liệu BHYT',
  '/phuc-hoi/phan-loai-phi': 'Phân loại phí phục hồi',
  '/phuc-hoi/hang-muc-phi': 'Hạng mục phí phục hồi',
  '/phuc-hoi/doi-chieu-hang-muc': 'Đối chiếu hạng mục',
  '/san-pham/loai-san-pham': 'Loại sản phẩm',
  '/san-pham/don-vi-san-pham': 'Đơn vị sản phẩm',
  '/san-pham/phuong-thuc-nhap-xuat': 'Phương thức nhập/xuất',
  '/he-thong/cau-hinh-toan-cuc': 'Cấu hình toàn cục',
  '/he-thong/dang-ky-truy-cap': 'Đăng ký truy cập',
  '/he-thong/bao-cao': 'Quản lý báo cáo',
  '/he-thong/thu-vien-chung': 'Thư viện dùng chung',
  '/he-thong/tu-van': 'Hội chẩn / Tư vấn',
};

/** Chuẩn hóa khóa tra từ điển: bỏ dấu, thường hóa, gộp dấu phân cách. */
function menuLabelKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[Đđ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Từ điển thuật ngữ menu không dấu -> có dấu. Sinh từ nhãn chuẩn
 * theo href + biến thể "Quản lý …" (dạng Sys_Module hay dùng),
 * rồi ghi đè/bổ sung nhóm + bí danh đã quan sát ở DB/demo.
 */
const MENU_LABEL_BY_KEY: Readonly<Record<string, string>> = (() => {
  const dict: Record<string, string> = {};
  for (const label of Object.values(MENU_LABEL_BY_HREF)) {
    dict[menuLabelKey(label)] = label;
    if (!label.startsWith('Quản lý ')) {
      const managed = `Quản lý ${label.charAt(0).toLowerCase()}${label.slice(1)}`;
      dict[menuLabelKey(managed)] = managed;
    }
  }
  // dot-3055: bí danh viết có dấu và suy khóa tra cứu bằng
  // menuLabelKey(alias) — bản hợp nhất trước ghi khóa không
  // dấu trần, làm khóa kiểm thử tiếng Việt dot-3027/dot-3033/
  // dot-3048 đỏ dù khóa tra cứu không hiển thị. Hành vi giữ
  // nguyên: cùng khóa suy ra, cùng nhãn hiển thị.
  const aliases: ReadonlyArray<readonly [string, string]> = [
    ['Menu hệ thống', 'Menu hệ thống'],
    ['Quản lý hệ thống', 'Quản lý hệ thống'],
    ['Hệ thống', 'Hệ thống'],
    ['Tổ chức', 'Tổ chức'],
    ['Từ điển', 'Từ điển'],
    ['Dữ liệu cơ bản', 'Dữ liệu cơ bản'],
    ['Quản lý dữ liệu cơ bản', 'Quản lý dữ liệu cơ bản'],
    ['Thanh toán', 'Thanh toán'],
    ['Quản lý thanh toán', 'Quản lý thanh toán'],
    ['Phục hồi', 'Phục hồi'],
    ['Sản phẩm', 'Sản phẩm'],
    // dot-label-s4: đối chiếu 8 nhóm nav (Tổ chức, Dữ liệu cơ
    // bản, Thanh toán, Sản phẩm, Phục hồi, Hệ thống, Từ điển,
    // Chung) + biến thể "Quản lý …": 7 nhóm trần và các biến thể
    // Quản lý tổ chức/dữ liệu cơ bản/thanh toán/hệ thống/từ điển
    // đã có (alias hoặc nhãn theo href); còn thiếu Chung, Quản lý
    // sản phẩm, Quản lý phục hồi, Quản lý chung. dot-label-s4 bổ
    // sung 3 nhãn đầu; dot-mau3-s1 đóng residual còn lại bằng
    // "Quản lý chung" (tên DB không dấu "Quan ly chung" trước đây
    // hiện nguyên văn) — đủ 8 nhóm + biến thể, không đổi id/href/key.
    ['Chung', 'Chung'],
    ['Quản lý sản phẩm', 'Quản lý sản phẩm'],
    ['Quản lý phục hồi', 'Quản lý phục hồi'],
    ['Quản lý chung', 'Quản lý chung'],
    ['Dược', 'Dược'],
    ['Quản lý dược', 'Quản lý dược'],
    ['Tổng quan', 'Tổng quan'],
    ['Trang tổng quan', 'Trang tổng quan'],
    ['Thông báo', 'Thông báo'],
    ['Giới thiệu', 'Giới thiệu'],
    ['Chọn cơ sở', 'Chọn cơ sở'],
    ['Quản trị viên', 'Quản trị viên'],
    ['Quản trị', 'Quản trị'],
    ['Người dùng', 'Người dùng'],
    ['Menu', 'Menu'],
    ['Ứng dụng', 'Ứng dụng'],
    ['Tổ hợp', 'Tổ hợp'],
    ['Dự án', 'Dự án'],
    ['Khoa / Phòng', 'Khoa / Phòng'],
    ['Khu phòng', 'Khu / Buồng bệnh'],
    ['Khu / Buồng bệnh', 'Khu / Buồng bệnh'],
    ['Thuốc', 'Thuốc'],
    ['Phân loại bảo hiểm nông nghiệp', 'Phân loại bảo hiểm nông nghiệp'],
    ['Dữ liệu bảo hiểm y tế', 'Dữ liệu bảo hiểm y tế'],
    ['Cơ sở bảo hiểm y tế', 'Cơ sở bảo hiểm y tế'],
    ['Quản lý người dùng', 'Quản lý người dùng'],
    ['Quản lý menu', 'Quản lý menu'],
    ['Quản lý ứng dụng', 'Quản lý ứng dụng'],
    ['Quản lý tổ hợp', 'Quản lý tổ hợp'],
    ['Quản lý dự án', 'Quản lý dự án'],
    ['Quản lý thuốc', 'Quản lý thuốc'],
    ['Quản lý khoa / phòng', 'Quản lý khoa / phòng'],
    ['Quản lý nhân viên', 'Quản lý nhân viên'],
    ['Quản lý chức vụ', 'Quản lý chức vụ'],
    ['Quản lý phân quyền', 'Quản lý phân quyền'],
    // Nhóm Sys_Module 1111 (dot-3050): giữ 3 cụm ngữ nghĩa gốc.
    ['Nhà thuốc thuốc bảo trì', 'Nhà thuốc - Thuốc - Bảo trì'],
    ['Báo cáo', 'Báo cáo'],
    ['Tư vấn', 'Tư vấn'],
    ['Hội chẩn', 'Hội chẩn'],
    ['Đăng ký', 'Đăng ký'],
    ['Cấu hình', 'Cấu hình'],
  ];
  for (const [alias, label] of aliases) {
    dict[menuLabelKey(alias)] = label;
  }
  return dict;
})();

const HAS_DIACRITIC = /[À-ỹĐđ]/;

/**
 * Nhãn menu hiển thị có dấu đầy đủ từ tên gốc DB (xem quyết định
 * dot-3040 ở MENU_LABEL_BY_HREF). Thuần, không đổi id/href/key;
 * tên đã có dấu và nhóm lạ ngoài từ điển giữ nguyên văn (đã trim).
 */
export function displayMenuLabel(name: string, href?: string | null): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (!trimmed) return trimmed;
  // Tra từ điển trước: tên dấu một phần ("Quản ly vai tro") vẫn
  // được chuẩn hóa đủ dấu; tên tùy biến có dấu ngoài từ điển giữ.
  const known = MENU_LABEL_BY_KEY[menuLabelKey(trimmed)];
  if (known) return known;
  if (HAS_DIACRITIC.test(trimmed)) return trimmed;
  if (href && MENU_LABEL_BY_HREF[href]) return MENU_LABEL_BY_HREF[href];
  return trimmed;
}

/** Tập tối thiểu khi lỗi/chưa cấp quyền — đăng xuất do Shell giữ. */
export const FALLBACK_MENU_ITEMS: readonly DynamicMenuItem[] = [
  { id: 'fallback-home', label: 'Trang chủ', href: '/', children: [] },
  {
    id: 'fallback-notice',
    label: 'Thông báo hệ thống',
    href: '/thong-bao',
    children: [],
  },
];

/**
 * dot-2790 review143 slice1 (X-03/A020, residual r142): mục ghim
 * đầu nav khi menu động OK — cây Sys_Module được cấp thường không
 * chứa trang chủ/thông báo nên nav authorized thiếu đường về '/'.
 * Mẫu admin console healthcare: mục ghim luôn hiện đầu nav, menu
 * theo quyền nằm dưới; cùng nhãn/đích với tập tối thiểu fallback
 * để 2 trạng thái nhất quán, id riêng để phân biệt khi render.
 */
export const PINNED_MENU_ITEMS: readonly DynamicMenuItem[] = [
  { id: 'pinned-home', label: 'Trang chủ', href: '/', children: [] },
  {
    id: 'pinned-notice',
    label: 'Thông báo hệ thống',
    href: '/thong-bao',
    children: [],
  },
];

const PINNED_HREFS = new Set(PINNED_MENU_ITEMS.map((i) => i.href));

/** Bỏ link ghim khỏi cây được cấp (tránh trùng), giữ con của nút đó. */
function stripPinnedHrefs(items: DynamicMenuItem[]): DynamicMenuItem[] {
  const out: DynamicMenuItem[] = [];
  for (const item of items) {
    const children = stripPinnedHrefs(item.children);
    if (item.href !== null && PINNED_HREFS.has(item.href)) {
      // Lá trùng đích ghim: bỏ; có con thì giữ nhãn nhóm không bấm.
      if (children.length > 0) out.push({ ...item, href: null, children });
      continue;
    }
    if (item.href === null && children.length === 0) continue;
    out.push({ ...item, children });
  }
  return out;
}

/**
 * Danh sách nav để render: authorized -> Trang chủ + Thông báo ghim
 * đầu + cây được cấp đã khử trùng 2 đích đó; fallback/empty (kể cả
 * đang tải) giữ nguyên tập tối thiểu dot-2784, không ghim thêm.
 * Không sửa state/cây gốc — buildDynamicMenu vẫn thuần theo quyền.
 */
export function pinnedNavItems(state: DynamicMenuState): DynamicMenuItem[] {
  if (state.kind !== 'authorized') return state.items;
  return [
    ...PINNED_MENU_ITEMS.map((i) => ({ ...i, children: [] })),
    ...stripPinnedHrefs(state.items),
  ];
}

/**
 * dot-2797 review144 slice2 (X-03/A020, residual sau dot-2790):
 * node nav đang active cho pathname hiện tại. So khớp tuyệt đối cũ
 * (pathname === href) làm trang chi tiết lồng dưới mục menu (vd
 * /to-chuc/nguoi-dung/[account]) mất highlight + aria-current, còn
 * cha/con trùng đích lại cùng aria-current="page". Mẫu admin
 * console healthcare: chọn href khớp DÀI NHẤT theo biên segment
 * (đúng tuyệt đối hoặc tiền tố + '/'), Trang chủ '/' chỉ khớp đúng
 * '/' (không nuốt mọi trang), hòa độ dài lấy node đầu theo thứ tự
 * cây. Trả chính node trong cây để component so tham chiếu — đúng
 * 1 mục current kể cả khi trùng id/href. Thuần, không sửa cây.
 */
export function activeMenuItem(
  items: DynamicMenuItem[],
  pathname: string | null,
): DynamicMenuItem | null {
  if (!pathname || !pathname.startsWith('/') || pathname.startsWith('//')) {
    return null;
  }
  const path =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;
  let best: DynamicMenuItem | null = null;
  const visit = (nodes: DynamicMenuItem[]): void => {
    for (const node of nodes) {
      const href = node.href;
      if (
        href !== null &&
        (href === path || (href !== '/' && path.startsWith(`${href}/`))) &&
        (best === null || href.length > (best.href?.length ?? 0))
      ) {
        best = node;
      }
      visit(node.children);
    }
  };
  visit(items);
  return best;
}

export const MENU_FALLBACK_MESSAGE =
  'Không tải được menu theo quyền. Đang hiển thị menu tối thiểu — vui lòng thử lại hoặc liên hệ quản trị.';
export const MENU_EMPTY_MESSAGE =
  'Tài khoản chưa được cấp menu chức năng nào. Đang hiển thị menu tối thiểu — liên hệ quản trị để được cấp quyền.';

const MAX_NODES = 5000;
const MAX_DEPTH = 64;

function fallbackState(): DynamicMenuState {
  return {
    kind: 'fallback',
    items: FALLBACK_MENU_ITEMS.map((i) => ({ ...i, children: [] })),
    unmappedCount: 0,
    orphanCount: 0,
    message: MENU_FALLBACK_MESSAGE,
  };
}

/**
 * dot-2820 review148 (X-03/A020): mục ĐÃ cấp nhưng ẩn (unmapped
 * không đích Next / orphan thiếu nhóm cha) phải nói rõ — trước đây
 * authorized một phần trông trọn vẹn (message null, count không
 * ai hiện) và cây toàn ẩn báo "chưa được cấp menu nào" sai sự
 * thật. Ẩn vì thiếu cấu hình/đích khác ẩn vì thiếu quyền: người
 * dùng/admin cần biết để sửa Sys_Module/grant cha, không xin cấp
 * lại quyền đã có. Đếm gộp 2 nguồn (disjoint: unmapped nằm trong
 * cây, orphan đã bị BFF tỉa khỏi cây).
 */
export function menuHiddenMessage(hiddenCount: number, empty: boolean): string {
  return empty
    ? `Tài khoản đã được cấp ${hiddenCount} mục menu nhưng chưa hiển thị được (thiếu nhóm cha hoặc chưa có trang Next tương ứng). Đang hiển thị menu tối thiểu — liên hệ quản trị để kiểm tra cấu hình menu.`
    : `Có ${hiddenCount} mục menu được cấp chưa hiển thị được (thiếu nhóm cha hoặc chưa có trang Next tương ứng) — liên hệ quản trị để kiểm tra cấu hình menu. Các mục còn lại vẫn theo đúng quyền.`;
}

function emptyState(unmappedCount = 0, orphanCount = 0): DynamicMenuState {
  const hidden = unmappedCount + orphanCount;
  return {
    kind: 'empty',
    items: FALLBACK_MENU_ITEMS.map((i) => ({ ...i, children: [] })),
    unmappedCount,
    orphanCount,
    message: hidden > 0 ? menuHiddenMessage(hidden, true) : MENU_EMPTY_MESSAGE,
  };
}

/** orphanCount BFF: số nguyên 0..MAX_NODES, lệch spec -> hỏng payload. */
function isValidOrphanCount(v: unknown): v is number {
  return (
    typeof v === 'number' &&
    Number.isInteger(v) &&
    v >= 0 &&
    v <= MAX_NODES
  );
}

/**
 * Map urlAddress Sys_Module -> route Next, fail-closed:
 * URL MVC gốc qua bảng legacy đã chứng minh; href Next đã biết giữ
 * nguyên; còn lại (external, scheme lạ, //, backslash, /login,
 * route không có page) trả null để caller loại + đếm.
 */
export function resolveMenuHref(urlAddress: unknown): string | null {
  if (typeof urlAddress !== 'string') return null;
  const raw = urlAddress.trim();
  if (!raw) return null;
  // Bỏ query/fragment như redirect legacy (không mang tham số lạ).
  const path = raw.split(/[?#]/)[0];
  if (!path.startsWith('/') || path.startsWith('//')) return null;
  if (/[\s\\%]/.test(path)) return null;
  // dot-2797: 1 dấu '/' cuối do quản trị nhập (vd
  // '/to-chuc/nguoi-dung/') là cùng đích Next đã biết — legacy MVC
  // '/' cuối đã được resolver chuẩn hóa từ trước, href Next thì bị
  // loại + đếm unmapped làm mục đã cấp biến mất. Chỉ bỏ đúng 1 dấu
  // '/' cuối rồi vẫn phải khớp KNOWN, route lạ vẫn fail-closed.
  const normalized =
    path.length > 1 && path.endsWith('/') && !path.endsWith('//')
      ? path.slice(0, -1)
      : path;
  if (KNOWN.has(normalized)) return normalized;
  const legacy = resolveLegacyRedirect(path, 'GET');
  if (legacy && KNOWN.has(legacy)) return legacy;
  return null;
}

interface RawNode {
  id: string;
  name: string;
  urlAddress: unknown;
  children: RawNode[];
}

function parseNode(
  value: unknown,
  depth: number,
  counter: { n: number; ids: Set<string> },
): RawNode | null {
  if (depth > MAX_DEPTH) return null;
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== 'string' || v.id.trim() === '') return null;
  if (typeof v.name !== 'string' || v.name.trim() === '') return null;
  counter.n += 1;
  if (counter.n > MAX_NODES) return null;
  // dot-2803: trùng id (key React/active mơ hồ) -> hỏng toàn payload.
  if (counter.ids.has(v.id)) return null;
  counter.ids.add(v.id);
  const rawChildren = v.ChildNodes ?? [];
  if (!Array.isArray(rawChildren)) return null;
  const children: RawNode[] = [];
  for (const child of rawChildren) {
    const parsed = parseNode(child, depth + 1, counter);
    if (!parsed) return null;
    children.push(parsed);
  }
  return { id: v.id, name: v.name, urlAddress: v.urlAddress ?? null, children };
}

function toItems(
  nodes: RawNode[],
  state: { unmappedCount: number },
): DynamicMenuItem[] {
  const items: DynamicMenuItem[] = [];
  const seenHrefs = new Set<string>();
  for (const node of nodes) {
    const href = resolveMenuHref(node.urlAddress);
    const children = toItems(node.children, state);
    const hasUrl =
      typeof node.urlAddress === 'string' && node.urlAddress.trim() !== '';
    if (hasUrl && !href) state.unmappedCount += 1;
    // Lá không map được / nhóm rỗng sau tỉa: không hiển thị.
    if (!href && children.length === 0) continue;
    // Trùng đích cùng cấp (Index/Form): giữ mục đầu theo thứ tự px.
    if (href && children.length === 0) {
      if (seenHrefs.has(href)) continue;
      seenHrefs.add(href);
    }
    // dot-3040: nhãn hiển thị có dấu từ Sys_Module.Name không dấu;
    // id/href giữ nguyên (xem displayMenuLabel).
    items.push({
      id: node.id,
      label: displayMenuLabel(node.name, href),
      href,
      children,
    });
  }
  return items;
}

/**
 * Dựng trạng thái menu từ cây authorizeMenu (unknown JSON từ BFF).
 * Payload hỏng -> fallback tối thiểu; cây rỗng -> empty tối thiểu;
 * cây có node nhưng không node nào map được -> empty (đã cấp nhưng
 * chưa có đích Next chứng minh, không bịa link).
 */
export function buildDynamicMenu(
  authorizeMenu: unknown,
  orphanCount = 0,
): DynamicMenuState {
  if (!isValidOrphanCount(orphanCount)) return fallbackState();
  if (!Array.isArray(authorizeMenu)) return fallbackState();
  if (authorizeMenu.length === 0) return emptyState(0, orphanCount);
  const counter = { n: 0, ids: new Set<string>() };
  const roots: RawNode[] = [];
  for (const value of authorizeMenu) {
    const parsed = parseNode(value, 1, counter);
    if (!parsed) return fallbackState();
    roots.push(parsed);
  }
  const state = { unmappedCount: 0 };
  const items = toItems(roots, state);
  if (items.length === 0) return emptyState(state.unmappedCount, orphanCount);
  const hidden = state.unmappedCount + orphanCount;
  return {
    kind: 'authorized',
    items,
    unmappedCount: state.unmappedCount,
    orphanCount,
    message: hidden > 0 ? menuHiddenMessage(hidden, false) : null,
  };
}

/**
 * Cây từ data phẳng (root authorizeMenu=null): parentId -> ChildNodes.
 * dot-2820: đếm orphan (cha thiếu/rỗng/hỏng kiểu, tự cha, vòng cha)
 * như buildAuthorizeMenu BFF thay vì loại lặng — caller hiện cảnh
 * báo/empty-ẩn tường minh. Dòng hỏng danh tính -> null (fallback).
 */
function treeFromFlatRows(
  data: unknown,
): { tree: unknown[]; orphanCount: number } | null {
  if (!Array.isArray(data) || data.length === 0) return null;
  if (data.length > MAX_NODES) return null;
  const byId = new Map<string, Record<string, unknown>>();
  for (const row of data) {
    if (!row || typeof row !== 'object') return null;
    const r = row as Record<string, unknown>;
    if (typeof r.id !== 'string' || typeof r.name !== 'string') return null;
    // dot-2803: trùng id không ghi đè lặng (nhãn/đích node sau thắng).
    if (byId.has(r.id)) return null;
    byId.set(r.id, { ...r, ChildNodes: [] });
  }
  const roots: Record<string, unknown>[] = [];
  for (const node of byId.values()) {
    const parentId = node.parentId;
    if (typeof parentId === 'string' && byId.has(parentId)) {
      (byId.get(parentId)?.ChildNodes as unknown[]).push(node);
    } else if (parentId == null) {
      roots.push(node);
    }
    // Orphan: loại như buildAuthorizeMenu gốc (không chạm được gốc),
    // đếm ở dưới thay vì nuốt lặng (dot-2820).
  }
  // Duyệt lặp, không đệ quy: chuỗi cha phẳng sâu bất thường phải
  // về fallback ở trần MAX_DEPTH của parseNode, không tràn stack
  // tại bước đếm orphan này.
  const reached = new Set<string>();
  const stack: Record<string, unknown>[] = [...roots];
  while (stack.length > 0) {
    const node = stack.pop() as Record<string, unknown>;
    const id = node.id as string;
    if (reached.has(id)) continue;
    reached.add(id);
    stack.push(...(node.ChildNodes as Record<string, unknown>[]));
  }
  return { tree: roots, orphanCount: byId.size - reached.size };
}

/**
 * Parse body JSON của GET /api/menu thành trạng thái hiển thị.
 * dot-2803: payload phải echo đúng userCode phiên đang hiển thị —
 * cookie đổi giữa chừng (tab khác đăng nhập tài khoản khác) làm BFF
 * trả menu người khác thì loại về fallback tối thiểu, không hiện
 * menu không thuộc phiên. Thiếu echo cũng loại: không đoán danh
 * tính. dot-2809: caller đã truyền expected (DynamicMenuNav luôn
 * truyền userCode Shell) mà rỗng/trắng cũng loại — danh tính rỗng
 * từng tắt kiểm tra và hiện menu của bất kỳ cookie nào đang giữ.
 * Chỉ caller thuần dữ liệu không truyền expected mới bỏ qua echo.
 */
export function parseMenuResponse(
  body: unknown,
  expectedUserCode?: string,
): DynamicMenuState {
  if (!body || typeof body !== 'object') return fallbackState();
  const b = body as Record<string, unknown>;
  if (b.ok !== true) return fallbackState();
  if (
    expectedUserCode !== undefined &&
    (expectedUserCode.trim() === '' || b.userCode !== expectedUserCode)
  ) {
    return fallbackState();
  }
  // dot-2820: orphanCount BFF (dot-2516) nay được tiêu thụ để cảnh
  // báo mục cấp bị ẩn; vắng mặt = 0 (caller thuần dữ liệu cũ), có
  // mặt mà hỏng kiểu/trần -> fallback fail-closed như identity echo.
  const orphanCount = b.orphanCount === undefined ? 0 : b.orphanCount;
  if (!isValidOrphanCount(orphanCount)) return fallbackState();
  if (b.authorizeMenu === null) {
    // Root như gốc .NET: chỉ dựng từ data đã cấp, thiếu -> fallback.
    // dot-2815: data=[] tường minh là rỗng thật (SUCCESS null->[]
    // dot-2188), không phải lỗi tải — empty tối thiểu; data
    // thiếu/hỏng vẫn fallback, không đoán rỗng.
    if (Array.isArray(b.data) && b.data.length === 0) {
      return emptyState(0, orphanCount);
    }
    const flat = treeFromFlatRows(b.data);
    // Orphan root tự đếm từ data phẳng (cùng dữ liệu BFF đếm) nên
    // không cộng orphanCount payload, tránh đếm đôi.
    return flat ? buildDynamicMenu(flat.tree, flat.orphanCount) : fallbackState();
  }
  return buildDynamicMenu(b.authorizeMenu, orphanCount);
}

/**
 * dot-2784 review142 slice3: trần chờ /api/menu. Bị chặn kiểu treo
 * (proxy/firewall không trả lời) mà không timeout thì nav kẹt trạng
 * thái tải vô hạn; quá trần -> fallback tối thiểu tường minh.
 */
export const MENU_FETCH_TIMEOUT_MS = 8000;

/**
 * Lấy menu động từ BFF. Mọi lỗi (mạng, HTTP != 200, JSON hỏng,
 * timeout, redirect) đều về fallback tối thiểu — không throw ra
 * Shell, không full menu. `cache: 'no-store'` + `redirect: 'error'`:
 * không dùng menu cache của phiên/tài khoản trước khi /api/menu bị
 * chặn, không theo redirect sang trang login rồi parse HTML.
 */
export async function fetchDynamicMenu(
  fetchFn: typeof fetch = fetch,
  options?: { timeoutMs?: number; expectedUserCode?: string },
): Promise<DynamicMenuState> {
  const timeoutMs = options?.timeoutMs ?? MENU_FETCH_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn('/api/menu', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      signal: controller.signal,
      headers: { accept: 'application/json' },
    });
    if (!res.ok) return fallbackState();
    return parseMenuResponse(await res.json(), options?.expectedUserCode);
  } catch {
    return fallbackState();
  } finally {
    clearTimeout(timer);
  }
}

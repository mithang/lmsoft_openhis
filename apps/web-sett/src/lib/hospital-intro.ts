/**
 * Trang giới thiệu bệnh viện — nội dung tĩnh, tính năng #48
 * (nghiên cứu đợt 5 §3 #48; RESEARCH-FEATURES-5-2026-12-12.md §3 #48).
 *
 * Trang NỘI BỘ (requireOperator, theo mẫu #16 /huong-dan và #32
 * /thong-bao) — chỉ nhân viên đăng nhập mới xem. Mẫu theo
 * hospital-notices.ts (#32) + patient-guide.ts (#16): nội dung tĩnh
 * trong file, field chờ bệnh viện điền hiển thị rõ
 * "Chưa có thông tin — chờ bệnh viện cung cấp".
 *
 * NGUỒN NỘI DUNG:
 * - Trang này là KHUNG HIỂN THỊ + nội dung chung. Nội dung riêng của
 *   bệnh viện (tên các khoa, giờ làm việc, địa chỉ, SĐT, sơ đồ đến viện)
 *   do bệnh viện cung cấp và duyệt — chưa có nội dung thật nào ở đây.
 * - Nội dung chung trong trang chỉ nói những gì đã biết chắc từ dữ liệu
 *   thật: bệnh viện khám chữa bệnh ngoại trú và nội trú (đăng ký chờ khám
 *   + bệnh nhân nội trú đã có dữ liệu thật qua Sett.API), portal này là
 *   cổng kế toán viện phí của bệnh viện. KHÔNG ghi tên bệnh viện, tên khoa,
 *   giờ, địa chỉ, SĐT hay tuyến đường cụ thể nào.
 *
 * File này KHÔNG chứa tên bệnh viện, tên khoa, giờ làm việc, địa chỉ,
 * số điện thoại hay tuyến đường thật nào (unit test khóa điều này:
 * không tel:, không HH:MM, không 1900/1800).
 *
 * Giới hạn thật: KHÔNG có CMS/quản trị nội dung (đăng nội dung mới =
 * sửa file này + deploy lại); nội dung tĩnh có thể lỗi thời nếu bệnh
 * viện đổi thông tin mà chưa cập nhật trang này (ghi ngày cập nhật +
 * phiên bản). Trang này trùng nhiều với #16 (hướng dẫn) + #32 (thông
 * báo) — khi bệnh viện đã có nội dung thật để điền thì trang này mới
 * có giá trị đầy đủ.
 */

export const INTRO_UPDATED = '12/12/2026';
export const INTRO_VERSION = '1.0';

/** Nhãn gắn trên trang — nội dung riêng của bệnh viện chưa được cung cấp. */
export const INTRO_SAMPLE_BADGE = 'NỘI DUNG MẪU — chờ bệnh viện duyệt';

/**
 * Field chờ bệnh viện điền — KHÔNG có giá trị thật nào ở đây, chỉ có nhãn +
 * mô tả loại thông tin cần. Giao diện render mỗi field này kèm dòng
 * "Chưa có thông tin — chờ bệnh viện cung cấp". Theo đúng mẫu
 * NOTICES_PENDING_FIELDS của #32 (src/lib/hospital-notices.ts) và
 * PENDING_FIELDS của #16 (src/lib/patient-guide.ts).
 */
export interface IntroPendingField {
  id: string;
  label: string;
  needed: string;
}

export const INTRO_PENDING_FIELDS: IntroPendingField[] = [
  {
    id: 'danh-sach-khoa',
    label: 'Danh sách các khoa',
    needed: 'Tên các khoa khám/chữa bệnh của bệnh viện và chức năng từng khoa.',
  },
  {
    id: 'gio-lam-viec',
    label: 'Giờ làm việc (giờ khám / giờ thăm bệnh)',
    needed: 'Giờ khám ngoại trú và giờ thăm bệnh các ngày trong tuần và cuối tuần.',
  },
  {
    id: 'dia-chi',
    label: 'Địa chỉ bệnh viện',
    needed: 'Địa chỉ đầy đủ của bệnh viện (số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố).',
  },
  {
    id: 'sdt-lien-he',
    label: 'Số điện thoại liên hệ',
    needed: 'Số điện thoại liên hệ chung của bệnh viện (lễ tân / tổng đài) để bệnh nhân hỏi thông tin.',
  },
  {
    id: 'so-do-den-vien',
    label: 'Sơ đồ đến viện',
    needed: 'Hướng dẫn đường đến bệnh viện (các tuyến xe, điểm đỗ xe, cổng vào) hoặc liên kết bản đồ do bệnh viện cung cấp.',
  },
];

export function introPendingField(id: string): IntroPendingField | undefined {
  return INTRO_PENDING_FIELDS.find((f) => f.id === id);
}

export const INTRO_LIMITS: string[] = [
  'Nội dung riêng của bệnh viện (tên các khoa, giờ làm việc, địa chỉ, số điện thoại, sơ đồ đến viện) do bệnh viện cung cấp và duyệt — trang này chỉ là khung hiển thị, chưa có nội dung thật nào.',
  'Chưa có hệ thống quản trị nội dung (CMS): đăng nội dung mới hoặc sửa nội dung là sửa file nội dung trong repo rồi deploy lại — bệnh viện muốn tự cập nhật mà không qua dev thì cần quyết quy trình vận hành riêng.',
  'Trang này trùng nhiều với trang hướng dẫn bệnh nhân (#16) và bảng tin bệnh viện (#32) — khi bệnh viện đã có nội dung thật để điền thì trang này mới có giá trị đầy đủ.',
  'Nội dung tĩnh có thể lỗi thời nếu bệnh viện đổi thông tin mà chưa cập nhật trang này — xem ngày cập nhật và phiên bản bên dưới.',
];

/** Link nội bộ dùng trong trang — unit test kiểm tra mọi href trỏ tới route có thật. */
export const INTRO_INTERNAL_LINKS: string[] = ['/huong-dan', '/thong-bao', '/gioi-thieu'];

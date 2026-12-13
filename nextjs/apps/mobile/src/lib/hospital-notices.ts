/**
 * Bảng tin / thông báo bệnh viện — nội dung tĩnh, tính năng #57
 * (nghiên cứu đợt 6 §3 #57; bản mobile của #32 trên web).
 *
 * COPY từ `apps/web-sett/src/lib/hospital-notices.ts` (#32) — cùng 2 tin
 * mẫu, cùng SAMPLE_BADGE / NOTICES_UPDATED / NOTICES_VERSION /
 * NOTICES_LIMITS / NOTICES_PENDING_FIELDS. KHÔNG gọi chéo BFF web-sett,
 * không endpoint mới, không mock data production.
 *
 * KHÁC BIỆT SO VỚI BẢN WEB (ghi rõ để không ai "sửa cho giống web"):
 * - `guideHref: '/huong-dan'` và NOTICES_INTERNAL_LINKS là route WEB, KHÔNG
 *   tồn tại trên app mobile — tab Thông báo chỉ hiện `guideLabel` dạng TEXT
 *   THƯỜNG, không render link/nút bấm nào. Vì vậy bản mobile KHÔNG copy
 *   NOTICES_INTERNAL_LINKS (unit test web kiểm tra href trỏ tới route có
 *   thật — trên mobile các route đó không có).
 * - `guideHref` vẫn giữ trong dữ liệu (để 2 tin mẫu giống hệt bản web) nhưng
 *   tab mobile KHÔNG được dùng nó làm href.
 *
 * NGUỒN NỘI DUNG (như bản web):
 * - Tab này là KHUNG HIỂN THỊ + 2 thông báo mẫu. Nội dung thật do bệnh
 *   viện cung cấp và duyệt — chưa có nội dung thật nào ở đây.
 * - Tin mẫu (a) lịch nghỉ lễ: chỉ nói chung "lịch nghỉ lễ", KHÔNG ghi ngày
 *   lễ thật cụ thể nào, KHÔNG ghi giờ đóng/mở khoa hay số liên hệ.
 * - Tin mẫu (b) ra mắt cổng tra cứu mới: hướng dẫn liên quan là #16 web.
 *
 * File này KHÔNG chứa số điện thoại, giờ làm việc, giờ đóng/mở khoa hay
 * ngày lễ thật nào (unit test khóa điều này: không tel:, không HH:MM,
 * không 1900/1800). Ngày đăng ghi rõ là ngày ví dụ.
 *
 * Giới hạn thật: KHÔNG có CMS/quản trị tin (đăng tin mới = sửa file này +
 * deploy lại); KHÔNG gửi email/SMS/push khi có tin mới; nội dung tĩnh có
 * thể lỗi thời nếu bệnh viện đổi thông báo mà chưa cập nhật (ghi ngày cập
 * nhật + phiên bản).
 */

export const NOTICES_UPDATED = '12/12/2026';
export const NOTICES_VERSION = '1.0';

/** Nhãn gắn trên MỌI thông báo mẫu — chưa phải thông báo chính thức. */
export const SAMPLE_BADGE = 'NỘI DUNG MẪU — chờ bệnh viện duyệt';

export interface HospitalNotice {
  id: string;
  title: string;
  /** Ngày đăng — LUÔN ghi rõ là ngày ví dụ, vd "Ngày đăng (ví dụ): 12/12/2026". */
  dateLabel: string;
  /** Phân loại tin: 'Giờ làm việc' | 'Quy định' (nhóm hiển thị trên trang). */
  category: string;
  /** Nguồn tin — ghi trung thực: nội dung mẫu, nguồn thật do bệnh viện cung cấp sau. */
  source: string;
  /** Phạm vi áp dụng — ghi rõ là mẫu (toàn bệnh viện) cho tới khi bệnh viện duyệt nội dung thật. */
  scope: string;
  summary: string;
  /**
   * Link tới trang hướng dẫn liên quan (#16) khi phù hợp — ROUTE WEB, chỉ
   * có ý nghĩa trên web-sett. Tab mobile KHÔNG render thành link, chỉ hiện
   * `guideLabel` dạng text thường.
   */
  guideHref: string | null;
  guideLabel: string | null;
}

/**
 * TỐI ĐA 2 thông báo mẫu. Mỗi tin đều ghi rõ là mẫu (xem SAMPLE_BADGE khi
 * render) và ngày đăng là ngày ví dụ — không ngày/giờ/số điện thoại thật.
 */
export const HOSPITAL_NOTICES: HospitalNotice[] = [
  {
    id: 'lich-nghi-le',
    title: 'Lịch nghỉ lễ — thông báo mẫu',
    dateLabel: 'Ngày đăng (ví dụ): 12/12/2026',
    category: 'Giờ làm việc',
    source: 'Nội dung mẫu — chờ bệnh viện duyệt',
    scope: 'Phạm vi áp dụng (mẫu): toàn bệnh viện',
    summary:
      'Đây là nội dung mẫu về lịch nghỉ lễ của bệnh viện. Khi bệnh viện công bố lịch nghỉ lễ chính thức, thông báo này sẽ được thay bằng nội dung thật: lịch nghỉ của từng khoa, khoa nào vẫn trực khám và cách đăng ký khám trong dịp lễ. Chưa có lịch nghỉ thật nào trong tin mẫu này — bệnh nhân không nên căn cứ vào tin mẫu để sắp xếp lịch đến khám.',
    guideHref: '/huong-dan',
    guideLabel: 'Hướng dẫn bệnh nhân — giấy tờ mang theo và quy trình khám',
  },
  {
    id: 'cong-tra-cuu-moi',
    title: 'Ra mắt cổng tra cứu mới — thông báo mẫu',
    dateLabel: 'Ngày đăng (ví dụ): 05/12/2026',
    category: 'Quy định',
    source: 'Nội dung mẫu — chờ bệnh viện duyệt',
    scope: 'Phạm vi áp dụng (mẫu): toàn bệnh viện',
    summary:
      'Đây là nội dung mẫu về việc bệnh viện ra mắt cổng tra cứu trực tuyến mới: bệnh nhân có thể tra cứu lịch khám, hàng đợi khám và hướng dẫn khám bệnh trên portal này trước khi đến viện. Nội dung chi tiết về cách dùng từng trang tra cứu xem tại trang hướng dẫn bệnh nhân.',
    guideHref: '/huong-dan',
    guideLabel: 'Hướng dẫn bệnh nhân — cách dùng cổng tra cứu',
  },
];

/** 3 tin mới nhất — dashboard #46 hiện tối đa 3 tin (hiện chỉ có 2 tin mẫu nên trả 2). */
export function latestNotices(count = 2): HospitalNotice[] {
  return HOSPITAL_NOTICES.slice(0, count);
}

/**
 * Field chờ bệnh viện điền — KHÔNG có giá trị thật nào ở đây, chỉ có nhãn +
 * mô tả loại thông tin cần. Giao diện render mỗi field này kèm dòng
 * "Chưa có thông tin — chờ bệnh viện cung cấp". Theo đúng mẫu
 * HANDBOOK_PENDING_FIELDS của #29 (src/lib/staff-handbook.ts).
 */
export interface NoticePendingField {
  id: string;
  label: string;
  needed: string;
}

export const NOTICES_PENDING_FIELDS: NoticePendingField[] = [
  {
    id: 'gio-lam-viec',
    label: 'Giờ làm việc (giờ khám / giờ thăm bệnh)',
    needed: 'Giờ khám ngoại trú và giờ thăm bệnh các ngày trong tuần và cuối tuần.',
  },
  {
    id: 'sdt-lien-he',
    label: 'Số điện thoại liên hệ',
    needed: 'Số điện thoại liên hệ chung của bệnh viện (lễ tân / tổng đài) để bệnh nhân hỏi thông tin.',
  },
  {
    id: 'dia-chi',
    label: 'Địa chỉ bệnh viện',
    needed: 'Địa chỉ đầy đủ của bệnh viện (số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố).',
  },
  {
    id: 'nguoi-lien-he',
    label: 'Người liên hệ (leo thang)',
    needed: 'Họ tên, chức danh và số liên hệ của đầu mối leo thang khi có tình huống cần bệnh viện quyết.',
  },
];

export function pendingField(id: string): NoticePendingField | undefined {
  return NOTICES_PENDING_FIELDS.find((f) => f.id === id);
}

export const NOTICES_LIMITS: string[] = [
  'Nội dung thông báo do bệnh viện cung cấp và duyệt — trang này chỉ là khung hiển thị, chưa có nội dung thật nào.',
  'Chưa có hệ thống quản trị tin (CMS): đăng tin mới hoặc sửa tin là sửa file nội dung trong repo rồi deploy lại — bệnh viện muốn tự đăng tin mà không qua dev thì cần quyết quy trình vận hành riêng.',
  'Không gửi email hay SMS khi có tin mới — bệnh nhân cần tự mở trang này để xem thông báo.',
  'Các tin trên trang đều ghi rõ "NỘI DUNG MẪU — chờ bệnh viện duyệt" — chưa phải thông báo chính thức của bệnh viện.',
  'Nội dung tĩnh có thể lỗi thời nếu bệnh viện đổi thông báo mà chưa cập nhật trang này — xem ngày cập nhật và phiên bản bên dưới.',
];

/**
 * Nạp danh sách tin từ nguồn tĩnh — để tab có đủ 3 trạng thái success /
 * empty / error như các tab dữ liệu thật, dù nguồn hiện tại luôn là file
 * tĩnh này. `source` chỉ phục vụ test: truyền [] → empty, truyền null →
 * error (dữ liệu tĩnh chưa có). Tab production luôn gọi không tham số.
 */
export type NoticesLoadResult =
  | { status: 'success'; notices: HospitalNotice[] }
  | { status: 'empty' }
  | { status: 'error'; message: string };

export function loadNotices(
  source: readonly HospitalNotice[] | null | undefined = HOSPITAL_NOTICES,
): NoticesLoadResult {
  if (source === null || source === undefined) {
    return {
      status: 'error',
      message: 'Không tải được danh sách thông báo — dữ liệu tĩnh chưa có.',
    };
  }
  if (source.length === 0) {
    return { status: 'empty' };
  }
  return { status: 'success', notices: [...source] };
}

/** Tóm tắt rút gọn cho thẻ tin trong danh sách — cắt ở ranh giới từ, thêm '…'. */
export function shortSummary(notice: HospitalNotice, maxLength = 120): string {
  const text = notice.summary.trim();
  if (text.length <= maxLength) {
    return text;
  }
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  const base = lastSpace > 40 ? cut.slice(0, lastSpace) : cut;
  return `${base}…`;
}

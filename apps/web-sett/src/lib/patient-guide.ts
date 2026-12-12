/**
 * Hướng dẫn bệnh nhân — nội dung tĩnh, tính năng #16
 * (nghiên cứu 2026-12-12 §3 #16; RESEARCH-FEATURES-3-SCRATCH-WEB.md §#16).
 *
 * NỘI DUNG CHUNG CÓ NGUỒN (đã đối chiếu live 2026-12-12):
 * - Quy trình khám BHYT 7 bước + thẻ hợp lệ/không hợp lệ: Bệnh viện Bạc Hà
 *   (benhvienbacha.vn/kham-benh-bang-the-bao-hiem-y-te-nhu-the-nao/).
 * - Giấy tờ xuất trình khi khám BHYT theo NĐ 188/2025/NĐ-CP: BHXH Việt Nam
 *   (baohiemxahoi.gov.vn ... ItemID=26307).
 * - Mẫu trình bày tham khảo: Ohio State Wexner "Preparing for Your Visit",
 *   URMC "Preparing for Your Stay", McLaren Patient and Visitor Information.
 *
 * NỘI DUNG RIÊNG CỦA BỆNH VIỆN (giờ làm việc, giờ thăm từng khoa, số khách
 * tối đa, giờ yên tĩnh, số điện thoại, địa chỉ, quy trình riêng) TUYỆT ĐỐI
 * KHÔNG BỊA — nằm trong PENDING_FIELDS, giao diện hiển thị rõ
 * "Chưa có thông tin — chờ bệnh viện cung cấp". File này KHÔNG chứa số điện
 * thoại, giờ làm việc hay địa chỉ nào của bệnh viện (unit test khóa điều này).
 *
 * Giới hạn thật: nội dung tĩnh lỗi thời nếu bệnh viện đổi quy trình mà không
 * cập nhật (ghi ngày cập nhật + nguồn trên trang); KHÔNG tra cứu eligibility
 * BHYT của từng bệnh nhân; KHÔNG thay thế tư vấn y khoa.
 */

export const GUIDE_UPDATED = '12/12/2026';

export interface GuideSource {
  label: string;
  url: string;
}

export const GUIDE_SOURCES: GuideSource[] = [
  {
    label: 'BHXH Việt Nam — Lĩnh vực BHYT (Nghị định 188/2025/NĐ-CP)',
    url: 'https://baohiemxahoi.gov.vn/tintuc/Pages/linh-vuc-bao-hiem-y-te.aspx?CateID=169&ItemID=26307',
  },
  {
    label: 'Bệnh viện Bạc Hà — Khám bệnh bằng thẻ BHYT như thế nào? (quy trình 7 bước)',
    url: 'https://benhvienbacha.vn/kham-benh-bang-the-bao-hiem-y-te-nhu-the-nao/',
  },
];

export const GUIDE_PATTERN_SOURCES: string[] = [
  'Ohio State Wexner — Preparing for Your Visit (mẫu trình bày)',
  'URMC — Preparing for Your Stay (mẫu trình bày)',
  'McLaren — Patient and Visitor Information (mẫu trình bày)',
];

export interface GuideStep {
  title: string;
  detail: string;
}

/**
 * Quy trình khám BHYT 7 bước — theo Bệnh viện Bạc Hà (nguồn trên).
 * Đây là quy trình chung ở hầu hết bệnh viện có áp dụng thanh toán BHYT;
 * bệnh viện có thể có điểm khác — xem PENDING_FIELDS (quy trình riêng).
 */
export const BHYT_STEPS: GuideStep[] = [
  {
    title: 'Lấy số thứ tự tại quầy lễ tân',
    detail: 'Đến quầy lễ tân lấy số thứ tự khám.',
  },
  {
    title: 'Tiếp nhận khám BHYT',
    detail:
      'Chờ đến số thứ tự thì đến điểm tiếp nhận khám bệnh bằng BHYT, xuất trình thủ tục, thanh toán chi phí đồng chi trả, nhận số thứ tự để đến phòng khám.',
  },
  {
    title: 'Khám tại phòng khám chuyên khoa',
    detail: 'Đến phòng khám chuyên khoa theo số thứ tự đã được cấp, thăm khám bởi bác sĩ.',
  },
  {
    title: 'Thanh toán chi phí cần chi trả theo quyền lợi BHYT',
    detail: 'Thanh toán phần chi phí thuộc trách nhiệm của người bệnh theo quyền lợi BHYT.',
  },
  {
    title: 'Thực hiện xét nghiệm cận lâm sàng (nếu có chỉ định)',
    detail:
      'Đến khu vực thực hiện các xét nghiệm cận lâm sàng, lấy số thứ tự, thực hiện xét nghiệm, chờ lấy kết quả theo thời gian ghi trên giấy hẹn.',
  },
  {
    title: 'Quay lại phòng khám gặp lại bác sĩ',
    detail:
      'Bác sĩ xem các kết quả cận lâm sàng đã thực hiện, chẩn đoán, giải thích tình trạng sức khỏe và đưa ra chỉ định điều trị.',
  },
  {
    title: 'Lĩnh thuốc BHYT',
    detail:
      'Đến quầy lĩnh thuốc BHYT, lấy số thứ tự, đưa đơn thuốc, thanh toán chi phí thuốc đồng chi trả và chi phí thuốc ngoài danh mục bảo hiểm, nhận thuốc.',
  },
];

/** Giấy tờ mang theo khi đi khám — danh mục chung (nguồn: Bạc Hà + NĐ 188/2025). */
export const BEFORE_VISIT_DOCS: string[] = [
  'Căn cước / căn cước công dân (bản gốc).',
  'Thẻ BHYT bản điện tử hoặc bản giấy (nếu khám BHYT) — xem mục Bảo hiểm y tế bên dưới.',
  'Danh sách thuốc đang dùng (tên thuốc, liều dùng) và đơn thuốc cũ nếu có.',
  'Kết quả khám, xét nghiệm, chẩn đoán hình ảnh cũ liên quan đến bệnh đang khám.',
  'Giấy hẹn tái khám hoặc giấy chuyển tuyến (nếu có).',
  'Giấy tờ tùy thân có ảnh khác nếu thẻ BHYT chưa có ảnh hoặc chưa có mã số BHYT.',
];

export const INPATIENT_BRING: string[] = [
  'Đồ dùng cá nhân, quần áo thay, dép đi trong phòng bệnh.',
  'Đồ vệ sinh cá nhân (bàn chải, khăn mặt).',
  'Thuốc đang dùng kèm đơn thuốc / danh sách thuốc.',
  'Giấy tờ tùy thân và thẻ BHYT (bản điện tử hoặc bản giấy).',
];

export const INPATIENT_DONT_BRING: string[] = [
  'Tiền mặt nhiều, đồ có giá trị lớn, trang sức — bệnh viện không chịu trách nhiệm bảo quản đồ cá nhân có giá trị.',
  'Đồ dùng dễ cháy, nổ hoặc vật sắc nhọn không phục vụ điều trị.',
  'Đồ ăn, thức uống ngoài quy định của khoa (hỏi điều dưỡng trước khi mang vào).',
];

/**
 * Field chờ bệnh viện điền — KHÔNG có giá trị thật nào ở đây, chỉ có nhãn +
 * mô tả loại thông tin cần. Giao diện render mỗi field này kèm dòng
 * "Chưa có thông tin — chờ bệnh viện cung cấp".
 */
export interface PendingField {
  id: string;
  label: string;
  needed: string;
}

export const PENDING_FIELDS: PendingField[] = [
  {
    id: 'gio-lam-viec',
    label: 'Giờ làm việc của bệnh viện',
    needed: 'Giờ mở cửa / giờ khám ngoại trú các ngày trong tuần và cuối tuần.',
  },
  {
    id: 'den-som',
    label: 'Đến sớm bao lâu trước giờ hẹn',
    needed: 'Bệnh viện quy định bệnh nhân nên đến sớm bao nhiêu phút trước giờ khám.',
  },
  {
    id: 'gio-tham-benh',
    label: 'Giờ thăm bệnh theo khoa',
    needed: 'Khung giờ thăm bệnh của từng khoa / khu nội trú.',
  },
  {
    id: 'so-khach-toi-da',
    label: 'Số khách thăm tối đa mỗi bệnh nhân',
    needed: 'Số người được vào thăm cùng lúc cho một bệnh nhân.',
  },
  {
    id: 'gio-yen-tinh',
    label: 'Giờ yên tĩnh',
    needed: 'Khung giờ yên tĩnh trong ngày mà người nhà cần giữ im lặng.',
  },
  {
    id: 'tre-em-tham-benh',
    label: 'Quy định trẻ em vào thăm bệnh',
    needed: 'Trẻ em có được vào khu nội trú thăm bệnh không, độ tuổi tối thiểu nếu có.',
  },
  {
    id: 'sdt-tung-khoa',
    label: 'Số điện thoại liên hệ từng khoa',
    needed: 'Số điện thoại của từng khoa / phòng (lễ tân, cấp cứu, các khoa lâm sàng).',
  },
  {
    id: 'dia-chi',
    label: 'Địa chỉ bệnh viện',
    needed: 'Địa chỉ đầy đủ của bệnh viện và hướng dẫn đường đi.',
  },
  {
    id: 'quy-trinh-rieng',
    label: 'Quy trình riêng của bệnh viện',
    needed: 'Điểm khác của quy trình bệnh viện so với quy trình BHYT 7 bước chung (nếu có).',
  },
];

export function pendingField(id: string): PendingField | undefined {
  return PENDING_FIELDS.find((f) => f.id === id);
}

/** Giấy tờ xuất trình khi khám BHYT — theo NĐ 188/2025/NĐ-CP (nguồn BHXH). */
export const BHYT_DOCS: string[] = [
  'Căn cước hoặc căn cước công dân, hoặc tài khoản định danh điện tử (VNeID) mức độ 2 đã tích hợp thông tin về thẻ BHYT.',
  'Thẻ BHYT bản điện tử hoặc bản giấy.',
  'Trường hợp hệ thống chưa tra cứu được thông tin về thẻ BHYT: xuất trình thẻ BHYT bản giấy. Nếu thẻ BHYT chưa có ảnh hoặc mã số BHYT: xuất trình thêm giấy tờ chứng minh nhân thân (căn cước, giấy chứng nhận căn cước, hộ chiếu, VNeID mức độ 2, ứng dụng VssID, hoặc giấy tờ khác do cơ quan có thẩm quyền cấp, hoặc giấy xác nhận của công an cấp xã).',
];

/** Trường hợp đặc biệt khi khám BHYT — theo NĐ 188/2025/NĐ-CP (nguồn BHXH). */
export const BHYT_SPECIAL_CASES: { title: string; detail: string }[] = [
  {
    title: 'Trẻ em dưới 6 tuổi',
    detail:
      'Chỉ xuất trình thẻ BHYT bản giấy hoặc bản điện tử, hoặc mã số BHYT. Trường hợp chưa được cấp thẻ BHYT thì xuất trình giấy chứng sinh bản gốc hoặc bản chụp.',
  },
  {
    title: 'Đang chờ cấp, cấp lại hoặc thay đổi thông tin thẻ BHYT',
    detail:
      'Xuất trình giấy tiếp nhận hồ sơ và hẹn trả kết quả cấp, cấp lại, đổi thẻ BHYT; thông tin về thẻ BHYT do cơ quan BHXH hoặc tổ chức, cá nhân được ủy quyền cấp; và một loại giấy tờ chứng minh nhân thân theo quy định.',
  },
  {
    title: 'Cấp cứu',
    detail:
      'Xuất trình các giấy tờ theo quy định trước khi kết thúc đợt điều trị.',
  },
  {
    title: 'Xuất trình thông tin thẻ muộn',
    detail:
      'Được quỹ BHYT thanh toán chi phí khám, chữa bệnh trong phạm vi quyền lợi và mức hưởng kể từ thời điểm xuất trình thông tin thẻ BHYT, trừ trường hợp cấp cứu.',
  },
  {
    title: 'Thẻ BHYT điện tử không xuất trình được do lỗi liên kết VNeID mức độ 2 / VssID hoặc lỗi kết nối',
    detail:
      'Cung cấp mã số thẻ BHYT để cơ sở khám, chữa bệnh tra cứu trên Cổng tiếp nhận dữ liệu của BHXH Việt Nam. Nếu cổng không tra cứu được, cơ sở ghi nhận mã số thẻ, tiếp nhận khám, chữa bệnh và phối hợp với cơ quan BHXH tra cứu lại.',
  },
];

/** Thẻ BHYT được xem là không hợp lệ — theo Bệnh viện Bạc Hà (nguồn trên). */
export const BHYT_INVALID_CASES: string[] = [
  'Hết thời hạn sử dụng.',
  'Thẻ bị tẩy xóa, sửa chữa.',
  'Chủ thẻ không tiếp tục tham gia BHYT nữa.',
];

export const GUIDE_LIMITS: string[] = [
  'Trang này không tra cứu được mức hưởng hay tình trạng thẻ BHYT của từng bệnh nhân — để biết quyền lợi của mình, xuất trình giấy tờ tại quầy tiếp nhận BHYT của bệnh viện.',
  'Nội dung hướng dẫn chung không thay thế tư vấn y khoa — mọi quyết định điều trị do bác sĩ khám trực tiếp quyết định.',
  'Nội dung tĩnh có thể lỗi thời nếu bệnh viện đổi quy trình mà chưa cập nhật trang này — xem ngày cập nhật bên dưới.',
];

export const GUIDE_FAQ: { q: string; a: string }[] = [  {
    q: 'Thẻ BHYT của tôi hết hạn thì có khám được BHYT không?',
    a: 'Không — thẻ BHYT hết thời hạn sử dụng được xem là không hợp lệ. Liên hệ cơ quan BHXH nơi tham gia để gia hạn / cấp lại thẻ trước khi khám, hoặc khám dịch vụ theo giá bệnh viện.',
  },
  {
    q: 'Khám trái tuyến có được hưởng BHYT không?',
    a: 'Tùy trường hợp và tuyến khám — mức hưởng theo quy định hiện hành. Hỏi quầy tiếp nhận BHYT của bệnh viện để biết mức áp dụng cho trường hợp của bạn; mang đủ giấy tờ để được hướng dẫn đúng.',
  },
  {
    q: 'Tôi quên mang thẻ BHYT thì sao?',
    a: 'Nếu đã tích hợp BHYT vào VNeID mức độ 2, xuất trình VNeID thay cho thẻ. Nếu không, cung cấp mã số thẻ BHYT để bệnh viện tra cứu trên Cổng tiếp nhận dữ liệu của BHXH Việt Nam (theo NĐ 188/2025/NĐ-CP).',
  },
  {
    q: 'Trẻ dưới 6 tuổi đi khám cần giấy tờ gì?',
    a: 'Chỉ cần thẻ BHYT bản giấy hoặc bản điện tử, hoặc mã số BHYT. Nếu chưa được cấp thẻ BHYT thì mang giấy chứng sinh bản gốc hoặc bản chụp.',
  },
];

/**
 * Hướng dẫn trợ năng — tính năng #24 (Sett dot-18).
 * Nguồn pattern: S8 (WCAG 2.1 AA + Axe + chuyên gia), S9 (lớp trợ năng 100%
 * client-side: aria-label, tương phản cao, trượt cỡ chữ, điều hướng bàn phím),
 * S10 (hướng dẫn BN: phóng to chữ, dark mode, screen reader).
 * Nội dung là hướng dẫn dùng tính năng có sẵn trong portal này — không bịa
 * tính năng chưa có (giọng đọc TTS tiếng Việt là mở rộng của #23, xem giới
 * hạn bên dưới).
 */
export interface A11yGuideStep {
  title: string;
  detail: string;
}

export const A11Y_GUIDE_STEPS: A11yGuideStep[] = [
  {
    title: 'Phóng to chữ',
    detail:
      'Ở đầu mỗi trang có mục “Trợ năng”: bấm 125% hoặc 150% để chữ toàn trang to lên (bấm 100% để về mặc định). Ngoài ra có thể phóng to bằng trình duyệt: giữ phím Ctrl và bấm dấu + (thu nhỏ: Ctrl và dấu −, về mặc định: Ctrl + 0).',
  },
  {
    title: 'Bật chế độ tối / tương phản cao',
    detail:
      'Trong mục “Trợ năng” ở đầu trang: bấm “Chế độ tối” để nền chuyển tối, dịu mắt khi dùng ban đêm; bấm “Tương phản cao” để chữ đen trên nền trắng, viền đậm, dễ đọc hơn. Bật cả hai cùng lúc vẫn dùng được (tương phản cao được ưu tiên). Bấm lại để tắt.',
  },
  {
    title: 'Dùng screen reader (đọc màn hình)',
    detail:
      'Portal tương thích với NVDA (miễn phí, trên Windows) và VoiceOver (có sẵn trên macOS / iPhone). Mọi nút bấm đều có nhãn đọc được, mọi ô nhập đều có nhãn, bảng dữ liệu có tiêu đề cột, thông báo lỗi và trạng thái tải / rỗng đều được đọc to. Mở screen reader rồi dùng phím Tab để đi qua từng mục.',
  },
  {
    title: 'Điều hướng bằng bàn phím (không dùng chuột)',
    detail:
      'Bấm Tab để đi tới mục tiếp theo, Shift + Tab để quay lại, Enter để mở liên kết / bấm nút, phím cách để chọn ô đánh dấu. Viền focus luôn hiện rõ quanh mục đang chọn. Link “Bỏ qua điều hướng — tới nội dung chính” ở đầu trang giúp nhảy thẳng qua menu dài 49 mục.',
  },
  {
    title: 'Lựa chọn được lưu trên máy này',
    detail:
      'Cỡ chữ, tương phản cao và chế độ tối đã chọn được lưu trên trình duyệt của máy này và tự áp lại khi mở portal lần sau — không cần tài khoản, không cần đăng nhập lại để giữ lựa chọn. Bấm “Đặt lại mặc định” trong mục “Trợ năng” để về mặc định.',
  },
];

/** Giới hạn thật của trợ năng trong vòng này — ghi rõ, không giấu. */
export const A11Y_LIMITS: string[] = [
  'Chỉ trợ năng ở tầng giao diện portal Next.js mới này — không sửa được trợ năng của 11 portal .NET cũ (MVC), vì đó là code và giao diện khác.',
  'Mức AA đầy đủ theo WCAG 2.1 cần kiểm thử bằng screen reader thật (NVDA / VoiceOver) và người dùng thật, không chỉ chạy công cụ tự động Axe — Axe chỉ bắt được lỗi kỹ thuật, không bắt được trải nghiệm đọc thật.',
  'Giọng đọc tiếng Việt (đọc to nội dung tra cứu / gọi số) là mở rộng của tính năng gọi số #23, KHÔNG có trong vòng này — portal hiện chưa đọc to nội dung.',
  'Chế độ tương phản cao và chế độ tối chỉ đổi màu giao diện portal mới; tài liệu tải về / bản in giữ nguyên màu gốc.',
];

/**
 * Sổ tay nhân viên — nội dung tĩnh, tính năng #29
 * (nghiên cứu 2026-12-12 §3 #29; RESEARCH-FEATURES-4-2026-12-12.md §3 #29).
 *
 * Mẫu theo patient-guide.ts (#16): nội dung chung + PENDING_FIELDS cho
 * nội dung riêng của bệnh viện, giao diện hiển thị rõ
 * "Chưa có thông tin — chờ bệnh viện cung cấp".
 *
 * NGUỒN NỘI DUNG:
 * - Quy trình đăng ký khám 7 bước ở quầy: khung vận hành chung (tiếp nhận →
 *   kiểm tra giấy tờ/2 định danh → tra cứu → đăng ký → thu phí → phát số →
 *   hướng dẫn). Đây là KHUNG CHUNG, chưa phải quy trình riêng của bệnh viện —
 *   xem PENDING_FIELDS (quy-trinh-rieng). KHÔNG bịa thêm một bộ 7 bước khác
 *   mâu thuẫn với quy trình BHYT 7 bước đã có trong patient-guide.ts
 *   (BHYT_STEPS, nguồn Bệnh viện Bạc Hà) — mục 1 link tới
 *   /huong-dan#truoc-khi-kham để đọc quy trình BHYT đầy đủ.
 * - Bảng mã trạng thái: CHỈ các mã ĐÃ THẤY trong dữ liệu thật đã probe qua
 *   8 endpoint Sett.API + 3 endpoint BaseAPI (demo: 1 ca chờ khám
 *   mzh 2410120860003, 1 BN nội trú zyh 01000, 4 lần khám ngoại trú).
 *   Mã chưa gặp ghi "chưa có ví dụ" — KHÔNG bịa ý nghĩa mã chưa thấy.
 *   Giá trị thô giữ nguyên, KHÔNG tự dịch chữ Trung (ghi rõ chưa dịch).
 * - Quy tắc 2 định danh + khóa màn hình: nội dung chung (pattern sổ tay
 *   ngày đầu ở quầy lễ tân Epic: Prelude → Cadence, 2 định danh, khóa màn
 *   hình, PHI tối thiểu — xem RESEARCH-FEATURES-4-SCRATCH-WEB.md S18–S20).
 * - Cách dùng từng trang: mô tả đúng tính năng đã có (#3, #8, #18),
 *   không bịa tính năng.
 *
 * File này KHÔNG chứa số điện thoại, giờ làm việc hay quy trình riêng nào
 * của bệnh viện (unit test khóa điều này).
 *
 * Giới hạn thật: sổ tay là hướng dẫn VẬN HÀNH portal mới, KHÔNG thay thế
 * quy chế chuyên môn / quy trình phân loại lâm sàng của bệnh viện; nội dung
 * tĩnh phải do bệnh viện duyệt (ghi ngày cập nhật + phiên bản).
 */

export const HANDBOOK_UPDATED = '12/12/2026';
export const HANDBOOK_VERSION = '1.0';

export interface HandbookStep {
  title: string;
  detail: string;
}

/**
 * Quy trình đăng ký khám — khung chung ở quầy lễ tân (7 bước).
 * KHUNG CHUNG — chờ bệnh viện duyệt quy trình riêng (xem PENDING_FIELDS).
 * Không mâu thuẫn với quy trình BHYT 7 bước trong patient-guide.ts: đó là
 * quy trình của BỆNH NHÂN khám BHYT (theo Bệnh viện Bạc Hà); đây là khung
 * vận hành Ở QUẦY của nhân viên tiếp nhận. Mục 1 của trang link tới
 * /huong-dan#truoc-khi-kham để đọc quy trình BHYT đầy đủ.
 */
export const REGISTRATION_STEPS: HandbookStep[] = [
  {
    title: 'Tiếp nhận bệnh nhân tại quầy',
    detail:
      'Chào bệnh nhân, hỏi nhu cầu khám (khám mới, tái khám, khám theo giấy hẹn) và hướng dẫn bệnh nhân ngồi chờ tới lượt nếu quầy đang đông.',
  },
  {
    title: 'Kiểm tra giấy tờ và xác minh 2 định danh',
    detail:
      'Đề nghị bệnh nhân xuất trình giấy tờ tùy thân (căn cước / căn cước công dân) và thẻ BHYT nếu khám BHYT. Xác minh 2 định danh (họ tên + ngày sinh, hoặc mã bệnh nhân / mã khám) trước khi mở hồ sơ — xem mục 3.',
  },
  {
    title: 'Tra cứu hồ sơ bệnh nhân',
    detail:
      'Tra cứu bệnh nhân trên cổng tra cứu (theo mã khám, mã thẻ hoặc mã mã vần — vd mã "AB" cho "A Binh") để xem bệnh nhân đã có hồ sơ chưa, tránh tạo trùng hồ sơ.',
  },
  {
    title: 'Đăng ký khám: chọn khoa, bác sĩ, ca khám',
    detail:
      'Ghi nhận khoa khám, bác sĩ (nếu bệnh nhân có yêu cầu) và ca khám theo lịch của khoa. Nếu khoa bệnh nhân cần không có ca chờ nào thì không tự suy ra giờ làm việc của khoa — hỏi trưởng ca hoặc xem quy trình riêng của bệnh viện.',
  },
  {
    title: 'Thu phí khám',
    detail:
      'Thu phí khám theo đối tượng thanh toán của bệnh nhân (xem bảng mã mục 2: đối tượng "Tu chi tra" là tự chi trả). Ghi nhận đúng số tiền đã thu; phí khám của ca đang chờ xem được trên bảng điều khiển vận hành.',
  },
  {
    title: 'Phát số thứ tự',
    detail:
      'Phát số thứ tự (queno) cho bệnh nhân và ghi rõ khoa + giờ đăng ký. Số thứ tự này là số hiển thị trên bảng hàng đợi khám.',
  },
  {
    title: 'Hướng dẫn bệnh nhân trước khi rời quầy',
    detail:
      'Chỉ rõ phòng khám / khu vực chờ, nhắc bệnh nhân theo dõi bảng hàng đợi và giữ lại giấy tờ đã xuất trình. Kiểm tra lại checklist bên dưới trước khi bệnh nhân rời quầy.',
  },
];

/** Checklist trước khi bệnh nhân rời quầy đăng ký. */
export const REGISTRATION_CHECKLIST: string[] = [
  'Đã xác minh đúng bệnh nhân bằng 2 định danh (họ tên + ngày sinh, hoặc mã bệnh nhân / mã khám).',
  'Đã kiểm tra giấy tờ tùy thân và thẻ BHYT (nếu khám BHYT) còn hợp lệ — thẻ hết hạn, tẩy xóa hoặc không còn tham gia BHYT được xem là không hợp lệ.',
  'Đã ghi đúng khoa khám, bác sĩ và ca khám theo yêu cầu của bệnh nhân.',
  'Đã thu đúng phí khám theo đối tượng thanh toán và ghi nhận số tiền.',
  'Đã phát số thứ tự và dặn bệnh nhân theo dõi bảng hàng đợi.',
  'Đã trả lại đầy đủ giấy tờ gốc cho bệnh nhân.',
  'Đã hướng dẫn đường tới phòng khám / khu vực chờ.',
];

/**
 * Một dòng trong bảng mã trạng thái.
 * - `seen: true` = mã ĐÃ THẤY trong dữ liệu thật đã probe (ghi rõ ví dụ).
 * - `seen: false` = mã CHƯA GẶP — hiển thị "chưa có ví dụ", không đoán nghĩa.
 * - `untranslated: true` = giá trị thô còn tiếng Trung, hiển thị nguyên,
 *   không tự dịch.
 */
export interface StatusCodeRow {
  field: string;
  rawValue: string;
  meaning: string;
  seen: boolean;
  untranslated: boolean;
  example: string | null;
}

/**
 * Bảng mã trạng thái hay gặp — CHỈ các mã ĐÃ THẤY trong dữ liệu thật.
 * Giá trị thật đã verify, giữ nguyên giá trị thô:
 * - mjzbz="1", mjzbzValue="普通门诊"; jiuzhenbz="1", jiuzhenbzValue="待就诊"
 *   (đã probe jiuzhenbz=2 và =0 → 0 dòng, nên các mã khác "chưa có ví dụ").
 * - brxzmc="Tu chi tra" (demo chỉ có 1 nhóm này).
 * - zybz="3" → "Đã xuất viện (mã 3)" (theo zybzLabel trong in-hos-summary.ts).
 * - statusValue="正常挂号", sexValue="男", zjlxValue="身份证",
 *   maritalStatusValue="不详" — giá trị thô còn tiếng Trung, chưa dịch.
 */
export const STATUS_CODES: StatusCodeRow[] = [
  {
    field: 'mjzbz (loại khám ngoại trú)',
    rawValue: '1 — Khám thường',
    meaning: 'Khám thường (API gốc còn trả nhãn tiếng Trung; sổ tay hiển thị nghĩa tiếng Việt).',
    seen: true,
    untranslated: true,
    example: 'Ca chờ khám mzh 2410120860003 có mjzbz="1".',
  },
  {
    field: 'jiuzhenbz (trạng thái chờ khám)',
    rawValue: '1 — Chờ khám',
    meaning: 'Chờ khám (API gốc còn trả nhãn tiếng Trung; sổ tay hiển thị nghĩa tiếng Việt).',
    seen: true,
    untranslated: true,
    example: 'Ca chờ khám mzh 2410120860003 có jiuzhenbz="1".',
  },
  {
    field: 'brxzmc (đối tượng thanh toán)',
    rawValue: 'Tu chi tra',
    meaning: 'Đối tượng thanh toán của ca đang chờ — mẫu chỉ có 1 nhóm này.',
    seen: true,
    untranslated: false,
    example: 'Ca chờ khám mzh 2410120860003 có brxzmc="Tu chi tra".',
  },
  {
    field: 'zybz (trạng thái nội trú)',
    rawValue: '3',
    meaning: 'Đã xuất viện (mã 3) — theo hàm zybzLabel trong src/lib/in-hos-summary.ts.',
    seen: true,
    untranslated: false,
    example: 'BN nội trú zyh 01000 có zybz="3", ngày ra 2024-10-24.',
  },
  {
    field: 'statusValue (trạng thái đăng ký)',
    rawValue: 'Đăng ký bình thường',
    meaning: 'API gốc còn trả nhãn tiếng Trung; sổ tay hiển thị nghĩa tiếng Việt tương ứng.',
    seen: true,
    untranslated: true,
    example: 'Ca chờ khám mzh 2410120860003 có trạng thái đăng ký bình thường.',
  },
  {
    field: 'sexValue (giới tính)',
    rawValue: 'Nam',
    meaning: 'API gốc còn trả nhãn tiếng Trung; sổ tay hiển thị nghĩa tiếng Việt tương ứng.',
    seen: true,
    untranslated: true,
    example: 'Ca chờ khám mzh 2410120860003 có giới tính Nam.',
  },
  {
    field: 'zjlxValue (loại giấy tờ)',
    rawValue: 'Căn cước công dân',
    meaning: 'API gốc còn trả nhãn tiếng Trung; sổ tay hiển thị nghĩa tiếng Việt tương ứng.',
    seen: true,
    untranslated: true,
    example: 'Ca chờ khám mzh 2410120860003 dùng giấy tờ căn cước công dân.',
  },
  {
    field: 'maritalStatusValue (tình trạng hôn nhân)',
    rawValue: 'Chưa rõ',
    meaning: 'API gốc còn trả nhãn tiếng Trung; sổ tay hiển thị nghĩa tiếng Việt tương ứng.',
    seen: true,
    untranslated: true,
    example: 'Ca chờ khám mzh 2410120860003 có tình trạng hôn nhân chưa rõ.',
  },
];

/** Các mã chưa gặp trong dữ liệu thật — ghi "chưa có ví dụ", không đoán nghĩa. */
export const STATUS_CODES_UNSEEN: { field: string; note: string }[] = [
  {
    field: 'jiuzhenbz khác "1"',
    note: 'Chưa có ví dụ — đã kiểm tra trực tiếp jiuzhenbz=2 và =0, đều trả 0 dòng.',
  },
  {
    field: 'brxzmc khác "Tu chi tra"',
    note: 'Chưa có ví dụ — mẫu chỉ có 1 đối tượng thanh toán.',
  },
  {
    field: 'zybz khác "3"',
    note: 'Chưa có ví dụ — mẫu chỉ có 1 BN nội trú, đã xuất viện.',
  },
  {
    field: 'mjzbz khác "1"',
    note: 'Chưa có ví dụ — mẫu chỉ có 1 loại khám ngoại trú.',
  },
];

/**
 * Ví dụ thật dùng trong sổ tay (dữ liệu demo đã probe nhiều vòng):
 * mzh 2410120860003, kh 10000, "A Binh", Khoa Noi, queno 3,
 * ghsj 2024-10-12; mã pinyin py "AB" cho "A Binh"; phí khám ghf 0 / zlf 15.
 */
export const DEMO_EXAMPLE = {
  mzh: '2410120860003',
  kh: '10000',
  patientName: 'A Binh',
  department: 'Khoa Noi',
  queueNo: 3,
  registrationDate: '2024-10-12',
  pinyinCode: 'AB',
  examFeeGhf: 0,
  examFeeZlf: 15,
} as const;

/** Quy tắc 2 định danh trước khi mở hồ sơ + khóa màn hình khi rời máy. */
export const TWO_IDENTIFIER_RULES: HandbookStep[] = [
  {
    title: 'Luôn xác minh 2 định danh trước khi mở hồ sơ',
    detail:
      'Hỏi bệnh nhân 2 thông tin độc lập (vd họ tên + ngày sinh, hoặc mã bệnh nhân + mã khám) và đối chiếu với hồ sơ trên màn hình. Không mở hồ sơ chỉ bằng 1 thông tin — tên trùng nhau rất thường gặp.',
  },
  {
    title: 'Đọc to để bệnh nhân xác nhận',
    detail:
      'Đọc lại họ tên + ngày sinh (hoặc mã) cho bệnh nhân xác nhận trước khi đăng ký, thu phí hay in phiếu — tránh nhầm hồ sơ của người trùng tên.',
  },
  {
    title: 'Không dùng thông tin trên giấy tờ của người khác',
    detail:
      'Chỉ dùng giấy tờ của chính bệnh nhân đang đứng trước quầy. Người nhà đi cùng không thay thế được giấy tờ của bệnh nhân, trừ trường hợp bệnh nhân là trẻ em hoặc không tự xuất trình được — hỏi trưởng ca khi gặp trường hợp này.',
  },
  {
    title: 'Khóa màn hình mỗi khi rời máy',
    detail:
      'Rời quầy dù chỉ một lúc cũng khóa màn hình (Windows + L) hoặc đăng xuất khỏi cổng. Màn hình mở hồ sơ bệnh nhân bỏ trống là lộ thông tin sức khỏe — máy quầy là máy dùng chung nhiều ca.',
  },
  {
    title: 'Không để lộ thông tin bệnh nhân trên màn hình công khai',
    detail:
      'Bảng hàng đợi chỉ hiện số thứ tự + tên + khoa (đã hiện công khai). Không mở trang tra cứu bệnh nhân trên màn hình hướng ra sảnh, không đọc to chi tiết hồ sơ cho người không liên quan nghe.',
  },
  {
    title: 'Đăng xuất cuối ca',
    detail:
      'Cuối ca làm việc đăng xuất khỏi cổng (nút đăng xuất ở cuối menu). Đăng xuất cũng xóa lịch sử tra cứu gần đây lưu trên máy này.',
  },
];

/** Link nội bộ tới các trang portal đã có — mô tả ngắn cách dùng từng trang. */
export interface HandbookPageGuide {
  href: string;
  label: string;
  detail: string;
}

export const PAGE_GUIDES: HandbookPageGuide[] = [
  {
    href: '/hang-doi-kham',
    label: 'Bảng hàng đợi khám',
    detail:
      'Xem các ca đang chờ khám: số thứ tự (queno), tên bệnh nhân, khoa, bác sĩ, giờ đăng ký. Gõ tên, mã khám, mã thẻ hoặc mã mã vần (vd "AB") vào ô tìm kiếm để tìm nhanh một ca. Chế độ treo tường phóng to bảng để chiếu ở phòng chờ.',
  },
  {
    href: '/tra-cuu-cach-dung-thuoc',
    label: 'Tra cứu cách dùng thuốc',
    detail:
      'Gõ tên cách dùng (vd "Sac truoc") để xem cách dùng và dạng bào chế đi kèm. Đây là từ điển danh mục tham chiếu — không có đơn thuốc của bệnh nhân, liều cụ thể hay cảnh báo tương tác thuốc.',
  },
  {
    href: '/sao-ke-vien-phi',
    label: 'Sao kê viện phí — in / lưu PDF',
    detail:
      'Tra cứu sao kê chi tiết viện phí của bệnh nhân rồi bấm nút "In / Lưu PDF" để in hoặc lưu thành file PDF (dùng chức năng in của trình duyệt). Nút in chỉ bật khi có dữ liệu sao kê thật; trang không có dữ liệu thì không in được.',
  },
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

export const HANDBOOK_PENDING_FIELDS: PendingField[] = [
  {
    id: 'so-leo-thang',
    label: 'Đường dây leo thang (số liên hệ khi gặp tình huống lạ)',
    needed: 'Số điện thoại / đầu mối liên hệ khi nhân viên gặp tình huống chưa biết xử lý (trưởng ca, bác sĩ trực, IT trực).',
  },
  {
    id: 'gio-lam-viec',
    label: 'Giờ làm việc của bệnh viện',
    needed: 'Giờ mở cửa / giờ khám ngoại trú các ngày trong tuần và cuối tuần.',
  },
  {
    id: 'quy-trinh-rieng',
    label: 'Quy trình đăng ký riêng của bệnh viện',
    needed: 'Điểm khác của quy trình bệnh viện so với khung chung 7 bước ở mục 1 (nếu có).',
  },
  {
    id: 'sdt-tung-khoa',
    label: 'Số điện thoại liên hệ từng khoa',
    needed: 'Số điện thoại của từng khoa / phòng (lễ tân, cấp cứu, các khoa lâm sàng).',
  },
  {
    id: 'phan-loai-lam-sang',
    label: 'Quy trình phân loại lâm sàng / ưu tiên khám',
    needed: 'Quy trình phân loại mức độ ưu tiên khám của bệnh viện (quy chế chuyên môn — không thuộc sổ tay vận hành này).',
  },
  {
    id: 'xu-ly-su-co',
    label: 'Quy trình xử lý sự cố tại quầy',
    needed: 'Các bước xử lý khi hệ thống lỗi, mất mạng, mất điện hoặc bệnh nhân cấp cứu tại quầy.',
  },
];

export function handbookPendingField(id: string): PendingField | undefined {
  return HANDBOOK_PENDING_FIELDS.find((f) => f.id === id);
}

export const HANDBOOK_LIMITS: string[] = [
  'Sổ tay này là hướng dẫn VẬN HÀNH cổng mới — KHÔNG thay thế quy chế chuyên môn, quy trình phân loại lâm sàng hay quy định nội bộ của bệnh viện.',
  'Nội dung tĩnh phải do bệnh viện duyệt: quy trình riêng, số leo thang, giờ làm việc và số điện thoại từng khoa trong sổ tay đều đang chờ bệnh viện cung cấp — xem các mục "Chưa có thông tin" trên trang.',
  'Bảng mã trạng thái chỉ giải thích các mã ĐÃ THẤY trong dữ liệu mẫu thật; mã chưa gặp ghi "chưa có ví dụ" — không suy ra ý nghĩa mã chưa thấy.',
  'Nội dung tĩnh có thể lỗi thời nếu bệnh viện đổi quy trình mà chưa cập nhật trang này — xem ngày cập nhật và phiên bản bên dưới.',
];

/** Link nội bộ dùng trong trang — unit test kiểm tra mọi href trỏ tới route có thật. */
export const HANDBOOK_INTERNAL_LINKS: string[] = [
  '/huong-dan#truoc-khi-kham',
  '/hang-doi-kham',
  '/tra-cuu-cach-dung-thuoc',
  '/sao-ke-vien-phi',
  '/huong-dan',
];

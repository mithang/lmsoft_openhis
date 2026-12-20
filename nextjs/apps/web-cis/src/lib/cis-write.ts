/**
 * dot-149: allowlist action GHI CIS — form ghi thật giống controller .NET gốc.
 * Browser chỉ gửi tên action trong allowlist này; BFF /api/cis/write map sang
 * đúng service/method domain gốc, identity lấy từ session (không tin client).
 * Field giữ đúng tên tham số gốc; type 'json' = entity/list gốc nhập dạng JSON
 * (đúng cấu trúc DTO/entity .NET), 'number'/'date'/'datetime' ép kiểu khi gửi.
 */
export interface CisWriteField {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'datetime' | 'json' | 'textarea';
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  /**
   * dot-454: khóa bắt buộc bên trong entity JSON lồng nhau — CHỈ khai khi
   * nhãn/contract trong config nói rõ "bắt buộc" (không suy từ placeholder,
   * vì placeholder chỉ là ví dụ: vd dị ứng {blh,xmmc} là payload hợp lệ
   * dù placeholder còn xm/Result).
   */
  jsonRequiredKeys?: string[];
}
export interface CisWriteAction {
  /** Tên action gốc trong controller .NET. */
  action: string;
  title: string;
  service: string;
  method: string;
  fields: CisWriteField[];
  note: string;
  /** true = không đảo ngược an toàn trên dữ liệu thật, form cảnh báo rõ. */
  irreversible?: boolean;
}

const jzId: CisWriteField = { name: 'jzId', label: 'Mã lượt khám', required: true };
const mzh: CisWriteField = { name: 'mzh', label: 'Số khám bệnh', required: true };
const zyh: CisWriteField = { name: 'zyh', label: 'Số nhập viện', required: true };

export const CIS_WRITE_ACTIONS: Record<string, CisWriteAction[]> = {
  'kham-benh': [
    {
      action: 'SaveMedicalRecord', title: 'Lưu bệnh án khám bệnh',
      service: 'IMedicalRecordDmnService', method: 'SaveMedicalRecord',
      fields: [
        { name: 'jzObject', label: 'Lượt khám', type: 'json', required: true, placeholder: '{"mzh":"...","blh":"...","xm":"..."}' },
        { name: 'xydList', label: 'Chẩn đoán Tây y (danh sách dạng JSON)', type: 'json', placeholder: '[]' },
        { name: 'zyzdList', label: 'Chẩn đoán Đông y (danh sách dạng JSON)', type: 'json', placeholder: '[]' },
        { name: 'blObject', label: 'Bệnh án', type: 'json', required: true, placeholder: '{}' },
        { name: 'cfDto', label: 'Đơn thuốc (danh sách đơn thuốc dạng JSON)', type: 'json', placeholder: '[]' },
        { name: 'cfzdlist', label: 'Chẩn đoán kèm đơn (danh sách dạng JSON)', type: 'json', placeholder: '[]' },
      ],
      note: 'Bản gốc; mã người thực hiện lấy từ phiên đăng nhập, trả về trong kết quả.',
      irreversible: true,
    },
    {
      action: 'ObsoleteMedicalRecord', title: 'Hủy bệnh án',
      service: 'IMedicalRecordDmnService', method: 'ObsoleteMedicalRecord',
      fields: [jzId], note: 'Bản gốc.', irreversible: true,
    },
    {
      action: 'sendSinglePresToHis', title: 'Gửi đơn thuốc sang HIS',
      service: 'IMedicalRecordDmnService', method: 'sendPresToHis',
      fields: [mzh, { name: 'cfId', label: 'Mã đơn thuốc (trống = tất cả đơn của lượt khám)' }],
      note: 'Bản gốc; người thực hiện lấy từ phiên đăng nhập.', irreversible: true,
    },
    {
      action: 'SubmitDiag', title: 'Lưu chẩn đoán thường dùng',
      service: 'IComDiagnosisRepo', method: 'SubmitDiag',
      fields: [{ name: 'entity', label: 'Chẩn đoán', type: 'json', required: true, placeholder: '{"cyzdmc":"...","cyzdbm":"...","icd10":"...","cyzdtype":"1"}' }],
      note: 'Bản gốc; tổ chức/người tạo/trạng thái/mã tự điền từ phiên đăng nhập như hệ thống gốc.',
    },
    {
      action: 'SaveReservationData', title: 'Lưu hẹn tái khám',
      service: 'IReservationRepo', method: 'SubmitForm',
      fields: [{ name: 'entity', label: 'Hẹn tái khám', type: 'json', required: true, placeholder: '{"mzh":"...","yyrq":"2026-12-20","yysj":"08:00","yyks":"...","yylxfs":"..."}' }],
      note: 'Bản gốc; bác sĩ hẹn/tổ chức/trạng thái lấy từ phiên đăng nhập.',
    },
  ],
  'duyet-y-lenh': [
    {
      action: 'submitOrderList', title: 'Duyệt y lệnh',
      service: 'IOrderAuditDmnService', method: 'OrderAuditSubmit',
      fields: [{ name: 'orderList', label: 'Danh sách y lệnh duyệt', type: 'json', required: true, placeholder: '[]' }],
      note: 'Bản gốc; người dùng dựng từ phiên đăng nhập.', irreversible: true,
    },
    {
      action: 'submitOrderListbyPat', title: 'Duyệt y lệnh theo bệnh nhân',
      service: 'IOrderAuditDmnService', method: 'OrderAuditSubmitbyPat',
      fields: [
        { name: 'patList', label: 'Danh sách bệnh nhân', required: true },
        { name: 'Yzxz', label: 'Tính chất y lệnh', type: 'number', required: true, options: [{ value: '', label: '— Chọn tính chất y lệnh —' }, { value: '1', label: '1 — Tạm thời' }, { value: '2', label: '2 — Dài hạn' }] },
        { name: 'orderList', label: 'Danh sách y lệnh (danh sách dạng JSON)', type: 'json', placeholder: '[]' },
      ],
      note: 'Bản gốc (nhánh thường); người dùng từ phiên đăng nhập.', irreversible: true,
    },
  ],
  'thuc-hien-y-lenh': [
    {
      action: 'submitOrderExecutionList', title: 'Thực hiện y lệnh thuốc',
      service: 'IOrderExecutionDmnService', method: 'OrderExecutionSubmit',
      fields: [
        { name: 'orderList', label: 'Danh sách y lệnh', type: 'json', required: true, placeholder: '[]' },
        { name: 'lyxh', label: 'Số thứ tự nguồn', type: 'number', required: true },
        { name: 'zxrq', label: 'Ngày thực hiện', type: 'datetime', required: true },
      ],
      note: 'Bản gốc; người dùng từ phiên đăng nhập.', irreversible: true,
    },
    {
      action: 'NoFeeOrderExecutionSubmit', title: 'Thực hiện y lệnh không phí',
      service: 'IOrderExecutionDmnService', method: 'NoFeeOrderExecutionSubmit',
      fields: [
        { name: 'orderList', label: 'Danh sách y lệnh', type: 'json', required: true, placeholder: '[]' },
        { name: 'lyxh', label: 'Số thứ tự nguồn', type: 'number', required: true },
        { name: 'zxrq', label: 'Ngày thực hiện', type: 'datetime', required: true },
      ],
      note: 'Gốc; người dùng từ phiên đăng nhập.', irreversible: true,
    },
    {
      action: 'OrderExecutionXM', title: 'Thực hiện y lệnh hạng mục',
      service: 'IOrderExecutionDmnService', method: 'OrderExecutionXM',
      fields: [
        { name: 'orderExeList', label: 'Danh sách hạng mục', type: 'json', required: true, placeholder: '[]' },
        { name: 'lyxh', label: 'Số thứ tự nguồn', type: 'number', required: true },
        { name: 'zxrq', label: 'Ngày thực hiện', type: 'datetime', required: true },
        { name: 'medicalInsurance', label: 'Bảo hiểm y tế' },
        { name: 'yzxz', label: 'Tính chất y lệnh', type: 'number', options: [{ value: '', label: '— Chọn tính chất y lệnh —' }, { value: '1', label: '1 — Tạm thời' }, { value: '2', label: '2 — Dài hạn' }] },
      ],
      note: 'Gốc; người dùng/tổ chức từ phiên đăng nhập.', irreversible: true,
    },
  ],
  'nhap-vien': [
    {
      action: 'EnterArea', title: 'Bệnh nhân vào khu',
      service: 'IEntryRegistrationDmnService', method: 'SavePatInArea',
      fields: [{ name: 'inareaReq', label: 'Thông tin vào khu', type: 'json', required: true, placeholder: '{"zyh":"...","rq":"2026-12-17 08:00:00","wzjb":"...","cwCode":"...","ysgh":"...","ysmc":"...","bq":"..."}' }],
      note: 'Bản gốc; tổ chức/người dùng từ phiên đăng nhập. Kiểm giường trống ở biểu mẫu dưới trước khi ghi.', irreversible: true,
    },
    {
      action: 'SaveChangeArea', title: 'Chuyển khu bệnh nhân',
      service: 'IEntryRegistrationDmnService', method: 'SaveChangeAreaPatInfo',
      fields: [{ name: 'patChangeAreaRequestDto', label: 'Thông tin chuyển khu', type: 'json', required: true, placeholder: '{"zyh":"...","rqrq":"2026-12-17 08:00:00","cwCode":"...","wzjb":"...","ysgh":"...","ysmc":"...","lastcwCode":"...","WardCode":"...","DeptCode":"..."}' }],
      note: 'Bản gốc; tổ chức/người dùng từ phiên đăng nhập.', irreversible: true,
    },
    {
      action: 'ChangeBed', title: 'Chuyển giường',
      service: 'IEntryRegistrationDmnService', method: 'ChangeBed',
      fields: [{ name: 'reqDto', label: 'Yêu cầu chuyển giường', type: 'json', required: true, placeholder: '{"zyh":"...","bedCode":"..."}' }],
      note: 'Bản gốc.', irreversible: true,
    },
  ],
  'truyen-dich': [
    {
      action: 'StartInfusion', title: 'Bắt đầu truyền dịch',
      service: 'IInfusionApp', method: 'StartInfusion',
      fields: [
        { name: 'tags', label: 'Mã chai truyền (danh sách mã dạng JSON)', type: 'json', required: true, placeholder: '[1,2]' },
        { name: 'seatNum', required: true, label: 'Số ghế' },
      ],
      note: 'Gốc; thời gian bắt đầu = thời điểm gửi như hệ thống gốc.', irreversible: true,
    },
    {
      action: 'EndInfusion', title: 'Kết thúc truyền dịch',
      service: 'IInfusionApp', method: 'EndInfusion',
      fields: [{ name: 'tags', label: 'Mã chai truyền (danh sách mã dạng JSON)', type: 'json', required: true, placeholder: '[1,2]' }],
      note: 'Gốc; = thời điểm gửi.', irreversible: true,
    },
    {
      action: 'Grouping', title: 'Nhóm chai truyền',
      service: 'IInfusionApp', method: 'Grouping',
      fields: [
        { name: 'tags', label: 'Mã chai truyền (danh sách mã dạng JSON)', type: 'json', required: true, placeholder: '[1,2]' },
        // dot-1406: gốc InfusionController.Grouping(tags, kh, mzh) tự tạo
        // groupNo = CreateGroupNo(kh, mzh) phía server; form cũ bắt người
        // dùng tự nhập groupNo (trùng/sai nhóm). BFF suy groupNo như gốc.
        { name: 'kh', label: 'Số thẻ', required: true },
        mzh,
      ],
      note: 'Gốc; số nhóm tự tạo từ số thẻ/số khám bệnh như hệ thống gốc.',
    },
    {
      action: 'SetSeatNum', title: 'Gán số ghế',
      service: 'IInfusionApp', method: 'SetSeatNum',
      fields: [
        { name: 'tag', label: 'Mã chai truyền', type: 'number', required: true },
        { name: 'seatNum', label: 'Số ghế', required: true },
      ],
      note: 'Gốc.',
    },
    {
      action: 'SubmitExec', title: 'Thực hiện truyền dịch',
      service: 'IMzsyzxxxRepo', method: 'Exec',
      fields: [
        { name: 'syIds', label: 'Mã thực hiện (danh sách mã dạng JSON)', type: 'json', required: true, placeholder: '[1,2]' },
        { name: 'seatNum', required: true, label: 'Số ghế' },
        { name: 'zt', required: true, label: 'Hiệu lực', options: [{ value: '', label: '— Chọn hiệu lực —' }, { value: '1', label: '1 — Hiệu lực' }, { value: '0', label: '0 — Không hiệu lực' }] },
        { name: 'dispenser', required: true, label: 'Người phát thuốc' },
        { name: 'executor', required: true, label: 'Người thực hiện' },
        { name: 'sykssj', label: 'Bắt đầu', type: 'datetime' },
        { name: 'syjssj', label: 'Kết thúc', type: 'datetime' },
        { name: 'remark', label: 'Chú', type: 'textarea' },
      ],
      note: 'Gốc.', irreversible: true,
    },
    {
      action: 'CancelExec', title: 'Hồi thực hiện truyền dịch',
      service: 'IMzsyzxxxRepo', method: 'CanCelExec',
      fields: [{ name: 'syIds', label: 'Mã thực hiện (danh sách mã dạng JSON)', type: 'json', required: true, placeholder: '["1","2"]' }],
      note: 'Gốc; tổ chức từ phiên đăng nhập.',
    },
  ],
  'don-thuoc': [
    {
      action: 'cancelSinglePres', title: 'Hủy đơn thuốc',
      service: 'IMedicalRecordDmnService', method: 'cancelSinglePres',
      fields: [mzh, { name: 'cfId', label: 'Mã đơn thuốc', required: true }],
      note: 'Bản gốc; tổ chức từ phiên đăng nhập.', irreversible: true,
    },
    {
      action: 'sendSinglePresToHis', title: 'Gửi đơn thuốc sang HIS',
      service: 'IMedicalRecordDmnService', method: 'sendPresToHis',
      fields: [mzh, { name: 'cfId', label: 'Mã đơn thuốc (trống = tất cả)' }],
      note: 'Bản gốc; người thực hiện lấy từ phiên đăng nhập.', irreversible: true,
    },
  ],
  'chi-dinh': [
    {
      action: 'StopSubmitForm', title: 'Dừng y lệnh',
      service: 'IDoctorserviceDmnService', method: 'AdviceStop',
      fields: [
        { name: 'yzId', label: 'Mã y lệnh', required: true },
        { name: 'tzsj', label: 'Thời gian dừng', type: 'datetime' },
        { name: 'yzlx', label: 'Loại y lệnh' },
        zyh,
        { name: 'iszt', label: 'Y lệnh tạm thời' },
      ],
      note: 'Bản gốc; người thao tác/tổ chức từ phiên đăng nhập.', irreversible: true,
    },
    {
      action: 'DelForm', title: 'Xóa y lệnh chưa duyệt',
      service: 'IDoctorserviceDmnService', method: 'AdviceDel',
      fields: [
        { name: 'yzId', label: 'Mã y lệnh', required: true },
        { name: 'yzlx', label: 'Loại y lệnh' },
        zyh,
        { name: 'iszt', label: 'Y lệnh tạm thời' },
        // dot-1406: conflinktoOR gốc do controller ghi đè từ cấu hình
        // EnableLinkToOR, không nhận từ người dùng (giá trị 'true' mở
        // nhánh xóa liên kết OR trong AdviceDel) — bỏ khỏi form/BFF.
      ],
      note: 'Bản gốc; tổ chức từ phiên đăng nhập.', irreversible: true,
    },
    {
      action: 'RegistTzyz', title: 'Đăng ký y lệnh tạm thời',
      service: 'IDoctorserviceDmnService', method: 'RegistTzyz',
      fields: [
        { name: 'yzId', label: 'Mã y lệnh', required: true },
        { name: 'yzlb', label: 'Loại y lệnh', options: [{ value: '', label: '— Chọn loại y lệnh —' }, { value: 'Tạm thời', label: 'Tạm thời' }, { value: 'Dài hạn', label: 'Dài hạn' }] },
        zyh,
      ],
      note: 'Bản gốc; tổ chức từ phiên đăng nhập.', irreversible: true,
    },
  ],
  'sinh-hieu': [
    {
      action: 'SubmitForm', title: 'Lưu sinh hiệu',
      service: 'IInpatientVitalSignsRepo', method: 'SubmitForm',
      fields: [
        { name: 'entity', label: 'Sinh hiệu (dữ liệu dạng JSON; số nhập viện, ngày, giờ bắt buộc)', type: 'json', required: true, jsonRequiredKeys: ['zyh', 'rq', 'sj'], placeholder: '{"zyh":"...","rq":"2026-12-17","sj":8}' },
        { name: 'keyValue', label: 'Khóa chính khi sửa (trống = thêm mới)' },
      ],
      note: 'Bản gốc.',
    },
    {
      action: 'DeleteForm', title: 'Xóa sinh hiệu',
      service: 'IInpatientVitalSignsRepo', method: 'DeleteForm',
      fields: [{ name: 'keyValue', label: 'Khóa chính', required: true }],
      note: 'Bản gốc.',
    },
  ],
  'di-ung': [
    {
      action: 'SaveAllergyInfo', title: 'Lưu thông tin dị ứng',
      service: 'IAllergyManageDmnService', method: 'SaveAllergyInfo',
      fields: [{ name: 'entity', label: 'Dị ứng', type: 'json', required: true, placeholder: '{"blh":"...","xm":"...","xmmc":"...","Result":"..."}' }],
      note: 'Gốc; mã/tổ chức/người tạo/tên người tạo/thời gian tạo/trạng thái tự điền từ phiên đăng nhập như hệ thống gốc.',
    },
    {
      action: 'DeleteExecutedGmxx', title: 'Xóa thông tin dị ứng',
      service: 'IAllergyManageDmnService', method: 'DeleteAllergyInfo',
      fields: [{ name: 'gmxxId', label: 'Mã thông tin dị ứng', required: true }],
      note: 'Gốc; tổ chức/mã người dùng/tên người dùng từ phiên đăng nhập.',
    },
  ],
  'hoi-chan': [
    {
      action: 'Updatesqzt', title: 'Cập nhật trạng thái hội chẩn',
      service: 'IClinicApplyRepo', method: 'Updatesqzt',
      fields: [
        { name: 'Id', label: 'Mã đơn hội chẩn', required: true },
        { name: 'sqzt', label: 'Trạng thái', type: 'number', required: true, options: [{ value: '', label: '— Chọn trạng thái —' }, { value: '1', label: '1 — Chờ xác nhận' }, { value: '2', label: '2 — Đang khám bệnh' }, { value: '3', label: '3 — Đã kết thúc' }, { value: '4', label: '4 — Đã trả lại' }] },
      ],
      note: 'Chỉ cập nhật trạng thái nội bộ (tổ chức từ phiên đăng nhập) và đọc lại để xác nhận; chưa thông báo API phòng khám từ xa bên ngoài — không giả lập.',
    },
  ],
  'lich-hen-phong-kham': [
    {
      action: 'SaveYy', title: 'Lưu đặt hẹn khám',
      service: 'IBespeakRegisterApp', method: 'SaveYY',
      fields: [
        // dot-1406: gốc SaveYy luôn truyền yyId='' và SaveYY xóa
        // DeleteById(yyId) trước khi thêm mới — không cho nhập yyId
        // (nhập mã hẹn có sẵn sẽ xóa hẹn đó). Thiếu yyId -> null,
        // DeleteById(null) trả 0 an toàn như ''.
        { name: 'brId', label: 'Mã bệnh nhân', required: true },
        { name: 'blh', label: 'Số bệnh án' },
        { name: 'zjlx', label: 'Loại giấy tờ', type: 'number' },
        { name: 'zjh', label: 'Số giấy tờ' },
      ],
      note: 'Bản gốc.',
    },
    {
      action: 'CancelYy', title: 'Hủy đặt hẹn khám',
      service: 'IMzyyghRepo', method: 'DeleteById',
      fields: [{ name: 'id', label: 'Mã hẹn', required: true }],
      note: 'Bản gốc.',
    },
  ],
  'dang-ky-kham': [
    {
      action: 'SaveYy', title: 'Lưu đặt hẹn khám',
      service: 'IBespeakRegisterApp', method: 'SaveYY',
      fields: [
        // dot-1406: gốc SaveYy luôn truyền yyId='' và SaveYY xóa
        // DeleteById(yyId) trước khi thêm mới — không cho nhập yyId
        // (nhập mã hẹn có sẵn sẽ xóa hẹn đó). Thiếu yyId -> null,
        // DeleteById(null) trả 0 an toàn như ''.
        { name: 'brId', label: 'Mã bệnh nhân', required: true },
        { name: 'blh', label: 'Số bệnh án' },
        { name: 'zjlx', label: 'Loại giấy tờ', type: 'number' },
        { name: 'zjh', label: 'Số giấy tờ' },
      ],
      note: 'Bản gốc.',
    },
    {
      action: 'CancelYy', title: 'Hủy đặt hẹn khám',
      service: 'IMzyyghRepo', method: 'DeleteById',
      fields: [{ name: 'id', label: 'Mã hẹn', required: true }],
      note: 'Bản gốc.',
    },
  ],
};

/**
 * dot-1406: BFF chỉ forward đúng field khai trong allowlist. Trước đây args
 * thừa gọi thẳng BFF lọt xuống Bind backend: conflinktoOR='true' (gốc từ
 * cấu hình), yyId (SaveYY xóa hẹn đó trước khi thêm), startDateTime/
 * endDateTime (gốc DateTime.Now — lùi thời gian truyền dịch), Iskf/zxks/
 * IsRehabAuthtoNurse (nhánh phục hồi gốc tự đặt). Khóa lạ bị bỏ, không lỗi
 * để form cũ còn gửi field đã gỡ vẫn ghi được phần hợp lệ.
 */
export function pickCisWriteArgs(
  cfg: CisWriteAction,
  args: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of cfg.fields) {
    if (Object.prototype.hasOwnProperty.call(args, f.name)) out[f.name] = args[f.name];
  }
  return out;
}

/** Tra action ghi theo slug trang + tên action gốc; null nếu ngoài allowlist. */
export function findCisWriteAction(slug: string, action: string): CisWriteAction | null {
  // dot-1607: slug/action đệm trim như Body schema route dot-1597
  // (allowlist không đổi — action ngoài danh sách vẫn null).
  // dot-1652: slug 'constructor'/'toString' lấy hàm kế thừa từ
  // prototype rồi .find vỡ TypeError (500) thay vì null/403.
  const key = slug.trim();
  if (!Object.hasOwn(CIS_WRITE_ACTIONS, key)) return null;
  return CIS_WRITE_ACTIONS[key]?.find((a) => a.action === action.trim()) ?? null;
}

/** Giá trị option hợp lệ của field (bỏ option trống '— Chọn —'). */
function fieldOptionValues(f: CisWriteField): string[] {
  return (f.options ?? []).map((o) => o.value.trim()).filter((v) => v !== '');
}

/** Ngày/giờ form hợp lệ thật (dot-1619): '2026-02-30', '2026-13-01',
 * '25:00' từng qua coerce/validate rồi backend Bind lỗi khó hiểu.
 * date: yyyy-MM-dd; datetime: yyyy-MM-ddTHH:mm(:ss) hoặc cách bằng
 * khoảng trắng như dữ liệu gốc. Kiểm tra ngày tồn tại thật. */
export function isValidWriteDateTime(
  value: string,
  type: 'date' | 'datetime',
): boolean {
  const raw = value.trim();
  const m =
    type === 'date'
      ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
      : /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(raw);
  if (!m) return false;
  const [, y, mo, d, hh, mm, ss] = m;
  const date = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  if (
    date.getUTCFullYear() !== Number(y) ||
    date.getUTCMonth() !== Number(mo) - 1 ||
    date.getUTCDate() !== Number(d)
  ) {
    return false;
  }
  if (type === 'datetime') {
    if (Number(hh) > 23 || Number(mm) > 59 || (ss !== undefined && Number(ss) > 59)) {
      return false;
    }
  }
  return true;
}

/** Ép kiểu field form theo khai báo gốc trước khi gửi BFF. */
export function coerceWriteArgs(
  cfg: CisWriteAction,
  values: Record<string, string>,
): { args: Record<string, unknown> } | { error: string } {
  const args: Record<string, unknown> = {};
  for (const f of cfg.fields) {
    const raw = (values[f.name] ?? '').trim();
    if (raw === '') {
      if (f.required) return { error: `Thiếu trường bắt buộc: ${f.label}` };
      continue;
    }
    // dot-1619: giá trị ngoài danh sách option (state form bị sửa /
    // gọi thẳng) và ngày không tồn tại bị chặn ngay ở coerce.
    const optionValues = fieldOptionValues(f);
    if (optionValues.length > 0 && !optionValues.includes(raw)) {
      return { error: `Giá trị không hợp lệ ở trường: ${f.label}` };
    }
    if (
      (f.type === 'date' || f.type === 'datetime') &&
      !isValidWriteDateTime(raw, f.type)
    ) {
      return { error: `Ngày/giờ không hợp lệ ở trường: ${f.label}` };
    }
    if (f.type === 'json') {
      try { args[f.name] = JSON.parse(raw); } catch { return { error: `JSON không hợp lệ ở trường: ${f.label}` }; }
    } else if (f.type === 'number') {
      // dot-1662: số hex/khoa học ('0x10'/'1e3') không phải số
      // form thập phân gốc; Number() từng nhận im lặng.
      const n = /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : NaN;
      // dot-2095: mọi field number CIS là mã/thứ tự nguyên gốc
      // (lyxh int?/long, tag, zjlx mã số; option đã chặn riêng) —
      // 1.5 qua finite rồi bind int trunc/lỗi mờ, >2^53 mất chính
      // xác thành mã khác. Chỉ số nguyên an toàn, fail-closed.
      if (!Number.isSafeInteger(n)) return { error: `Số không hợp lệ ở trường: ${f.label}` };
      // dot-289: trường số CIS (thứ tự/mã chai/loại) không âm theo gốc.
      if (n < 0) return { error: `Trường ${f.label} phải là số không âm` };
      args[f.name] = n;
    } else {
      args[f.name] = raw;
    }
  }
  return { args };
}

/**
 * dot-454: deep-validate args ở BFF /api/cis/write (client coerceWriteArgs
 * chỉ chặn form; gọi thẳng BFF trước đây lọt mọi args). Chỉ chặn điều chắc
 * chắn từ config gốc, không mutate args, không chặn khóa thừa:
 * - trường required thiếu/rỗng (đúng coerceWriteArgs phía client);
 * - field 'json' sai hình dạng theo placeholder contract ('[' = danh sách,
 *   '{' = entity) — payload hợp lệ từ form luôn đã parse đúng hình dạng này;
 * - khóa lồng nhau trong jsonRequiredKeys (chỉ khai khi nhãn nói rõ bắt
 *   buộc, hiện chỉ sinh hiệu zyh/rq/sj) thiếu/rỗng/sai kiểu vô hướng.
 * Khóa placeholder còn lại KHÔNG suy là bắt buộc (chưa có bằng chứng).
 */
export function validateCisWriteArgs(
  cfg: CisWriteAction,
  args: Record<string, unknown>,
): { error: string } | null {
  const isBlank = (v: unknown) =>
    v === undefined || v === null || (typeof v === 'string' && v.trim() === '');
  for (const f of cfg.fields) {
    const v = args[f.name];
    if (isBlank(v)) {
      if (f.required) return { error: `Thiếu trường bắt buộc: ${f.label}` };
      continue;
    }
    // dot-1619: gọi thẳng BFF từng lọt field number chữ/âm/NaN/Infinity,
    // option ngoài danh sách, ngày không tồn tại và field text dạng
    // object/mảng/bool (client coerce chỉ chặn form). Chỉ chặn điều
    // chắc chắn từ khai báo field; chuỗi số đệm vẫn nhận như form gửi.
    const optionValues = fieldOptionValues(f);
    if (optionValues.length > 0) {
      const rawOption =
        typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
      if (!optionValues.includes(rawOption)) {
        return { error: `Giá trị không hợp lệ ở trường: ${f.label}` };
      }
    }
    if (f.type === 'number') {
      const n =
        typeof v === 'number'
          ? v
          : typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim())
            ? Number(v.trim())
            : NaN;
      // dot-2095: BFF cũng chỉ số nguyên an toàn (xem coerce trên).
      if (!Number.isSafeInteger(n) || n < 0) {
        return { error: `Số không hợp lệ ở trường: ${f.label}` };
      }
      continue;
    }
    if (f.type === 'date' || f.type === 'datetime') {
      if (typeof v !== 'string' || !isValidWriteDateTime(v, f.type)) {
        return { error: `Ngày/giờ không hợp lệ ở trường: ${f.label}` };
      }
      continue;
    }
    if (f.type !== 'json') {
      // dot-1652: text dạng số NaN/Infinity từng lọt validate rồi
      // JSON.stringify thành null gửi upstream như field trống.
      if (
        typeof v === 'object' ||
        typeof v === 'boolean' ||
        (typeof v === 'number' && !Number.isFinite(v))
      ) {
        return { error: `Giá trị không hợp lệ ở trường: ${f.label}` };
      }
      continue;
    }
    const placeholder = (f.placeholder ?? '').trim();
    if (placeholder.startsWith('[') && !Array.isArray(v)) {
      return { error: `Trường ${f.label} phải là danh sách JSON` };
    }
    if (placeholder.startsWith('{')) {
      if (typeof v !== 'object' || Array.isArray(v)) {
        return { error: `Trường ${f.label} phải là đối tượng JSON` };
      }
      const entity = v as Record<string, unknown>;
      for (const key of f.jsonRequiredKeys ?? []) {
        const kv = entity[key];
        if (isBlank(kv) || typeof kv === 'object' || typeof kv === 'boolean'
          || (typeof kv === 'number' && !Number.isFinite(kv))) {
          return { error: `Thiếu trường bắt buộc "${key}" trong trường ${f.label}` };
        }
      }
    }
  }
  return null;
}

/**
 * dot-463: Updatesqzt gốc là void và im lặng không làm gì khi không tìm thấy
 * đơn (Id sai/khác tổ chức/zt≠1), nhưng CisController vẫn trả code 10000 +
 * {ok:true} — UI sẽ báo thành công giả. BFF phải kiểm tham số trước khi ghi
 * và đọc lại GetYczl sau khi ghi; chỉ báo thành công khi sqzt khớp yêu cầu.
 * Phạm vi thành công chỉ là trạng thái nội bộ: luồng gốc Accept/Back còn gọi
 * API phòng khám từ xa bên ngoài, đường này không gọi và không giả lập.
 */
export const CONSULTATION_STATUS_SCOPE =
  'Chỉ cập nhật trạng thái hội chẩn nội bộ; chưa thông báo API phòng khám từ xa bên ngoài.';

export function validateConsultationStatusArgs(
  args: Record<string, unknown>,
): { Id: string; sqzt: number } | { error: string } {
  const Id = typeof args.Id === 'string' ? args.Id.trim() : '';
  if (!Id) return { error: 'Thiếu mã đơn hội chẩn' };
  const sqzt =
    typeof args.sqzt === 'number'
      ? args.sqzt
      : typeof args.sqzt === 'string' && /^\d+$/.test(args.sqzt.trim())
        ? Number(args.sqzt.trim())
        : NaN;
  if (!Number.isInteger(sqzt) || sqzt < 1 || sqzt > 4) {
    return { error: 'Trạng thái hội chẩn phải là một trong các giá trị 1, 2, 3, 4' };
  }
  return { Id, sqzt };
}

/** null = đã xác nhận; ngược lại là thông báo lỗi, không được báo thành công. */
export function verifyConsultationStatusResult(requestedSqzt: number, readBack: unknown): string | null {
  if (!readBack || typeof readBack !== 'object') {
    return 'Không tìm thấy đơn hội chẩn thuộc tổ chức hiện tại — trạng thái chưa được cập nhật.';
  }
  // dot-1652: sqzt boolean true Number()=1 từng xác nhận giả yêu
  // cầu sqzt=1; chỉ số/chuỗi số mới là trạng thái đọc lại thật.
  const rawSqzt = (readBack as { sqzt?: unknown }).sqzt;
  const current =
    typeof rawSqzt === 'number'
      ? rawSqzt
      : typeof rawSqzt === 'string' && /^\d+$/.test(rawSqzt.trim())
        ? Number(rawSqzt.trim())
        : NaN;
  if (!Number.isInteger(current) || current !== requestedSqzt) {
    return `Chưa xác nhận được trạng thái hội chẩn (yêu cầu ${requestedSqzt}, hiện tại ${Number.isInteger(current) ? current : 'không rõ'}) — kiểm tra lại danh sách trước khi gửi lại.`;
  }
  return null;
}

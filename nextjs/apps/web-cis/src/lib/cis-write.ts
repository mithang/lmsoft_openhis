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

const jzId: CisWriteField = { name: 'jzId', label: 'Mã lượt khám (jzId)', required: true };
const mzh: CisWriteField = { name: 'mzh', label: 'Số khám bệnh (mzh)', required: true };
const zyh: CisWriteField = { name: 'zyh', label: 'Số nhập viện (zyh)', required: true };

export const CIS_WRITE_ACTIONS: Record<string, CisWriteAction[]> = {
  'kham-benh': [
    {
      action: 'SaveMedicalRecord', title: 'Lưu bệnh án khám bệnh (SaveMedicalRecord)',
      service: 'IMedicalRecordDmnService', method: 'SaveMedicalRecord',
      fields: [
        { name: 'jzObject', label: 'Lượt khám (jzObject — TreatmentEntity JSON)', type: 'json', required: true, placeholder: '{"mzh":"...","blh":"...","xm":"..."}' },
        { name: 'xydList', label: 'Chẩn đoán Tây y (xydList JSON)', type: 'json', placeholder: '[]' },
        { name: 'zyzdList', label: 'Chẩn đoán Đông y (zyzdList JSON)', type: 'json', placeholder: '[]' },
        { name: 'blObject', label: 'Bệnh án (blObject — MedicalRecordEntity JSON)', type: 'json', required: true, placeholder: '{}' },
        { name: 'cfDto', label: 'Đơn thuốc (cfDto — List<PrescriptionDTO> JSON)', type: 'json', placeholder: '[]' },
        { name: 'cfzdlist', label: 'Chẩn đoán kèm đơn (cfzdlist JSON)', type: 'json', placeholder: '[]' },
      ],
      note: 'MedicalRecordController.SaveMedicalRecord gốc; operatorCode từ session, addedYpCfList/updatedYpCfList trả về trong kết quả.',
      irreversible: true,
    },
    {
      action: 'ObsoleteMedicalRecord', title: 'Hủy bệnh án (ObsoleteMedicalRecord)',
      service: 'IMedicalRecordDmnService', method: 'ObsoleteMedicalRecord',
      fields: [jzId], note: 'MedicalRecordController.ObsoleteMedicalRecord gốc (jzId, OrganizeId từ session).', irreversible: true,
    },
    {
      action: 'sendSinglePresToHis', title: 'Gửi đơn thuốc sang HIS (sendSinglePresToHis)',
      service: 'IMedicalRecordDmnService', method: 'sendPresToHis',
      fields: [mzh, { name: 'cfId', label: 'Mã đơn thuốc (cfId, trống = tất cả đơn của lượt khám)' }],
      note: 'MedicalRecordController.sendSinglePresToHis gốc; opr từ session.', irreversible: true,
    },
    {
      action: 'SubmitDiag', title: 'Lưu chẩn đoán thường dùng (SubmitDiag)',
      service: 'IComDiagnosisRepo', method: 'SubmitDiag',
      fields: [{ name: 'entity', label: 'Chẩn đoán (ComDiagnosisEntity JSON: cyzdmc, cyzdbm, icd10, cyzdtype, py, ksCode, ys, qxkz)', type: 'json', required: true, placeholder: '{"cyzdmc":"...","cyzdbm":"...","icd10":"...","cyzdtype":"1"}' }],
      note: 'MedicalRecordController.SubmitDiag gốc; OrganizeId/CreatorCode/zt/Id tự điền từ session như controller gốc.',
    },
    {
      action: 'SaveReservationData', title: 'Lưu hẹn tái khám (SaveReservationData)',
      service: 'IReservationRepo', method: 'SubmitForm',
      fields: [{ name: 'entity', label: 'Hẹn tái khám (ReservationEntity JSON: mzh, yyrq, yysj, yyks, yylxfs)', type: 'json', required: true, placeholder: '{"mzh":"...","yyrq":"2026-12-20","yysj":"08:00","yyks":"...","yylxfs":"..."}' }],
      note: 'MedicalRecordController.SaveReservationData gốc; yyys/OrganizeId/zt từ session.',
    },
  ],
  'duyet-y-lenh': [
    {
      action: 'submitOrderList', title: 'Duyệt y lệnh (submitOrderList)',
      service: 'IOrderAuditDmnService', method: 'OrderAuditSubmit',
      fields: [{ name: 'orderList', label: 'Danh sách y lệnh duyệt (orderList — IList<OrderAuditVO> JSON)', type: 'json', required: true, placeholder: '[]' }],
      note: 'OrderAuditController.submitOrderList gốc; user (OperatorModel) dựng từ session.', irreversible: true,
    },
    {
      action: 'submitOrderListbyPat', title: 'Duyệt y lệnh theo bệnh nhân (submitOrderListbyPat)',
      service: 'IOrderAuditDmnService', method: 'OrderAuditSubmitbyPat',
      fields: [
        { name: 'patList', label: 'Danh sách bệnh nhân (patList)', required: true },
        { name: 'Yzxz', label: 'Tính chất y lệnh (yzxz)', type: 'number', required: true, options: [{ value: '', label: '— Chọn tính chất y lệnh —' }, { value: '1', label: '1 — Tạm thời' }, { value: '2', label: '2 — Dài hạn' }] },
        { name: 'orderList', label: 'Danh sách y lệnh (orderList JSON)', type: 'json', placeholder: '[]' },
      ],
      note: 'OrderAuditController.submitOrderListbyPat gốc (nhánh thường); user từ session.', irreversible: true,
    },
  ],
  'thuc-hien-y-lenh': [
    {
      action: 'submitOrderExecutionList', title: 'Thực hiện y lệnh thuốc (OrderExecutionSubmit)',
      service: 'IOrderExecutionDmnService', method: 'OrderExecutionSubmit',
      fields: [
        { name: 'orderList', label: 'Danh sách y lệnh (orderList — IList<YzDetail> JSON)', type: 'json', required: true, placeholder: '[]' },
        { name: 'lyxh', label: 'Số thứ tự nguồn (lyxh)', type: 'number', required: true },
        { name: 'zxrq', label: 'Ngày thực hiện (zxrq)', type: 'datetime', required: true },
      ],
      note: 'OrderExecutionController.doOrderExecution gốc; user từ session.', irreversible: true,
    },
    {
      action: 'NoFeeOrderExecutionSubmit', title: 'Thực hiện y lệnh không phí (NoFeeOrderExecutionSubmit)',
      service: 'IOrderExecutionDmnService', method: 'NoFeeOrderExecutionSubmit',
      fields: [
        { name: 'orderList', label: 'Danh sách y lệnh (orderList — IList<ApiResponseVO> JSON)', type: 'json', required: true, placeholder: '[]' },
        { name: 'lyxh', label: 'Số thứ tự nguồn (lyxh)', type: 'number', required: true },
        { name: 'zxrq', label: 'Ngày thực hiện (zxrq)', type: 'datetime', required: true },
      ],
      note: 'OrderExecutionController gốc; user từ session.', irreversible: true,
    },
    {
      action: 'OrderExecutionXM', title: 'Thực hiện y lệnh hạng mục (OrderExecutionXM)',
      service: 'IOrderExecutionDmnService', method: 'OrderExecutionXM',
      fields: [
        { name: 'orderExeList', label: 'Danh sách hạng mục (orderExeList JSON)', type: 'json', required: true, placeholder: '[]' },
        { name: 'lyxh', label: 'Số thứ tự nguồn (lyxh)', type: 'number', required: true },
        { name: 'zxrq', label: 'Ngày thực hiện (zxrq)', type: 'datetime', required: true },
        { name: 'medicalInsurance', label: 'Bảo hiểm y tế (medicalInsurance)' },
        { name: 'yzxz', label: 'Tính chất y lệnh (yzxz)', type: 'number', options: [{ value: '', label: '— Chọn tính chất y lệnh —' }, { value: '1', label: '1 — Tạm thời' }, { value: '2', label: '2 — Dài hạn' }] },
      ],
      note: 'OrderExecutionController gốc; user/OrganizeId từ session.', irreversible: true,
    },
  ],
  'nhap-vien': [
    {
      action: 'EnterArea', title: 'Bệnh nhân vào khu (EnterArea)',
      service: 'IEntryRegistrationDmnService', method: 'SavePatInArea',
      fields: [{ name: 'inareaReq', label: 'Thông tin vào khu (patInAreaRequestDto JSON: zyh, rq, wzjb, cwCode, ysgh, ysmc, bq)', type: 'json', required: true, placeholder: '{"zyh":"...","rq":"2026-12-17 08:00:00","wzjb":"...","cwCode":"...","ysgh":"...","ysmc":"...","bq":"..."}' }],
      note: 'EntryRegistrationController.EnterArea gốc (qqlx=0); OrganizeId/user từ session. Kiểm giường trống bằng ValidationBedIsUse ở form dưới trước khi ghi.', irreversible: true,
    },
    {
      action: 'SaveChangeArea', title: 'Chuyển khu bệnh nhân (SaveChangeArea)',
      service: 'IEntryRegistrationDmnService', method: 'SaveChangeAreaPatInfo',
      fields: [{ name: 'patChangeAreaRequestDto', label: 'Thông tin chuyển khu (patChangeAreaRequestDto JSON: zyh, rqrq, cwCode, wzjb, ysgh, ysmc, lastcwCode, WardCode, DeptCode)', type: 'json', required: true, placeholder: '{"zyh":"...","rqrq":"2026-12-17 08:00:00","cwCode":"...","wzjb":"...","ysgh":"...","ysmc":"...","lastcwCode":"...","WardCode":"...","DeptCode":"..."}' }],
      note: 'EntryRegistrationController.EnterArea gốc (qqlx≠0); OrganizeId/user từ session.', irreversible: true,
    },
    {
      action: 'ChangeBed', title: 'Chuyển giường (ChangeBed)',
      service: 'IEntryRegistrationDmnService', method: 'ChangeBed',
      fields: [{ name: 'reqDto', label: 'Yêu cầu chuyển giường (patBedRequestDto JSON: zyh, bedCode)', type: 'json', required: true, placeholder: '{"zyh":"...","bedCode":"..."}' }],
      note: 'EntryRegistrationController.ChangeBed gốc.', irreversible: true,
    },
  ],
  'truyen-dich': [
    {
      action: 'StartInfusion', title: 'Bắt đầu truyền dịch (StartInfusion)',
      service: 'IInfusionApp', method: 'StartInfusion',
      fields: [
        { name: 'tags', label: 'Mã chai truyền (tags — List<long> JSON)', type: 'json', required: true, placeholder: '[1,2]' },
        { name: 'seatNum', required: true, label: 'Số ghế (seatNum)' },
      ],
      note: 'InfusionController.StartInfusion gốc; startDateTime = thời điểm gửi như controller gốc (DateTime.Now).', irreversible: true,
    },
    {
      action: 'EndInfusion', title: 'Kết thúc truyền dịch (EndInfusion)',
      service: 'IInfusionApp', method: 'EndInfusion',
      fields: [{ name: 'tags', label: 'Mã chai truyền (tags — List<long> JSON)', type: 'json', required: true, placeholder: '[1,2]' }],
      note: 'InfusionController.EndInfusion gốc; endDateTime = thời điểm gửi.', irreversible: true,
    },
    {
      action: 'Grouping', title: 'Nhóm chai truyền (Grouping)',
      service: 'IInfusionApp', method: 'Grouping',
      fields: [
        { name: 'tags', label: 'Mã chai truyền (tags JSON)', type: 'json', required: true, placeholder: '[1,2]' },
        { name: 'groupNo', label: 'Số nhóm (groupNo)', required: true },
      ],
      note: 'InfusionController.Grouping gốc.',
    },
    {
      action: 'SetSeatNum', title: 'Gán số ghế (SetSeatNum)',
      service: 'IInfusionApp', method: 'SetSeatNum',
      fields: [
        { name: 'tag', label: 'Mã chai truyền (tag)', type: 'number', required: true },
        { name: 'seatNum', label: 'Số ghế (seatNum)', required: true },
      ],
      note: 'InfusionController.SetSeatNum gốc.',
    },
    {
      action: 'SubmitExec', title: 'Thực hiện truyền dịch (SubmitExec)',
      service: 'IMzsyzxxxRepo', method: 'Exec',
      fields: [
        { name: 'syIds', label: 'Mã thực hiện (syIds — List<long> JSON)', type: 'json', required: true, placeholder: '[1,2]' },
        { name: 'seatNum', required: true, label: 'Số ghế (seatNum)' },
        { name: 'zt', required: true, label: 'Hiệu lực (zt)', options: [{ value: '', label: '— Chọn hiệu lực —' }, { value: '1', label: '1 — Hiệu lực' }, { value: '0', label: '0 — Không hiệu lực' }] },
        { name: 'dispenser', required: true, label: 'Người phát thuốc (dispenser)' },
        { name: 'executor', required: true, label: 'Người thực hiện (executor)' },
        { name: 'sykssj', label: 'Bắt đầu (sykssj)', type: 'datetime' },
        { name: 'syjssj', label: 'Kết thúc (syjssj)', type: 'datetime' },
        { name: 'remark', label: 'Ghi chú (remark)', type: 'textarea' },
      ],
      note: 'InfusionController.SubmitExec gốc (IMzsyzxxxRepo.Exec + OrganizeId từ session).', irreversible: true,
    },
    {
      action: 'CancelExec', title: 'Thu hồi thực hiện truyền dịch (CancelExec)',
      service: 'IMzsyzxxxRepo', method: 'CanCelExec',
      fields: [{ name: 'syIds', label: 'Mã thực hiện (syIds — List<string> JSON)', type: 'json', required: true, placeholder: '["1","2"]' }],
      note: 'InfusionController.CancelExec gốc; OrganizeId từ session.',
    },
  ],
  'don-thuoc': [
    {
      action: 'cancelSinglePres', title: 'Hủy đơn thuốc (cancelSinglePres)',
      service: 'IMedicalRecordDmnService', method: 'cancelSinglePres',
      fields: [mzh, { name: 'cfId', label: 'Mã đơn thuốc (cfId)', required: true }],
      note: 'MedicalRecordController.cancelSinglePres gốc; OrganizeId từ session.', irreversible: true,
    },
    {
      action: 'sendSinglePresToHis', title: 'Gửi đơn thuốc sang HIS (sendSinglePresToHis)',
      service: 'IMedicalRecordDmnService', method: 'sendPresToHis',
      fields: [mzh, { name: 'cfId', label: 'Mã đơn thuốc (cfId, trống = tất cả)' }],
      note: 'MedicalRecordController.sendSinglePresToHis gốc; opr từ session.', irreversible: true,
    },
  ],
  'chi-dinh': [
    {
      action: 'StopSubmitForm', title: 'Dừng y lệnh (StopSubmitForm)',
      service: 'IDoctorserviceDmnService', method: 'AdviceStop',
      fields: [
        { name: 'yzId', label: 'Mã y lệnh (yzId)', required: true },
        { name: 'tzsj', label: 'Thời gian dừng (tzsj)', type: 'datetime' },
        { name: 'yzlx', label: 'Loại y lệnh (yzlx)' },
        zyh,
        { name: 'iszt', label: 'Y lệnh tạm thời (iszt)' },
      ],
      note: 'DoctorsAdviceController.StopSubmitForm gốc; czr (rygh)/OrganizeId từ session.', irreversible: true,
    },
    {
      action: 'DelForm', title: 'Xóa y lệnh chưa duyệt (DelForm)',
      service: 'IDoctorserviceDmnService', method: 'AdviceDel',
      fields: [
        { name: 'yzId', label: 'Mã y lệnh (yzId)', required: true },
        { name: 'yzlx', label: 'Loại y lệnh (yzlx)' },
        zyh,
        { name: 'iszt', label: 'Y lệnh tạm thời (iszt)' },
        { name: 'conflinktoOR', label: 'Liên kết OR (conflinktoOR, gốc đọc AppConfig EnableLinkToOR)' },
      ],
      note: 'DoctorsAdviceController.DelForm gốc; OrganizeId từ session.', irreversible: true,
    },
    {
      action: 'RegistTzyz', title: 'Đăng ký y lệnh tạm thời (RegistTzyz)',
      service: 'IDoctorserviceDmnService', method: 'RegistTzyz',
      fields: [
        { name: 'yzId', label: 'Mã y lệnh (yzId)', required: true },
        { name: 'yzlb', label: 'Loại y lệnh (yzlb)', options: [{ value: '', label: '— Chọn loại y lệnh —' }, { value: 'Tạm thời', label: 'Tạm thời' }, { value: 'Dài hạn', label: 'Dài hạn' }] },
        zyh,
      ],
      note: 'DoctorsAdviceController.RegistTzyz gốc; OrganizeId từ session.', irreversible: true,
    },
  ],
  'sinh-hieu': [
    {
      action: 'SubmitForm', title: 'Lưu sinh hiệu (SubmitForm)',
      service: 'IInpatientVitalSignsRepo', method: 'SubmitForm',
      fields: [
        { name: 'entity', label: 'Sinh hiệu (InpatientVitalSignsEntity JSON: zyh, rq, sj bắt buộc)', type: 'json', required: true, placeholder: '{"zyh":"...","rq":"2026-12-17","sj":8}' },
        { name: 'keyValue', label: 'Khóa chính khi sửa (keyValue, trống = thêm mới)' },
      ],
      note: 'InpatientVitalSignsController.SubmitForm gốc.',
    },
    {
      action: 'DeleteForm', title: 'Xóa sinh hiệu (DeleteForm)',
      service: 'IInpatientVitalSignsRepo', method: 'DeleteForm',
      fields: [{ name: 'keyValue', label: 'Khóa chính (keyValue)', required: true }],
      note: 'InpatientVitalSignsController.DeleteForm gốc.',
    },
  ],
  'di-ung': [
    {
      action: 'SaveAllergyInfo', title: 'Lưu thông tin dị ứng (SaveAllergyInfo)',
      service: 'IAllergyManageDmnService', method: 'SaveAllergyInfo',
      fields: [{ name: 'entity', label: 'Dị ứng (AllergyEntity JSON: blh, xm, sex, xmCode, xmmc, Result, Remark, mzzybz, gmlx, ypCode)', type: 'json', required: true, placeholder: '{"blh":"...","xm":"...","xmmc":"...","Result":"..."}' }],
      note: 'AllergyController.SaveAllergyInfo gốc; Id/OrganizeId/CreatorCode/CreatorName/CreateTime/zt tự điền từ session như controller gốc.',
    },
    {
      action: 'DeleteExecutedGmxx', title: 'Xóa thông tin dị ứng (DeleteExecutedGmxx)',
      service: 'IAllergyManageDmnService', method: 'DeleteAllergyInfo',
      fields: [{ name: 'gmxxId', label: 'Mã thông tin dị ứng (gmxxId)', required: true }],
      note: 'AllergyController.DeleteExecutedGmxx gốc; OrganizeId/UserCode/UserName từ session.',
    },
  ],
  'hoi-chan': [
    {
      action: 'Updatesqzt', title: 'Cập nhật trạng thái hội chẩn (Updatesqzt)',
      service: 'IClinicApplyRepo', method: 'Updatesqzt',
      fields: [
        { name: 'Id', label: 'Mã đơn hội chẩn (id)', required: true },
        { name: 'sqzt', label: 'Trạng thái (sqzt)', type: 'number', required: true, options: [{ value: '', label: '— Chọn trạng thái —' }, { value: '1', label: '1 — Chờ xác nhận' }, { value: '2', label: '2 — Đang khám bệnh' }, { value: '3', label: '3 — Đã kết thúc' }, { value: '4', label: '4 — Đã trả lại' }] },
      ],
      note: 'ClinicApplyController.Updatesqzt gốc; OrganizeId từ session. Accept/Back/EnterMetting gốc gọi API phòng khám từ xa bên ngoài (SiteConmonAPI) — chưa có endpoint tương đương, không giả lập.',
    },
  ],
  'lich-hen-phong-kham': [
    {
      action: 'SaveYy', title: 'Lưu đặt hẹn khám (SaveYy)',
      service: 'IBespeakRegisterApp', method: 'SaveYY',
      fields: [
        { name: 'yyId', label: 'Mã hẹn (yyId, trống = mới)' },
        { name: 'brId', label: 'Mã bệnh nhân (brId)', required: true },
        { name: 'blh', label: 'Số bệnh án (blh)' },
        { name: 'zjlx', label: 'Loại giấy tờ (zjlx)', type: 'number' },
        { name: 'zjh', label: 'Số giấy tờ (zjh)' },
      ],
      note: 'BespeakRegisterManageController.SaveYy gốc.',
    },
    {
      action: 'CancelYy', title: 'Hủy đặt hẹn khám (CancelYy)',
      service: 'IMzyyghRepo', method: 'DeleteById',
      fields: [{ name: 'id', label: 'Mã hẹn (yyId)', required: true }],
      note: 'BespeakRegisterManageController.CancelYy gốc.',
    },
  ],
  'dang-ky-kham': [
    {
      action: 'SaveYy', title: 'Lưu đặt hẹn khám (SaveYy)',
      service: 'IBespeakRegisterApp', method: 'SaveYY',
      fields: [
        { name: 'yyId', label: 'Mã hẹn (yyId, trống = mới)' },
        { name: 'brId', label: 'Mã bệnh nhân (brId)', required: true },
        { name: 'blh', label: 'Số bệnh án (blh)' },
        { name: 'zjlx', label: 'Loại giấy tờ (zjlx)', type: 'number' },
        { name: 'zjh', label: 'Số giấy tờ (zjh)' },
      ],
      note: 'BespeakRegisterManageController.SaveYy gốc.',
    },
    {
      action: 'CancelYy', title: 'Hủy đặt hẹn khám (CancelYy)',
      service: 'IMzyyghRepo', method: 'DeleteById',
      fields: [{ name: 'id', label: 'Mã hẹn (yyId)', required: true }],
      note: 'BespeakRegisterManageController.CancelYy gốc.',
    },
  ],
};

/** Tra action ghi theo slug trang + tên action gốc; null nếu ngoài allowlist. */
export function findCisWriteAction(slug: string, action: string): CisWriteAction | null {
  return CIS_WRITE_ACTIONS[slug]?.find((a) => a.action === action) ?? null;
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
    if (f.type === 'json') {
      try { args[f.name] = JSON.parse(raw); } catch { return { error: `JSON không hợp lệ ở trường: ${f.label}` }; }
    } else if (f.type === 'number') {
      const n = Number(raw);
      if (!Number.isFinite(n)) return { error: `Số không hợp lệ ở trường: ${f.label}` };
      args[f.name] = n;
    } else {
      args[f.name] = raw;
    }
  }
  return { args };
}

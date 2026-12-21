import { z } from 'zod';
import { formatCellValue } from '@his-next/i18n';

/**
 * Bệnh án EMR chỉ-đọc (dot-144 parity) — nối endpoint Manage 8016 sẵn có
 * đúng action/controller gốc .NET EMR:
 * - PatInfoController → MedicalBl/MedicalCenterPatInfo (danh sách BN nội trú)
 * - PatInfo/Blctgl đọc chẩn đoán → MedicalBl/MedicalCenterDiaglist
 * - Cây văn bản bệnh án → MedicalBl/MedicalCenterBlwsTree
 * - MRHomePageController đọc trang bìa → MedicalHome/MedicalHomeRecord
 * - MedRecordTemplateController đọc mẫu → MedicalBl/MedicalblmbRecord
 * Probe-gate 2026-12-15: PatInfo 1 BN (zyh 01000), Diaglist 1, BlwsTree 7
 * nút, mẫu 14; MedicalHomeRecord zyh 01000 trả 40004 (chưa có trang bìa
 * BASY) — BFF trả rỗng trung thực, không bịa dữ liệu. Nội dung nguyên văn
 * API trả (kể cả tiếng Trung trong tên văn bản/mẫu), không tự dịch/sửa.
 */

// dot-2074 (mẫu dot-2073 nullableStr): chỉ chuỗi thật (nguyên văn)
// + số hữu hạn mới thành chuỗi — bool/Infinity/NaN từng thành mã/tên
// giả ('true'/'Infinity'), object/mảng từng ném vỡ cả danh sách vì
// 1 dòng. Sai kiểu thành null (thiếu), null/thiếu giữ nguyên.
const nullableStr = z
  .unknown()
  .optional()
  .transform((v): string | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : null,
  );
// dot-2074: chỉ số hữu hạn thật giữ nguyên — Infinity/NaN từng lọt
// thành giá/tỉ lệ/điểm giả (JSON hóa null lặng lẽ), chuỗi/bool/
// object/mảng từng ném vỡ cả danh sách. Sai kiểu thành null.
const nullableNum = z
  .unknown()
  .optional()
  .transform((v): number | null | undefined =>
    v === null || v === undefined
      ? v
      : typeof v === 'number' && Number.isFinite(v)
        ? v
        : null,
  );
// dot-2074: mã/trạng thái chuỗi|số giữ nguyên kiểu (chuỗi nguyên
// văn, số hữu hạn) — bool/Infinity/NaN/object/mảng thành null thay
// mã giả 'true'/'Infinity' hoặc ném vỡ cả danh sách.
const nullableStrNum = z
  .unknown()
  .optional()
  .transform((v): string | number | null | undefined =>
    v === null || v === undefined || typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
      ? (v as string | number | null | undefined)
      : null,
  );

// dot-2222 (partial-fix174, đảo lọc lặng dot-2120; mẫu web-or
// dot-2218): spec .NET trực tiếp WebAPI.Manage — mọi endpoint dùng
// helper này trả BusResult<List<Entity/VO>> (LISController
// HisDoctor/HisDiagnose/HisOperationQuery, MedicalDoctorsAdvice-
// Controller.GetDoctorAdviceRecore, MedicalBlController
// MedicalCenterPatInfo/Diaglist/BlwsTree, MRQCScoreController.
// GetMrqcScore) hoặc wrapper List<...> lồng (MedicalBllxItemVo.
// bllxRecord, MedicalBlMbItemVo.blmbRecord, MedicalBllxMbTreeVo.
// bllxmbRecord), service dựng list từ GetListBySqlQuery/FindAll —
// phần tử luôn là object entity/VO, không bao giờ null/số/chuỗi/
// mảng/bool; các VO/entity không có [Required], field string/num
// nullable thật (vd RYLXDH null) đã qua guard nullable* cũ, nên
// dòng hợp lệ không bao giờ trượt rowSchema. Lọc lặng (dot-2120)
// biến payload lệch spec thành danh sách thiếu dòng giả thành công
// (BN/chẩn đoán/y lệnh/mẫu/điểm QC mất dòng không dấu vết). Nay
// fail-closed tường minh: bất kỳ dòng lệch nào cũng ném lỗi để
// route BFF trả 502 sẵn có. Rỗng thật [] giữ nguyên,
// .nullable()/.optional() ở caller giữ nguyên; không siết tầng
// field trong vòng này. baseApiTypedRows (BaseAPI/catalog) đã đảo
// fail-closed tương tự ở dot-2224.
export function typedRows<T>(rowSchema: z.ZodType<T, z.ZodTypeDef, unknown>) {
  return z.array(rowSchema);
}

export const MedicalPatientSchema = z
  .object({
    DeptCode: nullableStr, DeptName: nullableStr, BedCode: nullableStr, BedName: nullableStr,
    Xm: nullableStr, Sex: nullableStr, Age: nullableStr, Ryrq: nullableStr, Cyrq: nullableStr,
    HealthCardNo: nullableStr, Zyh: nullableStr, Fylb: nullableStr, TotalFee: nullableNum,
    RyysGh: nullableStr, Zyys: nullableStr, Zzys1: nullableStr, Zrys: nullableStr,
    Sfzh: nullableStr, Csrq: nullableStr, Csd: nullableStr,
    Lxrxm: nullableStr, Lxrdh: nullableStr, Lxrdz: nullableStr, Gzdwjdz: nullableStr,
    Bazt: nullableStr, Ylzh: nullableStr, Sbkh: nullableStr,
  })
  .passthrough();
export type MedicalPatient = z.infer<typeof MedicalPatientSchema>;

export const MedDiagSchema = z
  .object({
    Zyh: nullableStr, ZdOrder: nullableStr, ZdType: nullableStr,
    Zddm: nullableStr, Zdmc: nullableStr, Zdrq: nullableStr, Zdys: nullableStr,
  })
  .passthrough();
export type MedDiag = z.infer<typeof MedDiagSchema>;

export const MedRecordTreeSchema = z
  .object({
    Id: nullableStr, Blzt: nullableStrNum, Blmc: nullableStr, ParentId: nullableStr,
    Bllx: nullableStr, Zyh: nullableStr, BlId: nullableStr, MbId: nullableStr,
    Doccode: nullableStr, Docname: nullableStr, Blrq: nullableStr, Mblj: nullableStr,
    IsRoot: nullableStr,
  })
  .passthrough();
export type MedRecordTreeNode = z.infer<typeof MedRecordTreeSchema>;

export const BlmbRecordSchema = z
  .object({
    Id: nullableStr, OrganizeId: nullableStr, Mbbm: nullableStr, Mbmc: nullableStr,
    BllxId: nullableStr, Bllxmc: nullableStr, Mblj: nullableStr, Bllx: nullableStr,
  })
  .passthrough();
export type BlmbRecord = z.infer<typeof BlmbRecordSchema>;
// dot-2222: MedicalBlDmnService.MedicalblmbRecord chỉ gán
// blmbRecord khi Count>0 — 0 mẫu thật serialize thành null, đó
// là rỗng hợp lệ chứ không phải lệch spec; quy về [] thay vì
// 502 giả. Giá trị khác không phải mảng / dòng rác vẫn
// fail-closed qua typedRows.
// dot-2271: thiếu khóa không thể xảy ra — WebAPI.Manage
// Program.cs NullValueHandling.Ignore bị comment (mặc định
// Include), VO MedicalBlMbItemVo.blmbRecord (MedicalBllxItemVo
// .cs:32) không [JsonIgnore]; khóa luôn hiện diện. Thiếu khóa
// là lệch spec -> fail-closed (.nullable()) thay rỗng giả.
export const BlmbDataSchema = z
  .object({ blmbRecord: typedRows(BlmbRecordSchema).nullable().transform((rows) => rows ?? []) })
  .passthrough();

/** Trang bìa BASY — object tự do, hiển thị cặp trường/giá trị nguyên văn. */
export const MedicalHomeSchema = z.record(z.string(), z.unknown());

export const DEFAULT_ZYH = '01000';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface PatientQuery { ksrq: string; jsrq: string; srz: string; brbz: string }

/** Mặc định khoảng rộng để thấy BN demo nhập viện 2024; user lọc lại được. */
export function parsePatientQuery(params: URLSearchParams): PatientQuery | null {
  const ksrq = params.get('ksrq') ?? '2020-01-01';
  const jsrq = params.get('jsrq') ?? '2026-12-31';
  if (!DATE_RE.test(ksrq) || !DATE_RE.test(jsrq) || ksrq > jsrq) return null;
  return { ksrq, jsrq, srz: (params.get('srz') ?? '').trim(), brbz: (params.get('brbz') ?? '').trim() };
}

export function parseZyhQuery(params: URLSearchParams): { zyh: string } | null {
  const zyh = (params.get('zyh') ?? DEFAULT_ZYH).trim();
  if (!zyh || zyh.length > 32) return null;
  return { zyh };
}

/** Lọc mẫu theo loại bệnh án (bllx) + từ khóa mã/tên mẫu, phía BFF. */
export function filterTemplates(rows: BlmbRecord[], bllx: string, keyword: string): BlmbRecord[] {
  const kw = keyword.trim().toLowerCase();
  return rows.filter(
    (r) =>
      (!bllx || r.Bllx === bllx) &&
      (!kw || [r.Mbbm, r.Mbmc, r.Bllxmc].some((v) => v?.toLowerCase().includes(kw))),
  );
}

/** Nhóm cây văn bản: nút gốc kèm văn bản con thật (IsRoot=0, có BlId). */
export function groupRecordTree(nodes: MedRecordTreeNode[]) {
  const roots = nodes.filter((n) => n.IsRoot === '1');
  const docs = nodes.filter((n) => n.IsRoot !== '1');
  return { roots, docs };
}

export function sexLabel(sex: string | null | undefined): string {
  if (sex === '1') return 'Nam';
  if (sex === '2') return 'Nữ';
  return sex ?? '';
}

/**
 * dot-1425 nhãn trạng thái cục bộ EMR (formatter chung @his-next/i18n chỉ có
 * zt 0/1 + ghzt 0/2; allowed-path vòng này không sửa packages). Căn cứ gốc:
 * - ghzt=1 'Đã thu phí': ParityService.cs:13 (mz_gh.ghzt 0=chưa thu,1=đã
 *   thu,2=đã hủy) + BookingService.Reg ghzt='1' kèm jsrq=now + view Sett
 *   OutpatientReg2018 1='Đã quyết toán' (0/2 giữ nhãn formatter chung).
 * - blzt 0/1 'Chưa ký'/'Đã ký': formatter cột Blzt cây văn bản gốc EMR
 *   (PatMedRecordList.cshtml + Outpatient/Index.cshtml); đây là trạng thái
 *   văn bản meddocsrelation, KHÔNG phải tham số lọc blzt (=RecordStu).
 * - RecordStu 0..3: EnumRecordStu (EMR EnumDB.cs) wtj/ytj/th/yqs — trường
 *   thật của PatListVO/PAT_COLS; dot-1439 home đọc thẳng RecordStu
 *   (bazt không có trường/enum gốc, đã bỏ khỏi home).
 */
const EMR_STATUS_LABELS: Record<string, Record<string, string>> = {
  ghzt: { '1': 'Đã thu phí' },
  blzt: { '0': 'Chưa ký', '1': 'Đã ký' },
  recordstu: { '0': 'Chưa nộp', '1': 'Đã nộp', '2': 'Trả lại', '3': 'Đã nhận' },
  // dot-1529 chi tiết cấu trúc Bljgh: Sybz formatter lưới gốc
  // 1='Có', còn lại 'Không' (EnumSybz Y=1/N=0 — chỉ map 1/0 chắc
  // chắn, giá trị lạ giữ mã thô); Element_Type theo EnumBlys
  // (EnumDB.cs, backend SubmitForm cũng suy Element_Type_Name từ
  // enum này), giá trị ngoài -1..6 giữ mã thô.
  sybz: { '1': 'Có', '0': 'Không' },
  element_type: {
    '-1': 'Danh mục', '0': 'Văn bản', '1': 'Danh sách thả xuống',
    '2': 'Danh sách thả xuống nhiều chọn', '3': 'Ngày (yyyy-MM-dd)',
    '4': 'Giờ (HH:mm)', '5': 'Ngày giờ (yyyy-MM-dd HH:mm)', '6': 'Số',
  },
};

export function cellText(v: unknown, key?: string): string {
  // dot-2056: nhãn trạng thái chỉ khớp mã scalar (mảng ['1'] trước đây
  // khớp giả '1 — Đã thu phí', mã đệm ' 1 ' lại trượt); trắng/Infinity
  // coi như thiếu thay vì hiện thô. Bool/object qua formatCellValue
  // (dot-2057: object '—', bool sai lớp key '—').
  const code =
    typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : null;
  if (code === '') return '—';
  if (code !== null && key) {
    const label = EMR_STATUS_LABELS[key.toLowerCase()]?.[code];
    if (label) return `${code} — ${label}`;
  }
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  return formatCellValue(v, key);
}

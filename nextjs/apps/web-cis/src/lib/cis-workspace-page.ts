/**
 * dot-2205 partial-fix158 (verify198): kiểm payload CisWorkspace
 * fail-closed theo từng method generic, thay safeCount(records,
 * list.length) lọc/lùi/nâng tổng lặng + bọc vô hướng/{rows hỏng}
 * thành 1 dòng giả.
 *
 * Spec đối chiếu trực tiếp .NET/BFF cho cả 38 slug CIS_WORKSPACES:
 * - CisController.Invoke (CIS.API): method có param Pagination ->
 *   data = { rows = result, total = pagination.total,
 *   page = pagination.page, records = pagination.records };
 *   method không Pagination -> data = result ?? { ok: true }
 *   (sentinel đúng 1 khóa khi result null). Bind tạo Pagination
 *   { rows: 20, page: 1 } từ args CisWorkspace gửi cố định
 *   rows:20/page:1 (pickInvokeArgs giữ nguyên), records mặc định 0
 *   (Pagination ctor), total = records>0 ? ceil(records/rows) : 0.
 * - 'counted-pagination' (20 slug): impl trả QueryWithPage/
 *   PageSlice (DmnServiceBase/RepositoryBase) Skip(0).Take(20),
 *   records = all.Count — rows.length = min(20, records) xác định
 *   duy nhất ở trang 1; rỗng thật rows=[]/records=0/total=0 hợp lệ.
 *   Method: GetInPatSearchPaginationList, GetTodayValidService,
 *   GetPatientGmxxList, skintesfrom, GetGridJson (điện tử),
 *   GetQueue (overload Pagination thắng Score của CisController:
 *   +1 pagination so overload còn lại, keyword +2 cả hai),
 *   GetClinicApplyGridJson, GetDetailGridJson,
 *   QueryExecDetailGridJson, GetProductStorage,
 *   GetPatientVisitList, GetOutpatientDetailGridJson,
 *   SelectKhAndXm, GetGridList (dinh dưỡng), SelectVisitDeptSet,
 *   SelectSysBespeakregister (overload Pagination; BFF còn tiêm
 *   keyword='' khi vắng).
 * - 'uncounted-pagination' (bao-cao, sinh-hieu): ReportList và
 *   IInpatientVitalSignsRepo.GetPaginationList nhận Pagination
 *   nhưng impl FindList không truyền pagination nên records/total
 *   giữ nguyên 0 và rows là toàn bộ danh sách (có thể >20). Tổng
 *   hiển thị = rows.length suy từ chính danh sách thật, không
 *   safeCount nâng records=0; records/total khác 0 là lệch spec
 *   đã đối chiếu -> lỗi tường minh, không đoán tổng mới.
 * - 'list' (14 slug): impl trả List/IList<VO|Entity> không
 *   Pagination (GetOperationPatSearchList,
 *   GetLossProfitReasonListByType, GetWardTree, GetStaffListByOrg,
 *   GetPatTree, SelectTemplateList, GetTemplateListByType,
 *   SelectCfTemplateList, GetListByOrg, SelectConsultList,
 *   GetSfxmZxksSelectJson) — data mảng object, hoặc sentinel
 *   {ok:true} khi result null (rỗng thật). Tổng = độ dài mảng.
 * - 'string-list' (don-thuoc): getdzcfnrxs trả List<string>
 *   (select top 1 mzh) — phần tử chuỗi hoặc null (cột DB null),
 *   bọc {value} như cũ; sentinel {ok:true} là rỗng thật.
 * - 'dto' (chi-dinh-xet-nghiem): GetJcDtxdmc trả YCYL_DtxdscDTO
 *   qua FirstOrDefault — 1 object (field string nullable giữ
 *   nguyên) hoặc sentinel {ok:true} khi không thấy (rỗng thật,
 *   trước đây hiện 1 dòng {ok:true} tổng 1 giả).
 *
 * Trước đây mọi shape còn lại (data vô hướng/false/0/'', {rows:
 * không-mảng}, records chuỗi/thập phân/âm/nhỏ hơn số dòng/thiếu
 * hẳn, mảng trần cho method Pagination, object trần cho method
 * list) đều thành danh sách/tổng giả im lặng. Nay lệch invariant
 * nào -> null để CisWorkspace báo lỗi tường minh. Field trong
 * dòng (nullable thật, cây children lồng) giữ nguyên chuẩn hoá
 * hiển thị cũ; không có trang >1 ở CisWorkspace nên không có ca
 * trang vượt cuối — trang 1 ngắn hơn records là mất dòng.
 */
export type CisWorkspacePageKind =
  | 'counted-pagination'
  | 'uncounted-pagination'
  | 'list'
  | 'string-list'
  | 'dto';

export interface CisWorkspacePage {
  rows: Record<string, unknown>[];
  total: number;
}

/** CisWorkspace gửi cố định rows:20/page:1 (xem CisWorkspace.tsx). */
export const CIS_WORKSPACE_PAGE_SIZE = 20;

const COUNTED_PAGINATION_SLUGS: ReadonlySet<string> = new Set([
  'benh-an-goc',
  'chi-dinh',
  'di-ung',
  'dieu-duong-ngoai-tru',
  'don-thuoc-dien-tu',
  'hang-doi',
  'hoi-chan',
  'in-an-dieu-tri',
  'in-an-ngoai-le',
  'kho-khoa',
  'lich-hen-phong-kham',
  'nghiep-vu-chinh',
  'nhap-vien',
  'tra-cuu-ngoai-tru',
  'truyen-dich',
  'tu-van-dinh-duong',
  'danh-sach-benh-nhan',
  'kham-benh',
  'danh-muc',
  'quan-ly-dat-lich',
]);

const UNCOUNTED_PAGINATION_SLUGS: ReadonlySet<string> = new Set([
  'bao-cao',
  'sinh-hieu',
]);

const LIST_SLUGS: ReadonlySet<string> = new Set([
  'chi-dinh-phau-thuat',
  'chuan-bi-thuoc',
  'duyet-y-lenh',
  'he-thong',
  'in-an',
  'mau-benh-an',
  'mau-chi-dinh',
  'mau-don-thuoc',
  'thuc-hien-y-lenh',
  'tra-thuoc-noi-tru',
  'tu-dien-phu',
  'tu-van-benh-nhan',
  'loai-xet-nghiem',
  'vat-ly-tri-lieu',
]);

/** Phân loại payload theo slug đã đối chiếu spec; slug lạ -> null. */
export function cisWorkspacePageKind(slug: string): CisWorkspacePageKind | null {
  const key = slug.trim();
  if (COUNTED_PAGINATION_SLUGS.has(key)) return 'counted-pagination';
  if (UNCOUNTED_PAGINATION_SLUGS.has(key)) return 'uncounted-pagination';
  if (LIST_SLUGS.has(key)) return 'list';
  if (key === 'don-thuoc') return 'string-list';
  if (key === 'chi-dinh-xet-nghiem') return 'dto';
  return null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isCount(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

/** Sentinel Invoke result null: đúng 1 khóa ok=true. */
function isOkSentinel(v: unknown): boolean {
  if (!isRecord(v)) return false;
  const keys = Object.keys(v);
  return keys.length === 1 && keys[0] === 'ok' && v.ok === true;
}

function objectRows(v: unknown): Record<string, unknown>[] | null {
  if (!Array.isArray(v)) return null;
  for (const row of v) {
    if (!isRecord(row)) return null;
  }
  return v as Record<string, unknown>[];
}

/**
 * Payload data của /api/cis/invoke cho slug đã cho, đã kiểm
 * invariant theo method gốc; lệch spec -> null (không lọc dòng,
 * không lùi/nâng/trunc tổng, không bọc vô hướng thành dòng giả).
 */
export function cisWorkspacePageState(
  slug: string,
  data: unknown,
): CisWorkspacePage | null {
  const kind = cisWorkspacePageKind(slug);
  if (!kind) return null;

  if (kind === 'counted-pagination' || kind === 'uncounted-pagination') {
    if (!isRecord(data)) return null;
    const { rows: rawRows, total, page, records } = data;
    const rows = objectRows(rawRows);
    if (!rows || !isCount(records) || !isCount(total)) return null;
    // Bind echo đúng trang 1 CisWorkspace đã gửi.
    if (page !== 1) return null;
    if (kind === 'uncounted-pagination') {
      // FindList không đặt records: wrapper luôn records/total = 0,
      // rows toàn bộ danh sách thật (không trần 20).
      if (records !== 0 || total !== 0) return null;
      return { rows, total: rows.length };
    }
    if (total !== (records === 0 ? 0 : Math.ceil(records / CIS_WORKSPACE_PAGE_SIZE))) {
      return null;
    }
    // QueryWithPage trang 1: đúng min(20, records) dòng, không
    // ngắn hơn (mất dòng) cũng không nhiều hơn records.
    if (rows.length !== Math.min(CIS_WORKSPACE_PAGE_SIZE, records)) return null;
    return { rows, total: records };
  }

  if (kind === 'list') {
    if (isOkSentinel(data)) return { rows: [], total: 0 };
    const rows = objectRows(data);
    return rows ? { rows, total: rows.length } : null;
  }

  if (kind === 'string-list') {
    if (isOkSentinel(data)) return { rows: [], total: 0 };
    if (!Array.isArray(data)) return null;
    const rows: Record<string, unknown>[] = [];
    for (const item of data) {
      if (typeof item !== 'string' && item !== null) return null;
      rows.push({ value: item });
    }
    return { rows, total: rows.length };
  }

  // dto: 1 object thật, hoặc sentinel không-thấy là rỗng thật.
  if (isOkSentinel(data)) return { rows: [], total: 0 };
  return isRecord(data) ? { rows: [data], total: 1 } : null;
}

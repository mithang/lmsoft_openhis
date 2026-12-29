/**
 * Ủy quyền cơ sở cho ứng dụng — dot-3347 (parity nhóm A).
 *
 * Đối chiếu gốc Base Web: Application/Index nút "Ủy quyền cơ sở" mở
 * Application/Organizes?keyValue=<Id ứng dụng>: cây checkbox
 * Organize/GetAuthOrganizeList?appid=<Id> (mọi tổ chức zt='1',
 * checkstate = Count tổ chức đã ủy quyền cho ứng dụng), lưu bằng
 * Application/UpdateAuthOrganizeList {keyValue, orgList}, kèm hai nút
 * AuthAllOrganize / AuthCancelAllOrganize. Bản Next trước đây trang
 * /ung-dung/co-so chỉ có lưới CRUD ứng dụng + cấp/thu tất cả, thiếu
 * chọn từng cơ sở nên không sửa được ủy quyền một phần.
 *
 * Spec backend HOSP.API (cùng contract BFF /api/base):
 * - Application_GetGridJson: ISysApplicationRepo.GetList() mảng trần
 *   SysApplicationEntity, BFF kind 'paged' chuẩn hóa thành
 *   {rows,total,page,records} + count=rows.length.
 * - Organize_GetAuthOrganizeList (có appid, bản Areas/Base Web):
 *   List<Node> mảng trần, Node(id=Org.Id, text=Org.Name,
 *   value=Org.Code, parentId=null, checkstate=Count đã ủy quyền,
 *   showcheck=true); BFF kind 'rows' + count=data.length.
 * - Application_UpdateAuthOrganizeList: PList(orgList) mảng chuỗi;
 *   domain SysApplicationDmnService.UpdateAuthOrganizeList ném lỗi
 *   khi orgList rỗng (gốc cũng vậy) — bỏ chọn hết phải dùng
 *   AuthCancelAllOrganize, không lưu danh sách rỗng giả thành công.
 *
 * Parser fail-closed như parseHeldRoles (dot-2159): data/count lệch
 * shape, dòng rác, thiếu Id, trùng Id, checkstate không phải số
 * nguyên >= 0 đều trả null để UI hiện lỗi tường minh, không hiện
 * danh sách thiếu/rỗng giả rồi lưu đè ủy quyền thật. [] thật giữ.
 */

export interface AppOption {
  id: string;
  name: string;
  host: string | null;
  zt: string | null;
}

export interface AuthOrgNode {
  id: string;
  name: string;
  code: string | null;
  checked: boolean;
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Chuỗi nullable theo entity: string/null/thiếu hợp lệ, kiểu khác là rác. */
function nullableText(v: unknown): string | null | undefined {
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  return t === '' ? null : t;
}

function countMatches(count: unknown, length: number): boolean {
  return typeof count === 'number' && Number.isSafeInteger(count) && count === length;
}

/** Danh sách ứng dụng cho ô chọn (Application_GetGridJson qua BFF). */
export function parseApplicationOptions(data: unknown, count: unknown): AppOption[] | null {
  const rows: unknown[] | null = Array.isArray(data)
    ? data
    : isPlainRecord(data) && Array.isArray(data.rows)
      ? data.rows
      : null;
  if (!rows || !countMatches(count, rows.length)) return null;
  // dot-3372: wrapper paged {rows,total,page,records} của BFF
  // (BasePagedSchema) trước đây bị bỏ qua metadata — total/records
  // hỏng, records < rows.length, total 0 cạnh dòng thật, page 0/lẻ
  // vẫn qua thành danh sách ứng dụng đủ giả. Metadata có mặt phải
  // đúng invariant paged; [] thật + total/records 0 + metadata
  // vắng mặt (shape cũ) giữ nguyên.
  if (isPlainRecord(data)) {
    const isPageCount = (v: unknown): v is number =>
      typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
    const { total, page, records } = data;
    if (total !== undefined && !isPageCount(total)) return null;
    if (records !== undefined && (!isPageCount(records) || records < rows.length)) {
      return null;
    }
    if (
      page !== undefined &&
      !(typeof page === 'number' && Number.isSafeInteger(page) && page >= 1)
    ) {
      return null;
    }
    if (
      total !== undefined &&
      records !== undefined &&
      (records === 0) !== (total === 0)
    ) {
      return null;
    }
  }
  const seen = new Set<string>();
  const out: AppOption[] = [];
  for (const r of rows) {
    if (!isPlainRecord(r)) return null;
    const id = typeof r.Id === 'string' ? r.Id.trim() : '';
    const name = nullableText(r.Name);
    const host = nullableText(r.Host);
    const zt = nullableText(r.zt);
    if (!id || name === undefined || host === undefined || zt === undefined) return null;
    if (seen.has(id)) return null;
    seen.add(id);
    out.push({ id, name: name ?? '(chưa đặt tên)', host, zt });
  }
  return out;
}

/** Cây cơ sở ủy quyền (Organize_GetAuthOrganizeList?appid= qua BFF). */
export function parseAuthOrgNodes(data: unknown, count: unknown): AuthOrgNode[] | null {
  if (!Array.isArray(data) || !countMatches(count, data.length)) return null;
  const seen = new Set<string>();
  const out: AuthOrgNode[] = [];
  for (const r of data) {
    if (!isPlainRecord(r)) return null;
    const id = typeof r.id === 'string' ? r.id.trim() : '';
    const name = nullableText(r.text);
    const code = nullableText(r.value);
    // checkstate backend là int Count(...): chỉ số nguyên >= 0 mới
    // hợp lệ; chuỗi/bool/lẻ/âm là lệch spec, không đoán đã ủy quyền.
    const checkstate = r.checkstate;
    // dot-3372: spec Node Organize_GetAuthOrganizeList là
    // parentId=null + showcheck=true (xem đầu file) — hai field này
    // trước đây bị bỏ qua nên node cây con/showcheck=false/hỏng vẫn
    // hiện thành cơ sở ủy quyền phẳng chọn được. Có mặt mà lệch
    // spec -> null; vắng mặt (shape cũ) và checkstate 0 thật giữ.
    if (
      (r.parentId !== undefined && r.parentId !== null) ||
      (r.showcheck !== undefined && r.showcheck !== true) ||
      !id ||
      name === undefined ||
      code === undefined ||
      typeof checkstate !== 'number' ||
      !Number.isSafeInteger(checkstate) ||
      checkstate < 0 ||
      seen.has(id)
    ) {
      return null;
    }
    seen.add(id);
    out.push({ id, name: name ?? '(chưa đặt tên)', code, checked: checkstate > 0 });
  }
  return out;
}

/**
 * Payload lưu ủy quyền từng cơ sở. Trả null khi chưa chọn ứng dụng
 * hoặc không còn cơ sở nào được chọn — domain gốc ném lỗi orgList
 * rỗng, UI phải hướng người dùng sang "Hủy tất cả" thay vì gửi lưu
 * rỗng. Id trùng/trắng cũng chặn tại đây, không gửi xuống backend.
 */
export function buildUpdateAuthPayload(
  appId: string,
  checkedOrgIds: readonly string[],
): { keyValue: string; orgList: string[] } | null {
  const keyValue = appId.trim();
  if (!keyValue) return null;
  const orgList: string[] = [];
  const seen = new Set<string>();
  for (const raw of checkedOrgIds) {
    const id = typeof raw === 'string' ? raw.trim() : '';
    if (!id || seen.has(id)) return null;
    seen.add(id);
    orgList.push(id);
  }
  if (orgList.length === 0) return null;
  return { keyValue, orgList };
}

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
 * Vòng 14 S3 (LC-036 đến LC-039) đối chiếu lại hợp đồng thật:
 * Node backend là object ẩn danh {id, text, value, parentId,
 * isexpand, complete, showcheck, checkstate, hasChildren, img,
 * ex1, code, ex3} với checkstate kiểu int (Count), không phải
 * chuỗi/boolean — parser dưới đây giữ đúng tên field chữ thường
 * và chỉ nhận số nguyên >= 0. Tham số đọc là `appid` (mã ứng
 * dụng): BFF trước đây cắt mất ở cả sanitize lẫn envelope vì
 * `appid` nằm trong danh sách khóa identity cấm, backend rơi
 * nhánh non-Areas và checkstate luôn 0; nay chỉ action này được
 * giữ appid cấp cao nhất, thiếu/trắng/trùng thì BFF trả 400.
 * AuthAllOrganize ghi dòng wildcard OrganizeId='*' nên lần đọc
 * sau mọi cơ sở zt='1' đều checkstate=1; AuthCancelAllOrganize
 * xóa mọi dòng của ứng dụng (dòng ApplicationId='*' toàn cục,
 * nếu có, vẫn làm checkstate > 0 theo SQL gốc — UI hiện đúng
 * dữ liệu đọc lại, không tự suy trạng thái).
 *
 * Parser fail-closed như parseHeldRoles (dot-2159): data/count lệch
 * shape, dòng rác, thiếu Id, trùng Id, checkstate không phải số
 * nguyên >= 0 đều trả null để UI hiện lỗi tường minh, không hiện
 * danh sách thiếu/rỗng giả rồi lưu đè ủy quyền thật. [] thật giữ.
 *
 * Vòng 16 S1 (LC-030/036..038) rà lại phía hiển thị checkstate:
 * số đếm "đã ủy quyền" phải lấy từ checkstate đã lưu đọc về, không
 * lấy từ lựa chọn đang sửa dở; sau mỗi lần ghi, trạng thái đọc lại
 * phải được đối chiếu với thao tác vừa thực hiện (lưu từng cơ sở
 * khớp đúng tập đã gửi, ủy quyền tất cả thì mọi cơ sở đều tích)
 * thay vì chỉ hiện thông báo thành công của backend — đọc lại lệch
 * thì cảnh báo rõ để người dùng kiểm tra trước khi lưu tiếp.
 */

/** Sự kiện cùng trang: nút hàng ở lưới quản trị (mục 02) ghi cấp/thu
 * quyền mọi cơ sở thành công thì phát sự kiện này để danh sách tích
 * (mục 01) tải lại checkstate thật, không hiện trạng thái cũ. */
export const APP_ORG_AUTH_CHANGED_EVENT = 'his:app-org-auth-changed';

export interface AppOrgAuthChangedDetail {
  action: string;
  keyValue: string;
}

/** Hai action ghi ủy quyền mọi cơ sở dùng chung ở nút hàng và nút
 * "Ủy quyền tất cả"/"Hủy tất cả" của danh sách tích. */
export function isAppOrgAuthAllAction(action: string): boolean {
  return (
    action === 'Application_AuthAllOrganize' ||
    action === 'Application_AuthCancelAllOrganize'
  );
}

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

/**
 * Mã danh tính ứng dụng/cơ sở hợp lệ (đã trim): không trống, không
 * phải dấu dùng chung '*', không phải chữ Infinity/NaN — vòng 19
 * S1 đồng bộ pickId dot-2067 và AuthAppRowSchema vòng 18, trước
 * đây mã Infinity/NaN vẫn qua thành ứng dụng/cơ sở chọn được rồi
 * gửi xuống backend. Tên Infinity vẫn giữ nguyên văn.
 */
function isValidIdentityId(id: string): boolean {
  return id !== '' && id !== '*' && !/^[+-]?(Infinity|NaN)$/.test(id);
}

/**
 * Vòng 58 S1b: khóa so trùng mã danh tính đã hạ thường — phía
 * gốc so Id không phân biệt hoa-thường (SQL Server theo
 * collation, domain UpdateAuthOrganizeList đếm cơ sở bằng
 * Distinct OrdinalIgnoreCase) và schema lưới phía BFF vòng
 * 53–55 cũng chặn trùng khóa chính theo khóa hạ thường.
 * Trước đây parser phía giao diện so đúng từng ký tự nên hai
 * dòng Id chỉ khác hoa-thường qua thành hai ứng dụng/cơ sở
 * riêng biệt, payload lưu gửi cả hai mã của cùng một cơ sở
 * và số đếm đã ủy quyền đếm một cơ sở thành hai. Mã trình
 * kèm vẫn giữ nguyên văn, chỉ khóa so trùng là hạ thường.
 */
function identityKey(id: string): string {
  return id.toLowerCase();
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
  // Vòng 18 S1: Application_GetGridJson gốc trả mảng trần toàn bộ
  // ứng dụng, BFF kind paged suy ra total = records = rows.length
  // và page = 1. Metadata có mặt mà total/records khác số dòng
  // (kể cả lớn hơn — danh sách thiếu ứng dụng giả) hoặc page khác
  // 1 là lệch spec -> null; [] thật + tổng 0 và metadata vắng mặt
  // kiểu cũ vẫn giữ nguyên.
  if (isPlainRecord(data)) {
    const { total, page, records } = data;
    if (total !== undefined && total !== rows.length) return null;
    if (records !== undefined && records !== rows.length) return null;
    if (page !== undefined && page !== 1) return null;
  }
  const seen = new Set<string>();
  const out: AppOption[] = [];
  for (const r of rows) {
    if (!isPlainRecord(r)) return null;
    const id = typeof r.Id === 'string' ? r.Id.trim() : '';
    const name = nullableText(r.Name);
    const host = nullableText(r.Host);
    const zt = nullableText(r.zt);
    if (!isValidIdentityId(id) || name === undefined || host === undefined || zt === undefined) return null; // vòng14 tích hợp: '*' là dấu dùng chung SSO, không phải ứng dụng chọn được
    if (seen.has(identityKey(id))) return null;
    seen.add(identityKey(id));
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
    // Vòng 18 S1: chốt nốt hình Node gốc BaseController.Node() —
    // isexpand/complete=true, hasChildren=false, img/Ex1/Code/Ex3
    // chuỗi hoặc null, checkstate là int32 Count nên không vượt
    // trần int32. Trường phụ vắng mặt (shape cũ) vẫn giữ nguyên,
    // có mặt mà sai kiểu/giá trị là lệch spec -> null, đồng bộ
    // AuthOrgNodeSchema phía BFF (base-api.ts).
    const nullableNodeText = (v: unknown): boolean =>
      v === undefined || v === null || typeof v === 'string';
    if (
      (r.parentId !== undefined && r.parentId !== null) ||
      (r.showcheck !== undefined && r.showcheck !== true) ||
      (r.isexpand !== undefined && r.isexpand !== true) ||
      (r.complete !== undefined && r.complete !== true) ||
      (r.hasChildren !== undefined && r.hasChildren !== false) ||
      !nullableNodeText(r.img) ||
      !nullableNodeText(r.Ex1) ||
      !nullableNodeText(r.Code) ||
      !nullableNodeText(r.Ex3) ||
      !isValidIdentityId(id) ||
      name === undefined ||
      code === undefined ||
      typeof checkstate !== 'number' ||
      !Number.isSafeInteger(checkstate) ||
      checkstate < 0 ||
      checkstate > 2147483647 ||
      seen.has(identityKey(id))
    ) {
      return null;
    }
    seen.add(identityKey(id));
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
  // Vòng 19 S1: guard runtime — appId không phải chuỗi từng vỡ
  // .trim(), checkedOrgIds là chuỗi từng bị duyệt từng ký tự thành
  // danh sách cơ sở giả, mảng thưa có lỗ và mã Infinity/NaN từng
  // gửi xuống backend. Lệch kiểu -> null, không gửi lưu giả.
  if (typeof appId !== 'string' || !Array.isArray(checkedOrgIds)) return null;
  const keyValue = appId.trim();
  if (!isValidIdentityId(keyValue)) return null;
  const orgList: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < checkedOrgIds.length; i += 1) {
    if (!(i in checkedOrgIds)) return null;
    const raw: unknown = checkedOrgIds[i];
    const id = typeof raw === 'string' ? raw.trim() : '';
    if (!isValidIdentityId(id) || seen.has(identityKey(id))) return null;
    seen.add(identityKey(id));
    orgList.push(id);
  }
  if (orgList.length === 0) return null;
  return { keyValue, orgList };
}

/** Số cơ sở đã ủy quyền theo checkstate đã lưu đọc về (không tính
 * lựa chọn đang sửa dở trên giao diện). */
export function savedAuthCount(nodes: readonly AuthOrgNode[]): number {
  // Vòng 19 S1: chỉ đếm checked đúng boolean true — giá trị runtime
  // truthy khác ('yes', 1) từng đếm thành cơ sở đã ủy quyền giả.
  // Vòng 58 S1b: đếm theo khóa danh tính hạ thường và chỉ mã hợp
  // lệ — hai biến thể hoa-thường của cùng cơ sở đếm một lần, mã
  // dùng chung '*' không thành cơ sở đã ủy quyền.
  if (!Array.isArray(nodes)) return 0;
  const counted = new Set<string>();
  for (const n of nodes) {
    if (!n || typeof n !== 'object' || n.checked !== true) continue;
    const id = typeof n.id === 'string' ? n.id.trim() : '';
    if (!isValidIdentityId(id)) continue;
    counted.add(identityKey(id));
  }
  return counted.size;
}

/**
 * Đối chiếu checkstate đọc lại sau khi ghi với thao tác vừa thực
 * hiện (vòng 16 S1, LC-037/038):
 * - Lưu từng cơ sở: tập cơ sở đang tích phải khớp đúng orgList đã
 *   gửi (thiếu/thừa một cơ sở cũng là lệch).
 * - Ủy quyền tất cả: mọi cơ sở đang hoạt động đều phải tích (dòng
 *   wildcard OrganizeId='*' làm checkstate mọi cơ sở > 0).
 * - Hủy tất cả: không cơ sở nào còn tích; dòng dùng chung toàn cục
 *   ApplicationId='*' nếu có vẫn làm checkstate > 0 theo SQL gốc,
 *   khi đó trả false để giao diện cảnh báo đúng dữ liệu đọc lại,
 *   không báo thành công trơn.
 * Action khác không có kỳ vọng checkstate nên trả true.
 */
export function authCheckstateMatches(
  action: string,
  nodes: readonly AuthOrgNode[],
  orgList?: readonly string[],
): boolean {
  // Vòng 19 S1: guard runtime dữ liệu đọc lại — node rác/trùng mã/
  // mã '*'/Infinity/NaN/checked không phải boolean từng khớp giả
  // (AuthAll mọi node truthy) hoặc vỡ .trim() khi orgList chứa
  // phần tử không phải chuỗi. Dữ liệu lệch -> false để giao diện
  // cảnh báo, không báo thành công trơn.
  if (!Array.isArray(nodes)) return false;
  const seenNodeIds = new Set<string>();
  for (let i = 0; i < nodes.length; i += 1) {
    if (!(i in nodes)) return false;
    const n: unknown = nodes[i];
    if (!isPlainRecord(n) || typeof n.id !== 'string' || typeof n.checked !== 'boolean') {
      return false;
    }
    const id = n.id.trim();
    if (!isValidIdentityId(id) || seenNodeIds.has(identityKey(id))) return false;
    seenNodeIds.add(identityKey(id));
  }
  if (action === 'Application_UpdateAuthOrganizeList') {
    if (!Array.isArray(orgList) || orgList.length === 0) return false;
    const expected = new Set<string>();
    for (let i = 0; i < orgList.length; i += 1) {
      if (!(i in orgList)) return false;
      const raw: unknown = orgList[i];
      const id = typeof raw === 'string' ? raw.trim() : '';
      if (!isValidIdentityId(id) || expected.has(identityKey(id))) return false;
      expected.add(identityKey(id));
    }
    // Vòng 58 S1b: tập thực tế cũng theo khóa hạ thường — backend
    // đọc lại cùng cơ sở với hoa-thường khác vẫn khớp thật, còn
    // hai biến thể của cùng cơ sở đã bị chặn ở guard node/orgList.
    const actual = new Set(
      nodes
        .filter((n) => n.checked === true)
        .map((n) => identityKey(n.id.trim())),
    );
    if (actual.size !== expected.size) return false;
    for (const id of actual) if (!expected.has(id)) return false;
    return true;
  }
  if (action === 'Application_AuthAllOrganize') {
    return nodes.every((n) => n.checked === true);
  }
  if (action === 'Application_AuthCancelAllOrganize') {
    return nodes.every((n) => n.checked === false);
  }
  return true;
}

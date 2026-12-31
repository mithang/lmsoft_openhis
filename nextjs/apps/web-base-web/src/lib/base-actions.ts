import type { BaseResultKind } from './base-api';

/**
 * Allowlist action BaseController (HOSP.API, dot-147) cho web-base-web — BFF chỉ
 * gọi action khai tại đây, GET cho đọc, POST cho ghi. Tên action theo contract
 * `<Controller>_<ActionGốc>` (vd SysMedicineUnit_GetGridJson), đối chiếu
 * CONVERSION-INVENTORY-2026-12-15 §3 (controller/action gốc .NET Base).
 * KHÔNG khai (giữ chặn có lý do): YibaoUploadApi/SyncYbyp (gọi BHYT ngoài),
 * SaveYpYb/SaveYpcl/SaveYpxm + SaveCodeConstrast (ghi đối chiếu BHYT),
 * Registor_GetAccessKey (lộ khóa truy cập), Staff_FileUpLoad (upload file),
 * DataMedicalInsurance (controller gốc chỉ có view, không action dữ liệu).
 * dot-160 mở thêm UI thật: SysChargeItem_SaveYbblValue (tỉ lệ BHYT, đảo
 * ngược được), Department_UpdateYbUpload (cờ UploadYB 1/0), và
 * Staff_OutpatientExport (xuất .xls, không ghi DB).
 */
// dot-2125 (partial-fix79, mẫu herp dot-2124): action trả List<Node>/
// IList<entity> theo spec BaseController (ItemsType_GetTreeJson +
// SysMedicineFormulation_GetDosageTree Select Node ToList,
// SysMedicine_GetUsageFloat IList<SysMedicineUsageEntity>) khai 'rows'
// (BaseRowsSchema dot-2114 lọc dòng object, non-array fail-closed)
// thay 'any' passthrough lọt dòng null/rác crash render. Các action
// còn khai 'any' (BHYT Yb*, GetItemDetailsByCode, Staff_OutpatientExport,
// ClientsData) nay typed fail-closed theo action ở base-api.ts
// (dot-3366, baseAnySchemaForAction) — kind giữ nguyên, không passthrough.
export const BASE_READ_ACTIONS: Record<string, BaseResultKind> = {
  // dot-3355: ClientsData_GetClientsDataJson trả đối tượng
  // {dataItems, topOrganize} (gốc ClientsData/GetClientsDataJson)
  // không khớp paged/rows/row typed nên khai 'any' tại BFF và
  // schema fail-closed ClientsDataSchema ở base-api.ts (dot-3366)
  // + parser parseClientsData ở caller (ClientsDataPanel.tsx)
  // chặn mọi lệch spec/trường
  // lạ trước khi render; backend chiếu topOrganize tối thiểu
  // Id/Code/Name/ShortName/zt, không lộ liên hệ cơ sở.
  'ClientsData_GetClientsDataJson': 'any',
  'Application_GetGridJson': 'paged',
  'Application_GetFormJson': 'row',
  'Duty_GetGridJson': 'paged',
  'Duty_GetFormJson': 'row',
  'Duty_GetDutyList': 'rows',
  'ItemsData_GetSelectJson': 'rows',
  'ItemsData_GetGridJson': 'paged',
  'ItemsData_GetFormJson': 'row',
  'ItemsType_GetTreeSelectJson': 'rows',
  'ItemsType_GetTreeJson': 'rows',
  'ItemsType_GetTreeGridJson': 'paged',
  'ItemsType_GetFormJson': 'row',
  'Organize_GetGridJson': 'paged',
  'Organize_GetFormJson': 'row',
  'Organize_GetAuthOrganizeList': 'rows',
  'Organize_GetTreeSelectJson': 'rows',
  'Organize_GetChildTreeSelectJson': 'rows',
  'Organize_GetTreeGridJson': 'paged',
  'RehabChargeClassification_GetRehabChargeClassificationList': 'paged',
  'RehabChargeClassification_GetFormJson': 'row',
  'RehabChargeItem_GetsfflBindSelect': 'rows',
  'RehabChargeItem_GetRehabChargeItemList': 'paged',
  'RehabChargeItem_GetFormJson': 'row',
  'SysDiagnosis_GetGridJson': 'paged',
  'SysDiagnosis_SurgeryGetGridJson': 'paged',
  // dot-2375: backend trả FindEntity SurgeryEntity/null, không phải Paged (hosp 'row' dot-2365).
  'SysDiagnosis_SurgeryUpGetGridJson': 'row',
  'SysDiagnosis_GetFormJson': 'row',
  'SysGlobalConfig_GetGridJson': 'paged',
  'SysGlobalConfig_GetFormJson': 'row',
  'SysMedicineClassification_GetListSelectJson': 'rows',
  'SysMedicineClassification_GetGridJson': 'paged',
  'SysMedicineClassification_GetFormJson': 'row',
  'SysMedicineFormulation_GetGridJson': 'paged',
  'SysMedicineFormulation_GetFormJson': 'row',
  'SysMedicineFormulation_GetDosageTree': 'rows',
  'SysMedicineFormulation_GetListSelectJson': 'rows',
  'SysMedicineStorageIOMode_GetGridJson': 'paged',
  'SysMedicineStorageIOMode_GetFormJson': 'row',
  'SysMedicineUnit_GetGridJson': 'paged',
  'SysMedicineUnit_GetFormJson': 'row',
  'SysMedicineUnit_GetListSelectJson': 'rows',
  'SysMedicineUsage_GetGridJson': 'paged',
  'SysMedicineUsage_GetFormJson': 'row',
  'SysNation_GetGridJson': 'paged',
  'SysNation_GetFormJson': 'row',
  'SysNationality_GetGridJson': 'paged',
  'SysNationality_GetFormJson': 'row',
  'SysTCMSyndrome_GetGridJson': 'paged',
  'SysTCMSyndrome_GetFormJson': 'row',
  'Department_GetTreeSelectJson': 'rows',
  'Department_GetTreeGridJson': 'paged',
  'Department_GetFormJson': 'row',
  'Department_GetWardInfo': 'rows',
  'Ward_GetGridJson': 'paged',
  'Ward_Selectzccx': 'rows',
  'Ward_GetFormJson': 'row',
  'ChargeCategory_GetTreeSelectJson': 'rows',
  'ChargeCategory_GetTreeGridJson': 'paged',
  'ChargeCategory_GetFormJson': 'row',
  'User_GetGridJson': 'paged',
  'User_GetFormJson': 'row',
  'User_GetSysUserSelectorTree': 'rows',
  'User_GetPharmacyTree': 'rows',
  // dot-2025: đọc vai trò đang giữ ở chi tiết người dùng (RoleController.GetRoleList gốc, checkstate>0).
  'Role_GetRoleList': 'rows',
  'SysMedicine_GetGridJson': 'paged',
  'SysMedicine_GetFormJson': 'row',
  'SysMedicine_GetFloatingYPXXJson': 'any',
  'SysMedicine_GetYbName': 'any',
  'SysMedicine_GetFloatingYPXNHXXJson': 'any',
  'SysMedicine_GetPcSelectJson': 'rows',
  'SysMedicine_GetKssById': 'row',
  'SysMedicine_GetAllYfbm': 'rows',
  'SysMedicine_GetEmpowermentPharmacyDepartment': 'rows',
  'SysMedicine_GetItemDetailsByCode': 'any',
  'SysMedicine_GetUsageFloat': 'rows',
  'SysChargeItem_GetGridJson': 'paged',
  'SysChargeItem_GetFormJson': 'row',
  'SysChargeItem_GetYbbxblData': 'any',
};

export const BASE_WRITE_ACTIONS: Record<string, BaseResultKind> = {
  'Application_AuthAllOrganize': 'ack',
  'Application_AuthCancelAllOrganize': 'ack',
  'Application_SubmitForm': 'ack',
  'Application_UpdateAuthOrganizeList': 'ack',
  'Duty_SubmitForm': 'ack',
  'ItemsData_SubmitForm': 'ack',
  'ItemsType_SubmitForm': 'ack',
  'Organize_DeleteForm': 'ack',
  'Organize_SubmitForm': 'ack',
  'RehabChargeClassification_DeleteForm': 'ack',
  'RehabChargeClassification_SubmitForm': 'ack',
  'RehabChargeItem_DeleteForm': 'ack',
  'RehabChargeItem_SubmitForm': 'ack',
  'SysDiagnosis_SubmitForm': 'ack',
  'SysDiagnosis_SurSubmitForm': 'ack',
  'SysGlobalConfig_SubmitForm': 'ack',
  'SysMedicineClassification_SubmitForm': 'ack',
  'SysMedicineFormulation_SubmitForm': 'ack',
  'SysMedicineFormulation_SubmitUsage': 'ack',
  // Vòng 17 S3 (residual vòng 15 S4): KHÔNG khai SysMedicineStorageIOMode_DeleteForm —
  // controller gốc không có xóa, ma trận LC-085..089 không có mục xóa;
  // để trong allowlist thì gọi thẳng BFF vẫn xóa cứng được phương thức
  // đang được phiếu kho tham chiếu. Ngừng dùng thì tắt Trạng thái.
  'SysMedicineStorageIOMode_SubmitForm': 'ack',
  'SysMedicineUnit_SubmitForm': 'ack',
  'SysMedicineUsage_DeleteForm': 'ack',
  'SysMedicineUsage_SubmitForm': 'ack',
  'SysNation_SubmitForm': 'ack',
  'SysNationality_SubmitForm': 'ack',
  'SysTCMSyndrome_SubmitForm': 'ack',
  'Department_SubmitForm': 'ack',
  'Department_UpdateDeptWard': 'ack',
  'Department_UpdateYbUpload': 'ack',
  'Staff_OutpatientExport': 'any',
  'Ward_SubmitForm': 'ack',
  'ChargeCategory_SubmitForm': 'ack',
  'ChargeCategory_UpdateZt': 'ack',
  'User_DisabledAccount': 'ack',
  'User_EnabledAccount': 'ack',
  'User_SubmitForm': 'ack',
  'User_SubmitPersonalPassword': 'ack',
  'User_UpdateUserRole': 'ack',
  'User_SubmitUserStaff': 'ack',
  'User_SubmitUserYfbm': 'ack',
  'SysMedicine_SubmitEmpowermentPharmacyDepartment': 'ack',
  'SysMedicine_SubmitKssForm': 'ack',
  'SysMedicine_SubmitForm': 'ack',
  'SysChargeItem_SubmitForm': 'ack',
  'SysChargeItem_UpdateZt': 'ack',
  'SysChargeItem_SaveYbblValue': 'ack',
};

/** Trường identity/envelope client không được khai (BFF tự truyền từ session).
 * dot-285: khóa thường hóa chữ thường, so không phân biệt hoa-thường như
 * Sett/MRMS/OR/PDS (dot-244) — backend .NET bind JSON không phân biệt
 * hoa-thường nên `ORGANIZEID`/`creatorcode` lồng trong entity vẫn phải bỏ.
 * dot-3383 (vòng 7 slice 2/6): thêm identitysig/identitynonce — chữ ký
 * identity là của BFF ký trong envelope (slice 1 base-api/env), client
 * tự khai mọi hoa-thường/cấp lồng (payload/entity/mảng) đều bị cắt tại
 * sanitize, trước cả lớp stripClientIdentitySignature ở base-bff
 * (defense-in-depth theo mẫu web-base-hosp dot-2807/2813/2822); khóa
 * trùng cạnh identitySig thật của BFF là mơ hồ khi backend bind JSON
 * không phân biệt hoa-thường, và nonce giả có thể làm dedupe phía
 * backend chặn nhầm envelope thật. */
export const BASE_FORBIDDEN_FIELDS = new Set([
  'appid', 'token', 'tokentype', 'timestamp',
  'organizeid', 'toporganizeid',
  'usercode', 'rygh', 'username', 'creatorcode', 'lastmodifiercode', 'orgscope',
  'identitysig', 'identitynonce',
]);

/**
 * Vòng 79 S1: residual vòng 78 — strip identitySig/Nonce ở
 * identity-sig.ts/base-bff.ts đã fold mở rộng nhưng lớp đầu
 * tiên sanitize vẫn so BASE_FORBIDDEN_FIELDS bằng toLowerCase
 * thuần, nên biến thể ngụy trang của mọi trường cấm (app-id,
 * t0ken, organize_id, user_code, creatorC0de, identity-sig...)
 * sống sót qua sanitize và các lớp strip sau chỉ cắt chữ
 * ký/nonce. Nay so khóa qua cùng chuẩn hóa đầy đủ vòng
 * 74/76/77/78 (must-change-password foldKey, identity-sig
 * foldIdentityKey): NFKC, hạ hoa-thường, bỏ ký tự định dạng
 * vô hình/biến thể và dấu phân cách, gấp đồng dạng
 * Cyrillic/Hy Lạp về Latin, bỏ dấu tổ hợp, gấp leet
 * (0/1/3/4/5/7/@/$) và bỏ mọi dấu phân cách còn lại. Tên
 * canonical trong set không chứa chữ số/@/$ nên fold của
 * chính nó không đổi; khóa nghiệp vụ gần giống (tokenId,
 * organizeIds, identitySignature, nonce) không gấp trùng nên
 * giữ nguyên. Ngoại lệ appid nghiệp vụ vòng 14 giữ nguyên
 * hẹp ở sanitizeRecord: chỉ appid/appId đúng chính tả (mọi
 * hoa-thường) ở cấp cao nhất của Organize_GetAuthOrganizeList
 * mới được giữ, biến thể ngụy trang vẫn bị cắt tại đây.
 *
 * Vòng 94 S1: residual vòng 92/93 — bốn fold phiên/danh tính
 * và fold thứ năm ở base-bff.ts đã gấp thêm đồng dạng
 * nhỏ-caps/script (ɑ/ɡ), leet mở rộng 6/9 thành g và 1/!/|
 * như l bên cạnh i, nhưng fold này (lớp sanitize đầu tiên)
 * vẫn dừng ở bản vòng 79 nên 'or6anizeId'/'ᴏrganizeId'/
 * 'orɡanizeId', 'or9Scope', '1astModifierCode'/
 * '!astModifierCode'/'ʟastModifierCode', 'ᴛoken'/'ᴜserCode'
 * sống sót qua sanitize và các lớp strip sau chỉ cắt chữ
 * ký/nonce, trường tổ chức/người sửa cuối ngụy trang còn lại
 * đi upstream cạnh giá trị thật BFF tự truyền từ phiên. Nay
 * gấp cùng họ vòng 92/93 qua foldForbiddenKeyMatches ở dưới.
 */
const CONFUSABLE_TO_LATIN: Record<string, string> = {
  '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p',
  '\u0441': 'c', '\u0445': 'x', '\u0443': 'y', '\u043a': 'k',
  '\u043c': 'm', '\u043d': 'h', '\u0442': 't', '\u0432': 'b',
  '\u0455': 's', '\u0456': 'i', '\u0458': 'j', '\u04bb': 'h',
  '\u0501': 'd', '\u03b1': 'a', '\u03b5': 'e', '\u03b9': 'i',
  '\u03ba': 'k', '\u03bd': 'v', '\u03bf': 'o', '\u03c1': 'p',
  '\u03c4': 't', '\u03c5': 'u', '\u03c7': 'x', '\u03c9': 'w',
  '\u017f': 's', '\u0131': 'i', '\u0251': 'a', '\u0261': 'g',
  // Vòng 94 S1: chữ nhỏ-caps/script như helper vòng 89/92/93 S1.
  '\u1d00': 'a', '\u0299': 'b', '\u1d04': 'c', '\u1d05': 'd',
  '\u1d07': 'e', '\ua730': 'f', '\u0262': 'g', '\u029c': 'h',
  '\u026a': 'i', '\u1d0a': 'j', '\u1d0b': 'k', '\u029f': 'l',
  '\u1d0d': 'm', '\u0274': 'n', '\u1d0f': 'o', '\u1d18': 'p',
  '\u0280': 'r', '\ua731': 's', '\u1d1b': 't', '\u1d1c': 'u',
  '\u1d20': 'v', '\u1d21': 'w', '\u028f': 'y', '\u1d22': 'z',
};
const LEET_TO_LETTER: Record<string, string> = {
  '0': 'o', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '9': 'g',
  '@': 'a', '$': 's',
};
function foldForbiddenKey(key: string): string {
  const normalized = [...key
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{Cf}\uFE00-\uFE0F\u{E0100}-\u{E01EF}_\-\s.]+/gu, '')]
    .map((ch) => CONFUSABLE_TO_LATIN[ch] ?? ch)
    .join('');
  return normalized
    .normalize('NFD')
    .replace(/[\p{Mn}\p{Me}]+/gu, '')
    // Vòng 94 S1: leet mở rộng 6/9 thành g như vòng 89/92/93;
    // 1/!/| đứng được cả i lẫn l nên gấp thành dấu mốc riêng,
    // helper khớp ở dưới xét từng vị trí (identityS1g và
    // 1astModifierCode cùng một fold, không phải chọn một phía).
    .replace(/[01345679@$!|]/g, (ch) =>
      ch === '1' || ch === '!' || ch === '|'
        ? '\u0001'
        : (LEET_TO_LETTER[ch] ?? ch),
    )
    // Vòng 95 S7: tách theo dấu mốc rồi lọc từng đoạn —
    // regex chứa ký tự điều khiển bị lint no-control-regex
    // chặn build; dấu mốc vẫn được giữ nguyên như cũ.
    .split('\u0001')
    .map((part) => part.replace(/[^\p{L}\p{N}]+/gu, ''))
    .join('\u0001');
}

/**
 * Vòng 94 S1: khóa có gấp trùng một trường cấm canonical
 * không — dấu mốc leet 1/!/| khớp i hoặc l tại đúng vị trí
 * đó, còn lại so từng ký tự như fold vòng 79. Tên canonical
 * trong set không chứa chữ số/@/$/!/| nên không mang dấu mốc.
 */
function foldForbiddenKeyMatches(key: string): boolean {
  const folded = foldForbiddenKey(key);
  return [...BASE_FORBIDDEN_FIELDS].some(
    (field) =>
      folded.length === field.length &&
      [...folded].every(
        (ch, index) =>
          ch === field[index] ||
          (ch === '\u0001' && (field[index] === 'i' || field[index] === 'l')),
      ),
  );
}

/**
 * Vòng 27 S5: trần độ sâu đệ quy 64 cấp như mọi lớp strip
 * (base-bff/identity-sig/envelope-strip) — trước đây sanitize
 * là lớp đầu tiên chạm payload client nhưng không kẹp độ sâu
 * nên payload lồng hàng nghìn cấp/vòng tham chiếu tràn ngăn
 * xếp RangeError trước khi tới strip. Vượt trần ném lỗi tường
 * minh để dispatch chặn trước upstream, không cắt lặng một
 * phần payload ghi rồi gửi phần còn lại lên backend.
 */
const MAX_SANITIZE_DEPTH = 64;

/** dot-523 (CARRY dot-517 #2): đệ quy mảng lồng mảng mọi cấp — entity trong
 * `[[{...}]]` cũng bỏ identity client khai (dot-183 mới xử lý mảng cấp 1);
 * scalar (kể cả null) trong mảng giữ nguyên như cũ. */

function sanitizeArray(input: unknown[], key: string, depth = 0): unknown[] {
  if (depth > MAX_SANITIZE_DEPTH) {
    throw new Error('Tham số lồng quá sâu, vui lòng kiểm tra lại dữ liệu gửi lên');
  }
  if (input.length > 1000) throw new Error(`Tham số ${key} quá nhiều phần tử`);
  return input.map((item) => {
    if (Array.isArray(item)) return sanitizeArray(item, key, depth + 1);
    if (item && typeof item === 'object') {
      return sanitizeRecord(item as Record<string, unknown>, false, false, false, depth + 1);
    }
    return item;
  });
}

function sanitizeRecord(
  input: Record<string, unknown>,
  inEntity = false,
  topLevel = true,
  allowTopAppId = false,
  depth = 0,
): Record<string, unknown> {
  if (depth > MAX_SANITIZE_DEPTH) {
    throw new Error('Tham số lồng quá sâu, vui lòng kiểm tra lại dữ liệu gửi lên');
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    // Vòng 14 S3 (LC-036): `appid` là identity envelope bị cấm toàn
    // cục, nhưng với Organize_GetAuthOrganizeList nó là tham số
    // nghiệp vụ gốc Areas (Organizes.cshtml {appid: keyValue} ->
    // GetAuthOrganizeList(appid); HOSP.API P(r,"appid","appId") có
    // appid mới đi nhánh mọi tổ chức zt='1' + checkstate theo ứng
    // dụng, thiếu appid rơi nhánh non-Areas chỉ tổ chức cấp cao
    // nhất + checkstate 0 giả). Chỉ giữ appid/appId chuỗi ở cấp
    // cao nhất của đúng action này (mẫu web-base-hosp dot-2398);
    // action khác, appid lồng entity/mảng (đệ quy không truyền cờ)
    // và mọi trường cấm còn lại vẫn bị cắt như cũ.
    if (allowTopAppId && topLevel && k.toLowerCase() === 'appid') {
      if (typeof v === 'string' && v.length <= 200_000) out[k] = v;
      continue;
    }
    // Vòng 79 S1: fold mở rộng, không chỉ hoa-thường.
    // Vòng 94 S1: so qua helper khớp dấu mốc leet 1/!/|.
    if (foldForbiddenKeyMatches(k)) continue;
    // dot-523 (CARRY dot-517 #3): bỏ `__proto__` mọi cấp — gán out['__proto__']
    // sẽ đổi prototype của object kết quả thay vì tạo khóa thường.
    if (k === '__proto__') continue;
    if (v === undefined || v === null) {
      // dot-1496: entity.ParentId: null tường minh là lệnh xóa cấp cha
      // (backend Ent overlay: field vắng mặt giữ cha cũ, null tường minh
      // mới xóa; Department/ItemsType ParentId string, ChargeCategory
      // int?, Organize bắt buộc nên backend tự chặn null). dot-1533:
      // thêm entity.zxks: null (xóa khoa thực hiện mặc định tùy chọn
      // của SysChargeItem khi sửa, mirror ParentId); dot-1543 thêm
      // entity.sqlx: null (xóa loại đăng ký tùy chọn, cùng form gốc);
      // dot-1552 thêm entity.zdlx: null (xóa loại chẩn đoán tùy chọn
      // SysDiagnosis, select DiagnosisType không required như gốc);
      // dot-1604 thêm entity.kzr_gh/hsz_gh/kfzlsz_gh: null (xóa
      // trưởng khoa/y tá trưởng/trưởng KTV PHCN tùy chọn của Ward,
      // selector Ward_Selectzccx xz=1/2/3 không required như gốc);
      // dot-1635 thêm entity.mzprintreportcode/mzprintbillcode/
      // reportdlcode (ChargeCategory, select cây tùy chọn như gốc;
      // backend mzprint* rỗng -> dlCode của chính bản ghi, reportdlcode
      // xóa thật null) + entity.mrpc/mryf/ypflCode/zbbz/yptssx/tsypbz
      // (SysMedicine form-only, selector tùy chọn như gốc);
      // dot-1644 thêm entity.px/cxjje/dwjls/duration/mrjl/kcyjz/dcxl/
      // mbxl: null (xóa thật number tùy chọn nullable khi sửa như gốc
      // post rỗng; sn/zfbl/pfj gửi 0 nên không vào danh sách null);
      // dot-1842 fix-forward verify dot-1829 thêm entity.ybksbm: null
      // (xóa mã khoa quốc gia tùy chọn Department, selector Occupation
      // dot-1829; thiếu mục này sanitize bỏ null nên xóa không tới
      // backend, regression so với đường '' của text cũ dot-1613).
      // Null ở mọi vị trí khác (kể cả cấp cao nhất/trong mảng/entity
      // lồng khác) vẫn bị bỏ như cũ.
      if (v === null && inEntity && ['parentid', 'zxks', 'sqlx', 'zdlx', 'ybksbm', 'kzr_gh', 'hsz_gh', 'kfzlsz_gh', 'mzprintreportcode', 'mzprintbillcode', 'reportdlcode', 'mrpc', 'mryf', 'ypflcode', 'zbbz', 'yptssx', 'tsypbz', 'px', 'cxjje', 'dwjls', 'duration', 'mrjl', 'kcyjz', 'dcxl', 'mbxl'].includes(k.toLowerCase())) out[k] = null;
      continue;
    }
    if (typeof v === 'string') {
      if (v.length > 200_000) throw new Error(`Tham số ${k} quá dài`);
      // Ngày rỗng bỏ khỏi payload: backend DateTime? binding '' fail (dot-145).
      if (v === '' && /(sj|rq|time|date)$/i.test(k)) continue;
      out[k] = v;
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v;
    } else if (Array.isArray(v)) {
      out[k] = sanitizeArray(v, k, depth + 1);
    } else if (typeof v === 'object') {
      // entity lồng nhau cũng phải bỏ identity/OrganizeId client khai.
      // Chỉ object đúng tên 'entity' ở cấp payload mới được giữ
      // ParentId: null (dot-1496); object lồng sâu hơn thì không.
      out[k] = sanitizeRecord(
        v as Record<string, unknown>,
        topLevel && k.toLowerCase() === 'entity',
        false,
        false,
        depth + 1,
      );
    }
  }
  return out;
}

/** Lọc payload client: bỏ trường cấm (kể cả trong entity), ngày rỗng, giới hạn kích thước.
 * Vòng 14 S3: truyền action để mở ngoại lệ hẹp `appid` cấp cao nhất
 * cho Organize_GetAuthOrganizeList (xem sanitizeRecord); không khai
 * action thì hành vi cũ nguyên vẹn. */
export function sanitizeBasePayload(
  input: Record<string, unknown>,
  action?: string,
): Record<string, unknown> {
  return sanitizeRecord(input, false, true, action === 'Organize_GetAuthOrganizeList');
}

/**
 * dot-1528: selector danh mục thật cho form/filter OR còn nhập mã tay,
 * đúng bindSelect gốc .NET và endpoint Common đã có sẵn trong allowlist
 * parity (không mở allowlist mới). Value gửi đi vẫn là Code như gốc:
 * - AnesCode: GetAneslist id=AnesCode text=AnesName (ApplyOPDetail,
 *   ArrangementDetail #mzfs, PostoperativeReg; CommonDmnService
 *   GetAneslistlist SELECT AnesCode,AnesName FROM OR_Anesthesia zt='1').
 * - oproom/room: GetRoomlist id=Code text=Name (ArrangementDetail,
 *   PostoperativeReg, OpArrangement Index #roomlist; GetRoomlist SELECT
 *   Code,Name FROM OR_Room zt='1'; filter backend oproom=@room).
 * - bq: Getbqlist id=bqcode text=bqmc (OpApply/OpArrangement/OpRegister
 *   Index #bqlist; GetBqlist SELECT bqcode,bqmc FROM xt_bq zt='1';
 *   filter backend WardCode=@bq / a.bq=@bq nên value là bqcode).
 * Chưa tải/lỗi tải/danh mục rỗng -> field nhập mã tay (mẫu qkdj
 * dot-1497), payload/filter không đổi.
 *
 * dot-1586 (residual dot-1574): field nhân viên ekip mổ còn nhập mã tay
 * (ysgh/zlys1/zlys2/xhhs/xshs/mzys ở sap-xep, dang-ky-sau-mo,
 * lich-mo/dang-ky) trong khi gốc chọn nhân viên thật: view gốc
 * ArrangementDetail/PostoperativeReg/ApplyOPDetail bindSelect (đã comment
 * khi chuyển staffFloatingSelector) GetStafflist id=rygh text=ryxm cho
 * đúng các field này, floating selector hiện hành cũng ghi data-code vào
 * field mã ẩn. CommonDmnService.GetStafflist SELECT StaffGh rygh,
 * StaffName ryxm FROM V_C_Sys_StaffWard zt='1' theo org (lọc exact
 * StaffGh=@rygh khi có code nên hook không gửi code, tải toàn danh mục
 * như bindSelect gốc); OpRegister ghi đăng ký tra tên qua chính
 * GetStafflist(gh)[0].ryxm nên value gửi đi là StaffGh như payload cũ.
 * Endpoint /api/Common/GetStafflist đã có sẵn allowlist parity, không mở
 * mới. V_C_Sys_StaffWard có thể trùng nhân viên theo khu -> parse dedupe
 * theo rygh giữ mục đầu. Chưa tải/lỗi/rỗng -> nhập mã tay như cũ.
 * ks (mã khoa) khi đó chưa join — dot-1623 đã join tên khoa thật qua
 * BaseAPI GetsysDepartList (xem department-dictionary.ts); ch (writer
 * gốc lẫn pat.ch BedCode/pat.cwmc tên giường) vẫn không format join,
 * chỉ nhãn gốc 'Số giường'.
 *
 * dot-1594 (residual dot-1586 để lại): cột mã nhân viên không kèm tên
 * join Name thật qua catalogNameLabel + chính GetStafflist trên —
 * ysgh GetPatInfo (zy_brxxk.ysgh cùng namespace StaffGh: GetPatList lọc
 * a.ysgh=@ysgh mã người vận hành, CIS ClinicDmnService join Sys_Staff
 * c.gh=a.ysgh) ở lich-mo/dang-ky, zlys3/zlys4 mã phụ mổ 3/4
 * (OR_Arrangement/ArrangeListVO, cùng hệ zlys1/zlys2 backend suy
 * zlys1name qua OR_OpStaffRecord rygh=zlys1; writer gốc ghi null nên
 * thường rỗng) ở sap-xep/chi-tiet. ysgh/mzys đã có cột tên kèm giữ mã.
 * Kèm: ysxm lich-mo/dang-ky bỏ required (gốc ApplyOPDetail không có ô
 * nhập tên, postData.ysxm=$('#ysgh').val(); backend SubmitApplyForm tự
 * suy GetNameByGh(ysgh) ghi đè khi tìm thấy) — ô tùy chọn fallback,
 * payload không đổi. ssdm vẫn nhập mã tay: GetOplist gốc chỉ top 100
 * nên select sẽ giấu phẫu thuật ngoài 100, floating selector gốc tra
 * GetOperations theo từ khóa — không chứng minh an toàn nên không đụng.
 */

/** Một mục danh mục (value Code, text Name như bindSelect gốc). */
export interface CatalogOption {
  code: string;
  name: string;
}

function textOf(value: unknown): string {
  // dot-2056: chỉ mã/tên scalar — object/mảng/bool/Infinity trước đây
  // String() thành '[object Object]'/'1'/'true' làm code/name giả.
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function parseCatalogOptions(
  data: unknown,
  codeKeys: readonly string[],
  nameKeys: readonly string[],
): CatalogOption[] | null {
  if (!Array.isArray(data)) return null;
  const items: CatalogOption[] = [];
  const seen = new Set<string>();
  for (const raw of data) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const rec = raw as Record<string, unknown>;
    const code = textOf(codeKeys.map((k) => rec[k]).find((v) => textOf(v)));
    const name = textOf(nameKeys.map((k) => rec[k]).find((v) => textOf(v)));
    // dot-1776: mã danh mục trùng khác hoa/thường là cùng mã (khớp lọc
    // khoa/org đã không phân biệt hoa-thường) -> giữ mục đầu, tránh 2
    // option cùng mã; value giữ nguyên văn mục đầu.
    if (!code || !name || seen.has(code.toLowerCase())) continue;
    seen.add(code.toLowerCase());
    items.push({ code, name });
  }
  return items;
}

/** Parse GetAneslist (ORAnesthesiaEntity AnesCode/AnesName). */
export function parseAnesList(data: unknown): CatalogOption[] | null {
  return parseCatalogOptions(data, ['AnesCode', 'anesCode'], ['AnesName', 'anesName']);
}

/** Parse GetRoomlist (ORRoomEntity Code/Name). */
export function parseRoomList(data: unknown): CatalogOption[] | null {
  return parseCatalogOptions(data, ['Code', 'code'], ['Name', 'name']);
}

/** Parse Getbqlist (SysBqListVO bqcode/bqmc). */
export function parseBqList(data: unknown): CatalogOption[] | null {
  return parseCatalogOptions(data, ['bqcode', 'bqCode'], ['bqmc', 'bqMc']);
}

/** Parse GetStafflist (StaffListVO rygh=StaffGh, ryxm=StaffName). */
export function parseStaffList(data: unknown): CatalogOption[] | null {
  return parseCatalogOptions(data, ['rygh', 'Rygh'], ['ryxm', 'Ryxm']);
}

/**
 * dot-1574 (residual dot-1556 để lại: cột mã bq/ks/oproom join Name,
 * semantics bq khác theo endpoint nên không join toàn cục): nhãn hiển thị
 * cho cột MÃ danh mục gốc (oproom=OR_Room.Code, bq mã=WardCode/bqcode,
 * AnesCode) join Name thật từ chính danh mục bindSelect gốc đã tải cho
 * form/filter (dot-1528), mẫu qkdjLabel dot-1497:
 * - options null/undefined (chưa tải/lỗi tải): mã gốc nguyên văn.
 * - có trong danh mục: Name thật; đã tải mà mã lạ (kể cả danh mục rỗng):
 *   giữ mã + ghi chú chưa xác minh, không bịa tên.
 * - rỗng/null/toàn khoảng trắng: '—' như ô rỗng dot-1424.
 * CHỈ áp cho bề mặt đã chứng minh giá trị là mã theo endpoint (xem từng
 * Client): bq ở GetArrangeList/GetApplyInfoByKey là bqmc TÊN sẵn
 * (d.bqmc bq / bqmc bq) nên không qua helper này. Payload/filter/key
 * không đổi.
 */
export function catalogNameLabel(
  value: unknown,
  options: readonly CatalogOption[] | null | undefined,
): string {
  const code = textOf(value);
  if (!code) return '—';
  if (!options) return code;
  // dot-1776: dòng dữ liệu mã khác hoa/thường với danh mục vẫn là mã đó,
  // không ghi chưa xác minh oan (khớp chính xác thắng trước).
  return (
    options.find((o) => o.code === code)?.name ??
    options.find((o) => o.code.toLowerCase() === code.toLowerCase())?.name ??
    `Mã ${code} (chưa xác minh ý nghĩa)`
  );
}

export interface CatalogFieldSpec {
  name: string;
  label: string;
  required?: boolean;
  options: readonly CatalogOption[] | null | undefined;
  /** Nhãn option value '' của select (Vui lòng chọn/Tất cả/Chưa chọn). */
  emptyLabel: string;
  /** Nhãn field nhập mã tay khi chưa có danh mục. */
  fallbackLabel: string;
}

/**
 * Field form/filter từ danh mục đã tải: có mục -> select value=Code
 * text=Name; chưa tải/lỗi/rỗng -> nhập mã tay. Cấu trúc khớp Field của
 * OrParity; required giữ nguyên ở cả hai nhánh.
 */
export function catalogField(spec: CatalogFieldSpec): {
  name: string;
  label: string;
  type?: 'select';
  required?: boolean;
  options?: { value: string; label: string }[];
} {
  if (spec.options?.length) {
    return {
      name: spec.name,
      label: spec.label,
      type: 'select',
      ...(spec.required ? { required: true } : {}),
      options: [
        { value: '', label: spec.emptyLabel },
        ...spec.options.map((o) => ({ value: o.code, label: o.name })),
      ],
    };
  }
  return {
    name: spec.name,
    label: spec.fallbackLabel,
    ...(spec.required ? { required: true } : {}),
  };
}

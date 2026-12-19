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
 */

/** Một mục danh mục (value Code, text Name như bindSelect gốc). */
export interface CatalogOption {
  code: string;
  name: string;
}

function textOf(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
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
    if (!code || !name || seen.has(code)) continue;
    seen.add(code);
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
  return options.find((o) => o.code === code)?.name ?? `Mã ${code} (chưa xác minh ý nghĩa)`;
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

/**
 * dot-2415 (review 17/100): logic thuần master-detail Loại kháng sinh
 * (AntibioticType) đúng Web MVC gốc
 * Views/AntibioticType/AntibioticTypeQuerry.cshtml +
 * AntibioticTypeSettingForm.cshtml.
 *
 * Contract gốc: lưới trái SelectGridList?typelevel=1 (nhóm lớn,
 * parentId IS NULL), chọn dòng -> lưới phải DetailList
 * SelectGridList?typelevel=2 {parentId: Id nhóm lớn}; repo
 * GetValidListByOrg lọc zt='1' + OrganizeId session + typelevel +
 * parentId, order typeName. Form: typelevel là label theo lưới đang
 * thao tác (không select tay), parentId hidden theo nhóm lớn đã
 * chọn, typeName bắt buộc, qxjb select 0/1/2 và qxjbmc = text option
 * đã chọn. HOSP.API AntibioticType_SubmitForm_AntibioticType giữ
 * semantics: cấp 1 ép parentId=null, cấp 2 bắt buộc cha, suy qxjbmc
 * từ qxjb, OrganizeId = tổ chức session, zt='1'; DeleteData zt='0'
 * theo tổ chức session.
 *
 * Parser fail-closed (mẫu dot-2414): dòng lệch cấp đang xem, cấp 2
 * lệch cha, cấp 1 có cha, qxjb ngoài '0'/'1'/'2', trùng Id, thiếu
 * Id/typeName -> ném lỗi, không trả danh sách rỗng/thiếu giả (người
 * dùng sửa/xóa trên dữ liệu thiếu là ghi thật). [] thật giữ nguyên.
 */
import { isConsistentPagedCounts } from './pagination';

export type AntibioticLevel = '1' | '2';

export const QXJB_OPTIONS = [
  { value: '0', label: 'Thuốc dùng không hạn chế' },
  { value: '1', label: 'Thuốc dùng hạn chế' },
  { value: '2', label: 'Thuốc sử dụng đặc biệt' },
] as const;

export interface AntibioticTypeRow {
  Id: string;
  typeName: string;
  typelevel: AntibioticLevel;
  qxjb: string;
  qxjbmc: string;
  /** '' với cấp 1 (parentId IS NULL ở gốc), Id nhóm lớn với cấp 2. */
  parentId: string;
}

const INVALID = 'Dữ liệu loại kháng sinh không hợp lệ';

/** Gấp nhãn qxjbmc để so tương đương: bỏ dấu, "sử dụng" ~ "dùng". */
function foldQxjbLabel(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\bsu dung\b/g, 'dung');
}

function parseRow(
  raw: unknown,
  level: AntibioticLevel,
  parentId: string,
): AntibioticTypeRow {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error(INVALID);
  const row = raw as Record<string, unknown>;
  const Id = typeof row.Id === 'string' ? row.Id.trim() : '';
  const typeName = typeof row.typeName === 'string' ? row.typeName.trim() : '';
  if (!Id || !typeName) throw new Error(INVALID);
  if (row.typelevel !== level) throw new Error(INVALID);
  if (typeof row.qxjb !== 'string' || !QXJB_OPTIONS.some((o) => o.value === row.qxjb))
    throw new Error(INVALID);
  if (row.qxjbmc != null && typeof row.qxjbmc !== 'string') throw new Error(INVALID);
  if (row.parentId != null && typeof row.parentId !== 'string') throw new Error(INVALID);
  const rowParent = typeof row.parentId === 'string' ? row.parentId.trim() : '';
  // Repo gốc: cấp 1 parentId IS NULL, cấp 2 parentId = nhóm lớn đã chọn.
  if (level === '1' ? rowParent !== '' : rowParent !== parentId) throw new Error(INVALID);
  // dot-2585 review96 A359/A360: qxjbmc non-empty lech nhan option
  // cua qxjb -> fail-closed (form goc luon ghi text option, API suy
  // lai tu qxjb; hien nhan sai cap quyen la defect). Rong/thieu
  // van suy nhan tu qxjb nhu cu.
  // dot-2900 review160 X-36: du lieu that cu (xt_kssType demo, ca 3
  // dong cap 1 zt='1' parentId IS NULL) ghi qxjbmc legacy khong dau
  // "Thuoc su dung khong han che" trong khi nhan option hien tai co
  // dau + "dung" — so khop tuyet doi dot-2585 nem loi ca luoi r159
  // du BFF 200. qxjb la enum goc co tham quyen (select 0/1/2, API
  // suy qxjbmc tu qxjb khi ghi), qxjbmc chi la text denormalized:
  // chap nhan nhan tương duong ngu nghia cua dung qxjb (gap dau,
  // "su dung"~"dung") va chuan hoa hien thi ve nhan canonical;
  // nhan cua ma khac / text la van fail-closed nhu dot-2585.
  const optionLabel =
    QXJB_OPTIONS.find((o) => o.value === row.qxjb)?.label ?? '';
  const rawQxjbmc = typeof row.qxjbmc === 'string' ? row.qxjbmc.trim() : '';
  if (rawQxjbmc && foldQxjbLabel(rawQxjbmc) !== foldQxjbLabel(optionLabel))
    throw new Error(INVALID);
  const qxjbmc = optionLabel;
  return { Id, typeName, typelevel: level, qxjb: row.qxjb, qxjbmc, parentId: rowParent };
}

/** data BFF 'paged': {rows,total,page,records} (mảng trần đã chuẩn hóa). */
export function antibioticRowsFromData(
  data: unknown,
  level: AntibioticLevel,
  parentId = '',
): AntibioticTypeRow[] {
  if (level === '2' && !parentId.trim()) throw new Error('Vui lòng chọn nhóm lớn trước');
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(INVALID);
  const obj = data as Record<string, unknown>;
  const rows = obj.rows;
  if (!Array.isArray(rows)) throw new Error(INVALID);
  // dot-2554 (review85 X-36): BFF 'paged' mảng trần chuẩn hóa
  // total=1 trang,records=rows.length,page=1 (dot-2843); counts lệch producer (danh
  // sách bị cắt/thiếu total-page) fail-closed thay vì hiện thiếu lặng.
  if (!isConsistentPagedCounts(rows.length, obj.total, obj.page, obj.records)) {
    throw new Error(INVALID);
  }
  // dot-2906 review161 X-36 (audit dot-2900 + nhãn Tổng): gốc
  // SelectGridList trả IList trần nguyên danh sách, không phân
  // trang (client chỉ gửi typelevel/parentId) — nhưng bất biến
  // paged chung vẫn cho slice nhất quán records > rows.length qua,
  // nhãn Tổng = rows.length đếm thiếu và sửa/xóa trên danh sách bị
  // cắt như đầy đủ. Ép đúng nguyên danh sách BFF chuẩn hóa mảng
  // trần: records === rows.length, page === 1, total 1 (0 khi rỗng).
  if (
    obj.records !== rows.length ||
    obj.page !== 1 ||
    obj.total !== (rows.length === 0 ? 0 : 1)
  ) {
    throw new Error(INVALID);
  }
  const parsed = rows.map((r) => parseRow(r, level, parentId.trim()));
  if (new Set(parsed.map((r) => r.Id)).size !== parsed.length) throw new Error(INVALID);
  return parsed;
}

export interface AntibioticFormValues {
  Id: string;
  typeName: string;
  qxjb: string;
}

/** GetById khi sửa: bản ghi phải khớp cấp/cha của panel đang thao tác. */
export function antibioticFormFromData(
  data: unknown,
  level: AntibioticLevel,
  parentId = '',
): AntibioticFormValues {
  if (level === '2' && !parentId.trim()) throw new Error('Vui lòng chọn nhóm lớn trước');
  const row = parseRow(data, level, parentId.trim());
  return { Id: row.Id, typeName: row.typeName, qxjb: row.qxjb };
}

export interface AntibioticSubmitPayload {
  keyValue?: string;
  entity: {
    Id?: string;
    typeName: string;
    typelevel: AntibioticLevel;
    qxjb: string;
    qxjbmc: string;
    parentId: string | null;
  };
}

/**
 * Payload đúng AcceptClick gốc: typelevel theo lưới, parentId theo
 * nhóm lớn đã chọn (cấp 1 null), qxjbmc = text option qxjb.
 */
export function buildAntibioticSubmitPayload(input: {
  keyValue?: string;
  level: AntibioticLevel;
  parentId?: string;
  typeName: string;
  qxjb: string;
}): AntibioticSubmitPayload {
  const typeName = input.typeName.trim();
  if (!typeName) throw new Error('Vui lòng nhập tên phân loại');
  const option = QXJB_OPTIONS.find((o) => o.value === input.qxjb);
  if (!option) throw new Error('Lấy cấp quyền thất bại!');
  const parentId = input.parentId?.trim() ?? '';
  if (input.level === '2' && !parentId) throw new Error('Vui lòng chọn nhóm lớn trước');
  const payload: AntibioticSubmitPayload = {
    entity: {
      typeName,
      typelevel: input.level,
      qxjb: option.value,
      qxjbmc: option.label,
      parentId: input.level === '2' ? parentId : null,
    },
  };
  const key = input.keyValue?.trim();
  if (key) {
    payload.keyValue = key;
    payload.entity.Id = key;
  }
  return payload;
}

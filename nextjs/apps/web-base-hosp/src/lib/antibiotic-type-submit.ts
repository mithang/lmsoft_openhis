import { QXJB_OPTIONS } from './antibiotic-type';

/**
 * dot-2497 review vòng 66 slice 3 (AntibioticType A359 Index/
 * A360 Form kế thừa ControllerBase — view thật gốc
 * AntibioticTypeQuerry.cshtml + AntibioticTypeSettingForm
 * .cshtml; A361 Details chờ user ký): form gốc Cấp phân loại
 * là label theo lưới đang thao tác (1 nhóm lớn/2 nhóm con),
 * *Tên phân loại bắt buộc, Cấp quyền qxjb select 0/1/2 và
 * qxjbmc = text option đã chọn, parentId hidden theo nhóm
 * lớn đã chọn (cấp 1 trống, thêm cấp 2 bắt buộc chọn nhóm
 * lớn trước, sửa cấp 2 gốc gửi parentId='' vì repo
 * SubmitForm update không ghi parentId). HOSP.API
 * AntibioticType_SubmitForm_AntibioticType chỉ ép typelevel
 * 1/2 + cấp 2 có cha sau overlay entity cũ + suy qxjbmc khi
 * qxjb 0/1/2 + OrganizeId phiên + zt='1', KHÔNG Require
 * typeName/qxjb; repo insert/update thẳng xt_kssType — gọi
 * thẳng /api/base tạo phân loại tên null/rỗng, qxjb lạ giữ
 * qxjbmc client tự khai, cấp 1 kèm cha bị ép null lặng lẽ,
 * keyValue lệch entity.Id ghi đè bản ghi khác. DeleteData
 * Key(Id/id/keyValue) ép số/mảng thành chuỗi/csv rồi xóa
 * theo khóa rác. Đọc: SelectGridList typelevel thiếu/lạ
 * trả [] giả, cấp 2 thiếu cha trả dòng mồ côi parentId IS
 * NULL như chi tiết của nhóm đang chọn, cấp 1 kèm cha lọc
 * con của cha đó như nhóm lớn, GetById thiếu khóa trả row
 * null giả. UI Next đúng gốc nhưng gọi thẳng bỏ qua UI
 * được. BFF ép đúng form/đọc gốc phía server (tiền lệ
 * dot-2427..2494): khóa id/keyValue/entity.Id mọi biến thể
 * hoa/thường phải chuỗi không rỗng và khớp nhau, entity.Id
 * không được có khi tạo mới; typeName/typelevel/qxjb bắt
 * buộc đúng enum gốc (số 1/2, 0/1/2 chuẩn hóa chuỗi như
 * Newtonsoft bind), qxjbmc nếu gửi phải khớp text option,
 * zt nếu gửi chỉ '1' như gốc/API ép; cha cấp 1 phải vắng/
 * rỗng, tạo cấp 2 bắt buộc cha khác chính nó, sửa cấp 2
 * parentId rỗng bị bỏ để overlay giữ cha cũ như gốc (API
 * overlay explicit '' sẽ throw), cha gửi kèm phải chuỗi
 * không rỗng khác chính nó. GetSelectJson parentId vắng/
 * rỗng = cấp 1 như form thuốc gốc, chỉ kiểm dạng chuỗi.
 * Hàm sửa payload đã sanitize (null đã bị sanitize bỏ) và
 * trả lỗi tiếng Việt hoặc null khi hợp lệ.
 */

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  record: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(record).filter((k) => k.toLowerCase() === lowerName);
}

/**
 * Khóa id/keyValue cấp cao nhất (+ entity.Id khi có): mọi khóa
 * không rỗng phải là chuỗi và khớp nhau; trả khóa đã trim,
 * null khi vắng mặt, undefined khi lệch dạng/lệch nhau.
 */
function collectKey(
  payload: Record<string, unknown>,
  entity?: Record<string, unknown>,
): string | null | undefined {
  let key: string | null = null;
  const sources: Array<[Record<string, unknown>, string[]]> = [
    [payload, ['id', 'keyvalue']],
  ];
  if (entity) sources.push([entity, ['id']]);
  for (const [record, names] of sources) {
    for (const name of names) {
      for (const k of matchingKeys(record, name)) {
        const value = record[k];
        if (typeof value === 'string' && value.trim() === '') continue;
        if (typeof value !== 'string') return undefined;
        const trimmed = value.trim();
        record[k] = trimmed;
        if (key !== null && key !== trimmed) return undefined;
        key = trimmed;
      }
    }
  }
  return key;
}

/** Enum chuỗi gốc: nhận '1' hoặc số 1 (Newtonsoft bind), chuẩn hóa chuỗi. */
function enumValue(
  entity: Record<string, unknown>,
  lowerName: string,
  allowed: readonly string[],
): string | null | undefined {
  const keys = matchingKeys(entity, lowerName);
  if (keys.length === 0) return null;
  let result: string | null = null;
  for (const k of keys) {
    const value = entity[k];
    const normalized =
      typeof value === 'string'
        ? value.trim()
        : typeof value === 'number' && Number.isInteger(value)
          ? String(value)
          : '';
    if (!allowed.includes(normalized)) return undefined;
    entity[k] = normalized;
    if (result !== null && result !== normalized) return undefined;
    result = normalized;
  }
  return result;
}

export function validateAntibioticTypeSubmit(
  payload: Record<string, unknown>,
): string | null {
  const entity = payload.entity;
  if (!isPlainRecord(entity)) return 'Vui lòng nhập tên phân loại';

  const editKey = collectKey(payload);
  if (editKey === undefined) return 'Bản ghi loại kháng sinh không hợp lệ';
  // entity.Id khi tạo mới: API lấy entity.Id làm khóa sửa nên
  // bản ghi "tạo" thực chất ghi đè bản ghi cũ đó; khi sửa
  // entity.Id phải khớp khóa cấp cao nhất (UI gửi cả hai).
  const entityKey = collectKey({}, entity);
  if (entityKey === undefined || (entityKey !== null && entityKey !== editKey))
    return 'Bản ghi loại kháng sinh không hợp lệ';
  const isEdit = editKey !== null;

  const typeNameKeys = matchingKeys(entity, 'typename');
  if (typeNameKeys.length === 0) return 'Vui lòng nhập tên phân loại';
  for (const k of typeNameKeys) {
    const value = entity[k];
    if (typeof value !== 'string' || value.trim() === '')
      return 'Vui lòng nhập tên phân loại';
    entity[k] = value.trim();
  }

  const typelevel = enumValue(entity, 'typelevel', ['1', '2']);
  if (!typelevel)
    return 'Lấy cấp phân loại thất bại, vui lòng quay lại giao diện tra cứu và thao tác lại!';

  const qxjb = enumValue(
    entity,
    'qxjb',
    QXJB_OPTIONS.map((o) => o.value),
  );
  if (!qxjb) return 'Lấy cấp quyền thất bại!';
  const qxjbmc = QXJB_OPTIONS.find((o) => o.value === qxjb)?.label;
  for (const k of matchingKeys(entity, 'qxjbmc')) {
    if (entity[k] !== qxjbmc) return 'Lấy cấp quyền thất bại!';
  }

  for (const k of matchingKeys(entity, 'zt')) {
    const value = entity[k];
    if (value !== '1' && value !== 1) return 'Bản ghi loại kháng sinh không hợp lệ';
    entity[k] = '1';
  }

  let parentId: string | null = null;
  for (const k of matchingKeys(entity, 'parentid')) {
    const value = entity[k];
    if (typeof value === 'string' && value.trim() === '') {
      // Rỗng = vắng mặt: sửa cấp 2 overlay giữ cha cũ như gốc,
      // explicit '' qua API sẽ bị throw thiếu nhóm lớn.
      delete entity[k];
      continue;
    }
    if (typeof value !== 'string') return 'Vui lòng chọn nhóm lớn trước';
    const trimmed = value.trim();
    entity[k] = trimmed;
    if (parentId !== null && parentId !== trimmed)
      return 'Bản ghi loại kháng sinh không hợp lệ';
    parentId = trimmed;
  }
  if (typelevel === '1' && parentId !== null)
    return 'Bản ghi loại kháng sinh không hợp lệ';
  if (typelevel === '2') {
    if (parentId === null && !isEdit) return 'Vui lòng chọn nhóm lớn trước';
    if (parentId !== null && parentId === editKey)
      return 'Bản ghi loại kháng sinh không hợp lệ';
  }

  return null;
}

export function validateAntibioticTypeDelete(
  payload: Record<string, unknown>,
): string | null {
  const key = collectKey(payload);
  if (!key) return 'Vui lòng chọn loại kháng sinh cần xóa';
  if (isPlainRecord(payload.entity)) {
    const entityKey = collectKey({}, payload.entity);
    if (entityKey === undefined || (entityKey !== null && entityKey !== key))
      return 'Vui lòng chọn loại kháng sinh cần xóa';
  }
  return null;
}

export function validateAntibioticTypeRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  if (action === 'AntibioticType_GetById') {
    const key = collectKey(payload);
    return key ? null : 'Bản ghi loại kháng sinh không hợp lệ';
  }

  // SelectGridList + GetSelectJson: parentId nếu gửi phải chuỗi.
  let parentId: string | null = null;
  for (const k of matchingKeys(payload, 'parentid')) {
    const value = payload[k];
    if (typeof value === 'string' && value.trim() === '') continue;
    if (typeof value !== 'string') return 'Vui lòng chọn nhóm lớn trước';
    const trimmed = value.trim();
    payload[k] = trimmed;
    if (parentId !== null && parentId !== trimmed)
      return 'Bản ghi loại kháng sinh không hợp lệ';
    parentId = trimmed;
  }
  if (action === 'AntibioticType_GetSelectJson') return null;

  const typelevel = enumValue(payload, 'typelevel', ['1', '2']);
  if (!typelevel)
    return 'Lấy cấp phân loại thất bại, vui lòng quay lại giao diện tra cứu và thao tác lại!';
  if (typelevel === '1' && parentId !== null)
    return 'Bản ghi loại kháng sinh không hợp lệ';
  if (typelevel === '2' && parentId === null)
    return 'Vui lòng chọn nhóm lớn trước';
  return null;
}

/**
 * dot-2467 review vòng 57 slice 1 (Project A153/A154/A155
 * ProjectType/ProjectTypeForm/ProjectTypeChildForm + A157
 * UpdateProjectMx + A423/A424/A425 Index/Form/Details kế thừa
 * PARTIAL): Web MVC gốc ProjectController ProjectType/Form/
 * ChildForm chỉ View() và repo không có .cshtml Project (view
 * thiếu D8 ma trận), nghiệp vụ thật ở action dữ liệu phẳng:
 * insertMl/updateMl(kmmc, kmdm, sjkmdm, xmlx, gmlbz, sl, zt),
 * InsertProjectMx/UpdateProjectMx(kmdm, xmdm), deleteMl(kmdm).
 * HOSP.API BaseController.Sys2 Project_* đọc param phẳng bằng
 * P/PInt/PDecimal (không nhìn entity lồng): thiếu/rỗng kmmc/kmdm
 * -> null vẫn InsertMl/UpdateMl (dòng sys_kmglzb mồ côi, sửa xóa
 * tên/mã cũ), thiếu xmlx/gmlbz/sl -> mặc định 0 và zt -> 1 lặng
 * lẽ nên sửa vắng mặt/rỗng ghi đè số cũ thành 0/1 (SQL UpdateMl
 * cập nhật toàn cột, không overlay giữ cũ), sjkmdm = kmdm tạo
 * nút tự cha không tới được trên cây và không xóa được
 * (DeleteMl thấy mục con là chính nó), InsertProjectMx thiếu
 * kmdm/xmdm -> insert sys_kmglmx mồ côi, xmdm gốc là id nguyên
 * dương sfxmId/ypId (GetXmandYp) nên xmdm lạ không bao giờ khớp
 * ứng viên, DeleteMl thiếu kmdm -> lỗi "còn mục con" sai nghĩa.
 * UI Next (flatSubmit) gửi phẳng + entity + keyValue=kmdm khi
 * sửa, required kmmc/kmdm; gọi thẳng /api/base bỏ qua UI được
 * nên BFF ép phía server: kmmc/kmdm bắt buộc, số lệch dạng 400,
 * sửa bắt buộc đủ xmlx/gmlbz/sl/zt hợp lệ, tạo mới vắng mặt số
 * giữ mặc định API gốc (0/0/0/1), sjkmdm rỗng = gốc như gốc,
 * keyValue nếu có phải khớp kmdm. Khóa khác hoa/thường vẫn nhận
 * như P/Newtonsoft, chuỗi trim tại chỗ. Hàm sửa payload đã
 * sanitize và trả lỗi tiếng Việt hoặc null khi hợp lệ.
 *
 * dot-2505 review vòng 69 slice 2 (A153 ProjectType + A154
 * ProjectTypeChildForm + A155 ProjectTypeForm): 3 action đọc
 * TreeViewdata/GetSjdm (không tham số gốc) + GetMlByKmdm(kmdm)
 * chưa validate — P ép mảng->csv/bool->true-false/object->JSON
 * thành mã tìm rác, thiếu kmdm trả [] giả, page/rows/keyword UI
 * gửi kèm lên upstream lặng lẽ. Submit entity (bản sao phẳng UI,
 * API không đọc) lệch phẳng/keyValue/entity.id khai khi tạo/
 * audit CreateTime/LastModifyTime/Organizeld/field lạ vẫn lên
 * upstream; sl "2,5" PDecimal gốc nhận (Replace ","->".") bị
 * chặn oan, sl quá dài tràn decimal gốc lỗi 500, tự-cha khác
 * hoa/thường lọt (DeleteMl SQL collation CI thấy con là chính
 * nó). Nay đọc chỉ giữ kmdm bắt buộc cho GetMlByKmdm (Tree/
 * GetSjdm upstream {}), submit entity nếu có phải khớp phẳng
 * từng trường + id khớp kmdm khi sửa/cấm khi tạo, upstream đúng
 * 7 tham số gốc (cắt entity/keyValue/id/audit/identity/field
 * lạ), sl phẩy thập phân chuẩn hoá chấm + chặn tràn decimal,
 * int dấu + như PInt gốc chuẩn hoá, text kmmc ≤500/kmdm/
 * sjkmdm ≤200, tự-cha so không phân biệt hoa/thường.
 *
 * dot-2520 review vòng 74 slice 2 (A157 UpdateProjectMx): mở UI
 * xóa chi tiết Mx sau khi backend dot-2406 sửa UpdateMx lọc
 * kmdm+xmdm+OrganizeId; validator Mx dùng chung Insert/Update
 * nay dựng lại upstream đúng {kmdm, xmdm} (cắt audit/identity/
 * entity/keyValue/id/zt/field lạ), kmdm ≤200, xmdm chuẩn hoá.
 * Residual: bản sửa A157 chưa deploy runtime 5333 (parent-only)
 * + bảng vendor sys_kmglzb/sys_kmglmx vắng demo DB — A157 giữ
 * PARTIAL tới live-check sau deploy, targeted PASS không promote.
 *
 * dot-2584 review95 slice3 (A153/A154/A155 + A157): miền giá trị
 * form — GetXmandYp switch xmlx 1 hạng mục phí/2 thuốc/khác HỢP
 * cả hai nguồn nên xmlx ngoài {1,2} trộn phí+thuốc vào gói, zt
 * ngoài {0,1} trạng thái không nghĩa, sl số lượng âm; cả ba qua
 * BFF khi gọi thẳng. Nay giá trị có mặt phải đúng miền (tạo mới
 * vắng mặt giữ mặc định API gốc dot-2467, gmlbz không rõ miền
 * gốc nên giữ int32 không bịa enum).
 *
 * dot-2598 review vòng 100 slice2 (A153/A154/A155/A157):
 * GetProjectMx/GetXmandYp đọc Mx/ứng viên của trang dự án chưa
 * wire validator — thiếu kmdm GetProjectMx trả [] giả (SQL
 * kmdm=null), GetXmandYp xmlx vắng + kmdm thiếu/lệch repo deref
 * xm.xmlx NullReference 500 mờ, xmlx lạ/rác PInt ép 0 rơi
 * switch default hợp cả phí+thuốc (đúng rủi ro dot-2584 ở
 * submit nhưng đường đọc gọi thẳng vẫn lọt). Nay kmdm bắt buộc
 * cả hai, xmlx có mặt phải đúng {1,2} chuẩn hoá, vắng mặt giữ
 * vắng (repo tự tra theo kmdm như gốc/UI xmlx null); DeleteMl
 * dựng lại đúng {kmdm} + chặn quá dài như Mx submit dot-2520.
 * Bảng sys_kmglzb/sys_kmglmx vắng demo DB (vendor DDL) giữ
 * PARTIAL, BFF không bịa dữ liệu.
 */
import { isBadKeyText } from './alias-guard';

function matchingKeys(
  payload: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(payload).filter((k) => k.toLowerCase() === lowerName);
}

/** Đọc 1 trường phẳng: vắng mặt -> undefined, trùng khóa khác
 *  hoa/thường lệch giá trị -> 'invalid', còn lại giá trị đã trim
 *  (số hữu hạn -> chuỗi như P gốc ToString). */
function flatText(
  payload: Record<string, unknown>,
  lowerName: string,
): string | undefined | 'invalid' {
  let found: string | undefined;
  for (const key of matchingKeys(payload, lowerName)) {
    const value = payload[key];
    if (value === undefined || value === null) continue;
    if (
      typeof value !== 'string' &&
      !(
        typeof value === 'number' &&
        Number.isFinite(value) &&
        // dot-2688: số dạng mũ thành mã '1e+21' không hợp lệ.
        !/[eE]/.test(String(value))
      )
    ) {
      return 'invalid';
    }
    const text = String(value).trim();
    if (found !== undefined && found !== text) return 'invalid';
    found = text;
    payload[key] = text;
  }
  return found;
}

function isIntText(text: string): boolean {
  // PInt gốc int.TryParse NumberStyles.Integer nhận dấu +/-
  if (!/^[+-]?\d+$/.test(text)) return false;
  const value = Number(text);
  return value >= -2147483648 && value <= 2147483647;
}

function isDecimalText(text: string): boolean {
  // PDecimal gốc Replace ","->"." rồi decimal.TryParse: phẩy thập
  // phân hợp lệ; chặn tràn decimal .NET (tối đa 29 chữ số ý nghĩa)
  // thay vì để upstream lỗi 500.
  if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/.test(text)) return false;
  const digits = text.replace(/^[+-]/, '').replace(/[.,]/, '').replace(/^0+/, '');
  return digits.length <= 29 && Number.isFinite(Number(text.replace(',', '.')));
}

/** dot-2700 review128: dạng canonical decimal giữ nguyên chữ
 *  số (bỏ +/0 đầu/0 cuối lẻ, -0->0, phẩy->chấm) để so alias
 *  entity/phẳng chính xác, không qua double (dot-2688). */
function canonicalDecimalText(text: string): string {
  const normalized = text.replace(',', '.');
  const sign = normalized.startsWith('-') ? '-' : '';
  const unsigned = normalized.replace(/^[+-]/, '');
  const [intRaw, fracRaw = ''] = unsigned.split('.');
  const intPart = intRaw.replace(/^0+(?=\d)/, '') || '0';
  const fracPart = fracRaw.replace(/0+$/, '');
  if (intPart === '0' && fracPart === '') return '0';
  return sign + intPart + (fracPart ? `.${fracPart}` : '');
}

const ML_MAX_CODE_LENGTH = 200;
const ML_MAX_NAME_LENGTH = 500;

/** Giá trị 1 trường trong entity UI: vắng mặt -> undefined, null
 *  -> '' (khai rỗng), trùng khóa khác case lệch -> 'invalid'. */
function entityText(
  entity: Record<string, unknown>,
  lowerName: string,
): string | undefined | 'invalid' {
  let found: string | undefined;
  for (const key of matchingKeys(entity, lowerName)) {
    const value = entity[key];
    if (value === undefined) continue;
    if (
      value !== null &&
      typeof value !== 'string' &&
      !(
        typeof value === 'number' &&
        Number.isFinite(value) &&
        !/[eE]/.test(String(value))
      )
    ) {
      return 'invalid';
    }
    const text = value === null ? '' : String(value).trim();
    if (found !== undefined && found !== text) return 'invalid';
    found = text;
  }
  return found;
}

const ML_NUMBERS = [
  { name: 'xmlx', label: 'Loại dự án', int: true },
  { name: 'gmlbz', label: 'Cờ gói mẫu', int: true },
  { name: 'sl', label: 'Số lượng', int: false },
  { name: 'zt', label: 'Trạng thái', int: true },
] as const;

/**
 * Đọc hỗ trợ A153/A154/A155: TreeViewdata/GetSjdm gốc không tham
 * số (upstream {}), GetMlByKmdm/GetProjectMx/GetXmandYp bắt buộc
 * kmdm duy nhất nhất quán mọi hoa/thường; GetXmandYp xmlx có mặt
 * phải đúng {1,2} (dot-2598, vắng mặt giữ vắng cho repo tra gốc);
 * param lạ/page/rows bị bỏ, lỗi không echo giá trị.
 */
export function validateProjectRead(
  action: string,
  payload: Record<string, unknown>,
): string | null {
  const out: Record<string, unknown> = {};
  if (
    action === 'Project_GetMlByKmdm' ||
    action === 'Project_GetProjectMx' ||
    action === 'Project_GetXmandYp'
  ) {
    const kmdm = flatText(payload, 'kmdm');
    if (kmdm === 'invalid' || !kmdm || kmdm.length > ML_MAX_CODE_LENGTH) {
      return 'Vui lòng chọn một dự án/gói mẫu';
    }
    out.kmdm = kmdm;
    if (action === 'Project_GetXmandYp') {
      const xmlx = flatText(payload, 'xmlx');
      if (xmlx !== undefined) {
        if (
          xmlx === 'invalid' ||
          !isIntText(xmlx) ||
          ![1, 2].includes(Number(xmlx))
        ) {
          return 'Loại dự án không hợp lệ (1: hạng mục phí, 2: thuốc)';
        }
        out.xmlx = String(Number(xmlx));
      }
    }
  } else if (action !== 'Project_TreeViewdata' && action !== 'Project_GetSjdm') {
    return 'Thao tác không hợp lệ';
  }
  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, out);
  return null;
}

export function validateProjectMlSubmit(
  payload: Record<string, unknown>,
  isUpdate: boolean,
): string | null {
  const kmmc = flatText(payload, 'kmmc');
  if (kmmc === 'invalid' || !kmmc) return 'Vui lòng nhập Tên mục/dự án';
  if (kmmc.length > ML_MAX_NAME_LENGTH) return 'Tên mục/dự án không hợp lệ';
  const kmdm = flatText(payload, 'kmdm');
  if (kmdm === 'invalid' || !kmdm) return 'Vui lòng nhập Mã mục';
  // dot-2700 review128: own-code/FK cha mã rác không selector
  // nào tham chiếu nổi (tiền lệ own-code dot-2675).
  if (kmdm.length > ML_MAX_CODE_LENGTH || isBadKeyText(kmdm)) {
    return 'Mã mục không hợp lệ';
  }

  // Khóa sửa UI gửi keyValue + entity.id = kmdm (idField 'id');
  // tạo mới không gửi khóa nào. Khai khóa khi tạo / lệch kmdm là
  // gọi thẳng mâu thuẫn (updateMl gốc khóa theo kmdm) -> chặn.
  for (const keyName of ['keyvalue', 'id'] as const) {
    const key = flatText(payload, keyName);
    if (key === 'invalid' || (key && (!isUpdate || key !== kmdm))) {
      return 'Bản ghi dự án/gói mẫu không hợp lệ';
    }
  }

  const sjkmdm = flatText(payload, 'sjkmdm');
  if (
    sjkmdm === 'invalid' ||
    (sjkmdm && (sjkmdm.length > ML_MAX_CODE_LENGTH || isBadKeyText(sjkmdm)))
  ) {
    return 'Mã mục cấp trên không hợp lệ';
  }
  if (sjkmdm && sjkmdm.toLowerCase() === kmdm.toLowerCase()) {
    return 'Mã mục cấp trên không được trùng Mã mục';
  }

  const numbers = new Map<string, string>();
  for (const field of ML_NUMBERS) {
    const text = flatText(payload, field.name);
    if (text === 'invalid') return `${field.label} không hợp lệ`;
    if (text === undefined || text === '') {
      // Tạo mới giữ mặc định API gốc; sửa vắng mặt/rỗng sẽ ghi đè
      // số cũ thành 0/zt=1 lặng lẽ (UpdateMl toàn cột) -> chặn.
      if (isUpdate) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    const valid = field.int ? isIntText(text) : isDecimalText(text);
    if (!valid) return `${field.label} không hợp lệ`;
    // dot-2584: miền giá trị gốc (xem đầu file).
    if (field.name === 'xmlx' && ![1, 2].includes(Number(text))) {
      return 'Loại dự án không hợp lệ (1: hạng mục phí, 2: thuốc)';
    }
    if (field.name === 'zt' && ![0, 1].includes(Number(text))) {
      return 'Trạng thái không hợp lệ (1: hiệu lực, 0: ngừng)';
    }
    if (field.name === 'sl' && Number(text.replace(',', '.')) < 0) {
      return 'Số lượng không được âm';
    }
    numbers.set(
      field.name,
      field.int ? String(Number(text)) : text.replace(',', '.'),
    );
  }

  // entity là bản sao phẳng UI (flatSubmit), API gốc không đọc:
  // nếu có phải khớp phẳng từng trường, audit/identity/field lạ
  // trong entity bị cắt cùng entity ở bước dựng lại payload.
  const entityKeys = matchingKeys(payload, 'entity');
  if (entityKeys.length > 1) return 'Bản ghi dự án/gói mẫu không hợp lệ';
  if (entityKeys.length === 1) {
    const entity = payload[entityKeys[0]];
    if (!entity || typeof entity !== 'object' || Array.isArray(entity)) {
      return 'Bản ghi dự án/gói mẫu không hợp lệ';
    }
    const record = entity as Record<string, unknown>;
    const entityId = entityText(record, 'id');
    if (
      entityId === 'invalid' ||
      (entityId && (!isUpdate || entityId !== kmdm))
    ) {
      return 'Bản ghi dự án/gói mẫu không hợp lệ';
    }
    const textFields: [string, string | undefined][] = [
      ['kmmc', kmmc],
      ['kmdm', kmdm],
      ['sjkmdm', sjkmdm ?? ''],
    ];
    for (const [name, flat] of textFields) {
      const value = entityText(record, name);
      if (value === 'invalid') return 'Bản ghi dự án/gói mẫu không hợp lệ';
      if (value !== undefined && value !== flat) {
        return 'Bản ghi dự án/gói mẫu không hợp lệ';
      }
    }
    for (const field of ML_NUMBERS) {
      const value = entityText(record, field.name);
      if (value === 'invalid') return 'Bản ghi dự án/gói mẫu không hợp lệ';
      if (value === undefined) continue;
      const flat = numbers.get(field.name);
      const same =
        flat !== undefined &&
        value !== '' &&
        (field.int
          ? isIntText(value) && Number(value) === Number(flat)
          : isDecimalText(value) &&
            canonicalDecimalText(value) === canonicalDecimalText(flat));
      if (!same) return 'Bản ghi dự án/gói mẫu không hợp lệ';
    }
  }

  // Upstream đúng 7 tham số insertMl/updateMl gốc: cắt entity/
  // keyValue/id/audit/identity/field lạ client khai.
  const out: Record<string, unknown> = { kmmc, kmdm };
  if (sjkmdm !== undefined) out.sjkmdm = sjkmdm;
  for (const field of ML_NUMBERS) {
    const value = numbers.get(field.name);
    if (value !== undefined) out[field.name] = value;
  }
  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, out);
  return null;
}

export function validateProjectMxSubmit(
  payload: Record<string, unknown>,
): string | null {
  const kmdm = flatText(payload, 'kmdm');
  if (
    kmdm === 'invalid' ||
    !kmdm ||
    kmdm.length > ML_MAX_CODE_LENGTH ||
    // dot-2700 review128: kmdm FK mã rác như MlSubmit.
    isBadKeyText(kmdm)
  ) {
    return 'Vui lòng chọn một dự án/gói mẫu';
  }
  const xmdm = flatText(payload, 'xmdm');
  if (
    xmdm === 'invalid' ||
    !xmdm ||
    !isIntText(xmdm) ||
    Number(xmdm) <= 0
  ) {
    return 'Vui lòng chọn một hạng mục/thuốc hợp lệ';
  }
  // dot-2520 (A157): upstream đúng 2 tham số gốc Insert/UpdateMx
  // {kmdm, xmdm} như validateProjectMlSubmit — cắt audit/identity/
  // entity/keyValue/id/zt/field lạ client khai, xmdm chuẩn hoá
  // "+12"/"0012" -> "12". Insert dùng chung nên cùng fail-closed.
  const out: Record<string, unknown> = {
    kmdm,
    xmdm: String(Number(xmdm)),
  };
  for (const key of Object.keys(payload)) delete payload[key];
  Object.assign(payload, out);
  return null;
}

export function validateProjectDeleteMl(
  payload: Record<string, unknown>,
): string | null {
  const kmdm = flatText(payload, 'kmdm');
  if (
    kmdm === 'invalid' ||
    !kmdm ||
    kmdm.length > ML_MAX_CODE_LENGTH ||
    // dot-2700 review128: kmdm FK mã rác như MlSubmit.
    isBadKeyText(kmdm)
  ) {
    return 'Vui lòng chọn một dự án/gói mẫu';
  }
  // dot-2598: upstream đúng {kmdm} deleteMl gốc, cắt audit/
  // identity/field lạ như Mx submit dot-2520.
  for (const key of Object.keys(payload)) delete payload[key];
  payload.kmdm = kmdm;
  return null;
}

/**
 * dot-2443 review vòng 42 (Organize batch 81 view thật, A405–A407
 * Index/Form/Details PARTIAL): Views/Organize/Form.cshtml gốc bắt
 * buộc Cấp trên ParentId (select required, GetChildTreeSelectJson)
 * + Tên* Name + Mã* Code + Phân loại* CategoryCode (ItemsData
 * OrganizeType) + Điện thoại* TelePhone + Địa chỉ* Address; tùy
 * chọn ShortName/gjjgdm/ybxzqhCode/ybxzqhName/Email/WeChat/Fax/
 * px/Description, checkbox zt Hiệu lực. Details.cshtml cùng form
 * + audit (không submit riêng). HOSP.API Organize_SubmitForm
 * (BaseController.Sys.cs) khóa Key(r), Ent overlay khi sửa, chặn
 * ParentId=keyValue, chỉ Require ParentId + Code, ApplyFlag zt,
 * TopOrganizeId = cấu hình — Name/CategoryCode/TelePhone/Address
 * thiếu = null vào Sys_Organize, sửa explicit rỗng xóa cũ, cờ lạ
 * thành "0" lặng lẽ (tắt Hiệu lực), px/field tùy chọn lệch dạng
 * lọt Ent. UI Next required đủ nhưng gọi thẳng /api/base bỏ qua
 * UI được. BFF ép server (tiền lệ dot-2427..2442): tạo mới ép
 * required, sửa vắng mặt giữ overlay, explicit rỗng/lệch dạng
 * 400; tùy chọn chuỗi (rỗng = xóa chủ đích), ParentId trùng khóa
 * sửa 400 như API; px int32 (rỗng = vắng mặt); zt
 * 1/0/true/false/on/off/bool (rỗng = vắng mặt). Khóa sửa chuỗi
 * không trắng (entity.Id không phải khóa API), khóa entity khác
 * hoa/thường như Ent, trim tại chỗ. Không tự tạo tổ chức cấp cao
 * nhất/admin (bản Areas) hay đụng IsRoot — chờ user.
 */
import { isBadKeyText } from './alias-guard';

// dot-2806 review145 X-22/X-23: ParentId FK cây key-check
// isBadKeyText như strict 'fk' (trước tier1 chỉ chặn tự-làm-cha);
// rỗng giữ ngữ nghĩa cũ, tên khoảng trắng giữ nguyên.
// dot-2847 review152 X-22/X-23: Code/CategoryCode/gjjgdm/
// ybxzqhCode mã chính/FK key-check isBadKeyText như strict
// 'fk' (trước tier1 text thường); tên/địa chỉ khoảng trắng giữ.
const TEXT_REQUIRED = [
  { name: 'parentid', label: 'Cơ sở cấp trên', key: false },
  { name: 'name', label: 'Tên cơ sở', key: false },
  { name: 'code', label: 'Mã cơ sở', key: true },
  { name: 'categorycode', label: 'Phân loại cơ sở', key: true },
  { name: 'telephone', label: 'Điện thoại', key: false },
  { name: 'address', label: 'Địa chỉ', key: false },
] as const;

const TEXT_OPTIONAL = [
  { name: 'shortname', label: 'Tên viết tắt', key: false },
  { name: 'gjjgdm', label: 'Mã quốc gia', key: true },
  { name: 'ybxzqhcode', label: 'Mã vùng BHYT', key: true },
  { name: 'ybxzqhname', label: 'Tên vùng BHYT', key: false },
  { name: 'email', label: 'Email', key: false },
  { name: 'wechat', label: 'WeChat', key: false },
  { name: 'fax', label: 'Fax', key: false },
  { name: 'description', label: 'Giới thiệu', key: false },
] as const;

const FLAG_VALUES = new Set(['1', '0', 'true', 'false', 'on', 'off']);

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function matchingKeys(
  entity: Record<string, unknown>,
  lowerName: string,
): string[] {
  return Object.keys(entity).filter((k) => k.toLowerCase() === lowerName);
}

export function validateOrganizeSubmit(
  payload: Record<string, unknown>,
): string | null {
  let editKey: string | null = null;
  for (const keyName of ['keyValue', 'id'] as const) {
    const value = payload[keyName];
    if (value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    if (typeof value !== 'string') {
      return 'Bản ghi tổ chức không hợp lệ';
    }
    payload[keyName] = value.trim();
    editKey = value.trim();
  }
  const isEdit = editKey !== null;

  const entity = payload.entity;
  if (!isPlainRecord(entity)) {
    return 'Vui lòng chọn cơ sở cấp trên';
  }

  for (const field of TEXT_REQUIRED) {
    const keys = matchingKeys(entity, field.name);
    if (keys.length === 0) {
      if (!isEdit) return `Vui lòng nhập ${field.label}`;
      continue;
    }
    for (const key of keys) {
      const value = entity[key];
      if (typeof value !== 'string' || value.trim() === '') {
        return `Vui lòng nhập ${field.label}`;
      }
      entity[key] = value.trim();
      // dot-2530 (review 77 slice 3, X-31 mirror
      // Organize_SubmitForm): bản Areas chuẩn hóa ParentId
      // "&nbsp;" (placeholder cây chọn cấp trên) thành null =
      // tổ chức cấp cao nhất; bản gộp theo Controllers bắt
      // buộc cấp trên nên placeholder = chưa chọn, chặn thay
      // vì ghi ParentId rác lên Sys_Organize.
      if (
        field.name === 'parentid' &&
        (entity[key] as string).toLowerCase() === '&nbsp;'
      ) {
        return 'Vui lòng chọn cơ sở cấp trên';
      }
      if (
        field.name === 'parentid' &&
        isBadKeyText(entity[key] as string)
      ) {
        return 'Trường Cơ sở cấp trên không hợp lệ';
      }
      if (field.key && isBadKeyText(entity[key] as string)) {
        return `Trường ${field.label} không hợp lệ`;
      }
      if (field.name === 'parentid' && editKey !== null && entity[key] === editKey) {
        return 'Chọn cơ sở cấp trên sai';
      }
    }
  }

  for (const field of TEXT_OPTIONAL) {
    for (const key of matchingKeys(entity, field.name)) {
      const value = entity[key];
      if (typeof value !== 'string') {
        return `Trường ${field.label} không hợp lệ`;
      }
      entity[key] = value.trim();
      if (
        field.key &&
        entity[key] !== '' &&
        isBadKeyText(entity[key] as string)
      ) {
        return `Trường ${field.label} không hợp lệ`;
      }
    }
  }

  for (const key of matchingKeys(entity, 'px')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    const px =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && /^-?\d+$/.test(value.trim())
          ? Number(value.trim())
          : Number.NaN;
    if (!Number.isInteger(px) || px < -2147483648 || px > 2147483647) {
      return 'Trường Thứ tự phải là số nguyên';
    }
    entity[key] = px;
  }

  for (const key of matchingKeys(entity, 'zt')) {
    const value = entity[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete entity[key];
      continue;
    }
    const valid =
      typeof value === 'boolean' ||
      value === 1 ||
      value === 0 ||
      (typeof value === 'string' &&
        FLAG_VALUES.has(value.trim().toLowerCase()));
    if (!valid) return 'Trạng thái Hiệu lực không hợp lệ';
    if (typeof value === 'string') entity[key] = value.trim();
  }

  return null;
}

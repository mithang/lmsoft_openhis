import { staffPictureDataUriKind } from '@/lib/staff-picture-upload';
import type { StaffRelationsFetch } from './staff-relations';

/**
 * dot-2521 (review74 A211 Staff/GetFormPicture): logic thuần +
 * gọi BFF cho xem trước chữ ký nhân viên chỉ-đọc. Gốc
 * Views/Staff/Form.cshtml: sửa nhân viên sau GetFormJson gọi
 * GET /Staff/GetFormPicture?keyValue=<Id>&orgId=<data.OrganizeId>,
 * có dữ liệu gán dzqmImage src ("Xem trước chữ ký:", alt "Ảnh
 * chữ ký điện tử", cao 40px), rỗng giữ trống, lỗi lặng.
 * StaffController.GetFormPicture lọc SysStaffSignature
 * StaffId=keyValue + OrganizeId=orgId + zt="1" trả
 * ImagePrefix+ImageData (producer duy nhất FileUpLoad .jpg/.png
 * <=10kb ghi ImagePrefix="data:"+ContentType+";base64,");
 * HOSP.API Staff_GetFormPicture trả {image: string|null} với
 * Org(r) envelope, BFF typed StaffFormPictureSchema (dot-2490)
 * chỉ cho null/""/data:image/(jpg|jpeg|png);base64. UI Next
 * trước đây không caller. Nay panel quan hệ nhân viên (lưới lọc
 * đúng OrganizeId của DDL cơ sở như gốc, dot-2412) gọi action
 * này với orgId = cơ sở đã chọn kèm marker scopeOrganizeId
 * khớp để BFF validate cây con rồi đổi envelope (validator
 * staff-submit + ORG_SCOPE_READ_ACTIONS); không cơ sở đã chọn
 * thì chỉ keyValue, envelope cơ sở phiên. Upload
 * dzqmUpload/FileUpLoad A208 mở dot-2794 (uploadStaffPicture
 * cuối file); chọn/kiểm tra/preview local ở
 * StaffSignaturePreview + lib/staff-picture-upload (dot-2779).
 * Payload lệch spec ném lỗi tường minh
 * thay vì hiện rỗng/ảnh giả như lỗi lặng của gốc.
 */

const MALFORMED = 'Ảnh chữ ký trả về không đúng định dạng, chưa thể hiển thị';
const NO_STAFF = 'Vui lòng chọn một bản ghi';
// dot-2592 review98 A211: base64 hợp lệ (không %4=1, đệm đúng vị
// trí) gương StaffFormPictureSchema — 'A'/'AB=' ném tường minh
// thay vì gán src ảnh vỡ vào dzqmImage.
// dot-2599 (review100 A211): tail {2,4} cũ cho base64 2/3/6/7
// ký tự không đệm (không bội 4) qua — không phải output
// Convert.ToBase64String gốc, gán src thành ảnh vỡ. Tail phải
// là nhóm 4 đầy đủ hoặc đệm canonical ==/=.
const IMAGE_RE =
  /^data:image\/(?:jpe?g|png);base64,(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=|[A-Za-z0-9+/]{4})$/i;

/**
 * {image} của Staff_GetFormPicture -> src dzqmImage hoặc null
 * khi chưa có chữ ký (image null/"" như gốc Content(null)/
 * prefix+data đều null). Fail-closed gương
 * StaffFormPictureSchema phía BFF (phòng BFF lạ): thiếu khóa
 * image, trùng casing Image, sai kiểu, URL ngoài/javascript/
 * svg/base64 rác/đệm trắng đều ném — không gán src lạ vào img.
 * Field lạ khác giữ passthrough như convention portal.
 */
export function pictureFromData(data: unknown): string | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(MALFORMED);
  }
  const row = data as Record<string, unknown>;
  if (!('image' in row) || 'Image' in row) throw new Error(MALFORMED);
  const image = row.image;
  if (image === null || image === '') return null;
  if (typeof image !== 'string' || !IMAGE_RE.test(image)) {
    throw new Error(MALFORMED);
  }
  // dot-2779 review141 A211: base64 canonical nhưng byte không
  // phải jpg/png thật (vd "AAAA") hoặc MIME khai lệch magic
  // bytes phải ném tại đây, không gán src ảnh vỡ rồi chờ onError.
  if (staffPictureDataUriKind(image) === null) {
    throw new Error(MALFORMED);
  }
  return image;
}

/**
 * Đọc ảnh chữ ký hiện có của 1 nhân viên qua BFF /api/base.
 * staffId rỗng ném trước khi gọi (gốc chỉ gọi khi sửa bản ghi
 * có keyValue; BFF cũng chặn thiếu keyValue). organizeId là
 * cơ sở đã chọn ở DDL (OrganizeId của dòng lưới): gửi kèm
 * orgId như gốc + scopeOrganizeId khớp để BFF kiểm cây con;
 * rỗng = phạm vi cơ sở phiên, không khai org.
 */
export async function fetchStaffPicture(
  fetchFn: StaffRelationsFetch,
  staffId: string,
  organizeId: string,
): Promise<string | null> {
  const id = staffId.trim();
  if (!id) throw new Error(NO_STAFF);
  const qs = new URLSearchParams({
    action: 'Staff_GetFormPicture',
    keyValue: id,
  });
  const org = organizeId.trim();
  if (org) {
    qs.set('orgId', org);
    qs.set('scopeOrganizeId', org);
  }
  const res = await fetchFn(`/api/base?${qs.toString()}`, {
    headers: { accept: 'application/json' },
  });
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    data?: unknown;
    error?: unknown;
  } | null;
  if (!res.ok || json?.ok !== true) {
    throw new Error(
      typeof json?.error === 'string' && json.error.trim()
        ? json.error.trim()
        : `Lỗi ${res.status}`,
    );
  }
  return pictureFromData(json.data);
}

/**
 * dot-2794 (review143 A211/A208): lưu ảnh chữ ký thật qua BFF
 * POST /api/base action Staff_FileUpLoad (base64 có trần thay
 * multipart gốc; BFF validator strict + backend validate lại
 * + SubmitFor). orgId/scopeOrganizeId gửi khi có cơ sở đã
 * chọn như fetchStaffPicture để BFF kiểm cây con rồi đổi
 * envelope; rỗng = cơ sở phiên. Lỗi máy chủ ném tường minh
 * để UI giữ lựa chọn + hiện lỗi, không báo thành công giả.
 */
export async function uploadStaffPicture(
  fetchFn: StaffRelationsFetch,
  staffId: string,
  organizeId: string,
  file: { fileName: string; contentType: string; contentBase64: string },
): Promise<void> {
  const id = staffId.trim();
  if (!id) throw new Error(NO_STAFF);
  // dot-2819 (review148 A211): thiếu tên/loại/dữ liệu ảnh thì
  // chặn trước fetch như staffId rỗng — không POST chắc chắn
  // bị BFF chặn (lựa chọn UI đã validate, đây là lớp caller).
  if (!file.fileName.trim() || !file.contentType.trim() || !file.contentBase64) {
    throw new Error('Vui lòng chọn một tệp ảnh chữ ký (jpg/png)');
  }
  const body: Record<string, string> = {
    action: 'Staff_FileUpLoad',
    staffId: id,
    fileName: file.fileName,
    contentType: file.contentType,
    contentBase64: file.contentBase64,
  };
  const org = organizeId.trim();
  if (org) {
    body.orgId = org;
    body.scopeOrganizeId = org;
  }
  const res = await fetchFn('/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => null)) as {
    ok?: boolean;
    error?: unknown;
  } | null;
  if (!res.ok || json?.ok !== true) {
    throw new Error(
      typeof json?.error === 'string' && json.error.trim()
        ? json.error.trim()
        : `Lỗi ${res.status}`,
    );
  }
}

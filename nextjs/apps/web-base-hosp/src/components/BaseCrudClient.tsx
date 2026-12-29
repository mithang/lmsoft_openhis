'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { fieldLabel, formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import { baseNumberFieldErrorKind, parseViDecimalText } from '@/lib/decimal-precision';
import {
  formatViDecimalCell,
  formatViDecimalDisplay,
  formatViDecimalInput,
  parseViDateToIso,
} from '@/lib/culture';
import {
  dosageTreeFromRows,
  dosageTreeParams,
  dosageUsageCsv,
  type DosageOption,
} from '@/lib/dosage-tree';
import { auditCellDisplay } from '@/lib/audit-display'; // dot-2696 X-23
import { StaffSignaturePreview } from '@/app/to-chuc/nhan-vien/StaffSignaturePreview';
import {
  pagedCountLabel as basePagedCountLabel,
  pagedCountStateLabel,
} from '@/lib/pagination'; // dot-2644 X-36; dot-2682 wrapper cấp loading/error; dot-2793 panel phụ

/**
 * CRUD danh mục Base dùng chung (dot-147): bảng dữ liệu thật từ BFF /api/base
 * (BaseController trên HOSP.API bọc controller gốc .NET Base), tìm kiếm
 * keyword, phân trang, form thêm/sửa theo fields khai báo (zt là select
 * 1/0), xóa khi có deleteAction, nút thao tác dòng/toolbar theo action gốc.
 * Không nút giả: action nào không khai (backend không phủ) thì không hiện nút.
 * Bảng cuộn ngang trong khung (overflow-x-auto) nên trang không tràn ngang
 * trên mobile. Cột suy từ fields khai báo; dòng rỗng hiện rỗng thật.
 * dot-2934 (review165 slice1 X-21): mọi checkbox (chọn-tất-cả/chọn
 * dòng/ủy quyền/cách dùng/quyền/trực/form) hộp 44x44 h-11 w-11
 * p-2.5 thay hộp 24px đo live r164 ở thu-vien-chung; glyph giữ
 * 24px, nhãn/aria/handler không đổi.
 */

export interface BaseField {
  name: string;
  label: string;
  type?: 'text' | 'date' | 'number' | 'select' | 'password' | 'textarea' | 'checkbox' | 'email';
  options?: { value: string; label: string }[];
  /** dot-1383: select nạp từ từ điển gốc ItemsData_GetSelectJson {code}
   * (vd DoctorTitle/RehabTreatmentMethod của form Staff); cột bảng hiện
   * tên mục thay mã khi từ điển tải được, lỗi tải thì hiện mã gốc. */
  dictCode?: string;
  /** dot-1627: select FK nạp live từ action catalog gốc (TreeSelect/
   * ListSelect/BindSelect trả Node {id,text} hoặc entity rows qua
   * optionsValueField/optionsLabelField, vd badlCode dlCode/dlmc).
   * Cột bảng hiện text thay mã khi tải được, lỗi tải fallback mã gốc
   * như dictCode; giá trị hiện tại ngoài danh sách vẫn hiện option mã
   * gốc (dictSelectOptions) để preload không bị che. Trang thư viện
   * chung (libraryScope) gửi kèm marker để BFF cấp orgScope="*" cho
   * đúng action options allowlist (base-bff). */
  optionsAction?: string;
  optionsParams?: Record<string, string>;
  optionsValueField?: string;
  optionsLabelField?: string;
  /** dot-1627: options phụ thuộc field khác trong form (bfCode theo
   * bqCode như SysWardBed/Form gốc: đổi khu bệnh nạp lại phòng và
   * xóa lựa chọn phòng cũ); param gửi backend trùng tên field cha. */
  optionsDependsOn?: string;
  /** dot-1737: tên param gửi backend cho options phu thuoc khi khác
   * tên field cha (kssType2 theo kssType1 gửi parentId như
   * /AntibioticType/GetSelectJson gốc); thiếu = tên field cha. */
  optionsDependsOnParam?: string;
  /** dot-1737: gia tri field cha dạng "Id|qxjb" (option
   * AntibioticType_GetSelectJson gốc id=Id|qxjb) thì param chi lấy
   * phần trước dấu tách (parentId=typeval.split("|")[0] gốc). */
  optionsDependsOnSplit?: string;
  /** dot-1737: field form chi để suy payload phu (tab kháng sinh
   * kssType1/2/qxjb/... ghi qua SysMedicine_SubmitKssForm riêng như
   * SaveKss gốc), không vào entity chính; van render/validate. */
  submitExclude?: boolean;
  /** dot-1749: field so để trong gửi 0 như submitForm gốc
   * ChargeCategory/Form (+ ChargeCategoryBase/SysCommonCharge
   * CategoryForm): postData.sn rỗng/null thì postData.sn = 0.
   * Không khai = rỗng thì bo khỏi entity như cu (Ent merge old
   * giữ gia tri cu khi sửa, null khi tao). */
  submitEmptyAsZero?: boolean;
  /** dot-1714: combobox free-text như floating selector gốc
   * (ypdwFloatingSelector đơn vị thuốc): input text vẫn gõ tự do,
   * datalist gợi ý nạp live từ action catalog (optionsValueField/
   * optionsLabelField dùng chung, vd ypdwmc/ypdwmc — giá trị gửi là
   * tên đơn vị như gốc, không ép chọn trong danh sách). Khác
   * optionsAction (select FK): cột bảng giữ nguyên giá trị gốc,
   * không map nhãn. */
  suggestionsAction?: string;
  /** dot-2397: floating selector cặp tên->mã gốc (RehabChargeItem
   * Comparison/Form: gõ tên >=2 ký tự gọi BindSelect keyword, chọn
   * dòng điền cả tên lẫn mã field đích). Khác suggestionsAction
   * (nạp một lần, chỉ gợi ý giá trị của chính field): lookup fetch
   * theo keyword đang gõ và chỉ tự điền mã khi tên khớp duy nhất. */
  lookupAction?: string;
  lookupNameField?: string;
  lookupCodeField?: string;
  lookupTargetField?: string;
  lookupExtraFields?: string[];
  /** dot-1726: field điều kiện như div_ypsx/div_sfdl/div_kss form gốc
   * SysMedicineAuthority/Form (getSelectByLx theo rel_lxcode): chi
   * render + validate required + vào payload khi form[field] ===
   * equals; field an không gửi (gốc chi suy rel_value từ div đang
   * hiện). Không khai = hiện mọi lúc như cu. */
  showWhen?: { field: string; equals: string };
  /** dot-1726: gửi entity[submitAsEntity] thay entity[name] (ypsxCode/
   * sfdlCode/kssCode đều suy thanh rel_value như submitForm gốc). */
  submitAsEntity?: string;
  /** dot-1726: field entity suy ra gửi kèm khi field nay hiện và có
   * gia tri (rel_lxywcode/rel_lxywdesc theo loại như gốc). */
  submitDerived?: Record<string, string>;
  /** dot-1726: preload sửa lấy từ src[preloadFrom] thay src[name]
   * (entity chi có rel_value, không có ypsxCode/sfdlCode/kssCode);
   * chi nạp khi showWhen khớp bản ghi, không khớp giữ defaultValue
   * như select gốc van giữ selected mặc định khi đổi loại. */
  preloadFrom?: string;
  placeholder?: string;
  required?: boolean;
  /** Giá trị mặc định khi thêm mới (select gốc không có option rỗng, vd qxjb=0). */
  defaultValue?: string;
  /** Bước nhập số (vd '1' cho thứ tự nguyên); mặc định 'any' để nhập thập phân tiền/giá. */
  step?: string;
  /** Chỉ nhập khi tạo mới (vd mật khẩu ban đầu); sửa hiện ****** disabled như form gốc, không gửi. */
  createOnly?: boolean;
  /** Gửi lồng ngoài entity, vd 'logOnEntity.UserPassword' đúng backend User_SubmitForm. */
  submitAs?: string;
  /** dot-1462: gửi param phẳng cấp cao nhất (Extra), KHÔNG lồng entity —
   * vd asLoginUser: backend Staff_SubmitForm đọc PBool(r,...) từ Extra,
   * SysStaffEntity không có field này nên lồng entity là gửi giả (bị bỏ). */
  submitTopLevel?: boolean;
  /** dot-1462: blur field này (zjh, zjlx='1') suy Birthday/Gender như
   * Staff/Form.cshtml gốc; xem staffIdentityDerive. */
  identityBlur?: boolean;
  /** dot-1329: chỉ ở form (param tạo/ghi, list không có) — ẩn cột, vẫn nhập/gửi như cũ. */
  hideInTable?: boolean;
  /** dot-1329: chỉ ở cột (giá trị list/VO tính sẵn) — không render form, không validate, không vào payload. Cấm kèm required/hideInTable/createOnly/submitAs/password (test khóa); ngoại lệ hide-both duy nhất dot-1534: bao-cao ismx/isty/parentId (mã nội bộ gốc hidden, VO ghi không có — hiện form/payload là sai gốc). */
  hideInForm?: boolean;
}

/** dot-1329: field hiện cột bảng (loại form-only/createOnly/password, giữ cột-only). */
export const tableFields = (fields: BaseField[]) =>
  fields.filter((f) => !f.hideInTable && !f.createOnly && f.type !== 'password');
/** dot-1329: field vào form/payload (loại cột-only, giữ form-only kể cả required). */
export const formFields = (fields: BaseField[]) => fields.filter((f) => !f.hideInForm);

/** dot-2772 (review140 A401/A499): tap field của panel Chi tiết
 * dung view Details gốc — khai detailsFields thì lấy dung thu tự
 * khai (gom field hideInForm như audit CreatorCode/CreateTime
 * của Module/Details), tên không tồn tại bi bo, password/
 * createOnly không bao giờ hiện o Details (User/Details gốc
 * không có mật khau). Không khai = formFields như dot-2765.
 * dot-2785 (review142): không khai detailsFields cung loại
 * password/createOnly (trước đây lộ o mật khau ****** o Details
 * nếu trang bật detailsReadonly mà quen khai), khai trung tên
 * chi hiện 1 lần (tranh trung React key/field). */
export function detailsFieldsOf(
  fields: BaseField[],
  detailsFields?: string[],
  detailsExtraFields?: BaseField[],
): BaseField[] {
  const visible = (f: BaseField) => !f.createOnly && f.type !== 'password';
  if (!detailsFields) return formFields(fields).filter(visible);
  const seen = new Set<string>();
  return detailsFields.flatMap((name) => {
    if (seen.has(name)) return [];
    seen.add(name);
    // dot-2852 (A442): field chi-co-o-Details (Staff OrganizeId —
    // BFF strip organizeid theo session nên không khai vào fields
    // Form/payload) khai qua detailsExtraFields, chi hiện o panel
    // chi-doc; không khai = như cu, tên lạ van bi bo.
    const f =
      fields.find((x) => x.name === name) ??
      detailsExtraFields?.find((x) => x.name === name);
    return f && visible(f) ? [f] : [];
  });
}

/** dot-2785 (review142 A499): gia tri select zt "Cho phep đang
 * nhập" o Details — chi '1'/'true' là Có, '0'/'false' là Không,
 * gia tri lạ/thiếu là '' (chưa ro), không mặc định thanh Có như
 * trước (hiện sai quyền đăng nhập của tài khoản). */
export function detailsZtSelectValue(
  value: string | undefined,
): '1' | '0' | '' {
  const v = (value ?? '').trim();
  if (v === '1' || v === 'true') return '1';
  if (v === '0' || v === 'false') return '0';
  return '';
}

/** dot-2856 (review154 A442): nguon preload Details phải là
 * record GetFormJson có Id khớp dung dong đã bấm — null/mang/
 * Id lệch/thiếu là du liệu lẫn, tra null để caller không mở
 * panel chi-doc tự dong lưới thiếu field Details (Staff
 * OrganizeId/audit), dong bo validate Id của A404/A436.
 * Form sửa không dung helper nay (fallback dong lưới cu). */
export function detailsPreloadSource(
  data: unknown,
  idField: string,
  id: string,
): Record<string, unknown> | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const row = data as Record<string, unknown>;
  const srcId = identityText(row[idField] ?? row.Id ?? row.id);
  return srcId && srcId === id.trim() ? row : null;
}

/** dot-2043: khóa cột suy từ row khi fields rỗng (quét 20 dòng đầu,
 * loại organizeId như cũ). Bảng chỉ hiện 8 cột đầu — trước đây
 * slice(0, 8) cắt im lặng, cột thứ 9 trở đi mất không dấu vết
 * (mẫu dot-2042 EMR/MRMS). Nay UI ghi rõ tổng số cột suy được;
 * payload/form không đổi. */
export function inferredColumnKeys(rows: Record<string, unknown>[]): string[] {
  const keys: string[] = [];
  for (const r of rows.slice(0, 20)) {
    for (const k of Object.keys(r)) {
      if (!keys.includes(k) && !/organizeid/i.test(k)) keys.push(k);
    }
  }
  return keys;
}

/** dot-1726: field điều kiện (showWhen) có hiện trong form hiện tại
 * không; không khai showWhen = luôn hiện. Gia tri thiếu = ''. */
export function fieldVisibleInForm(
  field: BaseField,
  form: Record<string, string>,
): boolean {
  if (!field.showWhen) return true;
  // dot-1950: gia tri preload đệm trắng (' 1 ') không khớp equals
  // làm field an + submit bo qua; trim hai phía, không gộp hoa/thường.
  return (form[field.showWhen.field] ?? '').trim() === field.showWhen.equals.trim();
}

/** dot-1749: gia tri gửi entity của 1 field form: rỗng + không khai
 * submitEmptyAsZero = không gửi (include=false, Ent merge old giữ
 * cu); rỗng + submitEmptyAsZero = gửi 0 như postData.sn gốc
 * ChargeCategory (xóa sn khi sửa phải về 0, tao mới sn=0 không
 * null); có gia tri thì number ep Number như cu, con lai chuỗi. */
export function fieldSubmitValue(
  field: BaseField,
  v: string,
): { include: boolean; value?: unknown } {
  if (v === '') {
    return field.submitEmptyAsZero
      ? { include: true, value: 0 }
      : { include: false };
  }
  // dot-2539: số comma vi-VN canonical trước Number() (guard đã
  // chặn chuỗi hỏng); không parse được giữ NaN như cũ, không đoán.
  return {
    include: true,
    value: field.type === 'number' ? Number(parseViDecimalText(v) ?? v) : v,
  };
}

/** dot-1726: gia tri preload field preloadFrom khi sửa: chi nạp
 * src[preloadFrom] khi showWhen khớp bản ghi (optionValue gốc chi ap
 * vào div của dung loại), không khớp/thiếu -> defaultValue ?? ''. */
// dot-2052: scalar nạp form — chuỗi trim (select/preload), số hữu
// hạn/bool giữ String(v) (checkbox 'true'/'false'); object/mảng/
// số không hữu hạn -> null để caller dùng mặc định/rỗng như thiếu
// dữ liệu, thay '[object Object]'/'Infinity' nạp rồi lưu đè.
function preloadScalar(v: unknown): string | null {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : null;
  if (typeof v === 'boolean') return String(v);
  return null;
}

/** dot-2053: identity/mã/nhãn từ dữ liệu gốc — chỉ chuỗi (trim) và
 * số hữu hạn; bool/object/mảng/số không hữu hạn -> '' như thiếu dữ
 * liệu. Trước đây String(...) biến object thành '[object Object]',
 * mảng ['1'] thành mã '1', bool thành 'true', Infinity thành mã
 * chọn/gửi được (option live, duty/authority, gh, id dòng). Bool
 * hợp lệ duy nhất còn giữ là Gender true/false + cờ knownFlag,
 * xử lý riêng tại chỗ; preload form vẫn preloadScalar (checkbox). */
export function identityText(v: unknown): string {
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}

/** dot-2053: checkstate là số đếm — chỉ số hữu hạn/chuỗi số mới
 * tính đã gán; bool true/mảng [1]/object trước đây Number(...)>0
 * thành đã gán giả rồi lưu csv giữ quyền/vị trí không có thật. */
function checkedCount(v: unknown): boolean {
  // dot-2099: checkstate là số đếm int — '0x1'/'1e0'/'+1'/'1.0'/0.5
  // qua Number() trần thành đã-gán giả rồi lưu giữ quyền/vị trí
  // không có thật (mẫu isHeldCheckstate base-web dot-2092).
  if (typeof v === 'number') return Number.isSafeInteger(v) && v > 0;
  if (typeof v === 'string') {
    const t = v.trim();
    return /^\d+$/.test(t) && /[1-9]/.test(t);
  }
  return false;
}

export function conditionalPreloadValue(
  field: BaseField,
  src: Record<string, unknown>,
): string {
  if (
    field.showWhen &&
    // dot-1950: showWhen đệm trắng mất preload; gia tri tra về đệm
    // trang không khớp option select đã trim (submit von trim).
    (preloadScalar(src[field.showWhen.field]) ?? '') !== field.showWhen.equals.trim()
  ) {
    return field.defaultValue ?? '';
  }
  return preloadScalar(src[field.preloadFrom ?? field.name]) ?? (field.defaultValue ?? '');
}

/** dot-1737: tab kháng sinh form thuoc gốc (SysMedicineAdd /
 * SysCommonMedicineAdd / SysCommonStuffAdd, #antibioticInfo):
 * isKss=1 mới hiện tab, kssType1 required, kssType2 theo parentId=
 * kssType1.split("|")[0], đổi type1/type2 suy qxjb=split("|")[1]
 * (type1 rỗng -> qxjb 0), preload GetKssById{kssId} nạp
 * kssLevel1/2TypeId+qxjb+jlfw/pcfw/DDD/xj/kp/kssjldw, submit
 * SaveKss trước (SubmitKssForm) lấy Id gán kssId, isKss=0 thì
 * kssId="" như postData gốc. */
export function antibioticQxjbFromType(
  fieldName: string,
  value: string,
): string | null {
  // dot-1950: value đệm trắng ' 5| 1 ' suy qxjb đệm không khớp option.
  const v = value.trim();
  if (fieldName === 'kssType1') return v ? ((v.split('|')[1] ?? '0').trim() || '0') : '0';
  if (fieldName === 'kssType2') return v ? ((v.split('|')[1] ?? '').trim() || null) : null;
  return null;
}

export function antibioticFormFromKss(
  data: Record<string, unknown> | null | undefined,
): Record<string, string> {
  if (!data || typeof data !== 'object') return {};
  // dot-1950: id/qxjb đệm trắng thanh value ' 5 | 1 ' không khớp option.
  // dot-2052: id/qxjb/liều object/bool/không hữu hạn -> '' (qxjb/kp
  // lùi '0'), không nạp '[object Object]'/'true' vào tab kháng sinh.
  const str = (v: unknown) =>
    typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  const qxjb = str(data.qxjb) || '0';
  const type = (v: unknown) => {
    const id = str(v);
    return id ? `${id}|${qxjb}` : '';
  };
  return {
    kssType1: type(data.kssLevel1TypeId),
    kssType2: type(data.kssLevel2TypeId),
    qxjb,
    // dot-2544: liều/tần suất/DDD preload hiện comma vi-VN như
    // field number thường; submit parse canonical như dot-2539.
    jlfwks: formatViDecimalInput(str(data.jlfwBegin)),
    jlfwjs: formatViDecimalInput(str(data.jlfwEnd)),
    pcfwks: formatViDecimalInput(str(data.pcfwBegin)),
    pcfwjs: formatViDecimalInput(str(data.pcfwEnd)),
    DDDnum: formatViDecimalInput(str(data.DDDnum)),
    DDDdw: str(data.DDDdw),
    kssjldw: str(data.kssjldw),
    xj: formatViDecimalInput(str(data.xj)),
    kp: str(data.kp) || '0',
  };
}

export function antibioticKssEntity(
  form: Record<string, string>,
): Record<string, unknown> {
  const num = (v: string | undefined) => {
    const t = (v ?? '').trim();
    // dot-2095: liều/DDD kháng sinh decimal gốc — Number() trần
    // nhận '0x10'->16 thành liều giả; không thập phân thuần thì
    // bỏ field (submitForm đã chặn kèm nhãn trước khi tới đây).
    // dot-2539: liều comma vi-VN ('0,5') canonical như binder gốc.
    const canonical = t === '' ? null : parseViDecimalText(t);
    return canonical === null ? undefined : Number(canonical);
  };
  const str = (v: string | undefined) => {
    const t = (v ?? '').trim();
    return t === '' ? undefined : t;
  };
  const entity: Record<string, unknown> = {
    Id: str(form.kssId),
    kssLevel1TypeId: str((form.kssType1 ?? '').split('|')[0]),
    kssLevel2TypeId: str((form.kssType2 ?? '').split('|')[0]),
    qxjb: str(form.qxjb) ?? '0',
    jlfwBegin: num(form.jlfwks),
    jlfwEnd: num(form.jlfwjs),
    pcfwBegin: num(form.pcfwks),
    pcfwEnd: num(form.pcfwjs),
    DDDnum: num(form.DDDnum),
    DDDdw: str(form.DDDdw),
    xj: num(form.xj),
    kssjldw: str(form.kssjldw),
    kp: str(form.kp) ?? '0',
  };
  for (const k of Object.keys(entity)) {
    if (entity[k] === undefined) delete entity[k];
  }
  return entity;
}

/** dot-1737: Id tra về từ SubmitKssForm (API Ok("", {id}) -> BFF ack
 * {result:{id,message}}; phong ca {id}/chuỗi thang). */
export function antibioticAckId(data: unknown): string {
  const r = (data as { result?: unknown } | null)?.result;
  // dot-1950: Id đệm trắng gán entity.kssId đệm (payload lệch mã gốc).
  if (typeof r === 'string' && r.trim()) return r.trim();
  const id =
    (r as Record<string, unknown> | null)?.id ??
    (data as Record<string, unknown> | null)?.id;
  // dot-2053: Id ack object/bool/không hữu hạn không thành kssId ghi thật.
  return identityText(id);
}

/** dot-1737: validate khoảng liều/tan suat gốc (min không lon hon
 * max khi ca hai có gia tri); chi khi isKss=1. */
export function antibioticRangeError(
  form: Record<string, string>,
): string | null {
  if ((form.isKss ?? '').trim() !== '1') return null; // dot-1950: isKss đệm bo qua validate khoảng
  const pair = (a: string, b: string, msg: string) => {
    const va = (form[a] ?? '').trim();
    const vb = (form[b] ?? '').trim();
    const na = parseViDecimalText(va); const nb = parseViDecimalText(vb);
    return na !== null && nb !== null && Number(na) > Number(nb) ? msg : null;
  };
  return (
    pair('jlfwks', 'jlfwjs', 'Liều kháng sinh một lần, liều tối thiểu không được lớn hơn liều tối đa!') ??
    pair('pcfwks', 'pcfwjs', 'Phạm vi tần suất kháng sinh, tần suất tối thiểu không được lớn hơn tần suất tối đa!')
  );
}


/** dot-1329: nguồn preload sửa — object dùng luôn, mảng lấy phần tử đầu
 * (Project_GetMlByKmdm trả List<ProjectZbVO>), rỗng/null/không-object -> null. */
export function pickFormSource(data: unknown): Row | null {
  const v = Array.isArray(data) ? data[0] : data;
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  return Object.keys(v as Row).length ? (v as Row) : null;
}

/** dot-1383: chuẩn hóa rows ItemsData_GetSelectJson [{id,text}] -> options
 * (bỏ mục thiếu id/text, id ép chuỗi vì enum trả số). */
export function dictOptionsFromRows(data: unknown): { value: string; label: string }[] {
  return liveOptionsFromRows(data);
}

/** dot-1627: chuẩn hóa rows options live -> options. Nhận mảng rows
 * hoặc {rows:[...]} (action kind paged như AntibioticType_SelectGridList
 * BFF transform mảng thành {rows,total}); value/label field mặc định
 * id/text của Node tree/bind-select gốc, entity ListSelect khai
 * dlCode/dlmc... Bỏ mục thiếu value/label, trùng value giữ mục đầu
 * (tree gốc có thể trùng mã giữa các nhánh — select phẳng không phân
 * biệt được, giữ một option cho mỗi mã gửi đi). */
export function liveOptionsFromRows(
  data: unknown,
  valueField = 'id',
  labelField = 'text',
): { value: string; label: string }[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as Row).rows)
      ? ((data as Row).rows as unknown[])
      : [];
  const out: { value: string; label: string }[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    const id = (r as Row)[valueField];
    const text = (r as Row)[labelField];
    // dot-1932: mã đệm trắng nguyên van thanh option trung/trang gia
    // trong khi submit form đã trim mỗi field không-phải-password và
    // preload/nhãn cột khớp mã đã trim; dedupe theo mã đã trim, bo mã
    // hoặc nhãn trang, giữ nhãn/thu tự đầu, không gộp hoa/thường.
    // dot-2053: mã/nhãn object/mảng/bool/không hữu hạn bỏ mục,
    // không tạo option '[object Object]'/'true' chọn rồi gửi đi.
    const value = identityText(id);
    const label = identityText(text);
    if (!value || !label) continue;
    if (seen.has(value)) continue;
    seen.add(value);
    // dot-1941: nhãn tên đệm trắng hiện nguyên van trong dropdown/
    // nhãn cột; trim nhãn (chi hiển thị, value/payload không đổi).
    out.push({ value, label });
  }
  return out;
}

/** dot-2397: cặp tên/mã từ rows BindSelect gốc (Rehab Code/Name,
 * HIS sfxmCode/sfxmmc + dj/duration hiện ở nhãn gợi ý). Bỏ dòng
 * thiếu tên/mã hoặc mã object/bool; trùng cặp giữ dòng đầu, trùng
 * tên khác mã giữ cả hai để applyLookupSelection không đoán.
 * dot-2423 (A182/A183): value gợi ý "Tên (Mã · py · …)" như lưới
 * floating selector gốc (Code/Name/py, HIS thêm dj/duration) —
 * value=tên thuần cũ bị trình duyệt lọc datalist theo chữ đang gõ
 * nên tìm theo mã/py (SQL gốc LIKE cả ba) trả dòng mà không hiện,
 * và trùng tên khác mã không chọn được dòng cụ thể như
 * double-click gốc. Chọn value tổng hợp rút về tên thuần + mã
 * đúng dòng ở applyLookupSelection. */
export interface LookupPair { name: string; code: string; label: string; value: string }
export function lookupPairsFromRows(
  data: unknown,
  nameField: string,
  codeField: string,
  extraFields: string[] = [],
): LookupPair[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as Row).rows)
      ? ((data as Row).rows as unknown[])
      : [];
  const out: LookupPair[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    const name = identityText((r as Row)[nameField]);
    const code = identityText((r as Row)[codeField]);
    if (!name || !code) continue;
    const key = `${name}\u0000${code}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const extras = extraFields
      .map((f) => identityText((r as Row)[f]))
      .filter(Boolean);
    const label = [code, ...extras].join(' · ');
    out.push({ name, code, label, value: `${name} (${label})` });
  }
  return out;
}

/** dot-2397: chọn tên trong datalist -> điền mã đích như
 * itemdbclickhandler gốc; tên trùng nhiều mã hoặc gõ tay chưa khớp
 * thì giữ nguyên mã hiện có (không đoán, người dùng sửa mã tay).
 * dot-2423: khớp value tổng hợp "Tên (Mã · …)" là chọn đúng dòng
 * (kể cả trùng tên) nên rút về tên thuần + mã dòng đó; value tổng
 * hợp trùng nhiều dòng (tên chứa ngoặc gây va chạm) vẫn không đoán. */
export function applyLookupSelection(
  form: Record<string, string>,
  nameField: string,
  targetField: string,
  pairs: LookupPair[],
  value: string,
): Record<string, string> {
  const exact = pairs.filter((p) => p.value === value.trim());
  if (exact.length === 1)
    return { ...form, [nameField]: exact[0].name, [targetField]: exact[0].code };
  const matches = pairs.filter((p) => p.name === value.trim());
  return matches.length === 1
    ? { ...form, [nameField]: value, [targetField]: matches[0].code }
    : { ...form, [nameField]: value };
}

/** dot-2638 (review113 A183): trạng thái lookup combobox —
 * datalist thuần không hiện/chọn đáng tin trên mobile và lỗi/
 * 0 kết quả bị nuốt lặng; nay listbox APG + aria-live phân
 * biệt đang tải/0 dòng/lỗi/có gợi ý, vẫn gõ tay tên+mã. */
export type LookupStatus = 'idle' | 'loading' | 'empty' | 'error' | 'ready';
export function lookupStatusText(status: LookupStatus, count: number): string {
  switch (status) {
    case 'loading':
      return 'Đang tìm gợi ý…';
    case 'empty':
      return 'Không có gợi ý phù hợp; có thể nhập tên và mã thủ công.';
    case 'error':
      return 'Không tải được gợi ý; có thể nhập tên và mã thủ công hoặc thử lại.';
    case 'ready':
      return `Có ${count} gợi ý; chọn một dòng để điền mã.`;
    default:
      return '';
  }
}

/** dot-2638: ArrowDown/Up vòng qua listbox, không gợi ý = -1. */
export function nextLookupHighlight(
  current: number,
  count: number,
  key: string,
): number {
  if (count <= 0) return -1;
  if (key === 'ArrowDown') return current < 0 ? 0 : (current + 1) % count;
  if (key === 'ArrowUp')
    return current < 0 ? count - 1 : (current - 1 + count) % count;
  return current;
}

/** dot-2642 (review115 A183 ready-select): aria-activedescendant
 * chỉ trỏ option đang hiện — listbox đóng (blur/Escape/field
 * khác) hay highlight ngoài phạm vi pairs mới thì bỏ thuộc
 * tính, không trỏ id đã gỡ khỏi DOM (APG: activedescendant
 * không bao giờ trỏ phần tử ẩn). */
export function lookupActiveDescendantId(
  prefix: string,
  field: string,
  openField: string,
  highlight: number,
  count: number,
): string | undefined {
  if (openField !== field || highlight < 0 || highlight >= count)
    return undefined;
  return `${prefix}-${field}-option-${highlight}`;
}

/** dot-1383: options cho select dictCode — option rỗng gốc + mục từ điển;
 * giá trị hiện tại không có trong từ điển (mục đã ngừng/không tải được)
 * vẫn hiện thành option mã gốc để preload không bị che mất. */
export function dictSelectOptions(
  dictOptions: { value: string; label: string }[] | undefined,
  currentValue: string,
): { value: string; label: string }[] {
  // dot-1950: option đệm/trung value (kể cả trung option rỗng) thanh
  // option trung key + current đã trim không khớp value đệm nên thêm
  // trung gia; trim value/label, dedupe giữ đầu, không gộp hoa/thường.
  const opts: { value: string; label: string }[] = [];
  const seenOpt = new Set<string>();
  for (const o of [{ value: '', label: '==Vui lòng chọn==' }, ...(dictOptions ?? [])]) {
    const value = o.value.trim();
    if (seenOpt.has(value)) continue;
    seenOpt.add(value);
    opts.push({ value, label: o.label.trim() || value });
  }
  // dot-1932: gia tri preload đệm trắng khớp option đã trim, không
  // thêm option trung gia; mã ngoài danh sach hiện mã đã trim.
  const current = currentValue.trim();
  if (current !== '' && !opts.some((o) => o.value === current)) {
    opts.push({ value: current, label: current });
  }
  return opts;
}

/** dot-1546 + dot-1557 + dot-1566 + dot-1579: nhãn ô bảng cho
 * select đã đối
 * chiếu gốc theo options của chính field (gốc HOSP.Web: mzzybz
 * formatter ChargeCategory/Index + CommonLibrary/Index 0 Chung/
 * 1 Ngoại trú/2 Nội trú; dllb EnumSfdlDllb 1 Thuốc/2 Hạng mục
 * điều trị/3 Hạng mục không điều trị; ybbz select form
 * SysChargeItem/Form + SysMedicine/SysMedicineAdd +
 * CommonLibrary/ChargeItemForm 1 Có/0 Không; ssdj select form
 * SysChargeItem/Form + CommonLibrary/ChargeItemForm 1-4 Phẫu
 * thuật cấp 1-4 — grid gốc không có cột ybbz/ssdj nên nhãn form
 * là nguồn chắc chắn; dot-1566 thêm 5 field grid gốc có formatter
 * nhãn: yplx SysMedicineUsage/Index 1 Thuốc Tây/2 Thuốc Đông y;
 * crkbz SysMedicineStorageIOMode/Index + ProductCrkfs/Index
 * EnumCrkbz 0 Nhập kho/1 Xuất kho; cwlx SysWardBed/Index
 * EnumWardBedType 1 Nam/2 Nữ/3 Hỗn hợp; zxzqdw
 * SysMedicalOrderFrequency/Index 1 ngày/2 giờ/3 Phút; zfxz
 * SysMedicine/Index + CommonLibrary/Index theo EnumZFXZv2
 * 1 Tự trả/4 Loại A/5 Loại B/6 Loại C — formatter gốc còn
 * 0/2/3 ngoài options form nên các mã đó fallback mã gốc, không
 * tự thêm option vào form; dot-1579 thêm 6 field select tĩnh hiện
 * cột còn lại, khép toàn bộ nhóm này: yjbmjb select form
 * PharmacyDepartment/Form 1 Khoa dược cấp 1/2 Khoa dược cấp 2
 * (grid gốc không có cột, như ybbz/ssdj); zbz select form
 * SysMedicalOrderFrequency/Form 1 Có/0 Không (grid gốc có cột
 * nhưng không formatter, hiện mã thô); rel_lxcode select form
 * SysMedicineAuthority/Form 1 Thuốc đặc biệt/2 Nhóm thu phí lớn/
 * 3 Kháng sinh (grid gốc hiện cột tên rel_lxname thay mã);
 * qxjb select form AntibioticType/AntibioticTypeSettingForm
 * 0 Thuốc dùng không hạn chế/1 Thuốc dùng hạn chế/2 Thuốc sử
 * dụng đặc biệt (grid gốc ẩn qxjb, hiện qxjbmc lưu từ nhãn đã
 * chọn); Target formatter grid Module/Index + select form
 * Module/Form expand Không có trang/iframe Trang khung/open
 * Trang bật lên/blank Cửa sổ mới — formatter gốc còn subpage/
 * toplocation ngoài options form nên fallback mã gốc như zfxz;
 * Gender formatter grid Staff/Index true Nam/false Nữ + select
 * form Staff/Form — String(true/false) khớp options, trước đây
 * boolean rơi formatCellValue thành Có/Không sai gốc). Theo
 * options từng field nên mzzybz
 * khoa dược (0 Không phát thuốc/3 Dùng chung…) giữ đúng nghĩa
 * riêng, không đưa vào i18n toàn cục. Chỉ các field này: select
 * ẩn cột (ReportType/mbqx/zjlx) và select từ điển (zc/kflb +
 * dot-1595 cwdj BedGrade/CategoryCode OrganizeType/Type
 * ChargeCateType, đã map qua dictOptions) không vào allowlist.
 * dot-1595 thêm typelevel (formatter grid AntibioticTypeQuerry +
 * label form AntibioticTypeSettingForm 1 Phân loại cấp 1/2 Phân
 * loại cấp 2, gốc else 'error' nên mã lạ fallback mã gốc thay vì
 * hiện error) và Ex1 (ProjectController TreeViewdata: nút cha
 * sjkmdm rỗng Ex1='p', nút con Ex1='c'; gốc không hiện cột, options
 * chỉ để map nhãn cột, hideInForm nên không vào form/payload).
 * dot-1601 thêm CollectionMethod (RehabChargeItem: form select bắt
 * buộc EnumCollectionMethod 1 Số lần dịch vụ/2 Thời lượng — Time
 * ngầm =2; formatter grid gốc 1 Số lần dịch vụ/0 Thời lượng nên mã
 * 0 legacy cũng map Thời lượng, form chỉ gửi 1/2 theo enum). Các
 * field enum bắt buộc gốc bị thiếu hẳn fjCode/jjcl/jzlx/jybz cùng
 * dot này đều hideInTable (grid gốc không có cột mã) nên không vào
 * allowlist. Giá trị
 * dot-1697 thêm sslx (formatter grid SysDiagnosis/Surgery +
 * select form SurgeryFrom EnumSSLX 0 Loại chẩn đoán/1 Loại
 * điều trị/2 Loại thủ thuật/3 Phẫu thuật; mã lạ fallback mã
 * gốc thay vì rỗng như nhánh else formatter gốc).
 * dot-1790 thêm AuthorizedLev/AuthorizedPeriod (Registor: select
 * form bắt buộc EnumAuthorizedLev 0 Đăng nhập mô phỏng/1 Truy cập
 * bằng salt/2 Truy cập bằng token + EnumAuthorizedPeriod 0 Dài
 * hạn/1 Tháng/2 Nửa năm/3 Năm theo Description enum như dropdown
 * form gốc; formatter lưới gốc dùng chữ khác cùng nghĩa — Đăng
 * nhập ủy quyền/khẩu lệnh, Hiệu lực vĩnh viễn/1 tháng/1 năm —
 * options form là nguồn chắc chắn như tiền lệ dot-1601, mã lạ
 * fallback mã gốc thay vì rỗng như nhánh else formatter gốc).
 * rỗng/không khớp -> undefined để caller fallback formatCellValue
 * (—/mã gốc), không bịa nhãn như nhánh else của formatter gốc. */
export function knownSelectCellLabel(
  name: string,
  value: unknown,
  options: { value: string; label: string }[] | undefined,
): string | undefined {
  if (
    name !== 'mzzybz' &&
    name !== 'dllb' &&
    name !== 'ybbz' &&
    name !== 'ssdj' &&
    name !== 'yplx' &&
    name !== 'crkbz' &&
    name !== 'cwlx' &&
    name !== 'zxzqdw' &&
    name !== 'zfxz' &&
    name !== 'yjbmjb' &&
    name !== 'zbz' &&
    name !== 'rel_lxcode' &&
    name !== 'qxjb' &&
    name !== 'Target' &&
    name !== 'Gender' &&
    name !== 'typelevel' &&
    name !== 'Ex1' &&
    name !== 'CollectionMethod' &&
    name !== 'sslx' &&
    name !== 'AuthorizedLev' &&
    name !== 'AuthorizedPeriod'
  )
    return undefined;
  // dot-1934: mã đệm trắng hai phía (gia tri dong ' 1 ' / option
  // ' 1 ') trước đây khớp exact nên rot nhãn, hiện mã tho đệm;
  // submit form von trim field nay nên mã đệm cung một đích.
  // Trim hai phía, mã trang không khớp option trang, không gộp
  // hoa/thường (Target 'OPEN' van là mã lạ), payload không đổi.
  // dot-2053: mảng ['1'] không thành mã '1' khớp nhãn; bool chỉ
  // Gender (options true/false gốc) mới là mã, field khác lùi fallback.
  const code =
    name === 'Gender' && typeof value === 'boolean' ? String(value) : identityText(value);
  if (code === '') return undefined;
  // dot-1601: formatter grid RehabChargeItem gốc 0 -> Thời lượng
  // (enum form Time=2); mã 0 legacy giữ nhãn gốc, không thêm option 0.
  if (name === 'CollectionMethod' && code === '0') return 'Thời lượng';
  return options?.find((o) => o.value.trim() === code)?.label;
}

/** dot-1587: nhãn ô bảng cho cột cờ/boolean hiện cột còn hiện thô
 * 1/0/true/false, đối chiếu gốc HOSP.Web từng field:
 * - ynwbz/fybz: checkbox form PharmacyDepartment/Form (nhãn tích
 *   Trong viện / Cho phép phát thuốc, controller gốc
 *   PharmacyDepartmentController true->'1' còn lại '0'; grid Index
 *   không có 2 cột này như yjbmjb) nên 1 Trong viện/0 Ngoài viện,
 *   1 Cho phép phát thuốc/0 Không cho phép phát thuốc. Đây là toàn
 *   bộ checkbox hiện cột (asLoginUser ẩn cột + createOnly).
 * - Locked: formatter grid User/Index cột Cho phép đăng nhập —
 *   Locked===true hoặc zt!=='1' -> Vô hiệu, còn lại Bình thường
 *   (bool? SysUserVO, null + zt='1' là Bình thường như gốc; trước
 *   đây boolean rơi formatCellValue thành Có/Không dưới nhãn Khóa,
 *   zt='0' vẫn hiện Không gây hiểu nhầm tài khoản dùng được).
 * - checkstate: RoleAuthorizeController.GetPermissionTree +
 *   BaseController RoleAuthorize_GetPermissionTree đặt
 *   checkstate=Count(quyền đã gán) nên >0 Đã gán, 0 Chưa gán
 *   (trùng lặp >1 vẫn Đã gán như checkbox cây gốc).
 * zt đã có nhãn formatCellValue; isSynch map tại đây (dot-1994:
 * formatCellValue tách camelCase isSynch -> is_synch nên STATUS_LABELS
 * 'issynch' trong @his-next/i18n không khớp, cột hiện mã thô), IsOpenToOrg
 * bool đã hiện Có/Không đúng nghĩa Mở cho cơ sở nên không vào
 * allowlist. Giá trị lạ/rỗng -> undefined để caller fallback
 * formatCellValue (—/mã gốc), không bịa nhãn.
 * dot-1803 thêm AllowEdit (cột "Cho phép sửa" hiện cột ở lưới gốc
 * Organize/ItemsData/SysTCMSyndrome, toggle on/off; SysDiagnosis
 * gốc hidden:true nên không thêm cột): Organize/ItemsData backend
 * tính sẵn bool (Id != topOrgId / OrganizeId != "*") -> Có/Không;
 * SysTCMSyndrome entity không có prop AllowEdit, formatter gốc suy
 * từ rowData.OrganizeId (!OrganizeId hoặc "*" -> toggle-off, còn
 * lại toggle-on) nên thiếu value mà row có OrganizeId thì suy
 * đúng công thức gốc.
 * dot-1821 thêm OrganizeId (cột "Chỉ cơ sở hiện tại không" hiện
 * cột duy nhất ở lưới gốc Module/Index, formatter
 * !!cellvalue ? "Có" : "" sau Target trước Description; các lưới
 * ProductType/ProductUnit/ProductCrkfs/User gốc hidden:true nên
 * không thêm cột ở đó, form Module OrganizeId là input hidden):
 * OrganizeId khác rỗng (menu riêng của cơ sở) -> Có, rỗng/null
 * (menu chung) -> undefined để caller fallback — như quy ước FE
 * thay cho ô trống gốc. Chỉ trang menu khai field này
 * hideInForm nên không vào form/payload. */
export function knownFlagCellLabel(
  name: string,
  value: unknown,
  row?: Record<string, unknown>,
): string | undefined {
  // dot-1934: có đệm trắng (' 1 '/' 0 '/' true ') trước đây khớp
  // exact nên rot nhãn; riêng AllowEdit ' 0 ' làm gate sửa
  // (allowEditBlocksEdit) không chặn du cột là Không, OrganizeId
  // ' * '/trang suy sai thanh Có, zt ' 1 ' làm Locked thanh Vo
  // hiệu. Trim chuỗi hai phía, trang không thanh có, không gộp
  // hoa/thường ('TRUE' van là gia tri lạ như trước).
  const text = typeof value === 'string' ? value.trim() : value;
  const flag =
    text === true || text === 1 || text === '1' || text === 'true'
      ? true
      : text === false || text === 0 || text === '0' || text === 'false'
        ? false
        : undefined;
  if (name === 'isSynch') {
    // dot-1364 map SQL gốc, giữ mã kèm nhãn: 2 chưa có mã BHYT,
    // 1 đã dong bo, 0 chưa dong bo; mã lạ/rỗng -> fallback formatCellValue.
    const code = identityText(value); // dot-2053: mảng [1]/bool không thành mã đồng bộ
    const label = { '2': 'Chưa có mã BHYT', '1': 'Đã đồng bộ', '0': 'Chưa đồng bộ' }[code];
    return label ? `${code} — ${label}` : undefined;
  }
  // dot-2417 review18: cột UploadYB/RevokeYB lưới Department/Index
  // gốc formatter 1 Đã tải len/Đã thu hoi, 0 Chưa tải len/Chưa thu
  // hoi (else gốc cung Chưa, FE gia tri lạ/rỗng fallback — không
  // bia trang thai BHYT khi du liệu thiếu). Chi cột doc hideInForm,
  // không đổi luong ghi Department_UpdateYbUpload.
  if (name === 'UploadYB')
    return flag === undefined ? undefined : flag ? 'Đã tải lên' : 'Chưa tải lên';
  if (name === 'RevokeYB')
    return flag === undefined ? undefined : flag ? 'Đã thu hồi' : 'Chưa thu hồi';
  if (name === 'ynwbz') return flag === undefined ? undefined : flag ? 'Trong viện' : 'Ngoài viện';
  if (name === 'fybz')
    return flag === undefined ? undefined : flag ? 'Cho phép phát thuốc' : 'Không cho phép phát thuốc';
  if (name === 'Locked') {
    if (flag === undefined && value != null) return undefined;
    return flag === true || identityText(row?.zt) !== '1' ? 'Vô hiệu' : 'Bình thường'; // dot-2053: zt mảng ['1'] không thành Bình thường
  }
  if (name === 'AllowEdit') {
    if (flag !== undefined) return flag ? 'Có' : 'Không';
    // dot-1941 (residual verify dot-1934): AllowEdit chuỗi trang/
    // rỗng cung là thiếu gia tri như null - suy từ OrganizeId để
    // gate chặn khi org '*'/trang thay vi lot.
    if ((value == null || text === '') && row && 'OrganizeId' in row) {
      // dot-2053: OrganizeId object/mảng coi như thiếu -> Không
      // (gate chặn sửa), không suy Có từ giá trị rác truthy.
      const org = identityText(row.OrganizeId);
      return !org || org === '*' ? 'Không' : 'Có';
    }
    return undefined;
  }
  // dot-1861: formatter lưới gốc SysMedicineElectronicPrescription
  // listTypeName rỗng ('') -> Thuốc thang Đông y; null/thiếu không
  // khớp == "" gốc nên fallback —, giá trị có chữ giữ nguyên.
  // dot-1934: chuỗi trắng đệm cung là rỗng như quy uoc trim.
  if (name === 'listTypeName') {
    return typeof value === 'string' && value.trim() === '' ? 'Thuốc thang Đông y' : undefined;
  }
  if (name === 'OrganizeId') {
    // dot-2053: OrganizeId object/bool không hiện Có giả.
    return identityText(value) === '' ? undefined : 'Có';
  }
  if (name === 'checkstate') {
    // dot-2053: bool/mảng [2] không thành số đếm đã gán.
    // dot-2099: '0x1'/'1e0'/0.5 cũng không — chỉ đếm nguyên thập
    // phân như checkedCount, lạ -> fallback thay nhãn Đã gán giả.
    if (typeof value === 'number') {
      return Number.isSafeInteger(value) && value >= 0
        ? value > 0 ? 'Đã gán' : 'Chưa gán'
        : undefined;
    }
    if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
      return /[1-9]/.test(value.trim()) ? 'Đã gán' : 'Chưa gán';
    }
    return undefined;
  }
  return undefined;
}

/** dot-1814: gate nút Sửa theo AllowEdit như btn_edit gốc HOSP.Web
 * (Organize/ItemsData/SysTCMSyndrome Index: AllowEdit toggle-off ->
 * return sớm, không mở Form sửa; SysDiagnosis gốc comment-out gate
 * này nên không áp). Chỉ chặn khi cột "Cho phép sửa" chắc chắn là
 * Không (bool false/0, hoặc SysTCMSyndrome suy OrganizeId rỗng/"*")
 * qua chính knownFlagCellLabel để cột và gate không lệch nhau; giá
 * trị lạ/thiếu hẳn AllowEdit+OrganizeId -> không chặn, tránh khóa
 * luồng sửa hợp lệ khi backend không trả field (gốc formatter
 * cellvalue==1 nghiêm hơn nhưng backend 2 lưới bool sẵn, TCM suy
 * OrganizeId). Chỉ áp khi config khai editGateAllowEdit (3 lưới). */
export function allowEditBlocksEdit(row?: Record<string, unknown>): boolean {
  if (!row) return false;
  return knownFlagCellLabel('AllowEdit', row.AllowEdit, row) === 'Không';
}

/** dot-1405 + dot-2539: preload field type 'date' — GetFormJson trả
 * DateTime ISO đầy đủ (vd Birthday '1990-01-02T00:00:00') hoặc chuỗi
 * dd/MM/yyyy gốc; input date chỉ nhận yyyy-MM-dd nên chuẩn hóa qua
 * lib/culture (ngày thật, fail-closed). Submit gửi yyyy-MM-dd,
 * backend ViDateTimeJsonConverter parse đúng format này. */
export function dateInputValue(raw: unknown): string {
  // dot-2539 (X-11): ủy quyền lib/culture fail-closed — ISO và
  // dd/MM/yyyy thật -> yyyy-MM-dd; ngày không tồn tại/mơ hồ US/
  // object/bool/số -> '' (trước đây giữ nguyên '02/01/1990' vào
  // input date hiện trống nhưng submit gửi chuỗi mơ hồ, và
  // '2026-02-30' cắt 10 ký tự qua required).
  return parseViDateToIso(raw);
}

/** dot-1462: blur zjh như Staff/Form.cshtml gốc — chỉ khi zjlx='1'
 * (CMND/CCCD) và số giấy tờ 18 ký tự: Birthday = ký tự 7-14
 * (substr(6,8) -> yyyy-MM-dd), Gender = ký tự 17 lẻ 'true' (Nam) /
 * chẵn 'false' (Nữ). CCCD 12 số / CMND 9 số gốc KHÔNG suy (không tự
 * bịa logic CCCD Việt Nam). Nhánh 15 ký tự của gốc lỗi (substr(6,8)
 * trên YYMMDD 6 ký tự cho năm ~90xx, charAt(16) ngoài chuỗi luôn
 * 'true') nên không replicate lỗi ghi dữ liệu sai; ngày không tồn
 * tại (vd 30/02) cũng không ghi. */
export function staffIdentityDerive(
  zjlx: string,
  zjh: string,
): { Birthday: string; Gender: string } | null {
  const id = (zjh ?? '').trim();
  // dot-1994: 17 ký tự đầu phải là so, ký tự cuối so/X (checksum) —
  // X o vi tri 15-17 (mã tuần tự) không phải so giay to hợp lệ, không suy.
  if ((zjlx ?? '').trim() !== '1' || !/^\d{17}[\dXx]$/.test(id)) return null; // dot-1950: zjlx đệm không suy Birthday/Gender
  const csrq = id.slice(6, 14);
  if (!/^\d{8}$/.test(csrq) || !/^\d$/.test(id.charAt(16))) return null;
  const Birthday = `${csrq.slice(0, 4)}-${csrq.slice(4, 6)}-${csrq.slice(6, 8)}`;
  const d = new Date(`${Birthday}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== Birthday) return null;
  return { Birthday, Gender: Number(id.charAt(16)) % 2 === 1 ? 'true' : 'false' };
}

/** dot-1462: rows Duty_GetDutyList [{id,text,checkstate}] -> options +
 * tập đang gán (checkstate>0, đúng Node backend); bỏ row thiếu id/text. */
export function dutySelectionFromRows(data: unknown): {
  options: { id: string; text: string }[];
  selected: string[];
} {
  const options: { id: string; text: string }[] = [];
  if (!Array.isArray(data)) return { options, selected: [] };
  const seen = new Set<string>();
  // dot-1941 (verify dot-1932 CONDITIONAL điều kiện 2): dedupe giữ
  // dong đầu làm option nhưng selected phải OR checkstate mỗi dong
  // trung mã đã trim - dong đầu chưa chọn + dong trung đệm đã chọn
  // trước đây mất selected, lưu form go vi tri đang gán. Ghi nhận
  // checked theo id trước khi bo dong trung/nhãn trang, selected
  // theo thu tự option, id xuat hiện 1 lần, không gộp hoa/thường.
  const checkedIds = new Set<string>();
  for (const r of data) {
    if (!r || typeof r !== 'object') continue;
    // dot-1932: id đệm/trắng/trung nguyên van thanh checkbox trung
    // hoặc gia; id trang đã chọn gửi dutyList=' ' mà PListOrClear
    // backend coi là xóa hết vi tri. Trim id, bo trang/nhãn trang,
    // dedupe giữ dong đầu như liveOptions/authority, không gộp
    // hoa/thường (PList backend trim từng phần csv).
    const id = identityText((r as Row).id); // dot-2053
    if (!id) continue;
    if (checkedCount((r as Row).checkstate)) checkedIds.add(id);
    const text = identityText((r as Row).text);
    if (!text || seen.has(id)) continue;
    seen.add(id);
    options.push({ id, text });
  }
  return { options, selected: options.filter((o) => checkedIds.has(o.id)).map((o) => o.id) };
}

/** dot-1462: dutyList chỉ gửi khi đã tải cây vị trí thành công (csv
 * như gốc String(getCheckedNodes()), rỗng = xóa hết có chủ đích);
 * chưa tải/lỗi tải -> undefined = vắng mặt, backend giữ gán cũ. */
export function dutyListSubmitValue(loaded: boolean, selected: string[]): string | undefined {
  if (!loaded) return undefined;
  // dot-1950: selected đệm/trung/rỗng thanh csv ' D1 ,,D1' lệch mã
  // gốc; trim/bo rỗng/dedupe giữ thu tự, không gộp hoa/thường.
  const out: string[] = [];
  for (const raw of selected) {
    const id = raw.trim();
    if (id && !out.includes(id)) out.push(id);
  }
  return out.join(',');
}

export interface AuthorityLeaf { id: string; text: string; value: string }
export interface AuthorityGroup { id: string; text: string; leaves: AuthorityLeaf[] }

/** dot-1501: rows SysMedicineAuthorityRelation_GetAuthorityList (Node
 * backend/gốc Form.cshtml treeview): nhóm cha parentId null (id 1/2/3
 * Thuoc dac biệt/Nhóm thu phi lon/Kháng sinh), lá parentId=rel_lxcode,
 * id=qxId (GUID nội bộ, không hiện), text=qxmc, value=qxCode,
 * checkstate>0 = đang gán cho gh. Lá parentId không khớp nhóm nào van
 * hiện dưới heading tổng hợp (id '' không gửi) thay vi biến mất am tham;
 * bo row thiếu id/text, trung id là lấy ban đầu. */
export function authorityTreeFromRows(data: unknown): {
  groups: AuthorityGroup[];
  selected: string[];
} {
  const groups: AuthorityGroup[] = [];
  const selected: string[] = [];
  if (!Array.isArray(data)) return { groups, selected };
  const leaves: { parentId: string; leaf: AuthorityLeaf }[] = [];
  const seenLeaf = new Set<string>();
  // dot-1941 (verify dot-1932 CONDITIONAL điều kiện 2): như duty,
  // lá trung mã đã trim giữ dong đầu nhưng checked OR mỗi dong trung.
  const checkedIds = new Set<string>();
  for (const r of data) {
    if (!r || typeof r !== 'object') continue;
    const row = r as Row;
    // dot-1932: id/parentId đệm trắng nguyên van làm lá rơi khỏi nhóm
    // (parentId '1' không khớp nhóm ' 1 ') thanh "Quyền khác" và csv
    // thiếu id nhóm, id trang thanh lá gia; trim hai phía, bo nhãn
    // trang, dedupe theo id đã trim, không gộp hoa/thường.
    const id = identityText(row.id); // dot-2053
    const text = identityText(row.text);
    // Ghi checked của lá trước khi bo nhãn trang/trung (OR dot-1941).
    if (id && row.parentId != null && checkedCount(row.checkstate)) checkedIds.add(id);
    if (!id || !text) continue;
    // dot-1941 (verify dot-1932 CONDITIONAL điều kiện 1): nhóm chi
    // khi parentId gốc == null (backend dung nhóm cung parentId
    // null); lá parentId ''/trang (rel_lxcode DB có the trang) phải
    // di nhanh lá vào "Quyền khác" giữ selected - trước đây trim
    // thanh '' rồi biến thanh nhóm rỗng, selected mất, csv '' làm
    // PListOrClear xóa hết uy quyền khi lưu.
    if (row.parentId == null) {
      if (!groups.some((g) => g.id === id)) groups.push({ id, text, leaves: [] });
      continue;
    }
    if (seenLeaf.has(id)) continue;
    seenLeaf.add(id);
    leaves.push({
      // dot-2053: parentId object/bool -> '' rơi vào Quyền khác
      // (giữ selected) thay vì khớp nhóm '[object Object]'.
      parentId: identityText(row.parentId),
      leaf: { id, text, value: identityText(row.value) },
    });
  }
  for (const { parentId, leaf } of leaves) {
    let group = groups.find((g) => g.id === parentId);
    if (!group) {
      group = groups.find((g) => g.id === '');
      if (!group) {
        group = { id: '', text: 'Quyền khác', leaves: [] };
        groups.push(group);
      }
    }
    group.leaves.push(leaf);
    if (checkedIds.has(leaf.id)) selected.push(leaf.id);
  }
  return { groups, selected };
}

/** dot-1501: AuthorityList csv nguyên payload gốc
 * String($("#AuthorityList").getCheckedNodes()): quet DOM theo thu tự
 * cây (nhóm rồi lá của nhóm), gom ca id nhóm khi có it nhất một lá được
 * chọn (checkbox_1/2 của wdtree) trước các lá đã chọn của nhóm do.
 * Chi gửi id lá tồn tại trong cây đã tải (không GUID go tay/gia);
 * rỗng = '' tường minh (backend PListOrClear: xóa hết uy quyền). */
export function authorityListCsv(groups: AuthorityGroup[], selected: string[]): string {
  // dot-1950: selected/id lá đệm không khớp nhau -> csv thiếu lá,
  // PListOrClear xóa uy quyền đang gán; trim hai phía, dedupe csv.
  const chosen = new Set(selected.map((id) => id.trim()).filter(Boolean));
  const out: string[] = [];
  for (const g of groups) {
    const picked: string[] = [];
    for (const l of g.leaves) {
      const id = l.id.trim();
      if (id && chosen.has(id) && !picked.includes(id)) picked.push(id);
    }
    if (!picked.length) continue;
    const gid = g.id.trim();
    if (gid && !out.includes(gid)) out.push(gid);
    for (const id of picked) if (!out.includes(id)) out.push(id);
  }
  return out.join(',');
}

export interface AuthorityGridRow { name: string; qxCode: string; qxmc: string }

/** dot-1520: lưới phải gốc SysMedicineAuthorityRelation Index
 * gridListQx (GetGridQx {gh, organizeId, keyword txt_keyword_Qx},
 * colModel name/qxCode/qxmc, Id hidden) — residual dot-1501. API
 * HOSP.API tra list phang (allowlist kind rows) nhưng van nhận
 * page/rows qua Pagination (mặc định rows=15 nếu không gửi, cap 500)
 * và không tra total, nên gửi tường minh page/rows=20 như lưới chính
 * và chi biết "con trang sau" khi trang đầy; organizeId BFF lấy từ
 * session (sanitize bo client khai) như GetAuthorityList dot-1501. */
export const AUTHORITY_GRID_PAGE_SIZE = 20;

export function authorityGridParams(
  gh: string,
  keyword: string,
  page: number,
): Record<string, string> {
  return {
    gh: gh.trim(),
    keyword: keyword.trim(),
    page: String(Math.max(1, Math.trunc(page) || 1)),
    rows: String(AUTHORITY_GRID_PAGE_SIZE),
  };
}

/** dot-1520: rows GetGridQx (SysMedicineAuthorityRelationVO:
 * name/qxCode/qxmc + b.* gom id/qxId/gh nội bộ) -> dung 3 cột hiện
 * của lưới gốc, không lộ GUID. Giữ nguyên thu tự/trung lặp như
 * jqGrid gốc (quan hệ trung trong DB hiện trung, không tự dedupe
 * che du liệu); null -> '' để UI hiện '—'; phần tử không phải
 * object bi bo, data không phải mang -> []. */
export function authorityGridRowsFromRows(data: unknown): AuthorityGridRow[] {
  if (!Array.isArray(data)) return [];
  const out: AuthorityGridRow[] = [];
  for (const r of data) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) continue;
    const row = r as Row;
    // dot-1950: tên/mã đệm hiện nguyên van, trắng đệm truthy không
    // thanh '—' o UI; trim chi hiển thị.
    // dot-2053: tên/mã object/bool -> '' để UI hiện —.
    out.push({
      name: identityText(row.name),
      qxCode: identityText(row.qxCode),
      qxmc: identityText(row.qxmc),
    });
  }
  return out;
}

export interface BaseRowAction {
  label: string;
  action: string;
  /** Tham số cố định + map từ dòng: {param: 'fieldName'} hoặc {param: '=literal'} */
  params?: Record<string, string>;
  confirm?: string;
  promptField?: { name: string; label: string; required?: boolean; allowedValues?: string[] };
  /** dot-1494: chỉ hiện nút khi dòng khớp mọi điều kiện (AND), như gốc
   * ReportManagement Index chỉ hiện Bật/Vô hiệu trên dòng chi tiết
   * (ismx!='0') theo isty. Không khai = hiện mọi dòng như cũ. */
  showWhen?: { field: string; equals?: string; notEquals?: string }[];
  /** dot-1470: toolbar multi-select như jqGrid multiselect/selarrrow gốc —
   * hiện checkbox từng dòng (khóa idField), gửi mảng id số đã chọn dưới
   * tên param này (vd CommonLibrary_Sync {Type:'=yp', idList:[...]} đúng
   * btn_Sync1 gốc + backend PIntList). Chưa chọn dòng nào thì chặn trước
   * confirm/POST như gốc ("Vui lòng chọn ít nhất một bản ghi"). */
  selectedIdsParam?: string;
}

/** dot-1494: nút rowAction có hiện trên dòng này không (showWhen AND;
 * giá trị dòng so dạng chuỗi, null/thiếu = ''). */
export function rowActionVisible(
  action: BaseRowAction,
  row: Record<string, unknown>,
): boolean {
  return (action.showWhen ?? []).every((c) => {
    // dot-1950: gia tri dong đệm trắng (ismx ' 1 ') không khớp
    // equals làm nút hiện/an sai gốc; trim hai phía.
    const value = identityText(row[c.field]); // dot-2053: mảng/object không khớp equals giả
    if (c.equals !== undefined && value !== c.equals.trim()) return false;
    if (c.notEquals !== undefined && value === c.notEquals.trim()) return false;
    return true;
  });
}

/** dot-1470: id đã chọn -> mảng số nguyên dương duy nhất (backend
 * PIntList bỏ phần tử không parse được; FE lọc trước để không gửi id giả). */
export function selectedIdList(selected: string[]): number[] {
  const out: number[] = [];
  for (const raw of selected) {
    // dot-2053: chỉ id thập phân nguyên văn; '1e2'/'0x10'/'+5'/
    // '5.0' trước đây Number(...) thành id khác gửi đồng bộ thật.
    const t = raw.trim();
    if (!/^\d+$/.test(t)) continue;
    const n = Number(t);
    if (Number.isSafeInteger(n) && n > 0 && !out.includes(n)) out.push(n);
  }
  return out;
}

/** dot-1470: payload multi-select cho toolbar action; null = chưa chọn
 * hợp lệ (chặn gửi), action không khai selectedIdsParam -> {} như cũ.
 * Trần 500 khớp backend CommonLibrary_Sync (mỗi lần tối đa 500 mục). */
export function multiSelectPayload(
  action: BaseRowAction,
  selected: string[],
): Record<string, unknown> | null {
  if (!action.selectedIdsParam) return {};
  const ids = selectedIdList(selected);
  if (ids.length === 0 || ids.length > 500) return null;
  return { [action.selectedIdsParam]: ids };
}

/** dot-1950: khoa được uy quyền — dong trung/đệm mã khoa thanh
 * checkbox trung key, mã trang thanh checkbox gia gửi '' trong p,
 * selected đệm/trung không khớp code checkbox. Trim mã, bo mã
 * trang, dedupe giữ dong đầu (không gộp hoa/thường); selected
 * trim/bo rỗng/dedupe, giữ mã ngoài danh sach khoa hiệu lực
 * (quyền cu không tự mất khi lưu). */
export function empowermentFromRows(
  all: unknown,
  current: unknown,
): { depts: Row[]; selected: string[] } {
  const depts: Row[] = [];
  const seen = new Set<string>();
  for (const r of normalizeRows(all).rows) {
    const code = identityText(r.yfbmCode); // dot-2053
    if (!code || seen.has(code)) continue;
    seen.add(code);
    depts.push({ ...r, yfbmCode: code });
  }
  const selected: string[] = [];
  for (const r of normalizeRows(current).rows) {
    const code = identityText(r.yfbmCode); // dot-2053
    if (code && !selected.includes(code)) selected.push(code);
  }
  return { depts, selected };
}

export interface BaseCrudConfig {
  title: string;
  description: string;
  /** Action đọc chính (GET), dạng <Controller>_<ActionGốc>. */
  listAction: string;
  /** Tham số cố định cho action đọc. */
  fixedParams?: Record<string, string>;
  /** Trường tìm kiếm phụ (ngoài keyword mặc định). */
  searchFields?: BaseField[];
  /** dot-1893: placeholder ô keyword theo gốc từng trang/tab (vd
   * CommonLibrary txt_keyword_*); không khai = 'Tìm theo mã / tên'. */
  keywordPlaceholder?: string;
  /** Ẩn ô keyword mặc định (action gốc không nhận keyword). */
  hideKeyword?: boolean;
  fields: BaseField[];
  idField?: string;
  /** Action đọc 1 bản ghi khi sửa (keyValue=id); thiếu thì lấy từ dòng. */
  formAction?: string;
  /** dot-1329: map param preload từ dòng {param: 'rowField'} thay {keyValue: id} mặc định (vd du-an {kmdm: 'id'}). */
  formActionParams?: Record<string, string>;
  submitAction?: string;
  /** dot-1329: action ghi khi sửa (thiếu = submitAction như cũ). Khi khai kèm formAction, preload lỗi/rỗng thì không mở form sửa trống. */
  updateAction?: string;
  /** dot-1329: ẩn nút Sửa từng dòng (action tạo-only, sửa = tạo thêm); Thêm mới giữ nguyên. */
  hideEdit?: boolean;
  /** dot-2765 (review139 A401/A499, decisions-vn-group34 muc 1):
   * nút "Chi tiết" mở form chi-doc mặc định (field disabled,
   * không nút Lưu), nút "Sửa" riêng (dong + trong panel) chuyển
   * sang sửa. Chi bật o Module/User; không khai = như cu. */
  detailsReadonly?: boolean;
  /** dot-2772: tap field + nhận dung view Details gốc (Module 12
   * field gom audit không EnName; User Account/zt/px không mất
   * khau). Chi có tac dung khi detailsReadonly. */
  detailsFields?: string[];
  /** dot-2852 (A442): field chi hiện o Details (không vào bảng/
   * Form/payload ghi), vd Staff OrganizeId select cơ so gốc. */
  detailsExtraFields?: BaseField[];
  detailsLabels?: Record<string, string>;
  /** dot-2772: zt o Details là select Có/Không như User/Details
   * gốc thay checkbox Hiệu lực của Form. */
  detailsZtSelect?: boolean;
  /** dot-1814: chặn Sửa từng dòng khi AllowEdit=Không như btn_edit
   * gốc (Organize/ItemsData/SysTCMSyndrome); không khai = không gate. */
  editGateAllowEdit?: boolean;
  /** Action gốc nhận tham số phẳng (không bọc entity): Project_InsertMl, Consult_CreateNormalConsult. */
  flatSubmit?: boolean;
  deleteAction?: string;
  rowActions?: BaseRowAction[];
  toolbarActions?: BaseRowAction[];
  /** Ủy quyền khoa dược cho thuốc (form gốc SysMedicine): checkbox yfbmCode. */
  pharmacyEmpowerment?: boolean;
  /** dot-1501: gán quyền thuoc theo nhân viên (gốc
   * SysMedicineAuthorityRelation Index btn_edit -> Form treeview):
   * nút dong "Gán quyền" tải SysMedicineAuthorityRelation_GetAuthorityList
   * {gh} (checkstate>0 = đang gán), lưu
   * SysMedicineAuthorityRelation_UpdateAuthority {gh, AuthorityList csv}
   * nguyên payload gốc. Hiện tên/mã quyền, không prompt GUID raw.
   * dot-1520: kèm nút "Quyền đã gán" read-only mở lưới phải gốc
   * SysMedicineAuthorityRelation_GetGridQx {gh, keyword, page, rows}
   * (cột name/qxCode/qxmc), tải lai sau khi lưu gán quyền như
   * reloadGrid Qx gốc. */
  medicineAuthorityAssignment?: boolean;
  /** dot-2411: cách dùng liên quan dạng bào chế (gốc
   * SysMedicineFormulation Index btn_relatedYF ->
   * CorrelationUsage treeview): nút dòng "Cách dùng liên quan" tải
   * SysMedicineFormulation_GetDosageTree {jxCode} (checkstate>0 =
   * đang liên hệ), lưu SysMedicineFormulation_SubmitUsage
   * {jxCode, yfCode csv} thay toàn bộ liên hệ như gốc; parser
   * fail-closed (lib/dosage-tree) nên cây hỏng không mở lưu. */
  medicineDosageTree?: boolean;
  /** dot-1462: bước 2 form Staff gốc — checkbox vị trí (Duty_GetDutyList
   * {staffId}, checkstate>0 = đang gán), gửi dutyList csv cấp cao nhất
   * kèm Staff_SubmitForm. Chỉ gửi khi tải thành công: vắng mặt backend
   * giữ nguyên gán cũ (PListOrClear), gửi rỗng là xóa hết vị trí. */
  staffDutyList?: boolean;
  /** dot-2629 review110 A211: form Staff gốc hiện dzqmUpload +
   * Xem trước chữ ký (dzqmImage) ngay trong form, nạp
   * Staff/GetFormPicture {keyValue, orgId=data.OrganizeId} khi
   * sửa. Khai cờ này thì form hiện StaffSignaturePreview
   * (xem ảnh + chọn/lưu ảnh chữ ký thật dot-2794);
   * tạo mới chưa có keyValue không gọi action/lưu được. */
  staffSignaturePreview?: boolean;
  /** dot-1737: tab kháng sinh form thuoc gốc: field isKss + subfield
   * showWhen isKss=1 (submitExclude) khai trong fields; preload sửa
   * có kssId thì nạp SysMedicine_GetKssById, submit isKss=1 thì
   * SysMedicine_SubmitKssForm trước lấy Id gán entity.kssId,
   * isKss=0 thì entity.kssId="" như gốc. Kss org session kể cả form
   * thu viện chung (gốc cung /SysMedicine/GetKssById+SubmitKssForm),
   * không gửi libraryScope cho 2 action nay. */
  medicineAntibiotic?: boolean;
  /** dot-1480: form Thêm/Sửa thư viện chung (CommonLibrary gốc
   * SysCommon*Form orgId="*"): preload + submit kèm marker
   * libraryScope='common' để BFF cấp orgScope="*" cho đúng action
   * form/submit trong allowlist; lưới đã khai fixedParams marker
   * (hoặc CommonLibrary_GetGridJson BFF tự cấp). Không khai = trang
   * danh mục thường đọc/ghi tổ chức session như cũ. */
  libraryScope?: boolean;
  note?: string;
}

type Row = Record<string, unknown>;

/** dot-455: định dạng email theo đúng regex checkEamil gốc .NET
 * (StaffController.checkEamil / Staff_CheckEamil). Form gốc Organize/Staff
 * để Email là text tự do, không validate, nên bản ghi cũ có thể sai định
 * dạng: chỉ kiểm khi email khác rỗng VÀ đã thay đổi so với giá trị nạp
 * lúc mở form (thêm mới: giá trị đầu rỗng) để không khóa sửa bản ghi cũ. */
const EMAIL_RE = /^\w+([-+.]\w+)*@\w+([-.]\w+)*\.\w+([-.]\w+)*$/;

function fmt(v: unknown): string {
  if (v == null) return '—';
  // dot-2053: fmt là nền identity/payload (editingId/keyValue xóa/
  // param rowAction/ypId/ypCode) + tiêu đề panel — bool trước đây
  // thành 'Có'/'Không' làm id, object thành JSON làm keyValue,
  // Infinity thành mã. Nay scalar identityText, rác -> '—' như
  // thiếu (caller ghi kiểm '—'/rỗng trước khi POST); ô lưới vẫn
  // formatCellValue riêng nên bool/object ở cột không đổi.
  if (typeof v !== 'string' && !(typeof v === 'number' && Number.isFinite(v))) return '—';
  // dot-1950: id/mã/tên đệm trắng nguyên van (editingId/keyValue/
  // ypId đệm, tên hiện đệm); trim chuỗi, rỗng van rỗng (không thanh
  // '—' để param rowAction thiếu field không đổi payload).
  // dot-2041: KHÔNG cắt 80 — fmt phuc vu payload/identity
  // (editingId, keyValue xóa, param rowAction, ypId/ypCode uy
  // quyền, key dong): cắt + '…' làm id/mã >80 chac chắn không
  // khớp backend và key dong trung nhau. O lưới hiển thị dung
  // formatCellValue riêng; heading >80 hiện du, tự xuống dong.
  const s = String(v).trim();
  return s;
}

async function bffGet(action: string, params: Record<string, string>): Promise<unknown> {
  const qs = new URLSearchParams({ action, ...params });
  const res = await fetch(`/api/base?${qs.toString()}`, { headers: { accept: 'application/json' } });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
  // dot-2053: error object/mảng không thành '[object Object]' hiện người dùng.
  if (!res.ok || json?.ok !== true)
    throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`);
  return json.data;
}

async function bffPost(action: string, payload: Record<string, unknown>): Promise<unknown> {
  const res = await fetch('/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
  // dot-2053: error object/mảng không thành '[object Object]' hiện người dùng.
  if (!res.ok || json?.ok !== true)
    throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`);
  return json.data;
}

function ackMessage(data: unknown): string {
  const r = (data as { result?: unknown } | null)?.result;
  if (r && typeof r === 'object') {
    // dot-2110: message trắng/object không chặn msg thật phía sau.
    const rawMessage = (r as Row).message;
    const m = typeof rawMessage === 'string' && rawMessage.trim() ? rawMessage : (r as Row).msg;
    // dot-1950: message trắng đệm truthy hiện notice trong.
    if (typeof m === 'string' && m.trim()) return m.trim();
    return 'Thao tác thành công';
  }
  if (typeof r === 'string' && r.trim()) return r.trim();
  return 'Thao tác thành công';
}

/** Chuẩn hóa data đọc theo hợp đồng BFF /api/base (dot-2177):
 * listAction 'paged' -> {rows,total,page,records} (BasePagedSchema
 * luôn records nguyên >= rows.length; backend Paged() records =
 * Pagination.records tổng bản ghi, total = tổng trang), 'rows' +
 * empowerment -> mảng dòng object, 'any' duy nhất
 * ReportManagement_GetReportTree -> List<TreeRow> mảng object.
 * Không producer nào trả object cây đơn (children/entityJson là
 * shape web .NET gốc, API đã phẳng hóa TreeRow) hay data null/scalar
 * cho lưới. Lệch spec -> ném lỗi tường minh (caller load/
 * empowerment đều catch hiện error), KHÔNG lọc lặng dòng rác
 * (dot-2053), lùi tổng về số dòng hay Math.max tổng giả
 * (dot-2107), rỗng giả. [] thật / records 0 giữ nguyên. */
export function normalizeRows(data: unknown): { rows: Row[]; total: number } {
  const onlyRows = (arr: unknown[]): Row[] => {
    if (!arr.every((r) => !!r && typeof r === 'object' && !Array.isArray(r)))
      throw new Error('máy chủ trả dòng dữ liệu không hợp lệ.');
    return arr as Row[];
  };
  if (Array.isArray(data)) {
    const rows = onlyRows(data);
    return { rows, total: rows.length };
  }
  if (data && typeof data === 'object' && Array.isArray((data as Row).rows)) {
    const rows = onlyRows((data as Row).rows as unknown[]);
    const rawTotal = (data as Row).records ?? (data as Row).total;
    // dot-2107 semantics giữ: total/records là đếm nguyên, chuỗi số
    // nguyên giữ (records jqGrid có thể là chuỗi); lẻ/1e21/Infinity/
    // chuỗi cực dài/object/bool/thiếu cả records+total là hỏng.
    // dot-2177: hỏng hoặc < rows.length -> lỗi, không tổng giả.
    const parsedStringTotal =
      typeof rawTotal === 'string' && /^\d+$/.test(rawTotal.trim())
        ? Number(rawTotal.trim())
        : null;
    const total =
      typeof rawTotal === 'number' && Number.isSafeInteger(rawTotal) && rawTotal >= 0
        ? rawTotal
        : parsedStringTotal !== null && Number.isSafeInteger(parsedStringTotal)
          ? parsedStringTotal
          : null;
    if (total === null || total < rows.length)
      throw new Error('máy chủ trả tổng số bản ghi không hợp lệ.');
    return { rows, total };
  }
  throw new Error('máy chủ trả dữ liệu không phải danh sách.');
}

/** dot-2645 (review116 X-36): tổng trang thật của lưới chính.
 * Nhiều action 'paged' gốc trả mảng trần nguyên danh sách/cây,
 * không phân trang server (GetTreeGridJson ToList nguyên cây,
 * GetList trần vd Application/Duty/ProductType bỏ qua page/rows;
 * Project_TreeViewdata kind rows cũng mảng trần) — BFF biến mảng
 * trần thành {rows,total:1 trang,page:1,records:len} (dot-2843;
 * trước dot-2843 total:len). Trước đây
 * totalPages luôn ceil(total/pageSize) nên lưới hiện hết len dòng
 * vẫn bịa trang 1/ceil(len/20) (menu 52 node -> 1/3, ProductType
 * 27 dòng -> 1/2) và Trang sau tải lại nguyên danh sách/cây đó.
 * Nay: mảng trần hoặc total=records=rows.length (nguyên danh
 * sách đã hiện hết) là 1 trang; paged thật dùng total trang
 * server khi nhất quán ceil(records/pageSize đã xin); shape cũ
 * thiếu/lệch total trang suy lại từ records, không tin số bịa. */
export function gridTotalPages(
  data: unknown,
  rowsLength: number,
  total: number,
  pageSize: number,
): number {
  if (Array.isArray(data)) return 1;
  if (rowsLength === total && total > pageSize) return 1;
  if (data && typeof data === 'object') {
    const rawPages = (data as Row).total;
    const rawRecords = (data as Row).records;
    if (
      typeof rawPages === 'number' &&
      Number.isSafeInteger(rawPages) &&
      rawPages >= 0 &&
      typeof rawRecords === 'number' &&
      Number.isSafeInteger(rawRecords) &&
      rawRecords === total
    ) {
      if (rawPages === rawRecords && rowsLength === rawRecords) return 1;
      if (rawPages === Math.ceil(rawRecords / pageSize)) return Math.max(1, rawPages);
    }
  }
  return Math.max(1, Math.ceil(total / pageSize));
}

/** dot-2645 (X-36): kẹp trang xin tải về trang cuối thật — tải
 * lại trang hiện tại sau xóa/thu hẹp mà trang vượt cuối trước đây
 * hiện "Tổng N — trang 2/1" + "Chưa có dữ liệu." giả; mẫu
 * CatalogClient safePage cùng portal + DataTables/jqGrid reload. */
export function clampedGridPage(page: number, totalPages: number): number {
  // dot-2682 (review125 X-36): page hỏng/lẻ fail-closed — NaN trần
  // trước đây qua Math.max thành NaN, vòng kẹp-trang trong load so
  // clamped !== currentPage luôn đúng với NaN (nguy cơ lặp tải),
  // page 2.5 gửi nguyên backend; tổng trang chưa biết (NaN/
  // Infinity) giữ trang đã xin thay vì bịa kẹp về 1.
  const safePage = Number.isFinite(page) ? Math.max(1, Math.trunc(page)) : 1;
  if (!Number.isFinite(totalPages)) return safePage;
  return Math.min(safePage, Math.max(1, Math.trunc(totalPages)));
}

/** dot-2682 (review125 X-36): nhãn đếm/trang 3 trạng thái —
 * đối chiếu gốc jqGrid grid.locale-vi.js: loadtext "Đang tải...",
 * emptyrecords "Không có dữ liệu hiển thị", recordtext/pgtext chỉ
 * khi đã có records/total thật; lỗi tải gốc không có nhãn đếm
 * riêng nên FE nói rõ chưa xác định. Trước đây loading và lỗi
 * cùng hiện "Chưa xác định tổng số bản ghi — trang p/—" trong
 * aria-live, không phân biệt đang chờ với đã hỏng. Nay: loading
 * -> "Đang tải — chưa xác định…", lỗi -> "Không tải được dữ
 * liệu — chưa xác định…", rỗng thật records=0 mới "Tổng 0";
 * trang hiển thị kẹp về trang cuối thật (không "trang 2/1"),
 * mẫu DataTables processing/zeroRecords + status text GOV.UK. */
export function crudCountLabel(state: {
  loading: boolean;
  error: string;
  total: number | null;
  page: number;
  totalPages: number | null;
  unit?: string;
}): string {
  const { loading, error, total, page, totalPages } = state;
  const unit = state.unit ?? 'bản ghi';
  if (loading)
    return `Đang tải — chưa xác định tổng số ${unit} — trang ${clampedGridPage(page, Number.NaN)}/—`;
  if (error.trim())
    return `Không tải được dữ liệu — chưa xác định tổng số ${unit} — trang ${clampedGridPage(page, Number.NaN)}/—`;
  if (total === null || totalPages === null)
    return basePagedCountLabel(total, unit, clampedGridPage(page, Number.NaN), null);
  const safeTotalPages = Math.max(1, Math.trunc(totalPages) || 1);
  return basePagedCountLabel(
    total,
    unit,
    clampedGridPage(page, safeTotalPages),
    safeTotalPages,
  );
}

// dot-2896 (review159 X-21): vùng bấm dùng chung 40/36px -> 44px
// (tiêu chí dự án GOV.UK/WCAG 2.5.5, tiền lệ dot-2883 Consult);
// input/nút/nhãn checkbox/option lookup hưởng cùng hằng số.
// dot-3292: phân cấp nút primary / thêm mới / secondary (trắng,
// viền) / danger (đỏ); input rounded-xl + focus ring 4px mờ, chữ
// 16px trên mobile tránh trình duyệt tự phóng to khi chạm ô nhập.
// Vùng bấm >=44px giữ nguyên.
// dot-3328 (PREMIUM form): ô nhập cao 48px, đệm rộng, bóng trong nhẹ,
// focus ring 4px rõ; nhãn semibold đậm hơn nền thẻ trường
// (bh-field) để quét mắt nhanh dưới hero. Props/validate giữ nguyên.
// dot-3338 (OCEAN bảng/form): palette xanh biển điềm đạm — header
// #073B5C->#0A4D73 chữ trắng, zebra trắng/#F4F9FC, hover #E8F3F9,
// nút chính đặc #0A5C8C (hover #084A73), focus ring xanh biển;
// xanh lá chỉ còn ở badge trạng thái đang dùng. Bỏ gradient rực
// và màu chủ đạo cũ; giữ nguyên chức năng/API/input 48px.
const inputCls =
  'min-h-[48px] w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-normal text-slate-900 shadow-[inset_0_1px_2px_rgba(15,23,42,0.05)] caret-[#0A5C8C] outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:border-[#5B93B5] focus-visible:border-[#0A5C8C] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#0A5C8C]/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 sm:text-sm';
const labelCls =
  'text-[13px] font-semibold leading-snug tracking-[0.01em] text-slate-800';
const btnCls =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0A5C8C] px-6 py-2.5 text-sm font-semibold tracking-[0.01em] text-white shadow-[0_10px_24px_-12px_rgba(7,59,92,0.55)] transition hover:bg-[#084A73] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0A5C8C]/30 focus-visible:ring-offset-2 active:translate-y-px disabled:opacity-50 disabled:shadow-none';
const btnAddCls =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0A5C8C] px-6 py-2.5 text-sm font-semibold tracking-[0.01em] text-white shadow-[0_10px_24px_-12px_rgba(7,59,92,0.55)] transition hover:bg-[#084A73] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0A5C8C]/30 focus-visible:ring-offset-2 active:translate-y-px disabled:opacity-50 disabled:shadow-none';
const btnGhostCls =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white/90 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-[#0A5C8C] hover:bg-[#F4F9FC] hover:text-[#073B5C] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0A5C8C]/25 focus-visible:ring-offset-2 active:translate-y-px disabled:opacity-50 disabled:shadow-none';
const btnDangerCls =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-1.5 text-sm font-medium text-red-700 shadow-sm transition hover:border-red-600 hover:bg-red-600 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-600/25 focus-visible:ring-offset-2 active:translate-y-px disabled:opacity-50 disabled:shadow-none';
// dot-3292 (premium redesign slice D): style tự chứa, scope duy nhất
// .bh-crud3292 — không sửa globals/Shell, không đổi API/logic/POST.
// Toolbar card, header bảng sticky, zebra + hover, badge trạng thái,
// pagination bar, form panel, focus ring, validation [aria-invalid]
// rõ; bảng cuộn trong container (max-height + overflow auto) nên
// mobile không tràn trang.
// dot-3325 (PREMIUM bảng dưới hero, senior tự approve): header cũ
// gradient rất nhạt trông thường dưới hero đậm, cột
// số căn trái, empty/loading một dòng chữ trần. Nghiên cứu lưới
// quản trị HIS/EMR hiện đại (Epic/Oracle Health admin console,
// NHS/GOV.UK tương phản AA + vùng bấm >=44px): header gradient
// xanh biển đậm dính + chữ trắng đậm giãn chữ, khung thẻ bo góc
// lớn viền tint + bóng lớp, zebra/hover/focus-within/đã chọn rõ
// để dò mắt, số liệu căn phải tabular-nums, badge trạng thái
// điềm đạm + chấm có vòng, empty/loading có biểu tượng + khung
// xương giữ ngữ cảnh lưới, mobile cuộn ngang mượt trong khung
// (momentum + thanh cuộn mảnh + bóng gợi ý mép) không vỡ trang.
// Chỉ trình bày: giữ nguyên props/config, handler, API, dữ liệu,
// chữ trạng thái/empty/loading, id/testid/aria của dot-3292.
const premiumCrudCss = `
.bh-crud3292{--bh-ocean:#0A5C8C;--bh-ink:#0f172a}
.bh-crud3292 .bh-toolbar{background:linear-gradient(180deg,#fff,#f8fafc);border:1px solid #e2e8f0;border-radius:1rem;padding:1rem;box-shadow:0 1px 2px rgb(15 23 42/.04),0 10px 28px -14px rgb(15 23 42/.18)}
.bh-crud3292 .bh-table-wrap{max-height:min(72vh,760px);overscroll-behavior:contain;scrollbar-gutter:stable;border:1px solid #C9DEEB;border-radius:1.25rem;background:linear-gradient(180deg,#fff,#F4F9FC);box-shadow:inset 0 1px 0 #fff,0 1px 2px rgb(15 23 42/.05),0 18px 38px -22px rgb(8 47 73/.35);-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:#8FB8D1 #EAF2F8}
.bh-crud3292 .bh-table-wrap::-webkit-scrollbar{width:10px;height:10px}
.bh-crud3292 .bh-table-wrap::-webkit-scrollbar-track{background:#EAF2F8;border-radius:999px}
.bh-crud3292 .bh-table-wrap::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#5B93B5,#0A5C8C);border:2px solid #EAF2F8;border-radius:999px}
.bh-crud3292 .bh-table-wrap:focus-visible{outline:3px solid rgb(10 92 140/.45);outline-offset:2px}
.bh-crud3292 .bh-table{border-collapse:separate;border-spacing:0}
.bh-crud3292 .bh-table thead th{position:sticky;top:0;z-index:3;padding:.9rem 1rem;background:linear-gradient(180deg,#073B5C,#0A4D73);color:#fff;font-size:.75rem;font-weight:800;letter-spacing:.055em;text-transform:uppercase;white-space:nowrap;border-bottom:2px solid #0A5C8C;box-shadow:0 10px 18px -12px rgb(8 47 73/.65)}
.bh-crud3292 .bh-table thead th:first-child{border-top-left-radius:1.2rem}
.bh-crud3292 .bh-table thead th:last-child{border-top-right-radius:1.2rem}
.bh-crud3292 .bh-table thead th input[type="checkbox"]{accent-color:#BFE0F2}
.bh-crud3292 .bh-table tbody td{padding:.8rem 1rem;border-bottom:1px solid #DFEAF1;font-variant-numeric:tabular-nums}
.bh-crud3292 .bh-table tbody tr{transition:background-color .15s ease,box-shadow .15s ease}
.bh-crud3292 .bh-table tbody tr:nth-child(odd){background:#fff}
.bh-crud3292 .bh-table tbody tr:nth-child(even){background:#F4F9FC}
.bh-crud3292 .bh-table tbody tr:hover{background:#E8F3F9;box-shadow:inset 3px 0 0 #0A5C8C}
.bh-crud3292 .bh-table tbody tr:focus-within{background:#DDECF5;box-shadow:inset 3px 0 0 var(--bh-ocean)}
.bh-crud3292 .bh-table tbody tr:has(>td input[type="checkbox"]:checked){background:#CFE6F2;box-shadow:inset 3px 0 0 var(--bh-ocean)}
.bh-crud3292 .bh-table .bh-num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.bh-crud3292 .bh-badge{display:inline-flex;align-items:center;gap:.45rem;min-height:30px;padding:.2rem .7rem;border-radius:999px;border:1px solid;font-size:.8125rem;font-weight:700;line-height:1.25;white-space:nowrap;box-shadow:inset 0 1px 0 rgb(255 255 255/.7),0 1px 2px rgb(15 23 42/.06)}
.bh-crud3292 .bh-badge::before{content:"";width:.5rem;height:.5rem;flex:none;border-radius:999px;background:currentColor;box-shadow:0 0 0 3px rgb(15 23 42/.12)}
.bh-crud3292 .bh-badge-on{background:#EAF6EE;border-color:#A9D6B5;color:#166534}
.bh-crud3292 .bh-badge-off{background:#FBF3E4;border-color:#E3CDA3;color:#9A3412}
.bh-crud3292 .bh-table td.bh-table-state{padding:2.75rem 1.25rem;background:linear-gradient(180deg,#fff,#F4F9FC);text-align:center}
.bh-crud3292 .bh-table-state-box{display:flex;flex-direction:column;align-items:center;gap:.65rem;max-width:34rem;margin:0 auto;color:#475569;font-size:.875rem;line-height:1.6}
.bh-crud3292 .bh-state-icon{display:flex;align-items:center;justify-content:center;width:3rem;height:3rem;border-radius:999px;background:linear-gradient(180deg,#fff,#E8F3F9);border:1px solid #B9D6E6;color:#0A5C8C;box-shadow:0 8px 18px -10px rgb(7 59 92/.45)}
.bh-crud3292 .bh-state-spinner{width:1.35rem;height:1.35rem;border-radius:999px;border:3px solid #B9D6E6;border-top-color:#0A5C8C;animation:bh-state-spin .8s linear infinite}
@keyframes bh-state-spin{to{transform:rotate(360deg)}}
.bh-crud3292 .bh-state-skeleton{display:flex;flex-direction:column;gap:.45rem;width:min(26rem,100%)}
.bh-crud3292 .bh-state-skeleton span{display:block;height:.7rem;border-radius:999px;background:linear-gradient(90deg,#DCE9F2,#F4F9FC,#DCE9F2);background-size:200% 100%;animation:bh-state-shimmer 1.4s ease-in-out infinite}
.bh-crud3292 .bh-state-skeleton span:nth-child(2){width:82%;align-self:center}
.bh-crud3292 .bh-state-skeleton span:nth-child(3){width:64%;align-self:center}
@keyframes bh-state-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
.bh-crud3292 .bh-panel{position:relative;overflow:hidden}
.bh-crud3292 .bh-panel::before{content:"";position:absolute;inset:0 0 auto 0;height:3px;background:linear-gradient(90deg,#073B5C,#0A5C8C)}
.bh-crud3292 .bh-panel-title{display:flex;align-items:center;gap:.55rem}
.bh-crud3292 .bh-panel-title::before{content:"";width:.3rem;height:1.15rem;flex:none;border-radius:999px;background:linear-gradient(180deg,#0A5C8C,#073B5C)}
.bh-crud3292 .bh-pagination{background:linear-gradient(180deg,#fff,#f8fafc);border:1px solid #e2e8f0;border-radius:1rem;padding:.5rem .75rem;box-shadow:0 1px 2px rgb(15 23 42/.04)}
.bh-crud3292 .bh-count-pill{display:inline-flex;align-items:center;min-height:44px;padding:.25rem .8rem;border-radius:999px;background:#F4F9FC;border:1px solid #B9D6E6;color:#073B5C;font-weight:600}
.bh-crud3292 input[aria-invalid="true"],.bh-crud3292 select[aria-invalid="true"],.bh-crud3292 textarea[aria-invalid="true"]{border-color:#dc2626!important;box-shadow:0 0 0 4px rgb(220 38 38/.16)}
.bh-crud3292 .bh-field-error::before{content:"!";display:inline-flex;align-items:center;justify-content:center;width:1.1rem;height:1.1rem;flex:none;border-radius:999px;background:#dc2626;color:#fff;font-size:.75rem;font-weight:800}
.bh-crud3292 button:disabled,.bh-crud3292 input:disabled,.bh-crud3292 select:disabled,.bh-crud3292 textarea:disabled{cursor:not-allowed}
/* dot-3328 PREMIUM form: thẻ trường nhóm nhãn+ô nhập, focus-within
   nổi viền xanh biển, lỗi validate nổi thẻ đỏ; hàng nút cuối biểu mẫu
   dính đáy panel, mobile 1 cột nút chạm >=48px toàn chiều ngang. */
.bh-crud3292 .bh-field{background:linear-gradient(180deg,#fff,#f8fafc);border:1px solid #e2e8f0;border-radius:1rem;padding:.8rem .9rem;box-shadow:0 1px 2px rgb(15 23 42/.04);transition:border-color .15s ease,box-shadow .15s ease,background .15s ease}
.bh-crud3292 .bh-field:hover{border-color:#cbd5e1}
.bh-crud3292 .bh-field:focus-within{border-color:#0A5C8C;background:#fff;box-shadow:0 0 0 4px rgb(10 92 140/.16),0 10px 24px -16px rgb(7 59 92/.35)}
.bh-crud3292 .bh-field:has([aria-invalid="true"]){border-color:#fca5a5;background:linear-gradient(180deg,#fff,#fef2f2);box-shadow:0 0 0 4px rgb(220 38 38/.10)}
.bh-crud3292 .bh-field-error{border-left:4px solid #dc2626!important;font-weight:600;box-shadow:0 6px 16px -10px rgb(185 28 28/.5)}
.bh-crud3292 .bh-toolbar .bh-field{flex:1 1 12rem}
.bh-crud3292 .bh-toolbar button{min-height:48px}
.bh-crud3292 .bh-form-actions{position:sticky;bottom:0;z-index:3;background:linear-gradient(180deg,rgb(255 255 255/.88),#fff);backdrop-filter:blur(6px)}
.bh-crud3292 .bh-form-actions button{min-height:48px}
.bh-crud3292 .bh-field select{appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%230A5C8C' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right .9rem center;padding-right:2.6rem}
.bh-crud3292 .bh-field textarea{min-height:6rem;resize:vertical;line-height:1.55}
.bh-crud3292 .bh-field>input[type="checkbox"]{align-self:flex-start}
.bh-crud3292 .bh-check-card:has(input:checked){border-color:#8FB8D1;background:#F4F9FC;box-shadow:inset 3px 0 0 var(--bh-ocean)}
.bh-crud3292 .bh-check-card:focus-within{border-color:#0A5C8C;box-shadow:0 0 0 4px rgb(10 92 140/.16)}
@media (max-width:640px){.bh-crud3292 .bh-field{padding:.75rem}.bh-crud3292 .bh-toolbar .bh-field{flex-basis:100%}.bh-crud3292 .bh-toolbar button{flex:1 1 100%}.bh-crud3292 .bh-form-actions{flex-direction:column-reverse}.bh-crud3292 .bh-form-actions button{width:100%}}
@media (prefers-reduced-motion:reduce){.bh-crud3292 .bh-field{transition:none}}
@media (forced-colors:active){.bh-crud3292 .bh-field,.bh-crud3292 .bh-check-card{border:1px solid CanvasText}.bh-crud3292 .bh-field:focus-within{outline:2px solid Highlight}}
@media (max-width:640px){.bh-crud3292 .bh-toolbar{padding:.75rem}.bh-crud3292 .bh-table-wrap{max-height:65vh;border-radius:1rem;box-shadow:inset -14px 0 14px -14px rgb(8 47 73/.4),0 14px 30px -22px rgb(8 47 73/.4)}.bh-crud3292 .bh-table thead th{padding:.8rem .75rem}.bh-crud3292 .bh-table tbody td{padding:.7rem .75rem}.bh-crud3292 .bh-table td.bh-table-state{padding:2rem 1rem}}
@media (prefers-reduced-motion:reduce){.bh-crud3292 .bh-table tbody tr{transition:none}.bh-crud3292 .bh-state-spinner,.bh-crud3292 .bh-state-skeleton span{animation:none}}
@media (forced-colors:active){.bh-crud3292 .bh-table thead th,.bh-crud3292 .bh-badge,.bh-crud3292 .bh-state-icon{background:Canvas;color:CanvasText;box-shadow:none}.bh-crud3292 .bh-table tbody tr:hover,.bh-crud3292 .bh-table tbody tr:focus-within{background:Canvas;box-shadow:none}}
@media print{.bh-crud3292 .bh-table-wrap{max-height:none;overflow:visible;border:none;border-radius:0;box-shadow:none}.bh-crud3292 .bh-table thead th{background:#fff;color:#000;border-bottom:1px solid #000;box-shadow:none}.bh-crud3292 .bh-table tbody tr:nth-child(even),.bh-crud3292 .bh-table tbody tr:hover{background:#fff;box-shadow:none}.bh-crud3292 .bh-badge{background:#fff;box-shadow:none}}
`;
const badgeOnCls = 'bh-badge bh-badge-on';
const badgeOffCls = 'bh-badge bh-badge-off';


/** dot-1480: marker thư viện chung gửi kèm preload/submit (BFF strip
 * marker, chỉ cấp orgScope="*" cho action form/submit allowlist). */
export function libraryScopePayload(config: BaseCrudConfig): Record<string, string> {
  return config.libraryScope ? { libraryScope: 'common' } : {};
}

export function BaseCrudClient({ config }: { config: BaseCrudConfig }) {
  // dot-1714: id datalist duy nhất theo instance (nhiều client cùng
  // trang có thể trùng tên field đơn vị).
  const datalistIdPrefix = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [rows, setRows] = useState<Row[]>([]);
  // dot-2644 (X-36): null = chưa biết tổng (đầu/đang tải/lỗi), khác rỗng thật 0.
  const [total, setTotal] = useState<number | null>(null);
  // dot-2645 (X-36): tổng trang từ response thật (full-list/tree
  // = 1, paged = total trang server); null khi chưa biết/lỗi.
  const [serverTotalPages, setServerTotalPages] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // dot-2614 (review105 X-21): lỗi validate gắn với o sai cu the
  // (aria-invalid/aria-describedby + dong lỗi inline + focus) thay
  // vi chi banner role="alert" đầu section; mẫu GOV.UK/NHS +
  // tiền lệ AntibioticTypeClient dot-2594.
  const [fieldError, setFieldError] = useState<{ name: string; message: string } | null>(null);
  const [keyword, setKeyword] = useState('');
  // dot-1866: searchField có defaultValue (vd select zt mặc định
  // '1' Hiệu lực gốc ChargeCategory) ap ngay từ lần load đầu.
  const [search, setSearch] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (config.searchFields ?? [])
        .filter((f) => f.defaultValue)
        .map((f) => [f.name, f.defaultValue as string]),
    ),
  );
  // dot-1962: keyword/search text là o nhập (draft) chưa ap dung
  // cho đến nút Tìm/Enter (như qxSearch dot-1520); trước đây
  // chuyển trang/tải lai sau luu-xoa-action/select lọc dung draft
  // chưa tìm nên trang 2 của lọc cu lai tra kết qua lọc mới chưa
  // bấm tìm, tổng/trang lệch. applied* là lọc của lần load gán
  // nhất; select searchField ap ngay chi cap nhật khoa của no,
  // giữ applied của o text đang sửa do.
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [appliedSearch, setAppliedSearch] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (config.searchFields ?? [])
        .filter((f) => f.defaultValue)
        .map((f) => [f.name, f.defaultValue as string]),
    ),
  );
  const [form, setForm] = useState<Record<string, string> | null>(null);
  // dot-455: giá trị nạp lúc mở form, để phân biệt email cũ chưa sửa.
  const [initialForm, setInitialForm] = useState<Record<string, string>>({});
  const [empRow, setEmpRow] = useState<Row | null>(null);
  const [empDepts, setEmpDepts] = useState<Row[]>([]);
  const [empSelected, setEmpSelected] = useState<string[]>([]);
  const [empLoading, setEmpLoading] = useState(false);
  const [editingId, setEditingId] = useState('');
  // dot-2765: che do panel form — details chi-doc, edit/add ghi được.
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'details'>('add');
  // dot-2629 A211: OrganizeId của bản ghi đang sửa (GetFormJson
  // data.OrganizeId như gốc) cho GetFormPicture; rỗng = cơ sở phiên.
  const [editingOrganizeId, setEditingOrganizeId] = useState('');
  // dot-1383: options từ điển theo tên field (chỉ field khai dictCode).
  const [dictOptions, setDictOptions] = useState<Record<string, { value: string; label: string }[]>>({});
  // dot-2397: gợi ý lookup tên->mã theo field + timer debounce/req
  // counter chống kết quả keyword cũ về muộn ghi đè gợi ý mới.
  const [lookupPairs, setLookupPairs] = useState<Record<string, LookupPair[]>>({});
  // dot-2638 (A183): trạng thái + highlight + field đang mở listbox.
  const [lookupStatus, setLookupStatus] = useState<Record<string, LookupStatus>>({});
  const [lookupHighlight, setLookupHighlight] = useState<Record<string, number>>({});
  const [lookupOpenField, setLookupOpenField] = useState('');
  const lookupTimerRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const lookupReqRef = useRef<Record<string, number>>({});
  // dot-2642 (A183 ready-select): trình duyệt không tự cuộn
  // aria-activedescendant vào tầm nhìn như phần tử focus thật
  // (APG) — listbox max-h-56, ArrowDown qua ~6 dòng là
  // highlight khuất (phía HIS hàng nghìn dòng). Tự cuộn option
  // highlighted, block nearest để chuột hover dòng đã hiện
  // không nhảy trang.
  useEffect(() => {
    if (!lookupOpenField) return;
    const id = lookupActiveDescendantId(
      datalistIdPrefix,
      lookupOpenField,
      lookupOpenField,
      lookupHighlight[lookupOpenField] ?? -1,
      lookupPairs[lookupOpenField]?.length ?? 0,
    );
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'nearest' });
  }, [datalistIdPrefix, lookupOpenField, lookupHighlight, lookupPairs]);
  // dot-1462: vị trí nhân viên (staffDutyList) trong form Staff.
  const [dutyOptions, setDutyOptions] = useState<{ id: string; text: string }[]>([]);
  const [dutySelected, setDutySelected] = useState<string[]>([]);
  const [dutyLoaded, setDutyLoaded] = useState(false);
  const [dutyError, setDutyError] = useState('');
  // dot-1470: dòng đã tích cho toolbar multi-select (chỉ trang hiện tại;
  // tải lại/tìm kiếm/chuyển trang xóa chọn như jqGrid reloadGrid gốc).
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const dutyReqRef = useRef(0);
  // dot-1501: panel gán quyền thuoc (medicineAuthorityAssignment).
  const [authRow, setAuthRow] = useState<Row | null>(null);
  const [authGroups, setAuthGroups] = useState<AuthorityGroup[]>([]);
  const [authSelected, setAuthSelected] = useState<string[]>([]);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authKeyword, setAuthKeyword] = useState('');
  const authReqRef = useRef(0);
  // dot-1520: panel read-only quyền đã gán (GetGridQx). qxSearch là
  // keyword đã ap dung (nút tìm/Enter), tách khỏi o nhập qxKeyword để
  // chuyển trang không đổi lọc giữa chung như postData jqGrid gốc.
  const [qxRow, setQxRow] = useState<Row | null>(null);
  const [qxRows, setQxRows] = useState<AuthorityGridRow[]>([]);
  const [qxPage, setQxPage] = useState(1);
  const [qxKeyword, setQxKeyword] = useState('');
  const [qxSearch, setQxSearch] = useState('');
  const [qxLoading, setQxLoading] = useState(false);
  const [qxError, setQxError] = useState('');
  const qxReqRef = useRef(0);
  // dot-2411: panel cây cách dùng liên quan (medicineDosageTree).
  const [dosageRow, setDosageRow] = useState<Row | null>(null);
  const [dosageOptions, setDosageOptions] = useState<DosageOption[]>([]);
  const [dosageSelected, setDosageSelected] = useState<string[]>([]);
  const [dosageLoaded, setDosageLoaded] = useState(false);
  const [dosageLoading, setDosageLoading] = useState(false);
  const [dosageKeyword, setDosageKeyword] = useState('');
  const dosageReqRef = useRef(0);
  // dot-1950: seq race toàn cuc BaseCrudClient (load/openEdit/
  // empowerment chưa có như duty/auth/qx): đổi trang/từ khoa nhanh
  // phản hoi cham ghi đè kết qua mới; bấm Sửa A rồi B, A về muon
  // nạp form A trong khi editingId=B -> lưu ghi đè B bằng du liệu
  // A; uy quyền tương tự ghi nham thuoc. Chi yeu cầu mới nhất
  // được ghi state (kể cả error/loading), dong panel/hủy form
  // tang seq để kết qua muon không mở lai.
  const loadSeqRef = useRef(0);
  const formReqRef = useRef(0);
  const empReqRef = useRef(0);
  // dot-1950: chong double-submit/runAction/delete (nút không
  // disabled, bấm đôi tao trung/ghi đôi); emp/auth đã có loading.
  const writeBusyRef = useRef(false);
  // dot-2667 (review123 X-21): residual dot-2664 — 4 panel phụ
  // emp/qx/dosage/auth + form Thêm/Sửa đóng mất focus về BODY,
  // nút mở thiếu expanded/controls, panel div trần không
  // landmark/announcer. Mẫu APG disclosure (tiền lệ
  // dot-2655/2664): ghi id nút mở (tiền tố useId theo instance)
  // khi mở từ dòng/nút Thêm, Đóng/Hủy trả focus về nút mở sau
  // render, fallback nút Tìm kiếm luôn hiện khi dòng biến mất
  // do đổi trang/lọc (trang gán quyền không có nút Thêm mới).
  // Thao tác trong panel (Tìm/phân trang qx) không ghi đè opener;
  // lưu panel phụ giữ panel mở nên không trả focus.
  const panelOpenerRef = useRef<Record<string, string | null>>({});
  // dot-2772: dong đang xem Chi tiết — nút Sửa trong Details mở
  // Form riêng (openEdit 'edit' nạp lai GetFormJson như A400/A498
  // gốc), không flip panel Details thanh form tại cho.
  const detailsRowRef = useRef<Row | null>(null);
  function returnPanelFocus(kind: string) {
    const openerId = panelOpenerRef.current[kind];
    requestAnimationFrame(() => {
      const target =
        (openerId ? document.getElementById(openerId) : null) ??
        document.getElementById(`${datalistIdPrefix}-search-btn`);
      target?.focus();
    });
  }
  // review136 X-21: nút phân trang (chính + qx) và nút Tìm quyền
  // disabled lúc loading làm focus rơi BODY suốt chu kỳ tải, tải
  // xong không ai trả — ghi nút gốc + nút kề + panel khi bấm,
  // effect trả focus sau chu kỳ tải thật (mẫu Catalog
  // dot-2712/board dot-2740/RoleClient cùng vòng).
  const pageFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pageFocusArmedRef = useRef(false);
  const qxFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const qxFocusArmedRef = useRef(false);
  // dot-2746 (review136 X-21): tiêu pending chỉ sau chu kỳ
  // loading thật (armed khi thấy loading, tiêu khi tải xong) —
  // tải đầu/tìm kiếm/reload không cướp focus. Đích: nút gốc
  // enabled → nút kề enabled (trang biên) → panel lưới; chỉ khi
  // focus đã rơi BODY (đã Tab đi nơi khác thì không cướp).
  function consumePageFocus(
    pendingRef: typeof pageFocusRef,
    armedRef: typeof pageFocusArmedRef,
    isLoading: boolean,
  ) {
    if (!pendingRef.current) return;
    if (isLoading) {
      armedRef.current = true;
      return;
    }
    if (!armedRef.current) return;
    const target = pendingRef.current;
    pendingRef.current = null;
    armedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const sibling = document.getElementById(target.fallbackId) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else if (sibling && !sibling.disabled) sibling.focus();
      else document.getElementById(target.panelId)?.focus();
    }
  }
  useEffect(() => {
    consumePageFocus(pageFocusRef, pageFocusArmedRef, loading);
  }, [loading]);
  useEffect(() => {
    consumePageFocus(qxFocusRef, qxFocusArmedRef, qxLoading);
  }, [qxLoading]);
  function closeFormPanel() {
    ++formReqRef.current; // dot-1950: preload muon không mở lai form
    dutyReqRef.current += 1;
    setFieldError(null);
    setForm(null);
    setEditingId('');
    setFormMode('add');
    returnPanelFocus('form');
  }
  function closeEmpPanel() {
    ++empReqRef.current;
    setEmpLoading(false);
    setEmpRow(null);
    returnPanelFocus('emp');
  }
  function closeQxPanel() {
    qxReqRef.current += 1;
    setQxRow(null);
    setQxRows([]);
    setQxError('');
    setQxLoading(false);
    returnPanelFocus('qx');
  }
  function closeDosagePanel() {
    dosageReqRef.current += 1;
    setDosageLoading(false);
    setDosageRow(null);
    setDosageLoaded(false);
    returnPanelFocus('dosage');
  }
  function closeAuthPanel() {
    authReqRef.current += 1;
    setAuthLoading(false); // dot-1950: dong lúc đang tải không kẹt loading
    setAuthRow(null);
    setAuthLoaded(false);
    returnPanelFocus('auth');
  }
  const pageSize = 20;
  const idField = config.idField ?? 'Id';

  const load = useCallback(
    async (p: number, kw: string, s: Record<string, string>) => {
      const seq = ++loadSeqRef.current;
      setLoading(true);
      setError('');
      setTotal(null); // dot-2644: không giữ tổng của lọc/trang trước khi đang tải
      setServerTotalPages(null); // dot-2645: tổng trang cũ không dùng cho lọc/trang mới
      try {
        // dot-2645 (X-36): trang xin tải vượt trang cuối thật (xóa
        // dòng cuối trang cuối, dữ liệu thu hẹp, full-list/tree chỉ
        // 1 trang) thì tải lại trang cuối thay vì hiện trang rỗng
        // giả "trang 2/1"; mỗi vòng currentPage giảm nghiêm ngặt
        // nên vòng lặp luôn kết thúc.
        let currentPage = p;
        for (;;) {
          const params: Record<string, string> = { ...(config.fixedParams ?? {}) };
          if (!config.hideKeyword && kw.trim()) params.keyword = kw.trim();
          for (const [k, v] of Object.entries(s)) if (v.trim()) params[k] = v.trim();
          params.page = String(currentPage);
          params.rows = String(pageSize);
          const data = await bffGet(config.listAction, params);
          if (seq !== loadSeqRef.current) return;
          const norm = normalizeRows(data);
          const pages = gridTotalPages(data, norm.rows.length, norm.total, pageSize);
          const clamped = clampedGridPage(currentPage, pages);
          if (clamped !== currentPage) {
            currentPage = clamped;
            setPage(clamped);
            continue;
          }
          setSelectedIds([]);
          setRows(norm.rows);
          setTotal(norm.total);
          setServerTotalPages(pages);
          break;
        }
      } catch (e) {
        if (seq !== loadSeqRef.current) return;
        setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
        setRows([]);
        setTotal(null); // dot-2644: lỗi tải không phải Tổng 0 (502 vendor != rỗng)
        setServerTotalPages(null); // dot-2645: lỗi tải không giữ tổng trang cũ
      } finally {
        if (seq === loadSeqRef.current) setLoading(false);
      }
    },
    [config],
  );

  function applySearch() {
    setAppliedKeyword(keyword);
    setAppliedSearch(search);
    setPage(1);
    void load(1, keyword, search);
  }

  useEffect(() => {
    void load(1, '', search);
    // Chỉ tải lần đầu theo listAction; tìm kiếm/phân trang gọi load trực tiếp.
  }, [config.listAction]);

  // dot-1383 dictCode + dot-1627 optionsAction + dot-1714
  // suggestionsAction (không phụ thuộc field khác): nạp options live
  // một lần theo khai báo field.
  const liveFieldsKey = JSON.stringify(
    // dot-1872: searchFields select FK (vd sfdl lọc Hang muc phi
    // theo ChargeCategory_GetTreeSelectJson như toolbar gốc) nạp
    // live options cung đường fields; searchField tĩnh (zt) không
    // dict/optionsAction nên không vào đây, trang cu giữ nguyên.
    [...config.fields, ...(config.searchFields ?? []), ...(config.detailsExtraFields ?? [])]
      .filter((f) => (f.dictCode || f.optionsAction || f.suggestionsAction) && !f.optionsDependsOn)
      .map((f) => [
        f.name,
        f.dictCode ?? '',
        f.optionsAction ?? f.suggestionsAction ?? '',
        f.optionsParams ?? {},
        f.optionsValueField ?? '',
        f.optionsLabelField ?? '',
      ]),
  );
  const libraryScopeKey = config.libraryScope ? 'common' : '';
  useEffect(() => {
    const specs = JSON.parse(liveFieldsKey) as [
      string,
      string,
      string,
      Record<string, string>,
      string,
      string,
    ][];
    if (!specs.length) return;
    let cancelled = false;
    // dot-1714: nhiều field cùng action/param (5 field đơn vị cùng
    // SysMedicineUnit) dùng chung một request thay vì gọi lặp.
    const reqCache = new Map<string, ReturnType<typeof bffGet>>();
    for (const [name, code, action, params, valueField, labelField] of specs) {
      const cacheKey = JSON.stringify([code, action, params, valueField, labelField]);
      let req = reqCache.get(cacheKey);
      if (!req) {
        req = code
          ? bffGet('ItemsData_GetSelectJson', { code })
          : bffGet(action, {
              ...params,
              ...(libraryScopeKey ? { libraryScope: libraryScopeKey } : {}),
            });
        reqCache.set(cacheKey, req);
      }
      req
        .then((data) => {
          if (!cancelled)
            setDictOptions((prev) => ({
              ...prev,
              [name]: liveOptionsFromRows(data, valueField || 'id', labelField || 'text'),
            }));
        })
        .catch(() => {
          // Options lỗi: giữ options rỗng, select/cột hiện mã gốc (như grid
          // gốc khi top.clients.dataItems vắng), không chặn form/payload.
        });
    }
    return () => {
      cancelled = true;
    };
  }, [liveFieldsKey, libraryScopeKey]);

  // dot-1627: options phụ thuộc field cha trong form (bfCode theo
  // bqCode): form đóng/cha rỗng -> xóa options con; cha đổi -> nạp lại
  // đúng param gốc (bqCode) và cleanup hủy kết quả cũ về muộn.
  const dependsFieldsKey = JSON.stringify(
    config.fields
      .filter((f) => f.optionsAction && f.optionsDependsOn)
      .map((f) => [
        f.name,
        f.optionsAction ?? '',
        f.optionsDependsOn ?? '',
        form?.[f.optionsDependsOn ?? ''] ?? '',
        f.optionsDependsOnParam ?? '',
        f.optionsDependsOnSplit ?? '',
        f.optionsParams ?? {},
        f.optionsValueField ?? '',
        f.optionsLabelField ?? '',
      ]),
  );
  useEffect(() => {
    const specs = JSON.parse(dependsFieldsKey) as [
      string,
      string,
      string,
      string,
      string,
      string,
      Record<string, string>,
      string,
      string,
    ][];
    if (!specs.length) return;
    let cancelled = false;
    for (const [name, action, dependsOn, rawParentValue, dependsParam, dependsSplit, params, valueField, labelField] of specs) {
      // dot-1737: kssType2 gửi parentId=kssType1.split("|")[0] như gốc.
      const parentValue = dependsSplit
        ? (rawParentValue.split(dependsSplit)[0] ?? '')
        : rawParentValue;
      if (!parentValue) {
        setDictOptions((prev) => (prev[name]?.length ? { ...prev, [name]: [] } : prev));
        continue;
      }
      bffGet(action, {
        ...params,
        [dependsParam || dependsOn]: parentValue,
        ...(libraryScopeKey ? { libraryScope: libraryScopeKey } : {}),
      })
        .then((data) => {
          if (!cancelled)
            setDictOptions((prev) => ({
              ...prev,
              [name]: liveOptionsFromRows(data, valueField || 'id', labelField || 'text'),
            }));
        })
        .catch(() => {
          if (!cancelled) setDictOptions((prev) => ({ ...prev, [name]: [] }));
        });
    }
    return () => {
      cancelled = true;
    };
  }, [dependsFieldsKey, libraryScopeKey]);

  // dot-2043: tổng cột suy được để ghi chú khi cắt 8 cột đầu.
  const inferredKeys = useMemo(
    () => (config.fields.length ? [] : inferredColumnKeys(rows)),
    [rows, config.fields],
  );
  const columns = useMemo(() => {
    if (config.fields.length)
      return tableFields(config.fields).map((f) => ({
        key: f.name,
        label: f.label,
        numeric: f.type === 'number',
        dictCode: f.dictCode,
        liveOptions: !!(f.dictCode || f.optionsAction),
        options: f.options,
      }));
    return inferredKeys.slice(0, 8).map((k) => ({
      key: k,
      label: fieldLabel(k),
      numeric: false,
      dictCode: undefined as string | undefined,
      liveOptions: false,
      options: undefined as { value: string; label: string }[] | undefined,
    }));
  }, [inferredKeys, config.fields]);

  // dot-2645 (X-36): ưu tiên tổng trang response thật; fallback
  // ceil chỉ khi chưa có response (nhãn vẫn "chưa xác định" vì
  // total null, nút Trang sau khóa bởi loading/trang hiện tại).
  const totalPages = serverTotalPages ?? Math.max(1, Math.ceil((total ?? 0) / pageSize));

  // dot-2682 (review125 X-36): nhãn đếm trong aria-live cấp thêm
  // loading/error thật của lưới (crudCountLabel 3 trạng thái);
  // giữ nguyên lời gọi JSX/khóa aria-live dot-2542/2602/2644.
  const pagedCountLabel = (
    labelTotal: number | null,
    unit: string,
    labelPage: number,
    labelTotalPages: number | null,
  ): string =>
    crudCountLabel({
      loading,
      error,
      total: labelTotal,
      page: labelPage,
      totalPages: labelTotalPages,
      unit,
    });

  function loadDuties(staffId: string) {
    if (!config.staffDutyList) return;
    const req = ++dutyReqRef.current;
    setDutyLoaded(false);
    setDutyError('');
    setDutyOptions([]);
    setDutySelected([]);
    bffGet('Duty_GetDutyList', staffId ? { staffId } : {})
      .then((data) => {
        if (dutyReqRef.current !== req) return;
        const sel = dutySelectionFromRows(data);
        setDutyOptions(sel.options);
        setDutySelected(sel.selected);
        setDutyLoaded(true);
      })
      .catch(() => {
        if (dutyReqRef.current !== req) return;
        // Lỗi tải: dutyLoaded giữ false -> submit không gửi dutyList,
        // backend giữ nguyên vị trí cũ thay vì xóa hết.
        setDutyError('Không tải được danh sách vị trí — lưu sẽ giữ nguyên vị trí hiện tại.');
      });
  }

  // dot-2423: mở form mới/sửa là selector gốc nạp lại từ đầu —
  // hủy timer + vô hiệu request lookup của form trước và xóa gợi ý
  // cũ, tránh datalist form mới hiện kết quả keyword của bản ghi cũ.
  function clearLookupState() {
    for (const t of Object.values(lookupTimerRef.current)) clearTimeout(t);
    lookupTimerRef.current = {};
    for (const k of Object.keys(lookupReqRef.current)) lookupReqRef.current[k] += 1;
    setLookupPairs({});
    setLookupStatus({});
    setLookupHighlight({});
    setLookupOpenField('');
  }

  function openAdd() {
    panelOpenerRef.current.form = `${datalistIdPrefix}-add-btn`;
    ++formReqRef.current; // dot-1950: hủy preload Sửa đang chờ
    clearLookupState();
    const init: Record<string, string> = {};
    for (const f of formFields(config.fields)) init[f.name] = f.defaultValue ?? (f.name === 'zt' ? '1' : f.type === 'checkbox' ? '0' : '');
    setEditingId('');
    setFormMode('add');
    setEditingOrganizeId('');
    setForm(init);
    setInitialForm(init);
    setNotice('');
    setError('');
    setFieldError(null);
    loadDuties('');
  }

  async function openEdit(row: Row, openerId?: string, mode: 'edit' | 'details' = 'edit') {
    if (openerId) panelOpenerRef.current.form = openerId;
    if (mode === 'details') detailsRowRef.current = row;
    // dot-2772: Details -> Form riêng phải dong panel chi-doc
    // trước khi nạp lai, không để field Details thanh enabled
    // trong lúc cho GetFormJson (flash ghi được là pha chi-doc).
    if (mode === 'edit' && formMode === 'details') setForm(null);
    const req = ++formReqRef.current;
    clearLookupState();
    if (mode === 'edit' && config.editGateAllowEdit && allowEditBlocksEdit(row)) {
      // dot-1814: btn_edit gốc return sớm khi AllowEdit toggle-off
      // (im lặng); FE báo rõ lý do, không mở form/không preload.
      setError('Bản ghi này không cho phép sửa (Cho phép sửa: Không).');
      return;
    }
    const id = fmt(row[idField] ?? row.Id ?? row.id ?? '');
    setEditingId(id === '—' ? '' : id);
    setFormMode(mode);
    setNotice('');
    setError('');
    setFieldError(null);
    let src: Row = row;
    if (config.formAction && config.updateAction && (!id || id === '—')) {
      // dot-1329 chốt an toàn: không preload được thì không mở form sửa
      // trống (submit updateAction với mặc định sẽ ghi đè dữ liệu cũ).
      setForm(null);
      setEditingId('');
      setFormMode('add');
      setError('Không xác định được bản ghi để sửa. Vui lòng tải lại danh sách rồi thử lại.');
      return;
    }
    if (mode === 'details' && config.formAction && (!id || id === '—')) {
      // dot-2856 (A442): không xác định được dong thì không mở
      // Details từ du liệu lưới (thiếu field chi-co-o-Details).
      setForm(null);
      setEditingId('');
      setFormMode('add');
      setError('Không tải được chi tiết bản ghi. Vui lòng tải lại danh sách rồi thử lại.');
      return;
    }
    if (config.formAction && id && id !== '—') {
      try {
        const params: Record<string, string> = config.formActionParams
          ? Object.fromEntries(
              Object.entries(config.formActionParams).map(([param, srcField]) => [
                param,
                identityText(row[srcField]), // dot-2053: param preload không '[object Object]'
              ]),
            )
          : { keyValue: id };
        const data = await bffGet(config.formAction, { ...params, ...libraryScopePayload(config) });
        if (formReqRef.current !== req) return;
        if (mode === 'details') {
          // dot-2856 (A442): Details chi mở từ record GetFormJson
          // Id khớp dong; null/Id lệch là fail-closed, không hiện
          // chi tiết bản ghi khác/thiếu OrganizeId+audit từ lưới.
          const picked = detailsPreloadSource(data, idField, id);
          if (!picked) {
            setForm(null);
            setEditingId('');
            setFormMode('add');
            setError('Không tải được chi tiết bản ghi. Vui lòng thử lại.');
            return;
          }
          src = picked;
        } else if (config.updateAction) {
          const picked = pickFormSource(data);
          if (!picked) {
            setForm(null);
            setEditingId('');
            setFormMode('add');
            setError('Không tải được dữ liệu gốc của bản ghi để sửa. Vui lòng thử lại, biểu mẫu chưa được mở để tránh ghi đè dữ liệu cũ.');
            return;
          }
          src = picked;
        } else if (data && typeof data === 'object' && !Array.isArray(data)) {
          src = data as Row;
        }
      } catch (e) {
        if (formReqRef.current !== req) return;
        if (mode === 'details') {
          // dot-2856 (A442): lỗi nạp Details không mở panel tự
          // dong lưới; Form sửa giữ fallback cu phía dưới.
          setForm(null);
          setEditingId('');
          setFormMode('add');
          setError(
            `Không tải được chi tiết bản ghi. ${friendlyErrorMessage(e, 'Vui lòng thử lại.')}`,
          );
          return;
        }
        if (config.updateAction) {
          setForm(null);
          setEditingId('');
          setFormMode('add');
          setError(friendlyErrorMessage(e, 'Không tải được dữ liệu gốc của bản ghi để sửa. Vui lòng thử lại, biểu mẫu chưa được mở để tránh ghi đè dữ liệu cũ.'));
          return;
        }
        setError(friendlyErrorMessage(e, 'Không tải được bản ghi để sửa'));
      }
    }
    // dot-2629 A211: orgId gốc = data.OrganizeId của GetFormJson
    // (fallback dòng lưới), chỉ scalar chuỗi/số thật.
    setEditingOrganizeId(
      config.staffSignaturePreview
        ? identityText(src.OrganizeId ?? row.OrganizeId)
        : '',
    );
    const init: Record<string, string> = {};
    // dot-2772: nạp ca field chi-co-o-Details (audit hideInForm)
    // vào form state để panel Chi tiết hiện dung gốc; payload ghi
    // van chi formFields (submitForm) nên không lot audit vào ghi.
    const preloadFields = [
      ...formFields(config.fields),
      ...detailsFieldsOf(
        config.fields,
        config.detailsFields,
        config.detailsExtraFields,
      ).filter(
        (f) =>
          f.hideInForm ||
          (config.detailsExtraFields ?? []).some((x) => x.name === f.name),
      ),
    ];
    for (const f of preloadFields) {
      // dot-1726: field điều kiện preload từ rel_value dung loại.
      if (f.preloadFrom && !f.createOnly) {
        init[f.name] = conditionalPreloadValue(f, src);
        continue;
      }
      // createOnly (mật khẩu) không bao giờ nạp từ bản ghi khi sửa.
      const v = f.createOnly ? null : src[f.name];
      // dot-2052: giá trị nạp object/mảng/không hữu hạn coi như
      // thiếu (mặc định/rỗng/zt '1') thay '[object Object]' lưu đè;
      // chuỗi text giữ nguyên văn, select trim (dot-1932), bool
      // 'true'/'false' checkbox giữ.
      init[f.name] =
        v == null || (typeof v !== 'string' && typeof v !== 'boolean' && !(typeof v === 'number' && Number.isFinite(v)))
          ? (f.defaultValue ?? (f.name === 'zt' ? '1' : ''))
          : f.type === 'date'
            ? dateInputValue(v)
            : f.type === 'number'
              ? // dot-2544: preload giá/số lượng hiện 1234,56 vi-VN;
                // rác giữ nguyên để guard chặn, submit Number như cũ.
                formatViDecimalInput(v)
              : f.type === 'select'
                ? String(v).trim()
                : String(v);
    }
    // dot-1737: preload tab kháng sinh theo kssId như gốc
    // GetKssById; lỗi nạp thì để trong (kssType1 required chặn lưu
    // khi isKss=1, không ghi đè du liệu cu) và bao lỗi.
    if (config.medicineAntibiotic && preloadScalar(src.kssId)) {
      init.kssId = preloadScalar(src.kssId) as string;
      try {
        const kss = await bffGet('SysMedicine_GetKssById', { Id: init.kssId });
        if (formReqRef.current !== req) return;
        if (kss && typeof kss === 'object' && !Array.isArray(kss)) {
          Object.assign(init, antibioticFormFromKss(kss as Row));
        }
      } catch (e) {
        if (formReqRef.current !== req) return;
        setError(friendlyErrorMessage(e, 'Không tải được thông tin kháng sinh của thuốc'));
      }
    }
    if (formReqRef.current !== req) return;
    setForm(init);
    setInitialForm(init);
    loadDuties(id === '—' ? '' : id);
  }

  // dot-2397: floating selector gốc minlength 2 — gõ đủ 2 ký tự
  // mới gọi BindSelect với keyword đang gõ (org theo phiên BFF như
  // OrganizeId form gốc); không chặn gõ tay tên+mã như form gốc.
  // dot-2423: xóa dưới 2 ký tự phải hủy timer + vô hiệu request
  // đang bay (trước chỉ xóa pairs, kết quả keyword đã xóa về muộn
  // hồi sinh gợi ý cũ); lỗi tải xóa gợi ý của field thay vì trình
  // gợi ý keyword trước như kết quả hiện tại (fail-closed).
  function onLookupChange(f: BaseField, value: string) {
    const targetField = f.lookupTargetField;
    if (!f.lookupAction || !targetField) return;
    setForm((prev) =>
      prev
        ? applyLookupSelection(prev, f.name, targetField, lookupPairs[f.name] ?? [], value)
        : prev,
    );
    setLookupOpenField(f.name);
    setLookupHighlight((prev) => ({ ...prev, [f.name]: -1 }));
    if (value.trim().length < 2) {
      clearTimeout(lookupTimerRef.current[f.name]);
      lookupReqRef.current[f.name] = (lookupReqRef.current[f.name] ?? 0) + 1;
      setLookupPairs((prev) => (prev[f.name]?.length ? { ...prev, [f.name]: [] } : prev));
      setLookupStatus((prev) => ({ ...prev, [f.name]: 'idle' }));
      return;
    }
    // dot-2638 (A183): hiện đang tải ngay, lỗi/0 dòng tường minh
    // qua aria-live thay vì nuốt lặng như datalist cũ.
    setLookupStatus((prev) => ({ ...prev, [f.name]: 'loading' }));
    clearTimeout(lookupTimerRef.current[f.name]);
    const req = (lookupReqRef.current[f.name] = (lookupReqRef.current[f.name] ?? 0) + 1);
    lookupTimerRef.current[f.name] = setTimeout(() => {
      bffGet(f.lookupAction as string, { keyword: value.trim() })
        .then((data) => {
          if (lookupReqRef.current[f.name] !== req) return;
          const pairs = lookupPairsFromRows(
            data,
            f.lookupNameField ?? 'Name',
            f.lookupCodeField ?? 'Code',
            f.lookupExtraFields ?? [],
          );
          setLookupPairs((prev) => ({ ...prev, [f.name]: pairs }));
          setLookupStatus((prev) => ({
            ...prev,
            [f.name]: pairs.length ? 'ready' : 'empty',
          }));
        })
        .catch(() => {
          if (lookupReqRef.current[f.name] !== req) return;
          setLookupPairs((prev) => ({ ...prev, [f.name]: [] }));
          setLookupStatus((prev) => ({ ...prev, [f.name]: 'error' }));
        });
    }, 300);
  }

  // dot-2638 (A183): chọn 1 dòng listbox (chạm/chuột/Enter) điền
  // tên thuần + mã đúng dòng rồi đóng list; hủy request đang bay
  // để gợi ý keyword cũ không mở lại sau khi đã chọn.
  function selectLookupPair(f: BaseField, pair: LookupPair) {
    const targetField = f.lookupTargetField;
    if (!targetField) return;
    clearTimeout(lookupTimerRef.current[f.name]);
    lookupReqRef.current[f.name] = (lookupReqRef.current[f.name] ?? 0) + 1;
    setForm((prev) =>
      prev ? applyLookupSelection(prev, f.name, targetField, [pair], pair.value) : prev,
    );
    setLookupPairs((prev) => ({ ...prev, [f.name]: [] }));
    setLookupStatus((prev) => ({ ...prev, [f.name]: 'idle' }));
    setLookupHighlight((prev) => ({ ...prev, [f.name]: -1 }));
    setLookupOpenField('');
  }

  // dot-2614: bao lỗi validate ca banner lẫn cạnh o, focus thang
  // vào o sai đầu tiên (validate dung o lỗi đầu tiên) để người dung
  // bàn phim/screen reader không phải tự tìm o lỗi.
  function failField(name: string, message: string) {
    setError(message);
    setFieldError({ name, message });
    requestAnimationFrame(() => {
      document.getElementById(`${datalistIdPrefix}-field-${name}`)?.focus();
    });
  }

  function clearFieldError(name: string) {
    if (fieldError?.name === name) {
      setFieldError(null);
      setError('');
    }
  }

  async function submitForm() {
    if (!config.submitAction || !form || formMode === 'details' || writeBusyRef.current) return;
    setNotice('');
    setError('');
    setFieldError(null);
    const entity: Record<string, unknown> = {};
    const nested: Record<string, Record<string, unknown>> = {};
    const topLevel: Record<string, unknown> = {};
    let hasValue = false;
    for (const f of formFields(config.fields)) {
      if (f.createOnly && editingId) continue;
      // dot-1726: div an theo loại không validate/không gửi như gốc
      // chi suy rel_value từ div đang hiện.
      if (!fieldVisibleInForm(f, form)) continue;
      // Mật khẩu không trim (khoảng trắng có thể là một phần mật khẩu).
      const v = f.type === 'password' ? (form[f.name] ?? '') : (form[f.name] ?? '').trim();
      if (f.required && v.trim() === '') {
        failField(f.name, `Vui lòng nhập ${f.label}`);
        return;
      }
      // dot-2095: guard theo spec backend (int32/decimal/precision,
      // xem baseNumberFieldErrorKind) thay finite>=0 trần.
      if (f.type === 'number' && v !== '') {
        const kind = baseNumberFieldErrorKind(f.step, v);
        if (kind) {
          failField(f.name,
            kind === 'integer' ? `Trường ${f.label} phải là số nguyên`
            : kind === 'int32' ? `Trường ${f.label} vượt giới hạn số nguyên (tối đa 2147483647)`
            : kind === 'decimal-max' ? `Trường ${f.label} vượt giới hạn số thập phân (tối đa 79228162514264337593543950335)`
            : kind === 'precision' ? `Trường ${f.label} có quá nhiều chữ số thập phân, hệ thống không giữ đúng giá trị đã nhập`
            : `Trường ${f.label} phải là số không âm`,
          );
          return;
        }
      }
      // dot-2539: state date hỏng (preload lạ/sửa tay) không gửi
      // backend đoán; input date hợp lệ luôn yyyy-MM-dd thật.
      if (f.type === 'date' && v !== '' && dateInputValue(v) !== v) {
        failField(f.name, `Trường ${f.label} chưa đúng định dạng ngày (dd/MM/yyyy)`);
        return;
      }
      // dot-455: email rỗng vẫn được (gốc không bắt buộc); email cũ chưa
      // sửa giữ nguyên payload như trước, chỉ chặn giá trị mới sai định dạng.
      if (f.type === 'email' && v !== '' && v !== (initialForm[f.name] ?? '').trim() && !EMAIL_RE.test(v)) {
        failField(f.name, `Trường ${f.label} chưa đúng định dạng email`);
        return;
      }
      // dot-1737: subfield tab kháng sinh không vào entity thuoc,
      // ghi riêng qua SubmitKssForm trước khi lưu thuoc như SaveKss.
      const submitted = fieldSubmitValue(f, v);
      if (submitted.include && !f.submitExclude) {
        const value = submitted.value;
        if (f.submitAs) {
          const [outer, inner] = f.submitAs.split('.');
          if (outer && inner) (nested[outer] ??= {})[inner] = value;
        } else if (f.submitTopLevel) {
          topLevel[f.name] = value;
        } else {
          entity[f.submitAsEntity ?? f.name] = value;
          // dot-1726: rel_lxywcode/rel_lxywdesc suy theo loại như gốc.
          if (f.submitDerived) Object.assign(entity, f.submitDerived);
        }
        if (v !== '' && f.name !== 'zt' && f.type !== 'password' && !f.submitTopLevel) hasValue = true;
      }
    }
    if (!hasValue && !editingId) {
      setError('Vui lòng nhập ít nhất một trường trước khi lưu');
      return;
    }
    if (editingId) entity[idField] = editingId;
    const action = editingId ? (config.updateAction ?? config.submitAction) : config.submitAction;
    if (!action) return;
    // dot-1737: validate khoảng + SaveKss trước như submitForm gốc.
    if (config.medicineAntibiotic) {
      const rangeError = antibioticRangeError(form);
      if (rangeError) {
        setError(rangeError);
        return;
      }
    }
    writeBusyRef.current = true;
    try {
      if (config.medicineAntibiotic) {
        if ((form.isKss ?? '').trim() === '1') {
          const kssData = await bffPost('SysMedicine_SubmitKssForm', {
            entity: antibioticKssEntity(form),
          });
          const kssId = antibioticAckId(kssData);
          if (!kssId) throw new Error('Lưu kháng sinh thất bại');
          entity.kssId = kssId;
        } else {
          entity.kssId = '';
        }
      }
      const dutyList = config.staffDutyList
        ? dutyListSubmitValue(dutyLoaded, dutySelected)
        : undefined;
      const data = await bffPost(action, {
        ...(editingId ? { keyValue: editingId } : {}),
        ...(config.flatSubmit ? entity : {}),
        ...nested,
        ...topLevel,
        ...(dutyList !== undefined ? { dutyList } : {}),
        ...libraryScopePayload(config),
        entity,
      });
      setNotice(ackMessage(data));
      // dot-2667: lưu đóng form — chỉ trả focus về nút mở khi
      // focus đang trong panel sắp unmount, không cướp focus
      // của thao tác khác (tiền lệ Report dot-2664).
      const focusInForm = document
        .getElementById(`${datalistIdPrefix}-form-panel`)
        ?.contains(document.activeElement);
      setForm(null);
      setEditingId('');
      setFormMode('add');
      await load(page, appliedKeyword, appliedSearch);
      if (focusInForm) returnPanelFocus('form');
    } catch (e) {
      // Không giữ mật khẩu trong state sau khi lưu lỗi.
      setForm((prev) => {
        if (!prev) return prev;
        const next = { ...prev };
        for (const f of formFields(config.fields)) if (f.type === 'password') next[f.name] = '';
        return next;
      });
      setError(friendlyErrorMessage(e, 'Lưu thất bại'));
    } finally {
      writeBusyRef.current = false;
    }
  }

  async function runAction(a: BaseRowAction, row?: Row) {
    if (writeBusyRef.current) return;
    // dot-1494: nút ẩn theo showWhen thì không POST dù gọi thẳng.
    if (row && !rowActionVisible(a, row)) return;
    // dot-1470: kiểm chọn trước confirm như btn_Sync1 gốc; chưa chọn thì
    // không POST (backend cũng Fail "Vui lòng chọn mục cần đồng bộ").
    const multi = multiSelectPayload(a, selectedIds);
    if (multi === null) {
      setNotice('');
      setError(
        selectedIdList(selectedIds).length > 500
          ? 'Mỗi lần chỉ đồng bộ tối đa 500 mục.'
          : 'Vui lòng chọn ít nhất một bản ghi',
      );
      return;
    }
    if (a.confirm && !window.confirm(a.confirm)) return;
    const payload: Record<string, unknown> = { ...multi };
    for (const [param, src] of Object.entries(a.params ?? {})) {
      payload[param] = src.startsWith('=') ? src.slice(1) : row ? fmt(row[src] ?? '') : '';
    }
    if (a.promptField) {
      const v = window.prompt(a.promptField.label, '');
      if (v == null) return;
      // dot-380: ô hộp thoại có luật rõ (trạng thái 1/0, mã bắt buộc) phải
      // chặn trống/giá trị sai tiếng Việt trước POST; ô không khai luật giữ
      // nguyên (có thể là xóa/gán rỗng theo nghiệp vụ).
      const value = v.trim();
      if (a.promptField.allowedValues && !a.promptField.allowedValues.includes(value)) {
        setNotice('');
        setError(`Vui lòng nhập đúng ${a.promptField.label}`);
        return;
      }
      if (a.promptField.required && !value) {
        setNotice('');
        setError(`Vui lòng nhập ${a.promptField.label}`);
        return;
      }
      payload[a.promptField.name] = a.promptField.allowedValues || a.promptField.required ? value : v;
    }
    setNotice('');
    setError('');
    writeBusyRef.current = true;
    try {
      const data = await bffPost(a.action, payload);
      setNotice(ackMessage(data));
      await load(page, appliedKeyword, appliedSearch);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Thao tác thất bại'));
    } finally {
      writeBusyRef.current = false;
    }
  }

  async function deleteRow(row: Row) {
    if (!config.deleteAction || writeBusyRef.current) return;
    const id = fmt(row[idField] ?? row.Id ?? row.id ?? '');
    // dot-2053: id thiếu/rác ('—') không POST xóa keyValue '—'.
    if (!id || id === '—') {
      setError('Không xác định được bản ghi để xóa. Vui lòng tải lại danh sách rồi thử lại.');
      return;
    }
    if (!window.confirm(`Xóa bản ghi ${id}? Thao tác này ghi thật vào hệ thống.`)) return;
    setNotice('');
    setError('');
    writeBusyRef.current = true;
    try {
      const data = await bffPost(config.deleteAction, { keyValue: id, entity: { [idField]: id } });
      setNotice(ackMessage(data));
      await load(page, appliedKeyword, appliedSearch);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Xóa thất bại'));
    } finally {
      writeBusyRef.current = false;
    }
  }

  async function openEmpowerment(row: Row, openerId?: string) {
    if (openerId) panelOpenerRef.current.emp = openerId;
    // dot-2053: ypId thiếu/rác không fetch ủy quyền của thuốc '—'.
    if (!identityText(row[idField])) {
      setError('Không xác định được thuốc để ủy quyền khoa dược. Vui lòng tải lại danh sách rồi thử lại.');
      return;
    }
    const req = ++empReqRef.current;
    setNotice('');
    setError('');
    setEmpLoading(true);
    try {
      const [all, current] = await Promise.all([
        bffGet('SysMedicine_GetAllYfbm', {}),
        bffGet('SysMedicine_GetEmpowermentPharmacyDepartment', { ypId: fmt(row[idField] ?? '') }),
      ]);
      if (empReqRef.current !== req) return;
      const emp = empowermentFromRows(all, current);
      setEmpDepts(emp.depts);
      setEmpSelected(emp.selected);
      setEmpRow(row);
    } catch (e) {
      if (empReqRef.current !== req) return;
      setError(friendlyErrorMessage(e, 'Không tải được ủy quyền khoa dược'));
    } finally {
      if (empReqRef.current === req) setEmpLoading(false);
    }
  }

  async function saveEmpowerment() {
    if (!empRow || empLoading) return;
    const row = empRow;
    if (empSelected.length === 0) {
      setError('Vui lòng chọn ít nhất một khoa dược được ủy quyền');
      return;
    }
    // dot-1962 fix-forward verify dot-1950: seq sau validate +
    // writeBusyRef chung chong ghi cheo panel với submit/action.
    if (writeBusyRef.current) return;
    const req = ++empReqRef.current;
    setNotice('');
    setError('');
    setEmpLoading(true);
    writeBusyRef.current = true;
    try {
      const data = await bffPost('SysMedicine_SubmitEmpowermentPharmacyDepartment', {
        keyValue: fmt(row[idField] ?? ''),
        ypCode: fmt(row.ypCode ?? ''),
        p: empSelected,
      });
      if (empReqRef.current !== req) return;
      setNotice(ackMessage(data));
      const current = await bffGet('SysMedicine_GetEmpowermentPharmacyDepartment', {
        ypId: fmt(row[idField] ?? ''),
      });
      if (empReqRef.current !== req) return;
      setEmpSelected(empowermentFromRows([], current).selected);
    } catch (e) {
      if (empReqRef.current !== req) return;
      setError(friendlyErrorMessage(e, 'Lưu ủy quyền khoa dược thất bại'));
    } finally {
      writeBusyRef.current = false;
      if (empReqRef.current === req) setEmpLoading(false);
    }
  }

  async function loadAuthorityGrid(row: Row, page: number, keyword: string) {
    const gh = identityText(row.gh); // dot-2053
    if (!gh) {
      // Thiếu gh thì không gọi GetGridQx: backend lọc b.gh=@gh rỗng
      // se tra [] và UI se bao "chưa gán quyền" gia cho nhân viên
      // không xác định được (gốc chi tải Qx khi chọn dong có gh).
      setError('Vui lòng chọn nhân viên có mã nhân viên để xem quyền đã gán');
      return;
    }
    const params = authorityGridParams(gh, keyword, page);
    const req = ++qxReqRef.current;
    setQxRow(row);
    setQxPage(Number(params.page));
    setQxSearch(params.keyword);
    setQxLoading(true);
    setQxError('');
    // dot-2666 (review123 X-36): xóa rows cũ khi tải lại để nhãn
    // pager không hiện số quyền của nhân viên/trang trước suốt
    // lúc tải (bảng đã có nhánh loading riêng).
    setQxRows([]);
    try {
      const data = await bffGet('SysMedicineAuthorityRelation_GetGridQx', params);
      if (qxReqRef.current !== req) return;
      setQxRows(authorityGridRowsFromRows(data));
    } catch (e) {
      if (qxReqRef.current !== req) return;
      setQxRows([]);
      setQxError(friendlyErrorMessage(e, 'Không tải được quyền đã gán'));
    } finally {
      if (qxReqRef.current === req) setQxLoading(false);
    }
  }

  function openAuthorityGrid(row: Row, openerId?: string) {
    if (openerId) panelOpenerRef.current.qx = openerId;
    setNotice('');
    setError('');
    setQxKeyword('');
    void loadAuthorityGrid(row, 1, '');
  }

  async function openAuthorityAssignment(row: Row, openerId?: string) {
    if (openerId) panelOpenerRef.current.auth = openerId;
    const gh = identityText(row.gh); // dot-2053
    setNotice('');
    if (!gh) {
      // Gốc btn_edit chặn khi chưa chọn bản ghi; thiếu gh thì không gọi
      // GetAuthorityList (backend tra cây không checkstate, lưu se ghi sai).
      setError('Vui lòng chọn nhân viên có mã nhân viên để gán quyền');
      return;
    }
    setError('');
    const req = ++authReqRef.current;
    setAuthLoading(true);
    setAuthLoaded(false);
    setAuthKeyword('');
    try {
      const data = await bffGet('SysMedicineAuthorityRelation_GetAuthorityList', { gh });
      if (authReqRef.current !== req) return;
      const tree = authorityTreeFromRows(data);
      setAuthGroups(tree.groups);
      setAuthSelected(tree.selected);
      setAuthRow(row);
      setAuthLoaded(true);
    } catch (e) {
      if (authReqRef.current !== req) return;
      setAuthRow(null);
      setError(friendlyErrorMessage(e, 'Không tải được danh sách quyền ủy quyền'));
    } finally {
      if (authReqRef.current === req) setAuthLoading(false);
    }
  }

  async function saveAuthorityAssignment() {
    if (!authRow || !authLoaded) return;
    const gh = identityText(authRow.gh); // dot-2053
    if (!gh) {
      setError('Vui lòng chọn nhân viên có mã nhân viên để gán quyền');
      return;
    }
    if (
      authSelected.length === 0 &&
      !window.confirm('Chưa chọn quyền nào — lưu sẽ xóa hết ủy quyền thuốc của nhân viên này. Tiếp tục?')
    ) {
      return;
    }
    setNotice('');
    setError('');
    // dot-1950: mở gán quyền nhân viên khác trong lúc lưu thì
    // reload cây cu không được ghi đè authGroups/authSelected
    // của nhân viên mới (lưu tiếp se gửi csv cây cu cho gh mới).
    // dot-1962 fix-forward verify dot-1950: writeBusyRef chung.
    if (writeBusyRef.current) return;
    const req = ++authReqRef.current;
    setAuthLoading(true);
    writeBusyRef.current = true;
    try {
      const data = await bffPost('SysMedicineAuthorityRelation_UpdateAuthority', {
        gh,
        AuthorityList: authorityListCsv(authGroups, authSelected),
      });
      if (authReqRef.current !== req) return;
      setNotice(ackMessage(data));
      // Tải lai cây để dấu tich khớp du liệu vua ghi (gốc reloadGrid Qx).
      const fresh = await bffGet('SysMedicineAuthorityRelation_GetAuthorityList', { gh });
      if (authReqRef.current !== req) return;
      const tree = authorityTreeFromRows(fresh);
      setAuthGroups(tree.groups);
      setAuthSelected(tree.selected);
      setAuthLoaded(true);
      // dot-1520: lưới Qx đang mở cho cung nhân viên thì tải lai dung
      // trang/lọc đang xem (gốc reloadGrid Qx sau khi dong Form);
      // lỗi tải Qx hiện trong panel Qx, không che thông bao lưu thanh công.
      if (qxRow && identityText(qxRow.gh) === gh) { // dot-2053
        await loadAuthorityGrid(qxRow, qxPage, qxSearch);
      }
    } catch (e) {
      if (authReqRef.current !== req) return;
      setError(friendlyErrorMessage(e, 'Lưu gán quyền thất bại'));
    } finally {
      writeBusyRef.current = false;
      if (authReqRef.current === req) setAuthLoading(false);
    }
  }

  async function openDosageTree(row: Row, openerId?: string) {
    if (openerId) panelOpenerRef.current.dosage = openerId;
    setNotice('');
    let params: { jxCode: string };
    try {
      params = dosageTreeParams(identityText(row.jxCode));
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Vui lòng chọn dạng bào chế có mã dạng bào chế'));
      return;
    }
    setError('');
    const req = ++dosageReqRef.current;
    setDosageLoading(true);
    setDosageLoaded(false);
    setDosageKeyword('');
    try {
      const data = await bffGet('SysMedicineFormulation_GetDosageTree', params);
      if (dosageReqRef.current !== req) return;
      const tree = dosageTreeFromRows(data);
      setDosageOptions(tree.options);
      setDosageSelected(tree.selected);
      setDosageRow(row);
      setDosageLoaded(true);
    } catch (e) {
      if (dosageReqRef.current !== req) return;
      setDosageRow(null);
      setError(friendlyErrorMessage(e, 'Không tải được cây cách dùng liên quan'));
    } finally {
      if (dosageReqRef.current === req) setDosageLoading(false);
    }
  }

  async function saveDosageTree() {
    if (!dosageRow || !dosageLoaded || writeBusyRef.current) return;
    let params: { jxCode: string };
    try {
      params = dosageTreeParams(identityText(dosageRow.jxCode));
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Vui lòng chọn dạng bào chế có mã dạng bào chế'));
      return;
    }
    if (
      dosageSelected.length === 0 &&
      !window.confirm('Chưa chọn cách dùng nào — lưu sẽ xóa hết cách dùng liên quan của dạng bào chế này. Tiếp tục?')
    ) {
      return;
    }
    setNotice('');
    setError('');
    const req = ++dosageReqRef.current;
    setDosageLoading(true);
    writeBusyRef.current = true;
    try {
      const data = await bffPost('SysMedicineFormulation_SubmitUsage', {
        jxCode: params.jxCode,
        yfCode: dosageUsageCsv(dosageOptions, dosageSelected),
      });
      if (dosageReqRef.current !== req) return;
      setNotice(ackMessage(data));
      const fresh = await bffGet('SysMedicineFormulation_GetDosageTree', params);
      if (dosageReqRef.current !== req) return;
      const tree = dosageTreeFromRows(fresh);
      setDosageOptions(tree.options);
      setDosageSelected(tree.selected);
      setDosageLoaded(true);
    } catch (e) {
      if (dosageReqRef.current !== req) return;
      setError(friendlyErrorMessage(e, 'Lưu cách dùng liên quan thất bại'));
    } finally {
      writeBusyRef.current = false;
      if (dosageReqRef.current === req) setDosageLoading(false);
    }
  }

  const hasRowButtons = Boolean(config.detailsReadonly || (config.submitAction && !config.hideEdit) || config.deleteAction || config.rowActions?.length || config.pharmacyEmpowerment || config.medicineAuthorityAssignment || config.medicineDosageTree);
  const hasMultiSelect = Boolean((config.toolbarActions ?? []).some((a) => a.selectedIdsParam));
  const pageIds = rows
    // dot-1950: id đệm trắng vào selectedIds đệm, lệch id đã trim nơi khác.
    .map((r) => identityText(r[idField])) // dot-2053
    .filter((id) => selectedIdList([id]).length === 1);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  return (
    <section aria-label={config.title} className="bh-crud3292 mt-4 min-w-0 max-w-full rounded-3xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 p-3 shadow-[0_16px_44px_-20px_rgba(15,23,42,0.25)] sm:p-6">
      <style>{premiumCrudCss}</style>
      <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{config.title}</h2>
      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">{config.description}</p>
      {config.note ? (
        <p className="mt-3 rounded-xl border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900 shadow-sm">
          {config.note}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 rounded-xl border border-red-200 border-l-4 border-l-red-500 bg-red-50 px-4 py-3 text-sm font-medium leading-relaxed text-red-800 shadow-sm">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="mt-3 rounded-xl border border-[#B9D6E6] border-l-4 border-l-[#0A5C8C] bg-[#F4F9FC] px-4 py-3 text-sm font-medium leading-relaxed text-[#073B5C] shadow-sm">
          {notice}
        </p>
      ) : null}
      {/* dot-2667: announcer thường trực báo panel hiện bên dưới
          bảng (WCAG 4.1.3); panel nạp async nên nút bấm xong
          không tự biết panel đã mở ở đâu. */}
      <p role="status" className="sr-only">
        {[
          form
            ? `Đang mở biểu mẫu ${formMode === 'details' ? `chi tiết chỉ-đọc bản ghi ${editingId}` : editingId ? `sửa bản ghi ${editingId}` : 'thêm mới'} bên dưới.`
            : '',
          empRow
            ? `Đang mở panel ủy quyền khoa dược cho ${fmt(empRow.ypCode ?? '')} ${fmt(empRow.ypmc ?? '')} bên dưới.`
            : '',
          qxRow
            ? `Đang mở panel quyền đã gán của ${fmt(qxRow.Name ?? '')} (${fmt(qxRow.gh ?? '')}) bên dưới.`
            : '',
          dosageRow
            ? `Đang mở panel cách dùng liên quan của ${fmt(dosageRow.jxmc ?? '')} (${fmt(dosageRow.jxCode ?? '')}) bên dưới.`
            : '',
          authRow
            ? `Đang mở panel gán quyền cho ${fmt(authRow.Name ?? '')} (${fmt(authRow.gh ?? '')}) bên dưới.`
            : '',
        ]
          .filter(Boolean)
          .join(' ')}
      </p>

      <div className="bh-toolbar mt-4 flex flex-wrap items-end gap-3">
        {!config.hideKeyword ? (
          <label className={`bh-field flex min-w-0 flex-1 basis-48 flex-col gap-2 ${labelCls}`}>
            Từ khóa
            <input
              className={inputCls}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') applySearch(); }}
              placeholder={config.keywordPlaceholder ?? 'Tìm theo mã / tên'}
            />
          </label>
        ) : null}
        {(config.searchFields ?? []).map((f) => (
          <label key={f.name} className={`bh-field flex min-w-0 flex-1 basis-40 flex-col gap-2 ${labelCls}`}>
            {f.label}
            {f.type === 'select' ? (
              <select
                className={inputCls}
                value={search[f.name] ?? ''}
                onChange={(e) => {
                  const next = { ...search, [f.name]: e.target.value };
                  setSearch(next);
                  // dot-1962: select ap ngay nhưng không kéo theo
                  // draft keyword/text chưa bấm Tìm.
                  const nextApplied = { ...appliedSearch, [f.name]: e.target.value };
                  setAppliedSearch(nextApplied);
                  setPage(1);
                  void load(1, appliedKeyword, nextApplied);
                }}
              >
                {[
                  ...(f.options ?? []),
                  // dot-1872: options live của searchField FK sau
                  // option tĩnh gốc ('' ==Vui long chọn==), bo trung
                  // value tĩnh để không trung key.
                  ...(dictOptions[f.name] ?? []).filter(
                    (o) => !(f.options ?? []).some((s) => s.value === o.value),
                  ),
                ].map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : (
              <input
                className={inputCls}
                value={search[f.name] ?? ''}
                onChange={(e) => setSearch({ ...search, [f.name]: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') applySearch(); }}
                placeholder={f.placeholder ?? f.label}
              />
            )}
          </label>
        ))}
        <button
          type="button"
          id={`${datalistIdPrefix}-search-btn`}
          className={btnCls}
          onClick={applySearch}
        >
          Tìm kiếm
        </button>
        {config.submitAction ? (
          <button
            type="button"
            id={`${datalistIdPrefix}-add-btn`}
            className={btnAddCls}
            aria-expanded={form !== null && !editingId}
            aria-controls={form !== null && !editingId ? `${datalistIdPrefix}-form-panel` : undefined}
            onClick={openAdd}
          >
            Thêm mới
          </button>
        ) : null}
        {(config.toolbarActions ?? []).map((a) => (
          <button key={a.action + a.label} type="button" className={btnGhostCls} onClick={() => void runAction(a)}>
            {a.selectedIdsParam ? `${a.label} (${selectedIds.length})` : a.label}
          </button>
        ))}
      </div>

      <div id={`${datalistIdPrefix}-grid-panel`} className="bh-table-wrap mt-4 max-w-full overflow-auto rounded-2xl border border-slate-200 bg-white shadow-[0_10px_32px_-16px_rgba(15,23,42,0.22)]" tabIndex={0} role="region" aria-label={`Bảng ${config.title} (cuộn ngang)`}>
        <table className="bh-table min-w-[560px] w-full text-left text-sm">
          <caption className="sr-only">{config.title}</caption>
          <thead>
            <tr>
              {hasMultiSelect ? (
                <th scope="col" className="whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wide">
                  <input
                    type="checkbox"
                    className="h-11 w-11 shrink-0 cursor-pointer accent-[#0A5C8C] p-2.5"
                    aria-label="Chọn tất cả bản ghi trên trang"
                    checked={allPageSelected}
                    disabled={pageIds.length === 0}
                    onChange={(e) => setSelectedIds(e.target.checked ? pageIds : [])}
                  />
                </th>
              ) : null}
              {columns.map((c) => (
                <th scope="col" key={c.key} className={`whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wide${c.numeric || formatViDecimalCell(0, c.key) !== null ? ' bh-num' : ''}`}>{c.label}</th>
              ))}
              {hasRowButtons ? <th scope="col" className="whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wide">Thao tác</th> : null}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="bh-table-state px-4 py-10 text-center text-sm text-slate-500" colSpan={columns.length + (hasMultiSelect ? 1 : 0) + (hasRowButtons ? 1 : 0)}><span className="bh-table-state-box"><span aria-hidden="true" className="bh-state-icon"><span className="bh-state-spinner" /></span><span role="status">Đang tải dữ liệu thật…</span><span aria-hidden="true" className="bh-state-skeleton"><span /><span /><span /></span></span></td></tr>
            ) : rows.length === 0 ? (
              <tr><td className="bh-table-state px-4 py-10 text-center text-sm text-slate-500" colSpan={columns.length + (hasMultiSelect ? 1 : 0) + (hasRowButtons ? 1 : 0)}><span className="bh-table-state-box"><span aria-hidden="true" className="bh-state-icon"><svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9.5 5.2 4h13.6L21 9.5V19a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19Z" /><path d="M3 9.5h6l1.2 2h3.6l1.2-2h6" /></svg></span><span>{error ? 'Không tải được dữ liệu — chưa xác định được danh mục có rỗng hay không.' : total !== null && total > 0 ? 'Trang này không còn dữ liệu — danh mục vẫn còn bản ghi ở trang trước.' : 'Chưa có dữ liệu.'}</span></span></td></tr>
            ) : (
              rows.map((row, i) => (
                <tr key={`${identityText(row[idField]) || 'row'}-${i}`} className="border-t border-slate-100 align-top">
                  {hasMultiSelect ? (
                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <input
                        type="checkbox"
                        className="h-11 w-11 shrink-0 cursor-pointer accent-[#0A5C8C] p-2.5"
                        aria-label={`Chọn bản ghi ${identityText(row[idField])}`}
                        checked={selectedIds.includes(identityText(row[idField]))}
                        disabled={selectedIdList([identityText(row[idField])]).length !== 1}
                        onChange={(e) => {
                          const id = identityText(row[idField]); // dot-2053
                          setSelectedIds(
                            e.target.checked
                              ? [...selectedIds, id]
                              : selectedIds.filter((c) => c !== id),
                          );
                        }}
                      />
                    </td>
                  ) : null}
                  {columns.map((c) => (
                    <td key={c.key} className={`max-w-[240px] break-words px-4 py-3 align-top leading-relaxed text-slate-800${c.numeric || formatViDecimalCell(0, c.key) !== null ? ' bh-num' : ''}`}>
                      {auditCellDisplay(c.key, row[c.key]) ??
                        (c.key === 'zt'
                        ? identityText(row[c.key]) === '1' // dot-2053: zt mảng ['1'] không thành Đang dùng
                          ? <span className={badgeOnCls}>Đang dùng (1)</span>
                          : identityText(row[c.key]) === '0'
                            ? <span className={badgeOffCls}>Ngừng dùng (0)</span>
                            : formatCellValue(row[c.key], c.key)
                        : (knownSelectCellLabel(c.key, row[c.key], c.options) ??
                          knownFlagCellLabel(c.key, row[c.key], row) ??
                          (c.liveOptions
                            ? (dictOptions[c.key]?.find(
                                // dot-1932: mã dong đệm trắng khớp option đã trim.
                                (o) => o.value === identityText(row[c.key]), // dot-2053
                              )?.label ?? formatCellValue(row[c.key], c.key))
                            : // dot-2544: cột số khai type number + khóa số
                              // suy diễn format vi-VN chính xác (không làm
                              // tròn 3 chữ số thập phân của formatCellValue).
                              c.numeric
                              ? formatViDecimalDisplay(row[c.key])
                              : (formatViDecimalCell(row[c.key], c.key) ??
                                formatCellValue(row[c.key], c.key)))))}
                    </td>
                  ))}
                  {hasRowButtons ? (
                    <td className="whitespace-nowrap px-4 py-3 align-top">
                      <div className="flex flex-wrap gap-1.5">
                        {config.detailsReadonly ? (
                          <button
                            type="button"
                            id={`${datalistIdPrefix}-details-btn-${i}`}
                            className={btnGhostCls}
                            aria-expanded={form !== null && formMode === 'details' && editingId !== '' && editingId === identityText(row[idField])}
                            aria-controls={
                              form !== null && formMode === 'details' && editingId !== '' && editingId === identityText(row[idField])
                                ? `${datalistIdPrefix}-form-panel`
                                : undefined
                            }
                            aria-label={`Xem chi tiết bản ghi ${identityText(row[idField]) || config.title}`}
                            onClick={() => void openEdit(row, `${datalistIdPrefix}-details-btn-${i}`, 'details')}
                          >
                            Chi tiết
                          </button>
                        ) : null}
                        {config.submitAction && !config.hideEdit ? (
                          <button
                            type="button"
                            id={`${datalistIdPrefix}-edit-btn-${i}`}
                            className={btnGhostCls}
                            aria-expanded={form !== null && formMode === 'edit' && editingId !== '' && editingId === identityText(row[idField])}
                            aria-controls={
                              form !== null && formMode === 'edit' && editingId !== '' && editingId === identityText(row[idField])
                                ? `${datalistIdPrefix}-form-panel`
                                : undefined
                            }
                            disabled={Boolean(config.editGateAllowEdit && allowEditBlocksEdit(row))}
                            title={
                              config.editGateAllowEdit && allowEditBlocksEdit(row)
                                ? 'Bản ghi này không cho phép sửa (Cho phép sửa: Không)'
                                : undefined
                            }
                            aria-label={`Sửa bản ghi ${identityText(row[idField]) || config.title}`}
                            onClick={() => void openEdit(row, `${datalistIdPrefix}-edit-btn-${i}`, 'edit')}
                          >
                            Sửa
                          </button>
                        ) : null}
                        {config.pharmacyEmpowerment ? (
                          <button type="button" id={`${datalistIdPrefix}-emp-btn-${i}`} className={btnGhostCls} disabled={empLoading} aria-expanded={empRow !== null && identityText(empRow[idField]) !== '' && identityText(empRow[idField]) === identityText(row[idField])} aria-controls={empRow !== null && identityText(empRow[idField]) !== '' && identityText(empRow[idField]) === identityText(row[idField]) ? `${datalistIdPrefix}-emp-panel` : undefined} aria-label={`Ủy quyền khoa dược cho bản ghi ${identityText(row[idField]) || config.title}`} onClick={() => void openEmpowerment(row, `${datalistIdPrefix}-emp-btn-${i}`)}>
                            Ủy quyền khoa dược
                          </button>
                        ) : null}
                        {config.medicineDosageTree ? (
                          <button type="button" id={`${datalistIdPrefix}-dosage-btn-${i}`} className={btnGhostCls} disabled={dosageLoading} aria-expanded={dosageRow !== null && identityText(dosageRow.jxCode) !== '' && identityText(dosageRow.jxCode) === identityText(row.jxCode)} aria-controls={dosageRow !== null && identityText(dosageRow.jxCode) !== '' && identityText(dosageRow.jxCode) === identityText(row.jxCode) ? `${datalistIdPrefix}-dosage-panel` : undefined} aria-label={`Cách dùng liên quan của bản ghi ${identityText(row[idField]) || config.title}`} onClick={() => void openDosageTree(row, `${datalistIdPrefix}-dosage-btn-${i}`)}>
                            Cách dùng liên quan
                          </button>
                        ) : null}
                        {config.medicineAuthorityAssignment ? (
                          <>
                            <button type="button" id={`${datalistIdPrefix}-qx-btn-${i}`} className={btnGhostCls} disabled={qxLoading} aria-expanded={qxRow !== null && identityText(qxRow.gh) !== '' && identityText(qxRow.gh) === identityText(row.gh)} aria-controls={qxRow !== null && identityText(qxRow.gh) !== '' && identityText(qxRow.gh) === identityText(row.gh) ? `${datalistIdPrefix}-qx-panel` : undefined} aria-label={`Quyền đã gán của bản ghi ${identityText(row[idField]) || config.title}`} onClick={() => openAuthorityGrid(row, `${datalistIdPrefix}-qx-btn-${i}`)}>
                              Quyền đã gán
                            </button>
                            <button type="button" id={`${datalistIdPrefix}-auth-btn-${i}`} className={btnGhostCls} disabled={authLoading} aria-expanded={authRow !== null && identityText(authRow.gh) !== '' && identityText(authRow.gh) === identityText(row.gh)} aria-controls={authRow !== null && identityText(authRow.gh) !== '' && identityText(authRow.gh) === identityText(row.gh) ? `${datalistIdPrefix}-auth-panel` : undefined} aria-label={`Gán quyền cho bản ghi ${identityText(row[idField]) || config.title}`} onClick={() => void openAuthorityAssignment(row, `${datalistIdPrefix}-auth-btn-${i}`)}>
                              Gán quyền
                            </button>
                          </>
                        ) : null}
                        {(config.rowActions ?? []).filter((a) => rowActionVisible(a, row)).map((a) => (
                          <button key={a.action + a.label} type="button" className={btnGhostCls} aria-label={`${a.label} bản ghi ${identityText(row[idField]) || config.title}`} onClick={() => void runAction(a, row)}>
                            {a.label}
                          </button>
                        ))}
                        {config.deleteAction ? (
                          <button type="button" className={btnDangerCls} aria-label={`Xóa bản ghi ${identityText(row[idField]) || config.title}`} onClick={() => void deleteRow(row)}>Xóa</button>
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {/* dot-2043: cột suy cắt 8 cột đầu không còn im lặng (mẫu dot-2042). */}
      {!config.fields.length && inferredKeys.length > columns.length ? (
        <p className="mt-2 text-xs italic text-slate-500" aria-live="polite">
          Hiển thị {columns.length} cột đầu trên tổng {inferredKeys.length} cột dữ liệu gốc.
        </p>
      ) : null}

      {/* dot-2948 (review166 X-21): trang có 2 BaseCrudClient (chẩn đoán
          + phẫu thuật) trùng tên nav/nút phân trang — gắn config.title
          như tiền lệ dot2652, nhãn hiển thị giữ đầu tên nút. */}
      <nav aria-label={`Phân trang danh sách ${config.title}`} className="bh-pagination mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
        {/* dot-2895 (review159 X-36): testid riêng cho nhãn Tổng
            chính — trang nhiều lưới scope theo section
            aria-label=config.title, không lấy nhầm nhãn lưới khác. */}
        <span aria-live="polite" data-testid="base-crud-count" className="bh-count-pill">
          {pagedCountLabel(total, 'bản ghi', page, total === null ? null : totalPages)}
        </span>
        <button
          type="button"
          id={`${datalistIdPrefix}-prev-page-btn`}
          aria-label={`Trang trước ${config.title}`}
          aria-controls={`${datalistIdPrefix}-grid-panel`}
          className={btnGhostCls}
          disabled={page <= 1 || loading}
          onClick={() => {
            pageFocusRef.current = {
              id: `${datalistIdPrefix}-prev-page-btn`,
              fallbackId: `${datalistIdPrefix}-next-page-btn`,
              panelId: `${datalistIdPrefix}-grid-panel`,
            };
            const p = page - 1;
            setPage(p);
            void load(p, appliedKeyword, appliedSearch);
          }}
        >
          Trang trước
        </button>
        <button
          type="button"
          id={`${datalistIdPrefix}-next-page-btn`}
          aria-label={`Trang sau ${config.title}`}
          aria-controls={`${datalistIdPrefix}-grid-panel`}
          className={btnGhostCls}
          disabled={page >= totalPages || loading}
          onClick={() => {
            pageFocusRef.current = {
              id: `${datalistIdPrefix}-next-page-btn`,
              fallbackId: `${datalistIdPrefix}-prev-page-btn`,
              panelId: `${datalistIdPrefix}-grid-panel`,
            };
            const p = page + 1;
            setPage(p);
            void load(p, appliedKeyword, appliedSearch);
          }}
        >
          Trang sau
        </button>
      </nav>

      {empRow && config.pharmacyEmpowerment ? (
        <section id={`${datalistIdPrefix}-emp-panel`} aria-labelledby={`${datalistIdPrefix}-emp-panel-title`} className="bh-panel mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_14px_36px_-18px_rgba(15,23,42,0.28)] sm:p-5">
          <h3 id={`${datalistIdPrefix}-emp-panel-title`} className="bh-panel-title text-lg font-bold tracking-tight text-slate-900">
            Ủy quyền khoa dược — {fmt(empRow.ypCode ?? '')} {fmt(empRow.ypmc ?? '')}
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Chọn khoa dược được dùng thuốc này. Lưu sẽ thay tập quyền hiện tại bằng tập đã chọn, đúng biểu mẫu gốc.
          </p>
          {/* dot-2793 (review143 X-36): nhãn đếm bền vững panel phụ;
              loading (mở thuốc khác/lưu+tải lại) thắng tổng cũ. */}
          <p className="mt-2 text-sm text-slate-600" data-testid="base-crud-emp-count">
            {pagedCountStateLabel({
              loading: empLoading,
              error: '',
              total: empDepts.length,
              unit: 'khoa dược',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {empDepts.map((d) => {
              const code = fmt(d.yfbmCode ?? '');
              return (
                <label key={code} className="bh-check-card flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-1 text-sm font-medium text-slate-700 transition hover:border-[#8FB8D1] hover:bg-[#EFF6FA]">
                  <input
                    type="checkbox"
                    className="h-11 w-11 shrink-0 cursor-pointer accent-[#0A5C8C] p-2.5"
                    checked={empSelected.includes(code)}
                    disabled={empLoading}
                    onChange={(e) => setEmpSelected(e.target.checked ? [...empSelected, code] : empSelected.filter((c) => c !== code))}
                  />
                  {fmt(d.yfbmmc ?? code)} ({code})
                </label>
              );
            })}
          </div>
          {empDepts.length === 0 ? <p role="status" className="mt-2 text-sm text-slate-600">Chưa có khoa dược hiệu lực.</p> : null}
          <p className="mt-2 text-sm text-slate-600" aria-live="polite">
            Đã chọn {empSelected.length} khoa dược.
          </p>
          <div className="bh-form-actions mt-5 flex flex-wrap gap-2.5 border-t border-slate-200 pt-4">
            <button type="button" className={btnCls} disabled={empLoading} onClick={() => void saveEmpowerment()}>
              Lưu ủy quyền
            </button>
            <button
              type="button"
              className={btnGhostCls}
              aria-label={`Đóng panel ủy quyền khoa dược cho ${fmt(empRow.ypCode ?? '')} ${fmt(empRow.ypmc ?? '')}`}
              onClick={closeEmpPanel}
            >
              Đóng
            </button>
          </div>
        </section>
      ) : null}

      {qxRow && config.medicineAuthorityAssignment ? (
        <section id={`${datalistIdPrefix}-qx-panel`} aria-labelledby={`${datalistIdPrefix}-qx-panel-title`} className="bh-panel mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_14px_36px_-18px_rgba(15,23,42,0.28)] sm:p-5">
          <h3 id={`${datalistIdPrefix}-qx-panel-title`} className="bh-panel-title text-lg font-bold tracking-tight text-slate-900">
            Quyền đã gán — {fmt(qxRow.Name ?? '')} ({fmt(qxRow.gh ?? '')})
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Lưới quyền ủy quyền thuốc hiện tại của nhân viên, chỉ đọc như lưới phía phải trang gốc. Muốn thay đổi, bấm Gán quyền.
          </p>
          <div className="bh-toolbar mt-4 flex flex-wrap items-end gap-3">
            <label className={`bh-field flex min-w-0 flex-1 basis-48 flex-col gap-2 ${labelCls}`}>
              Mã quyền / Tên quyền
              <input
                className={inputCls}
                value={qxKeyword}
                onChange={(e) => setQxKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void loadAuthorityGrid(qxRow, 1, qxKeyword);
                }}
                placeholder="Mã quyền/Tên quyền"
              />
            </label>
            <button
              type="button"
              id={`${datalistIdPrefix}-qx-search-btn`}
              aria-controls={`${datalistIdPrefix}-qx-grid-panel`}
              className={btnCls}
              disabled={qxLoading}
              onClick={() => {
                qxFocusRef.current = {
                  id: `${datalistIdPrefix}-qx-search-btn`,
                  fallbackId: `${datalistIdPrefix}-qx-next-page-btn`,
                  panelId: `${datalistIdPrefix}-qx-grid-panel`,
                };
                void loadAuthorityGrid(qxRow, 1, qxKeyword);
              }}
            >
              Tìm quyền
            </button>
            <button
              type="button"
              className={btnGhostCls}
              aria-label={`Đóng panel quyền đã gán của ${fmt(qxRow.Name ?? '')} (${fmt(qxRow.gh ?? '')})`}
              onClick={closeQxPanel}
            >
              Đóng
            </button>
          </div>
          {qxError ? (
            <p role="alert" className="mt-3 rounded-xl border border-red-200 border-l-4 border-l-red-500 bg-red-50 px-4 py-3 text-sm font-medium leading-relaxed text-red-800 shadow-sm">
              {qxError}
            </p>
          ) : null}
          <div id={`${datalistIdPrefix}-qx-grid-panel`} className="bh-table-wrap mt-4 max-w-full overflow-auto rounded-2xl border border-slate-200 bg-white shadow-[0_10px_32px_-16px_rgba(15,23,42,0.22)]" tabIndex={0} role="region" aria-label="Bảng quyền ủy quyền thuốc đã gán (cuộn ngang)">
            <table className="bh-table min-w-[480px] w-full text-left text-sm">
              <caption className="sr-only">Quyền ủy quyền thuốc đã gán</caption>
              <thead>
                <tr>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wide">Họ tên</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wide">Mã quyền</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wide">Quyền</th>
                </tr>
              </thead>
              <tbody>
                {qxLoading ? (
                  <tr><td className="bh-table-state px-4 py-10 text-center text-sm text-slate-500" colSpan={3}><span className="bh-table-state-box"><span aria-hidden="true" className="bh-state-icon"><span className="bh-state-spinner" /></span><span role="status">Đang tải quyền đã gán…</span><span aria-hidden="true" className="bh-state-skeleton"><span /><span /><span /></span></span></td></tr>
                ) : qxRows.length === 0 ? (
                  <tr>
                    <td className="bh-table-state px-4 py-10 text-center text-sm text-slate-500" colSpan={3}>
                      <span className="bh-table-state-box"><span aria-hidden="true" className="bh-state-icon"><svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9.5 5.2 4h13.6L21 9.5V19a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19Z" /><path d="M3 9.5h6l1.2 2h3.6l1.2-2h6" /></svg></span><span>{qxError
                        ? 'Chưa tải được quyền đã gán.'
                        : qxSearch
                          ? `Không có quyền nào khớp “${qxSearch}”.`
                          : 'Nhân viên này chưa được gán quyền ủy quyền thuốc.'}</span></span>
                    </td>
                  </tr>
                ) : (
                  qxRows.map((r, i) => (
                    <tr key={`${r.qxCode}-${r.qxmc}-${i}`} className="border-t border-slate-100 align-top">
                      <td className="max-w-[240px] break-words px-4 py-3 align-top leading-relaxed text-slate-800">{r.name || '—'}</td>
                      <td className="max-w-[240px] break-words px-4 py-3 align-top leading-relaxed text-slate-800">{r.qxCode || '—'}</td>
                      <td className="max-w-[240px] break-words px-4 py-3 align-top leading-relaxed text-slate-800">{r.qxmc || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <nav aria-label="Phân trang quyền ủy quyền thuốc" className="bh-pagination mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span aria-live="polite">
              {qxLoading
                ? 'Đang tải quyền đã gán…'
                : qxError
                  ? 'Chưa xác định được số quyền trên trang này.'
                  : `Trang ${qxPage} — ${qxRows.length} quyền trên trang này`}
            </span>
            <button
              type="button"
              id={`${datalistIdPrefix}-qx-prev-page-btn`}
              // dot-2939 (review165 X-21): panel mở đồng thời với
              // phân trang chính — tên nút phải phân biệt scope.
              aria-label="Trang trước quyền ủy quyền thuốc"
              aria-controls={`${datalistIdPrefix}-qx-grid-panel`}
              className={btnGhostCls}
              disabled={qxPage <= 1 || qxLoading}
              onClick={() => {
                qxFocusRef.current = {
                  id: `${datalistIdPrefix}-qx-prev-page-btn`,
                  fallbackId: `${datalistIdPrefix}-qx-next-page-btn`,
                  panelId: `${datalistIdPrefix}-qx-grid-panel`,
                };
                void loadAuthorityGrid(qxRow, qxPage - 1, qxSearch);
              }}
            >
              Trang trước
            </button>
            <button
              type="button"
              id={`${datalistIdPrefix}-qx-next-page-btn`}
              aria-label="Trang sau quyền ủy quyền thuốc"
              aria-controls={`${datalistIdPrefix}-qx-grid-panel`}
              className={btnGhostCls}
              disabled={qxLoading || qxRows.length < AUTHORITY_GRID_PAGE_SIZE}
              onClick={() => {
                qxFocusRef.current = {
                  id: `${datalistIdPrefix}-qx-next-page-btn`,
                  fallbackId: `${datalistIdPrefix}-qx-prev-page-btn`,
                  panelId: `${datalistIdPrefix}-qx-grid-panel`,
                };
                void loadAuthorityGrid(qxRow, qxPage + 1, qxSearch);
              }}
            >
              Trang sau
            </button>
          </nav>
        </section>
      ) : null}

      {dosageRow && config.medicineDosageTree ? (
        <section id={`${datalistIdPrefix}-dosage-panel`} aria-labelledby={`${datalistIdPrefix}-dosage-panel-title`} className="bh-panel mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_14px_36px_-18px_rgba(15,23,42,0.28)] sm:p-5">
          <h3 id={`${datalistIdPrefix}-dosage-panel-title`} className="bh-panel-title text-lg font-bold tracking-tight text-slate-900">
            Cách dùng liên quan — {fmt(dosageRow.jxmc ?? '')} ({fmt(dosageRow.jxCode ?? '')})
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Tích cách dùng liên quan với dạng bào chế, đúng cây cách dùng biểu mẫu gốc. Lưu sẽ thay tập cách dùng hiện tại bằng tập đã chọn; bỏ tích hết rồi lưu là xóa hết liên hệ.
          </p>
          <p className="mt-2 text-sm text-slate-600" data-testid="base-crud-dosage-count">
            {pagedCountStateLabel({
              loading: dosageLoading,
              error: '',
              total: dosageOptions.length,
              unit: 'cách dùng',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
          </p>
          <label className={`bh-field mt-3 flex min-w-0 flex-col gap-2 ${labelCls}`}>
            Cách dùng
            <input
              className={inputCls}
              value={dosageKeyword}
              onChange={(e) => setDosageKeyword(e.target.value)}
              placeholder="Lọc theo tên / mã cách dùng"
            />
          </label>
          {(() => {
            const kw = dosageKeyword.trim().toLowerCase();
            const visible = kw
              ? dosageOptions.filter((o) => o.text.toLowerCase().includes(kw) || o.value.toLowerCase().includes(kw))
              : dosageOptions;
            if (dosageOptions.length === 0) {
              return <p role="status" className="mt-2 text-sm text-slate-600">Chưa có cách dùng hiệu lực.</p>;
            }
            if (visible.length === 0) {
              return <p role="status" className="mt-2 text-sm text-slate-600">Không có cách dùng khớp từ khóa lọc.</p>;
            }
            return (
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {visible.map((o) => (
                  <label key={o.id} className="bh-check-card flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-1 text-sm font-medium text-slate-700 transition hover:border-[#8FB8D1] hover:bg-[#EFF6FA]">
                    <input
                      type="checkbox"
                      className="h-11 w-11 shrink-0 cursor-pointer accent-[#0A5C8C] p-2.5"
                      checked={dosageSelected.includes(o.value)}
                      disabled={dosageLoading}
                      onChange={(e) =>
                        setDosageSelected(
                          e.target.checked
                            ? [...dosageSelected, o.value]
                            : dosageSelected.filter((c) => c !== o.value),
                        )
                      }
                    />
                    {o.text} ({o.value})
                  </label>
                ))}
              </div>
            );
          })()}
          <p className="mt-2 text-sm text-slate-600" aria-live="polite">
            Đã chọn {dosageSelected.length} cách dùng.
          </p>
          <div className="bh-form-actions mt-5 flex flex-wrap gap-2.5 border-t border-slate-200 pt-4">
            <button type="button" className={btnCls} disabled={dosageLoading || !dosageLoaded} onClick={() => void saveDosageTree()}>
              Lưu cách dùng liên quan
            </button>
            <button
              type="button"
              className={btnGhostCls}
              aria-label={`Đóng panel cách dùng liên quan của ${fmt(dosageRow.jxmc ?? '')} (${fmt(dosageRow.jxCode ?? '')})`}
              onClick={closeDosagePanel}
            >
              Đóng
            </button>
          </div>
        </section>
      ) : null}

      {authRow && config.medicineAuthorityAssignment ? (
        <section id={`${datalistIdPrefix}-auth-panel`} aria-labelledby={`${datalistIdPrefix}-auth-panel-title`} className="bh-panel mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_14px_36px_-18px_rgba(15,23,42,0.28)] sm:p-5">
          <h3 id={`${datalistIdPrefix}-auth-panel-title`} className="bh-panel-title text-lg font-bold tracking-tight text-slate-900">
            Gán quyền — {fmt(authRow.Name ?? '')} ({fmt(authRow.gh ?? '')})
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Tích quyền ủy quyền thuốc cho nhân viên, đúng cây quyền biểu mẫu gốc. Lưu sẽ thay tập quyền hiện tại bằng tập đã chọn; bỏ tích hết rồi lưu là xóa hết ủy quyền.
          </p>
          <p className="mt-2 text-sm text-slate-600" data-testid="base-crud-auth-count">
            {pagedCountStateLabel({
              loading: authLoading,
              error: '',
              total: authGroups.reduce((n, g) => n + g.leaves.length, 0),
              unit: 'quyền',
              page: 1,
              totalPages: null,
              showPage: false,
            })}
          </p>
          <label className={`bh-field mt-3 flex min-w-0 flex-col gap-2 ${labelCls}`}>
            Tên quyền
            <input
              className={inputCls}
              value={authKeyword}
              onChange={(e) => setAuthKeyword(e.target.value)}
              placeholder="Lọc theo tên / mã quyền"
            />
          </label>
          {authGroups.map((g) => {
            const kw = authKeyword.trim().toLowerCase();
            const leaves = kw
              ? g.leaves.filter((l) => l.text.toLowerCase().includes(kw) || l.value.toLowerCase().includes(kw))
              : g.leaves;
            if (kw && leaves.length === 0) return null;
            const pickedCount = g.leaves.filter((l) => authSelected.includes(l.id)).length;
            return (
              <fieldset key={g.id || g.text} className="mt-3">
                <legend className="text-sm font-semibold text-slate-800">
                  <label className="bh-check-card flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-1 font-medium transition hover:border-[#8FB8D1] hover:bg-[#EFF6FA]">
                    <input
                      type="checkbox"
                      className="h-11 w-11 shrink-0 cursor-pointer accent-[#0A5C8C] p-2.5"
                      aria-label={`Chọn tất cả quyền nhóm ${g.text}`}
                      checked={g.leaves.length > 0 && pickedCount === g.leaves.length}
                      ref={(el) => {
                        if (el) el.indeterminate = pickedCount > 0 && pickedCount < g.leaves.length;
                      }}
                      disabled={authLoading || g.leaves.length === 0}
                      onChange={(e) => {
                        const ids = g.leaves.map((l) => l.id);
                        setAuthSelected(
                          e.target.checked
                            ? [...authSelected, ...ids.filter((id) => !authSelected.includes(id))]
                            : authSelected.filter((id) => !ids.includes(id)),
                        );
                      }}
                    />
                    {g.text} ({pickedCount}/{g.leaves.length})
                  </label>
                </legend>
                {leaves.length === 0 ? (
                  <p className="mt-1 text-sm text-slate-600">Chưa có quyền hiệu lực trong nhóm này.</p>
                ) : (
                  <div className="mt-1 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {leaves.map((l) => (
                      <label key={l.id} className="bh-check-card flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-1 text-sm font-medium text-slate-700 transition hover:border-[#8FB8D1] hover:bg-[#EFF6FA]">
                        <input
                          type="checkbox"
                          className="h-11 w-11 shrink-0 cursor-pointer accent-[#0A5C8C] p-2.5"
                          checked={authSelected.includes(l.id)}
                          disabled={authLoading}
                          onChange={(e) =>
                            setAuthSelected(
                              e.target.checked
                                ? [...authSelected, l.id]
                                : authSelected.filter((c) => c !== l.id),
                            )
                          }
                        />
                        {l.value ? `${l.text} (${l.value})` : l.text}
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>
            );
          })}
          {authGroups.length === 0 ? (
            <p role="status" className="mt-2 text-sm text-slate-600">Chưa có quyền ủy quyền hiệu lực.</p>
          ) : authKeyword.trim() &&
            authGroups.every(
              (g) =>
                g.leaves.filter(
                  (l) =>
                    l.text.toLowerCase().includes(authKeyword.trim().toLowerCase()) ||
                    l.value.toLowerCase().includes(authKeyword.trim().toLowerCase()),
                ).length === 0,
            ) ? (
            <p role="status" className="mt-2 text-sm text-slate-600">Không có quyền khớp từ khóa lọc.</p>
          ) : null}
          <p className="mt-2 text-sm text-slate-600" aria-live="polite">
            Đã chọn {authSelected.length} quyền.
          </p>
          <div className="bh-form-actions mt-5 flex flex-wrap gap-2.5 border-t border-slate-200 pt-4">
            <button type="button" className={btnCls} disabled={authLoading || !authLoaded} onClick={() => void saveAuthorityAssignment()}>
              Lưu gán quyền
            </button>
            <button
              type="button"
              className={btnGhostCls}
              aria-label={`Đóng panel gán quyền cho ${fmt(authRow.Name ?? '')} (${fmt(authRow.gh ?? '')})`}
              onClick={closeAuthPanel}
            >
              Đóng
            </button>
          </div>
        </section>
      ) : null}

      {form && config.submitAction ? (
        <section id={`${datalistIdPrefix}-form-panel`} aria-labelledby={`${datalistIdPrefix}-form-panel-title`} className="bh-panel mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_14px_36px_-18px_rgba(15,23,42,0.28)] sm:p-5">
          <h3 id={`${datalistIdPrefix}-form-panel-title`} className="bh-panel-title text-lg font-bold tracking-tight text-slate-900">
            {formMode === 'details' ? `Chi tiết bản ghi ${editingId}` : editingId ? `Sửa bản ghi ${editingId}` : 'Thêm mới'}
          </h3>
          {formMode === 'details' ? (
            <p className="mt-1 text-sm text-slate-600">
              Chế độ chỉ-đọc — bấm “Sửa” để mở biểu mẫu sửa riêng của bản ghi này.
            </p>
          ) : null}
          <div className="bh-form-grid mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
            {(formMode === 'details'
              ? detailsFieldsOf(config.fields, config.detailsFields, config.detailsExtraFields)
              : formFields(config.fields))
              // dot-1462: createOnly không phải mật khẩu (asLoginUser) ẩn
              // hẳn khi sửa như gốc ẩn #divCreateAsLoginUser; mật khẩu giữ
              // ô ****** disabled như trước.
              .filter((f) => !(f.createOnly && editingId && f.type !== 'password'))
              // dot-1726: div điều kiện theo loại (getSelectByLx gốc).
              // dot-2785: Details hiện vo điều kiện như view Details
              // gốc; showWhen chi ap dung Form thêm/sửa.
              .filter((f) => formMode === 'details' || fieldVisibleInForm(f, form))
              .map((f) => (
              <label key={f.name} className={`bh-field flex min-w-0 flex-col gap-2 ${labelCls}`}>
                {formMode === 'details'
                  ? (config.detailsLabels?.[f.name] ?? f.label)
                  : f.label}
                {f.required && formMode !== 'details' ? ' *' : ''}
                {f.createOnly && editingId ? (
                  <input className={inputCls} type="password" value="******" disabled aria-label={`${f.label} (không đổi khi sửa)`} />
                ) : f.type === 'textarea' ? (
                  <textarea rows={3} disabled={formMode === 'details'} className={inputCls} id={`${datalistIdPrefix}-field-${f.name}`} required={f.required ? true : undefined} aria-required={f.required ? true : undefined} aria-invalid={fieldError?.name === f.name ? true : undefined} aria-describedby={fieldError?.name === f.name ? `${datalistIdPrefix}-field-${f.name}-error` : undefined}
                    value={form[f.name] ?? ''} placeholder={f.placeholder ?? f.label}
                    onChange={(e) => { clearFieldError(f.name); setForm({ ...form, [f.name]: e.target.value }); }} />
                ) : formMode === 'details' && f.name === 'zt' && config.detailsZtSelect ? (
                  <select
                    disabled
                    className={inputCls}
                    id={`${datalistIdPrefix}-field-${f.name}`}
                    aria-label={config.detailsLabels?.[f.name] ?? f.label}
                    value={detailsZtSelectValue(form[f.name])}
                    onChange={() => undefined}
                  >
                    <option value="">— Chưa rõ —</option>
                    <option value="1">Có</option>
                    <option value="0">Không</option>
                  </select>
                ) : f.name === 'zt' || f.type === 'checkbox' ? (
                  <input type="checkbox" disabled={formMode === 'details'} id={`${datalistIdPrefix}-field-${f.name}`} aria-invalid={fieldError?.name === f.name ? true : undefined} aria-describedby={fieldError?.name === f.name ? `${datalistIdPrefix}-field-${f.name}-error` : undefined}
                    checked={(form[f.name] ?? f.defaultValue ?? (f.name === 'zt' ? '1' : '0')) === '1' || form[f.name] === 'true'}
                    onChange={(e) => { clearFieldError(f.name); setForm({ ...form, [f.name]: e.target.checked ? '1' : '0' }); }} className="h-11 w-11 shrink-0 cursor-pointer accent-[#0A5C8C] p-2.5" />
                ) : f.type === 'select' ? (
                  <select
                    disabled={formMode === 'details'}
                    className={inputCls}
                    id={`${datalistIdPrefix}-field-${f.name}`} required={f.required ? true : undefined} aria-required={f.required ? true : undefined} aria-invalid={fieldError?.name === f.name ? true : undefined} aria-describedby={fieldError?.name === f.name ? `${datalistIdPrefix}-field-${f.name}-error` : undefined}
                    value={form[f.name] ?? (f.name === 'zt' ? '1' : '')}
                    onChange={(e) => {
                      clearFieldError(f.name);
                      // dot-1627: đổi field cha thì xóa lựa chọn field
                      // con phụ thuộc (bfCode khi đổi bqCode) như gốc
                      // bindSelect nạp lại danh sách phòng.
                      const next = { ...form, [f.name]: e.target.value };
                      for (const dep of config.fields) {
                        if (dep.optionsDependsOn === f.name) next[dep.name] = '';
                      }
                      // dot-1737: đổi kssType1/2 suy qxjb từ
                      // "Id|qxjb" như change handler gốc.
                      if (config.medicineAntibiotic) {
                        const qxjb = antibioticQxjbFromType(f.name, e.target.value);
                        if (qxjb !== null) next.qxjb = qxjb;
                      }
                      setForm(next);
                    }}
                  >
                    {(f.dictCode || f.optionsAction
                      ? dictSelectOptions(dictOptions[f.name], form[f.name] ?? '')
                      : (f.options ?? [
                          { value: '1', label: 'Đang dùng (1)' },
                          { value: '0', label: 'Ngừng dùng (0)' },
                        ])
                    ).map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                ) : (
                  <>
                  <input
                    disabled={formMode === 'details'}
                    className={inputCls}
                    id={`${datalistIdPrefix}-field-${f.name}`} required={f.required ? true : undefined} aria-required={f.required ? true : undefined} aria-invalid={fieldError?.name === f.name ? true : undefined} aria-describedby={fieldError?.name === f.name ? `${datalistIdPrefix}-field-${f.name}-error` : f.lookupAction ? `${datalistIdPrefix}-${f.name}-status` : undefined}
                    list={f.suggestionsAction ? `${datalistIdPrefix}-${f.name}` : undefined}
                    role={f.lookupAction ? 'combobox' : undefined}
                    aria-expanded={f.lookupAction ? lookupOpenField === f.name && (lookupPairs[f.name]?.length ?? 0) > 0 : undefined}
                    aria-controls={f.lookupAction ? `${datalistIdPrefix}-${f.name}-listbox` : undefined}
                    aria-autocomplete={f.lookupAction ? 'list' : undefined}
                    aria-activedescendant={f.lookupAction ? lookupActiveDescendantId(datalistIdPrefix, f.name, lookupOpenField, lookupHighlight[f.name] ?? -1, lookupPairs[f.name]?.length ?? 0) : undefined}
                    // dot-2544: ô số là text+inputMode — type=number
                    // trình duyệt nuốt dấu phẩy thập phân vi-VN (value
                    // rỗng) và hiện chấm; guard fail-closed dot-2539
                    // + submit Number JSON giữ nguyên giá trị upstream.
                    type={f.type === 'date' ? 'date' : f.type === 'password' ? 'password' : f.type === 'email' ? 'email' : 'text'}
                    inputMode={f.type === 'number' ? (f.step === '1' ? 'numeric' : 'decimal') : undefined}
                    autoComplete={f.type === 'password' ? 'new-password' : f.type === 'email' ? 'email' : f.lookupAction ? 'off' : undefined}
                    value={
                      formMode === 'details'
                      ? (auditCellDisplay(f.name, form[f.name]) ?? form[f.name] ?? '')
                      : form[f.name] ?? ''
                    }
                    onChange={(e) => {
                      clearFieldError(f.name);
                      if (f.lookupAction) onLookupChange(f, e.target.value);
                      else setForm({ ...form, [f.name]: e.target.value });
                    }}
                    onFocus={f.lookupAction ? () => setLookupOpenField(f.name) : undefined}
                    onKeyDown={
                      f.lookupAction
                        ? (e) => {
                            const pairs = lookupPairs[f.name] ?? [];
                            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                              if (!pairs.length) return;
                              e.preventDefault();
                              setLookupOpenField(f.name);
                              setLookupHighlight((prev) => ({
                                ...prev,
                                [f.name]: nextLookupHighlight(prev[f.name] ?? -1, pairs.length, e.key),
                              }));
                            } else if (e.key === 'Enter' && lookupOpenField === f.name && (lookupHighlight[f.name] ?? -1) >= 0 && pairs[lookupHighlight[f.name]]) {
                              e.preventDefault();
                              selectLookupPair(f, pairs[lookupHighlight[f.name]]);
                            } else if (e.key === 'Escape') {
                              setLookupOpenField('');
                              setLookupHighlight((prev) => ({ ...prev, [f.name]: -1 }));
                            }
                          }
                        : undefined
                    }
                    onBlur={
                      f.identityBlur
                        ? (e) => {
                            const derived = staffIdentityDerive(form.zjlx ?? '', e.target.value);
                            if (derived) setForm((prev) => (prev ? { ...prev, ...derived } : prev));
                          }
                        : f.lookupAction
                          ? () => {
                              // dot-2642: Tab/blur đóng listbox thì
                              // bỏ highlight — không để
                              // activedescendant/Enter stale chọn
                              // dòng cũ khi focus lại.
                              setLookupOpenField((prev) =>
                                prev === f.name ? '' : prev,
                              );
                              setLookupHighlight((prev) => ({
                                ...prev,
                                [f.name]: -1,
                              }));
                            }
                          : undefined
                    }
                    placeholder={f.placeholder ?? f.label}
                  />
                  {f.suggestionsAction ? (
                    <datalist id={`${datalistIdPrefix}-${f.name}`}>
                      {(dictOptions[f.name] ?? []).map((o) => (
                        <option key={o.value} value={o.value} label={o.label} />
                      ))}
                    </datalist>
                  ) : f.lookupAction ? (
                    <>
                      {lookupOpenField === f.name && (lookupPairs[f.name]?.length ?? 0) > 0 ? (
                        <ul
                          id={`${datalistIdPrefix}-${f.name}-listbox`}
                          role="listbox"
                          aria-label={`Gợi ý ${f.label}`}
                          className="mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl ring-1 ring-slate-900/5"
                        >
                          {(lookupPairs[f.name] ?? []).map((o, i) => (
                            <li
                              key={`${o.name}-${o.code}`}
                              id={`${datalistIdPrefix}-${f.name}-option-${i}`}
                              role="option"
                              aria-selected={(lookupHighlight[f.name] ?? -1) === i}
                              data-testid={`lookup-option-${f.name}-${o.code}`}
                              className={`flex min-h-[44px] cursor-pointer items-center px-3.5 py-2 text-sm text-slate-800 transition ${(lookupHighlight[f.name] ?? -1) === i ? 'bg-[#E8F3F9] font-medium text-[#073B5C]' : 'hover:bg-slate-50'}`}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                selectLookupPair(f, o);
                              }}
                              onMouseEnter={() =>
                                setLookupHighlight((prev) => ({ ...prev, [f.name]: i }))
                              }
                            >
                              <span>
                                {o.name}{' '}
                                <span className="text-slate-500">({o.label})</span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      <span
                        id={`${datalistIdPrefix}-${f.name}-status`}
                        data-testid={`lookup-status-${f.name}`}
                        aria-live="polite"
                        className="mt-1 block text-sm font-normal text-slate-600"
                      >
                        {lookupStatusText(
                          lookupStatus[f.name] ?? 'idle',
                          lookupPairs[f.name]?.length ?? 0,
                        )}
                      </span>
                    </>
                  ) : null}
                  </>
                )}
                {fieldError?.name === f.name ? (
                  <span
                    id={`${datalistIdPrefix}-field-${f.name}-error`}
                    className="bh-field-error mt-1.5 flex items-center gap-2 rounded-lg border border-red-100 bg-red-50 px-2.5 py-1.5 text-sm font-medium text-red-800"
                  >
                    {fieldError.message}
                  </span>
                ) : null}
              </label>
            ))}
          </div>
          {/* dot-2852 (A442): Details dung field gốc — panel chữ ký/vi tri ghi được chi o Form Sửa riêng. */}
          {config.staffSignaturePreview && formMode !== 'details' ? (
            <StaffSignaturePreview
              key={`picture-${editingId}-${editingOrganizeId}`}
              staffId={editingId}
              organizeId={editingOrganizeId}
            />
          ) : null}
          {config.staffDutyList && formMode !== 'details' ? (
            <fieldset className="mt-5 rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50/70 p-4 shadow-sm sm:p-5">
              <legend className="rounded-full border border-[#C9DEEB] bg-[#F4F9FC] px-3 py-1 text-sm font-bold text-[#073B5C]">Vị trí liên quan</legend>
              <p className="mt-1 text-sm text-slate-600" data-testid="base-crud-duty-count">
                {pagedCountStateLabel({
                  loading: !dutyLoaded && !dutyError,
                  error: dutyError,
                  total: dutyLoaded ? dutyOptions.length : null,
                  unit: 'vị trí',
                  page: 1,
                  totalPages: null,
                  showPage: false,
                })}
              </p>
              {dutyError ? (
                <p className="mt-1 text-sm text-amber-800">{dutyError}</p>
              ) : !dutyLoaded ? (
                <p role="status" className="mt-1 text-sm text-slate-600">Đang tải danh sách vị trí…</p>
              ) : dutyOptions.length === 0 ? (
                <p className="mt-1 text-sm text-slate-600">Chưa có vị trí hiệu lực.</p>
              ) : (
                <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {dutyOptions.map((d) => (
                    <label key={d.id} className="bh-check-card flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-1 text-sm font-medium text-slate-700 transition hover:border-[#8FB8D1] hover:bg-[#EFF6FA]">
                      <input
                        type="checkbox"
                        className="h-11 w-11 shrink-0 cursor-pointer accent-[#0A5C8C] p-2.5"
                        checked={dutySelected.includes(d.id)}
                        onChange={(e) =>
                          setDutySelected(
                            e.target.checked
                              ? [...dutySelected, d.id]
                              : dutySelected.filter((c) => c !== d.id),
                          )
                        }
                      />
                      {d.text}
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
          ) : null}
          <div className="bh-form-actions mt-5 flex flex-wrap gap-2.5 border-t border-slate-200 pt-4">
            {formMode === 'details' ? (
              <button
                type="button"
                className={btnCls}
                aria-label={`Sửa bản ghi ${editingId}`}
                onClick={() => {
                  // dot-2772: Sửa qua Form riêng như gốc (Details
                  // không tự biến thanh Form) — openEdit 'edit'
                  // nạp lai GetFormJson + tap field Form đầy du,
                  // opener giữ nút Chi tiết của dong để Dong/Hủy
                  // tra focus dung cho (X-21). Nạp xong focus
                  // field đầu tiên của Form, không rơi BODY.
                  if (!detailsRowRef.current) return;
                  void openEdit(detailsRowRef.current, panelOpenerRef.current.form ?? undefined, 'edit').then(() => {
                    requestAnimationFrame(() => {
                      document
                        .querySelector<HTMLElement>(
                          `#${datalistIdPrefix}-form-panel input:not([disabled]), #${datalistIdPrefix}-form-panel select:not([disabled]), #${datalistIdPrefix}-form-panel textarea:not([disabled])`,
                        )
                        ?.focus();
                    });
                  });
                }}
              >
                Sửa
              </button>
            ) : null}
            {formMode !== 'details' ? (
              <button type="button" className={btnCls} onClick={() => void submitForm()}>
                Lưu
              </button>
            ) : null}
            <button
              type="button"
              className={btnGhostCls}
              aria-label={
                formMode === 'details'
                  ? `Đóng chi tiết bản ghi ${editingId}`
                  : `Hủy biểu mẫu ${editingId ? `sửa bản ghi ${editingId}` : 'thêm mới'}`
              }
              onClick={closeFormPanel}
            >
              {formMode === 'details' ? 'Đóng' : 'Hủy'}
            </button>
          </div>
        </section>
      ) : null}
    </section>
  );
}

'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { fieldLabel, formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import {
  isKnownItemsType,
  itemsTypeDisplayLabel,
  parseItemsTypeTree,
  type ItemsTypeOption,
} from '@/lib/items-type-tree';
import {
  excludeSelfAndDescendants,
  isKnownParent,
  isParentCleared,
  parentDisplayLabel,
  parseParentTree,
  type ParentOption,
} from '@/lib/parent-tree';
import {
  checkedCodeOptionsOrNull,
  checkedCodesPayload,
  codeDisplayLabel,
  isCodeSelectorCleared,
  isUnknownChangedCode,
  parseCodeSelectorOptions,
  type CheckedCodeOption,
  type CodeSelectorOption,
  type CodeSelectorSpec,
} from '@/lib/code-selector';
import { isOptionalTextCleared } from '@/lib/optional-text-clear';
import { isUnknownChangedSelect, withCurrentStaticOption } from '@/lib/static-select';
import { pageClientRows } from '@/lib/client-paging';
import { applyAutoInitials } from '@/lib/py-initials';
import { applyConditionalClear, isFieldVisible } from '@/lib/conditional-field';
import { optionalNumberClearValue } from '@/lib/optional-number-clear';
import { isPositiveInteger } from '@/lib/positive-integer';
import { byteLimitError } from '@/lib/utf8-byte-length';
import { isDecimalPrecisionLost } from '@/lib/decimal-precision';
import { editInitialValue } from '@/lib/edit-initial-value';
import { identityText, isNonFiniteText } from '@/lib/identity-text';

export { identityText };
import { createLatestRequest } from '@/lib/latest-request';
import {
  clearCrudFieldError,
  crudEmptyState,
  crudFieldDomId,
  crudFieldErrorId,
  hasActiveCrudFilter,
  isCrudFormDirty,
} from '@/lib/crud-form-state';
import { OceanConfirmDialog } from '@/components/OceanConfirmDialog';
import { clampCatalogPage } from './ServerPagedBrowse';
import {
  APP_ORG_AUTH_CHANGED_EVENT,
  isAppOrgAuthAllAction,
  type AppOrgAuthChangedDetail,
} from '@/lib/app-org-auth';
import { DIRTY_FORM_MESSAGE } from '@/lib/form-a11y';
import { blurDecimalValue, decimalOnlyValue, digitsOnlyValue } from '@/lib/input-format';
import {
  derivedColumnValue,
  rowAllowEdit,
  type DerivedColumnSpec,
} from '@/lib/derived-column';

/** dot-1995: trần decimal.MaxValue dạng Number — viết qua chuỗi để
 * tránh literal nguyên >2^53 mất chính xác (lint no-loss-of-precision);
 * Number('79228162514264337593543950335') cho đúng double của literal cũ. */
export const DECIMAL_MAX_NUMBER = Number('79228162514264337593543950335');

/**
 * CRUD danh mục Base dùng chung (dot-147): bảng dữ liệu thật từ BFF /api/base
 * (BaseController trên HOSP.API bọc controller gốc .NET Base), tìm kiếm
 * keyword, phân trang, form thêm/sửa theo fields khai báo (zt là select
 * 1/0), xóa khi có deleteAction, nút thao tác dòng/toolbar theo action gốc.
 * Không nút giả: action nào không khai (backend không phủ) thì không hiện nút.
 * Bảng cuộn ngang trong khung (overflow-x-auto) nên trang không tràn ngang
 * trên mobile. Cột suy từ fields khai báo; dòng rỗng hiện rỗng thật.
 */

export interface BaseField {
  name: string;
  label: string;
  type?: 'text' | 'date' | 'number' | 'select' | 'password' | 'textarea' | 'checkbox' | 'email';
  options?: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
  /** Giá trị mặc định khi thêm mới (select gốc không có option rỗng, vd qxjb=0). */
  defaultValue?: string;
  /** Bước nhập số (vd '1' cho thứ tự nguyên); mặc định 'any' để nhập thập phân tiền/giá. */
  step?: string;
  /** dot-1635: số âm hợp lệ theo entity gốc (zfbl SysChargeItem/SysMedicine:
   * âm = tự trả định mức, vd -2300) — mặc định validate số không âm.
   * dot-1644: field này cũng bỏ min=0 cứng ở input (spinner/:invalid
   * lệch giá trị âm hợp lệ), field number thường giữ min=0. */
  allowNegative?: boolean;
  /** Chỉ nhập khi tạo mới (vd mật khẩu ban đầu); sửa hiện ****** readOnly/aria-disabled như form gốc, không gửi. */
  createOnly?: boolean;
  /** Gửi lồng ngoài entity, vd 'logOnEntity.UserPassword' đúng backend User_SubmitForm. */
  submitAs?: string;
  /** dot-1343 (mirror dot-1329 BaseHosp): chỉ ở form (param tạo/ghi, list không có) — ẩn cột, vẫn nhập/gửi như cũ. */
  hideInTable?: boolean;
  /** dot-1343 (mirror dot-1329 BaseHosp): chỉ ở cột (giá trị list/VO tính sẵn) — không render form, không validate, không vào payload. Cấm kèm required/hideInTable/createOnly/submitAs/password (test khóa). */
  hideInForm?: boolean;
  /** dot-1366: nhãn hiển thị cột theo mã giá trị list (vd isSynch '0'/'1'/'2',
   * Locked true/false) — chỉ hiển thị bảng, không vào form/payload; giá trị
   * ngoài map giữ nguyên mã qua formatCellValue. dot-1613: khóa '' là nhãn
   * cho null/rỗng khi formatter gốc có nhánh else (UploadYB/RevokeYB
   * Department: null -> Chưa tải lên/Chưa thu hồi như '0'). */
  valueLabels?: Record<string, string>;
  /** dot-1485: ParentId chọn từ cây cấp cha gốc (bindSelect TreeSelect)
   * thay nhập tay GUID/mã: options nạp từ action (đã allowlist BFF),
   * value là Id/dlId thật gửi nguyên định dạng cũ, cột hiện tên cấp cha.
   * Mỗi config tối đa một field parentTree. Xem lib/parent-tree. */
  parentTree?: { action: string; params?: Record<string, string> };
  /** dot-1515: mã nghiệp vụ chọn từ selector gốc (bindSelect/floating)
   * thay nhập tay: options nạp từ action (đã allowlist BFF), value là
   * mã thật gửi nguyên field cũ, nhãn/cột hiện tên. Một config có thể
   * có nhiều field codeSelector. Xem lib/code-selector. */
  codeSelector?: CodeSelectorSpec;
  /** dot-1691: chỉ searchField select mà Index gốc có change handler
   * trigger btn_search (SysChargeItem sfdl) — đổi là tìm ngay trang 1
   * với keyword + toàn bộ search hiện tại như btn_search gốc; zt/ypflCode
   * gốc không có handler nên không khai. */
  autoSearch?: boolean;
  /** dot-1722: field tự sinh từ field tên nguồn khi gõ, như keyup
   * toShouPin gốc (`py` từ tên, xem lib/py-initials). Chỉ khai ở
   * 14 trang gốc có bind đó; sửa tay field này vẫn được. */
  autoFrom?: string;
  /** dot-1733: chỉ hiện + bắt buộc (nếu required) khi field nguồn
   * đúng giá trị, như ssdj SysChargeItem chỉ khi sfdlCode == "13"
   * (handler change gốc ẩn hàng + xóa giá trị khi khác "13").
   * Ẩn thì không render, không validate, submit gửi '' tường minh
   * xóa thật như formSerialize gốc post rỗng. Xem lib/conditional-field. */
  visibleWhen?: { field: string; value: string };
  /** dot-1745: số nguyên dương đúng regex submitForm gốc
   * SysMedicineAdd (`/^[1-9]\d*$/` cho zycls/mzcls/bzs), giá trị
   * là message lỗi gốc của field; sai thì client xóa ô + báo
   * message đó trước validate required như gốc trước formValid,
   * input min=1. Xem lib/positive-integer. */
  positiveInteger?: string;
  /** dot-1773: gõ/dán chỉ giữ chữ số như oninput gốc cxjje
   * SysChargeItem (`value.replace(/[^\d]/g,'')`); giá trị cũ nạp
   * sửa không đụng ô giữ nguyên. Xem lib/input-format. */
  digitsOnly?: boolean;
  /** dot-1773: rời ô định dạng số thập phân cố định như
   * lsjOnBlur/pfjOnBlur gốc SysMedicineAdd (n=4, rỗng giữ rỗng).
   * Xem lib/input-format. */
  blurDecimals?: number;
  /** dot-1793: gõ/dán chỉ giữ chữ số + dấu chấm như oninput gốc
   * ybdj(=cxjje)/dcxl/mbxl SysMedicineAdd
   * (`value.replace(/[^0-9.]/g,'')`); giá trị cũ nạp sửa không
   * đụng ô giữ nguyên. Xem lib/input-format. */
  decimalOnly?: boolean;
  /** dot-1822: cột bảng định dạng số thập phân cố định như
   * formatter "number" + formatoptions gốc (dj SysChargeItem
   * decimalPlaces 2/defaultValue '0.00', lsj SysMedicine
   * decimalPlaces 4/defaultValue '0.0000'); chỉ hiển thị cột,
   * form/payload giữ nguyên. Xem cellDisplayValue. */
  displayDecimals?: number;
  /** dot-1856: cột suy từ field khác của dòng như formatter
   * AllowEdit SysTCMSyndrome gốc (suy từ rowData.OrganizeId,
   * API không trả AllowEdit); chỉ khai kèm hideInForm +
   * valueLabels, không vào form/payload. Field AllowEdit
   * (derived hoặc bool API) còn chặn nút Sửa khi false đúng
   * btn_edit gốc TCM/Organize/ItemsData. Xem
   * lib/derived-column. */
  derived?: DerivedColumnSpec;
  /** Vòng 21 S2 (LC-055): trần byte UTF-8 của cột varchar gốc
   * (yfmc SysMedicineUsage varchar(50)) — vượt thì chặn trước
   * POST với lỗi field rõ giới hạn byte, thay vì để DB cắt cụt
   * rồi báo sai "Không kết nối được cơ sở dữ liệu". Chỉ khai ở
   * field đã biết chắc độ dài cột; BFF chốt lại cùng giới hạn
   * cho caller gọi thẳng. Xem lib/utf8-byte-length. */
  maxBytes?: number;
}

/** dot-1343: field hiện cột bảng (loại form-only/createOnly/password, giữ cột-only). */
export const tableFields = (fields: BaseField[]) =>
  fields.filter((f) => !f.hideInTable && !f.createOnly && f.type !== 'password');
/** dot-1343: field vào form/payload (loại cột-only, giữ form-only kể cả required). */
export const formFields = (fields: BaseField[]) => fields.filter((f) => !f.hideInForm);

/** dot-2043: khóa cột suy từ row khi fields rỗng (quét 20 dòng đầu,
 * loại trường kỹ thuật thô dot-1410: *Id/GUID, người tạo/sửa,
 * organize/topOrganize; mã nghiệp vụ code/*Code giữ nguyên).
 * Bảng chỉ hiện 8 cột đầu — trước đây slice(0, 8) cắt im lặng, cột
 * thứ 9 trở đi mất không dấu vết (mẫu dot-2042 EMR/MRMS). Nay UI
 * ghi rõ tổng số cột suy được; payload/form không đổi. */
export function inferredColumnKeys(rows: Record<string, unknown>[]): string[] {
  const keys: string[] = [];
  for (const r of rows.slice(0, 20)) {
    for (const k of Object.keys(r)) {
      if (!keys.includes(k) && !/(^id$|id$|organizeid|creator|modifier|createtime|lastmodify)/i.test(k)) keys.push(k);
    }
  }
  return keys;
}

/** dot-1366: hiển thị ô bảng — valueLabels của field (khóa String(value),
 * boolean true/false -> 'true'/'false') thắng; zt giữ nhãn cũ; còn lại
 * formatCellValue (null -> '—', mã lạ giữ nguyên). Chỉ hiển thị.
 * dot-1613: valueLabels[''] (nếu khai) thắng cho null/undefined/rỗng —
 * mirror nhánh else của formatter gốc; field không khai '' giữ '—' cũ.
 * dot-1822: displayDecimals (formatter "number" gốc) — số hiện đúng
 * n chữ số thập phân, ngăn nghìn ',' như jqGrid mặc định,
 * null/rỗng hiện defaultValue 0.00…; không phải số giữ nguyên.
 * dot-1925: khóa tra valueLabels/zt trim đệm trắng như clean()
 * của selector/cây và code-labels — mã cũ "1 " hiện đúng nhãn
 * thay vì mã thô, chuỗi toàn khoảng trắng coi như rỗng cho
 * nhãn '' (dot-1613); mã lạ vẫn giữ nguyên hiển thị cũ. */
export function cellDisplayValue(
  field: Pick<BaseField, 'name' | 'valueLabels' | 'displayDecimals'>,
  value: unknown,
): string {
  // dot-2054: khóa tra nhãn chỉ từ scalar thật — mảng ['1'] không
  // thành mã '1' khớp nhãn, object không tra '[object Object]',
  // bool chỉ khớp khi field khai nhãn true/false (Locked/
  // AllowEdit), số không hữu hạn không khớp nhãn ''/mã nào.
  const scalar =
    typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';
  if (field.valueLabels) {
    const key =
      value === null || value === undefined
        ? ''
        : scalar && !(typeof value === 'number' && !Number.isFinite(value))
          ? String(value).trim()
          : null;
    if (key === '') {
      const emptyLabel = field.valueLabels[''];
      if (emptyLabel) return emptyLabel;
    } else if (key !== null) {
      const label = field.valueLabels[key];
      if (label) return label;
    }
    // Bool ở field mã 1/0 (isSynch/UploadYB…) là rác, không hiện
    // Có/Không giả; object/mảng/không hữu hạn cũng '—' như thiếu.
    if (!scalar || typeof value === 'boolean') return '—';
    if (typeof value === 'number' && !Number.isFinite(value)) return '—';
  }
  if (field.displayDecimals !== undefined) {
    // dot-1987: Intl en-US cho cùng ngăn nghìn ',' + thập phân '.'
    // như jqGrid gốc (dot-1822), không dùng định dạng thập phân thô
    // bị khóa dot-291 cấm ở cột hiển thị.
    const fmt = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: field.displayDecimals,
      maximumFractionDigits: field.displayDecimals,
    });
    if (
      value === null ||
      value === undefined ||
      (typeof value === 'string' && value.trim() === '')
    ) {
      return fmt.format(0);
    }
    // dot-2054: Number(['1500'])/Number(true) trước đây thành giá
    // thật; chỉ số hữu hạn/chuỗi số mới định dạng, bool/object/
    // mảng/không hữu hạn -> '—', chuỗi lạ giữ nguyên như dot-1822.
    const n =
      typeof value === 'number'
        ? value
        : typeof value === 'string'
          ? Number(value.trim())
          : NaN;
    if (Number.isFinite(n)) return fmt.format(n);
    if (typeof value !== 'string' || isNonFiniteText(value)) return '—';
    return value.trim();
  }
  if (field.name === 'zt') {
    // dot-2054: zt mảng ['1']/bool/object không thành Đang dùng/Có.
    const code = identityText(value);
    if (code === '1') return 'Đang dùng (1)';
    if (code === '0') return 'Ngừng dùng (0)';
    if (!scalar || typeof value === 'boolean') return '—';
    if (typeof value === 'number' && !Number.isFinite(value)) return '—';
  }
  // dot-2054: ô thường hết JSON object/'true'/Infinity/trắng —
  // bool không khai nhãn giữ Có/Không của formatCellValue, còn
  // lại rác -> '—', chuỗi trim đệm như khóa tra nhãn dot-1925.
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (typeof value === 'number')
    return Number.isFinite(value) ? formatCellValue(value, field.name) : '—';
  if (typeof value === 'string') {
    const t = value.trim();
    if (t === '' || isNonFiniteText(t)) return '—';
    return formatCellValue(t, field.name);
  }
  return '—';
}

export interface BaseRowAction {
  label: string;
  action: string;
  /** Tham số cố định + map từ dòng: {param: 'fieldName'} hoặc {param: '=literal'} */
  params?: Record<string, string>;
  confirm?: string;
  promptField?: { name: string; label: string; required?: boolean; allowedValues?: string[] };
  /** dot-1525: chọn nhiều mã bằng checkbox từ cây gốc (CorrelationUsage:
   * GetDosageTree checkstate) thay prompt nhập tay 1 mã. Options nạp từ
   * action (đã allowlist BFF) với params của dòng (vd jxCode), nhãn hiện
   * tên, payload gửi chuỗi mã ngăn phẩy đúng field `name` cũ; bỏ chọn
   * hết = gửi rỗng như gốc. Lỗi tải thì không cho lưu (tránh xóa liên
   * hệ vì danh sách rỗng giả), không rơi về nhập tay. Xem lib/code-selector. */
  checkSelector?: {
    name: string;
    label: string;
    action: string;
    valueFields: string[];
    labelFields: string[];
    /** Field tên của dòng để hiện tiêu đề panel (vd jxmc), thiếu thì chỉ hiện nhãn thao tác. */
    rowTitleField?: string;
  };
}

export interface BaseCrudConfig {
  title: string;
  description: string;
  /** Action đọc chính (GET), dạng <Controller>_<ActionGốc>. */
  listAction: string;
  /** Tham số cố định cho action đọc. */
  fixedParams?: Record<string, string>;
  /** Trường tìm kiếm phụ (ngoài keyword mặc định). dot-1678: type
   * 'select' (options tĩnh) hoặc codeSelector (options từ selector gốc
   * đã allowlist) render select thay nhập tay; defaultValue là giá trị
   * lọc mặc định như Index gốc (vd zt='1' ChargeCategory/SysChargeItem,
   * zt rỗng SysMedicine) — gửi ngay lần tải đầu và giữ khi phân trang/
   * tải lại sau ghi, chọn rỗng thì không gửi param (như gốc post rỗng). */
  searchFields?: BaseField[];
  /** Ẩn ô keyword mặc định (action gốc không nhận keyword). */
  hideKeyword?: boolean;
  /** dot-1699: placeholder ô keyword đúng Index gốc từng trang
   * (vd ChargeCategory chỉ 'Tên' vì keyword chỉ lọc dlmc,
   * SysChargeItem/SysMedicine 'Tên/Mã/Mã đầu chữ'); thiếu thì
   * giữ mặc định chung 'Tìm theo mã / tên'. */
  keywordPlaceholder?: string;
  fields: BaseField[];
  idField?: string;
  /** Action đọc 1 bản ghi khi sửa (keyValue=id); thiếu thì lấy từ dòng. */
  formAction?: string;
  submitAction?: string;
  /** Action gốc nhận tham số phẳng (không bọc entity): Project_InsertMl, Consult_CreateNormalConsult. */
  flatSubmit?: boolean;
  deleteAction?: string;
  rowActions?: BaseRowAction[];
  toolbarActions?: BaseRowAction[];
  note?: string;
  /** dot-1444: ItemsData — cây chọn loại từ điển (ItemsType_GetTreeJson)
   * như gốc ItemsData/Index: bắt buộc chọn loại trước khi tải/tìm/thêm/sửa
   * (không mặc định "Tất cả"), list lọc itemId=<Id loại>, form ItemId là
   * select từ cây, thêm mới lấy loại đang chọn. Xem lib/items-type-tree. */
  itemsTypeFilter?: boolean;
  /** Vòng 16 S3 (D8): action lưới trả toàn bộ danh sách, bỏ qua
   * page/rows (ItemsData_GetGridJson/ItemsType_GetTreeGridJson) —
   * cắt lát 20 dòng/trang phía trình duyệt, tổng là số dòng thật.
   * Chỉ bật cho lưới đã chứng minh trả toàn bộ; lưới phân trang
   * phía máy chủ giữ nguyên (không khai cờ). Xem lib/client-paging. */
  clientPaging?: boolean;
}

type Row = Record<string, unknown>;

/** dot-1678: giá trị lọc mặc định của searchFields (chỉ field khai
 * defaultValue khác rỗng); field không khai giữ rỗng = không gửi param. */
export function searchDefaults(searchFields?: BaseField[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of searchFields ?? []) if (f.defaultValue) out[f.name] = f.defaultValue;
  return out;
}

/** dot-455: định dạng email theo đúng regex checkEamil gốc .NET
 * (StaffController.checkEamil / Staff_CheckEamil). Form gốc Organize/Staff
 * để Email là text tự do, không validate, nên bản ghi cũ có thể sai định
 * dạng: chỉ kiểm khi email khác rỗng VÀ đã thay đổi so với giá trị nạp
 * lúc mở form (thêm mới: giá trị đầu rỗng) để không khóa sửa bản ghi cũ. */
const EMAIL_RE = /^\w+([-+.]\w+)*@\w+([-.]\w+)*\.\w+([-.]\w+)*$/;

function fmt(v: unknown): string {
  // dot-2041: KHÔNG cắt 80 — fmt là nền của rowIdentity
  // (editingId/keyValue xóa/param rowAction/key dòng): cắt + '…'
  // làm id/mã >80 chắc chắn không khớp backend. Ô lưới hiển thị
  // dùng formatCellValue riêng; title panel >80 hiện đủ.
  // dot-2054: bool/object/mảng/không hữu hạn -> '—' như thiếu
  // (identityText), không còn 'Có'/JSON/'Infinity' làm id;
  // chuỗi trắng cũng '—', chuỗi thật trim đệm như rowIdentity.
  return identityText(v) || '—';
}

/** dot-1953: identity của dòng (id/mã param action) trim đệm
 * trắng như form field dot-1925 + selector clean() — trước
 * đây id cũ " A " thành editingId/keyValue đệm (GetFormJson/
 * SubmitForm/Delete/action khớp sai), id toàn khoảng trắng
 * truthy nên form sửa "ma" còn bỏ qua createOnly mật khẩu.
 * Rỗng/toàn trắng/null -> '' (không phải '—' hiển thị). */
function rowIdentity(v: unknown): string {
  const s = fmt(v).trim();
  return s === '—' ? '' : s;
}

/**
 * Vòng 21 S4 (a11y/form, senior tự duyệt): nhãn truy cập cho nút
 * thao tác lặp theo dòng (Sửa/Xóa/thao tác dòng) của lưới CRUD dùng
 * chung — trước đây trình đọc màn hình chỉ nghe "Sửa"/"Xóa" lặp lại
 * không phân biệt được bản ghi nào, dễ sửa/xóa nhầm dòng trong HIS.
 * Nhãn bắt đầu đúng chữ nhìn thấy (WCAG Label in Name), rồi tới tiêu
 * đề danh mục và tối đa hai giá trị cột đầu có nghĩa (thường mã —
 * tên). Bỏ qua giá trị trạng thái '0'/'1'/'true'/'false' và GUID
 * (đọc từng ký tự rất dài, không giúp nhận diện) khi còn cột khác;
 * không còn cột nào thì lùi về mã bản ghi, thiếu nữa thì nói rõ chưa
 * rõ mã thay vì bịa. Chỉ nhãn trình bày, không đổi nghiệp vụ/dữ liệu.
 */
const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function crudRowActionLabel(
  actionLabel: string,
  title: string,
  row: Record<string, unknown>,
  columnKeys: readonly string[],
  idField: string,
  // Vòng 100 S3 a11y: vị trí dòng trên trang đang xem, chỉ dùng
  // khi dòng không có định danh nào (nhiều dòng như vậy cùng
  // tồn tại hợp lệ) để nút Sửa/Xóa/thao tác không trùng tên
  // truy cập; dòng có định danh bỏ qua, không bịa mã/tên.
  unknownRowPosition?: string,
): string {
  const parts: string[] = [];
  for (const key of columnKeys) {
    const value = rowIdentity(row[key]);
    if (!value || ['0', '1', 'true', 'false'].includes(value)) continue;
    if (GUID_RE.test(value)) continue;
    if (!parts.includes(value)) parts.push(value);
    if (parts.length >= 2) break;
  }
  const identity =
    parts.join(' — ') ||
    rowIdentity(row[idField]) ||
    rowIdentity(row.Id) ||
    rowIdentity(row.id) ||
    (unknownRowPosition
      ? `bản ghi chưa rõ mã — ${unknownRowPosition}`
      : 'bản ghi chưa rõ mã');
  return `${actionLabel} ${title}: ${identity}`;
}

/** dot-2064: params mở checkSelector từ payload action — chuỗi giữ
 * nguyên văn (param literal '=...' có thể mang khoảng trắng có
 * nghĩa, param từ dòng đã qua rowIdentity trim sẵn), số hữu hạn
 * thành chữ; bool/object/mảng/NaN/Infinity -> '' để nhánh chặn
 * 'thiếu mã' phía dưới bắt, thay vì String(...) biến mảng ['K1']
 * thành mã 'K1' giả/object thành '[object Object]' gửi BFF. */
export function checkSelectorParams(
  payload: Record<string, unknown>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(payload).map(([k, v]) => [
      k,
      typeof v === 'string'
        ? v
        : typeof v === 'number' && Number.isFinite(v)
          ? String(v)
          : '',
    ]),
  );
}

async function bffGet(action: string, params: Record<string, string>): Promise<unknown> {
  const qs = new URLSearchParams({ action, ...params });
  const res = await fetch(`/api/base?${qs.toString()}`, { headers: { accept: 'application/json' } });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
  // dot-2054: error object/mảng không thành '[object Object]'.
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`,
    );
  return json.data;
}

async function bffPost(action: string, payload: Record<string, unknown>): Promise<unknown> {
  const res = await fetch('/api/base', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
  // dot-2054: error object/mảng không thành '[object Object]'.
  if (!res.ok || json?.ok !== true)
    throw new Error(
      typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`,
    );
  return json.data;
}

function ackMessage(data: unknown): string {
  const r = (data as { result?: unknown } | null)?.result;
  if (r && typeof r === 'object') {
    // dot-2110: message trắng/object không chặn msg thật; trắng không hiện notice trống (mẫu base-hosp dot-1950).
    const rawMessage = (r as Row).message;
    const m = typeof rawMessage === 'string' && rawMessage.trim() ? rawMessage : (r as Row).msg;
    if (typeof m === 'string' && m.trim()) return m.trim();
    return 'Thao tác thành công';
  }
  if (typeof r === 'string' && r.trim()) return r.trim();
  return 'Thao tác thành công';
}

/**
 * Chuẩn hóa data đọc listAction (dot-2173 fail-closed, xem dưới):
 * null rỗng thật / mảng dòng object / {rows, records, total?, page?};
 * lệch spec -> null để caller hiện lỗi tường minh.
 */
export function normalizeRows(data: unknown): { rows: Row[]; total: number } | null {
  // dot-2054: phần tử không phải object (null/số/chuỗi/mảng lồng)
  // không phải dòng — trước đây render row[idField] crash cả bảng;
  // total object/mảng/bool/'abc'/Infinity trước đây NaN/Infinity
  // làm tổng/trang rác, nay lùi số dòng thật đã tải (mẫu dot-2053).
  // dot-2107: total/records là đếm nguyên nên số lẻ/1e21 không
  // trunc thành tổng bịa mà lùi số dòng thật; chuỗi số nguyên giữ
  // (records jqGrid có thể là chuỗi) nhưng chuỗi cực dài cũng lùi.
  //
  // dot-2173 (partial-fix126, residual verify165): mẫu lọc-dòng/
  // fallback-total/Math.max + object-cây cũ chưa theo fail-closed
  // dot-2163..2172 (usersPageState base-web dot-2169) — dòng rác
  // bị lọc thành thiếu/rỗng giả, records hỏng/thiếu lùi rows.length
  // hoặc mượn total (tổng TRANG) làm tổng bản ghi, records < dòng
  // thật bị Math.max nâng thành tổng giả, và mọi object lạ (kể cả
  // {error}/{children,entityJson}) bị duỗi thành 1 dòng giả.
  // Đối chiếu spec: mọi listAction BaseCrud đều kind 'paged' trong
  // lib/base-actions.ts nên BFF GET /api/base (lib/base-api.ts
  // BasePagedSchema) ok:true chỉ trả data null (upstream data null
  // = list rỗng thật, parseBaseEnvelope) hoặc {rows: dòng object[],
  // total: int>=0 (tổng trang), page: int>=1, records: int>=
  // rows.length (tổng bản ghi)}; .NET gốc BaseController.Paged trả
  // {rows: lát trang, total: Pagination.total = tổng trang, page,
  // records: Pagination.records = tổng bản ghi}, còn GetTreeGridJson/
  // Rehab list trả mảng phẳng dòng entity (TreeRow) được BFF gói
  // thành cùng dạng paged — BFF không bao giờ gửi object cây hay
  // records chuỗi. Nay lệch spec -> null, không lọc/fallback lặng;
  // payload đúng spec (kể cả null/[] rỗng thật, []+records>0 trang
  // vượt cuối, mảng phẳng đầy đủ) giữ nguyên.
  const validRows = (arr: unknown[]): Row[] | null => {
    const rows: Row[] = [];
    for (const row of arr) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
      rows.push(row as Row);
    }
    return rows;
  };
  if (data === null) return { rows: [], total: 0 };
  if (Array.isArray(data)) {
    const rows = validRows(data);
    return rows ? { rows, total: rows.length } : null;
  }
  if (data && typeof data === 'object' && Array.isArray((data as Row).rows)) {
    const rows = validRows((data as Row).rows as unknown[]);
    if (!rows) return null;
    const records = (data as Row).records;
    if (typeof records !== 'number' || !Number.isSafeInteger(records) || records < 0) {
      return null;
    }
    if (records < rows.length) return null;
    const totalPages = (data as Row).total;
    if (
      totalPages !== undefined &&
      (typeof totalPages !== 'number' || !Number.isSafeInteger(totalPages) || totalPages < 0)
    ) {
      return null;
    }
    const page = (data as Row).page;
    if (page !== undefined && (typeof page !== 'number' || !Number.isSafeInteger(page) || page < 1)) {
      return null;
    }
    return { rows, total: records };
  }
  return null;
}

// dot-3380 (slice 5/6 vòng 6, senior tự duyệt): bảng/CRUD/biểu mẫu
// dùng chung premium ocean + trắng. Mọi đích chạm (ô lọc, nút thanh
// công cụ, nút trong dòng, phân trang, biểu mẫu) tối thiểu 44x44px —
// trước đây phần bảng/lọc chỉ 40px. Viền ô nhập/nút phụ dùng token
// viền điều khiển mẫu 3 #768692 (đạt AA cho thành phần giao diện trên trắng;
// phần giao diện; viền tint #d7e6ef chỉ 1,28:1). Focus bàn phím:
// outline đặc xanh biển chính 2px lệch 1px kèm ring đặc accent
// #1283c3 (dot-3418 vòng 12: ring tint trong suốt cũ chỉ
// 1,57–2,09:1 trên trắng, dưới ngưỡng 3:1 của chỉ báo focus;
// ring đặc đạt 4,15:1, danger ring đặc đỏ #b91c1c 6,47:1).
// Cảnh báo amber cũ chuyển thẻ ocean vạch trái xanh biển chính
// chữ deep trên tint (10,64:1), đỏ chỉ còn cho lỗi/phá hủy.
// Chữ ô nhập 16px ở mobile (không bị
// trình duyệt phóng to khi chạm), 14px từ sm để bảng quản trị gọn.
// Nút Xóa dùng danger riêng (chữ/viền đỏ #b91c1c 6,47:1 trên trắng)
// thay nút phụ ocean như nút Sửa, tránh bấm nhầm hành động phá hủy.
// Vòng 34 S3 (a11y): mọi điều khiển của lưới bỏ disabled gốc
// sang aria-disabled đúng điều kiện khóa cũ + guard đầu
// handler — nút/ô đang giữ tiêu điểm không tự vô hiệu làm
// tiêu điểm rơi về body lúc tải/ghi, trạng thái khóa vẫn
// đọc được tại chỗ; kiểu khóa dùng chữ phụ trên nền ocean
// nhạt đạt AA thay mờ opacity.
// Vòng 61 S3 a11y: aria-disabled không phải disabled gốc nên ở
// forced-colors trình duyệt không tự xám — chữ/viền khóa của
// ô nhập và ba lớp nút dùng chung lấy GrayText hệ thống, nếu
// không điều khiển đang khóa trông như đang dùng được.
// Vòng 64 S3 a11y: viền tiêu điểm của lớp dùng chung và hai ô
// tích ép về Highlight hệ thống ở forced-colors như tab dạng
// bào chế vòng 58; hai ô tích khóa lấy accent GrayText + bỏ
// mờ opacity, nhãn khóa xám GrayText, mục đã tích trong panel
// có viền Highlight vì nền tác giả bị ép mất (residual vòng
// 63). Nút Tải lại danh sách chính ghi ý định chờ tiêu điểm
// như bốn nút tải lại phụ vòng 26 — nó tự gỡ khỏi DOM khi tải
// nên trước đây tiêu điểm rơi về body.
// Vòng 65 S3 a11y: các vùng nhận tiêu điểm còn lại ngoài lớp
// dùng chung — vùng bảng cuộn ngang, hộp thông báo và hộp
// rỗng cây loại nhận tiêu điểm chương trình, tiêu đề panel
// chọn liên hệ, vùng danh sách chọn cuộn dọc — cũng ép viền
// tiêu điểm về Highlight hệ thống ở forced-colors; lớp lỗi
// trường ghi đè viền đỏ bằng Highlight kèm dấu ! ở
// forced-colors để không thắng viền hệ thống của lớp ô nhập
// theo thứ tự CSS sinh ra. Giao diện thường giữ nguyên.
// Vòng 68 S3 a11y: ba đích tiêu điểm chương trình còn sót
// (hộp thông báo, hộp rỗng cây loại, tiêu đề panel liên hệ)
// thêm viền focus: thật kèm Highlight bên cạnh focus-visible
// như vòng 67 — bấm chuột rồi mã đưa tiêu điểm tới đó vẫn
// thấy được; xóa điều kiện lọc/hủy biểu mẫu/lưu thành công
// trả tiêu điểm tường minh, không rơi về body khi nút đang
// giữ tiêu điểm tự gỡ cùng khối của nó.
// Vòng 35 S3 mẫu 3 (bảng dữ liệu): bảng trắng full chiều rộng,
// đầu bảng xám nhạt #f0f4f5 chữ đậm #1f2a33, kẻ dòng mỏng
// #e5e9ec, nút chính xanh phẳng #003087 (hover #00215c), nút
// phụ trắng viền xám chữ #003087; không màu chuyển, không huy
// hiệu/chip nhiều màu, không bóng đổ trang trí. Dùng ! vì
// globals.css (ngoài phạm vi slice này) còn nhuộm đầu bảng/nút
// chính bằng lớp không phân tầng; khi globals chuyển mẫu 3 thì
// bỏ ! vẫn giữ nguyên hiển thị. Chỉ trình bày — không đổi
// CRUD/phân trang/tìm kiếm/API/data-testid.
// Vòng 36 S5 mẫu 3 (rà lại bảng/form): globals.css còn nhuộm
// thanh cuộn + vòng xoay tải bằng màu ocean và phát sáng bóng
// quanh nút/liên kết khi focus trong bảng — hằng dưới đây ép
// thanh cuộn xám, vòng xoay xanh đậm duy nhất trên viền xám,
// ô dữ liệu chữ #1f2a33 căn giữa dọc (AppTable dùng chung còn
// chữ slate) và tắt bóng focus; mật độ dòng py-2 khớp AppTable,
// biểu mẫu 3 cột ở màn rộng (ô văn bản dài trải hết hàng) thay
// 2 cột để trường ngắn không kéo dài hết nửa màn hình, thanh
// lưu dính nền trắng đặc không mờ/blur, panel chọn liên hệ nền
// trắng để mục đã tích (nền xám nhạt + chữ đậm) nhìn thấy được
// thay nền xám trùng màu hover/checked. Chỉ trình bày — không
// đổi logic dữ liệu/ghi/API/aria/data-testid/đích chạm 44px.
const mau3TableCls =
  'his-crud-table his-crud-scroll w-full max-w-full overflow-x-auto border border-[#d0d7de] bg-white shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] [&_table]:w-full [&_table]:!bg-white [&_thead_th]:!bg-[#f0f4f5] [&_thead_th]:![background-image:none] [&_thead_th]:!text-[#1f2a33] [&_thead_th]:font-bold [&_thead_th]:!border-b [&_thead_th]:!border-[#d0d7de] [&_thead_th]:![box-shadow:inset_0_-1px_0_#d0d7de] [&_tbody_tr]:!bg-white [&_tbody_tr:hover]:!bg-[#f0f4f5] [&_tbody_tr:focus-within_td]:!bg-[#f0f4f5] [&_tbody_td]:!border-b [&_tbody_td]:!border-[#e5e9ec] [&>div]:!rounded-none [&>div]:!border-0 ![scrollbar-color:#768692_#f0f4f5] [&_.his-crud-spinner]:![border-color:#003087_#d0d7de_#d0d7de] [&_tbody_td]:!text-[#1f2a33] [&_tbody_td]:align-middle [&_button:focus-visible]:!shadow-none [&_a:focus-visible]:!shadow-none';
// Vòng 90 S3 a11y (residual vòng 89): inputCls dùng chung cho
// ô chọn loại từ điển/điều kiện lọc/trường biểu mẫu — thêm bộ
// bốn lớp focus:forced-colors:!outline… Highlight ở cuối chuỗi
// như nút vòng 88, vì ring box-shadow bị forced-colors gỡ và ô
// chọn không có con trỏ soạn thảo lộ vị trí khi bấm chuột.
const inputCls =
  'min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3 py-2 text-base text-[#1f2a33] shadow-none outline-none transition placeholder:text-[#425466] forced-colors:placeholder:text-[GrayText] focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus-visible:ring-[#003087] aria-disabled:cursor-not-allowed aria-disabled:bg-[#f0f4f5] aria-disabled:text-[#425466] aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText] sm:text-sm focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]';
const inputErrorCls =
  ' border-red-700 focus:border-red-700 focus:ring-red-700 focus-visible:outline-red-700 focus-visible:forced-colors:!outline-[Highlight]';
// Vòng 88 S3 a11y: ba chuỗi nút dưới đây tắt outline và dùng
// ring box-shadow ở focus: — forced-colors gỡ box-shadow nên
// tiêu điểm chuột/trả về từ hộp thoại vô hình; thêm bộ bốn
// lớp focus:forced-colors:!outline… Highlight (mẫu vòng
// 67/82) ở cuối chuỗi, giao diện thường giữ nguyên.
const btnCls =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-sm bg-[#003087] px-4 py-2 text-sm font-semibold text-white shadow-none transition hover:bg-[#00215c] focus:outline-none focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus-visible:ring-[#003087] aria-disabled:cursor-not-allowed aria-disabled:bg-[#e5e9ec] aria-disabled:text-[#425466] aria-disabled:shadow-none aria-disabled:hover:bg-[#e5e9ec] aria-disabled:forced-colors:text-[GrayText] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]';
const btnGhostCls =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-sm border border-[#768692] bg-white px-3 py-2 text-sm font-medium text-[#003087] transition hover:border-[#003087] hover:bg-[#f0f4f5] focus:outline-none focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] focus-visible:ring-[#003087] aria-disabled:cursor-not-allowed aria-disabled:border-[#d0d7de] aria-disabled:bg-[#f0f4f5] aria-disabled:text-[#425466] aria-disabled:hover:border-[#d0d7de] aria-disabled:hover:bg-[#f0f4f5] aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]';
const btnDangerCls =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-sm border border-red-700 bg-white px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-[#f0f4f5] focus:outline-none focus:ring-2 focus:ring-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 focus-visible:forced-colors:outline-[Highlight] aria-disabled:cursor-not-allowed aria-disabled:border-red-200 aria-disabled:bg-[#f0f4f5] aria-disabled:text-[#425466] aria-disabled:hover:bg-[#f0f4f5] aria-disabled:forced-colors:border-[GrayText] aria-disabled:forced-colors:text-[GrayText] focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]';
// Biểu mẫu dùng cùng class 44px với bảng/lọc (dot-3380 gộp một chuẩn).
const formInputCls = inputCls;
const formBtnCls = btnCls;
const formBtnGhostCls = btnGhostCls;

// Vòng 87 S3 a11y: ô trống hiện dấu gạch cho mắt nhưng trình
// đọc màn hình đọc rõ "Chưa có…" (mẫu vòng 45/85 S3) thay vì
// ô rỗng/dấu câu bị bỏ qua; chữ thật giữ nguyên.
function EmptyCellText({ text, srText }: { text: string; srText: string }) {
  if (text === '—' || text === '') {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{srText}</span>
      </>
    );
  }
  return <>{text}</>;
}

export function BaseCrudClient({ config }: { config: BaseCrudConfig }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  // dot-1444: ItemsData chưa chọn loại thì chưa tải list (như gốc).
  const [loading, setLoading] = useState(!config.itemsTypeFilter);
  const [treeOptions, setTreeOptions] = useState<ItemsTypeOption[]>([]);
  const [treeState, setTreeState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  // dot-1485: cây cấp cha cho field ParentId (nếu config khai parentTree).
  const [parentOptions, setParentOptions] = useState<ParentOption[]>([]);
  const [parentState, setParentState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  // dot-1515: options selector mã theo tên field (nếu config khai codeSelector).
  const [codeOptions, setCodeOptions] = useState<Record<string, CodeSelectorOption[]>>({});
  const [codeStates, setCodeStates] = useState<Record<string, 'loading' | 'ready' | 'error'>>({});
  // dot-1525: panel checkbox liên hệ (rowAction checkSelector) đang mở.
  const [checkPanel, setCheckPanel] = useState<{
    action: BaseRowAction;
    payload: Record<string, string>;
    title: string;
    options: CheckedCodeOption[];
    selected: string[];
  } | null>(null);
  const [checkState, setCheckState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [checkSaving, setCheckSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // dot-3351: lỗi validation gắn theo trường (aria-invalid +
  // aria-describedby + focus trường lỗi) thay vì chỉ banner chung;
  // loadFailed tách lỗi tải danh sách để hiện nút tải lại thật và
  // trạng thái rỗng đúng loại.
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  // Vòng 52 S6: lỗi chưa chọn loại từ điển gắn vào chính ô chọn
  // (aria-invalid/aria-describedby + focus) như lỗi trường biểu
  // mẫu, thay vì chỉ banner chung ở xa ô cần sửa.
  const [typeError, setTypeError] = useState('');
  // dot-3359: hủy form đã sửa xác nhận bằng hộp thoại ocean.
  const [confirmDiscardForm, setConfirmDiscardForm] = useState(false);
  // dot-3365: hành động dòng/toolbar có confirm + xóa bản ghi cũng
  // xác nhận bằng OceanConfirmDialog (aria/focus trap/Esc, nút
  // 44px) thay hộp thoại trình duyệt; hủy = không POST như cũ.
  // pendingConfirmRef khóa đồng bộ: hộp thoại đang mở thì không
  // mở hộp thoại thứ hai/ghi đè thao tác đang chờ xác nhận.
  const [pendingConfirm, setPendingConfirm] = useState<
    | { kind: 'action'; action: BaseRowAction; row?: Row }
    | { kind: 'delete'; row: Row }
    | null
  >(null);
  const pendingConfirmRef = useRef(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const formIdPrefix = useId().replace(/[^A-Za-z0-9_-]+/g, '');
  // Vòng 26 S4 (a11y): nút "Tải lại…" của cây loại từ điển/cây
  // cấp cha/danh sách chọn/panel liên hệ tự gỡ khỏi DOM ngay khi
  // bấm (khối lỗi unmount khi chuyển loading) và đóng panel liên
  // hệ cũng gỡ nút đang giữ tiêu điểm — trước đây tiêu điểm bàn
  // phím rơi về body. Ghi ý định chờ trước khi tải lại, tải xong
  // trả tiêu điểm về điều khiển đích (ô chọn/trường biểu mẫu/
  // tiêu đề panel), lỗi lại thì về chính nút tải lại vừa hiện.
  const typeSelectRef = useRef<HTMLSelectElement | null>(null);
  const treeRetryRef = useRef<HTMLButtonElement | null>(null);
  const treeEmptyRef = useRef<HTMLParagraphElement | null>(null);
  const parentRetryRef = useRef<HTMLButtonElement | null>(null);
  const codeRetryRef = useRef<HTMLButtonElement | null>(null);
  const checkRetryRef = useRef<HTMLButtonElement | null>(null);
  const listRetryRef = useRef<HTMLButtonElement | null>(null);
  const checkHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const checkOpenerRef = useRef<HTMLElement | null>(null);
  const addButtonRef = useRef<HTMLButtonElement | null>(null);
  const tableRegionRef = useRef<HTMLDivElement | null>(null);
  const noticeRef = useRef<HTMLParagraphElement | null>(null);
  // Vòng 68 S3 a11y: đích trả tiêu điểm khi xóa điều kiện lọc.
  const keywordInputRef = useRef<HTMLInputElement | null>(null);
  const pendingTreeFocusRef = useRef(false);
  const pendingParentFocusRef = useRef(false);
  const pendingCodeFocusRef = useRef(false);
  const pendingCheckFocusRef = useRef(false);
  const pendingListRetryFocusRef = useRef(false);
  // Điểm lùi khi không có trường đích trong biểu mẫu: nút Thêm
  // mới (bước tiếp theo để dùng danh sách vừa khôi phục), nút
  // đang vô hiệu thì vùng bảng cuộn ngang nhận tiêu điểm được.
  // Vòng 77 S3 a11y: tiền kiểm đích trả tiêu điểm — đích còn
  // trong DOM nhưng ẩn (visibility/display) hoặc trong cây
  // inert/aria-hidden thì focus() lặng lẽ thất bại, tiêu điểm
  // rơi về đầu trang. Kiểm từng ứng viên, xác nhận
  // activeElement sau focus, lùi dần rồi về main như
  // AppOrgAuthClient vòng 76. Dòng focus bị test cũ ghim giữ
  // nguyên, tiền kiểm đứng trước dạng guard.
  function isFocusableTarget(el: HTMLElement | null | undefined): el is HTMLElement {
    if (!el?.isConnected) return false;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || style.visibility === 'collapse' || style.display === 'none') return false;
    if (el.closest('[inert],[aria-hidden="true"]')) return false;
    return true;
  }
  function mainTarget() {
    return document.querySelector<HTMLElement>('main[tabindex="-1"]');
  }
  function focusFirst(candidates: Array<HTMLElement | null | undefined>) {
    for (const el of candidates) {
      if (!isFocusableTarget(el)) continue;
      el.focus();
      if (document.activeElement === el) return;
    }
  }
  function focusAddOrTable() {
    const add = addButtonRef.current;
    if (add && !isFocusableTarget(add)) { focusFirst([tableRegionRef.current, mainTarget()]); return; }
    if (add && add.getAttribute('aria-disabled') !== 'true') { add.focus(); return; }
    if (!isFocusableTarget(tableRegionRef.current)) { focusFirst([mainTarget()]); return; }
    tableRegionRef.current?.focus();
  }
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState<Record<string, string>>(() => searchDefaults(config.searchFields));
  const [form, setForm] = useState<Record<string, string> | null>(null);
  // dot-455: giá trị nạp lúc mở form, để phân biệt email cũ chưa sửa.
  const [initialForm, setInitialForm] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState('');
  // dot-1938: latest-wins từng luồng bất đồng bộ (xem
  // lib/latest-request) — response cũ về sau không ghi đè
  // list/form/panel của thao tác mới hơn; saving chặn Lưu
  // hai lần (double-click tạo trùng) như checkSaving dot-1525.
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  // dot-1945 (fix-forward verify dot-1938 #1): đang nạp sửa
  // (GetFormJson chưa về) thì form cũ đã bị xóa + Lưu khóa —
  // trước đây editingId đã sang B mà form A vẫn mở, Lưu ghi
  // entity A vào B và invalidate luôn response B.
  const [editLoading, setEditLoading] = useState(false);
  const editLoadingRef = useRef(false);
  // dot-1945: runAction/deleteRow khóa đồng bộ chung (nút
  // không confirm double-click POST hai lần; nút confirm
  // bấm lại trong lúc POST chờ lại hiện confirm lần hai).
  const [actionBusy, setActionBusy] = useState(false);
  const actionBusyRef = useRef(false);
  const checkSavingRef = useRef(false);
  // dot-1953: khóa ghi chéo — trước đây saving/actionBusy/
  // checkSaving khóa riêng từng loại nên đang Lưu form vẫn
  // Xóa/action/lưu panel cùng bản ghi được (POST song song,
  // xóa xong form cũ còn Lưu ghi lại bản ghi đã xóa). Mọi
  // đường ghi + mở form đều chờ ghi đang chạy xong.
  const writeBusy = saving || actionBusy || checkSaving;
  // dot-3351: báo lỗi validation tại đúng trường + đưa focus về
  // trường đó (banner chung vẫn giữ cho người dùng đọc tổng thể).
  function failField(fieldName: string, message: string) {
    setFieldErrors({ [fieldName]: message });
    setError(message);
    if (typeof document !== 'undefined') {
      requestAnimationFrame(() => {
        document.getElementById(crudFieldDomId(formIdPrefix, fieldName))?.focus();
      });
    }
  }
  // dot-3351: sửa một trường thì xóa lỗi của chính trường đó ngay.
  // Vòng 44 S1: banner chung cùng thông điệp với lỗi trường đó
  // cũng tắt ngay (trước đây còn đỏ tới lần Lưu kế tiếp), và
  // đang lưu thì mọi trường khóa đổi giá trị như nút Lưu/Hủy —
  // gõ thêm trong lúc POST đang chạy trước đây mất lặng lẽ khi
  // lưu xong biểu mẫu đóng, hoặc lệch giá trị đã gửi khi lưu
  // lỗi. Đường nội bộ (xóa mật khẩu sau lưu lỗi, xóa ô số
  // nguyên dương khi validation sai) setForm trực tiếp, không
  // qua đây nên không bị khóa này chặn.
  function updateForm(next: Record<string, string>, fieldName: string) {
    if (savingRef.current) return;
    setForm(next);
    const cleared = clearCrudFieldError(fieldErrors, error, fieldName);
    setFieldErrors(cleared.fieldErrors);
    setError(cleared.bannerError);
  }
  // dot-3359: đóng form dùng chung cho nút Hủy (chưa sửa) và hộp
  // thoại xác nhận bỏ thay đổi (đã sửa).
  function closeForm() {
    setConfirmDiscardForm(false);
    editReq.current.invalidate();
    editLoadingRef.current = false;
    setEditLoading(false);
    setFieldErrors({});
    setForm(null);
    setEditingId('');
    // Vòng 68 S3 a11y: nút Hủy gỡ cùng biểu mẫu nên tiêu điểm
    // rơi về body — trả về nút Thêm mới (bước tiếp theo),
    // nút đang khóa thì vùng bảng như điểm lùi sẵn có. Đường
    // xác nhận bỏ thay đổi: hộp thoại tự trả về main vì nút mở
    // (Hủy) đã rời DOM, ghi đè điểm này sau khi đóng.
    focusAddOrTable();
  }
  // dot-3359: rời trang/đóng tab khi form còn thay đổi chưa lưu
  // thì trình duyệt cảnh báo, không mất dữ liệu đang nhập lặng lẽ.
  useEffect(() => {
    if (!isCrudFormDirty(form, initialForm)) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = DIRTY_FORM_MESSAGE;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [form, initialForm]);
  // dot-1945 (fix-forward verify dot-1938 #3): params của
  // lần load list mới nhất — completion của submit/panel/
  // action/delete tải lại đúng view hiện tại thay vì params
  // chụp lúc bắt đầu ghi đè tìm kiếm/phân trang mới hơn.
  const lastLoadRef = useRef<{ p: number; kw: string; s: Record<string, string> } | null>(
    config.itemsTypeFilter ? null : { p: 1, kw: '', s: searchDefaults(config.searchFields) },
  );
  const loadReq = useRef(createLatestRequest());
  const editReq = useRef(createLatestRequest());
  const checkReq = useRef(createLatestRequest());
  const treeReq = useRef(createLatestRequest());
  const parentReq = useRef(createLatestRequest());
  const codeReq = useRef(createLatestRequest());
  const pageSize = 20;
  const idField = config.idField ?? 'Id';

  const load = useCallback(
    async function loadPage(p: number, kw: string, s: Record<string, string>) {
      const token = loadReq.current.begin();
      lastLoadRef.current = { p, kw, s };
      setLoading(true);
      setError('');
      setLoadFailed(false);
      try {
        const params: Record<string, string> = { ...(config.fixedParams ?? {}) };
        if (!config.hideKeyword && kw.trim()) params.keyword = kw.trim();
        for (const [k, v] of Object.entries(s)) if (v.trim()) params[k] = v.trim();
        params.page = String(p);
        params.rows = String(pageSize);
        const data = await bffGet(config.listAction, params);
        if (!loadReq.current.isLatest(token)) return;
        const norm = normalizeRows(data);
        // dot-2173: payload lệch spec BFF/.NET là lỗi tường minh,
        // không lọc dòng/fallback tổng thành rỗng/thiếu/tổng giả.
        if (!norm) throw new Error('Dữ liệu danh mục trả về không đúng định dạng');
        // Vòng 16 S3 (D8): lưới clientPaging nhận toàn bộ danh sách
        // nên cắt đúng lát trang đang xem; tổng giữ số dòng thật.
        const view = config.clientPaging
          ? pageClientRows(norm.rows, p, pageSize)
          : norm;
        // Vòng 52 S3: lát rỗng mà trang vượt cuối thật (xóa bản
        // ghi cuối của trang cuối, tổng co lại) thì kẹp về
        // trang cuối thật thay vì hiện "Chưa có dữ liệu." khi
        // tổng còn > 0 và "trang 3/2". clientPaging đã có toàn
        // bộ danh sách nên cắt lại lát tại chỗ, không gọi lại
        // máy chủ; phân trang máy chủ tải lại đúng trang cuối
        // với cùng điều kiện lọc; tổng 0 về trang 1 rỗng thật.
        const clampedPage = clampCatalogPage(p, view.total, pageSize);
        if (view.rows.length === 0 && clampedPage !== p) {
          setPage(clampedPage);
          if (config.clientPaging) {
            const clampedView = pageClientRows(norm.rows, clampedPage, pageSize);
            setRows(clampedView.rows);
            setTotal(clampedView.total);
            return;
          }
          if (view.total > 0) {
            await loadPage(clampedPage, kw, s);
            return;
          }
        }
        setRows(view.rows);
        setTotal(view.total);
      } catch (e) {
        if (!loadReq.current.isLatest(token)) return;
        setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
        setLoadFailed(true);
        setRows([]);
        setTotal(0);
      } finally {
        if (loadReq.current.isLatest(token)) setLoading(false);
      }
    },
    [config],
  );

  // dot-1945: tải lại list theo params tươi nhất (xem
  // lastLoadRef); bỏ chọn loại (lastLoadRef=null) thì không
  // nạp lại dòng của loại cũ sau khi ghi xong.
  const reloadLatest = useCallback(async () => {
    const last = lastLoadRef.current;
    if (last) await load(last.p, last.kw, last.s);
  }, [load]);

  // dot-1444: loại đang chọn giữ trong search.itemId để load() gửi đúng
  // param itemId của ItemsData_GetGridJson; rỗng = chưa chọn (chưa tải).
  const selectedTypeId = config.itemsTypeFilter ? (search.itemId ?? '') : '';

  const loadTree = useCallback(async () => {
    const token = treeReq.current.begin();
    setTreeState('loading');
    try {
      const data = await bffGet('ItemsType_GetTreeJson', {});
      if (!treeReq.current.isLatest(token)) return;
      setTreeOptions(parseItemsTypeTree(data));
      setTreeState('ready');
    } catch {
      if (!treeReq.current.isLatest(token)) return;
      // Fail-soft: trang không vỡ, không rơi về nhập GUID tay/"Tất cả";
      // hiện thông báo tiếng Việt + nút tải lại, list/thêm vẫn chờ chọn loại.
      setTreeOptions([]);
      setTreeState('error');
    }
  }, []);

  const parentField = config.fields.find((f) => f.parentTree);

  const loadParentTree = useCallback(async () => {
    const field = config.fields.find((f) => f.parentTree);
    if (!field?.parentTree) return;
    const token = parentReq.current.begin();
    setParentState('loading');
    try {
      const data = await bffGet(field.parentTree.action, field.parentTree.params ?? {});
      if (!parentReq.current.isLatest(token)) return;
      setParentOptions(parseParentTree(data));
      setParentState('ready');
    } catch {
      if (!parentReq.current.isLatest(token)) return;
      // Fail-soft: list vẫn tải, form giữ giá trị cha cũ nhưng không cho
      // chọn mới (không rơi về nhập GUID tay), có nút tải lại cây.
      setParentOptions([]);
      setParentState('error');
    }
  }, [config]);

  useEffect(() => {
    if (parentField) void loadParentTree();
    // Chỉ tải cây cấp cha lần đầu theo action khai trong config.
  }, [parentField?.parentTree?.action]);

  // dot-1678: selector của searchFields (sfdl/ypflCode) nạp chung
  // codeOptions với form; trùng tên (ypflCode lọc + form cùng spec)
  // chỉ nạp một lần, field form thắng để cột/form giữ nguyên hành vi cũ.
  const codeFields = [...config.fields, ...(config.searchFields ?? [])]
    .filter((f) => f.codeSelector)
    .filter((f, i, arr) => arr.findIndex((x) => x.name === f.name) === i);

  const loadCodeSelectors = useCallback(async () => {
    const fields = codeFields;
    if (!fields.length) return;
    const token = codeReq.current.begin();
    setCodeStates(Object.fromEntries(fields.map((f) => [f.name, 'loading' as const])));
    await Promise.all(
      fields.map(async (f) => {
        const spec = f.codeSelector as CodeSelectorSpec;
        try {
          const data = await bffGet(spec.action, spec.params ?? {});
          if (!codeReq.current.isLatest(token)) return;
          setCodeOptions((prev) => ({ ...prev, [f.name]: parseCodeSelectorOptions(data, spec) }));
          setCodeStates((prev) => ({ ...prev, [f.name]: 'ready' }));
        } catch {
          if (!codeReq.current.isLatest(token)) return;
          // Fail-soft: list vẫn tải, cột/form giữ mã cũ, không rơi về
          // nhập tay; có nút tải lại selector.
          setCodeOptions((prev) => ({ ...prev, [f.name]: [] }));
          setCodeStates((prev) => ({ ...prev, [f.name]: 'error' }));
        }
      }),
    );
  }, [config]);

  useEffect(() => {
    if (codeFields.length) void loadCodeSelectors();
    // Chỉ tải selector mã lần đầu theo action khai trong config.
  }, [codeFields.map((f) => f.codeSelector?.action).join(',')]);

  useEffect(() => {
    if (config.itemsTypeFilter) {
      void loadTree();
      return;
    }
    void load(1, '', searchDefaults(config.searchFields));
    // Chỉ tải lần đầu theo listAction; tìm kiếm/phân trang gọi load trực tiếp.
  }, [config.listAction, config.itemsTypeFilter, loadTree]);

  // Vòng 26 S4: áp ý định tiêu điểm chờ sau tải lại cây/danh
  // sách chọn/panel liên hệ. Tải đầu không đặt ý định nên không
  // cướp tiêu điểm; chỉ đường bấm nút tải lại mới trả tiêu điểm.
  useEffect(() => {
    if (!pendingTreeFocusRef.current) return;
    if (treeState === 'loading' || treeState === 'idle') return;
    pendingTreeFocusRef.current = false;
    // Vòng 80 S3 a11y: đích chờ (nút thử lại/ô chọn loại/
    // dòng rỗng) có thể ẩn hoặc trong cây inert/aria-hidden
    // khi effect chạy — tiền kiểm, không nhận được thì lùi
    // vùng bảng rồi main thay vì focus() lặng lẽ thất bại.
    const treeTarget =
      treeState === 'error'
        ? treeRetryRef.current
        : treeOptions.length > 0
          ? typeSelectRef.current
          : treeEmptyRef.current;
    if (!isFocusableTarget(treeTarget)) {
      focusFirst([tableRegionRef.current, mainTarget()]);
      return;
    }
    if (treeState === 'error') treeRetryRef.current?.focus();
    else if (treeOptions.length > 0) typeSelectRef.current?.focus();
    else treeEmptyRef.current?.focus();
  }, [treeState, treeOptions.length]);

  useEffect(() => {
    if (!pendingParentFocusRef.current) return;
    if (parentState === 'loading' || parentState === 'idle') return;
    pendingParentFocusRef.current = false;
    // Vòng 80 S3 a11y: nút thử lại cây cha ẩn/inert/
    // aria-hidden thì lùi vùng bảng/main (mẫu vòng 77).
    if (parentState === 'error' && !isFocusableTarget(parentRetryRef.current)) {
      focusFirst([tableRegionRef.current, mainTarget()]);
      return;
    }
    if (parentState === 'error') { parentRetryRef.current?.focus(); return; }
    const field = config.fields.find((f) => f.parentTree);
    const fieldEl = field && form
      ? document.getElementById(crudFieldDomId(formIdPrefix, field.name))
      : null;
    // Vòng 80 S3 a11y: trường đích trong biểu mẫu đã ẩn/
    // inert/aria-hidden (biểu mẫu đóng lúc tải) thì lùi nút
    // Thêm mới/vùng bảng như khi không có trường.
    if (fieldEl && !isFocusableTarget(fieldEl)) focusAddOrTable();
    else if (fieldEl) fieldEl.focus();
    else focusAddOrTable();
    // Chỉ chạy khi parentState đổi; form/config lấy ở lần render đó.
  }, [parentState]);

  useEffect(() => {
    if (!pendingCodeFocusRef.current) return;
    const states = Object.values(codeStates);
    if (states.length === 0 || states.includes('loading')) return;
    pendingCodeFocusRef.current = false;
    // Vòng 80 S3 a11y: nút thử lại chọn mã ẩn/inert/
    // aria-hidden thì lùi vùng bảng/main (mẫu vòng 77).
    if (states.includes('error') && !isFocusableTarget(codeRetryRef.current)) {
      focusFirst([tableRegionRef.current, mainTarget()]);
      return;
    }
    if (states.includes('error')) { codeRetryRef.current?.focus(); return; }
    const field = config.fields.find((f) => f.codeSelector);
    const fieldEl = field && form
      ? document.getElementById(crudFieldDomId(formIdPrefix, field.name))
      : null;
    // Vòng 80 S3 a11y: trường đích trong biểu mẫu đã ẩn/
    // inert/aria-hidden (biểu mẫu đóng lúc tải) thì lùi nút
    // Thêm mới/vùng bảng như khi không có trường.
    if (fieldEl && !isFocusableTarget(fieldEl)) focusAddOrTable();
    else if (fieldEl) fieldEl.focus();
    else focusAddOrTable();
    // Chỉ chạy khi codeStates đổi; form/config lấy ở lần render đó.
  }, [codeStates]);

  useEffect(() => {
    if (!pendingCheckFocusRef.current) return;
    if (checkState === 'loading') return;
    pendingCheckFocusRef.current = false;
    // Vòng 80 S3 a11y: panel có thể đã đóng/ẩn trong lúc tải
    // danh sách chọn — đích thử lại/tiêu đề tiền kiểm, không
    // nhận được thì lùi vùng bảng/main.
    const checkTarget = checkState === 'error' ? checkRetryRef.current : checkHeadingRef.current;
    if (!isFocusableTarget(checkTarget)) {
      focusFirst([tableRegionRef.current, mainTarget()]);
      return;
    }
    if (checkState === 'error') checkRetryRef.current?.focus();
    else checkHeadingRef.current?.focus();
  }, [checkState, checkPanel]);

  // Vòng 64 S3 a11y: áp ý định tiêu điểm chờ sau bấm Tải lại
  // danh sách chính (hộp lỗi/ô rỗng tự gỡ khi tải). Lỗi lại thì
  // về chính nút tải lại hộp lỗi vừa hiện để thử tiếp; thành
  // công về vùng bảng đọc dữ liệu vừa khôi phục. Tải đầu/tìm
  // kiếm/phân trang không đặt ý định nên không cướp tiêu điểm.
  useEffect(() => {
    if (!pendingListRetryFocusRef.current || loading) return;
    pendingListRetryFocusRef.current = false;
    if (loadFailed && !isFocusableTarget(listRetryRef.current)) focusFirst([tableRegionRef.current, mainTarget()]);
    else if (loadFailed) listRetryRef.current?.focus();
    else if (!isFocusableTarget(tableRegionRef.current)) focusFirst([mainTarget()]);
    else tableRegionRef.current?.focus();
  }, [loading, loadFailed]);

  function chooseType(id: string) {
    // Vòng 34 S3: ô chọn loại aria-disabled khi cây chưa
    // sẵn sàng — đổi giá trị lúc đó là no-op đúng khóa cũ.
    if (treeState !== 'ready' || treeOptions.length === 0) return;
    const nextSearch = { ...search, itemId: id };
    setSearch(nextSearch);
    setPage(1);
    // dot-1945 (fix-forward verify dot-1938 #2): đổi/bỏ chọn
    // loại hủy GetFormJson + panel checkbox đang chờ — trước
    // đây response sửa cũ hồi sinh form với editingId=''
    // (Lưu thành tạo trùng kèm loại mới), panel dòng cũ
    // vẫn lưu được sau khi đổi loại.
    editReq.current.invalidate();
    checkReq.current.invalidate();
    editLoadingRef.current = false;
    setEditLoading(false);
    setCheckPanel(null);
    setForm(null);
    setEditingId('');
    setFieldErrors({});
    setTypeError('');
    setError('');
    setNotice('');
    // Gốc: bấm node cây xóa keyword rồi tìm lại theo loại đó.
    setKeyword('');
    if (!id) {
      // dot-1938: bỏ chọn loại hủy list đang chờ, response cũ
      // không được nạp lại dòng của loại trước.
      loadReq.current.invalidate();
      lastLoadRef.current = null;
      setLoading(false);
      setRows([]);
      setTotal(0);
      return;
    }
    void load(1, '', nextSearch);
  }

  /** Gốc ItemsData: tìm/thêm/sửa khi chưa chọn loại đều bị chặn. */
  function requireType(): boolean {
    if (!config.itemsTypeFilter || selectedTypeId) return true;
    setNotice('');
    setTypeError('Vui lòng chọn loại từ điển trước.');
    setError('Vui lòng chọn loại từ điển trước.');
    // Vòng 52 S6: chặn tìm/thêm/sửa trước khi ghi và đưa tiêu
    // điểm về đúng ô chọn còn thiếu để chọn ngay.
    typeSelectRef.current?.focus();
    return false;
  }

  // dot-2043: tổng cột suy được để ghi chú khi cắt 8 cột đầu.
  const inferredKeys = useMemo(
    () => (config.fields.length ? [] : inferredColumnKeys(rows)),
    [rows, config.fields],
  );
  const columns = useMemo(() => {
    if (config.fields.length) return tableFields(config.fields).map((f) => ({ key: f.name, label: f.label, valueLabels: f.valueLabels, displayDecimals: f.displayDecimals, parentTree: Boolean(f.parentTree), codeSelector: Boolean(f.codeSelector), derived: f.derived }));
    return inferredKeys.slice(0, 8).map((k) => ({ key: k, label: fieldLabel(k), valueLabels: undefined as Record<string, string> | undefined, displayDecimals: undefined as number | undefined, parentTree: false, codeSelector: false, derived: undefined as DerivedColumnSpec | undefined }));
  }, [inferredKeys, config.fields]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function openAdd() {
    if (savingRef.current || actionBusyRef.current || checkSavingRef.current) return;
    if (!requireType()) return;
    // Vòng 26 S1 (LC-019): làm mới cây cấp cha mỗi lần mở biểu
    // mẫu — cây chỉ tải lúc mở trang nên bản ghi cha vừa tạo
    // trong cùng phiên không xuất hiện trong danh sách chọn
    // (driver chờ lựa chọn ZZFAKE hết thời gian chờ vòng 25).
    // Ô chọn khóa trong lúc tải (parentState loading) rồi mở
    // lại với cây tươi; lỗi tải giữ đường dự phòng cũ.
    if (parentField) void loadParentTree();
    // dot-1938: thêm mới hủy GetFormJson đang chờ của lần sửa
    // trước, response cũ không ghi đè form thêm mới.
    editReq.current.invalidate();
    editLoadingRef.current = false;
    setEditLoading(false);
    let init: Record<string, string> = {};
    for (const f of formFields(config.fields)) init[f.name] = f.defaultValue ?? (f.name === 'zt' ? '1' : f.type === 'checkbox' ? '0' : '');
    // dot-1444: thêm mới lấy ItemId từ loại đang chọn trên cây (gốc Form
    // luôn gửi ItemId của node đang chọn), vẫn đổi được trong select form.
    if (config.itemsTypeFilter) init.ItemId = selectedTypeId;
    // dot-1733: field điều kiện chưa thỏa (ssdj khi chưa chọn nhóm
    // "13") ẩn + rỗng ngay từ đầu như change gốc lúc nạp form.
    init = applyConditionalClear(config.fields, init);
    setEditingId('');
    setForm(init);
    setInitialForm(init);
    setFieldErrors({});
    setNotice('');
    setError('');
  }

  async function openEdit(row: Row) {
    // Vòng 34 S3: nút Sửa bản ghi không được sửa nay
    // aria-disabled (vẫn tới được bằng Tab để nghe lý do)
    // nên guard tại đây chặn mở biểu mẫu đúng điều kiện cũ.
    if (rowAllowEdit(config.fields, row) === false) return;
    if (savingRef.current || actionBusyRef.current || checkSavingRef.current) return;
    if (!requireType()) return;
    const id = rowIdentity(row[idField]) || rowIdentity(row.Id) || rowIdentity(row.id);
    // dot-2054: id thiếu/rác không mở form sửa với editingId=''
    // (Lưu thành tạo mới trùng); chặn trước khi xóa form cũ.
    if (!id) {
      setNotice('');
      setError('Không xác định được bản ghi để sửa. Vui lòng tải lại danh sách rồi thử lại.');
      return;
    }
    const token = editReq.current.begin();
    // Vòng 26 S1 (LC-019): cây cấp cha tươi trước khi sửa để
    // loại trừ chính mình + con cháu dựa trên quan hệ cha con
    // hiện tại và cấp cha vừa tạo hiện đúng tên trong danh
    // sách, không dựa cây cũ từ lúc mở trang (xem openAdd).
    if (parentField) void loadParentTree();
    // dot-1945 #1: xóa form/initialForm của bản ghi trước +
    // khóa Lưu ngay khi bắt đầu nạp sửa, form chỉ hiện lại
    // khi dữ liệu của đúng editingId đã về.
    editLoadingRef.current = true;
    setEditLoading(true);
    setForm(null);
    setInitialForm({});
    setEditingId(id);
    setFieldErrors({});
    setNotice('');
    setError('');
    let src: Row = row;
    if (config.formAction && id) {
      try {
        const data = await bffGet(config.formAction, { keyValue: id });
        if (data && typeof data === 'object' && !Array.isArray(data)) src = data as Row;
      } catch (e) {
        if (editReq.current.isLatest(token)) {
          setError(friendlyErrorMessage(e, 'Không tải được bản ghi để sửa'));
        }
      }
      // dot-1938: đã bấm Sửa dòng khác/Thêm mới/Hủy trong lúc
      // chờ thì bỏ response này — form phải khớp editingId.
      if (!editReq.current.isLatest(token)) return;
    }
    if (editReq.current.isLatest(token)) {
      editLoadingRef.current = false;
      setEditLoading(false);
    }
    let init: Record<string, string> = {};
    for (const f of formFields(config.fields)) {
      // createOnly (mật khẩu) không bao giờ nạp từ bản ghi khi sửa.
      // dot-1762: defaultValue chỉ là mặc định thêm mới (HTML gốc
      // preselect/value/checked) — sửa bản ghi null không tự điền
      // jjcl=2/dwjls=1/ssbz/sfbz/mxb=1 rồi ghi đè như formSerialize
      // gốc nạp null thành rỗng/không tick (zt giữ '1', xem helper).
      const v = f.createOnly ? null : src[f.name];
      init[f.name] = editInitialValue(f, v);
    }
    // dot-1444: bản ghi thiếu ItemId thì lấy loại đang chọn như gốc;
    // có sẵn thì giữ nguyên (kể cả loại đã rời cây, không khóa sửa).
    if (config.itemsTypeFilter && !init.ItemId) init.ItemId = selectedTypeId;
    // dot-1485: ParentId '0' là gốc (ChargeCategory int?/ItemsType chuẩn
    // hóa '0' -> null ở API) — hiện lựa chọn rỗng thay vì mục lạ.
    if (parentField && init[parentField.name] === '0') init[parentField.name] = '';
    // dot-1733: nạp sửa mà điều kiện không thỏa (nhóm khác "13" mà
    // bản ghi còn ssdj cũ) thì xóa + ẩn như gốc trigger change khi
    // nạp sfdlCode; submit gửi '' xóa thật ở DB.
    init = applyConditionalClear(config.fields, init);
    setForm(init);
    setInitialForm(init);
  }

  async function submitForm() {
    if (!config.submitAction || !form || savingRef.current || editLoadingRef.current) return;
    if (actionBusyRef.current || checkSavingRef.current) return;
    setNotice('');
    setError('');
    setFieldErrors({});
    // dot-1745: field positiveInteger (zycls/mzcls/bzs SysMedicine)
    // kiểm regex /^[1-9]\d*$/ trước mọi validate khác như
    // submitForm gốc kiểm trước formValid; sai thì xóa giá trị ô
    // đó (`$("#zycls").val("")` gốc) + báo đúng message gốc, dừng
    // lưu — 0/01/1.5 không còn gửi xuống entity decimal.
    for (const f of formFields(config.fields)) {
      if (!f.positiveInteger || !isFieldVisible(f, form)) continue;
      if (f.createOnly && editingId) continue;
      if (!isPositiveInteger((form[f.name] ?? '').trim())) {
        setForm({ ...form, [f.name]: '' });
        failField(f.name, f.positiveInteger);
        return;
      }
    }
    // dot-1444: ItemId phải là loại thật chọn từ cây. Tạo mới/đổi loại
    // mà giá trị không thuộc cây (cây chưa tải xong/lỗi, giá trị lạ) đều
    // chặn trước POST; sửa mà giữ nguyên ItemId cũ ngoài cây vẫn cho qua
    // để không khóa bản ghi cũ (mirror luật email dot-455).
    if (config.itemsTypeFilter) {
      const itemId = (form.ItemId ?? '').trim();
      if (!itemId) {
        failField('ItemId', 'Vui lòng chọn loại từ điển');
        return;
      }
      if (!isKnownItemsType(treeOptions, itemId) && itemId !== (initialForm.ItemId ?? '').trim()) {
        failField('ItemId', 'Vui lòng chọn loại từ điển trong danh sách');
        return;
      }
    }
    // dot-1485: ParentId phải là cấp cha thật chọn từ cây. Giá trị lạ
    // mới đổi bị chặn trước POST; sửa giữ nguyên cha cũ ngoài cây vẫn
    // cho qua (không khóa bản ghi cũ, mirror dot-1444/email dot-455).
    // Chọn chính mình/cấp dưới bị chặn (chu trình; backend cũng chặn).
    if (parentField) {
      const f = parentField;
      const v = (form[f.name] ?? '').trim();
      const initial = (initialForm[f.name] ?? '').trim();
      if (f.required && !v) {
        failField(f.name, `Vui lòng chọn ${f.label}`);
        return;
      }
      if (v && editingId && v === editingId) {
        failField(f.name, `${f.label} không thể chọn chính bản ghi hoặc cấp dưới làm cấp cha`);
        return;
      }
      if (v && v !== initial && !isKnownParent(parentOptions, v)) {
        failField(f.name, `Vui lòng chọn ${f.label} trong danh sách`);
        return;
      }
      // Vòng 26 S1 (LC-019): cấp dưới bị chặn kể cả khi giá trị
      // không đổi so với lúc mở biểu mẫu — trước đây chu trình
      // cũ (cha là cấp dưới của chính mình) lưu nguyên trạng
      // vẫn qua; nay phải chọn cấp cha khác hoặc để trống.
      if (
        v && editingId && isKnownParent(parentOptions, v) &&
        !excludeSelfAndDescendants(parentOptions, editingId).some((o) => o.value === v)
      ) {
        failField(f.name, `${f.label} không thể chọn chính bản ghi hoặc cấp dưới làm cấp cha`);
        return;
      }
    }
    // dot-1515: mã selector đổi sang giá trị lạ (không thuộc danh sách
    // gốc) bị chặn trước POST; giữ nguyên mã cũ ngoài danh sách vẫn
    // cho qua để không khóa bản ghi cũ (mirror dot-1485).
    for (const f of codeFields) {
      if (isUnknownChangedCode(codeOptions[f.name] ?? [], initialForm[f.name], form[f.name])) {
        failField(f.name, `Vui lòng chọn ${f.label} trong danh sách`);
        return;
      }
    }
    // Vòng 42 S2: ô chọn tĩnh (options khai trong config, không
    // cây/codeSelector/loại từ điển) trước đây chỉ kiểm rỗng —
    // mã cũ ngoài options hiện ô trống mà Lưu vẫn gửi mã đó.
    // Nay đổi sang giá trị lạ ngoài options chặn trước POST như
    // codeSelector; giữ nguyên mã cũ vẫn qua (render thêm lựa
    // chọn hiện tại của bản ghi, xem lib/static-select). Field
    // ẩn theo visibleWhen gửi '' tường minh nên không xét.
    for (const f of formFields(config.fields)) {
      if (f.type !== 'select' || f.parentTree || f.codeSelector) continue;
      if (config.itemsTypeFilter && f.name === 'ItemId') continue;
      if (f.createOnly && editingId) continue;
      if (!isFieldVisible(f, form)) continue;
      if (isUnknownChangedSelect(f.options, initialForm[f.name], form[f.name])) {
        failField(f.name, `Vui lòng chọn ${f.label} trong danh sách`);
        return;
      }
    }
    const entity: Record<string, unknown> = {};
    const nested: Record<string, Record<string, unknown>> = {};
    let hasValue = false;
    for (const f of formFields(config.fields)) {
      // dot-1733: field đang ẩn theo visibleWhen (ssdj khi nhóm khác
      // "13") không validate required, gửi '' tường minh như gốc
      // post rỗng — đổi nhóm khỏi "13" khi sửa xóa thật ssdj cũ,
      // tạo mới ssdj rỗng thay vì ép chọn cấp phẫu thuật.
      if (!isFieldVisible(f, form)) {
        if (!f.createOnly && !f.submitAs && f.type !== 'password') entity[f.name] = '';
        continue;
      }
      if (f.createOnly && editingId) continue;
      // Mật khẩu không trim (khoảng trắng có thể là một phần mật khẩu).
      const v = f.type === 'password' ? (form[f.name] ?? '') : (form[f.name] ?? '').trim();
      if (f.required && v.trim() === '') {
        // dot-1525: field select/selector (jx/dlCode/…) báo "chọn" như
        // gốc required; mã cũ ngoài danh sách vẫn có giá trị nên qua.
        failField(f.name, f.type === 'select' ? `Vui lòng chọn ${f.label}` : `Vui lòng nhập ${f.label}`);
        return;
      }
      // Vòng 21 S2 (LC-055): field khai maxBytes (yfmc varchar(50))
      // vượt trần byte UTF-8 thì lỗi ngay tại ô, không POST —
      // trước đây tên có dấu 47 ký tự (>50 byte) ghi xuống DB bị
      // cắt cụt và báo sai "Không kết nối được cơ sở dữ liệu".
      // v đã trim như giá trị thật gửi đi nên số byte khớp payload.
      if (f.maxBytes !== undefined && v !== '') {
        const byteError = byteLimitError(f.label, v, f.maxBytes);
        if (byteError) {
          failField(f.name, byteError);
          return;
        }
      }
      if (f.type === 'number' && v !== '' && (!Number.isFinite(Number(v)) || (!f.allowNegative && Number(v) < 0))) {
        failField(f.name, f.allowNegative ? `Trường ${f.label} phải là số` : `Trường ${f.label} phải là số không âm`);
        return;
      }
      // dot-1886: field step '1' là số nguyên theo entity gốc
      // (px int? mọi danh mục, duration/dwjls SysChargeItemEntity
      // int?, kcyjz SysMedicinePropertyEntity int?) — input
      // number step chỉ chỉnh spinner, không có form/reportValidity
      // nên gõ 1.5 vẫn qua validate số rồi gửi Number(1.5) xuống
      // bind int? gốc. Chặn thập phân tại client, rỗng giữ nguyên
      // (xóa tùy chọn dot-1644), positiveInteger đã chặt hơn.
      if (f.type === 'number' && v !== '' && f.step === '1' && !Number.isInteger(Number(v))) {
        failField(f.name, `Trường ${f.label} phải là số nguyên`);
        return;
      }
      // dot-1896: cùng nhóm int? gốc (px mọi danh mục gồm
      // SysMedicineUsageEntity px int? — trang cách dùng thuốc
      // trước đây thiếu step '1' nên lọt cả guard dot-1886 —
      // duration/dwjls/kcyjz int?) còn trần Int32.MaxValue:
      // gõ 2147483648 vẫn là số nguyên hữu hạn không âm nên qua
      // mọi validate cũ, submit Number(...) xuống bind int? gốc
      // lỗi tràn mờ. Chặn tại client với nhãn field; rỗng giữ
      // nguyên. Loại trừ positiveInteger zycls/mzcls/bzs vì
      // entity gốc là decimal (SysMedicineEntity) + regex gốc
      // chỉ đòi nguyên dương, không có trần Int32.
      if (f.type === 'number' && v !== '' && f.step === '1' && !f.positiveInteger && Number(v) > 2147483647) {
        failField(f.name, `Trường ${f.label} vượt giới hạn số nguyên (tối đa 2147483647)`);
        return;
      }
      // dot-1906: 15 field number còn lại là decimal/decimal?
      // gốc (dj/zfbl/cxjje SysChargeItemEntity, lsj/jl/zfbl/
      // pfj/cxjje + positiveInteger zycls/mzcls/bzs
      // SysMedicineEntity, mrjl/dcxl/mbxl
      // SysMedicinePropertyEntity, sn SysChargeCategoryEntity)
      // nên dot-1896 loại trừ trần Int32 — nhưng trần
      // decimal.MaxValue 79228162514264337593543950335 vẫn
      // còn: gõ 1e29 (hoặc zfbl -1e29, zycls 30 chữ số qua
      // regex nguyên dương) là số hữu hạn nên qua mọi
      // validate cũ, submit Number(...) xuống bind decimal
      // gốc lỗi tràn mờ. Chặn >= trần tại client với nhãn
      // field (dấu >= vì Number không biểu diễn đúng trần:
      // giá trị bằng trần làm tròn thành double serialize
      // 7.922816251426434e+28 > decimal.MaxValue thật);
      // rỗng giữ nguyên đường xóa tùy chọn dot-1644.
      if (f.type === 'number' && v !== '' && (f.step !== '1' || f.positiveInteger) && Math.abs(Number(v)) >= DECIMAL_MAX_NUMBER) {
        failField(f.name, `Trường ${f.label} vượt giới hạn số thập phân (tối đa 79228162514264337593543950335)`);
        return;
      }
      // dot-1914: cùng 15 field decimal gốc còn mất chính xác
      // qua Number(v) ở payload dưới: form gốc ô text post
      // chuỗi bind decimal giữ đúng chữ số đã gõ, còn double
      // chỉ giữ ~15-17 chữ số có nghĩa nên zycls
      // 9007199254740993 (qua regex nguyên dương + dưới trần
      // dot-1906) serialize thành 9007199254740992,
      // dj 123456789.123456789 thành 123456789.12345679 —
      // ghi sai lặng lẽ. Chặn khi chuỗi đã gõ khác giá trị
      // thập phân của String(Number(v)) (xem
      // lib/decimal-precision); 1.5000/1e3/-2300/giá trị cũ
      // nạp sửa qua nguyên, rỗng giữ xóa tùy chọn dot-1644.
      if (f.type === 'number' && v !== '' && (f.step !== '1' || f.positiveInteger) && isDecimalPrecisionLost(v)) {
        failField(f.name, `Trường ${f.label} có quá nhiều chữ số thập phân, hệ thống không giữ đúng giá trị đã nhập`);
        return;
      }
      // dot-455: email rỗng vẫn được (gốc không bắt buộc); email cũ chưa
      // sửa giữ nguyên payload như trước, chỉ chặn giá trị mới sai định dạng.
      if (f.type === 'email' && v !== '' && v !== (initialForm[f.name] ?? '').trim() && !EMAIL_RE.test(v)) {
        failField(f.name, `Trường ${f.label} chưa đúng định dạng email`);
        return;
      }
      if (v !== '') {
        const value = f.type === 'number' ? Number(v) : v;
        if (f.submitAs) {
          const [outer, inner] = f.submitAs.split('.');
          if (outer && inner) (nested[outer] ??= {})[inner] = value;
        } else {
          entity[f.name] = value;
        }
        if (f.name !== 'zt' && f.type !== 'password') hasValue = true;
      }
    }
    // dot-1496: chọn rỗng xóa cấp cha khi sửa (field parentTree tùy chọn,
    // cha cũ có thật) phải gửi ParentId: null tường minh — vòng lặp trên
    // bỏ field rỗng, mà backend Ent overlay giữ cha cũ khi field vắng mặt
    // nên trước đây xóa cha không có tác dụng. Tạo mới/Organize bắt buộc/
    // cha cũ đã rỗng giữ nguyên payload (xem isParentCleared).
    if (
      parentField &&
      isParentCleared(editingId, parentField.required, initialForm[parentField.name], form[parentField.name])
    ) {
      entity[parentField.name] = null;
    }
    // dot-1533: selector mã tùy chọn (zxks, dot-1543 sqlx, dot-1552 zdlx,
    // dot-1604 kzr_gh/hsz_gh/kfzlsz_gh Ward) chọn rỗng khi sửa mà mã
    // cũ có thật → null tường minh xóa thật như gốc post rỗng;
    // vòng lặp trên bỏ field rỗng nên thiếu bước này backend giữ
    // mã cũ (mirror dot-1496). Required/tạo mới không vào đây.
    for (const f of codeFields) {
      if (isCodeSelectorCleared(editingId, f.required, initialForm[f.name], form[f.name])) {
        entity[f.name] = null;
      }
    }
    // dot-1571: field text tùy chọn (WeChat/Fax/Description Organize,
    // ShortName/Email/Memo/wb/icd10…) xóa rỗng khi sửa mà giá trị cũ
    // có thật → '' tường minh xóa thật như form gốc post rỗng; vòng
    // lặp trên bỏ field rỗng nên thiếu bước này backend Ent overlay
    // giữ giá trị cũ (mirror dot-1496/1533). Required/tạo mới/select/
    // number/date/password/zt không vào đây (xem optional-text-clear).
    for (const f of formFields(config.fields)) {
      if (isOptionalTextCleared(editingId, f, initialForm[f.name], form[f.name])) {
        entity[f.name] = '';
      }
    }
    // dot-1644: field number tùy chọn để rỗng phải ghi đè thật như
    // form gốc post rỗng — nullable (px/cxjje/dwjls/duration/mrjl/
    // kcyjz/dcxl/mbxl) sửa+xóa gửi null tường minh, còn sn (JS gốc
    // rỗng -> 0) và zfbl/pfj (decimal non-nullable) gửi 0; vòng lặp
    // trên bỏ field rỗng nên thiếu bước này backend giữ giá trị cũ
    // (mirror dot-1571, xem optional-number-clear).
    for (const f of formFields(config.fields)) {
      const clearValue = optionalNumberClearValue(editingId, f, initialForm[f.name], form[f.name]);
      if (clearValue !== undefined) entity[f.name] = clearValue;
    }
    if (!hasValue && !editingId) {
      setError('Vui lòng nhập ít nhất một trường trước khi lưu');
      return;
    }
    if (editingId) entity[idField] = editingId;
    // dot-1938: khóa Lưu đồng bộ trước await (double-click
    // không POST hai lần tạo trùng); token phiên form để
    // completion không đóng form mới mở trong lúc chờ lưu.
    savingRef.current = true;
    setSaving(true);
    const token = editReq.current.begin();
    try {
      const data = await bffPost(config.submitAction, {
        ...(editingId ? { keyValue: editingId } : {}),
        ...(config.flatSubmit ? entity : {}),
        ...nested,
        entity,
      });
      setNotice(ackMessage(data));
      if (editReq.current.isLatest(token)) {
        setForm(null);
        setEditingId('');
      }
      await reloadLatest();
      // Vòng 26 S1 (LC-019): ghi xong làm mới cây cấp cha để
      // bản ghi vừa tạo/sửa (kể cả ngừng dùng) phản ánh ngay
      // trong danh sách chọn của biểu mẫu tiếp theo.
      if (parentField) await loadParentTree();
      // Vòng 68 S3 a11y: lưu thành công gỡ nút Lưu cùng biểu
      // mẫu nên tiêu điểm rơi về body, thông báo chỉ
      // role="status" — đưa tiêu điểm về dòng thông báo như
      // lưu panel liên hệ vòng 26, chỉ khi biểu mẫu vừa lưu
      // vẫn là biểu mẫu hiện tại (không giật tiêu điểm của
      // biểu mẫu mới mở trong lúc chờ).
      if (editReq.current.isLatest(token)) {
        (noticeRef.current ?? tableRegionRef.current)?.focus();
      }
    } catch (e) {
      // Không giữ mật khẩu trong state sau khi lưu lỗi (chỉ
      // form của chính lần lưu này, không đụng form mới mở).
      if (!editReq.current.isLatest(token)) {
        setError(friendlyErrorMessage(e, 'Lưu thất bại'));
        return;
      }
      setForm((prev) => {
        if (!prev) return prev;
        const next = { ...prev };
        for (const f of formFields(config.fields)) if (f.type === 'password') next[f.name] = '';
        return next;
      });
      setError(friendlyErrorMessage(e, 'Lưu thất bại'));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  // dot-1525: nạp cây checkbox liên hệ cho 1 dòng (params = khóa dòng,
  // vd jxCode). Lỗi tải giữ panel ở trạng thái error + nút tải lại,
  // tuyệt đối không POST khi chưa ready để không xóa liên hệ cũ.
  async function loadCheckPanel(a: BaseRowAction, payload: Record<string, string>, title: string) {
    const spec = a.checkSelector;
    if (!spec) return;
    // Vòng 26 S4: mở panel lần đầu ghi nút đang giữ tiêu điểm
    // để Hủy trả tiêu điểm về đúng nút mở; tải lại trong panel
    // (checkPanel đã mở) không ghi đè bằng nút tải lại sắp gỡ.
    if (!checkPanel && typeof document !== 'undefined') {
      const active = document.activeElement;
      checkOpenerRef.current =
        active instanceof HTMLElement && active !== document.body ? active : null;
    }
    const token = checkReq.current.begin();
    setCheckState('loading');
    setCheckPanel({ action: a, payload, title, options: [], selected: [] });
    try {
      const data = await bffGet(spec.action, payload);
      // dot-1533: shape hỏng (non-array / mảng không rỗng parse 0
      // options) là lỗi tải — vào error + khóa Lưu, tuyệt đối
      // không ready với panel rỗng giả rồi lưu '' xóa hết liên hệ.
      // Cây [] thật vẫn ready (options=[] hợp lệ).
      if (!checkReq.current.isLatest(token)) return;
      const options = checkedCodeOptionsOrNull(data, spec);
      if (!options) throw new Error('Dữ liệu danh sách chọn không đúng định dạng');
      setCheckPanel({
        action: a,
        payload,
        title,
        options,
        selected: options.filter((o) => o.checked).map((o) => o.value),
      });
      setCheckState('ready');
    } catch {
      if (!checkReq.current.isLatest(token)) return;
      setCheckPanel({ action: a, payload, title, options: [], selected: [] });
      setCheckState('error');
    }
  }

  async function saveCheckPanel() {
    if (!checkPanel || checkState !== 'ready' || checkSavingRef.current) return;
    if (savingRef.current || actionBusyRef.current) return;
    const spec = checkPanel.action.checkSelector;
    if (!spec) return;
    const token = checkReq.current.begin();
    checkSavingRef.current = true;
    setCheckSaving(true);
    setNotice('');
    setError('');
    try {
      const data = await bffPost(checkPanel.action.action, {
        ...checkPanel.payload,
        [spec.name]: checkedCodesPayload(checkPanel.options, checkPanel.selected),
      });
      setNotice(ackMessage(data));
      const savedLatest = checkReq.current.isLatest(token);
      if (savedLatest) setCheckPanel(null);
      await reloadLatest();
      // Vòng 26 S4: panel đóng + bảng tải lại gỡ nút Lưu/nút
      // dòng cũ — về dòng thông báo thành công thay vì body.
      if (savedLatest) {
        checkOpenerRef.current = null;
        if (noticeRef.current && !isFocusableTarget(noticeRef.current)) {
          focusFirst([tableRegionRef.current, mainTarget()]);
        } else (noticeRef.current ?? tableRegionRef.current)?.focus();
      }
    } catch (e) {
      // Giữ panel + lựa chọn để thử lại, không mất tập đã chọn.
      // Vòng 34 S3: nút Lưu aria-disabled giữ tiêu điểm suốt
      // lúc lưu; lỗi thì về tiêu đề panel để nghe ngữ cảnh,
      // lỗi vẫn báo qua vùng role="alert".
      setError(friendlyErrorMessage(e, 'Thao tác thất bại'));
      checkHeadingRef.current?.focus();
    } finally {
      checkSavingRef.current = false;
      setCheckSaving(false);
    }
  }

  // dot-1953: action/xóa thành công trên chính bản ghi đang
  // mở form/panel thì đóng editor cũ — trước đây xóa A xong
  // form A vẫn mở, Lưu POST update bản ghi đã xóa (hồi sinh/
  // lỗi mờ); UpdateZt A xong form cũ Lưu ghi đè zt mới;
  // panel liên hệ của dòng đã xóa vẫn lưu được. Panel khớp
  // theo payload (keyValue=id hoặc field cùng tên như jxCode).
  function closeEditorsFor(id: string, row?: Row) {
    if (id && editingId === id) {
      editReq.current.invalidate();
      editLoadingRef.current = false;
      setEditLoading(false);
      setForm(null);
      setInitialForm({});
      setEditingId('');
    }
    if (
      checkPanel &&
      Object.entries(checkPanel.payload).some(([k, v]) => {
        const pv = v.trim();
        return pv !== '' && (pv === id || (row !== undefined && rowIdentity(row[k]) === pv));
      })
    ) {
      checkReq.current.invalidate();
      setCheckPanel(null);
    }
  }

  async function runAction(a: BaseRowAction, row?: Row, confirmed = false) {
    // dot-1945: đang có action/delete POST chờ thì bỏ qua
    // (không hiện confirm/prompt lần hai, không POST trùng).
    if (actionBusyRef.current) return;
    if (savingRef.current || checkSavingRef.current) return;
    if (!confirmed && pendingConfirmRef.current) return;
    const payload: Record<string, unknown> = {};
    for (const [param, src] of Object.entries(a.params ?? {})) {
      payload[param] = src.startsWith('=') ? src.slice(1) : row ? rowIdentity(row[src]) : '';
    }
    // dot-2054: param từ dòng thiếu/rác (id object/bool/Infinity
    // -> '') không POST ghi keyValue rỗng; chặn trước confirm/
    // prompt. Toolbar không dòng + param literal giữ nguyên.
    if (
      row &&
      Object.entries(a.params ?? {}).some(
        ([param, src]) => !src.startsWith('=') && !payload[param],
      )
    ) {
      setNotice('');
      setError('Bản ghi thiếu mã để thực hiện thao tác. Vui lòng tải lại danh sách rồi thử lại.');
      return;
    }
    if (a.confirm && !confirmed) {
      pendingConfirmRef.current = true;
      setPendingConfirm({ kind: 'action', action: a, row });
      return;
    }
    if (a.checkSelector) {
      const params = checkSelectorParams(payload); // dot-2064
      if (Object.values(params).some((v) => !v || v === '—')) {
        setNotice('');
        setError('Bản ghi thiếu mã để mở danh sách chọn');
        return;
      }
      const titleField = a.checkSelector.rowTitleField;
      const title = titleField && row ? fmt(row[titleField] ?? '').trim() : '';
      setNotice('');
      setError('');
      await loadCheckPanel(a, params, title && title !== '—' ? title : '');
      return;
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
    // Khóa đồng bộ trước await (xác nhận qua hộp thoại ocean đã
    // xong trước khi tới đây, prompt ở trên đồng bộ nên
    // double-click không lọt qua khe này).
    actionBusyRef.current = true;
    setActionBusy(true);
    try {
      const data = await bffPost(a.action, payload);
      setNotice(ackMessage(data));
      if (row) closeEditorsFor(rowIdentity(row[idField]) || rowIdentity(row.Id) || rowIdentity(row.id), row);
      // Vòng 14 S3 (LC-038/039): nút hàng cấp/thu quyền mọi cơ sở
      // ghi xong phải báo cho danh sách tích ủy quyền cùng trang
      // (/ung-dung/co-so mục 01) tải lại checkstate thật; trước đây
      // lưới chỉ tự tải lại, ô tích phía trên giữ trạng thái cũ và
      // lưu tiếp sẽ ghi đè kết quả vừa cấp/thu.
      if (isAppOrgAuthAllAction(a.action) && typeof payload.keyValue === 'string') {
        const detail: AppOrgAuthChangedDetail = {
          action: a.action,
          keyValue: payload.keyValue,
        };
        window.dispatchEvent(
          new CustomEvent<AppOrgAuthChangedDetail>(APP_ORG_AUTH_CHANGED_EVENT, { detail }),
        );
      }
      await reloadLatest();
      // Vòng 26 S1 (LC-019): thao tác dòng (đổi trạng thái…)
      // xong cũng làm mới cây cấp cha như đường lưu biểu mẫu.
      if (parentField) await loadParentTree();
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Thao tác thất bại'));
    } finally {
      actionBusyRef.current = false;
      setActionBusy(false);
    }
  }

  async function deleteRow(row: Row, confirmed = false) {
    if (!config.deleteAction || actionBusyRef.current) return;
    if (savingRef.current || checkSavingRef.current) return;
    if (!confirmed && pendingConfirmRef.current) return;
    const id = rowIdentity(row[idField]) || rowIdentity(row.Id) || rowIdentity(row.id);
    // dot-2054: id thiếu/rác không confirm/POST xóa keyValue rỗng.
    if (!id) {
      setNotice('');
      setError('Không xác định được bản ghi để xóa. Vui lòng tải lại danh sách rồi thử lại.');
      return;
    }
    if (!confirmed) {
      pendingConfirmRef.current = true;
      setPendingConfirm({ kind: 'delete', row });
      return;
    }
    setNotice('');
    setError('');
    actionBusyRef.current = true;
    setActionBusy(true);
    try {
      const data = await bffPost(config.deleteAction, { keyValue: id, entity: { [idField]: id } });
      setNotice(ackMessage(data));
      closeEditorsFor(id, row);
      await reloadLatest();
      // Vòng 26 S1 (LC-019): xóa xong làm mới cây cấp cha,
      // không để lựa chọn cha đã xóa còn trong danh sách.
      if (parentField) await loadParentTree();
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Xóa thất bại'));
    } finally {
      actionBusyRef.current = false;
      setActionBusy(false);
    }
  }

  const hasRowButtons = Boolean(config.submitAction || config.deleteAction || config.rowActions?.length);
  // Vòng 21 S4: nhãn loại liên hệ dùng trong callback map ô chọn,
  // nơi TypeScript không giữ thu hẹp checkSelector của panel.
  const checkSelectorLabel = checkPanel?.action.checkSelector?.label ?? '';
  // dot-1485: lựa chọn cấp cha khi sửa loại chính mình + cấp dưới.
  const parentSelectOptions = excludeSelfAndDescendants(parentOptions, editingId);
  // dot-3351: trạng thái lọc/rỗng/dirty suy từ dữ liệu thật hiện tại.
  const hasFilter = hasActiveCrudFilter(keyword, search, searchDefaults(config.searchFields), ['itemId']);
  const emptyState = crudEmptyState({
    needsType: Boolean(config.itemsTypeFilter && !selectedTypeId),
    loadFailed,
    hasFilter,
  });
  const formDirty = isCrudFormDirty(form, initialForm);
  // dot-3351: xóa điều kiện lọc thật (giữ loại từ điển đang chọn),
  // tải lại trang 1 với mặc định của config.
  function clearFilter() {
    // Vòng 34 S3: nút Xóa lọc aria-disabled khi đang tải.
    if (loading) return;
    if (!requireType()) return;
    const defaults = searchDefaults(config.searchFields);
    const nextSearch = config.itemsTypeFilter ? { ...defaults, itemId: selectedTypeId } : defaults;
    setKeyword('');
    setSearch(nextSearch);
    setPage(1);
    void load(1, '', nextSearch);
    // Vòng 68 S3 a11y: nút Xóa điều kiện lọc tự gỡ khi hết
    // lọc (cả nút ở trạng thái rỗng trong bảng) nên tiêu điểm
    // rơi về body — trả về ô từ khóa để lọc tiếp, cấu hình ẩn
    // ô từ khóa thì về vùng bảng cuộn ngang.
    // Vòng 80 S3 a11y: không có ô từ khóa và vùng bảng cũng
    // ẩn/inert/aria-hidden thì lùi main.
    if (!keywordInputRef.current && !isFocusableTarget(tableRegionRef.current)) {
      focusFirst([mainTarget()]);
      return;
    }
    if (keywordInputRef.current && !isFocusableTarget(keywordInputRef.current)) {
      focusFirst([tableRegionRef.current, mainTarget()]);
    } else if (keywordInputRef.current) keywordInputRef.current.focus();
    else tableRegionRef.current?.focus();
  }

  return (
    <section aria-label={config.title} className="his-crud mt-4 w-full min-w-0 max-w-none bg-white text-[#1f2a33]">
      <h2 className="break-words text-lg font-bold text-[#1f2a33] [overflow-wrap:anywhere]">{config.title}</h2>
      <p className="mt-1 break-words text-sm leading-6 text-[#425466] [overflow-wrap:anywhere]">{config.description}</p>
      {config.note ? (
        <p className="mt-2 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm font-medium text-[#1f2a33] forced-colors:border-l-[Highlight]">
          {config.note}
        </p>
      ) : null}
      {error ? (
        <div className="mt-3 flex w-full min-w-0 max-w-none flex-wrap items-center gap-2 rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-sm font-bold leading-relaxed text-red-800 shadow-none [&_[role=alert]]:!border-l-0 [&_[role=alert]]:!pl-0 forced-colors:border-l-[Highlight]">
          {/* Vòng 51 S3 a11y: role="alert" chỉ bọc câu chữ lỗi, nút tải lại nằm ngoài vùng live assertive.
              Vòng 59 S2 mẫu 3: hộp lỗi trắng vạch trái đỏ, bỏ viền
              hồng mỏng border-red-200; globals.css gắn vạch trái
              currentColor + đệm trái cho mọi [role='alert'] trong
              main nên span lỗi lồng trong hộp thành vạch đỏ thứ
              hai — gỡ bằng variant [&_[role=alert]]:!border-l-0
              !pl-0 như hộp tra cứu chẩn đoán vòng 58. */}
          <span role="alert" className="min-w-0 flex-1 basis-64 break-words [overflow-wrap:anywhere]">{error}</span>
          {loadFailed ? (
            <button
              type="button"
              ref={listRetryRef}
              className={btnGhostCls}
              aria-disabled={loading}
              // Vòng 60 S3 (a11y, nhãn trong tên WCAG 2.5.3):
              // chữ trên nút đổi thành "Đang tải lại…" khi bận
              // nên tên truy cập đổi theo cùng điều kiện.
              aria-label={loading ? `Đang tải lại… — ${config.title}` : `Tải lại danh sách ${config.title}`}
              aria-busy={loading || undefined}
              onClick={() => {
                if (loading) return;
                if (lastLoadRef.current) { pendingListRetryFocusRef.current = true; void reloadLatest(); }
                else if (requireType()) { pendingListRetryFocusRef.current = true; void load(1, keyword, search); }
              }}
            >
              {loading ? 'Đang tải lại…' : 'Tải lại danh sách'}
            </button>
          ) : null}
        </div>
      ) : null}
      {/* Vòng 86 S3 a11y: đích tiêu điểm chương trình thêm lớp kiểu viền solid ở nhánh focus: — lớp độ dày/màu sẵn có không tự vẽ viền khi tiêu điểm không phải focus-visible (sau bấm chuột), kể cả forced-colors. */}
      {notice ? (
        <p ref={noticeRef} tabIndex={-1} role="status" className="mt-3 flex min-h-[44px] items-center rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm font-medium text-[#003087] focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] forced-colors:border-l-[Highlight]">
          {notice}
        </p>
      ) : null}

      {config.itemsTypeFilter ? (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          {/* Vòng 92 S3 a11y: lỗi đích aria-describedby nằm ngoài label (label chỉ bọc tiêu đề + ô chọn) để chữ lỗi không lọt vào tên truy cập rồi bị đọc lặp; khối bọc giữ nguyên lớp/hình học của label cũ. */}
          <div className="min-w-0 flex-1 basis-64 text-sm font-medium text-[#1f2a33]">
            <label htmlFor={`${formIdPrefix}-items-type`}>
              Loại từ điển <span aria-hidden="true" className="font-bold text-[#003087]">*</span>
            <select
              id={`${formIdPrefix}-items-type`}
              ref={typeSelectRef}
              aria-label="Loại từ điển"
              aria-required="true"
              aria-invalid={typeError ? true : undefined}
              aria-describedby={typeError ? `${formIdPrefix}-items-type-error` : undefined}
              className={inputCls + (typeError ? inputErrorCls : '')}
              value={selectedTypeId}
              aria-disabled={treeState !== 'ready' || treeOptions.length === 0}
              onChange={(e) => chooseType(e.target.value)}
            >
              <option value="">
                {treeState === 'loading'
                  ? 'Đang tải cây loại từ điển…'
                  : '— Chọn loại từ điển —'}
              </option>
              {treeOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            </label>
            {typeError ? (
              <span id={`${formIdPrefix}-items-type-error`} className="mt-1 block text-sm font-medium text-red-700">
                {typeError}
              </span>
            ) : null}
          </div>
          {treeState === 'error' ? (
            <>
              <p role="alert" className="min-w-0 flex-1 basis-64 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm font-medium text-[#003087] forced-colors:border-l-[Highlight]">
                <span className="text-[#1f2a33]">Không tải được cây loại từ điển. Vui lòng thử tải lại; danh sách mục chỉ hiện sau khi chọn được loại.</span>
              </p>
              <button type="button" ref={treeRetryRef} className={btnGhostCls} aria-label={`Tải lại cây loại từ điển — ${config.title}`} onClick={() => { pendingTreeFocusRef.current = true; void loadTree(); }}>
                Tải lại cây loại từ điển
              </button>
            </>
          ) : treeState === 'ready' && treeOptions.length === 0 ? (
            <p ref={treeEmptyRef} tabIndex={-1} role="status" className="min-w-0 flex-1 basis-64 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm font-medium text-[#003087] focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] forced-colors:border-l-[Highlight]">
              <span className="text-[#1f2a33]">Chưa có loại từ điển nào đang dùng để chọn.</span>
            </p>
          ) : null}
        </div>
      ) : null}

      {parentField && parentState === 'error' ? (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <p role="alert" className="min-w-0 flex-1 basis-64 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm font-medium text-[#003087] forced-colors:border-l-[Highlight]">
            <span className="text-[#1f2a33]">Không tải được cây cấp cha. Danh sách vẫn xem được; khi sửa, cấp cha hiện tại được giữ nguyên cho tới khi tải lại được cây.</span>
          </p>
          <button type="button" ref={parentRetryRef} className={btnGhostCls} aria-label={`Tải lại cây cấp cha — ${config.title}`} onClick={() => { pendingParentFocusRef.current = true; void loadParentTree(); }}>
            Tải lại cây cấp cha
          </button>
        </div>
      ) : parentField && parentState === 'ready' && parentOptions.length === 0 ? (
        <p role="status" className="mt-3 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm font-medium text-[#003087] forced-colors:border-l-[Highlight]">
          <span className="text-[#1f2a33]">Chưa có cấp cha nào đang dùng để chọn.</span>
        </p>
      ) : null}

      {codeFields.some((f) => codeStates[f.name] === 'error') ? (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <p role="alert" className="min-w-0 flex-1 basis-64 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm font-medium text-[#003087] forced-colors:border-l-[Highlight]">
            <span className="text-[#1f2a33]">Không tải được danh sách chọn ({codeFields.filter((f) => codeStates[f.name] === 'error').map((f) => f.label).join(', ')}). Danh sách vẫn xem được; khi sửa, giá trị hiện tại được giữ nguyên cho tới khi tải lại được danh sách.</span>
          </p>
          <button type="button" ref={codeRetryRef} className={btnGhostCls} aria-label={`Tải lại danh sách chọn ${codeFields.filter((f) => codeStates[f.name] === 'error').map((f) => f.label).join(', ')} — ${config.title}`} onClick={() => { pendingCodeFocusRef.current = true; void loadCodeSelectors(); }}>
            Tải lại danh sách chọn
          </button>
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-end gap-2">
        {!config.hideKeyword ? (
          <label className="min-w-0 flex-1 basis-48 text-sm font-medium text-[#1f2a33]">
            Từ khóa
            <input
              ref={keywordInputRef}
              type="search"
              name="keyword"
              aria-label="Từ khóa tìm kiếm"
              autoComplete="off"
              enterKeyHint="search"
              className={inputCls}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && requireType()) { setPage(1); void load(1, keyword, search); } }}
              placeholder={config.keywordPlaceholder ?? 'Tìm theo mã / tên'}
            />
          </label>
        ) : null}
        {(config.searchFields ?? []).map((f) => (
          <label key={f.name} className="min-w-0 flex-1 basis-40 text-sm font-medium text-[#1f2a33]">
            {f.label}
            {f.type === 'select' || f.codeSelector ? (
              <select
                aria-label={f.label}
                className={inputCls}
                value={search[f.name] ?? f.defaultValue ?? ''}
                onChange={(e) => {
                  const nextSearch = { ...search, [f.name]: e.target.value };
                  setSearch(nextSearch);
                  if (f.autoSearch && requireType()) {
                    setPage(1);
                    void load(1, keyword, nextSearch);
                  }
                }}
              >
                {(f.options ?? [{ value: '', label: 'Tất cả' }]).map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
                {f.codeSelector
                  ? (codeOptions[f.name] ?? [])
                      .filter((o) => o.value !== '')
                      .map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))
                  : null}
              </select>
            ) : (
              <input
                aria-label={f.label}
                name={f.name}
                autoComplete="off"
                enterKeyHint="search"
                className={inputCls}
                value={search[f.name] ?? ''}
                onChange={(e) => setSearch({ ...search, [f.name]: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter' && requireType()) { setPage(1); void load(1, keyword, search); } }}
                placeholder={f.placeholder ?? f.label}
              />
            )}
          </label>
        ))}
        <button
          type="button"
          className={btnCls}
          aria-disabled={loading}
          // Vòng 60 S3 (a11y): tên theo chữ bận "Đang tìm…".
          aria-label={loading ? `Đang tìm… trong ${config.title}` : `Tìm kiếm trong ${config.title}`}
          aria-busy={loading || undefined}
          onClick={() => {
            if (loading) return;
            if (!requireType()) return;
            setPage(1);
            void load(1, keyword, search);
          }}
        >
          {loading ? 'Đang tìm…' : 'Tìm kiếm'}
        </button>
        {hasFilter ? (
          <button type="button" className={btnGhostCls} aria-disabled={loading} aria-label={`Xóa điều kiện lọc ${config.title}`} onClick={clearFilter}>
            Xóa điều kiện lọc
          </button>
        ) : null}
        {config.submitAction ? (
          <button type="button" ref={addButtonRef} className={btnGhostCls} aria-disabled={writeBusy} aria-label={`Thêm mới ${config.title}`} onClick={openAdd}>
            Thêm mới
          </button>
        ) : null}
        {(config.toolbarActions ?? []).map((a) => (
          <button key={a.action + a.label} type="button" className={btnGhostCls} aria-disabled={writeBusy} aria-label={`${a.label} — ${config.title}`} onClick={() => void runAction(a)}>
            {a.label}
          </button>
        ))}
      </div>

      {/* Vòng 17 S4: gợi ý vuốt ngang chỉ hiện trên điện thoại hẹp. */}
      <p className="his-table-hint">
        <span aria-hidden="true">↔</span>
        Bảng có thể vuốt ngang trên điện thoại để xem thêm cột.
      </p>
      <div ref={tableRegionRef} aria-busy={loading || undefined} role="region" aria-label={`Bảng dữ liệu: ${config.title}`} tabIndex={0} className={`mt-3 ${mau3TableCls}`}>
        <table className="min-w-[560px] w-full bg-white text-left text-sm">
          <caption className="sr-only">{config.title}</caption>
          <thead className="bg-[#f0f4f5] text-[#1f2a33]">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className="whitespace-nowrap border-b border-[#d0d7de] bg-[#f0f4f5] px-3 py-3 text-left font-bold text-[#1f2a33]">{c.label}</th>
              ))}
              {hasRowButtons ? <th scope="col" className="whitespace-nowrap border-b border-[#d0d7de] bg-[#f0f4f5] px-3 py-3 text-left font-bold text-[#1f2a33]">Thao tác</th> : null}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              // Vòng 48 S2 a11y: role="status" không gắn thẳng lên
              // td — ghi đè vai trò ô bảng (cell) làm mất ngữ nghĩa
              // bảng khi điều hướng bằng trình đọc màn hình; vùng
              // trạng thái lịch sự nằm ở span trong ô, ô giữ nguyên
              // vai trò gốc. Vùng bảng đã có aria-busy khi đang tải.
              // Vòng 74 S2 mẫu 3: ô đang tải căn trái trên nền trắng như ô rỗng, bỏ căn giữa.
              <tr><td className="bg-white px-3 py-6 text-left text-sm text-[#425466]" colSpan={columns.length + 1}><span role="status" aria-live="polite"><span className="his-crud-spinner" aria-hidden="true" />Đang tải dữ liệu thật…</span></td></tr>
            ) : rows.length === 0 ? (
              <tr>
                {/* Vòng 63 S2 mẫu 3: ô rỗng căn trái trên nền trắng
                    như hộp rỗng các vòng 55–62, nút hành động căn
                    trái — bỏ chữ/nút căn giữa giữa bảng. */}
                <td className="bg-white px-3 py-6 text-left text-sm text-[#425466]" colSpan={columns.length + 1}>
                  {emptyState === 'needs-type'
                    ? 'Vui lòng chọn loại từ điển để xem các mục của loại đó.'
                    : emptyState === 'load-error'
                      ? 'Không tải được danh sách. Vui lòng kiểm tra kết nối rồi bấm “Tải lại danh sách”.'
                      : emptyState === 'filtered'
                        ? 'Không tìm thấy bản ghi phù hợp với điều kiện lọc hiện tại.'
                        : 'Chưa có dữ liệu.'}
                  {emptyState === 'load-error' ? (
                    <span className="mt-3 flex justify-start">
                      <button
                        type="button"
                        className={btnGhostCls}
                        aria-disabled={loading}
                        aria-label={`Tải lại danh sách ${config.title}`}
                        aria-busy={loading || undefined}
                        onClick={() => {
                          if (loading) return;
                          if (lastLoadRef.current) { pendingListRetryFocusRef.current = true; void reloadLatest(); }
                          else if (requireType()) { pendingListRetryFocusRef.current = true; void load(1, keyword, search); }
                        }}
                      >
                        Tải lại danh sách
                      </button>
                    </span>
                  ) : emptyState === 'filtered' ? (
                    <span className="mt-3 flex justify-start">
                      <button type="button" className={btnGhostCls} aria-label={`Xóa điều kiện lọc ${config.title}`} onClick={clearFilter}>
                        Xóa điều kiện lọc
                      </button>
                    </span>
                  ) : emptyState === 'empty' && config.submitAction ? (
                    <span className="mt-3 flex justify-start">
                      <button type="button" className={btnCls} aria-disabled={writeBusy} aria-label={`Thêm mới ${config.title}`} onClick={openAdd}>
                        Thêm mới
                      </button>
                    </span>
                  ) : null}
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr key={rowIdentity(row[idField]) || i} className="border-t border-[#e5e9ec] bg-white hover:bg-[#f0f4f5]">
                  {columns.map((c) => (
                    <td key={c.key} className="max-w-[240px] break-words px-3 py-2 align-middle text-[#1f2a33] [overflow-wrap:anywhere]">
                      <EmptyCellText srText={`Chưa có dữ liệu: ${c.label}`} text={c.parentTree
                        ? parentState === 'ready'
                          ? parentDisplayLabel(parentOptions, row[c.key])
                          : !row[c.key] || row[c.key] === '0'
                            ? '—'
                            : parentState === 'error'
                              ? 'Chưa tải được cấp cha'
                              : 'Đang tải cấp cha…'
                        : c.codeSelector
                          ? codeStates[c.key] === 'ready'
                            ? codeDisplayLabel(codeOptions[c.key] ?? [], row[c.key])
                            : cellDisplayValue({ name: c.key, valueLabels: c.valueLabels, displayDecimals: c.displayDecimals }, row[c.key])
                          : config.itemsTypeFilter && c.key === 'ItemId'
                            ? itemsTypeDisplayLabel(treeOptions, row[c.key])
                            : cellDisplayValue({ name: c.key, valueLabels: c.valueLabels, displayDecimals: c.displayDecimals }, c.derived ? derivedColumnValue(c.derived, row) : row[c.key])} />
                    </td>
                  ))}
                  {hasRowButtons ? (
                    <td className="whitespace-nowrap px-3 py-2 align-middle">
                      <div className="flex flex-wrap gap-2">
                        {config.submitAction ? (
                          <button type="button" className={btnGhostCls} aria-disabled={writeBusy || rowAllowEdit(config.fields, row) === false} title={rowAllowEdit(config.fields, row) === false ? 'Không được sửa' : undefined} aria-label={crudRowActionLabel('Sửa', config.title, row, columns.map((c) => c.key), idField, `dòng ${i + 1} trên trang ${page} của bảng`) + (rowAllowEdit(config.fields, row) === false ? ' (không được sửa)' : '')} onClick={() => void openEdit(row)}>Sửa</button>
                        ) : null}
                        {(config.rowActions ?? []).map((a) => (
                          <button key={a.action + a.label} type="button" className={btnGhostCls} aria-disabled={writeBusy} aria-label={crudRowActionLabel(a.label, config.title, row, columns.map((c) => c.key), idField, `dòng ${i + 1} trên trang ${page} của bảng`)} onClick={() => void runAction(a, row)}>
                            {a.label}
                          </button>
                        ))}
                        {config.deleteAction ? (
                          <button type="button" className={btnDangerCls} aria-disabled={writeBusy} aria-label={crudRowActionLabel('Xóa', config.title, row, columns.map((c) => c.key), idField, `dòng ${i + 1} trên trang ${page} của bảng`)} onClick={() => void deleteRow(row)}>Xóa</button>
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
        <p className="mt-1 text-sm text-[#425466]">
          Hiển thị {columns.length} cột đầu trên tổng {inferredKeys.length} cột dữ liệu gốc.
        </p>
      ) : null}

      <nav aria-label={`Phân trang ${config.title}`} className="mt-3 flex flex-wrap items-center gap-2 text-sm text-[#425466]">
        <span role="status" aria-live="polite" className="inline-flex min-h-[44px] items-center px-1 py-2 font-semibold tabular-nums text-[#1f2a33]">
          Tổng {total.toLocaleString('vi-VN')} bản ghi — trang {page.toLocaleString('vi-VN')}/{totalPages.toLocaleString('vi-VN')}
        </span>
        <button
          type="button"
          className={btnGhostCls}
          aria-disabled={page <= 1 || loading}
          aria-label={page <= 1 ? `Trang trước — đã ở trang đầu tiên, không có trang trước — ${config.title}` : `Trang trước, tới trang ${page - 1} — ${config.title}`}
          onClick={() => {
            if (page <= 1 || loading) return;
            const p = page - 1;
            setPage(p);
            void load(p, keyword, search);
          }}
        >
          Trang trước
        </button>
        <button
          type="button"
          className={btnGhostCls}
          aria-disabled={page >= totalPages || loading}
          aria-label={page >= totalPages ? `Trang sau — đã ở trang cuối cùng, không có trang sau — ${config.title}` : `Trang sau, tới trang ${page + 1} — ${config.title}`}
          onClick={() => {
            if (page >= totalPages || loading) return;
            const p = page + 1;
            setPage(p);
            void load(p, keyword, search);
          }}
        >
          Trang sau
        </button>
      </nav>

      {checkPanel && checkPanel.action.checkSelector ? (
        <div
          className="mt-4 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white p-4 shadow-none forced-colors:border-l-[Highlight]"
          role="region"
          aria-label={`${checkPanel.action.label}${checkPanel.title ? ` — ${checkPanel.title}` : ''}`}
        >
          <h3 ref={checkHeadingRef} tabIndex={-1} className="rounded-sm text-base font-semibold text-[#1f2a33] focus:outline-2 focus:outline-offset-2 focus:outline-[#003087] focus:forced-colors:outline-[Highlight] focus:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight]">
            {checkPanel.action.label}
            {checkPanel.title ? ` — ${checkPanel.title}` : ''}
          </h3>
          <p className="mt-1 text-sm text-[#425466]">
            Chọn {checkPanel.action.checkSelector.label.toLowerCase()} đang dùng cho bản ghi này.
            Lưu sẽ ghi đúng các mục đã chọn như hệ thống gốc; bỏ chọn hết là bỏ hết liên hệ.
          </p>
          {checkState === 'loading' ? (
            <p className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none forced-colors:border-l-[Highlight]" role="status">
              <span className="min-w-0 break-words text-[#1f2a33] [overflow-wrap:anywhere]">Đang tải danh sách {checkPanel.action.checkSelector.label.toLowerCase()}…</span>
            </p>
          ) : checkState === 'error' ? (
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <p role="alert" className="min-w-0 flex-1 basis-64 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm font-medium text-[#003087] forced-colors:border-l-[Highlight]">
                <span className="text-[#1f2a33]">Không tải được danh sách {checkPanel.action.checkSelector.label.toLowerCase()}.
                Liên hệ hiện tại được giữ nguyên; tải lại được danh sách mới lưu được.</span>
              </p>
              <button
                type="button"
                ref={checkRetryRef}
                className={formBtnGhostCls}
                aria-label={`Tải lại danh sách chọn ${checkPanel.action.checkSelector.label.toLowerCase()}${checkPanel.title ? ` — ${checkPanel.title}` : ''}`}
                onClick={() => {
                  pendingCheckFocusRef.current = true;
                  void loadCheckPanel(checkPanel.action, checkPanel.payload, checkPanel.title);
                }}
              >
                Tải lại danh sách chọn
              </button>
            </div>
          ) : checkPanel.options.length === 0 ? (
            <p className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none forced-colors:border-l-[Highlight]">
              <span className="min-w-0 break-words text-[#1f2a33] [overflow-wrap:anywhere]">Chưa có {checkPanel.action.checkSelector.label.toLowerCase()} nào đang dùng trong danh mục.</span>
            </p>
          ) : (
            <>
              <p className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none forced-colors:border-l-[Highlight]" role="status">
                <span className="min-w-0 break-words tabular-nums text-[#1f2a33] [overflow-wrap:anywhere]">Đã chọn {checkPanel.selected.length.toLocaleString('vi-VN')}/{checkPanel.options.length.toLocaleString('vi-VN')} mục.</span>
              </p>
              <div role="region" aria-label={`Danh sách chọn ${checkPanel.action.checkSelector.label.toLowerCase()}, cuộn để xem thêm mục`} tabIndex={0} className="mt-2 grid max-h-72 grid-cols-1 gap-1 overflow-y-auto rounded-sm border border-[#d0d7de] bg-white p-1 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] sm:grid-cols-2 lg:grid-cols-3">
                {checkPanel.options.map((o) => (
                  <label
                    key={o.value}
                    className={`flex min-h-[44px] min-w-[44px] ${checkSaving ? 'cursor-not-allowed forced-colors:!text-[GrayText]' : 'cursor-pointer'} items-center gap-2 rounded-sm px-2 py-1 text-sm text-[#1f2a33] transition hover:bg-[#f0f4f5] focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[#003087] focus-within:forced-colors:outline-[Highlight] has-[:checked]:bg-[#f0f4f5] has-[:checked]:font-semibold has-[:checked]:forced-colors:outline-2 has-[:checked]:forced-colors:outline has-[:checked]:forced-colors:-outline-offset-2 has-[:checked]:forced-colors:outline-[Highlight]`}
                  >
                    <input
                      type="checkbox"
                      aria-label={`${o.label} (${checkSelectorLabel}${checkPanel.title ? ` — ${checkPanel.title}` : ''})`}
                      className="h-5 w-5 shrink-0 accent-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] aria-disabled:cursor-not-allowed aria-disabled:opacity-70 aria-disabled:forced-colors:accent-[GrayText] aria-disabled:forced-colors:opacity-100"
                      checked={checkPanel.selected.includes(o.value)}
                      aria-disabled={checkSaving}
                      onChange={(e) => {
                        // Vòng 34 S3: ô tích aria-disabled khi
                        // đang lưu — đổi lựa chọn lúc đó no-op.
                        if (checkSaving) return;
                        setCheckPanel({
                          ...checkPanel,
                          selected: e.target.checked
                            ? [...checkPanel.selected, o.value]
                            : checkPanel.selected.filter((v) => v !== o.value),
                        });
                      }}
                    />
                    <span className="min-w-0 break-words">{o.label}</span>
                  </label>
                ))}
              </div>
            </>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={formBtnCls}
              // Vòng 60 S3 (a11y): tên theo chữ bận "Đang lưu…".
              aria-label={checkSaving ? `Đang lưu… — liên hệ ${checkSelectorLabel.toLowerCase()}` : `Lưu liên hệ ${checkSelectorLabel.toLowerCase()}${checkPanel.title ? ` — ${checkPanel.title}` : ''}`}
              aria-disabled={checkState !== 'ready' || checkSaving || saving || actionBusy}
              aria-busy={checkSaving || undefined}
              onClick={() => void saveCheckPanel()}
            >
              {checkSaving ? 'Đang lưu…' : 'Lưu liên hệ'}
            </button>
            <button
              type="button"
              className={formBtnGhostCls}
              aria-label={`Hủy chọn liên hệ ${checkSelectorLabel.toLowerCase()}${checkPanel.title ? ` — ${checkPanel.title}` : ''}`}
              aria-disabled={checkSaving}
              onClick={() => {
                // Vòng 34 S3: Hủy aria-disabled khi đang lưu
                // liên hệ — bấm lúc đó không đóng panel.
                if (checkSaving) return;
                checkReq.current.invalidate();
                setCheckPanel(null);
                // Vòng 26 S4: nút Hủy tự gỡ cùng panel — trả
                // tiêu điểm về nút mở panel, nút mở đã rời DOM
                // (vd qua hộp xác nhận) thì về vùng bảng.
                const opener = checkOpenerRef.current;
                checkOpenerRef.current = null;
                if (opener?.isConnected && !isFocusableTarget(opener)) {
                  focusFirst([tableRegionRef.current, mainTarget()]);
                } else if (opener?.isConnected) opener.focus();
                // Vòng 80 S3 a11y: nút mở đã rời DOM và vùng
                // bảng ẩn/inert/aria-hidden thì lùi main.
                else if (!isFocusableTarget(tableRegionRef.current)) focusFirst([mainTarget()]);
                else tableRegionRef.current?.focus();
              }}
            >
              Hủy
            </button>
          </div>
        </div>
      ) : null}

      {editLoading ? (
        <p role="status" className="mt-4 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-sm font-medium leading-relaxed text-[#003087] shadow-none forced-colors:border-l-[Highlight]">
          <span className="min-w-0 break-words text-[#1f2a33] [overflow-wrap:anywhere]">Đang tải bản ghi để sửa…</span>
        </p>
      ) : null}

      {form && config.submitAction ? (
        <div role="region" aria-label={`${editingId ? 'Sửa' : 'Thêm mới'} ${config.title}`} className="mt-4 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white p-4 shadow-none forced-colors:border-l-[Highlight]">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="text-base font-semibold text-[#1f2a33]">
              {editingId ? 'Sửa bản ghi' : 'Thêm mới'}
            </h3>
            {formDirty ? (
              <span role="status" className="text-sm font-medium text-[#425466]">
                Có thay đổi chưa lưu
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-[#425466]">
            Trường có dấu <span aria-hidden="true" className="font-bold text-[#003087]">*</span> là bắt buộc.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {formFields(config.fields).filter((f) => isFieldVisible(f, form)).map((f) => (
              // Vòng 92 S3 a11y: lỗi đích aria-describedby nằm
              // ngoài label (label chỉ bọc tiêu đề + điều khiển,
              // ô tích trạng thái vẫn trong label giữ đích chạm
              // 44px) để chữ lỗi không lọt vào tên truy cập của
              // trường rồi bị đọc lặp; khối bọc giữ nguyên lớp/
              // hình học của label cũ.
              <div key={f.name} className={`min-w-0 text-sm font-medium text-[#1f2a33]${f.type === 'textarea' ? ' sm:col-span-2 lg:col-span-3' : ''}`}>
              <label htmlFor={crudFieldDomId(formIdPrefix, f.name)}>
                {f.label}
                {f.required ? <span aria-hidden="true" className="font-bold text-[#003087]"> *</span> : null}
                {f.createOnly && editingId ? (
                  <input id={crudFieldDomId(formIdPrefix, f.name)} className={formInputCls} type="password" value="******" readOnly aria-disabled="true" aria-label={`${f.label} (không đổi khi sửa)`} />
                ) : f.type === 'textarea' ? (
                  <textarea id={crudFieldDomId(formIdPrefix, f.name)} rows={3} className={formInputCls + (fieldErrors[f.name] ? inputErrorCls : '')} value={form[f.name] ?? ''} placeholder={f.placeholder ?? f.label}
                    aria-disabled={saving || undefined}
                    aria-required={f.required || undefined}
                    aria-invalid={fieldErrors[f.name] ? true : undefined}
                    aria-describedby={fieldErrors[f.name] ? crudFieldErrorId(formIdPrefix, f.name) : undefined}
                    onChange={(e) => updateForm(applyConditionalClear(config.fields, applyAutoInitials(config.fields, form, f.name, e.target.value)), f.name)} />
                ) : f.name === 'zt' || f.type === 'checkbox' ? (
                  // Vòng 55 S3 a11y: đang lưu (ô tích aria-disabled)
                  // thì khung không hiện con trỏ/hover bấm được.
                  <span className={`mt-1 flex min-h-[44px] min-w-[44px] ${saving ? 'cursor-not-allowed forced-colors:!text-[GrayText]' : 'cursor-pointer hover:bg-[#f0f4f5]'} items-center gap-2 rounded-sm px-2 transition focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[#003087] focus-within:forced-colors:outline-[Highlight]`}>
                  <input id={crudFieldDomId(formIdPrefix, f.name)} type="checkbox" checked={(form[f.name] ?? f.defaultValue ?? (f.name === 'zt' ? '1' : '0')) === '1' || form[f.name] === 'true'}
                    aria-disabled={saving || undefined}
                    aria-required={f.required || undefined}
                    aria-invalid={fieldErrors[f.name] ? true : undefined}
                    aria-describedby={fieldErrors[f.name] ? crudFieldErrorId(formIdPrefix, f.name) : undefined}
                    onChange={(e) => updateForm(applyConditionalClear(config.fields, { ...form, [f.name]: e.target.checked ? '1' : '0' }), f.name)} className="block h-5 w-5 shrink-0 accent-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] aria-disabled:cursor-not-allowed aria-disabled:opacity-70 aria-disabled:forced-colors:accent-[GrayText] aria-disabled:forced-colors:opacity-100" />
                  {/* Vòng 16 S3 (D7): hộp kiểm trạng thái kèm chữ trạng
                      thái hiện tại, không chỉ dấu tích cạnh nhãn. */}
                  {f.name === 'zt' ? (
                    <span className={`text-sm font-medium text-[#1f2a33]${saving ? ' forced-colors:!text-[GrayText]' : ''}`}>
                      {(form[f.name] ?? f.defaultValue ?? '1') === '1' || form[f.name] === 'true'
                        ? 'Đang dùng'
                        : 'Ngừng dùng'}
                    </span>
                  ) : null}
                  </span>
                ) : f.type === 'select' ? (
                  <select
                    id={crudFieldDomId(formIdPrefix, f.name)}
                    className={formInputCls + (fieldErrors[f.name] ? inputErrorCls : '')}
                    aria-required={f.required || undefined}
                    aria-invalid={fieldErrors[f.name] ? true : undefined}
                    aria-describedby={fieldErrors[f.name] ? crudFieldErrorId(formIdPrefix, f.name) : undefined}
                    value={form[f.name] ?? (f.name === 'zt' ? '1' : '')}
                    aria-disabled={(Boolean(f.parentTree) && parentState !== 'ready') || (Boolean(f.codeSelector) && codeStates[f.name] !== 'ready')}
                    onChange={(e) => {
                      // Vòng 34 S3: ô chọn aria-disabled khi cây
                      // cấp cha/danh sách mã chưa sẵn sàng — đổi
                      // giá trị lúc đó là no-op đúng khóa cũ.
                      if ((Boolean(f.parentTree) && parentState !== 'ready') || (Boolean(f.codeSelector) && codeStates[f.name] !== 'ready')) return;
                      updateForm(applyConditionalClear(config.fields, applyAutoInitials(config.fields, form, f.name, e.target.value)), f.name);
                    }}
                  >
                    {(f.parentTree
                      ? [
                          {
                            value: '',
                            label: parentState === 'loading'
                              ? 'Đang tải cây cấp cha…'
                              : f.required
                                ? `— Chọn ${f.label} —`
                                : '— Vui lòng chọn —',
                          },
                          ...parentSelectOptions.map((o) => ({ value: o.value, label: o.label })),
                          // Sửa bản ghi có cha đã rời cây (hoặc dữ liệu cũ tự
                          // trỏ/cấp dưới): giữ lựa chọn hiện tại không hiện
                          // GUID, submit chặn đổi sang giá trị lạ/chu trình.
                          ...(form[f.name] && form[f.name] !== '0' &&
                          !parentSelectOptions.some((o) => o.value === form[f.name])
                            ? [{
                                value: form[f.name],
                                label: isKnownParent(parentOptions, form[f.name])
                                  ? 'Cấp cha hiện tại của bản ghi'
                                  : 'Cấp cha hiện tại của bản ghi (không còn trong cây)',
                              }]
                            : []),
                        ]
                      : f.codeSelector
                      ? [
                          {
                            value: '',
                            label: codeStates[f.name] === 'loading' || !codeStates[f.name]
                              ? `Đang tải danh sách ${f.label}…`
                              : codeStates[f.name] === 'error'
                                ? `Chưa tải được danh sách ${f.label}`
                                : '— Vui lòng chọn —',
                          },
                          ...(codeOptions[f.name] ?? []).map((o) => ({ value: o.value, label: o.label })),
                          // Sửa bản ghi có mã đã rời danh sách (zt='0'/dữ
                          // liệu cũ/lookup lỗi): giữ lựa chọn hiện tại
                          // theo mã, submit chặn đổi sang giá trị lạ.
                          ...(form[f.name] &&
                          !(codeOptions[f.name] ?? []).some((o) => o.value === form[f.name])
                            ? [{
                                value: form[f.name],
                                label: `${f.label} hiện tại của bản ghi (mã ${form[f.name]})`,
                              }]
                            : []),
                        ]
                      : config.itemsTypeFilter && f.name === 'ItemId'
                      ? [
                          { value: '', label: '— Chọn loại từ điển —' },
                          ...treeOptions.map((o) => ({ value: o.value, label: o.label })),
                          // Sửa bản ghi có loại đã rời cây: giữ lựa chọn hiện tại
                          // để không ép đổi loại, submit vẫn chặn đổi sang giá trị lạ.
                          ...(form[f.name] && !isKnownItemsType(treeOptions, form[f.name])
                            ? [{ value: form[f.name], label: 'Loại hiện tại của bản ghi (không còn trong cây)' }]
                            : []),
                        ]
                      : // Vòng 42 S2: mã cũ ngoài options tĩnh giữ
                        // lựa chọn hiện tại của bản ghi thay ô
                        // trống lệch payload; submit chặn đổi lạ.
                        withCurrentStaticOption(f.options, form[f.name], f.label)).map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={crudFieldDomId(formIdPrefix, f.name)}
                    className={formInputCls + (fieldErrors[f.name] ? inputErrorCls : '')}
                    aria-disabled={saving || undefined}
                    aria-required={f.required || undefined}
                    aria-invalid={fieldErrors[f.name] ? true : undefined}
                    aria-describedby={fieldErrors[f.name] ? crudFieldErrorId(formIdPrefix, f.name) : undefined}
                    type={f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : f.type === 'password' ? 'password' : f.type === 'email' ? 'email' : 'text'}
                    inputMode={f.digitsOnly ? 'numeric' : f.decimalOnly || f.type === 'number' ? 'decimal' : undefined}
                    autoComplete={f.type === 'password' ? 'new-password' : f.type === 'email' ? 'email' : undefined}
                    min={f.type === 'number' ? (f.positiveInteger ? 1 : f.allowNegative ? -DECIMAL_MAX_NUMBER : 0) : undefined}
                    max={f.type === 'number' ? (f.step === '1' && !f.positiveInteger ? 2147483647 : DECIMAL_MAX_NUMBER) : undefined}
                    step={f.type === 'number' ? (f.step ?? 'any') : undefined}
                    value={form[f.name] ?? ''}
                    onChange={(e) => updateForm(applyConditionalClear(config.fields, applyAutoInitials(config.fields, form, f.name, f.digitsOnly ? digitsOnlyValue(e.target.value) : f.decimalOnly ? decimalOnlyValue(e.target.value) : e.target.value)), f.name)}
                    onBlur={f.blurDecimals !== undefined ? () => updateForm({ ...form, [f.name]: blurDecimalValue(form[f.name] ?? '', f.blurDecimals as number) }, f.name) : undefined}
                    placeholder={f.placeholder ?? f.label}
                  />
                )}
              </label>
                {fieldErrors[f.name] ? (
                  <span id={crudFieldErrorId(formIdPrefix, f.name)} className="mt-1 block text-sm font-medium text-red-700">
                    {fieldErrors[f.name]}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
          <div className="his-form-actions sticky bottom-0 -mx-4 -mb-4 mt-4 flex flex-wrap gap-2 border-t border-[#d0d7de] bg-white px-4 py-3 shadow-none">
            <button type="button" className={formBtnCls} aria-label={saving ? `Đang lưu… — ${config.title}` : editLoading ? `Đang tải… — ${config.title}` : `Lưu ${config.title}`} aria-busy={saving || undefined} aria-disabled={saving || editLoading || actionBusy || checkSaving} onClick={() => void submitForm()}>
              {saving ? 'Đang lưu…' : editLoading ? 'Đang tải…' : 'Lưu'}
            </button>
            <button
              type="button"
              className={formBtnGhostCls}
              aria-label={`Hủy ${editingId ? 'sửa' : 'thêm mới'} ${config.title}`}
              aria-disabled={saving}
              onClick={() => {
                // Vòng 34 S3: Hủy aria-disabled khi đang lưu —
                // bấm lúc đó không đóng biểu mẫu.
                if (saving) return;
                // dot-3351/3359: hủy form đã sửa phải xác nhận bằng
                // hộp thoại ocean, không mất thay đổi lặng lẽ; form
                // chưa sửa hủy ngay như cũ.
                if (formDirty) {
                  setConfirmDiscardForm(true);
                  return;
                }
                closeForm();
              }}
            >
              Hủy
            </button>
          </div>
          <OceanConfirmDialog
            request={
              confirmDiscardForm
                ? {
                    title: 'Bỏ thay đổi chưa lưu?',
                    message: DIRTY_FORM_MESSAGE,
                    confirmLabel: 'Hủy bỏ thay đổi',
                    cancelLabel: 'Tiếp tục sửa',
                    danger: true,
                  }
                : null
            }
            onCancel={() => setConfirmDiscardForm(false)}
            onConfirm={closeForm}
          />
        </div>
      ) : null}
      <OceanConfirmDialog
        request={
          pendingConfirm?.kind === 'delete'
            ? {
                title: 'Xác nhận xóa bản ghi',
                message: 'Xóa bản ghi này? Thao tác này ghi thật vào hệ thống.',
                confirmLabel: 'Xóa bản ghi',
                cancelLabel: 'Hủy bỏ',
                danger: true,
              }
            : pendingConfirm?.kind === 'action'
              ? {
                  title: pendingConfirm.action.label,
                  message: pendingConfirm.action.confirm ?? '',
                  confirmLabel: pendingConfirm.action.label,
                  cancelLabel: 'Hủy bỏ',
                }
              : null
        }
        onCancel={() => {
          pendingConfirmRef.current = false;
          setPendingConfirm(null);
        }}
        onConfirm={() => {
          const pending = pendingConfirm;
          pendingConfirmRef.current = false;
          setPendingConfirm(null);
          if (pending?.kind === 'delete') {
            void deleteRow(pending.row, true);
          } else if (pending?.kind === 'action') {
            void runAction(pending.action, pending.row, true);
          }
        }}
      />
    </section>
  );
}

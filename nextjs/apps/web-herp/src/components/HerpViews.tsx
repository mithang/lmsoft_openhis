'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  HERP_READ_ACTIONS, herpAckNestedSelectValue, herpClearOptionsError,
  herpCurrentOptionsLabels, herpGetActionParams, herpOptionsSeqIsCurrent,
  herpNumberFieldErrorKind, herpRowActionHasGarbageParam, isHerpPromptDecimalText,
  herpRefreshedSelectValue, mapHerpSelectOptions,
  reconcileHerpSelectValue,
  type HerpOptionsLabelEntry, type HerpSelectOption,
} from '@/lib/herp-actions';
import {
  buildYySupplierQuery, mapYySupplierOptions, type YySupplierOption,
} from '@/lib/mua-hang-yy';
import { fieldLabel, formatCellValue, friendlyErrorMessage } from '@his-next/i18n';
import {
  buildDetailFormPayload, validateDetailForm, type DetailFormConfig,
} from '@/lib/herp-detail-form';
import {
  buildCheckTreePayload, checkTreesNotReady, initialCheckTreeState,
  type CheckTreeConfig, type CheckTreeState,
} from '@/lib/herp-check-tree';
import {
  buildProducerQuery, mapProducerOptions, type ProducerOption,
} from '@/lib/herp-producer';
import {
  herpAckMessageText, herpFallbackCellValue, herpFallbackColumnKeys,
  herpFallbackLabel, herpOptionsActionForParentValue,
} from '@/lib/herp-grid-fallback';
import { herpDateInputValue } from '@/lib/herp-date';
import { identityText } from '@/lib/identity-text';
import { gridTotalOf } from '@/lib/int-param';

/**
 * View nghiệp vụ Herp dùng chung (dot-146): lưới dữ liệu thật từ BFF
 * /api/herp (Herp.API bọc logic gốc), tìm kiếm theo trường gốc, phân trang,
 * thêm/sửa/xóa theo action gốc, nút thao tác dòng (duyệt/hủy/trạng thái...),
 * xem chi tiết. Cột tự suy từ dữ liệu thật trả về (ưu tiên cột khai báo),
 * không bịa cột/số liệu; rỗng hiện rỗng thật.
 */

export interface HerpField {
  name: string;
  label: string;
  type?: 'text' | 'date' | 'number' | 'select' | 'textarea' | 'checkbox';
  /** dot-2094 opt-in (form type=number): trường int gốc (px
   * kf_warehouse/wz_type int?, zxqds/kcyjz wz_product int?) —
   * generic finite>=0 cho 1.5 qua rồi binder int từ chối; khai
   * integer thì chặn lẻ/vượt int32 tại client. Decimal gốc
   * (jj/lsj/zfbl) không khai, giữ nguyên. */
  integer?: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
  /** dot-1636 opt-in (form): câu chặn DataValidate gốc khi ô bắt
   * buộc trống (vd LicenceTypeForm 'Phải chọn chủ thể giấy
   * phép'); thiếu = câu chung 'Trường … không được để trống'. */
  requiredMessage?: string;
  /** Giá trị mặc định khi thêm mới (select/checkbox gốc, vd zt=1, crkbz=0). */
  defaultValue?: string;
  /** dot-1560 opt-in: giá trị checkbox khi chọn (mặc định '1';
   * mxyx/ygq gốc formSerialize gửi boolean 'true'/'false' và
   * backend chỉ nhận "true" — gửi '1' thì lọc không bao giờ chạy). */
  checkedValue?: string;
  /** Giá trị checkbox khi bỏ chọn (mặc định '0'; mxyx/ygq gốc 'false'). */
  uncheckedValue?: string;
  /** dot-1431 opt-in: select nạp option thật từ action đọc BFF (bindSelect
   * gốc, vd ddlRQ InventoryDates pdId/pdsj, ddlKSSJ/ddlJSSJ
   * CarryLsjzDate/CarryJzJssjDate value/text). Value giữ nguyên văn
   * backend (exact-match), lỗi nạp hiện thông báo, không bịa option. */
  optionsAction?: string;
  optionsValueKey?: string;
  optionsTextKey?: string;
  /** Nhãn option rỗng value='' (mặc định 'Tất cả'); backend đã trả
   * option '' (vd 'Hiện tại') thì không thêm option rỗng thứ hai. */
  optionsEmptyLabel?: string;
  /** dot-1540 opt-in: không thêm option rỗng '' (select tĩnh đã có
   * giá trị 'tất cả' riêng, vd sybz lãi lỗ -1 gốc; '' gửi lên thành
   * sybz rỗng, backend lọc không khớp dòng nào). */
  optionsNoEmpty?: boolean;
  /** dot-1431: tự chọn option đầu như ddl gốc (bindSelect chọn sẵn dòng
   * đầu) khi ô còn trống, rồi tải lại lưới với mốc đã chọn. */
  optionsAutoSelectFirst?: boolean;
  /** dot-1540 opt-in: option phụ thuộc ô khác (vd pdId kiểm kê, mốc
   * kết chuyển thống kê phụ thuộc warehouseId đã chọn) — đổi ô cha
   * thì nạp lại option với {[optionsDependsOn]: value} (InventoryDates
   * nhận warehouseId, CarryLsjzDate/CarryJzJssjDate suy CurrentKfId
   * từ warehouseId envelope), reset ô con về option đầu nếu
   * optionsAutoSelectFirst, không thì '' (jsjzsj 'Hiện tại'). Thiếu =
   * nạp 1 lần khi mở như cũ. */
  optionsDependsOn?: string;
  /** dot-1589 opt-in: tên param gửi cho optionsAction khi nạp ô con
   * khác tên ô cha (ProductSfxm/Form GetProductbyType?typId trong
   * khi ô cha là productTypeId; API ProductByType nhận typId/
   * typeId). Thiếu = gửi đúng tên ô cha như cũ. */
  optionsDependsParam?: string;
  /** dot-1686 opt-in: action nạp option đổi theo giá trị ô cha
   * optionsDependsOn (slbm cap-phat gốc: applyType '1' nạp cây
   * khoa GetDeptmentSelecotrTree, '2' nạp cây kho
   * GetPatientTreeSelectJson, '' Tất cả không nạp — chỉ còn
   * option Tất cả). Giá trị cha lạ/rỗng fail-closed: option con
   * xóa trắng + reset giá trị, không gọi BFF, không giữ option
   * của loại trước. Thiếu = optionsAction cố định như cũ. */
  optionsActionByParentValue?: Record<string, string>;
  /** dot-1440 opt-in: ô hiện ở thanh tìm kiếm nhưng KHÔNG gửi kèm
   * action đọc lưới — chỉ giữ state nuôi paramsFromSearch của row
   * action (vd checkbox autoCarryDown kiểm kê gốc: mặc định checked
   * '1', chỉ vào payload EndInventory, không vào InventoryQueryList). */
  excludeFromSearch?: boolean;
  /** dot-1493 opt-in: floating selector nhà cung cấp gốc (Delivery/
   * Bill/BillPay #yq hiện tên + hidden #yqbm = py, nguồn
   * /Storage/GetSupplierList?key=, cột Mã=py + Nhà cung cấp=name)
   * qua BFF StorageSupplierList, tái dùng helper dot-1483. Chọn
   * dòng thì search[name]=py (payload qybm nguyên), ô hiện tên;
   * sửa tay xóa py đã chọn; chỉ gọi khi bấm/gõ, không tự tải. */
  supplierSelector?: boolean;
  /** dot-1632 opt-in (form): floating selector Nhà sản xuất gốc
   * (Product/Form #supplierName hiện tên + hidden #supplierId,
   * nguồn GetProducers?keyword= chữ đang gõ, cột name + Id ẩn)
   * qua BFF Producers, helper herp-producer. Ô hiện/gửi tên qua
   * derivedTextField (supplierName), form[name] giữ Id đã chọn;
   * sửa tay xóa Id cũ; chỉ gọi khi bấm/gõ, không nạp toàn bộ
   * khi mở trang/form như select Producers dot-1589. */
  producerSelector?: boolean;
  /** dot-1589 opt-in (form): chọn select thì ghi nhãn option vào
   * trường text đi kèm như gốc (ProductSfxm/Form sfxmmc/sfdlmc =
   * option:selected text, Product/Form supplierName của floating
   * selector GetProducers) — submit kèm derived, không ô nhập tay
   * dễ lệch mã/tên. */
  derivedTextField?: string;
  /** dot-1589 opt-in (form): ô chỉ để chọn/nạp ô con, không gửi
   * trong payload như gốc (ProductSfxm/Form selProductType chỉ nạp
   * selProduct, postData không có productTypeId). */
  excludeFromSubmit?: boolean;
}

export interface HerpRowAction {
  label: string;
  action: string;
  /** Tham số cố định + map từ dòng: {param: 'fieldName'} hoặc {param: '=literal'} */
  params?: Record<string, string>;
  /** dot-1429 opt-in: tham số lấy từ ô tìm kiếm đã chọn, không phải dòng
   * (vd pdId kiểm kê: gốc Cancel/EndInventory gửi ddlRQ option:selected,
   * row VInventoryInfoEntity không có pdId). Trống thì chặn, không gửi 0. */
  paramsFromSearch?: Record<string, string>;
  /** dot-1540 opt-in: như paramsFromSearch nhưng trống thì bỏ qua,
   * không chặn (vd warehouseId kiểm kê: chọn kho thì Start/End gửi
   * đúng kho đó, chưa chọn/nạp kfList lỗi thì backend tự lấy kho đầu
   * tiên của user như gốc, không khóa thao tác). */
  paramsFromSearchOptional?: Record<string, string>;
  /** dot-1429 opt-in: ép số cho param long/int của backend (vd pdId). */
  numberParams?: string[];
  /** dot-2114 opt-in: param nguyên dương long/int (djId/djlx
   * BillApprovalDTO) chặn lẻ/0/âm/1e21 trước confirm/POST; param
   * decimal (PSL) không khai. */
  positiveIntegerParams?: string[];
  /** Payload lồng 1 cấp (vd duyệt chứng từ {dto:{djId,djlx,shzt}} dot-160);
   * numberParams ép số cho trường long/int của backend. */
  nestedParams?: {
    key: string;
    params: Record<string, string>;
    numberParams?: string[];
    positiveIntegerParams?: string[];
  };
  confirm?: string;
  /** dot-1440 opt-in: confirm riêng khi ô tìm kiếm bằng giá trị khai
   * (vd autoCarryDown='1' gốc InventoryAction hỏi 'Xác nhận tự động
   * tạo kết chuyển?' trước EndInventory; khác giá trị dùng confirm
   * thường, giữ xác nhận an toàn thay vì bỏ confirm như gốc). */
  confirmFromSearch?: { field: string; value: string; message: string };
  promptField?: { name: string; label: string; required?: boolean; allowedValues?: string[] };
  /** dot-1530 opt-in: form nghiệm thu gốc nhiều ô (DeliveryForm
   * psyslx/ystgs/ysbgs/ysbzsm, BillForm/BillPayForm FPHSZJE prefill
   * từ dòng) — hỏi lần lượt như ô form gốc, giá trị vào object
   * nestedParams (main/vo) nếu khai, không thì payload phẳng.
   * Hủy giữa chừng = không POST như đóng form gốc. requiredMessage
   * giữ đúng câu DataValidate gốc; number ép decimal backend. */
  promptFields?: {
    name: string; label: string; required?: boolean;
    allowedValues?: string[]; defaultFromRow?: string;
    number?: boolean; requiredMessage?: string;
  }[];
  /** dot-1311: chỉ hiện nút khi trường này trống (gốc: bổ sung số hóa đơn
   * khi fph rỗng, đã có thì hiện text không sửa — Approval/MyTemporary). */
  visibleWhenEmptyField?: string;
  /** dot-1540 opt-in: câu thành công đúng form gốc (vd btn_accept
   * Delivery/Bill/BillPayForm đều modalMsg 'Nghiệm thu thành công')
   * thay ack chung/backend 'Thao tác thành công'. Thiếu = ack cũ
   * (giữ số phiếu sinh ra ở toolbar đọc). */
  successMessage?: string;
  /** dot-1761 opt-in: ghi xong nạp lại option một select tìm kiếm
   * rồi tải lưới theo giá trị chọn lại (gốc InventoryAction:
   * Start/Cancel/EndInventory đều GetPdsj() nạp lại ddlRQ +
   * btn_search; Start còn prepend/chọn phiếu mới từ ack
   * inventory.pdId). Thiếu = chỉ tải lại lưới với search cũ như
   * trước (phiếu mới không vào select, phiếu đã hủy vẫn chọn). */
  refreshSearchSelect?: {
    field: string;
    ackKey?: string;
    ackValueKey?: string;
    ackTextKey?: string;
  };
}

export interface HerpColumn {
  key: string;
  label: string;
  /** dot-1367 opt-in: map mã -> nhãn (formatter cột gốc, vd shzt/djlx
   * chứng từ); thiếu = formatCellValue như cũ, mã lạ giữ nguyên mã. */
  format?: Record<string, string>;
}

export interface HerpGridConfig {
  title: string;
  description: string;
  /** Action đọc chính (GET). */
  action: string;
  /** Tham số cố định cho action đọc. */
  fixedParams?: Record<string, string>;
  searchFields?: HerpField[];
  /** Cột ưu tiên hiển thị (key gốc); thiếu thì tự suy. */
  columns?: HerpColumn[];
  idField?: string;
  paged?: boolean;
  /** Form thêm/sửa: action ghi + trường entity. */
  submitAction?: string;
  formFields?: HerpField[];
  /** Tên property entity trong payload ghi (mặc định 'entity'); rỗng = trải phẳng. */
  entityKey?: string;
  /** dot-1625 opt-in: tab cây checkbox trong form thêm/sửa
   * (Warehouse/Form gốc: Khoa phòng GetDeptmentSelecotrTree +
   * Nhân sự GetStaffSelecotrTree, checkstate theo rel kho).
   * Mở form nạp cây theo keyWord=Id đang sửa ('' thêm mới),
   * Lưu gửi departmentIds/staffghs CSV cấp trên như
   * AcceptClick gốc; cây chưa nạp đúng bản ghi thì chặn Lưu
   * (gửi rỗng sẽ xóa sạch rel phía backend). */
  formCheckTrees?: CheckTreeConfig[];
  deleteAction?: string;
  rowActions?: HerpRowAction[];
  detailAction?: string;
  detailParam?: string;
  /** dot-1560 opt-in: param chi tiết suy từ ô tìm kiếm (vd tồn kho
   * gốc ondblClickRow gửi zt='1' khi mxyx checked, '' khi bỏ —
   * backend (kcxx.zt=@zt OR ''=@zt) nên bỏ chọn thì không gửi). */
  detailParamsFromSearch?: Record<string, { field: string; whenValue: string; value: string }>;
  /** dot-1311 opt-in: cột panel chi tiết khai tường minh (thiếu = fallback mọi cột nghiệp vụ dot-1686). */
  detailColumns?: HerpColumn[];
  /** dot-1311 opt-in: nút trên từng dòng panel chi tiết (params map từ dòng
   * chi tiết, vd crkmxId của kf_crkmx); thiếu = panel read-only như cũ. */
  detailRowActions?: HerpRowAction[];
  /** dot-1614 opt-in: tiêu đề panel chi tiết theo tab gốc (vd
   * 'Người liên hệ' Supplier/Form) + trường tên dòng cha đi kèm;
   * thiếu = 'Chi tiết {id}' như cũ. */
  detailTitle?: string;
  detailTitleField?: string;
  /** dot-1614 opt-in: form thêm/sửa ngay trong panel chi tiết
   * (tab Người liên hệ gốc: ô + Xóa trắng/Xác nhận + lưới, sửa
   * bằng btn_edit nạp dòng lên ô); thiếu = panel chỉ xem như cũ. */
  detailForm?: DetailFormConfig;
  /** Nút toolbar gọi action ghi không cần dòng (vd sinh số, kết chuyển). */
  toolbarActions?: HerpRowAction[];
  note?: string;
  /** dot-1431 opt-in: chặn tìm kiếm khi mốc bắt đầu >= mốc kết thúc
   * (btn_search gốc PSIStatistics: chỉ chặn khi kết thúc khác rỗng,
   * so chuỗi datetime 'yyyy-MM-dd HH:mm:ss' như gốc). */
  searchRangeGuard?: { startField: string; endField: string; message: string };
  /** dot-1524 opt-in: guard khoảng ngày tối đa 30 ngày gốc
   * (BillPay btn_search: getDaysBetween(kssj,jssj) > 30 chặn
   * 'Ngày không được vượt quá 30 ngày'; getDaysBetween =
   * Math.round(Math.abs(chênh)/ngày)). Thiếu = không guard. */
  searchDateRange30?: { startField: string; endField: string; message: string };
  /** dot-1493 opt-in: gốc //gridList() khi mở trang (Delivery/Bill/
   * BillPay) — không tự tải lưới, chỉ khi bấm Tìm kiếm; ô
   * supplierSelector trống thì chặn 'Vui lòng chọn nhà cung cấp'
   * như btn_search gốc. Thiếu = tự tải khi mở như cũ. */
  manualLoad?: boolean;
  /** Cấp heading tiêu đề; trang nhúng nhiều lưới (trang chủ) dùng 2 để giữ 1 h1/trang. */
  headingLevel?: 1 | 2;
}

type Row = Record<string, unknown>;

const LABELS: Record<string, string> = {
  Id: 'Mã', id: 'Mã', name: 'Tên', productCode: 'Mã vật tư', wzmc: 'Tên vật tư',
  py: 'Mã tra nhanh', gg: 'Quy cách', brand: 'Nhãn hiệu', zt: 'Trạng thái',
  CreateTime: 'Ngày tạo', CreatorCode: 'Người tạo', LastModifyTime: 'Sửa cuối',
  supplierName: 'Nhà cung cấp', typeId: 'Loại', lbmc: 'Loại', minUnit: 'Đơn vị nhỏ nhất',
  jj: 'Giá nhập', lsj: 'Giá bán lẻ', tel: 'Điện thoại', address: 'Địa chỉ',
  djh: 'Số chứng từ', cgdh: 'Số kế hoạch/đơn', sldh: 'Số phiếu lĩnh', crkdh: 'Số phiếu X/N',
  kcmc: 'Tên kho', kfmc: 'Tên kho', warehouseName: 'Kho', sl: 'Số lượng', kcsl: 'Tồn',
  ph: 'Số lô', pc: 'Số mẻ', yxq: 'Hạn dùng', dj: 'Đơn giá', je: 'Số tiền',
  shzt: 'Trạng thái duyệt', djzt: 'Trạng thái phiếu', bz: 'Ghi chú', remark: 'Ghi chú',
  crkmxId: 'ID chi tiết', fph: 'Số hóa đơn',
  // dot-1342: nhãn ack chứng từ (djId = crkId, djlx = loại chứng từ — chung-tu.ts).
  djId: 'Mã chứng từ', djlx: 'Loại chứng từ',
};

function fmt(v: unknown): string {
  if (v == null) return '—';
  // dot-2057: fmt phục vụ payload/prefill — chuỗi/số hữu hạn giữ nguyên
  // văn (dot-2041), nhưng bool/object/mảng/Infinity không phải mã/id
  // gửi được nên '—' như null (prefill coi như trống, numberParam
  // thành NaN thay vì Infinity); không gửi JSON/Có-Không làm param.
  if (typeof v === 'boolean' || typeof v === 'object') return '—';
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  if (typeof v === 'string' && /^[+-]?(Infinity|NaN)$/.test(v.trim())) return '—';
  // dot-2041: KHONG cat 80 — fmt phuc vu payload (param/nested
  // rowAction, detailParam, prefill prompt): cat + '…' lam
  // id/ma/chung tu >80 chac chan khong khop backend, prefill bi
  // cat se gui gia tri sai khi xac nhan. O luoi dung
  // formatCellValue rieng; tieu de chi tiet >80 hien du.
  const s = String(v);
  return s;
}

/**
 * dot-1367: ô có format map (formatter enum gốc) hiện nhãn; mã không
 * trong map/rỗng đi formatCellValue như cũ (mã lạ giữ nguyên, rỗng '—').
 * Chỉ hiển thị — row gốc không đổi nên payload/filter vẫn mã số.
 */
function formatColumnCell(c: HerpColumn, v: unknown): string {
  // dot-2056: nhãn enum chỉ khớp mã scalar trim — mảng ['1'] trước
  // đây khớp giả, mã đệm ' 1 ' trượt nhãn.
  const code =
    typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
  if (c.format && code !== '') {
    const label = c.format[code];
    if (label) return label;
  }
  return formatCellValue(v, c.key);
}

async function bffGet(action: string, params: Record<string, string>): Promise<unknown> {
  const qs = new URLSearchParams({ action, ...params });
  const res = await fetch(`/api/herp?${qs.toString()}`, { headers: { accept: 'application/json' } });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
  if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`);
  return json.data;
}

async function bffPost(action: string, payload: Record<string, unknown>): Promise<unknown> {
  const res = await fetch('/api/herp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  const json = (await res.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
  if (!res.ok || json?.ok !== true) throw new Error(typeof json?.error === 'string' && json.error.trim() ? json.error.trim() : `Lỗi ${res.status}`);
  return json.data;
}

// dot-1342: key kỹ thuật/nhạy cảm không hiện trong ack (organizeId như
// cột lưới/chi tiết đã lọc; token/pwd/password/secret/credential không
// bao giờ in ra thông báo). Id thuần giữ dạng nhãn 'Mã' — mã bản ghi
// vừa ghi là thông tin xác nhận người dùng cần, như số chứng từ/hóa đơn.
const ACK_HIDDEN_KEY_RE = /organizeid|token|pwd|password|secret|credential/i;

function ackMessage(data: unknown, successMessage?: string): string {
  // dot-1540: form gốc hiện câu cố định khi Success, không hiện ack backend.
  if (successMessage) return successMessage;
  const r = (data as { result?: unknown } | null)?.result;
  if (r && typeof r === 'object') {
    // dot-1741: Message/Msg biến thể casing cũng là câu ack (helper
    // exact trước biến thể); nhãn extra qua herpFallbackLabel như
    // cột fallback dot-1731 — DJH/FPH/ZT không còn rơi fieldLabel thô.
    const m = herpAckMessageText(r as Row);
    if (m) return m;
    const extra = Object.entries(r as Row)
      // Bỏ message/msg mọi casing, key kỹ thuật/nhạy cảm, giá trị
      // rỗng và object lồng (không hiện object trong ack; dot-2057
      // formatCellValue cũng trả '—' cho object).
      .filter(([k, v]) => k.toLowerCase() !== 'message' && k.toLowerCase() !== 'msg'
        && !ACK_HIDDEN_KEY_RE.test(k)
        && v != null && v !== '' && typeof v !== 'object')
      .map(([k, v]) => `${herpFallbackLabel(LABELS, k) ?? fieldLabel(k)}: ${formatCellValue(v, k)}`)
      .join(' · ');
    return extra ? `Thao tác thành công (${extra})` : 'Thao tác thành công';
  }
  if (typeof r === 'string' && r) return r;
  return 'Thao tác thành công';
}

/** dot-1639: trang gộp nhiều panel (giấy phép + bảo trì chủ thể/
 * loại dot-1636) — gốc là trang riêng nên bindSelect nạp tươi mỗi
 * lần mở Form/Index; Next nạp option 1 lần khi mở trang nên danh
 * mục vừa thêm/sửa/xóa ở panel dưới không hiện ở select panel
 * trên (phải tải lại trang). Ghi/xóa xong phát sự kiện này, mọi
 * HerpGridView cùng trang nạp lại option select của mình. */
export const HERP_GRID_MUTATED_EVENT = 'herp:grid-mutated';

function broadcastHerpMutation(action: string) {
  window.dispatchEvent(new CustomEvent(HERP_GRID_MUTATED_EVENT, { detail: { action } }));
}

export function HerpGridView({ config }: { config: HerpGridConfig }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(!config.manualLoad);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState<Record<string, string>>(() => Object.fromEntries((config.searchFields ?? []).filter((f) => f.defaultValue != null).map((f) => [f.name, f.defaultValue as string])));
  // dot-1929: bộ lọc đã áp của lưới đang hiện (như appliedKeyword
  // PagedGrid dot-1916) — sửa ô tìm kiếm chưa bấm Tìm kiếm rồi
  // chuyển trang thì vẫn trang của bộ lọc đã áp, không nhảy
  // trang 2 của bộ lọc mới bỏ qua trang 1 (kể cả bộ lọc mới bị
  // guard submitSearch chặn); chỉ load() dispatch mới cập nhật.
  const [appliedSearch, setAppliedSearch] = useState<Record<string, string>>(() => Object.fromEntries((config.searchFields ?? []).filter((f) => f.defaultValue != null).map((f) => [f.name, f.defaultValue as string])));
  const [form, setForm] = useState<Record<string, string> | null>(null);
  const [editingId, setEditingId] = useState('');
  // dot-1929: khóa gửi form chính — ref chặn đồng bộ lần gửi
  // thứ hai trước khi state kịp render khóa nút Lưu (bấm đúp/
  // Enter lặp không POST trùng), state để hiện khóa nút.
  const [submitBusy, setSubmitBusy] = useState(false);
  const submitBusyRef = useRef(false);
  // dot-1937: khóa thao tác dòng/toolbar + form chi tiết như
  // submitForm dot-1929 — ref chặn đồng bộ lần bấm thứ hai
  // (bấm đúp/Enter lặp không POST trùng) trước khi state kịp
  // render khóa nút, state để hiện khóa nút tương ứng.
  const [rowActionBusy, setRowActionBusy] = useState(false);
  const rowActionBusyRef = useRef(false);
  const [detailSubmitBusy, setDetailSubmitBusy] = useState(false);
  const detailSubmitBusyRef = useRef(false);
  // dot-1625: cây checkbox tab Khoa phòng/Nhân sự của form
  // đang mở, khóa theo tên trường payload; seq chống race khi
  // đóng/mở form bản ghi khác lúc cây đang nạp.
  const [checkTrees, setCheckTrees] = useState<Record<string, CheckTreeState>>({});
  const [checkTreesLoading, setCheckTreesLoading] = useState(false);
  const checkTreesSeq = useRef(0);
  const [detail, setDetail] = useState<{ title: string; rows: Row[]; source?: Row } | null>(null);
  // dot-1813: seq chống race panel chi tiết — bấm Chi tiết dòng
  // A chậm rồi dòng B nhanh thì A về muộn không ghi đè panel B
  // (kèm xóa ô form chi tiết đang nhập), lỗi A cũ không hiện
  // ma, đóng panel rồi response cũ không tự mở lại.
  const detailSeq = useRef(0);
  // dot-1824: seq chống race tải lưới — tìm/chuyển trang/tải lại
  // sau ghi chồng nhau thì lần cũ về muộn không ghi đè lưới/lỗi
  // của lần mới, finally cũ không tắt loading của lần mới; guard
  // tìm kiếm lỗi là ý định mới nhất nên vô hiệu pending cũ.
  const loadSeq = useRef(0);
  // dot-1614: ô form chi tiết + Id dòng đang sửa (#hdId gốc).
  const [detailForm, setDetailForm] = useState<Record<string, string>>({});
  const [detailEditingId, setDetailEditingId] = useState('');
  // dot-1431: option select động (mốc kiểm kê/kết chuyển) + lỗi nạp riêng
  // (không bị load lưới xóa mất, trang không vỡ khi action mốc lỗi).
  const [dynamicOptions, setDynamicOptions] = useState<Record<string, HerpSelectOption[]>>({});
  const [optionsError, setOptionsError] = useState('');
  // dot-1493: selector nhà cung cấp theo tên ô — chữ hiện (#yq gốc)
  // tách khỏi search[name]=py đã chọn (#yqbm gốc).
  const [supplierText, setSupplierText] = useState<Record<string, string>>({});
  const [supplierOptions, setSupplierOptions] = useState<Record<string, YySupplierOption[] | null>>({});
  const [supplierOpen, setSupplierOpen] = useState<Record<string, boolean>>({});
  const [supplierLoading, setSupplierLoading] = useState<Record<string, boolean>>({});
  const [supplierError, setSupplierError] = useState<Record<string, string>>({});
  const supplierTimer = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const supplierSeq = useRef<Record<string, number>>({});
  // dot-1632: floating selector Nhà sản xuất trong form — chữ hiện
  // nằm ở form[derivedTextField] (#supplierName gốc), Id đã chọn ở
  // form[name] (#supplierId hidden gốc); state dưới chỉ giữ danh
  // sách gợi ý theo tên ô.
  const [producerOptions, setProducerOptions] = useState<Record<string, ProducerOption[] | null>>({});
  const [producerOpen, setProducerOpen] = useState<Record<string, boolean>>({});
  const [producerLoading, setProducerLoading] = useState<Record<string, boolean>>({});
  const [producerError, setProducerError] = useState<Record<string, string>>({});
  const producerTimer = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const producerSeq = useRef<Record<string, number>>({});
  // dot-1540: chống race nạp lại option phụ thuộc khi đổi kho liên tục.
  const optionsSeq = useRef<Record<string, number>>({});
  const [searched, setSearched] = useState(false);
  const searchRef = useRef(search);
  searchRef.current = search;
  const pageRef = useRef(page);
  pageRef.current = page;
  // dot-1639: giá trị form hiện tại cho listener nạp lại option.
  const formRef = useRef(form);
  formRef.current = form;
  // dot-1645: giá trị form chi tiết hiện tại (unitId tab Đơn vị
  // khả dụng) cho cùng listener — trước đây detail: bị ép '' nên
  // đơn vị đã xóa/ngừng dùng vẫn giữ Id + unitName ma để submit.
  const detailFormRef = useRef(detailForm);
  detailFormRef.current = detailForm;
  // dot-1887 (residual mục 5 verify-1877): panel/ô chi tiết tươi
  // nhất để ghi chi tiết xong chỉ xóa ô + nạp lại panel khi vẫn
  // đúng panel/ô lúc bấm ghi — đã chuyển dòng/đóng panel/gõ ô
  // mới lúc chờ POST thì không nạp lại nguồn cũ, không xóa ô
  // đang gõ, không tự mở lại panel đã đóng.
  const detailRef = useRef(detail);
  detailRef.current = detail;
  const detailEditingIdRef = useRef(detailEditingId);
  detailEditingIdRef.current = detailEditingId;
  // dot-1929: identity form chính tươi nhất cho submitForm —
  // chỉ đóng form/báo lỗi khi vẫn đúng form + bản ghi + cây
  // tick lúc bấm Lưu (như identity chi tiết dot-1887/1922).
  const editingIdRef = useRef(editingId);
  editingIdRef.current = editingId;
  const checkTreesRef = useRef(checkTrees);
  checkTreesRef.current = checkTrees;
  const pageSize = 20;
  const idField = config.idField ?? 'Id';

  const load = useCallback(
    async (p: number, s: Record<string, string>) => {
      const seq = ++loadSeq.current;
      // dot-1929: dispatch load là áp bộ lọc của lưới (tìm kiếm/
      // tải đầu auto-select/refresh/tải lại sau ghi đều qua đây)
      // — chuyển trang sau đó dùng đúng bộ lọc này, sửa ô chưa
      // Tìm kiếm không đổi appliedSearch.
      setAppliedSearch(s);
      setSearched(true);
      setLoading(true);
      setError('');
      try {
        const params: Record<string, string> = { ...(config.fixedParams ?? {}) };
        // dot-1440: ô excludeFromSearch (autoCarryDown) không vào
        // query lưới, chỉ nuôi payload row action qua search state.
        const excludedFromSearch = new Set(
          (config.searchFields ?? []).filter((f) => f.excludeFromSearch).map((f) => f.name),
        );
        for (const [k, v] of Object.entries(s)) if (v.trim() && !excludedFromSearch.has(k)) params[k] = v.trim();
        if (config.paged !== false) {
          params.page = String(p);
          params.rows = String(pageSize);
        }
        const data = await bffGet(config.action, params);
        if (seq !== loadSeq.current) return;
        if (Array.isArray(data)) {
          setRows(data as Row[]);
          setTotal(data.length);
        } else if (data && typeof data === 'object' && Array.isArray((data as Row).rows)) {
          setRows((data as { rows: Row[] }).rows);
          setTotal(gridTotalOf((data as Row).records, (data as Row).total, (data as { rows: Row[] }).rows.length)); // dot-2100: như KiemKeClient, không Number() trần
        } else if (data && typeof data === 'object') {
          // Cây (loại vật tư/kho gốc trả tree lồng children) -> trải phẳng.
          const flat: Row[] = [];
          const walk = (n: Row) => {
            const { children, entityJson, ...rest } = n as Row & { children?: Row[]; entityJson?: string };
            // TreeGrid gốc bọc entity trong entityJson (chuỗi JSON).
            let entity: Row = {};
            if (typeof entityJson === 'string') {
              try { entity = JSON.parse(entityJson) as Row; } catch { entity = {}; }
            }
            flat.push({ ...entity, ...rest });
            if (Array.isArray(children)) children.forEach(walk);
          };
          walk(data as Row);
          const rowsOnly = flat.filter((r) => Object.keys(r).length > 1);
          setRows(rowsOnly.length ? rowsOnly : flat);
          setTotal(rowsOnly.length ? rowsOnly.length : flat.length);
        } else {
          setRows([]);
          setTotal(0);
        }
      } catch (e) {
        if (seq !== loadSeq.current) return;
        setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
        setRows([]);
        setTotal(0);
      } finally {
        if (seq === loadSeq.current) setLoading(false);
      }
    },
    [config],
  );

  useEffect(() => {
    // dot-1431: có select tự chọn mốc đầu thì chờ nạp mốc xong mới tải
    // lưới 1 lần (effect dưới), tránh load trống ghi đè load có mốc.
    if (config.manualLoad) return;
    if ((config.searchFields ?? []).some((f) => f.optionsAction && f.optionsAutoSelectFirst)) return;
    void load(1, Object.fromEntries((config.searchFields ?? []).filter((f) => f.defaultValue != null).map((f) => [f.name, f.defaultValue as string])));
  }, [config.action]);

  /** dot-1639: danh sách select nạp option động + khóa state
   * (search = tên ô, form:/detail: riêng như dot-1589/1620),
   * dùng chung nạp đầu và nạp lại sau ghi/xóa panel khác. */
  function selectOptionFields(): (HerpField & { optionsKey: string })[] {
    const seen = new Set<string>();
    return [
      ...(config.searchFields ?? []).map((f) => ({ f, key: f.name })),
      ...(config.formFields ?? []).map((f) => ({ f, key: `form:${f.name}` })),
      // dot-1620: select trong panel chi tiết (unitId tab Đơn vị
      // khả dụng bindSelect GetProductUnitSelectJson gốc).
      ...(config.detailForm?.fields ?? [])
        .filter((f) => f.type === 'select' && f.optionsAction)
        .map((f) => ({
          f: {
            name: f.name, label: f.label, type: 'select' as const,
            optionsAction: f.optionsAction,
            optionsValueKey: f.optionsValueKey,
            optionsTextKey: f.optionsTextKey,
            optionsEmptyLabel: f.optionsEmptyLabel,
            // dot-1645: unitName đi kèm để xóa/làm mới khi nạp lại.
            derivedTextField: f.derivedTextField,
          } as HerpField,
          key: `detail:${f.name}`,
        })),
    ].filter(({ f, key }) => (f.optionsAction || f.optionsActionByParentValue) && !seen.has(key) && seen.add(key))
      .map(({ f, key }) => ({ ...f, optionsKey: key }));
  }

  /** dot-1639: nạp lại option mọi select sau khi panel cùng trang
   * thêm/sửa/xóa danh mục (chủ thể/loại giấy phép). Ô không phụ
   * thuộc nạp trước; giá trị đang chọn còn trong danh sách mới
   * thì giữ, đã bị xóa thì xóa trắng (+ derivedTextField) thay vì
   * giữ Id ma gửi lên backend. Ô con phụ thuộc nạp theo cha hiện
   * tại (sau khi cha có thể vừa bị xóa trắng), giữ giá trị con
   * còn tồn tại. dot-1645: áp cả ô chi tiết (detail:) như
   * search/form và làm mới derivedTextField khi bản ghi đổi tên.
   * Lỗi nạp: giữ option cũ + thông báo như nạp đầu. */
  async function reloadAllSelectOptions() {
    const fields = selectOptionFields();
    if (!fields.length) return;
    // dot-1809: nhãn lưu kèm optionsKey + seq (verify dot-1789
    // mục 1) để re-check ngay trước ghi optionsError cuối, sau
    // khi chờ batch dependent — đợt nạp khác kết thúc xen giữa
    // thì nhãn già không ghi đè/gỡ oan kết quả tươi.
    const failedLabelEntries: HerpOptionsLabelEntry[] = [];
    // dot-1777: nhãn nạp thành công để gỡ khỏi optionsError cũ.
    const succeededLabelEntries: HerpOptionsLabelEntry[] = [];
    const loadFields = async (
      batch: (HerpField & { optionsKey: string })[],
      parentValues: (f: HerpField & { optionsKey: string }) => string,
    ) => {
      // dot-1789: rejected không mang seq — ghi seq theo vị trí
      // để lỗi của lần nạp cũ về muộn không ghi đè optionsError
      // của lần nạp mới đã thành công.
      const seqs: number[] = [];
      const results = await Promise.allSettled(
        batch.map(async (f, idx) => {
          const seq = (optionsSeq.current[f.optionsKey] ?? 0) + 1;
          optionsSeq.current[f.optionsKey] = seq;
          seqs[idx] = seq;
          // dot-1686: action theo giá trị cha (slbm); cha ''/lạ
          // thì option rỗng thật, không gọi BFF.
          const action = f.optionsActionByParentValue
            ? herpOptionsActionForParentValue(f.optionsActionByParentValue, parentValues(f))
            : (f.optionsAction as string);
          if (!action) return { field: f, options: [] as HerpSelectOption[], seq };
          const params = f.optionsDependsOn && !f.optionsActionByParentValue
            ? { [f.optionsDependsParam ?? f.optionsDependsOn]: parentValues(f) }
            : {};
          const options = mapHerpSelectOptions(
            await bffGet(action, params),
            f.optionsValueKey ?? 'value',
            f.optionsTextKey ?? 'text',
          );
          return { field: f, options, seq };
        }),
      );
      const loaded: Record<string, HerpSelectOption[]> = {};
      const searchClears: Record<string, string> = {};
      const formClears: Record<string, string> = {};
      const detailClears: Record<string, string> = {};
      for (let i = 0; i < results.length; i++) {
        const r = results[i];
        if (r.status === 'rejected') {
          if (herpOptionsSeqIsCurrent(seqs[i], optionsSeq.current[batch[i].optionsKey])) {
            failedLabelEntries.push({
              label: batch[i].label, optionsKey: batch[i].optionsKey, seq: seqs[i],
            });
          }
          continue;
        }
        if (r.value.seq !== optionsSeq.current[r.value.field.optionsKey]) continue;
        const f = r.value.field;
        succeededLabelEntries.push({
          label: f.label, optionsKey: f.optionsKey, seq: r.value.seq,
        });
        loaded[f.optionsKey] = r.value.options;
        const isForm = f.optionsKey.startsWith('form:');
        const isDetail = f.optionsKey.startsWith('detail:');
        const scope = isForm
          ? formRef.current
          : isDetail
            ? detailFormRef.current
            : searchRef.current;
        const clears = isForm ? formClears : isDetail ? detailClears : searchClears;
        Object.assign(clears, reconcileHerpSelectValue(
          f.name,
          scope?.[f.name] ?? '',
          r.value.options,
          f.derivedTextField,
          f.derivedTextField ? scope?.[f.derivedTextField] : undefined,
        ));
      }
      if (Object.keys(loaded).length) {
        setDynamicOptions((prev) => ({ ...prev, ...loaded }));
      }
      if (Object.keys(searchClears).length) {
        setSearch((prev) => ({ ...prev, ...searchClears }));
      }
      if (Object.keys(formClears).length) {
        setForm((prev) => (prev ? { ...prev, ...formClears } : prev));
      }
      if (Object.keys(detailClears).length) {
        setDetailForm((prev) => ({ ...prev, ...detailClears }));
      }
      return { searchClears, formClears, detailClears };
    };
    const independent = fields.filter((f) => !f.optionsDependsOn);
    const dependent = fields.filter((f) => f.optionsDependsOn);
    const cleared = await loadFields(independent, () => '');
    if (dependent.length) {
      await loadFields(dependent, (f) => {
        const parent = f.optionsDependsOn as string;
        if (f.optionsKey.startsWith('form:')) {
          return parent in cleared.formClears ? '' : (formRef.current?.[parent] ?? '');
        }
        if (f.optionsKey.startsWith('detail:')) {
          return parent in cleared.detailClears ? '' : (detailFormRef.current[parent] ?? '');
        }
        return parent in cleared.searchClears ? '' : (searchRef.current[parent] ?? '');
      });
    }
    // dot-1809: re-check seq còn mới nhất ngay trước ghi cuối ở
    // cả nhánh lỗi lẫn xóa lỗi (nhãn batch independent có thể đã
    // già trong lúc chờ batch dependent).
    const failedLabels = herpCurrentOptionsLabels(failedLabelEntries, optionsSeq.current);
    const succeededLabels = herpCurrentOptionsLabels(succeededLabelEntries, optionsSeq.current);
    if (failedLabels.length) {
      setOptionsError(
        `Không tải được danh sách ${failedLabels.join(', ')} từ hệ thống gốc, vui lòng thử lại sau`,
      );
    } else if (succeededLabels.length) {
      // dot-1777: nạp lại thành công hết thì gỡ lỗi cũ của các
      // field này, không để câu lỗi ma hiện mãi.
      setOptionsError((prev) => herpClearOptionsError(prev, succeededLabels));
    }
  }

  // dot-1639: panel cùng trang ghi/xóa xong -> nạp lại select.
  useEffect(() => {
    const onMutated = () => { void reloadAllSelectOptions(); };
    window.addEventListener(HERP_GRID_MUTATED_EVENT, onMutated);
    return () => window.removeEventListener(HERP_GRID_MUTATED_EVENT, onMutated);
  }, [config.action]);

  // dot-1431: nạp option cho select có optionsAction (bindSelect gốc).
  // Tự chọn option đầu (ddl gốc chọn sẵn) khi ô còn trống rồi tải lại
  // lưới 1 lần với mốc đã chọn; ô người dùng đã đổi không bị ghi đè.
  // Lỗi từng action: hiện thông báo tiếng Việt, option giữ rỗng thật.
  useEffect(() => {
    // dot-1582: formFields cũng nạp optionsAction (vd parentId loại
    // vật tư bindSelect TypeTree gốc ProductType/Form).
    // dot-1589: option form khóa riêng `form:<name>` — trùng tên với
    // search (belongedId/licenceTypeId giấy phép, sfdlCode/
    // productTypeId chi phí) mà phụ thuộc ô cha khác nhau, dùng
    // chung khóa thì đổi cha ở form ghi đè option của thanh tìm.
    // auto-select/tải lưới chỉ xét searchFields như cũ.
    const fields = selectOptionFields();
    if (!fields.length) return;
    let cancelled = false;
    void (async () => {
      // dot-1798: nạp đầu cũng ghi seq theo field như các đường
      // nạp lại — cờ cancelled chỉ chặn khi đổi action/unmount,
      // còn đổi cha/nạp lại cùng trang lúc nạp đầu chưa về thì
      // kết quả nạp đầu (kể cả lỗi) về muộn không được ghi đè
      // option/giá trị tươi hay hiện optionsError ma. Gán seq
      // đồng bộ ngay khi dispatch để lần nạp sau vượt qua được.
      const initialSeqs: number[] = [];
      const results = await Promise.allSettled(
        fields.map(async (f, idx) => {
          const seq = (optionsSeq.current[f.optionsKey] ?? 0) + 1;
          optionsSeq.current[f.optionsKey] = seq;
          initialSeqs[idx] = seq;
          // dot-1686: slbm mở trang applyType '' (Tất cả) như
          // trigger change gốc — không nạp cây nào, chỉ Tất cả;
          // cha có defaultValue khớp khóa thì nạp đúng nguồn đó.
          if (f.optionsActionByParentValue) {
            const parentField = [...(config.searchFields ?? []), ...(config.formFields ?? [])]
              .find((x) => x.name === f.optionsDependsOn);
            const parentValue = (f.optionsKey.startsWith('form:')
              ? formRef.current?.[f.optionsDependsOn as string]
              : searchRef.current[f.optionsDependsOn as string])
              ?? parentField?.defaultValue ?? '';
            const action = herpOptionsActionForParentValue(
              f.optionsActionByParentValue, parentValue,
            );
            if (!action) return { field: f, options: [] as HerpSelectOption[] };
            return {
              field: f,
              options: mapHerpSelectOptions(
                await bffGet(action, {}),
                f.optionsValueKey ?? 'value',
                f.optionsTextKey ?? 'text',
              ),
            };
          }
          return {
            field: f,
            options: mapHerpSelectOptions(
              await bffGet(f.optionsAction as string, {}),
              f.optionsValueKey ?? 'value',
              f.optionsTextKey ?? 'text',
            ),
          };
        }),
      );
      if (cancelled) return;
      const loaded: Record<string, HerpSelectOption[]> = {};
      const failedLabels: string[] = [];
      const succeededLabels: string[] = [];
      for (let i = 0; i < results.length; i++) {
        // dot-1798: field đã có lần nạp mới hơn (đổi cha/nạp
        // lại/refresh) thì bỏ qua cả thành công lẫn lỗi của nạp
        // đầu; auto-select phía dưới chỉ xét loaded còn hiệu lực,
        // còn tải lưới hoãn vẫn chạy với searchRef tươi nhất.
        if (initialSeqs[i] !== optionsSeq.current[fields[i].optionsKey]) continue;
        const r = results[i];
        if (r.status === 'fulfilled') {
          loaded[r.value.field.optionsKey] = r.value.options;
          succeededLabels.push(fields[i].label);
        } else failedLabels.push(fields[i].label);
      }
      setDynamicOptions((prev) => ({ ...prev, ...loaded }));
      if (failedLabels.length) {
        setOptionsError(
          `Không tải được danh sách ${failedLabels.join(', ')} từ hệ thống gốc, vui lòng thử lại sau`,
        );
      } else if (succeededLabels.length) {
        // dot-1777: nạp đầu (đổi trang/action) thành công hết thì
        // gỡ lỗi cũ của các field này khỏi câu chung.
        setOptionsError((prev) => herpClearOptionsError(prev, succeededLabels));
      }
      const updates: Record<string, string> = {};
      for (const f of fields) {
        if (!f.optionsAutoSelectFirst || f.optionsKey.startsWith('form:')) continue;
        const first = loaded[f.optionsKey]?.[0];
        if (first && first.value !== '' && !(searchRef.current[f.name] ?? '').trim()) {
          updates[f.name] = first.value;
        }
      }
      const merged = { ...searchRef.current, ...updates };
      if (Object.keys(updates).length) setSearch(merged);
      // Load đầu bị hoãn ở effect trên khi có auto-select: tải lưới tại
      // đây kể cả mốc rỗng/lỗi nạp (rỗng thật, thông báo đã hiện riêng).
      // dot-1524: manualLoad (gốc //gridList()) thì chỉ tự chọn mốc
      // vào ô, không tự tải lưới — chờ bấm Tìm kiếm như btn_search gốc.
      if ((config.searchFields ?? []).some((f) => f.optionsAutoSelectFirst) && !config.manualLoad) {
        setPage(1);
        void load(1, merged);
      }
    })();
    return () => { cancelled = true; };
  }, [config.action]);

  const columns = useMemo(() => {
    if (config.columns?.length) return config.columns;
    // dot-1686: fallback hiện mọi cột nghiệp vụ, không cắt 8 cột
    // che dữ liệu phía sau (helper bỏ khóa cấu trúc/organizeId).
    return herpFallbackColumnKeys(rows)
      .map((k) => ({ key: k, label: herpFallbackLabel(LABELS, k) ?? fieldLabel(k) }));
  }, [rows, config.columns]);

  // dot-1701: cột chi tiết fallback tính một lần (trước tính lại ở
  // thead + mỗi dòng tbody, quét toàn bộ detail.rows mỗi lần).
  const detailColumns = useMemo(() => {
    if (config.detailColumns) return config.detailColumns;
    if (!detail) return [];
    return herpFallbackColumnKeys(detail.rows)
      .map((k) => ({ key: k, label: herpFallbackLabel(LABELS, k) ?? fieldLabel(k) }));
  }, [detail, config.detailColumns]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  /** dot-1493: nạp selector khi bấm/gõ (clickautotrigger/keyup gốc). */
  async function loadSuppliers(field: string, key: string) {
    const seq = (supplierSeq.current[field] ?? 0) + 1;
    supplierSeq.current[field] = seq;
    setSupplierLoading((v) => ({ ...v, [field]: true }));
    setSupplierError((v) => ({ ...v, [field]: '' }));
    try {
      const { action, ...params } = buildYySupplierQuery(key);
      const options = mapYySupplierOptions(await bffGet(action, params));
      if (seq !== supplierSeq.current[field]) return;
      setSupplierOptions((v) => ({ ...v, [field]: options }));
      setSupplierOpen((v) => ({ ...v, [field]: true }));
    } catch (e) {
      if (seq !== supplierSeq.current[field]) return;
      setSupplierOptions((v) => ({ ...v, [field]: null }));
      setSupplierOpen((v) => ({ ...v, [field]: true }));
      setSupplierError((v) => ({
        ...v,
        [field]: friendlyErrorMessage(e, 'Không tải được danh sách nhà cung cấp'),
      }));
    } finally {
      if (seq === supplierSeq.current[field]) {
        setSupplierLoading((v) => ({ ...v, [field]: false }));
      }
    }
  }

  // dot-1887: đóng selector (Escape/blur) phải hủy timer debounce
  // + vô hiệu lần nạp đang chờ, không thì response/timer cũ tự mở
  // lại dropdown sau khi người dùng đã đóng/rời ô.
  function closeSupplier(field: string) {
    if (supplierTimer.current[field]) clearTimeout(supplierTimer.current[field]);
    supplierSeq.current[field] = (supplierSeq.current[field] ?? 0) + 1;
    setSupplierOpen((v) => ({ ...v, [field]: false }));
    setSupplierLoading((v) => ({ ...v, [field]: false }));
  }

  function onSupplierText(field: string, next: string) {
    setSupplierText((v) => ({ ...v, [field]: next }));
    // Sửa tay = chưa chọn nhà cung cấp nào: xóa py cũ, không gửi
    // mã của nhà cung cấp khác như hidden gốc còn sót.
    setSearch((v) => (v[field] ? { ...v, [field]: '' } : v));
    // dot-1887: vô hiệu lần nạp của chữ cũ + xóa danh sách cũ ngay
    // khi gõ chữ mới (như productHits dot-1870): dropdown của từ
    // khóa trước không còn hiện/chọn được (click/Enter) dưới chữ
    // đang gõ lúc chờ debounce/response, response cũ về trong khe
    // debounce không nạp lại danh sách cũ.
    supplierSeq.current[field] = (supplierSeq.current[field] ?? 0) + 1;
    setSupplierOptions((v) => ({ ...v, [field]: null }));
    setSupplierError((v) => ({ ...v, [field]: '' }));
    setSupplierLoading((v) => ({ ...v, [field]: true }));
    setSupplierOpen((v) => ({ ...v, [field]: true }));
    if (supplierTimer.current[field]) clearTimeout(supplierTimer.current[field]);
    supplierTimer.current[field] = setTimeout(() => void loadSuppliers(field, next), 300);
  }

  function pickSupplier(field: string, option: YySupplierOption) {
    if (supplierTimer.current[field]) clearTimeout(supplierTimer.current[field]);
    supplierSeq.current[field] = (supplierSeq.current[field] ?? 0) + 1;
    setSupplierText((v) => ({ ...v, [field]: option.name }));
    setSearch((v) => ({ ...v, [field]: option.py }));
    setSupplierOpen((v) => ({ ...v, [field]: false }));
    setSupplierLoading((v) => ({ ...v, [field]: false }));
    setSupplierError((v) => ({ ...v, [field]: '' }));
  }

  /** dot-1632: nạp gợi ý Nhà sản xuất khi bấm/gõ (clickautotrigger/
   * keyup gốc), keyword = chữ đang hiện trong ô, nguyên văn. */
  async function loadProducers(field: string, keyword: string) {
    const seq = (producerSeq.current[field] ?? 0) + 1;
    producerSeq.current[field] = seq;
    setProducerLoading((v) => ({ ...v, [field]: true }));
    setProducerError((v) => ({ ...v, [field]: '' }));
    try {
      const { action, ...params } = buildProducerQuery(keyword);
      const options = mapProducerOptions(await bffGet(action, params));
      if (seq !== producerSeq.current[field]) return;
      setProducerOptions((v) => ({ ...v, [field]: options }));
      setProducerOpen((v) => ({ ...v, [field]: true }));
    } catch (e) {
      if (seq !== producerSeq.current[field]) return;
      setProducerOptions((v) => ({ ...v, [field]: null }));
      setProducerOpen((v) => ({ ...v, [field]: true }));
      setProducerError((v) => ({
        ...v,
        [field]: friendlyErrorMessage(e, 'Không tải được danh sách nhà sản xuất'),
      }));
    } finally {
      if (seq === producerSeq.current[field]) {
        setProducerLoading((v) => ({ ...v, [field]: false }));
      }
    }
  }

  function onProducerText(f: HerpField, next: string) {
    // Sửa tay = chưa chọn nhà sản xuất nào: ghi tên đang gõ vào
    // derivedTextField (#supplierName gốc, submit kèm như gốc),
    // xóa Id cũ (#supplierId hidden) để không gửi mã của nhà sản
    // xuất khác kèm tên mới.
    setForm((prev) => (prev
      ? { ...prev, [f.name]: '', ...(f.derivedTextField ? { [f.derivedTextField]: next } : {}) }
      : prev));
    // dot-1887: như selector nhà cung cấp — vô hiệu lần nạp của
    // chữ cũ + xóa gợi ý cũ ngay khi gõ chữ mới, dropdown của từ
    // khóa trước không còn hiện/chọn được (click/Enter) dưới tên
    // đang gõ lúc chờ debounce/response.
    producerSeq.current[f.name] = (producerSeq.current[f.name] ?? 0) + 1;
    setProducerOptions((v) => ({ ...v, [f.name]: null }));
    setProducerError((v) => ({ ...v, [f.name]: '' }));
    setProducerLoading((v) => ({ ...v, [f.name]: true }));
    setProducerOpen((v) => ({ ...v, [f.name]: true }));
    if (producerTimer.current[f.name]) clearTimeout(producerTimer.current[f.name]);
    producerTimer.current[f.name] = setTimeout(() => void loadProducers(f.name, next), 300);
  }

  // dot-1887: đóng selector (Escape/blur) hủy timer + vô hiệu lần
  // nạp đang chờ, response/timer cũ không tự mở lại dropdown.
  function closeProducer(field: string) {
    if (producerTimer.current[field]) clearTimeout(producerTimer.current[field]);
    producerSeq.current[field] = (producerSeq.current[field] ?? 0) + 1;
    setProducerOpen((v) => ({ ...v, [field]: false }));
    setProducerLoading((v) => ({ ...v, [field]: false }));
  }

  function pickProducer(f: HerpField, option: ProducerOption) {
    if (producerTimer.current[f.name]) clearTimeout(producerTimer.current[f.name]);
    producerSeq.current[f.name] = (producerSeq.current[f.name] ?? 0) + 1;
    // itemdbclickhandler gốc: supplierName = data-name,
    // supplierId = data-Id — payload gửi cả hai như postData gốc.
    setForm((prev) => (prev
      ? {
          ...prev,
          [f.name]: option.id,
          ...(f.derivedTextField ? { [f.derivedTextField]: option.name } : {}),
        }
      : prev));
    setProducerOpen((v) => ({ ...v, [f.name]: false }));
    setProducerLoading((v) => ({ ...v, [f.name]: false }));
    setProducerError((v) => ({ ...v, [f.name]: '' }));
  }

  /** dot-1632: đóng/mở form khác thì bỏ gợi ý nhà sản xuất cũ,
   * không mang danh sách của bản ghi trước sang. */
  function resetProducerSelector() {
    for (const t of Object.values(producerTimer.current)) clearTimeout(t);
    producerTimer.current = {};
    for (const k of Object.keys(producerSeq.current)) producerSeq.current[k] += 1;
    setProducerOptions({});
    setProducerOpen({});
    setProducerLoading({});
    setProducerError({});
  }

  /** dot-1540: đổi ô cha (warehouseId) -> nạp lại option ô con phụ
   * thuộc (pdId/mốc kết chuyển của đúng kho), reset giá trị con cũ
   * của kho trước; lỗi nạp hiện thông báo, option con giữ rỗng thật
   * qua updates '' (không gửi mốc của kho khác). */
  async function reloadDependentOptions(
    changedName: string,
    changedValue: string,
    scope: 'search' | 'form' = 'search',
    preserveValue = false,
  ) {
    const fields = ((scope === 'form' ? config.formFields : config.searchFields) ?? []).filter(
      (f) => (f.optionsAction || f.optionsActionByParentValue)
        && f.optionsDependsOn === changedName,
    );
    if (!fields.length) return;
    // dot-1789: ghi seq theo vị trí như reload-all — rejected
    // của lần đổi cha cũ về muộn không được xóa trắng giá trị
    // con/derivedTextField vừa nạp tươi của lần đổi cha sau,
    // cũng không hiện optionsError ma.
    const seqs: number[] = [];
    const results = await Promise.allSettled(
      fields.map(async (f, idx) => {
        const seqKey = scope === 'form' ? `form:${f.name}` : f.name;
        const seq = (optionsSeq.current[seqKey] ?? 0) + 1;
        optionsSeq.current[seqKey] = seq;
        seqs[idx] = seq;
        // dot-1686: đổi applyType thì đổi nguồn slbm; về '' Tất cả
        // (hoặc giá trị lạ) xóa option + reset như gốc, không gọi
        // BFF và không gửi param applyType cho action cây.
        const action = f.optionsActionByParentValue
          ? herpOptionsActionForParentValue(f.optionsActionByParentValue, changedValue)
          : (f.optionsAction as string);
        const options = action
          ? mapHerpSelectOptions(
            await bffGet(action, f.optionsActionByParentValue
              ? {}
              : { [f.optionsDependsParam ?? changedName]: changedValue }),
            f.optionsValueKey ?? 'value',
            f.optionsTextKey ?? 'text',
          )
          : [];
        return { field: f, options, seq };
      }),
    );
    const loaded: Record<string, HerpSelectOption[]> = {};
    const updates: Record<string, string> = {};
    const failedLabels: string[] = [];
    const succeededLabels: string[] = [];
    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      if (r.status === 'fulfilled') {
        if (r.value.seq !== optionsSeq.current[scope === 'form' ? `form:${r.value.field.name}` : r.value.field.name]) continue;
        succeededLabels.push(r.value.field.label);
        loaded[scope === 'form' ? `form:${r.value.field.name}` : r.value.field.name] = r.value.options;
        // dot-1589: mở Sửa nạp lại option ô con theo cha đã prefill
        // nhưng giữ giá trị con của dòng (fillInput gốc trigger
        // change rồi val con); đổi cha tay thì reset như cũ.
        // dot-1650: giữ không có nghĩa giữ Id ma — fillInput gốc
        // val(con) sau bindSelect tươi theo cha, con đã xóa/
        // ngừng dùng (GetlicenceType zt Enable) không khớp
        // option nào thì ô trống, submit lấy '' + derivedTextField
        // = option:selected text (rỗng/nhãn mới). Đối chiếu giá
        // trị prefill với option vừa nạp như detail dot-1645;
        // lỗi nạp (nhánh dưới) giữ nguyên, không xóa oan.
        if (!preserveValue) {
          updates[r.value.field.name] = r.value.field.optionsAutoSelectFirst && scope === 'search'
            ? (r.value.options.find((o) => o.value !== '')?.value ?? '')
            : '';
          if (r.value.field.derivedTextField) updates[r.value.field.derivedTextField] = '';
        } else {
          const current = scope === 'form' ? formRef.current : searchRef.current;
          Object.assign(updates, reconcileHerpSelectValue(
            r.value.field.name,
            current?.[r.value.field.name] ?? '',
            r.value.options,
            r.value.field.derivedTextField,
            r.value.field.derivedTextField
              ? current?.[r.value.field.derivedTextField] : undefined,
          ));
        }
      } else {
        if (!herpOptionsSeqIsCurrent(
          seqs[i],
          optionsSeq.current[scope === 'form' ? `form:${fields[i].name}` : fields[i].name],
        )) continue;
        failedLabels.push(fields[i].label);
        if (!preserveValue) {
          updates[fields[i].name] = '';
          const derivedTextField = fields[i].derivedTextField;
          if (derivedTextField) updates[derivedTextField] = '';
        }
      }
    }
    if (Object.keys(loaded).length) {
      setDynamicOptions((prev) => ({ ...prev, ...loaded }));
    }
    if (Object.keys(updates).length) {
      if (scope === 'form') setForm((prev) => (prev ? { ...prev, ...updates } : prev));
      else setSearch((prev) => ({ ...prev, ...updates }));
    }
    if (failedLabels.length) {
      setOptionsError(
        `Không tải được danh sách ${failedLabels.join(', ')} từ hệ thống gốc, vui lòng thử lại sau`,
      );
    } else if (succeededLabels.length) {
      // dot-1777: đổi cha nạp lại ô con thành công thì gỡ lỗi cũ
      // của đúng ô con đó (vd đổi kho, pdId tươi lại).
      setOptionsError((prev) => herpClearOptionsError(prev, succeededLabels));
    }
  }

  function onSearchFieldChange(f: HerpField, value: string) {
    setSearch((prev) => ({ ...prev, [f.name]: value }));
    void reloadDependentOptions(f.name, value);
  }

  /** dot-1589: đổi ô form — ghi derivedTextField = nhãn option đã
   * chọn (sfxmmc/sfdlmc/supplierName gốc), nạp lại ô con phụ thuộc
   * (licenceType theo belonged, sfxm theo sfdl, product theo
   * productType) và reset con cũ của cha trước. */
  function onFormFieldChange(f: HerpField, value: string) {
    setForm((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [f.name]: value };
      if (f.derivedTextField) {
        const opts = dynamicOptions[`form:${f.name}`] ?? f.options ?? [];
        next[f.derivedTextField] = opts.find((o) => o.value === value)?.label ?? '';
      }
      return next;
    });
    void reloadDependentOptions(f.name, value, 'form');
  }

  /** dot-1589: mở form (thêm/sửa) nạp option ô con theo giá trị cha
   * hiện có; sửa thì giữ giá trị con prefill từ dòng. */
  function reloadFormDependents(values: Record<string, string>, preserveValue: boolean) {
    // dot-1650: đồng bộ ref ngay khi mở Sửa để đối chiếu ô con
    // sau nạp tươi đọc đúng giá trị prefill, không đọc form cũ
    // nếu response về trước render.
    if (preserveValue) formRef.current = values;
    const parents = new Set(
      (config.formFields ?? [])
        .filter((f) => (f.optionsAction || f.optionsActionByParentValue) && f.optionsDependsOn)
        .map((f) => f.optionsDependsOn as string),
    );
    for (const parent of parents) {
      void reloadDependentOptions(parent, values[parent] ?? '', 'form', preserveValue);
    }
  }

  /** dot-1625: mở form thêm/sửa nạp cây Khoa phòng/Nhân sự
   * như initControl gốc (treeview url ...?keyWord=Id kho,
   * thêm mới keyWord rỗng -> checkstate toàn 0). Lỗi nạp:
   * hiện thông báo, cây giữ chưa sẵn sàng để submitForm chặn
   * Lưu thay vì gửi CSV rỗng xóa rel. */
  async function loadCheckTrees(forEditingId: string) {
    const configs = config.formCheckTrees ?? [];
    if (!configs.length) return;
    const seq = checkTreesSeq.current + 1;
    checkTreesSeq.current = seq;
    setCheckTrees({});
    setCheckTreesLoading(true);
    const results = await Promise.allSettled(
      configs.map(async (cfg) => ({
        cfg,
        data: await bffGet(cfg.action, forEditingId ? { keyWord: forEditingId } : {}),
      })),
    );
    if (seq !== checkTreesSeq.current) return;
    const loaded: Record<string, CheckTreeState> = {};
    const failedLabels: string[] = [];
    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      if (r.status === 'fulfilled') {
        loaded[r.value.cfg.name] = initialCheckTreeState(r.value.data, forEditingId);
      } else {
        failedLabels.push(configs[i].label);
      }
    }
    setCheckTrees(loaded);
    setCheckTreesLoading(false);
    if (failedLabels.length) {
      setError(
        `Không tải được danh sách ${failedLabels.join(', ')} từ hệ thống gốc, vui lòng đóng biểu mẫu và thử lại`,
      );
    }
  }

  /** dot-1625: đóng form thì bỏ cây đã nạp, không mang tick
   * của kho trước sang form sau. */
  function closeForm() {
    checkTreesSeq.current += 1;
    resetProducerSelector();
    setForm(null);
    setEditingId('');
    setCheckTrees({});
    setCheckTreesLoading(false);
  }

  /** dot-1431: tìm kiếm qua guard khoảng mốc gốc (nếu khai) trước load. */
  function submitSearch() {
    // dot-1493: btn_search gốc chặn khi chưa chọn nhà cung cấp.
    if ((config.searchFields ?? []).some(
      (f) => f.supplierSelector && !(search[f.name] ?? '').trim(),
    )) {
      loadSeq.current += 1;
      setLoading(false);
      setNotice('');
      setError('Vui lòng chọn nhà cung cấp');
      return;
    }
    const range30 = config.searchDateRange30;
    if (range30) {
      const start = Date.parse((search[range30.startField] ?? '').trim());
      const end = Date.parse((search[range30.endField] ?? '').trim());
      if (Number.isFinite(start) && Number.isFinite(end)
        && Math.round(Math.abs(end - start) / 86_400_000) > 30) {
        loadSeq.current += 1;
        setLoading(false);
        setNotice('');
        setError(range30.message);
        return;
      }
    }
    const guard = config.searchRangeGuard;
    if (guard) {
      const start = (search[guard.startField] ?? '').trim();
      const end = (search[guard.endField] ?? '').trim();
      if (end !== '' && start >= end) {
        loadSeq.current += 1;
        setLoading(false);
        setNotice('');
        setError(guard.message);
        return;
      }
    }
    setPage(1);
    void load(1, search);
  }

  async function runRowAction(a: HerpRowAction, row?: Row): Promise<boolean> {
    // dot-1937: đang chạy thao tác dòng thì lần bấm thứ hai
    // (kể cả click xếp hàng trước khi nút kịp khóa) không mở
    // confirm/prompt rồi POST trùng; claim ref ở dưới, ngay
    // trước try/POST, sau confirm/prompt đồng bộ nên không có
    // khe await nào giữa kiểm tra ở đây và claim.
    if (rowActionBusyRef.current) return false;
    // dot-1947: khóa chéo các đường ghi cùng panel — form chính/
    // form chi tiết đang chờ POST thì thao tác dòng không mở
    // confirm/prompt/POST song song (hai ghi cùng bản ghi, notice/
    // lỗi/tải lại của lần này đè lần kia); claim vẫn ở dưới như cũ.
    if (submitBusyRef.current || detailSubmitBusyRef.current) return false;
    // dot-1429: param từ ô tìm kiếm (pdId phiếu đã chọn) phải có thật
    // trước confirm/POST — trống mà gửi '' thành pdId=0 ở backend.
    for (const src of Object.values(a.paramsFromSearch ?? {})) {
      if (!(search[src] ?? '').trim()) {
        const label = (config.searchFields ?? []).find((f) => f.name === src)?.label ?? src;
        setNotice('');
        setError(`Vui lòng nhập ${label} trước khi thực hiện thao tác này`);
        return false;
      }
    }
    // dot-2061: param từ dòng/ô tìm kiếm rác (bool/object/mảng/
    // Infinity, numberParam trống/không phải số) chặn trước
    // confirm/prompt — không ghi id '—'/0/NaN như fmt/Number cũ.
    if (herpRowActionHasGarbageParam(a, row, search)) {
      setNotice('');
      setError('Bản ghi thiếu mã hợp lệ để thực hiện thao tác. Vui lòng tải lại danh sách rồi thử lại.');
      return false;
    }
    // dot-1440: confirm động theo ô tìm kiếm (autoCarryDown='1' hỏi
    // đúng câu gốc trước khi tự tạo kết chuyển).
    const confirmMessage =
      a.confirmFromSearch && (search[a.confirmFromSearch.field] ?? '').trim() === a.confirmFromSearch.value
        ? a.confirmFromSearch.message
        : a.confirm;
    if (confirmMessage && !window.confirm(confirmMessage)) return false;
    const payload: Record<string, unknown> = {};
    for (const [param, src] of Object.entries(a.params ?? {})) {
      const raw = src.startsWith('=') ? src.slice(1) : row ? fmt(row[src] ?? '') : '';
      payload[param] = a.numberParams?.includes(param) ? Number(raw) : raw;
    }
    for (const [param, src] of Object.entries(a.paramsFromSearch ?? {})) {
      const raw = (search[src] ?? '').trim();
      payload[param] = a.numberParams?.includes(param) ? Number(raw) : raw;
    }
    for (const [param, src] of Object.entries(a.paramsFromSearchOptional ?? {})) {
      const raw = (search[src] ?? '').trim();
      if (raw) payload[param] = a.numberParams?.includes(param) ? Number(raw) : raw;
    }
    if (a.nestedParams) {
      const nested: Record<string, unknown> = {};
      for (const [param, src] of Object.entries(a.nestedParams.params)) {
        const raw = src.startsWith('=') ? src.slice(1) : row ? fmt(row[src] ?? '') : '';
        nested[param] = a.nestedParams.numberParams?.includes(param) ? Number(raw) : raw;
      }
      payload[a.nestedParams.key] = nested;
    }
    if (a.promptField) {
      const v = window.prompt(a.promptField.label, '');
      if (v == null) return false;
      // dot-380: ô hộp thoại có luật rõ (trạng thái 1/0, mã bắt buộc) phải
      // chặn trống/giá trị sai tiếng Việt trước POST; ô không khai luật giữ
      // nguyên (có thể là xóa/gán rỗng theo nghiệp vụ).
      const value = v.trim();
      if (a.promptField.allowedValues && !a.promptField.allowedValues.includes(value)) {
        setNotice('');
        setError(`Vui lòng nhập đúng ${a.promptField.label}`);
        return false;
      }
      if (a.promptField.required && !value) {
        setNotice('');
        setError(`Vui lòng nhập ${a.promptField.label}`);
        return false;
      }
      payload[a.promptField.name] = a.promptField.allowedValues || a.promptField.required ? value : v;
    }
    // dot-1530: form nhiều ô gốc (Delivery/Bill/BillPay btn_accept).
    for (const f of a.promptFields ?? []) {
      // dot-1755: prefill modal btn_accept (FPHSZJE...) qua fallback
      // casing như ô lưới; chỉ giá trị hiện sẵn, người dùng xác nhận.
      const prefill = f.defaultFromRow && row ? fmt(herpFallbackCellValue(row, f.defaultFromRow) ?? '') : '';
      const v = window.prompt(f.label, prefill === '—' ? '' : prefill);
      if (v == null) return false;
      const value = v.trim();
      if (f.required && !value) {
        setNotice('');
        setError(f.requiredMessage ?? `Vui lòng nhập ${f.label}`);
        return false;
      }
      if (f.allowedValues && !f.allowedValues.includes(value)) {
        setNotice('');
        setError(`Vui lòng nhập đúng ${f.label}`);
        return false;
      }
      if (value && f.number && !isHerpPromptDecimalText(value)) { // dot-2094: prompt text, chặn hex/scientific
        setNotice('');
        setError(`Vui lòng nhập đúng ${f.label}`);
        return false;
      }
      const target = a.nestedParams ? (payload[a.nestedParams.key] as Record<string, unknown>) : payload;
      target[f.name] = f.number && value ? Number(value) : value;
    }
    rowActionBusyRef.current = true;
    setRowActionBusy(true);
    setNotice('');
    setError('');
    try {
      // dot-160: action đọc (sinh số phiếu, ngày kiểm kê...) phải đi GET
      // theo allowlist BFF; trước đây toolbar POST nên bị 400.
      const data = HERP_READ_ACTIONS[a.action]
        ? await bffGet(a.action, herpGetActionParams(payload)) // dot-2061: nested/NaN/bool bỏ khóa, không '[object Object]'/'NaN'
        : await bffPost(a.action, payload);
      setNotice(ackMessage(data, a.successMessage));
      // dot-1639: xóa danh mục ở panel này -> select panel khác
      // cùng trang bỏ Id đã xóa, không chờ tải lại trang.
      if (a.action === config.deleteAction) broadcastHerpMutation(a.action);
      // Ảnh chụp tươi nhất sau khi ghi xong: người dùng có thể đã
      // sửa ô tìm kiếm/chuyển trang lúc chờ POST — tải lại theo
      // giá trị đang hiện, không theo closure lúc bấm; nhờ vậy
      // setSearch(nextSearch) ở nhánh refresh cũng không hoàn tác
      // sửa đổi của người dùng, lưới không hiện dưới bộ lọc cũ.
      const search = searchRef.current;
      const page = pageRef.current;
      // dot-1761: nạp lại select tìm kiếm khai refreshSearchSelect
      // (pdId kiểm kê) trước khi tải lưới — lưới phải theo phiếu
      // chọn lại (mới bắt đầu/đầu danh sách sau hủy), không theo
      // search cũ. Lỗi nạp option: giữ option/giá trị cũ + thông
      // báo như nạp đầu, lưới vẫn tải lại, không nuốt ack thành công.
      let nextSearch = search;
      const refresh = a.refreshSearchSelect;
      const refreshField = refresh
        ? (config.searchFields ?? []).find((f) => f.name === refresh.field)
        : undefined;
      if (refresh && refreshField?.optionsAction) {
        // dot-1789: seq khai ngoài try để catch biết lần refresh
        // này còn mới nhất không — lỗi về muộn sau khi đổi kho
        // nạp pdId tươi thành công không hiện optionsError ma.
        let seq = -1;
        try {
          seq = (optionsSeq.current[refreshField.name] ?? 0) + 1;
          optionsSeq.current[refreshField.name] = seq;
          const options = mapHerpSelectOptions(
            await bffGet(
              refreshField.optionsAction,
              refreshField.optionsDependsOn
                ? {
                  [refreshField.optionsDependsParam ?? refreshField.optionsDependsOn]:
                    search[refreshField.optionsDependsOn] ?? '',
                }
                : {},
            ),
            refreshField.optionsValueKey ?? 'value',
            refreshField.optionsTextKey ?? 'text',
          );
          if (seq === optionsSeq.current[refreshField.name]) {
            const ackValue = refresh.ackKey && refresh.ackValueKey
              ? herpAckNestedSelectValue(data, refresh.ackKey, refresh.ackValueKey)
              : null;
            const ackLabel = refresh.ackKey && refresh.ackTextKey
              ? herpAckNestedSelectValue(data, refresh.ackKey, refresh.ackTextKey)
              : null;
            // Gốc prepend option phiếu mới: ack có pdId mà danh
            // sách nạp lại chưa chứa thì vẫn hiện/chọn được.
            const mergedOptions = ackValue && !options.some((o) => o.value === ackValue)
              ? [{ value: ackValue, label: ackLabel ?? ackValue }, ...options]
              : options;
            setDynamicOptions((prev) => ({ ...prev, [refreshField.name]: mergedOptions }));
            // Chụp lại tươi nhất sau await nạp option: sửa ô tìm
            // kiếm trong lúc chờ nạp pdId (sau ack) không bị
            // setSearch(nextSearch) từ snapshot cũ hoàn tác.
            const freshSearch = searchRef.current;
            nextSearch = {
              ...freshSearch,
              [refreshField.name]: herpRefreshedSelectValue(
                freshSearch[refreshField.name] ?? '', mergedOptions, ackValue,
              ),
            };
            setSearch(nextSearch);
            // dot-1769 fix-forward verify dot-1761: refresh nạp
            // thành công thì xóa thông báo lỗi nạp cũ của đúng
            // field này (không xóa lỗi của field khác đang hiện).
            setOptionsError((prev) => (prev
              === `Không tải được danh sách ${refreshField.label} từ hệ thống gốc, vui lòng thử lại sau`
              ? '' : herpClearOptionsError(prev, [refreshField.label])));
          }
        } catch {
          if (herpOptionsSeqIsCurrent(seq, optionsSeq.current[refreshField.name])) {
            setOptionsError(
              `Không tải được danh sách ${refreshField.label} từ hệ thống gốc, vui lòng thử lại sau`,
            );
          }
        }
        // Refresh lỗi/bị lần mới hơn vượt: nextSearch còn là
        // snapshot cũ — chụp lại tươi nhất để sửa ô tìm kiếm lúc
        // chờ nạp option không bị lưới tải theo bộ lọc cũ.
        if (nextSearch === search) nextSearch = searchRef.current;
        setPage(1);
        await load(1, nextSearch);
      } else {
        await load(page, search);
      }
      return true;
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Thao tác thất bại'));
      return false;
    } finally {
      rowActionBusyRef.current = false;
      setRowActionBusy(false);
    }
  }

  /** dot-1311: ghi từ dòng chi tiết xong tải lại panel (fph mới) từ dòng nguồn. */
  async function runDetailRowAction(a: HerpRowAction, detailRow: Row) {
    const capturedDetail = detail;
    const capturedForm = detailForm;
    const capturedEditingId = detailEditingId;
    const ok = await runRowAction(a, detailRow);
    // dot-1887: chỉ xóa ô/nạp lại panel khi vẫn đúng panel + ô
    // lúc bấm ghi (identity): chuyển chi tiết dòng khác/đóng
    // panel/gõ ô mới lúc chờ ghi thì giữ nguyên trạng thái mới.
    if (ok && detailRef.current === capturedDetail && detailFormRef.current === capturedForm) {
      // dot-1614: xóa đúng dòng đang nạp lên ô thì xóa trắng ô
      // (LoadContacts gốc cleanContactInput sau mỗi ghi).
      if (capturedEditingId && identityText(detailRow[idField]) === capturedEditingId) { // dot-2060: mảng [id]/bool không khớp giả
        setDetailForm({});
        setDetailEditingId('');
      }
      // dot-1954: runRowAction đã mở khóa rowAction ở finally
      // của nó trước khi panel tải lại — giữ khóa qua showDetail
      // (claim lại đồng bộ ngay trong continuation này, không có
      // khe click/Enter nào chen giữa finally và claim) để đường
      // ghi khác không POST song song trên panel/dòng cũ lúc đang
      // tải lại rồi bị showDetail xóa ô/đè panel, như
      // submitDetailForm giữ detailSubmitBusy qua showDetail.
      // finally mở lại kể cả showDetail lỗi (nó tự bắt lỗi).
      rowActionBusyRef.current = true;
      setRowActionBusy(true);
      try {
        if (detail?.source) await showDetail(detail.source);
      } finally {
        rowActionBusyRef.current = false;
        setRowActionBusy(false);
      }
    }
  }

  /** dot-1614: Xác nhận tab Người liên hệ gốc — validate đúng câu
   * gốc, POST ContactSubmit {contact:{...,keyWord,id?}}, xong
   * tải lại lưới liên hệ + xóa trắng ô như LoadContacts gốc.
   * dot-1620: dùng chung tab Đơn vị khả dụng Product/Form
   * (ProductUnitSubmit {rel:{unitId,unitName,zhyz,keyWord,id?}},
   * LoadUnit/CleanUnitInput gốc). */
  async function submitDetailForm() {
    // dot-1937: đang gửi form chi tiết thì Enter/bấm lặp không
    // POST trùng và không xóa notice/lỗi của lần đang chờ.
    if (detailSubmitBusyRef.current) return;
    // dot-1947: khóa chéo — form chính/thao tác dòng đang chờ
    // POST thì không validate/POST form chi tiết song song.
    if (submitBusyRef.current || rowActionBusyRef.current) return;
    const cfg = config.detailForm;
    if (!cfg || !detail?.source) return;
    const parentId = identityText(detail.source[idField]); // dot-2060: id cha rác -> '' để validate chặn, không gửi keyWord '[object Object]'/'true'
    const invalid = validateDetailForm(cfg, detailForm, parentId);
    if (invalid) {
      setNotice('');
      setError(invalid);
      return;
    }
    setNotice('');
    setError('');
    const capturedDetail = detail;
    const capturedForm = detailForm;
    const capturedEditingId = detailEditingId;
    detailSubmitBusyRef.current = true;
    setDetailSubmitBusy(true);
    try {
      const data = await bffPost(
        cfg.submitAction,
        buildDetailFormPayload(cfg, detailForm, parentId, detailEditingId),
      );
      setNotice(ackMessage(data));
      broadcastHerpMutation(cfg.submitAction);
      // dot-1887: chỉ xóa ô/nạp lại panel khi vẫn đúng panel + ô
      // + dòng đang sửa lúc bấm lưu (identity): chuyển chi tiết
      // dòng khác/đóng panel/gõ ô mới lúc chờ POST thì giữ nguyên
      // trạng thái mới, không nạp lại nguồn cũ/xóa ô đang gõ.
      if (detailRef.current === capturedDetail
        && detailFormRef.current === capturedForm
        && detailEditingIdRef.current === capturedEditingId) {
        setDetailForm({});
        setDetailEditingId('');
        await showDetail(detail.source);
      }
    } catch (e) {
      // dot-1922: lỗi POST về muộn chỉ hiện khi vẫn đúng panel
      // + ô + dòng đang sửa lúc bấm lưu (cùng identity guard
      // nhánh thành công dot-1887) — đã chuyển chi tiết dòng
      // khác/đóng panel/gõ ô mới thì lỗi cũ không hiện ma
      // trên trạng thái mới.
      if (detailRef.current === capturedDetail
        && detailFormRef.current === capturedForm
        && detailEditingIdRef.current === capturedEditingId) {
        setError(friendlyErrorMessage(e, 'Lưu thất bại'));
      }
    } finally {
      detailSubmitBusyRef.current = false;
      setDetailSubmitBusy(false);
    }
  }

  // dot-1758: điều kiện hiện nút (fph ở Duyệt/Tạm lưu) qua fallback
  // casing như ô lưới/prefill dot-1731/1755 — dòng chỉ mang FPH
  // trước đây bị coi trống nên nút bổ sung số hóa đơn hiện dù đã
  // có số. Chỉ quyết định hiển thị: exact thắng (kể cả null/''
  // tường minh), payload/id gửi đi giữ exact, không case-fold.
  const actionVisible = (a: HerpRowAction, row: Row) => {
    if (!a.visibleWhenEmptyField) return true;
    const v = herpFallbackCellValue(row, a.visibleWhenEmptyField);
    return identityText(v) === ''; // dot-2060: bool/object/mảng/Infinity không phải giá trị thật -> coi trống
  };

  async function submitForm() {
    if (!config.submitAction || !form) return;
    // dot-1947: chặn ngay đầu hàm như runRowAction/submitDetailForm
    // dot-1937 — trước đây kiểm busy sau validate nên bấm/Enter lần
    // hai lúc đang chờ POST (ô đã sửa thành không hợp lệ, hoặc
    // đường ghi khác đang chạy) vẫn setError đè trạng thái lần
    // đang chờ; khóa chéo luôn thao tác dòng/form chi tiết.
    if (submitBusyRef.current || rowActionBusyRef.current || detailSubmitBusyRef.current) return;
    const entity: Record<string, unknown> = {};
    for (const f of config.formFields ?? []) {
      const v = (form[f.name] ?? '').trim();
      if (f.required && !v) {
        setError(f.requiredMessage ?? `Trường ${f.label} không được để trống`);
        return;
      }
      // dot-2098: guard spec backend (int32/decimal-max/precision,
      // echo hex) thay finite>=0 + safe-integer trần — xem
      // herpNumberFieldErrorKind. Câu integer giữ nguyên văn cũ.
      if (f.type === 'number' && v) {
        const kind = herpNumberFieldErrorKind(f.integer, v);
        if (kind) {
          setError(
            kind === 'integer' || kind === 'int32'
              ? `Trường ${f.label} phải là số nguyên không âm`
              : kind === 'decimal-max'
                ? `Trường ${f.label} vượt giới hạn số thập phân (tối đa 79228162514264337593543950335)`
                : kind === 'precision'
                  ? `Trường ${f.label} có quá nhiều chữ số thập phân, hệ thống không giữ đúng giá trị đã nhập`
                  : `Trường ${f.label} phải là số không âm`,
          );
          return;
        }
      }
      if (f.excludeFromSubmit) continue;
      if (v) entity[f.name] = f.type === 'number' ? Number(v) : v;
      // dot-1589: tên đi kèm mã (sfxmmc/sfdlmc/supplierName) lấy từ
      // nhãn option đã chọn/prefill dòng, gửi kèm như postData gốc.
      if (f.derivedTextField) {
        const derived = (form[f.derivedTextField] ?? '').trim();
        if (derived) entity[f.derivedTextField] = derived;
      }
    }
    if (editingId) entity[idField] = editingId;
    const payload: Record<string, unknown> =
      config.entityKey === '' ? { ...entity } : { [config.entityKey ?? 'entity']: entity };
    if (editingId) payload.keyValue = editingId;
    // dot-1625: departmentIds/staffghs CSV cấp trên như
    // AcceptClick gốc; cây chưa nạp đúng bản ghi (đang nạp/
    // lỗi nạp) thì chặn Lưu — gửi thiếu/rỗng backend xóa
    // sạch rel khoa/nhân sự của kho.
    if (config.formCheckTrees?.length) {
      const notReady = checkTreesNotReady(config.formCheckTrees, checkTrees, editingId);
      if (notReady.length) {
        setError(
          `Chưa tải được danh sách ${notReady.join(', ')} từ hệ thống gốc, vui lòng đóng biểu mẫu và thử lại`,
        );
        return;
      }
      Object.assign(payload, buildCheckTreePayload(config.formCheckTrees, checkTrees));
    }
    // dot-1929: đang gửi thì lần bấm/Enter thứ hai không POST
    // trùng (ref đồng bộ, state khóa nút Lưu); chụp identity
    // form/bản ghi/cây tick để kết quả về muộn không đóng form
    // mới mở/gõ tiếp/tick thêm lúc chờ, lỗi cũ không hiện ma
    // trên form mới (như identity chi tiết dot-1887/1922).
    if (submitBusyRef.current) return;
    const capturedForm = form;
    const capturedEditingId = editingId;
    const capturedCheckTrees = checkTrees;
    submitBusyRef.current = true;
    setSubmitBusy(true);
    setError('');
    try {
      const data = await bffPost(config.submitAction, payload);
      setNotice(ackMessage(data));
      // dot-1639: thêm/sửa danh mục xong -> select các panel cùng
      // trang (vd chủ thể/loại ở form + thanh tìm giấy phép) nạp
      // lại ngay như mở lại Form/Index gốc, không tải lại trang.
      broadcastHerpMutation(config.submitAction);
      if (formRef.current === capturedForm
        && editingIdRef.current === capturedEditingId
        && checkTreesRef.current === capturedCheckTrees) {
        closeForm();
      }
      // Ảnh chụp tươi nhất sau khi lưu xong (như runRowAction
      // dot-1862): sửa ô tìm kiếm/chuyển trang lúc chờ POST thì
      // lưới tải lại theo giá trị đang hiện, không closure cũ.
      const search = searchRef.current;
      const page = pageRef.current;
      await load(page, search);
    } catch (e) {
      if (formRef.current === capturedForm
        && editingIdRef.current === capturedEditingId
        && checkTreesRef.current === capturedCheckTrees) {
        setError(friendlyErrorMessage(e, 'Lưu thất bại'));
      }
    } finally {
      submitBusyRef.current = false;
      setSubmitBusy(false);
    }
  }

  async function showDetail(row: Row) {
    if (!config.detailAction) return;
    const seq = detailSeq.current + 1;
    detailSeq.current = seq;
    const param = config.detailParam ?? 'id';
    try {
      const detailParams: Record<string, string> = { [param]: fmt(row[idField] ?? row[param] ?? '') };
      for (const [k, rule] of Object.entries(config.detailParamsFromSearch ?? {})) {
        if ((search[rule.field] ?? '').trim() === rule.whenValue) detailParams[k] = rule.value;
      }
      const data = await bffGet(config.detailAction, detailParams);
      if (seq !== detailSeq.current) return;
      const list = Array.isArray(data)
        ? (data as Row[])
        : data && typeof data === 'object' && Array.isArray((data as Row).rows)
          ? ((data as { rows: Row[] }).rows)
          : data && typeof data === 'object'
            ? [data as Row]
            : [];
      // dot-1758: tên đi kèm tiêu đề panel (name nhà cung cấp/vật
      // tư) qua fallback casing — dòng Name trước đây mất tên ở
      // tiêu đề dù ô lưới hiện đúng. Chỉ hiển thị, param/id exact.
      const titleName = config.detailTitleField
        ? fmt(herpFallbackCellValue(row, config.detailTitleField) ?? '')
        : '';
      setDetail({
        title: config.detailTitle
          ? (titleName && titleName !== '—' ? `${config.detailTitle} — ${titleName}` : config.detailTitle)
          : `Chi tiết ${fmt(row[idField] ?? '')}`,
        rows: list, source: row,
      });
      // dot-1614: mở/tải lại panel thì xóa trắng ô liên hệ như
      // LoadContacts/cleanContactInput gốc, không mang ô của
      // nhà cung cấp trước sang.
      setDetailForm({});
      setDetailEditingId('');
    } catch (e) {
      if (seq !== detailSeq.current) return;
      setError(friendlyErrorMessage(e, 'Không tải được chi tiết'));
    }
  }

  const inputCls =
    'min-h-[44px] rounded-md border border-slate-300 px-3 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600';
  const btnCls = 'min-h-[44px] rounded-md bg-teal-700 px-4 text-sm font-semibold text-white';
  const btn2Cls = 'min-h-[36px] rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700';

  const Heading = config.headingLevel === 2 ? 'h2' : 'h1';
  return (
    <div>
      <Heading className="text-2xl font-bold text-slate-900">{config.title}</Heading>
      <p className="mt-1 text-sm text-slate-600">{config.description}</p>
      {config.note ? <p className="mt-1 text-xs text-slate-500">{config.note}</p> : null}

      {(config.searchFields?.length || config.submitAction || config.toolbarActions?.length) && (
        <div className="mt-4 flex flex-wrap items-end gap-2">
          {(config.searchFields ?? []).map((f) => (
            <label key={f.name} className="flex flex-col gap-1 text-sm text-slate-700">
              {f.label}{f.required ? ' *' : ''}
              {f.supplierSelector ? (
                <span
                  className="relative flex flex-col"
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                      closeSupplier(f.name);
                    }
                  }}
                >
                  <input
                    className={inputCls}
                    type="text"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={supplierOpen[f.name] ?? false}
                    aria-label={f.label}
                    placeholder={f.placeholder ?? f.label}
                    value={supplierText[f.name] ?? ''}
                    onFocus={() => void loadSuppliers(f.name, supplierText[f.name] ?? '')}
                    onChange={(e) => onSupplierText(f.name, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        closeSupplier(f.name);
                      } else if (e.key === 'Enter') {
                        const shown = (supplierOptions[f.name] ?? []).slice(0, 100);
                        if (supplierOpen[f.name] && shown.length > 0) pickSupplier(f.name, shown[0]);
                        else submitSearch();
                      }
                    }}
                  />
                  {search[f.name] ? (
                    <span className="mt-1 text-xs text-slate-500">{`Mã: ${search[f.name]}`}</span>
                  ) : null}
                  {supplierOpen[f.name] ? (
                    <span className="absolute left-0 top-full z-20 mt-1 block max-h-[300px] w-[400px] max-w-[90vw] overflow-y-auto rounded-md border border-slate-300 bg-white shadow-lg">
                      <span className="block border-b border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">
                        Nhà cung cấp vật tư
                      </span>
                      {supplierLoading[f.name] ? (
                        <span className="block px-3 py-2 text-sm text-slate-600">Đang tải…</span>
                      ) : supplierError[f.name] ? (
                        <span role="alert" className="block px-3 py-2 text-sm text-red-800">
                          {supplierError[f.name]}
                        </span>
                      ) : (supplierOptions[f.name] ?? []).length === 0 ? (
                        <span className="block px-3 py-2 text-sm text-slate-500">
                          Không có nhà cung cấp khớp (rỗng thật từ hệ thống gốc).
                        </span>
                      ) : (
                        <>
                          {(supplierOptions[f.name] ?? []).slice(0, 100).map((o, i) => (
                            <button
                              key={`${o.py}-${i}`}
                              type="button"
                              className="flex w-full gap-3 px-3 py-2 text-left text-sm hover:bg-teal-50"
                              onClick={() => pickSupplier(f.name, o)}
                            >
                              <span className="w-[45%] shrink-0 font-medium text-slate-800">{o.py}</span>
                              <span className="text-slate-700">{o.name}</span>
                            </button>
                          ))}
                          {(supplierOptions[f.name]?.length ?? 0) > 100 ? (
                            <span className="block px-3 py-2 text-xs text-slate-500">
                              {`Còn ${(supplierOptions[f.name]?.length ?? 0) - 100} nhà cung cấp — gõ thêm để lọc.`}
                            </span>
                          ) : null}
                        </>
                      )}
                    </span>
                  ) : null}
                </span>
              ) : f.type === 'checkbox' ? (
                <input type="checkbox" checked={(search[f.name] ?? f.defaultValue ?? '0') === (f.checkedValue ?? '1')}
                  onChange={(e) => setSearch({ ...search, [f.name]: e.target.checked ? (f.checkedValue ?? '1') : (f.uncheckedValue ?? '0') })} className="h-5 w-5" />
              ) : f.type === 'select' ? (
                <select
                  className={inputCls}
                  value={search[f.name] ?? ''}
                  onChange={(e) => onSearchFieldChange(f, e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') submitSearch(); }}
                >
                  {/* dot-1431: backend đã trả option '' (vd 'Hiện tại')
                      thì không thêm option rỗng thứ hai trùng value. */}
                  {f.optionsNoEmpty
                    || (dynamicOptions[f.name] ?? f.options ?? []).some((o) => o.value === '')
                    ? null
                    : <option value="">{f.optionsEmptyLabel ?? 'Tất cả'}</option>}
                  {(dynamicOptions[f.name] ?? f.options ?? []).map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  className={inputCls}
                  type={f.type === 'date' ? 'date' : 'text'}
                  placeholder={f.placeholder ?? f.label}
                  value={search[f.name] ?? ''}
                  onChange={(e) => setSearch({ ...search, [f.name]: e.target.value })}
                  onKeyDown={(e) => { if (e.key === 'Enter') submitSearch(); }}
                />
              )}
            </label>
          ))}
          {config.searchFields?.length ? (
            <button type="button" className={btnCls} onClick={submitSearch}>
              Tìm kiếm
            </button>
          ) : null}
          {config.submitAction ? (
            <button
              type="button"
              className={btnCls}
              onClick={() => { const init: Record<string, string> = {}; for (const fld of config.formFields ?? []) if (fld.defaultValue != null) init[fld.name] = fld.defaultValue; resetProducerSelector(); setForm(init); setEditingId(''); reloadFormDependents(init, false); void loadCheckTrees(''); }}
            >
              Thêm mới
            </button>
          ) : null}
          {(config.toolbarActions ?? []).map((a) => (
            <button key={a.label} type="button" className={btn2Cls} disabled={rowActionBusy} onClick={() => void runRowAction(a)}>
              {a.label}
            </button>
          ))}
        </div>
      )}

      {notice ? (
        <p role="status" className="mt-3 rounded-md bg-teal-50 px-3 py-2 text-sm text-teal-800">{notice}</p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
      ) : null}
      {optionsError ? (
        <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{optionsError}</p>
      ) : null}

      {form !== null && config.formFields ? (
        <form
          noValidate
          className="mt-4 grid gap-3 rounded-md border border-slate-200 p-4 md:grid-cols-2"
          onSubmit={(e) => { e.preventDefault(); void submitForm(); }}
        >
          <h2 className="font-semibold text-slate-900 md:col-span-2">
            {editingId ? 'Sửa bản ghi' : 'Thêm mới'}
          </h2>
          {config.formFields.map((f) => (
            <label key={f.name} className="flex flex-col gap-1 text-sm text-slate-700">
              {f.label}{f.required ? ' *' : ''}
              {f.producerSelector ? (
                <span
                  className="relative flex flex-col"
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                      closeProducer(f.name);
                    }
                  }}
                >
                  <input
                    className={inputCls}
                    type="text"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={producerOpen[f.name] ?? false}
                    aria-label={f.label}
                    placeholder={f.placeholder ?? f.label}
                    value={f.derivedTextField ? (form[f.derivedTextField] ?? '') : ''}
                    onFocus={() => void loadProducers(
                      f.name,
                      f.derivedTextField ? (form[f.derivedTextField] ?? '') : '',
                    )}
                    onChange={(e) => onProducerText(f, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        closeProducer(f.name);
                      } else if (e.key === 'Enter') {
                        const shown = (producerOptions[f.name] ?? []).slice(0, 100);
                        if (producerOpen[f.name] && shown.length > 0) {
                          e.preventDefault();
                          pickProducer(f, shown[0]);
                        }
                      }
                    }}
                  />
                  {producerOpen[f.name] ? (
                    <span className="absolute left-0 top-full z-20 mt-1 block max-h-[300px] w-[400px] max-w-[90vw] overflow-y-auto rounded-md border border-slate-300 bg-white shadow-lg">
                      <span className="block border-b border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">
                        Nhà sản xuất
                      </span>
                      {producerLoading[f.name] ? (
                        <span className="block px-3 py-2 text-sm text-slate-600">Đang tải…</span>
                      ) : producerError[f.name] ? (
                        <span role="alert" className="block px-3 py-2 text-sm text-red-800">
                          {producerError[f.name]}
                        </span>
                      ) : (producerOptions[f.name] ?? []).length === 0 ? (
                        <span className="block px-3 py-2 text-sm text-slate-500">
                          Không có nhà sản xuất khớp (rỗng thật từ hệ thống gốc).
                        </span>
                      ) : (
                        <>
                          {(producerOptions[f.name] ?? []).slice(0, 100).map((o, i) => (
                            <button
                              key={`${o.id}-${i}`}
                              type="button"
                              className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-teal-50"
                              onClick={() => pickProducer(f, o)}
                            >
                              {o.name}
                            </button>
                          ))}
                          {(producerOptions[f.name]?.length ?? 0) > 100 ? (
                            <span className="block px-3 py-2 text-xs text-slate-500">
                              {`Còn ${(producerOptions[f.name]?.length ?? 0) - 100} nhà sản xuất — gõ thêm để lọc.`}
                            </span>
                          ) : null}
                        </>
                      )}
                    </span>
                  ) : null}
                </span>
              ) : f.type === 'textarea' ? (
                <textarea rows={3} className={inputCls} placeholder={f.placeholder ?? f.label} value={form[f.name] ?? ''}
                  onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />
              ) : f.type === 'checkbox' ? (
                <input type="checkbox" checked={(form[f.name] ?? f.defaultValue ?? '0') === (f.checkedValue ?? '1') || (!f.checkedValue && form[f.name] === 'true')}
                  onChange={(e) => setForm({ ...form, [f.name]: e.target.checked ? (f.checkedValue ?? '1') : (f.uncheckedValue ?? '0') })} className="h-5 w-5" />
              ) : f.type === 'select' ? (
                <select
                  className={inputCls}
                  value={form[f.name] ?? ''}
                  onChange={(e) => onFormFieldChange(f, e.target.value)}
                >
                  <option value="">{f.optionsEmptyLabel ?? '— Chọn —'}</option>
                  {(dynamicOptions[`form:${f.name}`] ?? f.options ?? []).map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  className={inputCls}
                  type={f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : 'text'}
                  step={f.type === 'number' ? (f.integer ? 1 : 'any') : undefined}
                  min={f.type === 'number' ? 0 : undefined}
                  placeholder={f.placeholder ?? f.label}
                  value={form[f.name] ?? ''}
                  onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                />
              )}
            </label>
          ))}
          {(config.formCheckTrees ?? []).map((cfg) => {
            const state = checkTrees[cfg.name];
            return (
              <fieldset key={cfg.name} className="rounded-md border border-slate-200 p-3 md:col-span-2">
                <legend className="px-1 text-sm font-semibold text-slate-700">{cfg.label}</legend>
                {!state || state.loadedFor !== editingId ? (
                  <p className="text-sm text-slate-500">
                    {checkTreesLoading
                      ? `Đang tải danh sách ${cfg.label.toLowerCase()}…`
                      : `Chưa tải được danh sách ${cfg.label.toLowerCase()} từ hệ thống gốc.`}
                  </p>
                ) : state.nodes.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    {`Không có ${cfg.label.toLowerCase()} (rỗng thật từ hệ thống gốc).`}
                  </p>
                ) : (
                  <div className="max-h-[240px] overflow-y-auto">
                    {state.nodes.map((n) => (
                      <label
                        key={n.id}
                        className="flex min-h-[36px] items-center gap-2 text-sm text-slate-700"
                        style={{ paddingLeft: `${n.depth * 20}px` }}
                      >
                        <input
                          type="checkbox"
                          className="h-5 w-5 shrink-0"
                          checked={state.checked.includes(n.id)}
                          onChange={(e) => setCheckTrees((prev) => {
                            const cur = prev[cfg.name];
                            if (!cur) return prev;
                            return {
                              ...prev,
                              [cfg.name]: {
                                ...cur,
                                checked: e.target.checked
                                  ? [...cur.checked, n.id]
                                  : cur.checked.filter((id) => id !== n.id),
                              },
                            };
                          })}
                        />
                        {n.text}
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>
            );
          })}
          <div className="flex gap-2 md:col-span-2">
            <button type="submit" className={btnCls} disabled={submitBusy}>Lưu</button>
            <button type="button" className={btn2Cls} onClick={closeForm}>
              Hủy
            </button>
          </div>
        </form>
      ) : null}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <caption className="sr-only">{config.title}</caption>
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-600">
              {columns.map((c) => (
                <th key={c.key} className="px-2 py-2 font-semibold">{c.label}</th>
              ))}
              {(config.submitAction || config.deleteAction || config.rowActions?.length || config.detailAction) && (
                <th className="px-2 py-2 font-semibold">Thao tác</th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="px-2 py-4 text-slate-500" colSpan={columns.length + 1}>Đang tải dữ liệu thật…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td className="px-2 py-4 text-slate-500" colSpan={columns.length + 1}>{config.manualLoad && !searched ? 'Chưa tra cứu — chọn nhà cung cấp rồi bấm Tìm kiếm (bản gốc cũng chỉ tải khi bấm Lấy chi tiết).' : 'Không có dữ liệu (rỗng thật từ hệ thống gốc).'}</td></tr>
            ) : (
              rows.map((r, i) => (
                <tr key={`${identityText(r[idField]) || 'row'}-${i}`} className="border-b border-slate-100">
                  {columns.map((c) => (
                    <td key={c.key} className="px-2 py-2 text-slate-800">{formatColumnCell(c, herpFallbackCellValue(r, c.key))}</td>
                  ))}
                  {(config.submitAction || config.deleteAction || config.rowActions?.length || config.detailAction) && (
                    <td className="px-2 py-2">
                      <div className="flex flex-wrap gap-1">
                        {config.detailAction ? (
                          <button type="button" className={btn2Cls} onClick={() => void showDetail(r)}>Chi tiết</button>
                        ) : null}
                        {config.submitAction && config.formFields ? (
                          <button
                            type="button"
                            className={btn2Cls}
                            onClick={() => {
                              const f: Record<string, string> = {};
                              for (const fld of config.formFields ?? []) {
                                // dot-1755: prefill Sửa qua fallback casing
                                // như ô lưới dot-1731 — dòng biến thể
                                // (Name/BelongedId...) trước trống ô, lưu
                                // có thể ghi đè rỗng; exact/null giữ nguyên,
                                // khóa gửi đi vẫn fld.name chuẩn.
                                f[fld.name] = fmt(herpFallbackCellValue(r, fld.name) ?? '') === '—' ? (fld.defaultValue ?? '') : identityText(herpFallbackCellValue(r, fld.name));
                                // dot-1769: ô date (qxrq/sxrq giấy
                                // phép) nhận datetime API
                                // "yyyy-MM-dd HH:mm:ss" thì cắt
                                // phần ngày, không để ô hiện
                                // trống với chuỗi ma trong state.
                                if (fld.type === 'date') f[fld.name] = herpDateInputValue(f[fld.name]);
                                if (fld.derivedTextField) f[fld.derivedTextField] = identityText(herpFallbackCellValue(r, fld.derivedTextField)); // dot-2060: tên đi kèm rác không gửi kèm
                                // dot-1650: prefill Sửa form chính đối
                                // chiếu option như detail dot-1645 —
                                // gốc initControl bindSelect đồng bộ
                                // (minUnit/typeId/belongedId chỉ zt
                                // hiệu lực) rồi FillInput/fillInput
                                // val(Id) không khớp option nào thì
                                // ô trống, submit lấy '' (+ derived
                                // option:selected rỗng/nhãn mới) và
                                // câu bắt buộc chạy; Next trước đây
                                // giữ Id/tên ma trong state dù ô hiện
                                // trống. Select độc lập đối chiếu
                                // option động đã nạp (chưa nạp/lỗi
                                // nạp chưa có khóa thì giữ, không
                                // xóa oan) hoặc option tĩnh (zfxz
                                // 1/4/5/6 gốc); ô con phụ thuộc
                                // (licenceTypeId/sfxmCode/productId)
                                // đối chiếu sau nạp tươi theo cha
                                // trong reloadDependentOptions, không
                                // đối chiếu option cũ của cha trước.
                                if (fld.type === 'select' && !fld.optionsDependsOn) {
                                  const opts = fld.optionsAction
                                    ? dynamicOptions[`form:${fld.name}`]
                                    : fld.options;
                                  if (opts) {
                                    Object.assign(f, reconcileHerpSelectValue(
                                      fld.name, f[fld.name], opts,
                                      fld.derivedTextField,
                                      fld.derivedTextField
                                        ? f[fld.derivedTextField] : undefined,
                                    ));
                                  }
                                }
                              }
                              resetProducerSelector();
                              setForm(f);
                              // dot-2060: editingId qua identityText — id rác
                              // (bool/object/mảng/Infinity/trắng) thành '' (thêm
                              // mới) thay vì keyValue/entity id rác khi Lưu.
                              setEditingId(identityText(r[idField]));
                              reloadFormDependents(f, true);
                              void loadCheckTrees(identityText(r[idField]));
                            }}
                          >
                            Sửa
                          </button>
                        ) : null}
                        {(config.rowActions ?? []).filter((a) => actionVisible(a, r)).map((a) => (
                          <button key={a.label} type="button" className={btn2Cls} disabled={rowActionBusy} onClick={() => void runRowAction(a, r)}>
                            {a.label}
                          </button>
                        ))}
                        {config.deleteAction ? (
                          <button
                            type="button"
                            className={btn2Cls}
                            disabled={rowActionBusy}
                            onClick={() =>
                              void runRowAction(
                                { label: 'Xóa', action: config.deleteAction!, params: { id: idField }, confirm: 'Xóa bản ghi này?' },
                                r,
                              )
                            }
                          >
                            Xóa
                          </button>
                        ) : null}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {config.paged !== false && totalPages > 1 ? (
        <div className="mt-3 flex items-center gap-2 text-sm text-slate-700">
          <button type="button" className={btn2Cls} disabled={loading || page <= 1}
            onClick={() => { const p = page - 1; setPage(p); void load(p, appliedSearch); }}>
            Trang trước
          </button>
          <span>Trang {page}/{totalPages} — {total} bản ghi</span>
          <button type="button" className={btn2Cls} disabled={loading || page >= totalPages}
            onClick={() => { const p = page + 1; setPage(p); void load(p, appliedSearch); }}>
            Trang sau
          </button>
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-600">{total} bản ghi</p>
      )}

      {detail ? (
        <section className="mt-6 rounded-md border border-slate-200 p-4" aria-label="Chi tiết">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">{detail.title}</h2>
            <button type="button" className={btn2Cls} onClick={() => { detailSeq.current += 1; setDetail(null); setDetailForm({}); setDetailEditingId(''); }}>Đóng</button>
          </div>
          {config.detailForm ? (
            <form
              noValidate
              className="mt-3 grid gap-3 md:grid-cols-3"
              onSubmit={(e) => { e.preventDefault(); void submitDetailForm(); }}
            >
              {config.detailForm.fields.map((f) => (
                <label key={f.name} className="flex flex-col gap-1 text-sm text-slate-700">
                  {f.label}{f.required ? ' *' : ''}
                  {f.type === 'select' ? (
                    <select
                      className={inputCls}
                      value={detailForm[f.name] ?? ''}
                      onChange={(e) => {
                        const next = { ...detailForm, [f.name]: e.target.value };
                        // dot-1620: unitName = option:selected text
                        // như SubmitUnit gốc.
                        if (f.derivedTextField) {
                          const opt = (dynamicOptions[`detail:${f.name}`] ?? [])
                            .find((o) => o.value === e.target.value);
                          next[f.derivedTextField] = opt?.label ?? '';
                        }
                        setDetailForm(next);
                      }}
                    >
                      <option value="">{f.optionsEmptyLabel ?? '==Vui lòng chọn=='}</option>
                      {(dynamicOptions[`detail:${f.name}`] ?? [])
                        .filter((o) => o.value !== '')
                        .map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                  ) : (
                    <input
                      className={inputCls}
                      type={f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : 'text'}
                      placeholder={f.placeholder ?? f.label}
                      value={detailForm[f.name] ?? ''}
                      onChange={(e) => setDetailForm({ ...detailForm, [f.name]: e.target.value })}
                    />
                  )}
                </label>
              ))}
              <div className="flex items-end gap-2">
                <button
                  type="button" className={btn2Cls}
                  onClick={() => { setDetailForm({}); setDetailEditingId(''); }}
                >
                  {config.detailForm.cleanLabel ?? 'Xóa trắng'}
                </button>
                <button type="submit" className={btnCls} disabled={detailSubmitBusy}>Xác nhận</button>
              </div>
            </form>
          ) : null}
          {detail.rows.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Không có dòng chi tiết.</p>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-600">
                    {detailColumns.map((c) => (
                      <th key={c.key} className="px-2 py-2 font-semibold">{c.label}</th>
                    ))}
                    {(config.detailRowActions?.length || config.detailForm) ? (
                      <th className="px-2 py-2 font-semibold">Thao tác</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {detail.rows.map((r, i) => (
                    <tr key={i} className="border-b border-slate-100">
                      {detailColumns.map((c) => (
                        <td key={c.key} className="px-2 py-2 text-slate-800">{formatColumnCell(c, herpFallbackCellValue(r, c.key))}</td>
                      ))}
                      {(config.detailRowActions?.length || config.detailForm) ? (
                        <td className="px-2 py-2">
                          <div className="flex flex-wrap gap-1">
                            {config.detailForm ? (
                              <button
                                type="button" className={btn2Cls}
                                onClick={() => {
                                  const f: Record<string, string> = {};
                                  for (const fld of config.detailForm!.fields) {
                                    f[fld.name] = identityText(herpFallbackCellValue(r, fld.name)); // dot-2060: ô sửa chi tiết rác -> trống, không ghi '[object Object]'/'true'/['1']
                                    // dot-1769: ô date chi tiết cũng
                                    // cắt datetime API như form chính.
                                    if (fld.type === 'date') f[fld.name] = herpDateInputValue(f[fld.name]);
                                    // dot-1620: tên đi kèm từ dòng
                                    // lưới (unit) như btn_edit gốc.
                                    if (fld.derivedTextField) {
                                      f[fld.derivedTextField] = identityText(
                                        herpFallbackCellValue(r, fld.derivedRowField ?? fld.derivedTextField),
                                      );
                                    }
                                    // dot-1645: đơn vị của dòng đã
                                    // bị xóa/ngừng dùng (không còn
                                    // trong UnitSelect zt='1' gốc)
                                    // thì ô hiện trống như bindSelect
                                    // gốc, không giữ Id/unitName ma
                                    // để Xác nhận gửi lên. Option
                                    // chưa nạp/lỗi nạp (chưa có khóa)
                                    // thì giữ nguyên, không xóa oan.
                                    if (fld.type === 'select' && fld.optionsAction) {
                                      const opts = dynamicOptions[`detail:${fld.name}`];
                                      if (opts) {
                                        Object.assign(f, reconcileHerpSelectValue(
                                          fld.name, f[fld.name], opts,
                                          fld.derivedTextField,
                                          fld.derivedTextField
                                            ? f[fld.derivedTextField] : undefined,
                                        ));
                                      }
                                    }
                                  }
                                  setDetailForm(f);
                                  setDetailEditingId(identityText(r[idField])); // dot-2060: như editingId form chính
                                }}
                              >
                                Sửa
                              </button>
                            ) : null}
                            {(config.detailRowActions ?? []).filter((a) => actionVisible(a, r)).map((a) => (
                              <button key={a.label} type="button" className={btn2Cls} disabled={rowActionBusy} onClick={() => void runDetailRowAction(a, r)}>
                                {a.label}
                              </button>
                            ))}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}

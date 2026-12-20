/**
 * Chứng từ kho nhiều dòng (dot-160) — payload thuần cho Herp.API
 * SaveInStorage/TempInStorage/SaveOutStorage + ReceiptApproval, khớp
 * contract dot-146 (CrkdjSubmitRequest {crkdj, crkdjmx[]},
 * ReceiptApprovalRequest {dto: BillApprovalDTO}) và web .NET Herp gốc:
 * - Nhập kho ngoài: StorageController.SaveInStorageInfo, crkdj.ckbm = nhà
 *   cung cấp, auditState Waiting (lưu) / Temporary (lưu tạm) do API ép.
 * - Xuất kho ngoài: StorageController.SaveOutStorageInfo, crkdj.rkbm = kho/
 *   khoa nhận; auditState Waiting do domain ép.
 * - Duyệt: OutOrInStorageBillController.SubmitReceiptApproval với
 *   shzt '1' duyệt / '2' không đạt / '3' hủy (EnumAuditState).
 * Hàm thuần, không gọi mạng — unit test ở tests/unit/chung-tu-dot160.test.ts.
 */

import { herpVietnamToday } from '@/lib/herp-date';

export type ChungTuMode = 'in' | 'out';

export interface ChungTuHeader {
  /** Số phiếu (sinh bằng GenerateRkdh/NewCkdh hoặc nhập tay như gốc). */
  pdh: string;
  /** Số phiếu giao hàng (deliveryNo, gốc giới hạn 50 ký tự). */
  deliveryNo: string;
  /** Phương thức nhập/xuất (crkfs, từ StorageIOMode crkbz 0=nhập,1=xuất). */
  crkfs: string;
  /** Nhập: ID nhà cung cấp (ckbm). Xuất: ID kho/khoa nhận (rkbm). */
  partnerId: string;
}

export interface ChungTuLine {
  productId: string;
  /** Tên vật tư chỉ để hiển thị, không gửi (entity gốc không có cột này). */
  wzmc: string;
  sl: string;
  unitId: string;
  unitName: string;
  zhyz: string;
  ph: string;
  pc: string;
  fph: string;
  yxq: string;
  jj: string;
  lsj: string;
  scrq: string;
  remark: string;
}

export const emptyChungTuLine = (): ChungTuLine => ({
  productId: '', wzmc: '', sl: '', unitId: '', unitName: '', zhyz: '1',
  ph: '', pc: '', fph: '', yxq: '', jj: '', lsj: '', scrq: '', remark: '',
});

export const CHUNG_TU_SAVE_ACTION: Record<ChungTuMode, string> = {
  in: 'SaveInStorage',
  out: 'SaveOutStorage',
};

/** Action sinh số phiếu gốc: nhập GenerateRkdh (Wbrk), xuất NewCkdh (Wbck). */
export const CHUNG_TU_NUMBER_ACTION: Record<ChungTuMode, string> = {
  in: 'GenerateRkdh',
  out: 'NewCkdh',
};

// dot-2093: Number() trần nhận "0x10"->16/"1e2"->100/"+5"/".5"/"5."
// thành số lượng/hệ số/giá ghi thật; chỉ thập phân thuần (dấu phẩy
// thập phân như cũ, trim giữ " 5 "), rỗng -> 0 như cũ để lỗi
// sl/zhyz/giá phía dưới giữ nguyên thông điệp.
function parseDecimalText(v: string): number {
  const t = v.trim();
  if (t === '') return 0;
  if (!/^-?\d+([.,]\d+)?$/.test(t)) return NaN;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
}

function num(v: string, label: string, errors: string[]): number {
  const n = parseDecimalText(v);
  if (!Number.isFinite(n)) errors.push(`${label} không phải số hợp lệ`);
  return Number.isFinite(n) ? n : 0;
}

export interface ChungTuPayloadResult {
  payload?: { crkdj: Record<string, unknown>; crkdjmx: Record<string, unknown>[] };
  errors: string[];
}

/**
 * Dựng payload {crkdj, crkdjmx[]} đúng entity gốc KfCrkdjEntity/
 * KfCrkmxEntity. Kiểm tra như gốc: có số phiếu, có ít nhất 1 dòng,
 * deliveryNo ≤ 50, nhập phải chọn nhà cung cấp, dòng không trùng
 * (productId+ph+pc như InStorage.cshtml), sl nguyên > 0, hạn dùng bắt
 * buộc (yxq là DateTime không null trong entity).
 */
export function buildChungTuPayload(
  mode: ChungTuMode,
  header: ChungTuHeader,
  lines: ChungTuLine[],
): ChungTuPayloadResult {
  const errors: string[] = [];
  const pdh = header.pdh.trim();
  if (!pdh) errors.push('Số phiếu không được để trống (sinh số hoặc nhập tay)');
  if (header.deliveryNo.trim().length > 50) {
    errors.push('Số phiếu giao hàng không được vượt quá 50 ký tự');
  }
  if (!header.partnerId.trim()) {
    errors.push(mode === 'in' ? 'Vui lòng chọn nhà cung cấp' : 'Vui lòng nhập kho/khoa nhận');
  }
  const filled = lines.filter((l) => l.productId.trim() || l.wzmc.trim() || l.sl.trim());
  if (filled.length === 0) {
    errors.push(mode === 'in' ? 'Vui lòng thêm thông tin nhập kho trước' : 'Vui lòng thêm thông tin xuất kho trước');
  }
  const seen = new Set<string>();
  const crkdjmx: Record<string, unknown>[] = [];
  filled.forEach((l, i) => {
    const at = `Dòng ${i + 1}`;
    if (!l.productId.trim()) errors.push(`${at}: chưa chọn vật tư`);
    const key = `${l.productId.trim()}|${l.ph.trim()}|${l.pc.trim()}`;
    if (l.productId.trim() && seen.has(key)) errors.push(`${at}: không được thêm trùng vật tư/lô/mẻ`);
    seen.add(key);
    const sl = num(l.sl, `${at} số lượng`, errors);
    // dot-2093: sl nguyên — "5.0"/"5,0" thập phân thuần vẫn không
    // phải nguyên thập phân, chặn như "1.5" cũ.
    if (!/^-?\d+$/.test(l.sl.trim()) || sl <= 0) errors.push(`${at}: số lượng phải là số nguyên > 0`);
    if (!l.yxq.trim()) errors.push(`${at}: hạn dùng không được để trống`);
    const zhyz = l.zhyz.trim() ? num(l.zhyz, `${at} hệ số quy đổi`, errors) : 1;
    if ((l.zhyz.trim() && !/^-?\d+$/.test(l.zhyz.trim())) || zhyz < 1) {
      errors.push(`${at}: hệ số quy đổi phải là số nguyên từ 1`);
    }
    const jj = l.jj.trim() ? num(l.jj, `${at} giá nhập`, errors) : 0;
    const lsj = l.lsj.trim() ? num(l.lsj, `${at} giá bán lẻ`, errors) : 0;
    if (jj < 0 || lsj < 0) errors.push(`${at}: giá nhập và giá bán lẻ phải là số không âm`);
    const mx: Record<string, unknown> = {
      productId: l.productId.trim(),
      sl,
      unitId: l.unitId.trim(),
      unitName: l.unitName.trim(),
      zhyz,
      ph: l.ph.trim(),
      fph: l.fph.trim(),
      yxq: l.yxq.trim(),
      jj,
      lsj,
      remark: l.remark.trim(),
    };
    // Nhập: pc do domain sinh (yyyyMMddHHmmss) như StorageApp gốc;
    // xuất: pc là số mẻ của lô xuất, gửi khi có.
    if (mode === 'out' && l.pc.trim()) mx.pc = l.pc.trim();
    if (l.scrq.trim()) mx.scrq = l.scrq.trim();
    crkdjmx.push(mx);
  });
  if (errors.length) return { errors };
  const crkdj: Record<string, unknown> = {
    Pdh: pdh,
    deliveryNo: header.deliveryNo.trim(),
    crkfs: header.crkfs.trim(),
  };
  if (mode === 'in') crkdj.ckbm = header.partnerId.trim();
  else crkdj.rkbm = header.partnerId.trim();
  return { payload: { crkdj, crkdjmx }, errors: [] };
}

/** Tổng tiền dòng theo giá nhập (gốc ComputeRKZE: Σ sl × jj). */
export function chungTuTotal(lines: ChungTuLine[]): number {
  return lines.reduce((sum, l) => {
    const sl = parseDecimalText(l.sl);
    const jj = parseDecimalText(String(l.jj));
    return Number.isFinite(sl) && Number.isFinite(jj) ? sum + sl * jj : sum;
  }, 0);
}

export type ApprovalState = '1' | '2' | '3';

export const APPROVAL_LABEL: Record<ApprovalState, string> = {
  '1': 'Duyệt',
  '2': 'Không đạt',
  '3': 'Hủy chứng từ',
};

/**
 * Payload duyệt đúng BillApprovalDTO gốc: djId = crkId của dòng
 * ReceiptMain, djlx = loại chứng từ của dòng, shzt theo EnumAuditState.
 * OrganizeId do API ép từ envelope, client không khai.
 */
export function buildApprovalPayload(
  row: Record<string, unknown>,
  shzt: ApprovalState,
): { dto: { djId: number; djlx: number; shzt: ApprovalState } } | { error: string } {
  // dot-2093: djId long/djlx int (BillApprovalDTO) — Number() trần
  // nhận true->[1]/"0x10"->16/5.5 thành phiếu duyệt giả; chỉ số
  // nguyên dương/chuỗi nguyên thập phân thuần, còn lại lỗi như thiếu.
  const posInt = (v: unknown): number => {
    if (typeof v === 'number') return Number.isSafeInteger(v) && v > 0 ? v : NaN;
    if (typeof v === 'string' && /^\d+$/.test(v.trim())) {
      const n = Number(v.trim());
      return Number.isSafeInteger(n) && n > 0 ? n : NaN;
    }
    return NaN;
  };
  const djId = posInt(row.crkId ?? row.Id ?? row.id);
  const djlx = posInt(row.djlx);
  if (!Number.isFinite(djId) || !Number.isFinite(djlx)) {
    return { error: 'Vui lòng chọn một phiếu (dòng thiếu crkId/djlx)' };
  }
  return { dto: { djId, djlx, shzt } };
}

/**
 * Cột tường minh lưới chứng từ (dot-1350) — thay cột tự suy Object.keys
 * tối đa 8 qua LABELS/fieldLabel (fallback 'Trường dữ liệu').
 * Nguồn key thật: ReceiptMain -> KfCrkdjDmnService.GetCrkdjMainList ->
 * VCrkdjEntity (Newtonsoft không contract resolver nên giữ nguyên tên
 * property, gồm 'Pdh' hoa); ReceiptDetail -> GetCrkdjmxList ->
 * VCrkdjmxEntity. Thứ tự/nhãn theo colModel gốc Query/Approval/
 * MyTemporaryCrkdj.cshtml; cột gốc hidden (crkId, ckbmId, rkbmId,
 * crkfsId) và cksj (không có trong colModel gốc) không hiển thị —
 * crkId/djlx vẫn nằm trong row cho rowActions/detailParam.
 */
export interface ChungTuColumn {
  key: string;
  label: string;
  /** Map mã -> nhãn hiển thị (formatter cột gốc); mã lạ giữ nguyên mã. */
  format?: Record<string, string>;
}

/**
 * Formatter shzt/djlx (dot-1367) — port formatter colModel gốc
 * Query/Approval/MyTemporaryCrkdj.cshtml: shzt (string trong
 * VCrkdjEntity) switch theo EnumAuditState, djlx (int) switch theo
 * EnumOutOrInStorageBillType, cả hai trả GetDescription() nên nhãn =
 * [Description] trong Herp EnumDB.cs. shzt đủ 0..4 ở cả 3 view gốc.
 * djlx: formatter gốc thiếu Slck=4 (cả 3 view) và chukuzhikeshi=7 chỉ
 * có ở Query (Approval/MyTemporary thiếu) nên gốc hiện trống cho các
 * giá trị đó, dù ReceiptMain trả được (alldjlx query cấp kho 1 =
 * 1,2,3,4,5,7; approval 1,2,3,5 hoặc 3,4,5) và ddlDJLX gốc vẫn liệt
 * kê chúng bằng chính Description này — map đủ 1,2,3,4,5,7 theo
 * Description, không bịa. Ngoài tập này (6,8,9,10,11 không tới được
 * qua ReceiptMain) giữ nguyên mã thay vì trống như gốc để không giấu
 * dữ liệu lạ. Chỉ hiển thị: payload duyệt/filter djlx giữ mã số.
 */
export const RECEIPT_SHZT_LABELS: Record<string, string> = {
  '0': 'Chờ xử lý',
  '1': 'Đã duyệt',
  '2': 'Không duyệt',
  '3': 'Đã hủy',
  '4': 'Lưu tạm',
};

export const RECEIPT_DJLX_LABELS: Record<string, string> = {
  '1': 'Nhập kho ngoài',
  '2': 'Xuất kho ngoài',
  '3': 'Xuất kho trực tiếp',
  '4': 'Xuất kho theo đơn lĩnh',
  '5': 'Trả lại nội bộ',
  '7': 'Xuất kho đến khoa',
};

export const CHUNG_TU_COLUMNS: ChungTuColumn[] = [
  { key: 'shzt', label: 'Trạng thái duyệt', format: RECEIPT_SHZT_LABELS },
  { key: 'djlx', label: 'Loại phiếu', format: RECEIPT_DJLX_LABELS },
  { key: 'Pdh', label: 'Số phiếu' },
  { key: 'deliveryNo', label: 'Số phiếu giao hàng' },
  { key: 'ckbmmc', label: 'Kho xuất' },
  { key: 'rkbmmc', label: 'Bộ phận nhập' },
  { key: 'crkfsmc', label: 'Hình thức xuất/nhập kho' },
  { key: 'czsj', label: 'Thời gian thao tác' },
  { key: 'rksj', label: 'Thời gian nhập' },
  { key: 'ljze', label: 'Tổng giá bán lẻ' },
  { key: 'jjze', label: 'Tổng giá nhập' },
  { key: 'jxcj', label: 'Chênh lệch giá nhập-bán' },
];

/** MyTemporaryCrkdj gốc: rkbmmc nhãn 'Kho nhập', không có cột rksj. */
export const CHUNG_TU_TEMPORARY_COLUMNS: ChungTuColumn[] = CHUNG_TU_COLUMNS
  .filter((c) => c.key !== 'rksj')
  .map((c) => (c.key === 'rkbmmc' ? { ...c, label: 'Kho nhập' } : c));

/** Chi tiết chứng từ (VCrkdjmxEntity); crkmxId/sl/dw gốc hidden. */
export const CHUNG_TU_DETAIL_COLUMNS: ChungTuColumn[] = [
  { key: 'lbmc', label: 'Loại' },
  { key: 'wzmc', label: 'Tên vật tư' },
  { key: 'slStr', label: 'Số lượng' },
  { key: 'ljze', label: 'Tổng giá bán lẻ' },
  { key: 'jjze', label: 'Tổng giá nhập' },
  { key: 'jxcj', label: 'Chênh lệch giá nhập-bán' },
  { key: 'gg', label: 'Quy cách' },
  { key: 'ph', label: 'Số lô' },
  { key: 'pc', label: 'Số mẻ' },
  { key: 'fph', label: 'Số hóa đơn' },
  { key: 'sccj', label: 'Nhà sản xuất' },
];

/**
 * Cột nhóm kho (dot-1358) — kho/nhap-kho|xuat-kho|xuat-truc-tiep cùng
 * ReceiptMain (from=query) + ReceiptDetail như chung-tu nên tái dùng
 * đúng tập key/thứ tự CHUNG_TU_COLUMNS, chỉ đổi nhãn ckbmmc/rkbmmc/
 * crkfsmc theo ngữ cảnh từng trang. Căn cứ SQL GetCrkdjMainList:
 * djlx=1 (Wbrk nhập ngoài) ckbmmc = tên nhà cung cấp (ckgys),
 * rkbmmc = kho nhập (rkkf); djlx=2 (Wbck xuất ngoài) ckbmmc = kho
 * xuất (ckkf), rkbmmc = tên nhà cung cấp (rkgys); djlx=3 (Zjck xuất
 * trực tiếp) ckbm = kho hiện tại, rkbm nhãn gốc 'Kho nhập'
 * (DirectDelivery.cshtml). Nhãn hình thức theo form gốc InStorage
 * ('Hình thức nhập kho') / OutStorage+DirectDelivery ('Hình thức
 * xuất kho'). crkId/djlx vẫn trong row cho detailParam/rowActions.
 */
const relabelChungTu = (labels: Record<string, string>): ChungTuColumn[] =>
  CHUNG_TU_COLUMNS.map((c) => (labels[c.key] ? { ...c, label: labels[c.key] } : c));

export const KHO_NHAP_COLUMNS: ChungTuColumn[] = relabelChungTu({
  ckbmmc: 'Nhà cung cấp',
  rkbmmc: 'Kho nhập',
  crkfsmc: 'Hình thức nhập kho',
});

export const KHO_XUAT_COLUMNS: ChungTuColumn[] = relabelChungTu({
  rkbmmc: 'Nhà cung cấp',
  crkfsmc: 'Hình thức xuất kho',
});

export const KHO_XUAT_TRUC_TIEP_COLUMNS: ChungTuColumn[] = relabelChungTu({
  rkbmmc: 'Kho nhập',
  crkfsmc: 'Hình thức xuất kho',
});

/** dot-1658: ddlSHZT Query/Approval gốc bindSelect
 * QueryCommonAuditState ('' ==Tất cả== + Waiting/Adopt/Refuse/
 * Cancelled, không có Temporary=4) rồi initShzt đặt mặc định
 * Waiting=0; trang cũ không mặc định (backend shzt rỗng =
 * auditState<>'4', hiện mọi trạng thái) và thừa option Lưu tạm. */
export const RECEIPT_SHZT_OPTIONS: { value: string; label: string }[] = [
  { value: '0', label: 'Chờ xử lý' },
  { value: '1', label: 'Đã duyệt' },
  { value: '2', label: 'Không duyệt' },
  { value: '3', label: 'Đã hủy' },
];

/**
 * Lọc loại phiếu mặc định nhóm kho (dot-1362) — ReceiptMain hỗ trợ lọc
 * thật: BFF bọc djlx phẳng vào CrkdjSearchParamDTO.param.djlx, SQL
 * GetCrkdjMainList thêm `AND dj.djlx=@djlx` (ngoài alldjlx IN theo
 * from=query/cấp kho). Trang kho đặt defaultValue đúng ngữ cảnh
 * (nhập Wbrk=1, xuất Wbck=2, xuất trực tiếp Zjck=3 —
 * EnumOutOrInStorageBillType) để lưới không trộn loại phiếu làm lệch
 * nhãn cột dot-1358; vẫn chọn được loại khác/Tất cả như ddlDJLX ở
 * Query.cshtml gốc (HerpViews select tự thêm option Tất cả='').
 * Tập giá trị = alldjlx from=query cấp kho 1 (1,2,3,4,5,7); kho cấp
 * khác gốc chỉ cho 3,4,5,7 nên mặc định 1/2 sẽ rỗng đúng gốc.
 */
export const RECEIPT_DJLX_OPTIONS: { value: string; label: string }[] = [
  { value: '1', label: 'Nhập kho ngoài' },
  { value: '2', label: 'Xuất kho ngoài' },
  { value: '3', label: 'Xuất trực tiếp' },
  { value: '4', label: 'Xuất theo phiếu lĩnh' },
  { value: '5', label: 'Trả lại nội bộ' },
  { value: '7', label: 'Xuất kho đến khoa' },
];

/** dot-1658: ddlDJLX Approval gốc theo cấp kho (cấp 1: 1,2,3,5;
 * cấp khác: 3,4) — hợp hai tập = 1..5, không có 7 (ReceiptMain
 * from=approval alldjlx cũng không chứa 7); cấp kho thật do
 * backend lọc tiếp. MyTemporaryCrkdj ddlDJLX chỉ Wbrk=1. */
export const RECEIPT_APPROVAL_DJLX_OPTIONS = RECEIPT_DJLX_OPTIONS.filter(
  (o) => o.value !== '7',
);

/**
 * dot-1679: ngày mặc định lưới ReceiptMain theo Query.cshtml gốc
 * (txtStartDate hôm nay 00:00, txtEndDate hôm nay+2 giờ; ô date +
 * BFF jssj cuối ngày). Dùng cho kho/nhap-kho|xuat-kho|
 * xuat-truc-tiep — trước ngày trống nên backend MinDate..hiện mọi
 * thời gian, khác chung-tu/duyet/tam-luu đã đúng từ dot-1658.
 */
export function herpReceiptSearchToday(now = new Date()): string {
  // dot-1693: giờ Việt Nam tường minh (gốc DateTime.Now server
  // bệnh viện), không theo TZ tiến trình Next.
  return herpVietnamToday(now);
}

/** dot-1672: Approval/MyTemporaryCrkdj gốc đọc querystring djlx —
 * có djlx thì txtStartDate=1970-01-01 + ddlDJLX=djlx (link từ
 * trang chủ/pending mở mọi thời gian theo loại phiếu). Chỉ nhận
 * giá trị thuộc dropdown trang đó (fail-closed): giá trị lạ/mảng
 * bỏ qua, giữ mặc định hôm nay như không có querystring — gốc
 * jQuery .val() giá trị ngoài dropdown cũng không chọn được. */
export function herpReceiptDjlxFromQuery(
  raw: string | string[] | undefined,
  allowed: readonly { value: string }[],
): string | undefined {
  if (typeof raw !== 'string') return undefined;
  return allowed.some((o) => o.value === raw) ? raw : undefined;
}

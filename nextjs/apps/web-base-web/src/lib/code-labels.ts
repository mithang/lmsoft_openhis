/**
 * dot-1417 — nhãn Việt cho mã giá trị BaseWeb, CHỈ giá trị có bằng chứng
 * trong gốc .NET (enum/formatter/form/entity comment). Mã lạ giữ nguyên
 * mã thô, không đoán. Chỉ hiển thị — payload/form/schema không đổi.
 *
 * Bằng chứng:
 * - dllb: EnumSfdlDllb (Base.Infrastructure/Infrastructure/EnumDB.cs)
 *   yp=1 "Thuốc", zlxm=2 "Hạng mục điều trị", flzxm=3 "Hạng mục không
 *   điều trị"; formatter colModel ChargeCategory/Index.cshtml cùng 3 nhãn,
 *   mã khác gốc hiện "" — ở đây giữ mã để trung thực thay vì ẩn.
 * - brxzlb: EnumJykxzlx (Sett.Infrastructure/Domain/Enums.cs) zf=0
 *   "Tự phí", yb=1 "BHYT"; formatter PatientCharacteristics/Index.cshtml
 *   $.enum.getDescByValue("EnumJykxzlx", …). (Bản ClientEnum ở Center
 *   ghi 0 là "Tự chi trả" — cùng nghĩa, lấy wording của Sett gốc.)
 * - languageType: User/Form.cshtml checkbox "Tiếng Anh" checked khi
 *   LanguageType === "en"; UserController/API: "true"/"en" → "en",
 *   còn lại null (mặc định). Giá trị khác "en"/rỗng giữ mã.
 * - Cờ chi tiết: SysChargeItem Form.cshtml (ybbz select 1 Có/0 Không;
 *   ssbz "Cờ thực hiện", tsbz "Cờ đặc biệt", sfbz "Cờ thu phí" checkbox)
 *   + SysChargeItemEntity comment (ssbz 0 Không cần thực hiện/1 Cần thực
 *   hiện; tsbz 0 Hạng mục thông thường/1 Hạng mục đặc biệt; sfbz 0 Hạng
 *   mục không thu phí/1 Hạng mục thu phí; ybbz 1 BHYT/0 Tự trả — nhãn
 *   form gốc là Có/Không nên dùng Có/Không). Thuốc: SysMedicineAdd.cshtml
 *   ybbz 1 Có/0 Không; lsbz bool? trong SysMedicineEntity.
 *
 * KHÔNG map (không đủ bằng chứng, giữ mã + nhãn "(mã)"):
 * - zhxz (xt_xjzffs): entity chỉ ghi "Tính chất tài khoản"; form/index
 *   SysForCashPay gốc không có field/formatter zhxz; code Sett chỉ so
 *   zhxz == 'a' để lọc phương thức nạp tài khoản, không có dictionary
 *   nhãn. EnumXTZHXZ là tính chất tài khoản bệnh nhân (xt_zh), khác
 *   bảng — không áp sang.
 * - sys-items `type`: GetItemDetailsList trả Type = Sys_Items.Code
 *   (khóa consumer, vd OrganizeType), không kèm Name của loại; không
 *   hardcode dictionary tên loại.
 * - zxks (hạng mục thu phí): SysChargeItem Form.cshtml "Khoa thực hiện
 *   mặc định" bindSelect Department/GetTreeSelectJson — giá trị là mã
 *   khoa, chi tiết không có lookup tên khoa nên giữ mã, sửa nhãn đúng.
 */

export const DLLB_LABELS: Record<string, string> = {
  '1': 'Thuốc',
  '2': 'Hạng mục điều trị',
  '3': 'Hạng mục không điều trị',
};

export const BRXZLB_LABELS: Record<string, string> = {
  '0': 'Tự phí',
  '1': 'BHYT',
};

function codeText(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s === '' ? null : s;
}

/** Nhãn theo map; rỗng → "—", mã lạ → giữ nguyên mã. */
export function labelFromMap(v: unknown, labels: Record<string, string>): string {
  const s = codeText(v);
  if (s === null) return '—';
  return labels[s] ?? s;
}

/** languageType: "en" → Tiếng Anh; rỗng → Mặc định; mã lạ giữ mã. */
export function languageTypeLabel(v: unknown): string {
  const s = codeText(v);
  if (s === null) return 'Mặc định';
  if (s === 'en') return 'Tiếng Anh';
  return s;
}

/**
 * Cờ 0/1 (hoặc boolean) → nhãn cặp [khi 0, khi 1] theo gốc.
 * Rỗng → "—"; giá trị ngoài 0/1/true/false giữ nguyên mã.
 */
export function flagLabel(v: unknown, whenZero: string, whenOne: string): string {
  if (v === null || v === undefined || v === '') return '—';
  if (v === true || v === 1 || v === '1' || v === 'true') return whenOne;
  if (v === false || v === 0 || v === '0' || v === 'false') return whenZero;
  return String(v);
}

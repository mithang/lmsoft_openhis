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
 *   (khóa consumer, vd OrganizeType), không kèm Name của loại;
 *   dot-1433 tra tên thật qua ItemsType_GetTreeJson (code-lookups.ts),
 *   không hardcode dictionary tên loại.
 * - zfxz (thuốc + hạng mục thu phí): formatter colModel gốc
 *   SysMedicine/Index.cshtml và SysChargeItem/Index.cshtml cùng map
 *   0 Được thanh toán/1 Tự trả/2 Tự trả theo loại/3 Tự túc hoàn toàn/
 *   4 Loại A/5 Loại B/6 Loại C = EnumZiFuXingZhi (EnumDB.cs);
 *   EnumZFXZv2/form chỉ cho chọn 1/4/5/6 nhưng hiển thị gốc phủ 0–6.
 * - jzlx (thuốc): form SysMedicineAdd.cshtml nhãn "Loại ghi sổ khu
 *   bệnh", dropdown EnumBQJZQZ (EnumDB.cs) Day=1 "Làm tròn theo ngày",
 *   Times=2 "Làm tròn theo lần"; CIS DoctorserviceDmnService CASE
 *   1 day/2 times khớp. Giá trị 0 mâu thuẫn nguồn (CIS
 *   InpatientOrderPackage 0=times; comment SysMedicinePropertyEntity
 *   0=mỗi bữa/1=mỗi lần) nên 0 giữ mã, không đoán.
 * - dllx (hạng mục thu phí): KHÔNG phải mã — ChargeItemService
 *   (Center) select lxmc.Name dllx (tên loại ChargeCateType từ
 *   V_C_Sys_ItemsDetail) nên hiển thị text sẵn, không map.
 * - zxks (hạng mục thu phí): SysChargeItem Form.cshtml "Khoa thực hiện
 *   mặc định" bindSelect Department/GetTreeSelectJson — giá trị là mã
 *   khoa; dot-1433 tra tên khoa qua Department_GetTreeSelectJson theo
 *   org của hạng mục (code-lookups.ts), không tra được giữ mã.
 */

export const DLLB_LABELS: Record<string, string> = {
  '1': 'Thuốc',
  '2': 'Hạng mục điều trị',
  '3': 'Hạng mục không điều trị',
};

export const ZFXZ_LABELS: Record<string, string> = {
  '0': 'Được thanh toán',
  '1': 'Tự trả',
  '2': 'Tự trả theo loại',
  '3': 'Tự túc hoàn toàn',
  '4': 'Loại A',
  '5': 'Loại B',
  '6': 'Loại C',
};

export const JZLX_LABELS: Record<string, string> = {
  '1': 'Làm tròn theo ngày',
  '2': 'Làm tròn theo lần',
};

export const BRXZLB_LABELS: Record<string, string> = {
  '0': 'Tự phí',
  '1': 'BHYT',
};

function codeText(v: unknown): string | null {
  // dot-2052: mã object/mảng/không hữu hạn -> null ('—'/Mặc định)
  // thay '[object Object]'/'Infinity'; bool giữ cho flagLabel,
  // chuỗi trim/số hữu hạn giữ mã lạ như cũ.
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : null;
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return s === '' ? null : s;
}

/** Nhãn theo map; rỗng → "—", mã lạ → giữ nguyên mã. */
export function labelFromMap(v: unknown, labels: Record<string, string>): string {
  const s = codeText(v);
  if (s === null) return '—';
  // Vòng 45 S4: hasOwn như cổng allowlist dot-523 — mã lạ
  // 'toString'/'constructor'/'__proto__' từng khớp giá trị kế
  // thừa Object.prototype (hàm/object) thay vì giữ nguyên mã;
  // nhãn own hỏng (không phải chuỗi không trống) cũng không
  // được che mã thật thành nhãn rỗng/giả.
  const label = Object.hasOwn(labels, s) ? labels[s] : undefined;
  return typeof label === 'string' && label !== '' ? label : s;
}

/** zfxz theo formatter gốc/EnumZiFuXingZhi; rỗng "—", mã lạ giữ mã. */
export function zfxzLabel(v: unknown): string {
  return labelFromMap(v, ZFXZ_LABELS);
}

/** jzlx theo EnumBQJZQZ/form gốc (1/2); 0 mâu thuẫn nguồn nên giữ mã. */
export function jzlxLabel(v: unknown): string {
  return labelFromMap(v, JZLX_LABELS);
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
  // dot-1966: cờ đệm trắng ' 1 '/' true ' so như labelFromMap;
  // toàn trắng rỗng, mã lạ hiện mã đã trim.
  const s = codeText(v);
  if (s === null) return '—';
  if (v === true || s === '1' || s === 'true') return whenOne;
  if (v === false || s === '0' || s === 'false') return whenZero;
  return s;
}

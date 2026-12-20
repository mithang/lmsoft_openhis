/**
 * dot-1482: nhãn enum OR cho cột/form/panel còn hiện mã thô, chỉ map giá trị
 * có bằng chứng gốc .NET; giá trị lạ giữ mã kèm ghi chú chưa xác minh
 * (mẫu pat-enum-labels dot-1403), không bịa nhãn. Payload/filter không đổi.
 *
 * - sqzt đơn (EnumSqzt, OR EnumDB.cs:37-55): 1 Chờ duyệt/2 Đã duyệt/
 *   3 Đã hủy đơn. Nguồn cột: OR_ApplyInfo.sqzt (GetOpApplybyzyh,
 *   GetOpApplybyApplyNo, GetApplyInfoByKey).
 * - sqzt xếp lịch (EnumSSzt, EnumDB.cs:60-82; formatter gốc
 *   OpArrangement/Index.cshtml cột sqzt): 1 Chờ xếp lịch/2 Đã xếp lịch/
 *   3 Đã hủy bỏ/4 Đã đăng ký. Nguồn cột: OR_Arrangement.sqzt
 *   (GetArrangeList b.sqzt, GetArrangeObjByApplyId b.sqzt, grid đăng ký
 *   a.sqzt in (2,4)). Rỗng (chưa xếp, left join) hiện '—' như ô rỗng khác.
 * - sqzt đăng ký (EnumSSdjzt, EnumDB.cs:88-96): 1 Chờ đăng ký/2 Đã đăng ký/
 *   3 Hủy đăng ký. Nguồn cột: OR_Registration.sqzt (GetPatOpRegistList).
 * - ssjb (EnumSSjb, EnumDB.cs:100-110): 1-4 Cấp I/II/III/IV.
 * - isgl/isjun (EnumIsgl/EnumIsjun, EnumDB.cs:115-132): 0 Không/1 Có.
 * - xb/sex (formatter gốc OpApply/Index.cshtml:91-99): 1 Nam/2 Nữ,
 *   còn lại Không xác định.
 * - mzzybz (formatter gốc SysChargeTemplate/ChargeTemplateIndex.cshtml:49-59):
 *   0 Chung/1 Ngoại trú/2 Nội trú (gốc else -> Nội trú; mã lạ ngoài 0/1/2
 *   giữ chưa xác minh thay vì mượn nhánh else).
 * - zt mẫu phí (ChargeTemplateIndex.cshtml:61-65 toggle theo "1"; option
 *   form Next.js true/false): 1/true Hiệu lực, 0/false Không hiệu lực.
 * - kffw phạm vi mẫu phí: option form cùng trang mau-phi 0 Toàn viện/
 *   1 Khoa/2 Cá nhân (không có formatter gốc trong view).
 *
 * dot-1497 (residual dot-1482): qkdj/hljb/wzjb/languageType/selfPayKind.
 * - hljb/wzjb: cột zy_brxxk qua OPApply GetPatInfo (OPApplyDmnService.cs
 *   GetPatList/GetPatInfobyzyh SELECT [wzjb],[hljb] FROM zy_brxxk); hệ enum
 *   CIS của chính bảng đó: EnumHljb (CIS EnumDBzy.cs:286-308) 1 Cấp I/
 *   2 Cấp II/3 Cấp III/4 Cấp đặc biệt (formatter CIS
 *   _InpatientMahjongCardList.cshtml $.enum.getDescByValue("EnumHljb")),
 *   EnumWzjb (EnumDBzy.cs:336-353) 1 Thông thường/2 Bệnh nặng/3 Nguy kịch
 *   (select gốc EntryAreaFrom.cshtml data-EnumType="EnumWzjb"). Không mượn
 *   wording Center ClientEnum ("I Cấp"/"Đặc cấp") vì nguồn là CIS.
 * - selfPayKind = zfxz của SysChargeItemVO qua GetChargeItemPage
 *   (ChargeItemService.cs zfxz = a.zfxz): formatter grid danh mục hạng mục
 *   phí SysChargeItem/Index.cshtml:93-95 map 0 Được thanh toán/1 Tự trả/
 *   2 Tự trả theo loại/3 Tự túc hoàn toàn/4 Loại A/5 Loại B/6 Loại C
 *   (= EnumZiFuXingZhi Base EnumDB.cs:61-96, Jia/Yi/Bing ngầm 4/5/6).
 *   Form ghi hiện hành ChargeItemForm.cshtml dùng EnumZFXZv2 (chỉ 1/4/5/6)
 *   nhưng hiển thị vẫn theo formatter grid 0-6 cho dữ liệu cũ 0/2/3.
 * - languageType = Sys_User.LanguageType qua GetSysUserPage
 *   (SysUserDmnService.cs LanguageType = a.LanguageType): writer duy nhất
 *   chuẩn hóa "true"/"en" -> "en", còn lại null (HOSP UserController.cs:94;
 *   HOSP.API BaseController.UserStaff.cs:63-69); form gốc checkbox
 *   "Tiếng Anh" checked iff === "en" (User/Form.cshtml:35,79). Rỗng giữ
 *   '—' (không suy ngôn ngữ mặc định), giá trị khác giữ mã chưa xác minh.
 * - qkdj KHÔNG phải enum: OR_Registration.qkdj (getRegistrationInfo
 *   OPRegisterDmnService.cs a.qkdj cả 2 nhánh) là Code của danh mục
 *   OR_NotchGrade; form gốc PostoperativeReg.cshtml:241,401-406 bindSelect
 *   GetNotchGradelist id=Code text=Name (CommonDmnService.cs:203-215
 *   SELECT Code,Name FROM OR_NotchGrade zt='1' theo org). Nhãn = Name thật
 *   join từ danh mục đó; chưa tải/lỗi tải hiện mã gốc, đã tải mà mã lạ giữ
 *   mã chưa xác minh (mẫu cyfs dot-1418). Không hardcode cấp vết mổ.
 */

function codeOf(value: unknown): string {
  // dot-2056: object/mảng/Infinity trước đây thành mã '[object Object]'/
  // '1'/'Infinity' khớp nhãn giả; bool giữ 'true'/'false' cho ztLabel.
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'boolean') return String(value);
  return '';
}

function labelFrom(map: Record<string, string>, value: unknown): string {
  const code = codeOf(value);
  if (!code) return '—';
  // dot-1802: mã '__proto__'/'constructor'/'toString' qua map[code] trả
  // Object.prototype/hàm (không phải string) -> render vỡ; chỉ own-key
  // mới là nhãn, còn lại mã chưa xác minh như mã lạ khác.
  return Object.hasOwn(map, code) ? map[code] : `Mã ${code} (chưa xác minh ý nghĩa)`;
}

const SQZT_LABELS: Record<string, string> = {
  '1': 'Chờ duyệt',
  '2': 'Đã duyệt',
  '3': 'Đã hủy đơn',
};

/** sqzt của đơn xin mổ (EnumSqzt): 1/2/3 -> nhãn enum; khác -> mã chưa xác minh. */
export function sqztLabel(value: unknown): string {
  return labelFrom(SQZT_LABELS, value);
}

/**
 * dot-1657: sqzt của GetApplyInfoByKey KHÔNG còn là mã — controller gốc
 * (cả OR Web lẫn OR.API OpArrangementController) đã đổi
 * entity.sqzt = ((EnumSqzt)int.Parse(sqzt)).GetDescription() trước khi
 * gán ApplyVO.sqzt, nên payload là text "Chờ duyệt"/"Đã duyệt"/
 * "Đã hủy đơn" (mã lạ ngoài 1-3: GetDescription trả chính số đó).
 * Cột cũ qua sqztLabel (map mã) nên hiện
 * "Mã Chờ duyệt (chưa xác minh ý nghĩa)". Helper này nhận cả text
 * Description lẫn mã 1/2/3 (nếu backend thôi đổi text), rỗng '—',
 * còn lại giữ mã chưa xác minh. Chỉ dùng cho GetApplyInfoByKey —
 * GetGridListOP/GetFormJson sqzt vẫn là mã, giữ sqztLabel.
 */
export function applyInfoSqztLabel(value: unknown): string {
  const code = codeOf(value);
  if (!code) return '—';
  if (Object.values(SQZT_LABELS).includes(code)) return code;
  return sqztLabel(code);
}

const SSZT_LABELS: Record<string, string> = {
  '1': 'Chờ xếp lịch',
  '2': 'Đã xếp lịch',
  '3': 'Đã hủy bỏ',
  '4': 'Đã đăng ký',
};

/** sqzt của lịch xếp (EnumSSzt): 1/2/3/4 -> nhãn enum; khác -> mã chưa xác minh. */
export function ssztLabel(value: unknown): string {
  return labelFrom(SSZT_LABELS, value);
}

/**
 * dot-1649: sqzt của grid/chi tiết sắp xếp (OpArrangementDmnService
 * GetArrangeList/GetArrangeObjByApplyId: b.sqzt là OR_Arrangement.sqzt
 * qua left join từ OR_ApplyInfo nên chưa xếp lịch thì sqzt null;
 * filter sszt dùng isnull(b.sqzt,1)=@sszt nên lọc "Chờ xếp lịch" gồm
 * cả null; formatter gốc OpArrangement/Index else -> "Chờ xếp lịch",
 * ArrangementDetail nhánh else cùng hành vi dpb=1). Rỗng/null/toàn
 * khoảng trắng ở các endpoint này là chưa xếp -> "Chờ xếp lịch" như
 * gốc; mã lạ không rỗng giữ chưa xác minh, không mượn nhánh else.
 * Chỉ dùng cho bề mặt left-join này — ssztLabel thường (dòng lịch xếp
 * thật) rỗng vẫn '—'. Cột phải khai formatEmpty (dot-1649) kẻo guard
 * ô rỗng dot-1424 chặn trước formatter.
 */
export function arrangeListSsztLabel(value: unknown): string {
  if (!codeOf(value)) return 'Chờ xếp lịch';
  return ssztLabel(value);
}

const DJZT_LABELS: Record<string, string> = {
  '1': 'Chờ đăng ký',
  '2': 'Đã đăng ký',
  '3': 'Hủy đăng ký',
};

/** sqzt của đăng ký sau mổ (EnumSSdjzt): 1/2/3 -> nhãn enum; khác -> mã chưa xác minh. */
export function djztLabel(value: unknown): string {
  return labelFrom(DJZT_LABELS, value);
}

/**
 * dot-1638: djzt của grid GetPagintionListForRegistration
 * (OPRegisterDmnService.GetPagintionList: a.sqzt là OR_Arrangement.sqzt
 * in (2,4), b.sqzt as djzt là OR_Registration.sqzt qua left join nên
 * chưa đăng ký thì djzt null; filter djzt='1' gồm cả b.sqzt null).
 * View gốc OpRegister/Index chỉ hiện cột djzt "Trạng thái đăng ký"
 * (formatter 1/2/3, else "Chờ đăng ký"), cột sqzt bị comment — grid
 * Next.js cũ hiện sqzt/ssztLabel nên lọc Hủy đăng ký vẫn thấy
 * "Đã xếp lịch", lọc Chờ đăng ký thấy "Đã xếp lịch" thay vì
 * "Chờ đăng ký". Rỗng/null/toàn khoảng trắng ở endpoint này là
 * chưa đăng ký -> "Chờ đăng ký" như gốc; mã lạ không rỗng giữ chưa
 * xác minh, không mượn nhánh else. Cột phải khai formatEmpty
 * (dot-1649) kẻo guard ô rỗng dot-1424 chặn trước formatter. Chỉ
 * dùng cho endpoint này —
 * djztLabel thường (dòng đăng ký thật) rỗng vẫn '—'.
 */
export function registrationListDjztLabel(value: unknown): string {
  if (!codeOf(value)) return 'Chờ đăng ký';
  return djztLabel(value);
}

const SSJB_LABELS: Record<string, string> = {
  '1': 'Cấp I',
  '2': 'Cấp II',
  '3': 'Cấp III',
  '4': 'Cấp IV',
};

/** ssjb cấp phẫu thuật (EnumSSjb): 1-4 -> Cấp I-IV; khác -> mã chưa xác minh. */
export function ssjbLabel(value: unknown): string {
  return labelFrom(SSJB_LABELS, value);
}

const YES_NO_LABELS: Record<string, string> = {
  '0': 'Không',
  '1': 'Có',
};

/** isgl/isjun (EnumIsgl/EnumIsjun): 0 Không/1 Có; khác -> mã chưa xác minh. */
export function yesNoLabel(value: unknown): string {
  return labelFrom(YES_NO_LABELS, value);
}

/** xb/sex giới tính (formatter gốc OpApply): 1 Nam/2 Nữ/còn lại Không xác định. */
export function genderLabel(value: unknown): string {
  const code = codeOf(value);
  if (!code) return '—';
  if (code === '1') return 'Nam';
  if (code === '2') return 'Nữ';
  return 'Không xác định';
}

const MZZYBZ_LABELS: Record<string, string> = {
  '0': 'Chung',
  '1': 'Ngoại trú',
  '2': 'Nội trú',
};

/** mzzybz dấu hiệu ngoại/nội trú mẫu phí: 0/1/2 -> nhãn gốc; khác -> mã chưa xác minh. */
export function mzzybzLabel(value: unknown): string {
  return labelFrom(MZZYBZ_LABELS, value);
}

const ZT_LABELS: Record<string, string> = {
  '1': 'Hiệu lực',
  true: 'Hiệu lực',
  '0': 'Không hiệu lực',
  false: 'Không hiệu lực',
};

/** zt hiệu lực mẫu phí: 1/true Hiệu lực, 0/false Không hiệu lực; khác -> mã chưa xác minh.
 * dot-1763: DTO zt là string, form gửi 'true'/'false' còn .NET bool
 * ToString là 'True'/'False' -> khớp true/false không phân biệt hoa/thường
 * ở chi tiết/grid mẫu phí, mã lạ vẫn chưa xác minh. Chỉ nhãn hiển thị. */
export function ztLabel(value: unknown): string {
  const code = codeOf(value);
  const lower = code.toLowerCase();
  if (lower === 'true' || lower === 'false') return ZT_LABELS[lower];
  return labelFrom(ZT_LABELS, value);
}

const KFFW_LABELS: Record<string, string> = {
  '0': 'Toàn viện',
  '1': 'Khoa',
  '2': 'Cá nhân',
};

/** kffw phạm vi mẫu phí: 0/1/2 -> nhãn option form; khác -> mã chưa xác minh. */
export function kffwLabel(value: unknown): string {
  return labelFrom(KFFW_LABELS, value);
}

const HLJB_LABELS: Record<string, string> = {
  '1': 'Cấp I',
  '2': 'Cấp II',
  '3': 'Cấp III',
  '4': 'Cấp đặc biệt',
};

/** hljb cấp chăm sóc zy_brxxk (EnumHljb CIS): 1-4 -> nhãn; khác -> mã chưa xác minh. */
export function hljbLabel(value: unknown): string {
  return labelFrom(HLJB_LABELS, value);
}

const WZJB_LABELS: Record<string, string> = {
  '1': 'Thông thường',
  '2': 'Bệnh nặng',
  '3': 'Nguy kịch',
};

/** wzjb mức độ nguy kịch zy_brxxk (EnumWzjb CIS): 1/2/3 -> nhãn; khác -> mã chưa xác minh. */
export function wzjbLabel(value: unknown): string {
  return labelFrom(WZJB_LABELS, value);
}

const ZFXZ_LABELS: Record<string, string> = {
  '0': 'Được thanh toán',
  '1': 'Tự trả',
  '2': 'Tự trả theo loại',
  '3': 'Tự túc hoàn toàn',
  '4': 'Loại A',
  '5': 'Loại B',
  '6': 'Loại C',
};

/**
 * selfPayKind/zfxz hạng mục phí: 0-6 theo formatter SysChargeItem gốc
 * (EnumZiFuXingZhi); ngoài 0-6 -> mã chưa xác minh, không mượn nhánh else.
 */
export function selfPayKindLabel(value: unknown): string {
  return labelFrom(ZFXZ_LABELS, value);
}

const LANGUAGE_TYPE_LABELS: Record<string, string> = {
  en: 'Tiếng Anh',
};

/**
 * languageType người dùng: chỉ "en" có bằng chứng (writer chuẩn hóa về
 * "en"/null, checkbox gốc Tiếng Anh); rỗng '—', khác -> mã chưa xác minh.
 */
export function languageTypeLabel(value: unknown): string {
  return labelFrom(LANGUAGE_TYPE_LABELS, value);
}

/** Một mục danh mục cấp vết mổ OR_NotchGrade (value Code, text Name như gốc). */
export interface NotchGradeOption {
  code: string;
  name: string;
}

/**
 * Parse data GetNotchGradelist (mảng ORNotchGradeEntity; nhận cả
 * PascalCase Code/Name lẫn camelCase code/name). Không phải mảng -> null
 * (chưa tải/lỗi tải); mảng rỗng -> [] (danh mục rỗng thật). Mục thiếu
 * Code/Name bị bỏ, Code trùng giữ mục đầu để kết quả ổn định.
 */
export function parseNotchGradeList(data: unknown): NotchGradeOption[] | null {
  if (!Array.isArray(data)) return null;
  const items: NotchGradeOption[] = [];
  const seen = new Set<string>();
  for (const raw of data) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const rec = raw as Record<string, unknown>;
    // dot-1763: Code/Name ''/toàn khoảng trắng qua ?? che code/name thật.
    const code = codeOf(rec.Code) || codeOf(rec.code);
    const name = codeOf(rec.Name) || codeOf(rec.name);
    // dot-1776: Code cấp vết mổ trùng khác hoa/thường là cùng mục.
    if (!code || !name || seen.has(code.toLowerCase())) continue;
    seen.add(code.toLowerCase());
    items.push({ code, name });
  }
  return items;
}

/**
 * Nhãn qkdj theo danh mục cấp vết mổ đã tải.
 * - grades null/undefined (chưa tải xong hoặc lỗi tải): mã gốc nguyên văn.
 * - có trong danh mục: Name thật.
 * - đã tải nhưng mã lạ: giữ mã + ghi chú chưa xác minh.
 * - rỗng/null: '—'.
 */
export function qkdjLabel(
  value: unknown,
  grades: readonly NotchGradeOption[] | null | undefined,
): string {
  const code = codeOf(value);
  if (!code) return '—';
  if (!grades) return code;
  return (
    grades.find((g) => g.code === code)?.name ??
    grades.find((g) => g.code.toLowerCase() === code.toLowerCase())?.name ??
    `Mã ${code} (chưa xác minh ý nghĩa)`
  );
}

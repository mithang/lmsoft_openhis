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
 */

function codeOf(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function labelFrom(map: Record<string, string>, value: unknown): string {
  const code = codeOf(value);
  if (!code) return '—';
  return map[code] ?? `Mã ${code} (chưa xác minh ý nghĩa)`;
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

const DJZT_LABELS: Record<string, string> = {
  '1': 'Chờ đăng ký',
  '2': 'Đã đăng ký',
  '3': 'Hủy đăng ký',
};

/** sqzt của đăng ký sau mổ (EnumSSdjzt): 1/2/3 -> nhãn enum; khác -> mã chưa xác minh. */
export function djztLabel(value: unknown): string {
  return labelFrom(DJZT_LABELS, value);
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

/** zt hiệu lực mẫu phí: 1/true Hiệu lực, 0/false Không hiệu lực; khác -> mã chưa xác minh. */
export function ztLabel(value: unknown): string {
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

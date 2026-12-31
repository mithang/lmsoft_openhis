/**
 * So khớp/dedupe mã đệm khoảng trắng còn lại (dot-1919, cùng lớp
 * dropdown dot-1897/dot-1912) — client-safe, không kéo server-only.
 *
 * Các mã dưới đây đều là chuỗi nguyên văn từ schema BFF
 * (nullableStr không trim) nhưng đích so khớp/ghi lại chuẩn hóa:
 * - DonXinClient: Id đơn xin đệm char ('A1   ') vào tập đã chọn
 *   nguyên văn, join(',') thành shbhlist đệm — BFF don-xin/phe-duyet
 *   (dot-1681) đòi mọi đoạn id === id.trim() và không trùng nên phê
 *   duyệt luôn 400; hai dòng 'A1'/'A1   ' cũng thành hai mục chọn
 *   cho cùng một đơn. Nay khóa chọn là mã đã trim (Set tự dedupe),
 *   Id trắng/vắng không chọn được (trước đây chọn được nhưng gửi đi
 *   chắc chắn bị BFF từ chối).
 * - ChamDiemClient: ô qxs khóa theo Code nguyên văn và entity gửi
 *   mọi dòng — hai dòng Code '1'/'1   ' thành hai ô số lỗi riêng rồi
 *   BFF cham-diem trim Code (dot-1840) + kiểm trùng sau trim nên cả
 *   lần lưu 400. Nay dedupe dòng theo Code đã trim giữ dòng đầu
 *   (như option dropdown giữ option đầu), khóa qxs/entity là mã trim.
 *   Dòng Code trắng/vắng giữ nguyên (không giấu dữ liệu; BFF vẫn
 *   từ chối Code rỗng như cũ).
 * - HangMucClient: bấm Sửa điền zklx nguyên văn vào select chỉ có
 *   option '1'/'2' — zklx đệm '1   ' làm select trống, kiểm bắt buộc
 *   trim vẫn qua, rồi BFF hang-muc z.enum(['1','2']) không trim từ
 *   chối 400. Nay điền mã đã trim; mã lạ thật vẫn nguyên văn (select
 *   trống + BFF chặn như cũ).
 * - BllxTree: IsRoot chuỗi đệm '1   ' so exact '1' trượt nên hiện mã
 *   thô thay vì nhãn 'Gốc'. Nay trim trước khi so; giá trị khác giữ
 *   nguyên văn hiển thị như cũ.
 *
 * Chỉ trim, không gộp biến thể hoa/thường ('a1'/'A1' vẫn tách —
 * quyết định riêng như departmentCode dot-1897).
 */
import { hasNonNullSecretField } from './strip-payload';

export function trimmedCode(value: unknown): string {
  // dot-2053: mã identity chỉ chuỗi (trim)/số hữu hạn; object
  // trước đây '[object Object]', mảng ['A1'] thành mã 'A1', bool
  // 'true', Infinity thành mã chọn/gửi được. Rác -> '' như vắng.
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

/**
 * dot-2053: text form/payload echo từ dòng gốc (Name/Remark) —
 * chuỗi giữ nguyên văn, số hữu hạn thành chuỗi; bool/object/
 * mảng/không hữu hạn -> fallback (mặc định '') thay vì nạp
 * '[object Object]'/'true' vào form rồi lưu đè dữ liệu thật.
 */
export function scalarFormText(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

/**
 * dot-2053: số echo từ dòng gốc (Score/qxs) — số hữu hạn hoặc
 * chuỗi số nguyên văn mới nhận; bool/mảng [2]/object/chuỗi rác
 * -> null để caller chặn lưu/chặn điền thay vì Number(...) biến
 * thành 1/2/NaN rồi gửi điểm giả.
 */
export function scalarNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  // dot-2091: Number() trần nhận "0x10"->16/"1e2"->100/"+5"/".5"/
  // "5." thành Score/qxs giả gửi lưu — chỉ thập phân thuần
  // (âm/dương, phần lẻ tùy chọn như Score 2.5) mới nhận; số JSON
  // hữu hạn ở trên giữ nguyên.
  if (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value.trim())) {
    const n = Number(value.trim());
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/**
 * dot-2101: ô Số lỗi (qxs) ChamDiemClient — gốc ScoreItemVo.qxs
 * int? và BFF cham-diem zod int 0..20, nhưng guard client cũ qua
 * Number(v) trần nên "0x10"->16/"0b101"->5/"1e1"->10/"+5"/"5.0"/
 * "5." qua thành số lỗi giả gửi lưu (BFF chỉ thấy số nguyên cuối
 * nên không chặn được dạng chữ người dùng gõ). Nay chỉ nguyên thập
 * phân thuần 0..20 (đệm trắng/007 như intParamOf dot-2087, số JSON
 * nguyên trong miền) mới là qxs; bool/mảng [2]/object/rỗng/lẻ/âm/
 * vượt 20 -> null để caller chặn lưu kèm nhãn như dot-321.
 */
export function qxsInputValue(value: unknown): number | null {
  if (typeof value === 'number')
    return Number.isInteger(value) && value >= 0 && value <= 20 ? value : null;
  if (typeof value !== 'string' || !/^\d+$/.test(value.trim())) return null;
  const n = Number(value.trim());
  return n <= 20 ? n : null;
}

/**
 * Khóa React cho danh sách chỉ-đọc còn hiện cả dòng trùng mã (không
 * giấu dữ liệu như dedupeRowsByTrimmedCode): mã đệm/trắng/trùng hẳn
 * trước đây thành khóa trùng nhau (Id '   ' của hai loại mẫu, account
 * trùng) khiến React dùng lại DOM/state của dòng này cho dòng kia —
 * vd expanded của BllxTree khóa theo Id nên mở một loại trắng-Id mở
 * luôn loại trắng-Id còn lại. Nay khóa = mã đã trim (trắng/vắng ->
 * 'row') + chỉ số dòng gốc, mỗi dòng hiện ra một khóa riêng; mã
 * hoa/thường vẫn tách như trimmedCode.
 */
export function uniqueRowKey(code: unknown, index: number): string {
  return `${trimmedCode(code) || 'row'}-${index}`;
}

/**
 * Id dòng có thao tác Sửa/Xóa được không (dot-1952): QcItemSchema.Id
 * là nullableNum (mrqc-api) nên dòng hạng mục có thể Id vắng/null/0/
 * âm/lẻ/vượt int gốc, trong khi BFF hang-muc POST đòi Id nguyên
 * dương <= 2147483647 khi czlx=update và DELETE đòi
 * isCanonicalPositiveId cùng miền (dot-1646/1676/1804). Trước đây
 * HangMucClient vẫn hiện Sửa/Xóa cho mọi dòng: Id vắng điền form
 * Id='' nên Lưu thành czlx=insert nhân đôi dòng im lặng, Id
 * 0/âm/lẻ/vắng Xóa gửi id=0/-1/1.5/null chắc chắn 400 sau hộp xác
 * nhận. Nay chỉ dòng Id nguyên dương trong miền int gốc mới có nút
 * thao tác (dòng còn lại vẫn hiện nguyên, như DonXin Id trắng
 * không checkbox dot-1919); chuỗi số không nhận vì schema là số.
 */
export function isActionableRowId(value: unknown): boolean {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= 2147483647;
}

/**
 * Giá trị đầu tiên không trắng trong chuỗi fallback hiển thị/id
 * (dot-1960): các trường tên/mã đều nullableStr nguyên văn nên tên
 * toàn khoảng trắng ('   ' truthy) trước đây chặn fallback mã qua
 * `??` — cột Khoa/Bác sĩ/Giường/Nhóm hiện '—' dù mã thật có sẵn,
 * và mẫu bệnh án Id trắng chặn MbId thật khiến dedupeDropdownOptions
 * (dot-1912) loại luôn option mẫu khỏi dropdown ChamDiem/HangMuc.
 * Nay bỏ qua giá trị trắng/vắng, giá trị thật giữ nguyên văn kể cả
 * đệm hai đầu (fmt/dedupe tự xử lý), không gộp hoa/thường; mọi giá
 * trị đều trắng/vắng thì undefined để fmt hiện '—' như cũ.
 */
export function firstNonBlank(...values: unknown[]): unknown {
  return values.find((v) => trimmedCode(v) !== '');
}

/**
 * dot-2123 (partial-fix77): Score hạng mục QC là `decimal`
 * (ZkxmEntityVo.cs) nhưng form chỉ chặn trần 7.9e28 (dot-2094)
 * rồi gửi Number(form.Score): chuỗi dưới trần mà quá chính xác
 * (9007199254740993, 123456789.123456789) qua finite/trần rồi
 * double làm tròn lặng lẽ thành điểm trừ sai. Chặn khi giá trị
 * thập phân đã gõ khác String(Number(v)) sẽ serialize (mẫu
 * decimal-precision base-web dot-1914): 1.5000/1e2/+5/.5/5./0
 * và giá trị cũ nạp sửa (String(Number) từ API) qua nguyên;
 * chuỗi không thập phân coi như mất chính xác để chặn.
 */
const DECIMAL_TEXT_RE = /^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:[eE]([+-]?\d+))?$/;

function normalizeDecimalText(value: string): string | null {
  const m = DECIMAL_TEXT_RE.exec(value.trim());
  if (!m) return null;
  const [, sign, mantissa, expPart] = m;
  const dot = mantissa.indexOf('.');
  const intPart = dot === -1 ? mantissa : mantissa.slice(0, dot);
  const fracPart = dot === -1 ? '' : mantissa.slice(dot + 1);
  let digits = (intPart + fracPart).replace(/^0+/, '');
  if (digits === '') return '0';
  let exp10 = (expPart ? Number(expPart) : 0) - fracPart.length;
  const trimmed = digits.replace(/0+$/, '');
  exp10 += digits.length - trimmed.length;
  digits = trimmed;
  return `${sign === '-' ? '-' : '+'}:${digits}:${exp10}`;
}

export function isScorePrecisionLost(value: string): boolean {
  const typed = normalizeDecimalText(value);
  if (typed === null) return true;
  const sent = normalizeDecimalText(String(Number(value)));
  return sent === null || sent !== typed;
}

/**
 * dot-2145 (partial-fix99): dòng rác trong mảng BFF MRQC — client
 * trước đây chỉ kiểm Array.isArray(json.data) rồi setRows trần
 * (DonXin/HangMuc/PatientSearch/StaffByDuty/SysConfig/TinNhan/
 * ManageBrowse/ChamDiem) và setTypes/setTemplates trần
 * (BllxTree/HangMucTypes + vòng types/templates ChamDiem/HangMuc),
 * nên dòng null/số/chuỗi/bool/mảng lồng vỡ render (row.<field>,
 * buildBllxTree t.Bllx, dedupeRowsByTrimmedCode row[field]) hoặc
 * đếm thành dòng thật. Spec BFF đối chiếu: mọi endpoint các client
 * này gọi đều qua typedRows/applyRows BFF fail-closed
 * (dot-2248: dòng rác ném lỗi 502, không lọc lặng) — dòng hợp
 * lệ luôn là object không phải mảng.
 * dot-2250 (verify242 partial-fix202, đảo lọc lặng FE dot-2145):
 * mọi BFF các caller gọi đều đã fail-closed ở tầng BFF —
 * typedRows z.array(rowSchema) (manage-api.ts, dot-2248; list
 * lồng bllx/blmb null/thiếu -> [] rỗng thật, WaitProc null ->
 * []) và applyRows z.array(MedicalApplySchema) (mrqc-api.ts,
 * don-xin) — nên payload FE hợp lệ không bao giờ chứa dòng
 * null/số/chuỗi/bool/mảng lồng lẫn dòng thật (phần tử .NET
 * luôn object entity/VO: MedicalBlController List<VO>,
 * QcController ToList(), NoticeJob/MsgQueue/LIS List<VO> —
 * spec đầy đủ ở comment typedRows dot-2248). Lọc lặng ở FE
 * biến payload lệch spec (BFF/proxy hỏng) thành danh sách
 * thiếu dòng giả thành công, che lệch counts/total. Nay
 * fail-closed: không phải mảng hoặc bất kỳ dòng nào không
 * phải object -> null, cả 17 caller đã sẵn nhánh null ->
 * throw lỗi tải tường minh; rỗng thật [] và mảng toàn object
 * (kể cả dòng {}) giữ nguyên thứ tự.
 * mrqc r7 s4: row trả nguyên passthrough nên field bí mật
 * non-null mọi cấp (dòng/lồng/chuỗi JSON, key Unicode) trong
 * payload BFF/proxy lệch spec cũng fail-closed -> null như dòng
 * rác; bí mật null và []/0/false/tiếng Việt thật giữ nguyên.
 */
export function objectRows<T>(value: unknown): T[] | null {
  if (!Array.isArray(value)) return null;
  if (hasNonNullSecretField(value)) return null;
  for (const r of value) {
    if (r === null || typeof r !== 'object' || Array.isArray(r)) return null;
  }
  return [...value] as T[];
}

export function dedupeRowsByTrimmedCode<T extends Record<string, unknown>>(
  rows: readonly T[],
  field: string,
): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const row of rows) {
    const code = trimmedCode(row[field]);
    if (code !== '') {
      if (seen.has(code)) continue;
      seen.add(code);
    }
    out.push(row);
  }
  return out;
}

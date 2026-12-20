import {
  getCenterDiaglist,
  getCenterPatients,
  type CenterDiag,
  type CenterPatient,
  type DrgMedRecord,
} from './manage-api';
import { parseDecimalNumber } from './text-normalize';

/**
 * Dựng record đầu vào engine DRG từ zyh (dot-108 #116) — chỉ đọc.
 * Sao chép đúng mẫu dot-86 web-mrqc (lib/drg-group.ts), KHÔNG kèm ví dụ
 * vendor (trang 360° chỉ nhóm hồ sơ thật, không có chế độ batch):
 *
 * Nguồn dữ liệu thật (WebAPI.Manage 8016, đã verify live 2026-12-13):
 * - Nhân khẩu: `getCenterPatients` với `srz=<zyh>` (brbz=1, khoảng ngày
 *   2024-10-01 → 2024-12-31 như probe dot-60) trả đúng 1 dòng zyh 01000 —
 *   đã verify live bằng app-token (probe-gate dot-108): srz=zyh trả đúng
 *   1 dòng, lọc thêm `Zyh === zyh` (trim) cho chắc.
 * - Chẩn đoán: `getCenterDiaglist(zyh)` — zdList = các Zddm, giữ thứ tự ZdOrder.
 *
 * Quy ước dựng record (khớp payload probe dot-86 đã PASS):
 * - Sex → gender (giữ nguyên chuỗi, vd "1"); Age → age (parse số đầu chuỗi,
 *   vd "25 tuoi" → 25). LƯU Ý: API trả Age "25 tuoi" → age 25, trong khi
 *   probe dot-86 dùng 26 (tính từ birth 2000-01-01) — chênh 1 tuổi này
 *   không đổi kết quả engine với hồ sơ 01000 (chẩn đoán 0.001 không phải
 *   mã ICD-10 thật nên engine vẫn trả 0000 "无法入组").
 * - DeptCode → dept; Ryrq → inHospitalTime = hiệu ngày dương lịch (bỏ giờ)
 *   từ ryrq tới hôm nay, tối thiểu 0 — khớp probe (2024-10-16 → 2026-12-13 = 788).
 * - leavingType="1" (đang nội trú — giá trị probe đã dùng; mặc định theo
 *   probe, không suy từ Cyrq khi Cyrq null).
 * - ageDay=0, weight=0, ssList=[] — 2 endpoint này không có thủ thuật
 *   (không bịa ssList), remark="".
 * - Không tìm thấy BN hoặc không có chẩn đoán nào → DrgRecordNotFoundError
 *   (BFF trả 404 trung thực, không bịa record).
 */

/** Lỗi dựng record thất bại vì hồ sơ không tồn tại / thiếu dữ liệu đầu vào. */
export class DrgRecordNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DrgRecordNotFoundError';
  }
}

/** Parse số tuổi: số nguyên đầu chuỗi ("25 tuoi" → 25, 25 → 25). */
export function parseAge(value: unknown): number | null {
  // dot-1662: Age boolean/object từng vỡ .trim() cả nhóm DRG.
  if (value === null || value === undefined || typeof value === 'boolean') return null;
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  // dot-1607: tuổi âm không hợp lệ -> null (trước gửi age âm vào engine).
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 && value <= 150
      ? Math.trunc(value)
      : null;
  }
  // dot-1631: neo đầu chuỗi — 'abc25' từng thành tuổi 25 gửi engine;
  // tuổi >150 không thể là tuổi người, coi như dữ liệu hỏng.
  // dot-1652: sau số phải là hết chuỗi/khoảng trắng ('25 tuoi' gốc) —
  // '25abc'/'25.9' từng thành tuổi 25; dấu '+' đầu vẫn là số tuổi.
  // dot-1743: '25.0 tuoi'/'25. tuoi' là tuổi 25 như Sex '1.0'/'1.';
  // '25.5' vẫn không phải tuổi nguyên -> null như cũ.
  const m = /^[+-]?\d+(?:\.0*)?(?=$|\s)/.exec(value.trim());
  if (!m) return null;
  const age = Number.parseInt(m[0], 10);
  return age >= 0 && age <= 150 ? age : null;
}

/**
 * Ngày dương lịch ghi trong chuỗi Ryrq (dot-1732): một ngữ pháp
 * dùng chung calcInHospitalDays + sameDrgPatientIdentity, trước
 * đây hai nơi lệch nhau — ISO 1 chữ số tháng/ngày/giờ
 * ('2024-10-6'/'T8:30'), 't...z' thường, slash kèm AM/PM hoặc
 * offset ('10/16/2024 8:30:00 AM'/'2024/10/16 08:30+07:00'),
 * chấm năm-tháng-ngày ('2024.10.16') đều là cùng ngày thật nhưng
 * identity coi mơ hồ và/hoặc calc trả null. Chỉ trả ngày khi
 * ngày tồn tại thật và giờ hợp lệ (AM/PM: giờ 1–12); ngày/giờ
 * hỏng/hậu tố rác -> null fail-closed như dot-1631/1640/1652.
 */
export function parseRyrqCalendarDate(
  raw: unknown,
): { year: number; month: number; day: number } | null {
  // dot-1756: Ryrq boolean/object runtime từng vỡ .trim() cả nhóm DRG.
  if (typeof raw !== 'string') return null;
  const text = raw.trim();
  // dot-1743 (verify dot-1732 §5): tab/nhiều khoảng trắng trước
  // giờ, 'a.m.'/'p.m.', offset chỉ giờ ('+07') cùng ngày thật;
  // offset được validate ở dưới ('+99:99' fail-closed).
  const time =
    '(?:(?:[Tt]|[ \\t]+)(\\d{1,2}):(\\d{2})(?::(\\d{2})(?:\\.\\d+)?)?\\s*(?:([AaPp])\\.?[Mm]\\.?)?\\s*(?:[Zz]|([+-])(\\d{2})(?::?(\\d{2}))?)?)?';
  const ymd = new RegExp(
    `^(\\d{4})[-/.](\\d{1,2})[-/.](\\d{1,2})${time}$`,
  ).exec(text);
  const mdy = ymd
    ? null
    : new RegExp(
        `^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})${time}$`,
      ).exec(text);
  const m = ymd ?? mdy;
  if (!m) return null;
  const [year, month, day] = ymd
    ? [Number(m[1]), Number(m[2]), Number(m[3])]
    : [Number(m[3]), Number(m[1]), Number(m[2])];
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  if (m[4] !== undefined) {
    const hour = Number(m[4]);
    const hourOk = m[7] ? hour >= 1 && hour <= 12 : hour <= 23;
    if (!hourOk || Number(m[5]) > 59 || Number(m[6] ?? 0) > 59) {
      return null;
    }
    if (
      m[9] !== undefined &&
      (Number(m[9]) > 14 || Number(m[10] ?? 0) > 59)
    ) {
      return null;
    }
  }
  return { year, month, day };
}

/** Số ngày nội trú: hiệu ngày dương lịch (bỏ giờ) từ ryrq tới hôm nay, tối thiểu 0. */
export function calcInHospitalDays(ryrq: string | null | undefined, now: Date): number | null {
  // dot-1607: ryrq đệm trim; dot-1732 dùng chung ngữ pháp
  // parseRyrqCalendarDate với identity (ISO 1 chữ số/t-z thường/
  // slash AM-PM-offset/chấm YMD đọc được, ngày-giờ hỏng null).
  // dot-1756: ryrq boolean/object runtime -> null như thiếu.
  const raw = typeof ryrq === 'string' ? ryrq.trim() : '';
  if (!raw) return null;
  const parts = parseRyrqCalendarDate(raw);
  if (!parts) {
    // Dạng ngày nhận diện được nhưng hỏng/hậu tố rác
    // ('2026-02-30'/'2026-01-05abc'/'2026/02/30'/'02/30/2026',
    // dot-1631/1640/1652): JS Date cuộn sang ngày khác nên
    // fail-closed; dạng lạ khác giữ đường parse cũ.
    if (
      /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/.test(raw) ||
      /^\d{1,2}\/\d{1,2}\/\d{4}/.test(raw)
    ) {
      return null;
    }
    const d = new Date(raw.replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return null;
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000));
  }
  // dot-1652: ngày dương lịch ghi trong chuỗi là ngày vào viện;
  // parse instant có Z/offset rồi lấy ngày local có thể lệch 1 ngày.
  const start = new Date(parts.year, parts.month - 1, parts.day);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000));
}

/**
 * Logic thuần dựng record từ dữ liệu đã lấy — tách riêng để unit test
 * không cần mạng (mock getCenterDiaglist/getCenterPatients ở tầng trên).
 */
export function buildDrgRecordFromData(
  zyh: string,
  patient: Partial<CenterPatient> | undefined,
  diags: Partial<CenterDiag>[],
  now: Date,
): DrgMedRecord {
  if (!patient) {
    throw new DrgRecordNotFoundError(`Không tìm thấy hồ sơ nội trú có số nhập viện ${zyh}`);
  }
  const zdList = [...diags]
    // dot-1756: Zddm boolean/object từng vỡ .trim() (truthy không có
    // trim), phần tử diag null/vô hướng cũng vậy; chỉ mã chuỗi/số
    // hữu hạn mới là chẩn đoán, ZdOrder boolean từng Number(true)=1
    // xếp lên đầu và '0x2'/'1e1' thành thứ tự giả.
    .filter(
      (d) =>
        d !== null &&
        typeof d === 'object' &&
        ((typeof d.Zddm === 'string' && d.Zddm.trim().length > 0) ||
          (typeof d.Zddm === 'number' && Number.isFinite(d.Zddm))),
    )
    .sort((a, b) => {
      const order = (v: unknown): number => {
        const n = parseDecimalNumber(v);
        return n !== null ? n : Number.MAX_SAFE_INTEGER;
      };
      return order(a.ZdOrder) - order(b.ZdOrder);
    })
    .map((d) => String(d.Zddm).trim());
  if (zdList.length === 0) {
    throw new DrgRecordNotFoundError(`Hồ sơ ${zyh} không có chẩn đoán nào để nhóm DRG`);
  }
  const age = parseAge(patient.Age);
  if (age === null) {
    throw new DrgRecordNotFoundError(`Hồ sơ ${zyh} không xác định được tuổi (thiếu tuổi hoặc tuổi không hợp lệ)`);
  }
  const dept =
    typeof patient.DeptCode === 'string' ||
    (typeof patient.DeptCode === 'number' && Number.isFinite(patient.DeptCode))
      ? String(patient.DeptCode).trim()
      : '';
  if (!dept) {
    throw new DrgRecordNotFoundError(`Hồ sơ ${zyh} không có mã khoa`);
  }
  // dot-1662: Sex boolean/object/NaN từng gửi 'true'/'[object
  // Object]'/'NaN' vào engine như giới tính thật.
  const gender =
    typeof patient.Sex === 'string' ||
    (typeof patient.Sex === 'number' && Number.isFinite(patient.Sex))
      ? String(patient.Sex).trim()
      : '';
  if (!gender) {
    throw new DrgRecordNotFoundError(`Hồ sơ ${zyh} không xác định được giới tính`);
  }
  const inHospitalTime = calcInHospitalDays(patient.Ryrq, now);
  if (inHospitalTime === null) {
    throw new DrgRecordNotFoundError(`Hồ sơ ${zyh} không xác định được ngày vào viện (thiếu ngày vào hoặc ngày không hợp lệ)`);
  }
  return {
    Index: zyh,
    gender,
    age,
    ageDay: 0,
    weight: 0,
    dept,
    inHospitalTime,
    leavingType: '1',
    zdList,
    ssList: [],
    remark: '',
    version: 'chs_drg_11',
  };
}

/** Hai dòng trùng zyh có cùng danh tính nhóm DRG (dot-1696):
 * verify dot-1662 còn khác chỉ đệm khoảng trắng/kiểu số-chuỗi
 * (' KS01 ' vs 'KS01', Age 25 vs '25', Sex 1 vs '1') bị coi mơ hồ
 * nên không nhóm được hồ sơ thật. Chuẩn hoá trim + số-chuỗi; tuổi
 * so theo parseAge ('25 tuoi' = 25) khi cả hai parse được. Khác
 * thật (khoa/giới/tuổi/ngày khác) vẫn mơ hồ như dot-1662.
 * dot-1713 (verify dot-1696 §6): Sex mã số '01'/'+1'/'1.0' = 1 và
 * Ryrq datetime/slash cùng ngày dương lịch với date thuần còn mơ
 * hồ oan. Chỉ Sex (mã giới số) mới bỏ số 0 đầu — DeptCode '01'
 * vs '1' giữ phân biệt như mã khoa thật; Ryrq chỉ chuẩn hoá khi
 * ngày tồn tại thật và giờ hợp lệ, ngày/giờ hỏng giữ nguyên văn
 * fail-closed. Boolean Sex vẫn khác số như dot-1696.
 * dot-1727: Ryrq slash kèm giờ ('2024/10/16 08:30:00',
 * '10/16/2024 08:30') cùng ngày dương lịch còn mơ hồ oan trong
 * khi calcInHospitalDays đã đọc được dạng này; chuẩn hoá như
 * ISO datetime, giờ/ngày hỏng vẫn giữ nguyên văn fail-closed.
 * dot-1732: Sex '1.' và Ryrq ISO 1 chữ số/'t...z'/slash AM-PM-
 * offset/chấm YMD cùng ngày còn mơ hồ oan; nay identity + calc
 * dùng chung parseRyrqCalendarDate, hỏng vẫn fail-closed. */
export function sameDrgPatientIdentity(
  a: CenterPatient,
  b: CenterPatient,
): boolean {
  const norm = (v: unknown): string =>
    typeof v === 'string'
      ? v.trim()
      : typeof v === 'number' && Number.isFinite(v)
        ? String(v)
        : v === null || v === undefined
          ? ''
          : `\0${typeof v}`;
  const sexNorm = (v: unknown): string => {
    const text = norm(v);
    const m = /^([+-]?)(\d+)(?:\.0*)?$/.exec(text); // dot-1732: '1.' = 1 như '1.0'
    if (!m) return text;
    const digits = m[2].replace(/^0+(?=\d)/, '');
    return digits === '0' ? '0' : `${m[1] === '-' ? '-' : ''}${digits}`;
  };
  const ryrqNorm = (v: unknown): string => {
    const text = norm(v);
    // dot-1732: cùng ngữ pháp parseRyrqCalendarDate với calc
    // (ISO 1 chữ số/t-z thường/slash AM-PM-offset/chấm YMD);
    // hỏng giữ nguyên văn fail-closed như trước.
    const parts = parseRyrqCalendarDate(text);
    if (!parts) return text;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
  };
  const ageA = parseAge(a.Age);
  const ageB = parseAge(b.Age);
  const sameAge =
    ageA !== null && ageB !== null ? ageA === ageB : norm(a.Age) === norm(b.Age);
  return (
    sameAge &&
    sexNorm(a.Sex) === sexNorm(b.Sex) &&
    norm(a.DeptCode) === norm(b.DeptCode) &&
    ryrqNorm(a.Ryrq) === ryrqNorm(b.Ryrq)
  );
}

/** Dựng record DRG từ zyh bằng dữ liệu thật 8016 (chỉ đọc). */
export async function buildDrgRecord(zyh: string, organizeId: string, now = new Date()): Promise<DrgMedRecord> {
  // dot-1607: zyh/organizeId đệm trim nhất quán srz/find/diag/Index.
  const cleanZyh = zyh.trim();
  const patients = await getCenterPatients(
    { brbz: '1', ksrq: '2024-10-01 00:00:00', jsrq: '2024-12-31 23:59:59', srz: cleanZyh },
    organizeId.trim(),
  );
  const exactPatients = patients.filter(
    (p) =>
      p !== null &&
      typeof p === 'object' &&
      (typeof p.Zyh === 'string' || typeof p.Zyh === 'number') &&
      String(p.Zyh).trim() === cleanZyh,
  );
  // dot-1662: trùng zyh khác tuổi/giới/khoa/ngày vào từng lấy bản
  // đầu theo thứ tự upstream; mơ hồ thì không nhóm sai hồ sơ.
  const firstPatient = exactPatients[0];
  const patient =
    firstPatient &&
    exactPatients.every((p) => sameDrgPatientIdentity(p, firstPatient))
      ? firstPatient
      : undefined;
  const diags = await getCenterDiaglist(cleanZyh, organizeId.trim());
  return buildDrgRecordFromData(cleanZyh, patient, diags, now);
}

import {
  getCenterDiaglist,
  getCenterPatients,
  type CenterDiag,
  type CenterPatient,
  type DrgMedRecord,
} from './manage-api';

/**
 * Dựng record đầu vào engine DRG từ zyh (dot-86 #90) — chỉ đọc.
 *
 * Nguồn dữ liệu thật (WebAPI.Manage 8016, đã verify live 2026-12-13):
 * - Nhân khẩu: `getCenterPatients` với `srz=<zyh>` (brbz=1, khoảng ngày
 *   2024-10-01 → 2024-12-31 như probe dot-60) trả đúng 1 dòng zyh 01000 —
 *   đã verify live bằng app-token (script /tmp/dot86-srz-check.py): cả
 *   srz=zyh lẫn srz='' đều trả đúng 1 dòng, nên dùng srz=zyh rồi lọc thêm
 *   `Zyh === zyh` (trim) cho chắc.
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
export function parseAge(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? Math.trunc(value) : null;
  const m = /-?\d+/.exec(value.trim());
  return m ? Number.parseInt(m[0], 10) : null;
}

/** Số ngày nội trú: hiệu ngày dương lịch (bỏ giờ) từ ryrq tới hôm nay, tối thiểu 0. */
export function calcInHospitalDays(ryrq: string | null | undefined, now: Date): number | null {
  if (!ryrq) return null;
  const d = new Date(ryrq.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return null;
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000));
}

/**
 * Logic thuần dựng record từ dữ liệu đã lấy — tách riêng để unit test
 * không cần mạng (mock getCenterDiaglist/getCenterPatients ở tầng trên).
 */
export function buildDrgRecordFromData(
  zyh: string,
  patient: CenterPatient | undefined,
  diags: CenterDiag[],
  now: Date,
): DrgMedRecord {
  if (!patient) {
    throw new DrgRecordNotFoundError(`Không tìm thấy hồ sơ nội trú có số zyh ${zyh}`);
  }
  const zdList = [...diags]
    .filter((d) => d.Zddm && d.Zddm.trim().length > 0)
    .sort((a, b) => {
      const oa = a.ZdOrder === null || a.ZdOrder === undefined ? Number.MAX_SAFE_INTEGER : Number(a.ZdOrder);
      const ob = b.ZdOrder === null || b.ZdOrder === undefined ? Number.MAX_SAFE_INTEGER : Number(b.ZdOrder);
      return (Number.isNaN(oa) ? Number.MAX_SAFE_INTEGER : oa) - (Number.isNaN(ob) ? Number.MAX_SAFE_INTEGER : ob);
    })
    .map((d) => (d.Zddm as string).trim());
  if (zdList.length === 0) {
    throw new DrgRecordNotFoundError(`Hồ sơ ${zyh} không có chẩn đoán nào để nhóm DRG`);
  }
  const age = parseAge(patient.Age);
  if (age === null) {
    throw new DrgRecordNotFoundError(`Hồ sơ ${zyh} không xác định được tuổi (Age trống/không parse được)`);
  }
  const dept = patient.DeptCode?.trim();
  if (!dept) {
    throw new DrgRecordNotFoundError(`Hồ sơ ${zyh} không có mã khoa (DeptCode trống)`);
  }
  const gender = patient.Sex === null || patient.Sex === undefined ? '' : String(patient.Sex).trim();
  if (!gender) {
    throw new DrgRecordNotFoundError(`Hồ sơ ${zyh} không xác định được giới tính (Sex trống)`);
  }
  const inHospitalTime = calcInHospitalDays(patient.Ryrq, now);
  if (inHospitalTime === null) {
    throw new DrgRecordNotFoundError(`Hồ sơ ${zyh} không xác định được ngày vào viện (Ryrq trống/không parse được)`);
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

/** Dựng record DRG từ zyh bằng dữ liệu thật 8016 (chỉ đọc). */
export async function buildDrgRecord(zyh: string, organizeId: string, now = new Date()): Promise<DrgMedRecord> {
  const patients = await getCenterPatients(
    { brbz: '1', ksrq: '2024-10-01 00:00:00', jsrq: '2024-12-31 23:59:59', srz: zyh },
    organizeId,
  );
  const patient = patients.find((p) => p.Zyh?.trim() === zyh);
  const diags = await getCenterDiaglist(zyh, organizeId);
  return buildDrgRecordFromData(zyh, patient, diags, now);
}

/**
 * Ví dụ vendor trong comment controller DRGGrouper — payload CỐ ĐỊNH đúng
 * probe dot-86 đã PASS (Index 22058878 → MDCH/HC1/HC15). Đây là dữ liệu
 * mẫu của vendor, KHÔNG phải hồ sơ thật — BFF/UI phải ghi rõ cờ
 * isVendorExample để người dùng không nhầm với hồ sơ bệnh nhân thật.
 */
export const VENDOR_EXAMPLE_RECORD: DrgMedRecord = {
  Index: '22058878',
  gender: '2',
  age: 88,
  ageDay: 32460,
  weight: 0,
  dept: '13040503',
  inHospitalTime: 94,
  leavingType: '1',
  zdList: ['K80.302', 'K80.305', 'K83.109', 'K72.905', 'Z90.408', 'E14.900x001'],
  ssList: ['51.8803', '51.8701', '54.5100x005', '45.1301'],
  remark: '',
  version: 'chs_drg_11',
};

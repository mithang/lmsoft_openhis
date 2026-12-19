/**
 * Chờ khám + phí khám theo đối tượng thanh toán (góc nhìn thu ngân) —
 * tính năng #36 (nghiên cứu 2026-12-12 §3 #36, Sett dot-21).
 *
 * Gom các ca đang chờ khám theo đối tượng thanh toán (brxzmc của
 * OutPatientRegistrationQuery: "Tu chi tra" / BHYT / …). Mỗi nhóm hiện:
 * số ca + tổng phí khám đã trả + phí trung bình/ca.
 *
 * Phí khám đã trả của 1 ca = tổng (ghf + zlf) của TẤT CẢ dòng
 * OutpatRegRecord có cùng mzh. Chỉ dùng 2 BFF ĐÃ WIRE, không endpoint mới:
 * - registration: GET /api/sett/registration (brxzmc, mzh)
 * - reg-record: GET /api/sett/reg-record (ghf, zlf, mzh)
 *
 * LƯU Ý VỀ TÁI DÙNG: visit-timeline.ts gộp theo mzh nhưng chỉ giữ
 * ghf/zlf của DÒNG ĐẦU TIÊN mỗi mzh (e.ghf ?? asNumber(...)) nên
 * KHÔNG cộng dồn được khi 1 mzh có 2 dòng reg-record — lib này cộng dồn
 * mọi dòng theo mzh (đúng spec #36), vẫn dùng cùng khóa mzh + cùng quy
 * ước field không phân biệt hoa/thường như visit-timeline.ts.
 *
 * DỮ LIỆU THẬT DEMO (đã probe nhiều vòng): chỉ 1 ca chờ khám
 * (mzh 2410120860003, "A Binh", Khoa Noi KS01, brxzmc "Tu chi tra",
 * ghsj 2024-10-12 17:08:11, queno 3) + 4 dòng reg-record cùng 1 BN
 * (ghf 0 cả 4; zlf 5/15/15/15 theo từng mzh; riêng ca đang chờ
 * mzh 2410120860003 có zlf 15 → tổng phí ca này = 15 ₫, trung bình
 * 15 ₫/ca). Tổng 50 ₫ là tổng 4 LẦN KHÁM trong timeline #6 — KHÔNG
 * phải tổng phí của ca đang chờ. Bảng trên demo chỉ có 1 nhóm.
 * Giá trị thô Sett.API giữ nguyên (brxzmc "Tu chi tra" giữ nguyên,
 * không tự dịch). Không mock, không hardcode bệnh nhân.
 */

import { countBy } from './ops-dashboard';

/** Một dòng đăng ký chờ khám (tối thiểu field #36 cần). */
export interface PaymentObjectRegistrationRow {
  mzh?: string | null;
  brxzmc?: string | null;
}

/** Một dòng hồ sơ đăng ký (tối thiểu field #36 cần). */
export interface PaymentObjectRegRecordRow {
  mzh?: string | null;
  ghf?: number | null;
  zlf?: number | null;
}

/** Một nhóm đối tượng thanh toán sau khi gom. */
export interface PaymentObjectGroup {
  /** Nhãn đối tượng thô (brxzmc) hoặc "Chưa rõ đối tượng" khi null/rỗng. */
  label: string;
  /** Số ca đang chờ khám trong nhóm. */
  count: number;
  /** Tổng phí khám đã trả (ghf + zlf) của các ca CÓ dữ liệu phí, VND. */
  totalFee: number;
  /** Số ca CÓ dữ liệu phí (có ít nhất 1 dòng reg-record với ghf/zlf là số). */
  feeCases: number;
  /** Phí trung bình/ca có dữ liệu phí; null khi feeCases = 0. */
  avgFee: number | null;
}

/** Nhãn khi brxzmc null/rỗng (sau trim). */
export const UNKNOWN_PAYMENT_OBJECT_LABEL = 'Chưa rõ đối tượng';

function nonEmpty(v: string | null | undefined): string | null {
  // dot-1575: runtime không phải chuỗi (số/object từ API) crash .trim.
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return s === '' ? null : s;
}

export function paymentObjectLabel(brxzmc: string | null | undefined): string {
  return nonEmpty(brxzmc) ?? UNKNOWN_PAYMENT_OBJECT_LABEL;
}

function validRows<T>(rows: T[]): T[] {
  return Array.isArray(rows)
    ? rows.filter((r) => typeof r === 'object' && r !== null && !Array.isArray(r))
    : [];
}

function asNumber(v: unknown): number | null {
  // dot-1575: Infinity lọt qua !isNaN thành queno/zyts/ghf/zlf/tổng phí
  // không hữu hạn ở entry; chỉ số hữu hạn, 0 thật giữ nguyên.
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/**
 * Tổng phí (ghf + zlf) theo từng mzh + tập mzh nào có dữ liệu phí.
 * Dòng không có mzh thì bỏ qua (không gán phí cho ca nào — không đoán).
 * Dòng có mzh nhưng ghf/zlf đều không phải số thì không tính là có phí.
 */
export function feeByMzh(rows: PaymentObjectRegRecordRow[]): {
  totalByMzh: Map<string, number>;
  hasFeeMzhs: Set<string>;
} {
  const totalByMzh = new Map<string, number>();
  const hasFeeMzhs = new Set<string>();
  for (const r of validRows(rows)) {
    const mzh = nonEmpty(r.mzh);
    if (!mzh) continue;
    const ghf = asNumber(r.ghf);
    const zlf = asNumber(r.zlf);
    if (ghf === null && zlf === null) continue;
    hasFeeMzhs.add(mzh);
    totalByMzh.set(mzh, (totalByMzh.get(mzh) ?? 0) + (ghf ?? 0) + (zlf ?? 0));
  }
  return { totalByMzh, hasFeeMzhs };
}

/**
 * Gom registration rows theo brxzmc; phí join theo mzh từ reg-record.
 * Xếp theo số ca giảm dần rồi nhãn vi-VN (tái dùng countBy cho thứ tự).
 * Ca không có mzh vẫn đếm vào nhóm nhưng không có phí (không đoán mzh).
 */
export function groupByPaymentObject(
  registrations: PaymentObjectRegistrationRow[],
  regRecords: PaymentObjectRegRecordRow[],
): PaymentObjectGroup[] {
  const { totalByMzh, hasFeeMzhs } = feeByMzh(regRecords);
  const validRegistrations = validRows(registrations);
  const order = countBy(validRegistrations, (r) => paymentObjectLabel(r.brxzmc));
  const byLabel = new Map<string, PaymentObjectRegistrationRow[]>();
  for (const r of validRegistrations) {
    const label = paymentObjectLabel(r.brxzmc);
    const list = byLabel.get(label) ?? [];
    list.push(r);
    byLabel.set(label, list);
  }
  return order.map(({ label }) => {
    const cases = byLabel.get(label) ?? [];
    let totalFee = 0;
    let feeCases = 0;
    for (const c of cases) {
      const mzh = nonEmpty(c.mzh);
      if (!mzh || !hasFeeMzhs.has(mzh)) continue;
      feeCases += 1;
      totalFee += totalByMzh.get(mzh) ?? 0;
    }
    return {
      label,
      count: cases.length,
      totalFee,
      feeCases,
      avgFee: feeCases > 0 ? totalFee / feeCases : null,
    };
  });
}

/**
 * Các mzh riêng biệt trong danh sách registration (để gọi pha 2
 * reg-record theo từng mzh — đúng mẫu 2 pha của visit-timeline.ts:
 * registrationCallsForMzhs, dedupe, tối đa 50 mzh).
 */
export function distinctRegistrationMzhs(rows: PaymentObjectRegistrationRow[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of validRows(rows)) {
    const mzh = nonEmpty(r.mzh);
    if (!mzh || seen.has(mzh)) continue;
    seen.add(mzh);
    if (out.length >= 50) break;
    out.push(mzh);
  }
  return out;
}

/** URL BFF reg-record theo từng mzh (dedupe, tối đa 50 mzh). */
export function regRecordCallsForMzhs(mzhs: string[]): { url: string }[] {
  const seen = new Set<string>();
  const out: { url: string }[] = [];
  for (const raw of Array.isArray(mzhs) ? mzhs : []) {
    const mzh = nonEmpty(raw);
    if (!mzh || seen.has(mzh)) continue;
    seen.add(mzh);
    if (out.length >= 50) break;
    out.push({ url: `/api/sett/reg-record?${new URLSearchParams({ mzh }).toString()}` });
  }
  return out;
}

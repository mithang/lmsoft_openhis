import type { OutpReg } from './manage-api';

/**
 * Logic thuần tra cứu đăng ký khám — dot-126 #139.
 * Validate input phía BFF/client dùng chung; format phí; sắp xếp.
 * Không hardcode kh/mzh demo, không suy diễn nhãn mã chưa có bằng chứng
 * (chỉ ghzt có nhãn vendor — xem manage-api.ts).
 */

export interface OutpRegInput {
  kh?: string;
  mzh?: string;
}

const MAX_LEN = 32;
// Mã thẻ/số khám: chữ, số, gạch ngang/gạch dưới — chặn ký tự lạ trước khi gọi upstream.
const CODE_RE = /^[A-Za-z0-9_-]+$/;

export type OutpRegValidation =
  | { ok: true; query: OutpRegInput }
  | { ok: false; error: string };

export function validateOutpRegInput(rawKh?: string | null, rawMzh?: string | null): OutpRegValidation {
  const kh = rawKh?.trim() ?? '';
  const mzh = rawMzh?.trim() ?? '';
  if (!kh && !mzh) {
    return { ok: false, error: 'Nhập ít nhất một trong hai: mã thẻ hoặc số khám bệnh.' };
  }
  for (const [label, v] of [
    ['kh', kh],
    ['mzh', mzh],
  ] as const) {
    if (v && (v.length > MAX_LEN || !CODE_RE.test(v))) {
      return { ok: false, error: `Giá trị ${label} không hợp lệ (tối đa ${MAX_LEN} ký tự chữ/số/-/_).` };
    }
  }
  const query: OutpRegInput = {};
  if (kh) query.kh = kh;
  if (mzh) query.mzh = mzh;
  return { ok: true, query };
}

/** Tổng phí 1 đăng ký = ghf + zlf + ckf + gbf (null coi như 0). */
export function outpRegTotalFee(row: Pick<OutpReg, 'ghf' | 'zlf' | 'ckf' | 'gbf'>): number {
  return (row.ghf ?? 0) + (row.zlf ?? 0) + (row.ckf ?? 0) + (row.gbf ?? 0);
}

/** Format tiền vi-VN, giữ tối đa 2 số lẻ như dữ liệu gốc. */
export function formatFee(v: number | null | undefined): string {
  // dot-1607: NaN/Infinity hiện '—' như thiếu, không hiện thô.
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return v.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

/** Sắp xếp đăng ký mới nhất trước theo ghrq (chuỗi yyyy-MM-dd HH:mm:ss so sánh được).
 * dot-1578: trim trước so sánh — ghrq đệm khoảng trắng từng xếp
 * trước mọi ngày thật (khoảng trắng < chữ số) nên đăng ký mới nhất
 * đệm rơi xuống cuối; ghrq trắng coi như thiếu. */
export function sortOutpReg(rows: OutpReg[]): OutpReg[] {
  // dot-1631: so chuỗi thô xếp '2026-1-5' trước '2026-01-10' (mới
  // nhất sai); parse thành phần ngày/giờ, thiếu/hỏng xuống cuối,
  // hòa giữ thứ tự gốc (sort ổn định).
  const stamp = (v: string | null | undefined): number => {
    const m =
      /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(
        (v ?? '').trim(),
      );
    if (!m) return Number.NEGATIVE_INFINITY;
    const [, y, mo, d, hh, mm, ss] = m;
    const t = Date.UTC(
      Number(y),
      Number(mo) - 1,
      Number(d),
      Number(hh ?? 0),
      Number(mm ?? 0),
      Number(ss ?? 0),
    );
    const check = new Date(t);
    return check.getUTCFullYear() === Number(y) &&
      check.getUTCMonth() === Number(mo) - 1 &&
      check.getUTCDate() === Number(d)
      ? t
      : Number.NEGATIVE_INFINITY;
  };
  return [...rows].sort((a, b) => {
    const diff = stamp(b.ghrq) - stamp(a.ghrq);
    return Number.isNaN(diff) ? 0 : diff;
  });
}

import type { OutpReg } from './manage-api';
import { parseDecimalNumber } from './text-normalize';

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
// dot-1795 (fix-forward verify dot-1775 FAIL): kiểu tham số khớp
// contract runtime — từng thành phần qua parseDecimalNumber(unknown)
// nên phí chuỗi thập phân/thiếu field là hợp lệ; Pick<OutpReg> cũ
// (ghf: number|null) làm typecheck đỏ ở test dot-126/1662/1767 dù
// runtime đúng. Caller thật truyền OutpReg vẫn gán được.
export function outpRegTotalFee(row: {
  ghf?: unknown;
  zlf?: unknown;
  ckf?: unknown;
  gbf?: unknown;
}): number {
  // dot-1640: 1 thành phần NaN/Infinity làm tổng NaN dù các phí còn
  // lại thật; thành phần không hữu hạn coi như thiếu như formatFee.
  // dot-1662: phí chuỗi số thập phân (vendor đổi kiểu) từng bị tính
  // 0 làm tổng thiếu; hex/khoa học/trắng vẫn là thiếu.
  // dot-1767: phí '+5'/'.5'/'5.' đọc được như optNum dot-1756;
  // hex/khoa học/boolean vẫn là thiếu.
  const part = (v: unknown): number => parseDecimalNumber(v) ?? 0;
  return part(row.ghf) + part(row.zlf) + part(row.ckf) + part(row.gbf);
}

/** Format tiền vi-VN, giữ tối đa 2 số lẻ như dữ liệu gốc. */
export function formatFee(v: number | string | null | undefined): string {
  // dot-1607: NaN/Infinity hiện '—' như thiếu, không hiện thô.
  // dot-1662: phí chuỗi số thập phân hiện đúng số thay '—'; số âm
  // rất nhỏ làm tròn thành '-0' từng hiện tiền âm bằng không.
  const n = parseDecimalNumber(v) ?? NaN;
  if (!Number.isFinite(n)) return '—';
  const rounded = Math.round(n * 100) / 100;
  return (rounded === 0 ? 0 : rounded).toLocaleString('vi-VN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

/** Sắp xếp đăng ký mới nhất trước theo ghrq (chuỗi yyyy-MM-dd HH:mm:ss so sánh được).
 * dot-1578: trim trước so sánh — ghrq đệm khoảng trắng từng xếp
 * trước mọi ngày thật (khoảng trắng < chữ số) nên đăng ký mới nhất
 * đệm rơi xuống cuối; ghrq trắng coi như thiếu. */
export function sortOutpReg<T extends { ghrq?: string | null }>(rows: T[]): T[] {
  // dot-1631: so chuỗi thô xếp '2026-1-5' trước '2026-01-10' (mới
  // nhất sai); parse thành phần ngày/giờ, thiếu/hỏng xuống cuối,
  // hòa giữ thứ tự gốc (sort ổn định).
  const stamp = (v: string | null | undefined): number => {
    const m =
      // dot-1652: neo cuối chuỗi — hậu tố rác '2026-01-10junk'/
      // '... 10:00xyz' từng parse thành mốc thật xếp trên đăng ký
      // hợp lệ; mili giây '.123' là dạng vendor thật vẫn nhận.
      /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(?:Z|([+-])(\d{2}):?(\d{2}))?)?$/.exec(
        (v ?? '').trim(),
      );
    if (!m) return Number.NEGATIVE_INFINITY;
    const [, y, mo, d, hh, mm, ss, frac, tzSign, tzHh, tzMm] = m;
    // dot-1640: giờ/phút/giây không tồn tại (10:99) từng cuộn thành
    // 11:39 và xếp trên đăng ký 11:00 thật cùng ngày.
    if (
      Number(hh ?? 0) > 23 ||
      Number(mm ?? 0) > 59 ||
      Number(ss ?? 0) > 59
    ) {
      return Number.NEGATIVE_INFINITY;
    }
    // dot-1662: mili giây từng bị bỏ nên đăng ký .900 xếp hòa/thua
    // .100 cùng giây; offset múi giờ ISO hợp lệ từng xuống cuối.
    if (tzHh !== undefined && (Number(tzHh) > 14 || Number(tzMm) > 59)) {
      return Number.NEGATIVE_INFINITY;
    }
    const ms = frac ? Number((frac + '000').slice(0, 3)) : 0;
    const offsetMs =
      tzSign === undefined
        ? 0
        : (tzSign === '+' ? 1 : -1) *
          (Number(tzHh) * 60 + Number(tzMm)) *
          60_000;
    const t =
      Date.UTC(
        Number(y),
        Number(mo) - 1,
        Number(d),
        Number(hh ?? 0),
        Number(mm ?? 0),
        Number(ss ?? 0),
        ms,
      ) - offsetMs;
    const check = new Date(t + offsetMs);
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

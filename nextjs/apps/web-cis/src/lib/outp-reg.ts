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
  return [...rows].sort((a, b) =>
    (b.ghrq ?? '').trim().localeCompare((a.ghrq ?? '').trim()),
  );
}

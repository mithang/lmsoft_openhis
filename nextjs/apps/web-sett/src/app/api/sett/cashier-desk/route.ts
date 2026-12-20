import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { bffCount } from '@/lib/bff-envelope';
import { z } from 'zod';
import { SettApiError, isSettNotFound, getBillUnpaidByMzh, getOutPatientRegistration, getOutpatRegRecord, RegistrationRowSchema } from '@/lib/settapi';

type RegistrationRow = z.infer<typeof RegistrationRowSchema>;
import { unpaidTotal } from '@/lib/booking-esb';
import type { CashierDeskRow, UnpaidStatus } from '@/lib/cashier-desk';

/**
 * GET /api/sett/cashier-desk — bàn thu ngân ngoại trú (#41, dot-36):
 * danh sách ca chờ khám hôm nay, mỗi ca kèm phí khám đã trả (ghf/zlf) +
 * cờ nợ (Y028). CHỈ ĐỌC, dùng đúng 3 BFF đã wire: OutPatientRegistrationQuery
 * (hàng đợi) + OutpatRegRecord (ghf/zlf theo mzh) + bill-unpaid/Y028
 * (đơn chưa thanh toán theo mzh — user duyệt 2026-12-12 ~16:53 ICT).
 *
 * Fan-out ở phía server (không phải client): Y028 không có endpoint batch —
 * mỗi ca chờ cần 1 lần gọi riêng. Gọi song song có giới hạn (tối đa 5 cùng
 * lúc) + cache Y028 theo mzh trong phiên máy chủ (60 giây, key có
 * OrganizeId — tránh gọi lại cùng mzh khi thu ngân bấm Làm mới nhiều lần
 * trong ca trực). Phí ghf/zlf luôn lấy mới (1 proc nhẹ, không cache).
 *
 * Lỗi từng ca KHÔNG làm hỏng cả bàn: reg-record 40004/lỗi -> feesKnown=false
 * ("Chưa có dữ liệu phí"); Y028 40004 -> không nợ; Y028 lỗi thật ->
 * unpaidStatus "unknown" ("Chưa rõ — lỗi tra cứu"), không bịa thành không nợ.
 * Chỉ lỗi danh sách chờ (registration) mới trả 502 cho cả bàn.
 * Demo chỉ 1 ca chờ (mzh 2410120860003, ghf 0, zlf 15, Y028 rỗng thật)
 * nên cờ hiện "Không nợ" là đúng dữ liệu, không phải lỗi.
 */

/** Y028 cache 60 giây theo mzh (trong phiên máy chủ — restart là mất). */
const UNPAID_TTL_MS = 60_000;
/** Tối đa 5 lần gọi Sett.API chạy cùng lúc khi làm giàu từng ca. */
const ENRICH_CONCURRENCY = 5;

const unpaidCache = new Map<string, { at: number; count: number; total: number }>();

/** Chạy fn trên items với tối đa `limit` tác vụ cùng lúc, giữ đúng thứ tự. */
async function mapLimit<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}

async function enrichRow(organizeId: string, q: RegistrationRow): Promise<CashierDeskRow> {
  const row: CashierDeskRow = {
    ...q,
    ghf: null,
    zlf: null,
    feesKnown: false,
    unpaidStatus: 'unknown',
    unpaidCount: 0,
    unpaidTotal: 0,
  };
  if (!q.mzh) return row;

  // Phí khám đã trả — reg-record theo mzh (40004/lỗi -> không có dữ liệu phí).
  try {
    const recs = await getOutpatRegRecord(organizeId, undefined, q.mzh);
    const rec = recs.find((r) => r.mzh === q.mzh) ?? recs[0];
    if (rec) {
      const ghfKnown = rec.ghf !== null && rec.ghf !== undefined;
      const zlfKnown = rec.zlf !== null && rec.zlf !== undefined;
      if (ghfKnown || zlfKnown) {
        row.ghf = rec.ghf ?? null;
        row.zlf = rec.zlf ?? null;
        row.feesKnown = true;
      }
    }
  } catch {
    row.feesKnown = false;
  }

  // Cờ nợ — Y028 theo mzh, có cache 60s theo OrganizeId:mzh.
  const cacheKey = `${organizeId}:${q.mzh}`;
  // dot-1633: entry hết hạn 60s chỉ bị ghi đè khi cùng mzh quay lại —
  // mzh mới liên tục làm cache phình vô hạn. Quét khi cache lớn.
  if (unpaidCache.size >= 500) {
    const now = Date.now();
    for (const [k, v] of unpaidCache) if (now - v.at >= UNPAID_TTL_MS) unpaidCache.delete(k);
  }
  const hit = unpaidCache.get(cacheKey);
  if (hit && Date.now() - hit.at < UNPAID_TTL_MS) {
    row.unpaidCount = hit.count;
    row.unpaidTotal = hit.total;
    row.unpaidStatus = hit.count > 0 ? 'unpaid' : 'clear';
    return row;
  }
  try {
    const unpaid = await getBillUnpaidByMzh(organizeId, q.mzh);
    const total = unpaidTotal(unpaid);
    unpaidCache.set(cacheKey, { at: Date.now(), count: unpaid.length, total });
    row.unpaidCount = unpaid.length;
    row.unpaidTotal = total;
    row.unpaidStatus = unpaid.length > 0 ? 'unpaid' : 'clear';
  } catch (e) {
    if (isSettNotFound(e)) {
      // Không có đơn chưa thanh toán — rỗng thật, không phải lỗi.
      unpaidCache.set(cacheKey, { at: Date.now(), count: 0, total: 0 });
      row.unpaidStatus = 'clear';
    } else {
      row.unpaidStatus = 'unknown';
    }
  }
  return row;
}

export async function GET(req: NextRequest) {
  const operator = getSession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!operator) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const organizeId = resolveTopOrganizeId(operator);
  try {
    const reg = await getOutPatientRegistration('', 1, 50);
    const rows = await mapLimit(reg.list, ENRICH_CONCURRENCY, (q) => enrichRow(organizeId, q));
    const unpaidCases = rows.filter((r: CashierDeskRow) => r.unpaidStatus === 'unpaid').length;
    return NextResponse.json({
      ok: true,
      data: {
        rows,
        total: bffCount(reg.pagination?.records, rows.length), // dot-1633: records âm/lẻ từ gốc không thành tổng giả
        unpaidCases,
        fetchedAt: new Date().toISOString(),
      },
    });
  } catch (e) {
    if (e instanceof SettApiError) {
      return NextResponse.json({ ok: false, error: e.message, code: e.code }, { status: 502 });
    }
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}

export type { UnpaidStatus };

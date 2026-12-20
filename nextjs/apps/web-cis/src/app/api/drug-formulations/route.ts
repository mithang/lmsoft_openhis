import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getDrugFormulationUsageList, getMediUsageList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { stripCisSensitive } from '@/lib/cis-sensitive';
import { filterJoinedFormulations, joinFormulationUsage, paginate, parsePaginationParam, parseYplxFilter } from '@/lib/drug-usage-dict';
import { conflictingQueryParams } from '@/lib/text-normalize';

/**
 * GET /api/drug-formulations?q=&page=&rows=&yplx= — dạng bào chế ↔ cách dùng,
 * dữ liệu thật từ BaseAPI (AllowAnonymous, không JWT, không endpoint mới).
 * Gọi song song 2 endpoint rồi join tên cách dùng (yfmc) từ GetMediUsageList
 * qua từng mã trong chuỗi yfCode (xem lib/drug-usage-dict.ts — yfCode là chuỗi
 * nhiều mã cách nhau bởi dấu phẩy, không phải 1 mã).
 * Tên dạng bào chế (jxCode) không có nguồn đọc công khai -> trả mã thô + ghi
 * rõ trong `note`; API gốc không phân trang -> BFF lọc + phân trang
 * (`pagedByBff: true`). Đổi shape từ bản CIS trước (trả nguyên mảng) sang
 * {rows, total, page, records, totalPages} như /api/drug-usage và mẫu
 * web-sett — trong repo không có client nào gọi route này trước dot-17 nên
 * không vỡ caller.
 */
export async function GET(req: NextRequest) {
  if (!getSession(req.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  // dot-1690: param lặp mâu thuẫn từng bị sp.get() bỏ giá trị sau
  // im lặng (tra nhầm bệnh nhân/trang) — 400 tường minh.
  const conflicting = conflictingQueryParams(sp, ['q', 'page', 'rows', 'yplx']);
  if (conflicting.length > 0) {
    return NextResponse.json(
      { ok: false, error: `Tham số truy vấn bị lặp với giá trị khác nhau: ${conflicting.join(', ')}` },
      { status: 400 },
    );
  }
  const q = (sp.get('q') ?? '').trim();
  // dot-1607: page/rows thập phân/Infinity chuẩn hoá số nguyên.
  const page = parsePaginationParam(sp.get('page'), 1);
  const rows = parsePaginationParam(sp.get('rows'), 10, 50);
  const yplx = parseYplxFilter(sp.get('yplx'));
  // dot-1652: yplx lạ ('3'/'abc') từng thành không lọc im lặng trả
  // đủ tây+đông y như đã lọc đúng loại yêu cầu.
  if ((sp.get('yplx') ?? '').trim() !== '' && yplx === '') {
    return NextResponse.json(
      { ok: false, error: 'Tham số yplx chỉ nhận 1 (thuốc tây) hoặc 2 (thuốc đông y)' },
      { status: 400 },
    );
  }
  try {
    const [formulations, usages] = await Promise.all([getDrugFormulationUsageList(), getMediUsageList()]);
    const joined = joinFormulationUsage(formulations, usages);
    const filtered = filterJoinedFormulations(joined, q, yplx);
    const { pageRows, total, page: safePage, totalPages } = paginate(filtered, page, rows);
    return NextResponse.json({
      ok: true,
      pagedByBff: true,
      note: 'yfCode là chuỗi nhiều mã cách dùng cách nhau bởi dấu phẩy; yfmc đã join từ dữ liệu gốc. Chưa có tên dạng bào chế từ nguồn đọc công khai nên jxCode hiển thị mã thô.',
      data: { rows: stripCisSensitive(pageRows), total, page: safePage, records: total, totalPages },
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}

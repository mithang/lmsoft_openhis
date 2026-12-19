import { friendlyErrorMessage } from '@his-next/i18n';
import { NextRequest, NextResponse } from 'next/server';
import { getMediUsageList } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { stripCisSensitive } from '@/lib/cis-sensitive';
import { filterDrugUsage, paginate, parsePaginationParam, parseYplxFilter } from '@/lib/drug-usage-dict';
import { conflictingQueryParams } from '@/lib/text-normalize';

/**
 * GET /api/drug-usage?q=&page=&rows=&yplx= — cách dùng thuốc thật từ BaseAPI.
 * API gốc không có phân trang: BFF lọc + phân trang trên danh sách trả về
 * (ghi rõ trong response: `pagedByBff: true`).
 * LƯU Ý (dot-17, sửa theo mẫu web-sett dot-9): service gốc chỉ áp dụng
 * `yplx` khi gửi kèm `code` (SysMedicineService.cs:77-85) nên BFF PHẢI tự
 * lọc yplx phía client — bản CIS trước đây truyền yplx xuống service nên
 * lọc tây/đông y không có tác dụng (trả đủ 43 dòng).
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
  const q = (sp.get('q') ?? '').trim().toLowerCase();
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
    const all = await getMediUsageList();
    const filtered = filterDrugUsage(all, q, yplx);
    // dot-1607: page vượt cuối kẹp về trang cuối như drug-formulations
    // (trước trả rỗng + page nguyên văn), kèm totalPages.
    const { pageRows, total, page: safePage, totalPages } = paginate(filtered, page, rows);
    return NextResponse.json({ ok: true, pagedByBff: true, data: { rows: stripCisSensitive(pageRows), total, page: safePage, records: total, totalPages } });
  } catch (e) {
    return NextResponse.json({ ok: false, error: friendlyErrorMessage(e, 'Lỗi máy chủ') }, { status: 502 });
  }
}

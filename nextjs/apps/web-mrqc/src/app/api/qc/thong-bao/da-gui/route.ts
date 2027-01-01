import { friendlyErrorMessage } from '@his-next/i18n';
import { formatLocalDate } from '@/lib/local-date';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { hasInvalidQueryParams } from '@/lib/query-param';
import { hasUnexpectedBody } from '@/lib/request-body';
import { isInvertedDateRange, queryDateParam } from '@/lib/date-param';
import { getSentNotices } from '@/lib/manage-api';
import { stripJsonString, stripPayload } from '@/lib/strip-payload';
import { isZkNoticeGroupTag } from '@/lib/notice-group';

/**
 * GET /api/qc/thong-bao/da-gui — tin QC đã gửi
 * (MedicalCenter/MessageSendQuery + GetDclMsgJson gốc, dot-143).
 * status: "" tất cả, 0 chưa gửi, 1 đã gửi, 2 đã đọc, 9 chờ xử lý.
 * dcl=1: chỉ tin nhóm ZKNoticeBl (danh sách chờ xử lý gốc), kèm
 * ContentData đã parse (MsgSendVo) trong field `parsed`.
 */
const QuerySchema = z.object({
  // dot-1654: status chỉ ''/0/1/2/9 như ô chọn; giá trị khác qua
  // Number(status) thành NaN (JSON null = tất cả) hoặc mã lạ rỗng.
  status: z.enum(['', '0', '1', '2', '9']).optional(),
  // dot-1659: ksrq/jsrq phải là ngày/giờ có thật (lib/date-param);
  // chuỗi lạ/rỗng trước đây lên gốc thành 502 hoặc rơi về mặc định.
  ksrq: queryDateParam,
  jsrq: queryDateParam,
  // dcl chỉ ''/1; giá trị khác trước đây lặng lẽ trả danh sách không lọc.
  dcl: z.enum(['', '1']).optional(),
});

function toDateTime(v: string | undefined, endOfDay: boolean): string | undefined {
  if (!v) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return endOfDay ? `${v} 23:59:59` : `${v} 00:00:00`;
  return v;
}

function monthRange(): { ksrq: string; jsrq: string } {
  // dot-1599 (residual dot-1242): tháng mặc định theo ngày ICT qua
  // formatLocalDate (dot-1996, lib/local-date), không theo múi giờ máy chủ.
  const ym = formatLocalDate().slice(0, 7);
  const [year, month] = ym.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    ksrq: `${ym}-01 00:00:00`,
    jsrq: `${ym}-${String(lastDay).padStart(2, '0')} 23:59:59`,
  };
}

export async function GET(req: NextRequest) {
  const guard = requireApiOperator(req);
  if (!guard) {
    return NextResponse.json({ ok: false, error: 'Phiên đăng nhập không hợp lệ' }, { status: 401 });
  }
  const { operator, withRefresh } = guard;
  // Vòng 62 S1 (residual vòng 61): tổ chức phiên chuẩn hóa như
  // menu route — topOrganizeId thật -> organizeId thật, mã cấp
  // trên trắng/vô hình/bẩn lùi organizeId sạch; cả hai thiếu là
  // phiên không dùng được -> 401 fail-closed trước 400/upstream,
  // không gia hạn cookie, thay vì đọc/ghi dưới tổ chức demo.
  const organizeId = normalizedUserOrganizeId(operator);
  if (!organizeId) {
    return NextResponse.json(
      { ok: false, error: 'Phiên đăng nhập thiếu mã tổ chức, vui lòng đăng nhập lại', kind: 'AUTH' },
      { status: 401 },
    );
  }
  const sp = req.nextUrl.searchParams;
  // dot-1681: khóa query trùng/lạ bị bỏ qua im lặng + rơi mặc định.
  if (hasInvalidQueryParams(sp, ['status', 'ksrq', 'jsrq', 'dcl'])) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  // dot-1729: body GET lạ trước đây bị bỏ qua, trả dữ liệu phiên như
  // đã lọc theo body (xem lib/request-body); client thật GET không body.
  if (await hasUnexpectedBody(req)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const parsed = QuerySchema.safeParse({
    status: sp.get('status') ?? undefined,
    ksrq: sp.get('ksrq') ?? undefined,
    jsrq: sp.get('jsrq') ?? undefined,
    dcl: sp.get('dcl') ?? undefined,
  });
  if (!parsed.success) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Tham số truy vấn không hợp lệ' }, { status: 400 }));
  }
  const range = monthRange();
  const ksrq = toDateTime(parsed.data.ksrq, false) ?? range.ksrq;
  const jsrq = toDateTime(parsed.data.jsrq, true) ?? range.jsrq;
  // dot-1676: khoảng hiệu lực ngược trước đây lên gốc trả rỗng như
  // chưa gửi tin nào; nay 400.
  if (isInvertedDateRange(ksrq, jsrq)) {
    return withRefresh(NextResponse.json({ ok: false, error: 'Từ ngày phải trước hoặc bằng Đến ngày' }, { status: 400 }));
  }
  try {
    let data = await getSentNotices(
      parsed.data.status ?? '',
      ksrq,
      jsrq,
      organizeId,
    );
    // dot-1375: chuỗi ContentData gốc cũng phải strip trước khi trả browser
    // (getSentNotices đã strip ở lib; strip lại ở route là defense-in-depth,
    // idempotent). FE chỉ dùng bản `parsed`, không parse chuỗi gốc.
    const stripRow = <T extends (typeof data)[number]>(n: T): T => ({
      ...n,
      ContentData: stripJsonString(n.ContentData, [], 'null'),
    });
    if (parsed.data.dcl === '1') {
      data = data
        .filter((n) => isZkNoticeGroupTag(n.GroupTag))
        .map((n) => {
          let parsedContent: unknown = null;
          try {
            parsedContent = typeof n.ContentData === 'string' && n.ContentData ? JSON.parse(n.ContentData) : null;
          } catch {
            parsedContent = null;
          }
          // ContentData là JSON lồng trong chuỗi — strip cả bản đã parse
          // lẫn chuỗi gốc trong cùng response.
          return { ...stripRow(n), parsed: stripPayload(parsedContent) };
        });
    } else {
      data = data.map(stripRow);
    }
    return withRefresh(NextResponse.json({ ok: true, data, count: data.length }));
  } catch (e) {
    return withRefresh(NextResponse.json(
      { ok: false, error: friendlyErrorMessage(e, 'Không tải được tin đã gửi') },
      { status: 502 },
    ));
  }
}
